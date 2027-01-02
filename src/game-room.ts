import { DurableObject } from "cloudflare:workers";
import { tacOpen } from "../public/rt-cards.js";
import { clockTick, leadOf, rtEntry, SPEEDS, TACTICS, type RtLogEntry } from "../public/rt.js";
import { canon, cleanFlat, type Flat } from "../public/match-stats.js";
import { FACTION_IDS, PLAYABLE_IDS } from "../public/factions.js";
import { cleanDesign } from "../public/flag-design.js";
import { cleanFits } from "../public/fits.js";
// @ts-ignore plain JS module
import { avatarUrl, cleanZoom, isAvatar, zoomed } from "../public/avatars.js";
import type { PlayerCard, TugPair } from "./stats";
import { agreed, BOT_LEVELS, confirmedBy, endOf, seatRecord, type BalanceRecord } from "./balance-record";
import { forbiddenIn } from "../public/flag-check.js";
import { offeredMap } from "./maps";
// @ts-ignore plain JS module
import { loadoutOk } from "../public/tug-cards.js";
import { TUG_DECIDED_MIN_SECS, tugNums, tugRulesVersion, type TugNums } from "./tug-store";
import { eventOf, TUG_DRAW_MS } from "../public/tug-events.js";
// @ts-ignore plain JS module, shared with the browser
import { DRAFT_REVEAL_MS, draftDecks, draftPick, draftRounds, draftStrikes, draftTimeout, newDraft } from "../public/tug-draft.js";

/** Seat of a player: 0 and 1, two against two (V586) 0 to 3. The side is seat & 1: 0 and 2 against 1 and 3. */
type Team = number;

interface Attachment {
  seat: Team | null;
  /** The signed-in account of this connection (from the worker, index.ts), if any. */
  uid?: string;
  uname?: string;
  avatar?: string;
  /** Browser of this connection, only for the log of a divergence. */
  ua?: string;
  /** "Tauziehen": the last check sums of this connection (tick, hash, log entries before the tick) and the game version of its page. */
  sums?: { t: number; h: string; n: number }[];
  ver?: string;
}

/** Check sums kept per seat. */
const SUMS_KEPT = 6;
/** "Tauziehen": the orders the room passes on; the second list only with the new rules (tug.v2). */
export const TUG_ORDERS = ["queue", "worker", "workerup", "tierup", "ignite", "fort"];
export const TUG_ORDERS_V2 = ["hold", "strike", "rig", "keep", "breaker", "seal", "lvl", "blast", "flood", "fence", "rush"];
/** "Tauziehen": orders of one seat per match and per second. */
export const TUG_PER_GAME = 3000;
export const TUG_PER_SEC = 8;

type ClientMessage =
  /** Asks for the clock of the server; t: the browser's own time, it comes back unchanged. */
  | { type: "clock"; t: number }
  /** `size`: 4 asks for a room for two against two; only the very first player of a room decides that. */
  | { type: "join"; name?: string; token?: string; color?: string; size?: number; alt?: boolean; map?: string; pic?: string; tug?: boolean; cards?: unknown; draft?: boolean; picz?: number }
  /** "Tauziehen": the card draft, the choice of one round (tug-draft.js). */
  | { type: "draft"; round: number; i: number }
  /** "Tauziehen": check sum of the simulation (public/tug-sum.js). */
  | { type: "sum"; tick: number; hash: number | string; n: number; v: number | string }
  /** "Tauziehen": give up, the opponent wins at once. */
  | { type: "resign" }
  /** Two against two, in the lobby: take this free place (to choose the partner). */
  | { type: "seat"; to: number }
  /** Two against two, in the lobby: take the bot off this place. */
  | { type: "unbot"; seat: number }
  /** The colour this seat chose for its own side; the opponent sees it in that colour by default. */
  | { type: "color"; color: string }
  /** The seat's own flag design (public/flag-design.js), or null to take it away. */
  | { type: "flag"; flag: unknown }
  /** The seat's fits of the workshop (public/fits.js): { faction: { card: code } }, or null for none. Taken until the match starts. */
  | { type: "fits"; fits: unknown }
  /** The faction of this seat, once, while the pick screen is up (after both are ready). */
  | { type: "faction"; faction: string; color?: string }
  /** Against a bot (one against one): which faction it plays; null = by lot. Until the player has chosen the own one. */
  | { type: "botfaction"; faction: string | null }
  /** The two tactical strikes this seat takes into the match (after the faction, while the tactics screen is up). */
  | { type: "tactics"; keys: string[] }
  | { type: "name"; name: string }
  /** One line of the text chat (public/chat.js): everyone in the room gets it, nothing is stored. */
  | { type: "chat"; text: string }
  /** Play against the computer: it takes the free seat (lobby only). The human's browser plays the bot. */
  | { type: "bot"; level?: string; lang?: string; seat?: number }
  /** `as`: the bot seat, only allowed for the one human of a bot match. */
  | { type: "action"; action: unknown; as?: number }
  /** This browser has built the field and drawn it once; the countdown starts when both seats said so. */
  | { type: "loaded" }
  /** A browser saw a unit enter the enemy strip; the first claim ends the match. */
  | { type: "over"; winner?: number; draw?: boolean; tick: number; stats?: unknown; detail?: unknown; tugStats?: unknown }
  /** After the end: "play again". Against a human both have to send it (cancel: true takes it back); against the bot it starts at once. */
  | { type: "restart"; cancel?: boolean; keep?: boolean }
  /** "I am ready": against a human the match starts when both seats sent it. */
  | { type: "ready" }
  /** P: halts the match for both (against a human at most PAUSE_MS at a time); resume goes on. */
  | { type: "pause" }
  | { type: "resume" }
  /** Speed of the match: against the bot at once, against a human once both chose the same. */
  | { type: "speed"; v: number };

interface Player {
  name: string;
  token: string;
  /** The flag design the player made (public/flag-design.js, checked by cleanDesign). */
  flag?: { b: string; l: unknown[] };
  /** What the player bolted onto his unit types in the workshop (public/fits.js, checked by cleanFits). */
  fits?: Record<string, Record<string, string>>;
  color?: string;
  bot?: "easy" | "medium" | "hard" | "veryhard" | "tutorial";
  /** Signed-in account (Discord) and its picture, for the statistics and the ready screen. */
  uid?: string;
  avatar?: string;
  /** The profile picture the player chose (public/avatars.js); it goes before the one of the account. */
  pic?: string;
  /** How large it sits in its frame; missing: as it fits. */
  picz?: number;
}

/** What the Durable Object stores. */
interface TugDraft { seed: number; event: string; picks: number[][]; now: (number | null)[]; from: number; until: number; done: boolean }
interface Stored {
  v: number;
  phase: "lobby" | "pick" | "tac" | "play" | "over";
  players: (Player | null)[];
  seed: number;
  /** The room plays "Tauziehen" one against one (set by the first join, survives rematch and version reset). */
  tug?: boolean;
  /** "Tauziehen": the 11 cards of each seat; sent to the browsers only from the start of the match on. */
  tugCards?: (string[] | null)[];
  /** "Tauziehen": the balance of the two accounts in this room, by seat (stats.ts, tugPair). */
  pair?: TugPair | null;
  /** seats draft their cards before every match (set by the first join, test system only), and the draft of the coming match. */
  tugDraftOn?: boolean;
  tugDraft?: TugDraft;
  tugStrikes?: string[][];
  /** "Tauziehen": the match ended without a winner. */
  draw?: boolean;
  /** "Tauziehen": divergences of the check sums in this match, and why it is not rated. */
  diverged?: number;
  unratedWhy?: "diverged" | "version";
  /** Server time (ms) at which tick 0 of the match happens. */
  startAt: number;
  /** While the browsers build the field: which seats are done (bots always). Cleared when both are, or at `loadEnd`. */
  loaded?: boolean[];
  loadEnd?: number;
  log: RtLogEntry[];
  winner: Team | null;
  endTick: number;
  /** Server time the match was halted at, 0 while it runs. Resuming moves startAt on by the pause, so the ticks go on where they stopped. */
  pausedAt?: number;
  /** Speed of the match and where it changed: tick `speedTick` at server time `speedAt` (0: never changed, clock from startAt). */
  speed?: number;
  speedAt?: number;
  speedTick?: number;
  /** The speed each seat asks for (a human match changes once both agree). */
  votes?: number[];
  /** The factions the running match was started with (fixed at the start). */
  factions?: (string | null)[];
  /** The pick screen (after both are ready): what each seat chose so far and when the 30 s are over (the rest is drawn by lot). */
  picks?: (string | null)[];
  pickEnd?: number;
  /** The tactics screen (after the faction pick): the two strikes each seat chose so far and when the 15 s are over (the rest is drawn by lot). */
  tacPicks?: (string[] | null)[];
  tacEnd?: number;
  /** The two tactical strikes each seat plays with (fixed at the start; null: all four, as in the tutorial). */
  tactics?: (string[] | null)[];
  /** The fits of the workshop each seat plays with (fixed at the start, only for the faction it plays; new "Classic" only). */
  fits?: (Record<string, Record<string, string>> | null)[] | null;
  /** Ranked matches: the factions are chosen one after the other (draft). Who was drawn to choose first and whose turn it is; only during the pick. */
  draft?: { first: number; turn: number; done?: boolean } | null;
  /** Seats that clicked "ready" (human matches only). */
  ready?: boolean[];
  /** The winner each seat reported at the end; the result counts for the statistics when both agree. */
  claims?: (number | null)[];
  /** What the end page shows of the match (JSON text, cleaned and size-limited) as the first reporting browser sent it, for the history of the players. */
  detail?: string | null;
  /** The statistics of both teams as each browser calculated them (cleaned): [seat 0's report, seat 1's report]. */
  cstats?: ([Flat, Flat] | null)[];
  /** Loadouts of the two seats, once the lobby offers them (balance numbers); until then never set. */
  loadouts?: (Record<string, string> | null)[];
  /** State of the match as last written to the balance numbers: the same state is not written again. */
  balSig?: string;
  /** Random id of the balance record of this match: it cannot be linked to the match history of the accounts. */
  balId?: string;
  /** "Tauziehen": the lifetime numbers each browser sent for its own seat, and whether the end went to the season and the saved matches. */
  tugNums?: (TugNums | null)[];
  tugArchived?: boolean;
  /** "Tauziehen": the server decided the match because a seat stayed away (season and lifetime numbers, not the balance of the pair). */
  tugAway?: boolean;
  /** The result was counted (or disputed): never again. */
  counted?: boolean;
  /** The server broke the match off (both humans dropped together, or a server close code): it counts for nobody, no rank points. */
  aborted?: boolean;
  /** The last connection that dropped during the match (seat and time), to tell a server drop (both at once) from a player who leaves. */
  lastDrop?: { seat: number; at: number };
  /** After the end, against a human: who asked for a rematch. It starts when both did; nobody is pulled off the end page before. */
  again?: boolean[];
  /** The running match has the rules of the mode "Classic" (public/probe.js); fixed at the start. */
  probe?: boolean;
  /** The room plays "Classic Alternativ" (public/squad.js): wished by whoever opened it, only on the test system. */
  alt?: boolean;
  /** Map choice (src/maps.ts), chosen by whoever opened an alt room; missing or '': today's map. */
  map?: string;
  /** Trial: who takes the same faction and strikes into the rematch, and how many matches of today each seat has won in this room. */
  keep?: boolean[];
  /** The faction the player chose for the bot; missing = by lot. It stays for the rematch. */
  botFac?: string | null;
  series?: { day: string; w: number[] };
  /** Ranked search, two accounts (docs/packages/ranked-luecke-spielsuche.md). Per seat: when it dropped out of a match older than a minute
   *  (null: not dropped; 0: dropped, but nobody was there when the time was up, no timer). */
  dropped?: (number | null)[];
  /** Deadline for the opponent to answer a reported own win. */
  winBy?: number;
  /** Deadline for the winner's numbers after the loser reported the loss; the match counts then in any case. */
  statsBy?: number;
  /** The match was decided because one player left. */
  forfeit?: boolean;
  /** Per seat: its connection really broke off and it has not joined again. */
  gone?: boolean[];
  /** Both were away at once: nobody can win by leaving until both are back; `apartBy`: only one came back, the match ends unrated then. */
  apart?: boolean;
  apartBy?: number;
  /** The waiting one dropped while the leaver's 60 s run: until then this is not yet "both away". */
  away?: { seat: number; until: number };
  /** The answer time of a reported win was started anew by a return (once). */
  winExtended?: boolean;
  /** The server ended a ranked match without rating it. */
  unrated?: boolean;
  /** The record of each signed-in player, read once at the start of a match (info window, public/match-info.js). */
  cards?: (PlayerCard | null)[];
}

/** The end-page data a browser reports (series, events, strength, names ...): only plain JSON of a sane size, else nothing is kept. */
function cleanDetail(x: unknown): string | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const series = Array.isArray(o.series) ? o.series.slice(0, 1200) : [];
  const events = Array.isArray(o.events) ? o.events.slice(0, 2000) : [];
  const keep = { series, events, placed: Array.isArray(o.placed) ? o.placed.slice(0, 4) : null /* what each player really built */, power: o.power ?? null, secs: Number(o.secs) || 0, names: o.names ?? null, facs: o.facs ?? null, stats: o.stats ?? null };
  try {
    const t = JSON.stringify(keep);
    return t.length <= 400_000 ? t : null;
  } catch { return null; }
}

/** Bumped when the rules change: a stored match of an older version restarts with the same players. */
export const VERSION = 848; // test system: speed, third round (one shape for all units and houses, a base section is one drawing again, fewer halts for new shaders). Before: test system: simpler shapes for units far away (four stages by size on the screen). Before: test system: speed, second round with Citadel first (same matches bit for bit; scenery out of sight is not drawn). Before: test system: conquer goes to larger residential areas, all framed; pictures of a multi selection whole. Before: test system: base artillery, loan drop by parachute, VIP button, building info under the pointer, larger labels. Before: test system: research star in Classic instead of the faction research. Before: test system: music left of the account, the account button shows only the picture. Before: test system: Café La Paloma on Citadel, +500 $/s for its holder. Before: test system: golden arrow over every VIP, all action pictures of the command center with the new models. Before: test system: tug of war on PC slimmer, the playtest entry closes other menu sections. Before: test system: 15 new menu pictures after famous photographs and paintings, 17 weaker ones removed, 88 in all. Before: test system: analysis view marks the buildings that can be taken, $ on those that bring money. Before: test system: search window over the blurred menu, no UI and enemy colour, light or dark only, 1,000 $/s base income for all. Before: test system: four Citadel menu pictures keep the top left calm for the title. Before: test system: unit cards of the command center with name and price only, sound on hover, no faction difficulty.
const MAP_LIMIT = { w: 64000, h: 24000 }; // the largest map of a match (official maps may be larger than those of the editor, LIM in public/map-data.js)
export const COUNTDOWN_MS = 3_000;
/** The longest wait for a slow browser to build the field before the countdown starts anyway. */
export const LOAD_MAX_MS = 15_000;
/** Time to choose a faction after both are ready. */
export const PICK_MS = 30_000;
/** Ranked draft: how long both chosen factions stay on the screen. */
export const DRAFT_SHOW_MS = 3_000;
export const TAC_MS = 15_000;
/** A bot never draws AURORA: it has only the radar truck, which attacks nothing and the bot does not buy. */
const BOT_FACTIONS = FACTION_IDS.filter((f: string) => f !== "aurora");
const drawBot = (): string => BOT_FACTIONS[Math.floor(Math.random() * BOT_FACTIONS.length)];
const twoOf = (fac?: string | null): string[] => { const k = ["strike", "emp", "gunship", "nuke"].filter((t: string) => tacOpen(t, fac)); /* lots and bots: the bot knows how to aim only these */ const a = k.splice(Math.floor(Math.random() * k.length), 1)[0]; return [a, k[Math.floor(Math.random() * k.length)]]; };
/** Against a human a pause lasts at most this long at a time; against the bot it lasts until resumed. */
export const PAUSE_MS = 30_000;
/** Two humans dropping within this time of each other: the server (deploy, lost room), not a player who leaves (Ben 20.12.2026). */
const DROP_TOGETHER_MS = 5000;
/** Matches without activity and without connections are deleted after this time. */
export const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;
/** An unchanged join renews the expiry at most this often. */
const TOUCH_EVERY_MS = 60 * 60 * 1000;
export const NAME_LENGTH = 20;
/** Ranked: a disconnect after this much of the match (real time, pauses not counted) can lose it. */
export const FORFEIT_AFTER_MS = 60_000;
/** Ranked: whoever stays away this long loses against the one who is there. */
export const FORFEIT_MS = 60_000;
/** Ranked: how long the answer to a reported own win, or the numbers of the winner, are waited for. */
export const REPORT_MS = 30_000;
/** Both were away: how long the one who came back waits for the other one. */
export const APART_MS = 60_000;
/** A reload or short network break of the one who waits for a leaver: that long the leaver's deadline runs on. */
export const BLIP_MS = 10_000;
/** Ranked: how far ahead of the clock of the server a reported tick may be (ticks at single speed: clock error of the browser). */
const TICK_SLACK = 180;
/** More actions than this in one match are refused (keeps storage and the replay of a late joiner bounded). */
const MAX_LOG = 6000;
/** Tactic-mode orders (`tac`) are limited so that clicking sprees cannot eat the log: per seat per second, and per team per match. */
export const TAC_PER_SEC = 8;
export const TAC_PER_GAME = 600;
/** The new "Classic" has no time limit (Bene 01.01.2027): a match beyond 30 minutes gets more of these orders in proportion, at most three times as many. */
const RT_HALF_HOUR = 30 * 60 * 60;

/** A line of the chat: at most 160 characters on one line, without control characters and without the marks that turn the direction of the text. */
const CHAT_PER_10S = 8;
const cleanChat = (t: unknown) => (typeof t === "string" ? t.slice(0, 400).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, " ").trim().slice(0, 160) : "");
const cleanName = (n: unknown) => (typeof n === "string" ? n.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, NAME_LENGTH) : "");
const cleanColor = (c: unknown) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : undefined);
/** One entry per seat. */
const per = <T>(g: Stored, v: T): T[] => g.players.map(() => v);
/** A room for two against two. */
const isDuo = (g: Stored) => g.players.length === 4;
/** The mode of the room, for the search, the statistics and the balance numbers. */
const modeOfRoom = (g: Stored): "tug" | "alt" | "classic" => (g.tug ? "tug" : g.alt ? "alt" : "classic");
const all = (a: unknown[] | undefined) => !!a && a.every(Boolean);
/** Two against two: whoever comes in gets the place next to the first player first. */
const DUO_ORDER = [0, 2, 1, 3];
const fresh = (): Stored => ({ v: VERSION, phase: "lobby", players: [null, null], seed: 0, startAt: 0, log: [], winner: null, endTick: 0, ready: [false, false] });

/**
 * One Durable Object per match, built to cost as little as possible: it is only a relay. It does NOT run the simulation and has no
 * alarm loop. It keeps seed, start time and the log of player actions, stamps each action with the tick it applies at (server clock
 * + leadOf) and forwards it. The browsers run the same deterministic simulation (public/rt.js) from seed and log.
 * Requests per match: one incoming message per click; storage: one write per action.
 */
export class GameRoom extends DurableObject<Env> {
  private g: Stored | null = null;
  /** Name of this room (the part after #/ in the link), told by index.ts: the admin page links to it so that a running match can be watched. */
  private gameName: string | null = null;
  /** When `touched` was last written (in memory; 0 after the room woke up). */
  private touchedAt = 0;
  /** Times of the latest `tac` orders per seat (memory only), for the rate limit TAC_PER_SEC. */
  private tacTimes = new Map<number, number[]>();
  /** The same for the orders of "Tauziehen" (TUG_PER_SEC). */
  private tugTimes = new Map<number, number[]>();
  /** The same for the lines of the chat (CHAT_PER_10S). */
  private chatTimes = new Map<number, number[]>();

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    this.gameName = request.headers.get("x-hf-game") ?? this.gameName;
    if (this.gameName) this.ctx.waitUntil(this.ctx.storage.put("gameName", this.gameName)); // kept, because the room may sleep before the end of the match
    const uid = request.headers.get("x-hf-uid") ?? undefined;
    let uname: string | undefined;
    try { uname = decodeURIComponent(request.headers.get("x-hf-name") ?? "") || undefined; } catch { uname = undefined; }
    server.serializeAttachment({ seat: null, uid, uname, avatar: request.headers.get("x-hf-avatar") ?? undefined, ua: request.headers.get("User-Agent")?.slice(0, 160) } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** For the lobby: is exactly one player waiting here for an opponent? */
  async isWaiting(): Promise<boolean> {
    const g = await this.load();
    return g.phase === "lobby" && !isDuo(g) && g.players.filter((p) => p !== null).length === 1 && this.online().some(Boolean);
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return send(ws, { type: "error", code: "bad" });
    }
    if (msg?.type === "clock") return Number.isFinite(msg.t) ? send(ws, { type: "clock", t: msg.t, now: Date.now() }) : undefined; // the browser measures the clock of the server (rt-session.js); nothing is read or written
    const g = await this.load();

    if (msg?.type === "join") {
      const att = ws.deserializeAttachment() as Attachment;
      const before = JSON.stringify(g); // a spectator or a reload with the same token and name changes nothing: then nothing is written (Cloudflare Free plan, docs/packages/cloudflare-sparen.md V2)
      if (msg.tug === true && g.phase === "lobby" && g.players.every((p) => p === null)) { g.tug = true; g.tugDraftOn = msg.draft === true; g.players = [null, null]; g.ready = [false, false]; g.alt = false; g.map = ""; }
      const cards = g.tug && loadoutOk(msg.cards) ? [...(msg.cards as string[])] : null;
      if (!g.tug && msg.size === 4 && g.phase === "lobby" && g.players.every((p) => p === null)) { g.players = [null, null, null, null]; g.ready = per(g, false); }
      if (!g.tug && msg.alt === true && g.phase === "lobby" && g.players.every((p) => p === null)) g.alt = true; // the new Classic is open on live (Ben 29.12.2026)
      // the map: the first player of an alt room decides (live: official maps only); a ranked match always plays today's map
      if (g.phase === "lobby" && g.players.every((p) => p === null)) g.map = g.alt && offeredMap(msg.map, this.env.STAGING === "1") && !(await this.isRankedRoom(g)) ? offeredMap(msg.map, this.env.STAGING === "1") : "";
      // a new seat needs a matching mode: in a "Tauziehen" room 11 valid cards, and a "Tauziehen" page never sits down in another room
      const noNewSeat = g.tug ? (g.tugDraftOn ? msg.tug !== true : !cards) : msg.tug === true;
      const seat = this.join(g, cleanName(msg.name) || cleanName(att.uname), msg.token, att, noNewSeat);
      if (seat !== null && cards && g.phase === "lobby") { g.tugCards = [...(g.tugCards ?? per(g, null))]; g.tugCards[seat] = cards; }
      ws.serializeAttachment({ ...att, seat } satisfies Attachment);
      if (seat !== null) { if (isAvatar(msg.pic)) g.players[seat]!.pic = msg.pic; else delete g.players[seat]!.pic; const z = cleanZoom(msg.picz); if (z !== 1) g.players[seat]!.picz = z; else delete g.players[seat]!.picz; }
      if (seat !== null && cleanColor(msg.color) && (g.phase === "lobby" || g.phase === "pick" || !g.players[seat]!.color)) g.players[seat]!.color = cleanColor(msg.color); // fixed during a match
      send(ws, { type: "joined", seat, size: g.players.length, alt: !!g.alt, map: g.map ?? "", token: seat === null ? undefined : g.players[seat]!.token, ...(g.tug ? { tug: true } : {}) });
      this.startIfFull(g);
      await this.draftIfRanked(g);
      if (seat !== null) await this.readPair(g);
      if (seat !== null) this.cameBack(g, seat);
      if (JSON.stringify(g) !== before) await this.persist(g); else await this.touch(g);
      this.broadcast();
      return;
    }

    const { seat } = ws.deserializeAttachment() as Attachment;
    if (seat === null) return send(ws, { type: "error", code: "spect" });

    if (g.tug && (msg?.type === "bot" || msg?.type === "pause" || msg?.type === "resume" || msg?.type === "speed")) return send(ws, { type: "error", code: "bad" }); // two humans, no pause, one speed

    if (msg?.type === "draft") {
      if (!g.tugDraft || g.phase !== "pick") return;
      const next = draftPick(g.tugDraft, seat, msg.round, msg.i, Date.now()) as TugDraft | null;
      if (!next) return;
      this.drafted(g, next);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "sum") return this.checkSum(ws, g, seat, msg);

    if (msg?.type === "resign") {
      if (!g.tug || g.phase !== "play") return;
      this.finish(g, 1 - seat, clockTick(g, Date.now()));
      g.forfeit = true;
      await this.settle(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "chat") {
      const text = cleanChat(msg.text), now = Date.now(), recent = (this.chatTimes.get(seat) ?? []).filter((t) => now - t < 10_000);
      if (!text || recent.length >= CHAT_PER_10S) return; // no error: the browser would take it for a refused order
      recent.push(now);
      this.chatTimes.set(seat, recent);
      this.sendAll({ type: "chat", seat, name: g.players[seat]!.name, text });
      return;
    }

    if (msg?.type === "name") {
      g.players[seat]!.name = cleanName(msg.name);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "flag") { // the player's own flag design (flag-designer): checked and bounded, both sides see it; null takes it away
      const flag = msg.flag === null ? null : cleanDesign(msg.flag);
      if (flag && forbiddenIn(flag)) return; // forbidden symbol (public/flag-check.js): the server never stores or shows it, whatever a client sends
      if (flag === undefined || (msg.flag !== null && !flag) || JSON.stringify(flag ?? null) === JSON.stringify(g.players[seat]!.flag ?? null)) return;
      if (flag) g.players[seat]!.flag = flag; else delete g.players[seat]!.flag;
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "fits") { // the workshop: checked and bounded here, cut to the tech slots by the rules (matchFits in createRt); fixed once the match starts
      if (g.phase === "play" || g.phase === "over") return;
      const fits = cleanFits(msg.fits);
      if (JSON.stringify(fits) === JSON.stringify(g.players[seat]!.fits ?? null)) return;
      if (fits) g.players[seat]!.fits = fits; else delete g.players[seat]!.fits;
      await this.persist(g);
      return;
    }

    if (msg?.type === "color") {
      const color = cleanColor(msg.color);
      if (!color || g.players[seat]!.color === color || (g.phase !== "lobby" && g.phase !== "pick")) return; // the colour is chosen before the game
      g.players[seat]!.color = color;
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "faction") {
      if (g.phase !== "pick" || g.loaded || !g.picks || g.picks[seat] || !PLAYABLE_IDS.includes(msg.faction)) return; // one choice, final (not a faction that is still to come)
      if (g.draft && g.draft.turn !== seat) return; // draft: not this seat's turn yet
      g.picks = [...g.picks] as (string | null)[];
      g.picks[seat] = msg.faction;
      if (cleanColor(msg.color)) g.players[seat]!.color = cleanColor(msg.color);
      if (!all(g.picks)) { if (g.draft) this.nextTurn(g, Date.now()); }
      else if (g.draft) this.showDraft(g, Date.now());
      else this.toTactics(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "botfaction") {
      const bot = g.players.findIndex((p) => p?.bot), f = msg.faction ?? null;
      if (g.phase !== "pick" || g.loaded || !g.picks || isDuo(g) || bot < 0 || g.players[seat]?.bot || g.picks[seat] || (f !== null && !BOT_FACTIONS.includes(f))) return;
      g.botFac = f;
      g.picks = g.picks.map((p, i) => (i === bot ? f ?? drawBot() : p));
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "tactics") {
      const keys = Array.isArray(msg.keys) ? msg.keys : [];
      if (g.phase !== "tac" || !g.tacPicks || g.tacPicks[seat] || keys.length !== 2 || keys[0] === keys[1] || !keys.every((k) => TACTICS.includes(k) && tacOpen(k, g.factions?.[seat]))) return; // one choice, final: exactly two different strikes
      g.tacPicks = [...g.tacPicks] as (string[] | null)[];
      g.tacPicks[seat] = [...keys];
      if (all(g.tacPicks)) this.begin(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "ready") {
      if (g.phase !== "lobby" || g.players.some((p) => p === null)) return;
      g.ready = [...(g.ready ?? per(g, false))] as boolean[];
      g.ready[seat] = true;
      this.startIfFull(g);
      await this.draftIfRanked(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "bot") {
      const want = isDuo(g) && Number.isInteger(msg.seat) && msg.seat! >= 0 && msg.seat! < 4 ? msg.seat! : null;
      const free = want === null ? g.players.findIndex((p) => p === null) : this.freeSeat(g, want) ? want : -1;
      // Only while waiting in the lobby, with a seat free, and only the three levels that exist.
      const level = msg.level;
      if (g.phase !== "lobby" || free === -1 || (level !== "easy" && level !== "medium" && level !== "hard" && level !== "veryhard" && level !== "tutorial") || (level === "tutorial" && isDuo(g))) return send(ws, { type: "error", code: "bad" });
      const label = { easy: ["easy", "leicht"], medium: ["medium", "mittel"], hard: ["hard", "schwer"], veryhard: ["very hard", "sehr schwer"], tutorial: ["tutorial", "Tutorial"] }[level];
      g.players[free] = { name: `Bot (${msg.lang === "en" ? label[0] : label[1]})`, token: crypto.randomUUID(), bot: level };
      this.startIfFull(g);
      await this.draftIfRanked(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "unbot") {
      if (!isDuo(g) || g.phase !== "lobby" || !g.players[msg.seat]?.bot) return;
      g.players[msg.seat] = null; g.series = undefined; // another opponent, another series
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "seat") {
      const to = msg.to;
      if (!isDuo(g) || g.phase !== "lobby" || !Number.isInteger(to) || to < 0 || to > 3 || to === seat || !this.freeSeat(g, to)) return;
      g.players[to] = g.players[seat]; g.players[seat] = null;
      g.ready = [...(g.ready ?? per(g, false))]; g.ready[to] = false; g.ready[seat] = false;
      for (const s of this.ctx.getWebSockets()) { // every connection of this player moves along
        const a = s.deserializeAttachment() as Attachment;
        if (a.seat === to) s.serializeAttachment({ ...a, seat: null } satisfies Attachment);
        else if (a.seat === seat) { s.serializeAttachment({ ...a, seat: to } satisfies Attachment); send(s, { type: "joined", seat: to, size: g.players.length, alt: !!g.alt, map: g.map ?? "", token: g.players[to]!.token }); }
      }
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "pause" || msg?.type === "resume") {
      this.pauseDue(g);
      const now = Date.now();
      if (msg.type === "pause") {
        if (g.phase !== "play" || g.pausedAt || now < g.startAt) return;
        g.pausedAt = now;
      } else if (g.pausedAt) this.resume(g, now);
      else return;
      await this.persist(g);
      if (g.pausedAt && !this.botMatch(g)) await this.ctx.storage.setAlarm(Math.min(g.pausedAt + PAUSE_MS, this.deadline(g)));
      this.broadcast();
      return;
    }

    if (msg?.type === "speed") {
      if (g.phase !== "play" || g.pausedAt || !SPEEDS.includes(msg.v)) return;
      const votes: number[] = [...(g.votes ?? per(g, 1))];
      votes[seat] = msg.v;
      g.players.forEach((p, i) => { if (p?.bot) votes[i] = msg.v; }); // a bot agrees to everything
      g.votes = votes;
      if (votes.every((v) => v === votes[0]) && votes[0] !== (g.speed ?? 1)) {
        const now = Math.max(Date.now(), g.startAt);
        g.speedTick = clockTick(g, now); g.speedAt = now; g.speed = votes[0];
        if (g.alt) { // the rules know it too: the situation cards wait real seconds
          const entry = rtEntry(Math.max(g.log.at(-1)?.tick ?? 0, Math.floor(g.speedTick) + leadOf(this.botMatch(g), g.speed)), seat, { type: "speed", v: g.speed });
          if (entry) { g.log.push(entry); this.sendAll({ type: "act", entry }); }
        }
      }
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "loaded") {
      if (!this.loadingNow(g) || !g.loaded) return;
      g.loaded[seat] = true;
      if (all(g.loaded)) this.endLoading(g, Date.now());
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "action") {
      if (this.pauseDue(g)) { await this.persist(g); this.broadcast(); }
      if (g.pausedAt) return send(ws, { type: "error", code: "paused" });
      if (g.phase !== "play" || g.log.length >= MAX_LOG * (g.players.length / 2)) return send(ws, { type: "error", code: "bad" });
      if (g.tug) return this.tugOrder(ws, g, seat, msg);
      // a human plays his own seat; the one human of a bot match may also play the bot's seat
      let team: Team = seat;
      if (msg.as !== undefined && msg.as !== seat) {
        const bot = msg.as as Team;
        if (!g.players[bot]?.bot || g.players[seat]?.bot || this.botHost(g) !== seat) return send(ws, { type: "error", code: "bad" });
        team = bot;
      }
      const last = g.log.length ? g.log[g.log.length - 1].tick : 0;
      const lead = leadOf(this.botMatch(g), g.speed), tick = Math.max(last, Math.floor(clockTick(g, Date.now())) + lead, lead);
      // the test cheats (+/- money) exist only on the test worker and locally: on the live site they never reach the log
      if ((msg.action as { type?: string } | undefined)?.type === "give" && this.env.STAGING !== "1" && this.env.DISCORD_FAKE !== "1" && !this.tutorialGift(g, seat, msg.action)) return send(ws, { type: "error", code: "bad" });
      const entry = rtEntry(tick, team, msg.action, g.map ? MAP_LIMIT : undefined); // another map may be larger than the Classic's field
      if (!entry) return send(ws, { type: "error", code: "bad" });
      const kind = (entry.a as { type: string }).type;
      if (kind === "speed") return send(ws, { type: "error", code: "bad" }); // only the server notes a change of speed
      if (kind === "tac" || kind === "tacnext" || kind === "kill") {
        const now = Date.now(), recent = (this.tacTimes.get(team) ?? []).filter((t) => now - t < 1000);
        if (recent.length >= TAC_PER_SEC || g.log.filter((e) => e.team === team && (["tac", "tacnext", "kill"].includes((e.a as { type: string }).type))).length >= TAC_PER_GAME * Math.min(3, Math.max(1, entry.tick / RT_HALF_HOUR))) return send(ws, { type: "error", code: "bad" });
        recent.push(now);
        this.tacTimes.set(team, recent);
      }
      g.log.push(entry);
      await this.persistLog(g);
      this.sendAll({ type: "act", entry });
      return;
    }

    if (msg?.type === "over") {
      const draw = !!g.tug && msg.draw === true;
      if ((!draw && msg.winner !== 0 && msg.winner !== 1) || !Number.isFinite(msg.tick)) return;
      const winner = draw ? null : (msg.winner as number), claim = winner ?? 2; // claims: 2 = draw, null = not reported yet
      const ranked = await this.rankedTwo(g); // asked before anything changes: other messages may arrive while the lobby answers
      if (g.phase !== "play" && g.phase !== "over") return;
      if (ranked) {
        this.pauseDue(g);
        if (msg.tick > clockTick(g, g.pausedAt || Date.now()) + TICK_SLACK * (g.speed || 1)) return; // a tick that has not happened yet
        if (g.phase === "play") {
          if (g.claims?.[seat] != null) return;
          const other = 1 - seat;
          if (winner !== seat) { // the own loss: the match is over; the winner's numbers may still come
            this.finish(g, other, msg.tick);
            if (g.claims?.[other] == null) g.statsBy = Date.now() + REPORT_MS;
          } else if (g.claims?.[other] === other) this.finish(g, other, msg.tick); // both claim the win: settle() sees the dispute
          else g.winBy = Date.now() + REPORT_MS; // the own win alone ends nothing
        }
      } else if (g.phase === "play" && !(winner === seat && this.tugAccounts(g) && g.dropped?.[1 - seat] && !this.online()[1 - seat])) this.finish(g, winner, Math.min(msg.tick, Math.max(0, clockTick(g, g.pausedAt || Date.now())) + TICK_SLACK * (g.speed || 1))); // never past the clock of the server
      // every browser reports what it saw; the result counts for the statistics only if both humans saw the same
      g.claims = [...(g.claims ?? per(g, null))] as (number | null)[];
      if (g.claims[seat] === null) {
        g.claims[seat] = claim;
        const st = msg.stats as unknown[] | undefined;
        g.cstats = [...(g.cstats ?? per(g, null))] as ([Flat, Flat] | null)[];
        g.cstats[seat] = Array.isArray(st) ? [cleanFlat(st[0]), cleanFlat(st[1])] : null;
        if (!g.detail) g.detail = cleanDetail(msg.detail);
        if (g.tug) { g.tugNums = [...(g.tugNums ?? per(g, null))] as (TugNums | null)[]; g.tugNums[seat] = tugNums(msg.tugStats); }
      }
      await this.captureBalance(g); // before settle: the rank points are still those from before the match
      await this.settle(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "restart") {
      if (g.phase !== "over") return;
      g.keep = [...(g.keep ?? per(g, false))] as boolean[];
      g.keep[seat] = !!g.probe && msg.keep === true && msg.cancel !== true && !(await this.isRankedRoom(g)); // ranked: the draft decides anew
      if (!this.botMatch(g)) {
        // against a human a rematch needs both: one click is only an offer, the other one keeps looking at the statistics and answers when he wants
        const again = [...(g.again ?? per(g, false))] as boolean[];
        again[seat] = msg.cancel !== true;
        g.again = again;
        if (!again.every((a, i) => a || g.players[i]?.bot)) { await this.persist(g); this.broadcast(); return; }
      }
      g.again = per(g, false);
      if (g.statsBy && !g.counted) { g.statsBy = Date.now(); await this.settle(g); } // a rematch never throws away a result that is not counted yet
      if (g.phase !== "over") return; // the other click already began the rematch
      this.clearDeadlines(g);
      if (g.tug) this.swapSides(g);
      g.phase = "lobby";
      g.ready = per(g, true); // asking for / accepting the rematch is the ready click
      g.log = []; g.winner = null; g.endTick = 0;
      this.clearSums();
      this.startIfFull(g);
      await this.draftIfRanked(g);
      await this.persist(g);
      this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    // 1005/1006 are reserved and may not be sent back.
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closing");
    } catch {
      // already closed
    }
    const g = await this.load();
    const att = ws.deserializeAttachment() as Attachment | null;
    if (g.phase === "over" && att && att.seat !== null && g.again?.[att.seat] && !this.online(ws)[att.seat]) {
      g.again = [...g.again] as boolean[];
      g.again[att.seat] = false; // whoever left no longer offers a rematch
      await this.persist(g);
    }
    if (g.phase === "lobby" && att && att.seat !== null && g.ready?.[att.seat] && !this.online(ws)[att.seat]) {
      g.ready = [...g.ready] as boolean[];
      g.ready[att.seat] = false; // whoever left is no longer ready
      await this.persist(g);
    }
    await this.dropCheck(g, ws, att, code);
    this.broadcast(ws);
  }

  /**
   * Server drop against player leaves (Ben 20.12.2026): a running match between two humans is "aborted" (not counted, no rank points) when the server
   * is at fault: a close code for server restart or error (1011 to 1014), or both humans dropped within DROP_TOGETHER_MS (a deploy or a lost room takes
   * everybody down at once). One player who leaves alone is not that: the match stays open as before and the other one is waiting for his report.
   */
  private async dropCheck(g: Stored, ws: WebSocket, att: Attachment | null, code: number): Promise<void> {
    if (g.tug && g.phase === "over" && att && att.seat !== null) return this.tugLeftAfterEnd(g, ws, att.seat, code);
    if (g.phase !== "play" || g.counted || g.aborted || !att || att.seat === null) return;
    if (isDuo(g) || g.players.some((p) => p?.bot) || !g.players[0] || !g.players[1]) return;
    const now = Date.now();
    const offline = !this.online(ws)[att.seat];
    const together = offline && !!g.lastDrop && g.lastDrop.seat !== att.seat && now - g.lastDrop.at <= DROP_TOGETHER_MS && !this.online(ws)[1 - att.seat];
    if (together || (offline && code >= 1011 && code <= 1014)) {
      g.aborted = true; g.counted = true;
      if (g.tug) { // unranked "Tauziehen" writes nothing but the end of the live entry
        this.liveEnd(g);
        return this.persist(g);
      }
      this.clearDeadlines(g);
      await this.captureBalance(g);
      try {
        await this.env.STATS.get(this.env.STATS.idFromName("main")).recordAborted({
          id: `${this.ctx.id.toString()}:${g.seed}`, kind: "human", names: [g.players[0]?.name ?? "", g.players[1]?.name ?? ""],
          uids: [g.players[0]?.uid ?? null, g.players[1]?.uid ?? null], ranked: !!g.players[0]?.uid && !!g.players[1]?.uid && (await this.isRankedRoom(g)),
          reason: together ? "both-dropped" : `close-${code}`, ver: g.v,
        });
      } catch (e) { console.error("aborted", e); }
    } else if (offline) {
      g.lastDrop = { seat: att.seat, at: now };
      g.gone = [...(g.gone ?? per(g, false))] as boolean[];
      g.gone[att.seat] = true;
      const held = (g.pausedAt || now) - g.startAt;
      if ((this.tugAccounts(g) || (await this.rankedTwo(g))) && g.phase === "play") {
        const on = this.online(ws); // asked again: the player may be back by now
        // "Tauziehen": who reported the own win and leaves does not save the one who left before
        if (!on[att.seat] && !on[1 - att.seat] && g.tug && g.claims?.[att.seat] === att.seat && g.dropped?.[1 - att.seat]) { /* the other timer runs on */ }
        else if (!on[att.seat] && !on[1 - att.seat]) {
          if (g.dropped?.[1 - att.seat]) g.away = { seat: att.seat, until: now + BLIP_MS };
          else { g.apart = true; g.dropped = undefined; g.away = undefined; }
        }
        else if (!on[att.seat] && held > FORFEIT_AFTER_MS) {
          g.dropped = [...(g.dropped ?? per(g, null))];
          g.dropped[att.seat] = now;
        }
      }
    }
    await this.persist(g);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.broadcast(ws);
  }

  /** A match of the ranked search between two accounts: only there the rules against dodging a loss apply. */
  private async rankedTwo(g: Stored): Promise<boolean> {
    const [a, b] = g.players;
    return !isDuo(g) && !!a && !!b && !a.bot && !b.bot && !!a.uid && !!b.uid && a.uid !== b.uid && (await this.isRankedRoom(g));
  }

  private finish(g: Stored, winner: number | null, tick: number): void {
    g.phase = "over";
    g.pausedAt = 0;
    g.winner = winner;
    g.draw = !!g.tug && winner === null;
    g.endTick = Math.max(0, Math.round(tick));
    g.winBy = undefined;
    if (g.probe && !g.unrated && winner !== null) { const day = new Date().toISOString().slice(0, 10), w = g.series?.day === day ? [...g.series.w] : [0, 0]; w[winner]++; g.series = { day, w }; }
  }

  private clearDeadlines(g: Stored): void {
    g.dropped = undefined; g.winBy = undefined; g.statsBy = undefined; g.forfeit = undefined;
    g.gone = undefined; g.apart = undefined; g.apartBy = undefined; g.away = undefined; g.winExtended = undefined; g.unrated = undefined;
    g.unratedWhy = undefined; g.diverged = undefined; g.draw = undefined; g.tugAway = undefined;
  }

  /** A player joins (again). Only after a real break does this change anything: the own timer ends, and the answer time of the other one's reported
   *  win starts anew, once per match. */
  private cameBack(g: Stored, seat: number): void {
    if (g.phase !== "play") return;
    this.endAway(g, Date.now()); // the alarm may be late
    if (g.away?.seat === seat) g.away = undefined;
    const left = !!g.gone?.[seat];
    if (left) { g.gone = [...g.gone!]; g.gone[seat] = false; }
    if (g.dropped && g.dropped[seat] != null) { g.dropped = [...g.dropped]; g.dropped[seat] = null; }
    if (g.apart) {
      if (this.online()[1 - seat]) { g.apart = undefined; g.apartBy = undefined; }
      else g.apartBy ??= Date.now() + APART_MS;
    }
    // the returning opponent of a reported win needs a moment to catch up before it can answer
    if (left && g.winBy && !g.winExtended && g.claims?.[1 - seat] === 1 - seat) { g.winBy = Date.now() + REPORT_MS; g.winExtended = true; }
  }

  /** The short break is over and its seat did not come back: both are away. */
  private endAway(g: Stored, now: number): void {
    const a = g.away;
    if (!a || now < a.until) return;
    g.away = undefined;
    const on = this.online();
    g.apart = true; g.dropped = undefined;
    if (on[1 - a.seat]) g.apartBy = now + APART_MS;
  }

  /** The next time a ranked rule is due (Infinity: none). All of them are stored, so they survive a restart of the object. */
  private deadline(g: Stored): number {
    const t: number[] = [];
    if (g.phase === "play") {
      // while the waiting one is briefly away, the leaver's deadline is carried out at its return (or dropped at the end of the break)
      for (const at of g.dropped ?? []) if (at) t.push(Math.max(at + FORFEIT_MS, g.away?.until ?? 0));
      if (g.away) t.push(g.away.until);
      if (g.apartBy) t.push(g.apartBy);
      if (g.winBy && !this.waitsForLeaver(g)) t.push(g.winBy);
    } else if (g.phase === "over" && g.statsBy && !g.counted) t.push(g.statsBy);
    return Math.min(Infinity, ...t);
  }

  /** Carries out what is due. True if something changed. */
  private async due(g: Stored): Promise<boolean> {
    const now = Date.now();
    if (this.deadline(g) > now) return false;
    if (g.phase === "over") {
      if (g.tug && g.winner !== null && !g.counted) { // the loser closed the page without a report and did not come back
        const loser = 1 - g.winner;
        if (!this.online()[loser] && g.claims?.[loser] == null) { g.forfeit = true; g.tugAway = true; }
        g.statsBy = undefined;
      }
      await this.settle(g);
      return true;
    }
    this.endAway(g, now);
    const on = this.online();
    for (const seat of [0, 1]) {
      const at = g.dropped?.[seat];
      if (!at || now < at + FORFEIT_MS || (g.away && !on[g.away.seat])) continue;
      g.dropped = [...g.dropped!];
      if (on[seat]) g.dropped[seat] = null;
      else if (!on[1 - seat] && !(g.tug && g.claims?.[1 - seat] === 1 - seat)) g.dropped[seat] = 0; // nobody is there: not counted
      else if (g.claims?.[seat] === seat) { // who left had reported the own win: that must not lose it, so nobody wins
        this.unanswered(g, seat, now);
        return true;
      } else {
        this.finish(g, 1 - seat, clockTick(g, g.tug ? at : g.pausedAt || now)); // "Tauziehen": the time played ends where the seat left
        g.forfeit = true;
        if (g.tug) g.tugAway = true;
        await this.captureBalance(g);
        await this.settle(g);
        return true;
      }
    }
    const claimer = g.claims?.findIndex((c, i) => c === i) ?? -1;
    if (g.apartBy && now >= g.apartBy) this.unanswered(g, claimer >= 0 ? claimer : on[0] ? 0 : 1, now);
    else if (g.winBy && now >= g.winBy && claimer >= 0 && !this.waitsForLeaver(g)) this.unanswered(g, claimer, now);
    return true;
  }

  /** The opponent of a reported win left and its 60 s are running: they decide, not the answer time. */
  private waitsForLeaver(g: Stored): boolean {
    const claimer = g.claims?.findIndex((c, i) => c === i) ?? -1;
    return claimer >= 0 && !!g.dropped?.[1 - claimer];
  }

  /** The server ends the match and it counts for nobody (no answer to a reported win, or the other one stayed away); `seat` only fills `winner`. */
  private unanswered(g: Stored, seat: number, now: number): void {
    g.unrated = true;
    this.finish(g, seat, clockTick(g, g.pausedAt || now));
    g.counted = true;
    this.ctx.waitUntil(this.env.STATS.get(this.env.STATS.idFromName("main")).liveEnd(`${this.ctx.id.toString()}:${g.seed}`).catch(() => {}));
    this.ctx.waitUntil(this.captureBalance(g));
  }

  /** The only alarm: the phases before and at the start, the ranked deadlines, the clean-up of an abandoned match. */
  async alarm(): Promise<void> {
    const g = await this.load();
    if (await this.due(g)) {
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "pick" && g.loaded && Date.now() >= (g.loadEnd ?? 0)) { // a browser took too long to build the town: the pick starts anyway
      this.endLoading(g, Date.now());
      await this.persist(g);
      this.broadcast();
      return;
    }
    const late = g.phase === "pick" && g.tugDraft ? (draftTimeout(g.tugDraft, Date.now()) as TugDraft | null) : null;
    if (late) { // "Tauziehen": a seat did not choose in time
      this.drafted(g, late);
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "pick" && g.pickEnd && Date.now() >= g.pickEnd) { // the 30 s are over: the factions are drawn by lot, the tactics screen follows
      const d = g.draft, picks = [...(g.picks ?? [])] as (string | null)[];
      if (d && !d.done) { // draft: only the seat whose turn it was gets one by lot; then the other one has its own 30 s, or both factions are shown
        picks[d.turn] ??= PLAYABLE_IDS[Math.floor(Math.random() * PLAYABLE_IDS.length)];
        g.picks = picks;
        if (all(picks)) this.showDraft(g, Date.now()); else this.nextTurn(g, Date.now());
      } else this.toTactics(g);
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "tac" && g.tacEnd && Date.now() >= g.tacEnd) { // the 15 s are over: the strikes are drawn by lot, the match starts
      this.begin(g);
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (g.phase === "play" && g.loaded && Date.now() >= (g.loadEnd ?? 0)) { // a browser took too long to build the field: the countdown runs on as planned
      g.loaded = undefined; g.loadEnd = 0;
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (this.pauseDue(g)) { // the end of a pause against a human
      await this.persist(g);
      this.broadcast();
      return;
    }
    if (this.ctx.getWebSockets().length === 0) {
      const touched = (await this.ctx.storage.get<number>("touched")) ?? 0;
      if (Date.now() >= touched + EXPIRE_MS) {
        this.g = null;
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.deleteAll();
        return;
      }
    }
    await this.ctx.storage.setAlarm(Math.min(Date.now() + EXPIRE_MS, this.deadline(g)));
  }

  /** Which seats have at least one open connection (a bot is always there). */
  private online(gone?: WebSocket): boolean[] {
    const on: boolean[] = (this.g?.players ?? [null, null]).map((p) => !!p?.bot);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone || socket.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      if (seat !== null) on[seat] = true;
    }
    return on;
  }

  /** Returns the seat for this player, reusing it if the token matches. */
  private join(g: Stored, name: string, token: string | undefined, who: Attachment, noNewSeat = false): Team | null {
    const account = (p: Player) => { if (who.uid) { p.uid = who.uid; if (who.avatar) p.avatar = who.avatar; } };
    const existing = g.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) {
      if (name) g.players[existing]!.name = name;
      account(g.players[existing]!);
      return existing as Team;
    }
    if (noNewSeat) return null;
    const free = isDuo(g) ? DUO_ORDER.find((i) => g.players[i] === null) ?? (g.phase === "lobby" ? DUO_ORDER.find((i) => this.freeSeat(g, i)) : undefined) ?? -1 : g.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    g.players[free] = { name, token: crypto.randomUUID() };
    account(g.players[free]!);
    return free as Team;
  }

  /** One human alone with bots: pause, speed and rematch need nobody else. */
  private botMatch(g: Stored): boolean {
    return g.players.some((p) => !!p?.bot) && g.players.filter((p) => p && !p.bot).length < 2;
  }

  /** Two against two, lobby: nobody sits here, or the player who did has left. */
  private freeSeat(g: Stored, i: number): boolean {
    return !g.players[i] || (!g.players[i]!.bot && !this.online()[i]);
  }

  /** The seat whose browser plays the bots: the first human who is there (rule in the browser: game.js botHost). */
  private botHost(g: Stored): number {
    const on = this.online();
    return g.players.findIndex((p, i) => !!p && !p.bot && on[i]);
  }

  /** Ends the pause and moves the start on by its length (at most PAUSE_MS against a human). */
  private resume(g: Stored, now: number): void {
    const held = now - (g.pausedAt ?? now);
    const shift = this.botMatch(g) ? held : Math.min(held, PAUSE_MS);
    g.startAt += shift;
    if (g.speedAt) g.speedAt += shift;
    g.pausedAt = 0;
  }

  /** True if a pause against a human has run out (and ends it). */
  private pauseDue(g: Stored): boolean {
    if (!g.pausedAt || this.botMatch(g) || Date.now() < g.pausedAt + PAUSE_MS) return false;
    this.resume(g, Date.now());
    return true;
  }

  private startIfFull(g: Stored): void {
    if (g.phase !== "lobby" || g.players.some((p) => p === null)) return;
    const tutorial = g.players.some((p) => p?.bot === "tutorial");
    if (!tutorial && !g.players.every((p, i) => p!.bot || g.ready?.[i])) return; // every human has to click ready, against the bot too
    g.ready = per(g, false);
    if (tutorial) { g.picks = [null, null]; this.begin(g); return; } // the tutorial has no factions
    g.phase = "pick";
    g.tugDraft = undefined;
    // Ben 21.12.2026: the shared loading screen comes BEFORE the faction pick: the browsers build the town of this match (its seed is drawn now), the shaders and the pictures; the 30 s of the pick start when both are done,
    // so the pick, the tactics and the start of the match run without load. At the latest after LOAD_MAX_MS the pick starts anyway.
    g.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    g.loaded = g.players.map((p) => !!p?.bot);
    g.loadEnd = Date.now() + LOAD_MAX_MS;
    g.pickEnd = 0;
    g.picks = g.players.map((p, i) => (p!.bot ? (!isDuo(g) && g.botFac) || drawBot() : g.keep?.[i] ? g.factions?.[i] ?? null : null)) as (string | null)[];
    if (all(g.loaded)) this.endLoading(g, Date.now());
  }

  /** From the faction pick to the tactics screen: whoever has not chosen a faction gets one by lot; bots choose their two strikes at once. */
  private toTactics(g: Stored): void {
    g.factions = (g.picks ?? per(g, null)).map((p) => p ?? PLAYABLE_IDS[Math.floor(Math.random() * PLAYABLE_IDS.length)]) as (string | null)[];
    g.picks = undefined; g.pickEnd = 0; g.draft = null;
    g.phase = "tac";
    g.tacEnd = Date.now() + TAC_MS;
    g.tacPicks = g.players.map((p, i) => (p!.bot ? twoOf(g.factions?.[i]) : g.keep?.[i] ? g.tactics?.[i] ?? null : null)) as (string[] | null)[];
    if (all(g.tacPicks)) this.begin(g);
  }

  /** Starts the match from the tactics screen (or from the lobby in the tutorial): whoever has not chosen gets two strikes by lot. */
  private begin(g: Stored): void {
    const tutorial = g.players.some((p) => p?.bot === "tutorial");
    if (g.phase !== "tac") g.factions = (g.picks ?? per(g, null)).map((p) => (tutorial ? (g.alt ? "aegis" : null) /* the Classic tutorial is played with Terra Magnum on both sides, so that its texts can name cards and prices */ : p ?? PLAYABLE_IDS[Math.floor(Math.random() * PLAYABLE_IDS.length)])) as (string | null)[];
    g.tactics = tutorial ? (g.alt ? [["strike", "emp"], ["strike", "emp"]] : [null, null]) : (g.tacPicks ?? per(g, null)).map((p, i) => p ?? twoOf(g.factions?.[i])) as (string[] | null)[];
    if (g.tug) { g.factions = per(g, null); g.tactics = per(g, null); } // "Tauziehen": the cards alone, no factions and no strikes
    { const fits = g.alt && !tutorial ? g.players.map((p, i) => { const fac = g.factions?.[i], f = fac && !p?.bot ? p?.fits?.[fac] : null; return f ? { [fac as string]: f } : null; }) : null; g.fits = fits?.some(Boolean) ? fits : null; } // the workshop: each seat's fits for the faction it plays
    g.picks = undefined; g.pickEnd = 0; g.tacPicks = undefined; g.tacEnd = 0;
    g.phase = "play";
    if (g.map?.startsWith("c:")) this.ctx.waitUntil(this.env.LOBBY.get(this.env.LOBBY.idFromName("main")).countPlay(g.map.slice(2))); // how often a community map is played
    g.probe = !g.tug && !isDuo(g) && (!tutorial || !!g.alt); // the mode "Classic" (Bene 24.12.2026): every match one against one; two against two keeps the rules without crates and cards; the tutorial only has them when it is the Classic tutorial (join with alt)
    g.keep = undefined;
    g.claims = per(g, null);
    g.cstats = per(g, null);
    g.detail = null; g.balSig = undefined; g.balId = undefined; // a rematch in the same room starts its own report
    g.counted = false; g.aborted = false; g.lastDrop = undefined;
    g.tugNums = undefined; g.tugArchived = false;
    this.clearDeadlines(g);
    this.clearSums();
    if (tutorial) g.seed = crypto.getRandomValues(new Uint32Array(1))[0]; // every other match got its seed when both clicked ready (the loading screen before the pick)
    g.loaded = undefined; g.loadEnd = 0;
    g.startAt = Date.now() + (g.tug && !g.tugDraft ? TUG_DRAW_MS : COUNTDOWN_MS + (g.tugDraft ? DRAFT_REVEAL_MS : 0)); // after a draft the drawing has been shown already // "Tauziehen" with the new rules: the drawing of the event is the countdown
    this.ctx.waitUntil(this.report(g));
    g.cards = undefined;
    this.ctx.waitUntil(this.readCards(g));
    g.log = [];
    g.winner = null;
    g.endTick = 0;
    g.pausedAt = 0;
    g.speed = 1; g.speedAt = 0; g.speedTick = 0; g.votes = per(g, 1);
  }

  /** Ends the loading wait: the countdown runs from `now`. */
  private endLoading(g: Stored, now: number): void {
    g.loaded = undefined;
    g.loadEnd = 0;
    if (g.tug && g.phase === "pick") {
      if (!g.tugDraftOn) return this.begin(g); // "Tauziehen": the countdown follows the loading screen at once
      g.tugDraft ??= newDraft(g.seed, eventOf(g.seed), now, TUG_DRAW_MS) as TugDraft; // the drawing of the event, then the draft
      return;
    }
    if (g.phase === "pick" && !g.draft && all(g.picks)) return this.toTactics(g); // rematch in Classic with the same factions: nobody has to pick
    if (g.phase === "pick") g.pickEnd = now + PICK_MS; // the 30 s of the faction pick start when everybody is built
  }

  /** "Tauziehen": a step of the draft; after the last round the decks are the cards of the match and the match begins. */
  private drafted(g: Stored, d: TugDraft): void {
    g.tugDraft = d;
    if (!d.done) return;
    const rounds = draftRounds(d.seed, d.event);
    g.tugCards = draftDecks(rounds, d.picks) as string[][];
    g.tugStrikes = draftStrikes(rounds, d.picks) as string[][];
    this.begin(g);
  }

  /** Draft: the other seat is on, with its own 30 s. */
  private nextTurn(g: Stored, now: number): void {
    g.draft = { first: g.draft!.first, turn: g.draft!.turn ^ 1 };
    g.pickEnd = now + PICK_MS;
  }

  /** Draft: both have chosen; the two factions stay on the screen for a moment before the tactics screen. */
  private showDraft(g: Stored, now: number): void {
    g.draft = { ...g.draft!, done: true };
    g.pickEnd = now + DRAFT_SHOW_MS;
  }

  /** A ranked match (one against one, the lobby says so) chooses its factions one after the other; who goes first is drawn. */
  private async draftIfRanked(g: Stored): Promise<void> {
    if (g.phase !== "pick" || g.draft || g.tug || isDuo(g) || g.players.some((p) => !p || p.bot) || !(await this.isRankedRoom(g))) return;
    const first = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
    g.draft = { first, turn: first };
  }

  /** The tutorial gives its player money for a task (public/tutorial.js), also on live: only money, only to oneself, only against the tutorial bot (such a match counts nowhere). */
  private tutorialGift(g: Stored, seat: number | null, action: unknown): boolean {
    const a = action as { res?: string; to?: number };
    return seat !== null && a.res === "money" && a.to === seat && !isDuo(g) && g.players.some((p, i) => i !== seat && p?.bot === "tutorial");
  }

  /** True while the match waits for a browser to build the field. */
  private loadingNow(g: Stored): boolean {
    return g.phase === "pick" && !!g.loaded && Date.now() < (g.loadEnd ?? 0);
  }

  /** The records of the two players for the info window of the new "Classic". One question to the statistics per match; kept in the memory and written with the next action, not in a row of its own. */
  private async readCards(g: Stored): Promise<void> {
    const uids = g.players.map((p) => (p && !p.bot ? p.uid ?? null : null));
    if (!g.alt || isDuo(g) || !uids.some(Boolean)) return;
    try {
      const cards = await this.env.STATS.get(this.env.STATS.idFromName("main")).cards(uids, "alt") as (PlayerCard | null)[];
      if (this.g?.seed !== g.seed) return; // the next match has begun
      this.g.cards = cards;
      this.broadcast();
    } catch (e) { console.error("cards", e); }
  }

  /** Tells the admin page that a match is running (best effort, never blocks the match). */
  private async report(g: Stored): Promise<void> {
    try {
      const tutorial = g.players.some((p) => p?.bot === "tutorial");
      if (tutorial) return;
      const bot = g.players.find((p) => p?.bot), side = (i: number) => (isDuo(g) ? [g.players[i], g.players[i + 2]] : [g.players[i]]).map((p) => p?.name ?? "").join(" + ");
      await this.env.STATS.get(this.env.STATS.idFromName("main")).liveStart(`${this.ctx.id.toString()}:${g.seed}`, isDuo(g) ? "duo" : bot ? `bot:${bot.bot}` : "human",
        [side(0), side(1)], g.factions ?? [null, null], g.v, this.gameName);
    } catch (e) { console.error("live", e); }
  }

  /**
   * The finished match for the balance numbers (docs/packages/auswertung-balance.md): every match, also with guests, bots and
   * invite links; two against two as its own mode "duo". Not the tutorial, not a match with a money cheat. Written when a report changes it.
   */
  private async captureBalance(g: Stored): Promise<void> {
    try {
      const mode = modeOfRoom(g);
      if (mode === "tug") return; // two humans never enter the balance numbers ("tug" there means the computer matches)
      if ((g.phase !== "over" && !g.aborted) || g.players.some((p) => p?.bot === "tutorial")) return;
      if (g.log.some((e) => (e.a as { type?: string }).type === "give")) return;
      const bot = g.players.find((p) => p?.bot);
      g.balId ??= crypto.randomUUID(); // before the first await: two reports that cross write the same record
      const kind = bot ? "bot" : (await this.isRankedRoom(g)) ? "ranked" : (await this.isSearchedRoom()) ? "normal" : "link";
      const humans = g.players.map((_, i) => i).filter((i) => g.players[i] && !g.players[i]!.bot);
      const claims = humans.map((i) => g.claims?.[i] ?? null);
      const { end, winner } = endOf({ aborted: g.aborted, unrated: g.unrated, forfeit: g.forfeit, winner: g.winner, claims });
      const { stats, checked } = agreed(humans.map((i) => g.cstats?.[i]));
      const sig = `${g.seed}:${end}:${winner}:${claims.filter((c) => c !== null).length}:${checked}`;
      if (g.balSig === sig) return;
      g.balSig = sig;
      const played = Math.max(0, clockTick(g, g.pausedAt || Date.now())); // the clock of the server: no report makes a match longer than this
      const dur = Math.round((g.aborted ? played : Math.max(0, Math.min(g.endTick, played))) / 60);
      const confirmed = confirmedBy({ forfeit: g.forfeit, bot: !!bot, winner, seats: humans.map((i) => i & 1), claims });
      const seat = (i: number) => seatRecord({ partner: isDuo(g) ? i ^ 2 : undefined, seat: i, fac: g.factions?.[i] ?? null, loadout: g.loadouts?.[i], tactics: g.tactics?.[i] ?? null, flat: stats?.[i & 1] ?? null, log: g.log, detail: g.detail, dur, alt: mode === "alt" && !isDuo(g) });
      const record: BalanceRecord = { id: g.balId, ts: Math.floor(Date.now() / 3_600_000) * 3_600_000 /* the hour only: no link to the history by the time */, ver: g.v, mode: isDuo(g) ? "duo" : mode, kind, bot: bot?.bot && BOT_LEVELS.includes(bot.bot) ? bot.bot : null, end, winner, dur, checked, confirmed, rating: [null, null], seats: g.players.map((_, i) => seat(i)) };
      await this.env.STATS.get(this.env.STATS.idFromName("main")).balanceRecord(record, isDuo(g) ? [null, null] : [g.players[0]?.uid ?? null, g.players[1]?.uid ?? null]); // no rank points in two against two
    } catch (e) { console.error("balance", e); }
  }

  /** "Tauziehen": the two accounts of the room, when both seats have one and they differ (the balance is for two friends). */
  private tugAccounts(g: Stored): [string, string] | null {
    const [a, b] = [g.players[0]?.uid, g.players[1]?.uid];
    return g.tug && a && b && a !== b ? [a, b] : null;
  }
  private async readPair(g: Stored): Promise<void> {
    const uids = this.tugAccounts(g);
    if (!uids) { g.pair = undefined; return; }
    try { g.pair = await this.env.STATS.get(this.env.STATS.idFromName("main")).tugPair(uids); } catch (e) { console.error("tug pair", e); }
  }
  /** Enters a finished match into the balance: rated, with a winner, and both browsers agree on it (or one side gave up). */
  private async settleTug(g: Stored): Promise<void> {
    this.liveEnd(g);
    const uids = this.tugAccounts(g), claims = g.claims ?? [null, null];
    if (!uids || g.unrated || g.winner === null || (!g.forfeit && claims.some((c) => c !== null && c !== g.winner))) { g.counted = true; return; }
    if (!g.forfeit && !claims.every((c) => c === g.winner)) return; // still waiting for the other report
    g.counted = true;
    if (g.tugAway) return; // the balance of the pair counts what it counted before
    const seed = g.seed;
    try {
      const pair = await this.env.STATS.get(this.env.STATS.idFromName("main")).tugResult(`${this.ctx.id.toString()}:${seed}`, uids, g.winner as 0 | 1);
      if (g.seed === seed) g.pair = pair; // a rematch may have begun meanwhile
    } catch (e) { console.error("tug pair", e); }
  }
  /** "Tauziehen": the match is over with the winner's report alone and the loser's page closes: after FORFEIT_MS away it counts (due()). */
  private async tugLeftAfterEnd(g: Stored, ws: WebSocket, seat: number, code: number): Promise<void> {
    const other = 1 - seat;
    if (!this.tugAccounts(g) || g.counted || g.unrated || g.winner !== other || g.claims?.[other] !== other || g.claims?.[seat] != null) return;
    if (this.online(ws)[seat] || (code >= 1011 && code <= 1014)) return; // another tab is still there, or the server is at fault
    g.statsBy = Date.now() + FORFEIT_MS;
    await this.persist(g);
  }

  /** "Tauziehen": the end of the match for the season and the lifetime numbers (tug-store.ts), once. It counts when both browsers agree or the
   *  server decided it (resigned, stayed away); only a match both agreed on is saved. Everything is read before the first await. */
  private async archiveTug(g: Stored): Promise<void> {
    if (g.tugArchived || g.unrated) return;
    const want = g.winner ?? 2, claims = g.claims ?? [null, null];
    if (claims.some((c) => c !== null && c !== want) && !g.forfeit) return; // the browsers disagree
    const agreed = claims.length === 2 && claims.every((c) => c === want);
    if (!agreed && !g.forfeit) return; // still waiting for the other report
    g.tugArchived = true;
    const game = `${this.ctx.id.toString()}:${g.seed}`;
    const uids = [0, 1].map((i) => g.players[i]?.uid ?? null) as [string | null, string | null];
    const winner = g.winner as 0 | 1 | null, dur = Math.round(g.endTick / 60);
    const replay = agreed && !g.diverged /* it would not compute the same again */ && g.tugCards?.[0] && g.tugCards[1] ? {
      game, uids, winner, dur, ver: g.v, rules: tugRulesVersion(),
      data: { seed: g.seed, loadouts: g.tugCards.map((c) => c && [...c]), v2: true, strikes: g.tugStrikes ?? null, log: [...g.log], ticks: g.endTick },
    } : null;
    if (!replay && !uids[0] && !uids[1]) return;
    const tooShort = !!g.forfeit && g.endTick < TUG_DECIDED_MIN_SECS * 60; // given up or left: no season points before that
    const nums = [0, 1].map((i) => g.tugNums?.[i] ?? tugNums(null)) as [TugNums, TugNums];
    try {
      await this.env.STATS.get(this.env.STATS.idFromName("main")).tugArchive({ game, uids, winner, dur, nums, replay, tooShort });
    } catch (e) { console.error("tug archive", e); }
  }

  /** "Tauziehen": the rematch is played from the other end. Players, their cards and their open connections change seats. */
  private swapSides(g: Stored): void {
    g.players = [g.players[1], g.players[0]];
    if (g.tugCards) g.tugCards = [g.tugCards[1], g.tugCards[0]];
    if (g.pair) g.pair = { w: [g.pair.w[1], g.pair.w[0]], last: g.pair.last === 0 ? 1 : 0, run: g.pair.run };
    for (const s of this.ctx.getWebSockets()) {
      const a = s.deserializeAttachment() as Attachment;
      if (a.seat === 0 || a.seat === 1) s.serializeAttachment({ ...a, seat: 1 - a.seat } satisfies Attachment);
    }
  }

  /** Counts the result for the signed-in players once both humans reported the same winner (one human against a bot: that one report). */
  private async settle(g: Stored): Promise<void> {
    if (g.aborted || g.phase !== "over") return;
    if (g.tug) { // unranked and link matches: no statistics, no rank points, no guest list; the balance of two accounts, season, lifetime numbers and the saved match
      const saved = this.archiveTug(g); // also after `counted`: a draw is agreed only with the second report
      if (!g.counted) await this.settleTug(g);
      return saved;
    }
    if (g.counted) return;
    if (g.winner === null) return;
    const trial = !!g.alt && !(await this.rankedTwo(g)); // the new Classic counts only from the ranked search
    if (g.counted) return;
    if (isDuo(g) || trial) g.counted = true; // two against two counts in no statistics and gives no rank points (V586)
    this.ctx.waitUntil(this.env.STATS.get(this.env.STATS.idFromName("main")).liveEnd(`${this.ctx.id.toString()}:${g.seed}`).catch(() => {}));
    if (isDuo(g) || trial) return;
    const claims = g.claims ?? [null, null];
    const bot = g.players.find((p) => p?.bot);
    const humans = ([0, 1] as const).filter((i) => g.players[i] && !g.players[i]!.bot);
    if (!g.forfeit && humans.some((i) => claims[i] !== null && claims[i] !== g.winner)) { g.counted = true; if (await this.rankedTwo(g)) g.unrated = true; return; } // browsers disagree: not counted
    const late = !!g.statsBy && Date.now() >= g.statsBy; // ranked: the loser conceded and the winner's report did not come in time
    if (!g.forfeit && !late && !humans.every((i) => claims[i] === g.winner)) return; // still waiting for the other report
    g.counted = true;
    if (bot?.bot === "tutorial") return; // the tutorial does not count
    const uids = g.players.map((p) => p?.uid ?? null) as (string | null)[];
    // a match with a player who is not signed in goes to the guest list of the admin page (no account, so no statistics of their own)
    const guests = humans.filter((i) => !uids[i]).length;
    if (guests > 0) {
      try {
        await this.env.STATS.get(this.env.STATS.idFromName("main")).recordGuest({ mask: humans.reduce<number>((m, i) => (uids[i] ? m : m | (1 << i)), 0), id: `${this.ctx.id.toString()}:${g.seed}`, kind: bot ? `bot:${bot.bot}` : "human", names: [g.players[0]?.name ?? "", g.players[1]?.name ?? ""], guests, facs: g.factions ?? [null, null], winner: g.winner, dur: Math.round(g.endTick / 60), ver: VERSION });
      } catch (e) { console.error("guest", e); }
    }
    if (!uids[0] && !uids[1]) return;
    try {
      // statistics count only when every human browser reported the same numbers for both teams
      const reports = humans.map((i) => g.cstats?.[i] ?? null);
      const agree = reports.every((r) => r && canon(r[0]) === canon((reports[0] as [Flat, Flat])[0]) && canon(r[1]) === canon((reports[0] as [Flat, Flat])[1]));
      const stats = agree && !g.alt ? (reports[0] as [Flat, Flat]) : null; // other prices and unit values: the new Classic keeps no unit numbers
      await this.env.STATS.get(this.env.STATS.idFromName("main")).record({
        id: `${this.ctx.id.toString()}:${g.seed}`, winner: g.winner as 0 | 1, uids: uids as [string | null, string | null], stats, dur: Math.round(g.endTick / 60),
        oppUids: [g.players[1]?.uid ?? null, g.players[0]?.uid ?? null],
        names: [g.players[0]?.name ?? "", g.players[1]?.name ?? ""], kind: bot ? `bot:${bot.bot}` : "human", mode: g.alt ? "alt" : "classic" /* "tug" returned above */,
        facs: (g.factions ?? [null, null]) as [string | null, string | null], ver: g.v, detail: stats ? g.detail ?? null : null,
        ranked: !bot && !!uids[0] && !!uids[1] && (await this.isRankedRoom(g)), // the lobby says it, never a browser
      });
    } catch (e) {
      console.error("stats", e);
    }
  }

  /** Whether the unranked search paired this match (else it came over an invite link). */
  private async isSearchedRoom(): Promise<boolean> {
    const name = this.gameName ?? (await this.ctx.storage.get<string>("gameName")) ?? null;
    return name ? this.env.LOBBY.get(this.env.LOBBY.idFromName("main")).wasSearched(name) : false;
  }

  /** Whether the ranked search paired this match, in the mode this room plays (the lobby remembers it by the id of the match). */
  private async isRankedRoom(g: Stored): Promise<boolean> {
    const mode = modeOfRoom(g);
    if (mode === "tug") return false; // no ranked search for "Tauziehen" yet (package P5)
    const name = this.gameName ?? (await this.ctx.storage.get<string>("gameName")) ?? null;
    return name ? this.env.LOBBY.get(this.env.LOBBY.idFromName("main")).wasRanked(name, mode) : false;
  }

  private async load(): Promise<Stored> {
    if (!this.g) {
      const stored = await this.ctx.storage.get<Stored>("game");
      const running = stored && (stored.phase === "pick" || stored.phase === "tac" || stored.phase === "play");
      const open = stored?.phase === "over" && !!stored.statsBy && !stored.counted; // a result that still has to be counted
      if (stored && stored.v !== VERSION && !running && !open) { // a match that is running is NOT reset by a new deploy (Ben 18.12.2026): the browsers hold the rules, the room only relays, so the two players finish on the version they started with (g.v stays the old one, also for the statistics)
        // Stored by an older version of the rules: same players, new match.
        this.g = { ...fresh(), players: stored.players, alt: stored.alt, map: stored.map, tug: stored.tug, tugDraftOn: stored.tugDraftOn, tugCards: stored.tugCards, tugStrikes: stored.tugStrikes, pair: stored.pair };
        this.startIfFull(this.g);
        await this.draftIfRanked(this.g);
      } else this.g = { ...fresh(), ...stored };
    }
    return this.g;
  }

  /**
   * One action of a running match: one row (`game`) and nothing else (Cloudflare Free plan: 100,000 rows written a day, docs/packages/cloudflare-sparen.md V1).
   * `touched` and the clean-up alarm are not renewed: they were set by the last persist, and a match lasts minutes against an expiry of 7 days.
   */
  private async persistLog(g: Stored): Promise<void> {
    this.g = g;
    await this.ctx.storage.put("game", g);
  }

  /** Nothing in the match changed (a spectator came, a player reloaded): at most refresh the expiry, and only once an hour. */
  private async touch(g: Stored): Promise<void> {
    this.g = g;
    if (Date.now() - this.touchedAt < TOUCH_EVERY_MS) return;
    await this.renew(g);
  }

  private async persist(g: Stored): Promise<void> {
    this.g = g;
    this.touchedAt = Date.now();
    await this.ctx.storage.put({ game: g, touched: this.touchedAt });
    await this.ctx.storage.setAlarm(this.nextAlarm(g));
  }

  /** There is only one alarm per room: the next phase end or ranked deadline, else the clean-up. */
  private nextAlarm(g: Stored): number {
    return Math.min(g.phase === "pick" && g.pickEnd ? g.pickEnd + 200 : g.phase === "tac" && g.tacEnd ? g.tacEnd + 200 : g.phase === "pick" && g.loaded && g.loadEnd ? g.loadEnd + 200 : g.phase === "pick" && g.tugDraft ? g.tugDraft.until + 200 : Date.now() + EXPIRE_MS, this.deadline(g));
  }

  /** `touched` and the alarm of the room (the next phase end, else the abandoned-match clean-up). */
  private async renew(g: Stored): Promise<void> {
    this.touchedAt = Date.now();
    await this.ctx.storage.put("touched", this.touchedAt);
    await this.ctx.storage.setAlarm(this.nextAlarm(g));
  }

  /** Everything a browser needs to run the match itself: seed, start time, the log of actions, and the server clock. */
  private broadcast(gone?: WebSocket): void {
    const g = this.g;
    if (!g) return;
    const online = this.online(gone);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      try {
        send(socket, {
          type: "state",
          state: {
            v: g.v, ph: g.phase, seat, seed: g.seed, startAt: g.startAt, loading: this.loadingNow(g), now: Date.now(), log: g.log,
            names: g.players.map((p) => p?.name ?? null), colors: g.players.map((p) => p?.color ?? null), flags: g.players.map((p) => p?.flag ?? null), bots: g.players.map((p) => !!p?.bot), botLv: g.players.map((p) => p?.bot ?? null), online,
            draft: g.phase === "pick" ? g.draft ?? null : null,
            factions: g.phase === "pick" ? (g.picks ?? per(g, null)).map((p, i) => (g.draft || (seat !== null && (i & 1) === (seat & 1)) ? p : null)) /* partners see each other's choice; in a draft everybody sees every choice */ : g.factions ?? per(g, null), picked: (g.picks ?? per(g, null)).map(Boolean), pickEnd: g.pickEnd ?? 0, botFac: g.botFac ?? null, tacEnd: g.tacEnd ?? 0, tacPicked: (g.tacPicks ?? per(g, null)).map(Boolean), tacChosen: g.tacPicks?.[seat ?? 0] ?? null, tactics: g.tactics ?? per(g, null), ready: g.ready ?? per(g, false), again: g.again ?? per(g, false), avatars: g.players.map((p) => zoomed(p?.pic ? avatarUrl(p.pic) : p?.avatar ?? null, p?.picz)), accounts: g.players.map((p) => !!p?.uid),
            probe: !!g.probe, alt: !!g.alt && !!g.probe, map: g.map ?? "", ...(g.fits && (g.phase === "play" || g.phase === "over") ? { fits: g.fits } : {}), series: g.series?.w ?? null, cards: g.cards ?? null,
            winner: g.winner, ...(g.forfeit ? { forfeit: true } : {}), ...(g.unrated ? { unrated: true } : {}), endTick: g.endTick, aborted: !!g.aborted, pausedAt: g.pausedAt ?? 0, pauseMax: this.botMatch(g) ? 0 : PAUSE_MS,
            speed: g.speed ?? 1, speedAt: g.speedAt ?? 0, speedTick: g.speedTick ?? 0, votes: g.votes ?? per(g, 1),
            ...(g.tug ? { tug: { pair: g.pair ?? null, v2: true, loadouts: per(g, null).map((_, i) => (g.phase === "play" || g.phase === "over" ? g.tugCards?.[i] ?? null : null)), strikes: g.phase === "play" || g.phase === "over" ? g.tugStrikes ?? null : null, draft: g.tugDraft && g.phase === "pick" ? { event: g.tugDraft.event, picks: g.tugDraft.picks, mine: seat === null ? null : g.tugDraft.now[seat], chosen: g.tugDraft.now.map((v) => v !== null), from: g.tugDraft.from, until: g.tugDraft.until } : null }, draw: !!g.draw, unrated: !!g.unrated, unratedWhy: g.unratedWhy ?? null } : {}),
          },
        });
      } catch {
        // socket already gone
      }
    }
  }

  private liveEnd(g: Stored): void {
    this.ctx.waitUntil(this.env.STATS.get(this.env.STATS.idFromName("main")).liveEnd(`${this.ctx.id.toString()}:${g.seed}`).catch(() => {}));
  }

  /** "Tauziehen": an order of this seat; only the listed kinds reach the log, at most TUG_PER_SEC a second and TUG_PER_GAME a match. */
  private async tugOrder(ws: WebSocket, g: Stored, seat: number, msg: { action: unknown; as?: number }): Promise<void> {
    const kind = (msg.action as { type?: unknown } | null | undefined)?.type;
    const allowed = typeof kind === "string" && (TUG_ORDERS.includes(kind) || TUG_ORDERS_V2.includes(kind));
    if (!allowed || msg.as !== undefined) return send(ws, { type: "error", code: "bad" });
    const now = Date.now(), recent = (this.tugTimes.get(seat) ?? []).filter((t) => now - t < 1000);
    if (recent.length >= TUG_PER_SEC || g.log.filter((e) => e.team === seat).length >= TUG_PER_GAME) return send(ws, { type: "error", code: "bad" });
    const lead = leadOf(false, g.speed), tick = Math.max(g.log.at(-1)?.tick ?? 0, Math.floor(clockTick(g, now)) + lead, lead);
    const entry = rtEntry(tick, seat, msg.action, undefined);
    if (!entry) return send(ws, { type: "error", code: "bad" });
    recent.push(now);
    this.tugTimes.set(seat, recent);
    g.log.push(entry);
    await this.persistLog(g);
    this.sendAll({ type: "act", entry });
  }

  /**
   * "Tauziehen": the two browsers report check sums of their simulation; they are kept in the socket attachments (no storage write) and
   * compared where tick and number of log entries agree. First difference: both replay the match ("resync"); second: not rated.
   */
  private async checkSum(ws: WebSocket, g: Stored, seat: number, msg: { tick: number; hash: number | string; n: number; v: number | string }): Promise<void> {
    if (!g.tug || (g.phase !== "play" && g.phase !== "over")) return;
    const short = (x: unknown) => (typeof x === "number" && Number.isFinite(x)) || (typeof x === "string" && x.length > 0 && x.length <= 32);
    if (!Number.isInteger(msg.tick) || msg.tick <= 0 || !Number.isInteger(msg.n) || msg.n < 0 || !short(msg.hash) || !short(msg.v)) return;
    const att = ws.deserializeAttachment() as Attachment;
    const sum = { t: msg.tick, h: String(msg.hash), n: msg.n }, ver = String(msg.v);
    ws.serializeAttachment({ ...att, ver, sums: [...(att.sums ?? []).filter((x) => x.t !== sum.t), sum].slice(-SUMS_KEPT) } satisfies Attachment);
    const others = this.ctx.getWebSockets().filter((s) => s !== ws).map((s) => s.deserializeAttachment() as Attachment).filter((a) => a.seat === 1 - seat);
    let changed = false;
    if (!g.unrated && others.some((a) => a.ver !== undefined && a.ver !== ver)) { g.unrated = true; g.unratedWhy = "version"; changed = true; }
    const clash = (g.diverged ?? 0) < 2 ? others.find((a) => a.sums?.some((x) => x.t === sum.t && x.n === sum.n && x.h !== sum.h)) : undefined;
    if (clash) {
      g.diverged = (g.diverged ?? 0) + 1;
      changed = true;
      if (g.tugArchived) this.ctx.waitUntil(this.env.STATS.get(this.env.STATS.idFromName("main")).tugDrop(`${this.ctx.id.toString()}:${g.seed}`).catch((e: unknown) => console.error("tug drop", e)));
      console.log("tug diverged", JSON.stringify({ count: g.diverged, tick: sum.t, n: sum.n, v: ver, seats: { [seat]: att.ua ?? "", [1 - seat]: clash.ua ?? "" } }));
      this.clearSums();
      if (g.diverged === 1) this.sendAll({ type: "resync" });
      else if (!g.unrated) { g.unrated = true; g.unratedWhy = "diverged"; }
    }
    if (!changed) return;
    await this.persist(g);
    this.broadcast();
  }

  private clearSums(): void {
    for (const s of this.ctx.getWebSockets()) {
      const a = s.deserializeAttachment() as Attachment | null;
      if (a?.sums) s.serializeAttachment({ ...a, sums: undefined } satisfies Attachment);
    }
  }

  private sendAll(msg: unknown): void {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        send(socket, msg);
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: unknown): void {
  ws.send(JSON.stringify(msg));
}
