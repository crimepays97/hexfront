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
export const VERSION = 833; // test system: unit cards of the command center with name and price only, sound on hover, no faction difficulty. Before: test system: 33 menu pictures shot on Citadel. Before: test system: citadel bonus, command center page of fortifications, medic truck heals two chosen units, radar scan gives VIPs away, HUD grips removed. Before: test system: VIPs in a row of their own in the command center. Before: test system: a VIP for every faction in the new Classic, no time limit there, building bonus in the map editor, menu pictures. Before: test system: four new tactic strikes, whole km/h in the new Classic, later air strike, taller card pictures, readable info window, UI size, softer command centre page. Before: test system: only one section of the main menu is open at a time on PC, command centre pages open beside the list. Before: test system only, never live: notebook of the playtests (F8, sheet after every match, main menu). Before: test system: Classic on PC, tiers stand upright beside their cards, lower band lower, wider top box. Before: test system: tug of war on PC in the new style, Light/dark option, command centre faction window. Before: test system: Classic on PC smaller, light grey sheet metal by day. Before: test system: menus and windows on PC in the new style. Before: test system: Dusk switch, Panzerfaust warhead. Before: test system: Classic on PC interface polish. Before: Classic on PC has a new interface, the Classic tutorial is locked for now. Before: test system: real surfaces and proportions on units, vehicles and emplacements, Mastodon with mine plough, headlights, DARIA renamed. Before: test system: Citadel faster, buildings no longer vanish, only the chosen map is loaded, editor undo and ranges, Javelin 55 m. Before: test system: "Tauziehen" headquarters have 100,000 health (rules 2), fortifications and wall breaker scaled; bottom bar without words, info window with symbols and cancel. Before: test system: ranges in metres, no ghost fights in the fog, the great radio tower's circle, conquer under fire, a waterfall on Citadel, the map window at once. Before: test system: "Tauziehen" field labels are placed once per picture: no stutter, no cut-off labels. Before: test system: the map "Citadel", the map menu with its info window, text chat, redrawn fog of war, 16 new menu pictures, Vostokgorod as a community map. Before: test system: the bazaar picture of a held house is no longer missing. Before: test system: vehicles drive freely with clearance and capture again, bases in the map editor, the template "Canyon City", ground and crash fixes of the editor. Before: test system: "Tauziehen" money crate, saving and storming, stored games with ghost and season, points by unit value, all units in the bar. Before: test system: new alarm when the enemy calls an air strike or a gunship. Before: test system: new sounds of the evaluation (models uncovered, breakthrough). Before: test system: new signals of Bene's when a research is started and when the evaluation books a bonus. Before: test system: the new "Sand Canyon" without the big square, with the great radio tower; the radio masts uncover a small circle and are taken in 10 s. Before: test system: "Tauziehen" buy bar in five blocks, new draft screen, calmer start, shorter unit life, points on your own side. Before: test system: map editor with terrain heights, the great radio tower, capture areas, own asset groups and the pieces of Vostokgorod; a loading screen per map. Before: test system: no second countdown for the situation cards (a random one), the hover sound of the menu for three wiki entries, the no-capture note only in the show room. Before: test system: "Tauziehen" buy bar in one row, info window always open, new prices, big draft timer, new draft pictures. Before: test system: new sounds for match end, commander level-up and an attack on an own building; Nunca Voltar is called "Rebellen"; computed clouds in the sky. Before: "Tauziehen" new draft and buy bar, own barbed wire, score and combo counter, field 25 % wider. Before: test system: "Tauziehen" slot-machine draft, drawn gear per card, kill combos with field marks and sounds, a bonus every 5 minutes. Before: test system: "Tauziehen" cards with their own range, speed and price, price in the draft, faster large battles, less graphics memory. Before: test system: "Tauziehen" early first delivery with more money, traps off in overtime, clearer hits, tutorial brought up to date. Before: test system: sharper picture on big screens (native resolution up to 4K, mild sharpening, under the SMAA switch). Before: test system: edge smoothing (SMAA) and more pixels on big screens, switch in the graphics options. Before: test system: the workshop "Werkstatt" (modules on unit types, picked on the model, price in the match). Before: test system: performance overhaul (bases as few drawings, path fields mended after a house falls, fog grid, a time limit for the rules per picture). Before: live release: "Tauziehen" for two with the new rules, map "Vostokgorod", air defense, research packages, Ctrl+W fixes. Before: test system: "Tauziehen" longer and wider lane, barbed wire, MG posts, lifetime of bought units. Before: test system: "Tauziehen" the three new units can be ordered. Before: research packages at half price, the air defense system "Luftabwehrsystem" (31.12.2026). Before: Bene's own sounds for starting a research, the GNSS licence, hovering a unit card and the counting of the briefing. Before: test system: "Tauziehen" minefields and dam break, new ground and water. Before: test system: "Tauziehen" card draft, event draw, three new units, rematch and match summary, new bottom bar. Before: "Tauziehen": the front line is calm and almost straight. Before: test system: "Tauziehen" fortifications on the house in four stages and three directions, and a wall breaker. Before: test system: water painted on a community map shows in the match. Before: test system: "Tauziehen" on a lane twice as long, a delivery every 15 s; the battle reads at a glance. Before: test system: a "Tauziehen" match for two can be saved (Shift+E) and recalculated. Before: test system: "Tauziehen" one against one by invite link; combat maths use the same trigonometry in every browser. Before: test system: the map "Vostokgorod" (eastern ghost town, river with three bridges, houses with a bonus). Before: live: Operation and the community maps are offered on live too. Before: live: Tauziehen (against the computer) is offered on live too. Before: live push: everything since V739; the map "Außenposten" is offered on live too. Before: the Machete Biker starts his run three times as far out, the duel simulator starts farther apart. Before: every weapon reaches three times as far (65 m assault trooper), shots fly three times as fast. Before: "Außenposten" is smaller with one road network and squares; shown metres are 34 units = 1 m. Before: every shown range, radius and distance is in metres (10 units = 1 m). Before: new Classic: bullets, tank shells and grenades fly twice as fast, rockets and artillery do not. Before: map editor: 32 photographed ground textures and a brush with a hard or soft edge. Before: action pictures: every faction has a wilder backdrop per tier, no blue sky in any of them. Before: map editor: a ruler (distance between two points). Before: "Außenposten" is longer, the bases are as wide as its ends. Before: houses score 1, 2 or 3 points, the target is their sum times 40. Before: "Außenposten" is larger with a simple outline. Before: new map "Außenposten" in the mode Classic (test system only). Before: the map is chosen before a match of the mode Classic, community maps (test system only). Before: new Classic: the map is the one Bene saved on 30.12. (six houses before the bases). Before: balance numbers for tug-of-war (report from the browser). Before: Tug-of-war round 3: longer field, fire trench, new look. Before: balance data per match, analysis tab on the admin page. Before: Tug of war: tutorial (test system only). Before: new Classic: bullets and tank shells fly another 25 % faster (SHOT_ALT.all). Before: new Classic: the Hoodlum reaches 1000, not 1100. Before: new Classic: MG nest, anti-tank post and artillery reach 500 farther (RANGE_ALT.fort). Before: new Classic: snipers reach another 1000 farther, all other infantry another 250, sniper bullets fly 25 % faster. Before: new Classic: hospital and bazaar take 20 s to capture (BOON.secs), a wheel over them, alerts. Before: new Classic: every unit reaches 250 farther, tanks 1000, Babushka and DARIA-2 1250, helicopters 750, tank shells fly 50 % faster (RANGE_ALT, SHOT_ALT; the ranges in the map editor too in sim.js), emplacements do not. Before: new Classic: the racketeer collects 200 $/s (before 100), with his research 280 (before 140). Before: main menu: the wiki is called "Kommandozentrale" (command center) with a new icon, the flag designer is opened from its foot. Before: new look of the style "Standard": calmer houses, light sand, units shimmer faintly in the colour of their side, also on the ground under them (switch in Options, Graphics); the fog of war is out of the game for now (RT.fog), with it the satellite station and the radio masts, which only lift fog. Before: Classic spawn line: sideways scrolling does not zoom, no sign left after a tap; Tug of war: buy five at once, number keys. Before: Classic: mouse wheel changes the spawn width; ranked reload fix. Before: new mode "Tauziehen" against the computer, test system only. Before: ranked: leaving a match counts, opponent search for the new Classic, one leaderboard per mode. Before: new Classic tutorial (20 steps), other modes show COMING SOON in the tutorial window; help, card, research and message texts match the rules. Before: live release of the outpost style. Before: fourth scenery style "Outpost" (map-theme.js, houses-outpost.js, props-outpost.js, world-outpost.js), picture only. Before: the new Classic is open on live. Before: live release: staging V568-V735 to main, one patch notes entry. Before: level III of a unit type from commander level 3 (before 5); grey arrow on a unit card when only the commander level is missing for level III; wiki: emplacements have the card of a unit, building texts of a row share their lines, artillery level 2 and 3 with the damage of the new Classic. Before: wiki: the numbers of a unit slide over its blurred picture instead of a popup; map editor: template "Classic V3", the map of the new Classic as it is played (maps/classic-v3.js). Before: new Classic: artillery deals 250 on level 2 and 500 on level 3; oil tower 100,000 (Krasny Vektor stays at 50,000), satellite station 200,000; the machete biker burns 0.25 oil per second. Before: vehicles with the strategy "hold" burn half the oil; the money display counts in steps of 100. Before: Protection racketeers knock at the doors (racket-fx.js), mouse pointer "Stahlpfeil" (cursor.js), closest zoom 24 instead of 14, thin dashed edge round a house being taken; new Classic: 10 % more commander XP, flatter levels, the Cartel boss gives XP instead of rate of fire, 100 deployment points on the field by tier instead of 80 units; prices, health and damage of twelve units. Before: hills and small mountains round the field (land-relief.js); new Classic: no names for units after kills. Before: lines on the health bars (hp-ticks.js), the land runs out into a grid (sim-edge.js), even seconds for the situation cards (sit-clock.js). Before: style 2050: rooms behind the panes (rooms.js), entrances with depth (door-2050.js). Before: no huge flames over the field. Before: no warning signals while the match stands still for the situation cards; new Classic: the supply crate falls half way between the foremost units of both sides, seen from base to base; the sizes of the style 2050 (taller houses, larger units) in Standard as well. Before: faster picture: far houses drawn together, no shadows of what is tiny or out of sight. Before: scenery style "2050" in the graphics options. Before: new Classic: the match stands still while the situation cards are chosen, new numbers of the snipers, Scorcher, Tigr and recruits, Krasny Vektor 1,000 $/s base income, free houses in the score box, situation cards in the middle of the screen. Before: orders that come too late no longer rebuild the town, many of them take one rebuild. Before: new Classic: tiers cost money alone, no commander level. Before: new Classic: commander XP for taking houses and the big square. Before: new Classic: nobody aims at a sandbag or HESCO block without a man behind it, only one that is stopped by it. Before: new Classic: the record of a wave keeps the cards as ordered (Shift + click orders it again). Before: the space bar is drawn in the spawn button. Before: new Classic: filling stations and radio masts belong to nobody at the start, strategy "conquer" with a goal of the player. Before: filling stations, radio masts and roads before the town. Before: card window: the number in brackets is the one of the same mode. Before: new Classic: prices of five units of Nunca Voltar. Before: new Classic: Guerillero 18 damage a shot; wiki: fortifications by price. Before: new Classic: house and building menus in the info window, alerts for own houses, camera on waves and units, boss card at the side. Before: recruiting house of La Familia, orders without the long wait (server clock), tiers cost money, new Classic: side cards without text, prices. Before: new Classic: 14 situation cards drawn by the state of the match, hold and take the centre, bot faction, hover infos, 3D buildings, cards in the wiki. Before: new Classic: win by K.O. (every house for 90 s), info window for money, oil and minimap; baby scene repaired and half as long. Before: new Classic: score box and commander pictures are one console. Before: new Classic: tiers opened with commander points, 10,000 points, shorter field; worker figure per faction, profile picture. Before: two more closing scenes (aliens, baby), no long freeze before them, graphics test repaired, card infos in Endless Spawn. Before: real surfaces in the normal graphics mode, unit window with large values and strategies, wave row from the start. Before: memory left over from loading is given back at the start of a match. Before: commander level instead of XP per unit type, prices of emplacements, strikes and Krasny's oil, less memory, capture wheel. Before: baked collapse, start money 100,000, RAM next to the FPS. Before: cards of the order bar show in the unit window. Before: fixed unit window and default layout of Classic, Delete key, workers 20,000. Before: spawn truck, Francotirador, XP levels per unit type with own models, artillery 200/350, Krasny income, click and EMP fixes. Before: six new menu pictures at the hospital, the bazaar and the square. Before: a block is its man's shield against fire from the front, no 25 % any more. Before: Classic without rising stakes, drop card with picture, capture notice, hospital and bazaar windows. Before: the modes are renamed (Classic, Endless Spawn 20s); Krasny 01 only as the start title; wiki with the numbers of Classic; own names for units (unit-names.js). Before: 691 // Classic Alternativ: the racketeer collects 100 $/s (research 140). Before: 690 // Classic Alternativ: the map "Classic Alternativ (Standard)", the big square to take, hospital and bazaar with a bonus. Before: 689 // Classic Alternativ: Shift over a card sets up to 50 at once, Space spawns the queue. Before: 688 // map editor: 24 oriental buildings, dirt track bends, Ctrl attaches flush, solid wire fence, "Big City Standard"; Classic Alternativ twice as long with a larger town, row preview for sandbags; spawn line, auto re-order. Before: 687 // queue, spawn button and spawn line of "Classic Alternativ"; field works on a grid of 100 (public/wall.js), outlines round the own buildings. Before: 686 // "Classic Alternativ" (public/squad.js); played situation cards go to the sides. Before: 685 // Operation: strike circle as in Classic, label under the hold seconds. Before: 684 // Operation: end turn computes the rest of the fight (op-view.js). Before: 683 // Operation: research in the head quarters (op.js research, op-view.js). Before: 682 // roads of any width (one more lane per cell), straight streets on the Operation map (map-data.js, base-roads.js, op-map.js). Before: 681 // map editor and Operation: no more lights of the match town on bare sand (hq-fx/lamps.js). Before: 680 // Operation: who holds which building and what it gives in pictures, camera on the chosen squad, unit info on click, squads take the roads, a larger map. Before: 679 // test mode Operation (rounds, three squads, citadel), only with the test cheats. Before: 678 // map editor: supermarket, small homes, factories, warehouses; before: map editor in the main menu; the mode Classic (crates, rising stakes, situation cards, veterans) for every 1v1; nine menu pictures; no more sound dropouts in large battles. Before: 676 // only what moves and shows has its place worked out in every picture (quick-matrices.js). Before: 675 // Gazprom shares are a research of Krasny Vektor again; wiki lines of Krasny Vektor and Nunca Voltar. Before: 674 // wiki: "technology-driven warfare" is the line under the Terra Magnum heading. Before: 673 // the wiki shows the worker among the units; a worker costs 40.000 and every further one 2,5 % more. Before: 672 // Pax Mafiosa gives armor, every research tree like the rebels' one. Before: 671 // wiki: the cartel boss property shows symbols and numbers. Before: 670 // wiki: new properties of La Familia, dollar mark on money units. Before: 669 // wiki: faction pages without description text, new properties of Terra Magnum. Before: 668 // the faction Terra Firma is now shown as Terra Magnum. Before: 667 // the green Terra Firma map is out of the random pick until it is developed further. Before: 666 // the house window named 200 more range on the roof, it is 100. Before: 665 // the smugglers' warehouse of La Familia: couriers carry diamond shards there, walk back and are paid at their own line. Before: 664 // the horizon of every action picture on the golden section; the Machete Biker opens the throttle earlier, smoother and faster and his engine howls; the music fades around the duel simulator. Before: 663 // Machete Biker: twice the acceleration, after a kill he breaks away, banks and comes back for the next man; all rebel research columns as short symbol cards. Before: 662 // research detail view in the whole column, in the match and in the wiki; tiers I and II, no operating hints; graphite instead of brown in the research window; new tunnel text. Before: 661 // every vehicle dies in its own way; two researches at once; Nunca Voltar "Tactical training"; DARIA-2 500 damage; research cards in the interface tones; compact rebel columns, two big tier III cards with own pictures; MG nest level 2 sounds and fires like level 1; anti-tank gun sounds like the Panzerfaust; RPG 200 damage every 4.8 s, also against air, both blast radii halved. Before: 660 // MG nest level 1 and 3: sustained fire sound and rate from Bene's recordings. Before: 659 // rebel research tree: yellow bars, two cards with unit picture and symbols. Before: 658 // no missile silo any more, the atom bomb needs no building. Before: 657 // atom bomb for every faction again. Before: 656 // wiki: action pictures on the fortification, building and strike cards. Before: 655 // wiki: faction banners on top of the faction pages. Before: 654 // the cartel boss's hideout is a rooftop villa (model-shelter.js). Before: 653 // DARIA-2 is tier IV (Bene 23.12.2026). Before: Nunca Voltar research tree: own action pictures behind its three branches (Bene 23.12.2026). Before: Guerrilla 20 damage, Hedge sniper every 2 s with a new shot sound (Bene 23.12.2026). Before: wiki: action pictures on the unit cards (Bene 23.12.2026). Before: wiki: big faction tiles with an action picture, no lead sentence (Bene 23.12.2026). Before: the Sicario's C4: three quick beeps and a new explosion (Bene 23.12.2026). Before: the pistol shot without the clicks: six clean shots instead of ten pieces (Bene 23.12.2026). Before: wiki without its close button: the wiki button in the menu bar closes it (Bene 23.12.2026). Before: sound mix: engines and the Cobra gun louder, Mosquito gun and bomb whistle quieter, own shot of the Hedge sniper (Bene 23.12.2026). Before: second map theme: meadows, asphalt, tall flats, wind turbines; picked at random per match (Bene 23.12.2026). Before: score box wider, no frame, no house symbol, thin ticker (Bene 23.12.2026). Before: selling a unit returns 30 % (Bene 23.12.2026). Before: score box: the points between the two names, smaller faction logos (Bene 23.12.2026). Before: patch notes: an X, below the menu bar (Bene 23.12.2026). Before: artillery guns for level 2 and 3, show room under the menu bar, no camera jitter, no blast rings, new Uzi sound and rate, DARIA-2 sounds, ranges of Volga and Scorcher (Bene 23.12.2026). Before: main menu: the centred title of the first load is gone (Bene 23.12.2026). Before: new Cobra and Vostok-7, helicopters drift, Nordstar, planes fly twice as high, Cobra range 1000 (Bene 23.12.2026). Before: wiki: emplacements in the faction’s look with a switch for level 1 to 3 (Bene 23.12.2026). Before: new paint for the Krasny vehicles (Bene 23.12.2026). Before: Every unit sees 1.75 times its range (before 2.4), view buttons below the minimap clickable again (Ben 23.12.2026). Before: wrench on the tunnel digger card, calm backdrop on the cards of La Familia (Bene 23.12.2026). Before: Nunca Voltar: the +100 range is part of the base numbers (no change in reach), Hedge sniper 50 damage (Ben 23.12.2026). Before: DARIA-2 can be bought (Terra Firma, Tier III, 650,000 + 60 chips) (Bene 23.12.2026). Before: the missiles of the DARIA-2 slide out of their canisters and arc onto the target (Bene 23.12.2026). Before: MG nest and anti-tank gun: level 2 for 200,000 with fixed damage and range and a new weapon per faction, level 3 raised too (Bene 23.12.2026). Before: MG nest, anti-tank gun and artillery have their own models per faction, seated gunners no longer float, the Narco pickup no longer lights up when it fires (Bene 23.12.2026). Before: Detailed bases run smoothly again, Volga/Babushka fire their own rockets, Javelin from the tube, slimmer bombs, ranked faction draft, wiki fades (Bene 23.12.2026). Before: La Familia's vehicles redone, fir green tanks, ten Hoodlum outfits, the Matador sounds like the battle tank (Bene 23.12.2026). Before: menu bar lower, wiki under it in its colours with logo tabs, new stance signs, no slow motion after the match, two new menu pictures (Bene 23.12.2026). Before: far more detailed infantry, vehicles, head quarters and bases; new score box and in-game buttons, main menu rearranged (Bene 23.12.2026). Before: a metal hit when both are ready and the flash into the faction pick begins (Bene 23.12.2026). Before: the machine guns of vehicles and helicopters are seamless loops in the rhythm of their cooldown (Bene 23.12.2026). Before: Zar 1500 HP (Bene 23.12.2026). Before: the Planierpanzer sounds like the battle tank (Bene 23.12.2026). Before: flamethrower loops of Scorcher and Lobster (Bene 23.12.2026). Before: helicopter rotor, Vostok-7 rocket launch and impact (Bene 23.12.2026). Before: new gun sounds for six units, fire rates of Bufalo, Technical and BTR-97 to the recordings (Bene 23.12.2026). Before: bomber bombs: whistle and explosion (Bene 23.12.2026). Before: new shell impact of the battle tank (Bene 23.12.2026). Before: HUM-R: new gun sound, 8 shots a second at 21.4 (Bene 23.12.2026). Before: new driving noise (Bene 23.12.2026). Before: air strike: one bomb for 300, pilot call and new approach/explosion (Bene 23.12.2026). Before: K2-Volga: new launch, flight and impact recordings (Bene 23.12.2026). Before: a category key only switches the menu (Bene 23.12.2026). Before: key menu: faction logos, trash can, no footnote (Bene 23.12.2026). Before: every key can be bound (Bene 23.12.2026). Before: balance: blast wave 1100 flat, cheaper strikes, HUM-R, Volga, double oil for Terra Firma vehicles and more (Bene 22.12.2026). Before: options window with own key bindings, loading spinner, zoom to the cursor, match interface in the menu look (Bene 22.12.2026). Before: main menu fades in. Before: two against two: 5000 points, wider field, statistics per player. Before: two against two: shared base, four players. Before: missile silo for the atom bomb (Terra Firma, Krasny Vektor), Krasny 01 in the main menu. Before: action pictures on buildings, fortifications and tactics (Bene 22.12.2026). Before: action pictures on the unit cards, resources below the money, music silent around the atom bomb, house collapse sounds, main menu without freeze (Bene 22.12.2026). Before: Day and night, atom bomb with blast wave, tactical strikes in the show room and duel, money bottom left. Before: Faction choice: every faction has its own picture. Before: Faction choice: new framing of the battle scenes, wider cards. Before: New emblem for Nunca Voltar. Before: Units wiki: stat symbols right beside their numbers. Before: Firing demonstration shows the big stats of the unit. Before: Duel simulator in the units overview. Before: The Rebels are called Nunca Voltar. Before: Units overview: click a unit for a full-screen firing demonstration in an empty room. Before: All Tier III and IV units +100 range, field ambulance heals 20 HP/s within 600. Before: HUM-R, new Tier II unit of Terra Firma. Before: Recoil animation for tanks and artillery. Before: Drug Cartel renamed La Familia. Before: Faction pick: all faction names larger and brighter. Before: Recruit squad 80 HP per man. Before: Faction/tactic pick: WebP scenes, blur, Cartel name white and larger. Before: Rebels: workers +5 % each too. Before: Rebels: no chip factory card any more (like the Cartel and Krasny Vektor), Panzerfaust 250 damage instead of 300 (price stays 200K). Before: Terra Firma: half chips per factory level, workers +5 % each. Before: Main menu slideshow as WebP (2.2 MB), blur behind text boxes. Before: Money display larger, income line no longer wraps. Before: Elite soldier range 800. Before: Javelin sounds: real launch, flight and hit recordings. Before: Faction pick: logos on the golden section, cards show three advantages; main-menu slideshow images re-encoded (mozjpeg q78, 29.6 -> 22.2 MB). Before: New HUD symbols (money, oil, chips, scrap, strategy, views, waves) replace pixel pictures and text characters. Before: Durchschlag (penetration) cancels the target's Panzerung (Tier III 10, Tier IV 20); battle scenes behind the tactic cards. Before: New ingame UI (top bar with gear menu, buy band with category tabs and wave strip, minimap with view and strategy strips; old layout via ?ui1), developer note in the main menu is a small button that unfolds on click. Before: New faction emblems (shield, rhombus, cog ring, tunnel portal; one colour, readable at 32 px). Before: Dune waves round the map removed (sand drifts at the field edge, big sand humps of the plain). Before: Town paths faster (same ways), defence mode: path searches staggered over several ticks. Before: Faster big battles: wrecks are drawn as merged meshes, fallen soldiers lie still, geometry of removed wrecks/corpses is freed (memory leak). Before: Natural field edge (sand drifts, boulders, shrubs, palms instead of the fence); snipers tier II; Narco pickup 300k; Sicario armour 1. Before: Engine drones for Mastodon, tanks, Technical, Narco pickup, boss SUV, Tigr and machete biker; six kill cries for soldiers. Before: Main menu developer note: centered, smaller box, placed lower. Before: Menu slideshow: 40 scenes (10 per faction), 20 new ones in the real desert town incl. cartel boss, Krasny derricks replaced. Before: Main menu title in a modern, rough condensed look. Before: Main menu buttons (find opponent, invite, bot) see-through over the slideshow. Before: Main menu background slideshow: 20 action scenes (5 per faction) in 4K. Before: Faction pick cards get action scenes as background. Before: Money icon on cards, larger card pictures, new faction logos. Before: Babushka range 1200 -> 1450. Before: Game menus back to their old size (zoom 1.1), text stays 15 % larger. Before: Game menus 15 % smaller with 15 % larger text, tier colour fills the unit card background. Before: Racketeer is simply called Erpresser. Before: Unit lifetime 7 ticks (140 s) instead of 8. Before: Game menus (units, buildings, fortifications, tactics, strategy bar, wave symbols, card pop-up) in the look of research and unit wiki: slate plates, gold titles, big picture cards with name and price. Before: Unique buildings in the base fronts, wave strategy menu, racketeer lag fix, faction pick fade. Before: Each faction gets its own base front (public/base-front.js). Before: Wave symbols: a white bar under the health bar shows the remaining lifetime; double click jumps the camera to the wave. Before: Wave symbols next to the unit menu: click selects the living units of a wave, with a health bar for the whole wave. Before: Closing scene: the two generals stay face to face at their sides of the table and toast across it (they no longer stand together at one end). Before: Smuggler and extortionist: 10 damage per shot (was 15). Before: Defence: units spread over an area behind the town edge with a view on the field, tanks at the edge, infantry ducks into cover and looks out. Before: Rank display floor 100 (shownRating); Tactic modes: Standard/Defence/Attack per unit (keys 1/2/3, Ctrl+A, Ctrl+drag, bar with mode of the next wave, head symbols from zoom 0.9; camera hotkeys 1-4 removed). Before: // Cartel boss is no card: he stands in his hacienda from the start, the player sends him to a house, he lives once. Units overview: every unit card has a large action picture over its whole face, Armor (tier II 5, III 10, IV 20), symbols on every unit value, a second match in the same tab no longer freezes,Closing scene: slow camera orbit round the table while the statistics show, the generals laugh and toast with champagne,Cartel boss hideout: roof pool for 1 million as part of the hideout model, HQ mode: explosion smoke as bounded sand cloud, fireball without hard ground edge, dust in several clouds, white ground streaks gone, Loading screen BEFORE the faction pick (town, shaders, card pictures are built then; pick, tactics and match start run without load), old smoke without a second dark layer and in lit grey. Flags and banners stand on the top roof of their house (they floated one storey high over houses with a set-back top storey, 14 of 62). Sound loaded on demand and smaller (22 -> 9.7 MB, next music track late, effects one by one), audio cache header, both-ready flash runs on the compositor, match start behind the loading screen (shaders in slices, card pictures, loaded only when everything is built), far stage as instances (vehicles and soldiers), desert looks Halcon/Vostok/Radar/Biker, olive Cobra/Bomber, Boss SUV, old explosion sprites removed (real-fx only), Radar truck windscreen, Helicopters and heavy vehicles no longer nod (acceleration smoothed twice), Mosquito, ambulance, Narco pickup and Technical in desert look, Vehicles in desert look (team colour as stripe), far stage for vehicles (less frame time), burning smoke column, smoke and dust as lit puffs, rifle and machine gun muzzle fire with sparks,Krasny: oil sells for 20x again, oil use of the Krasny vehicles raised (Tigr 3, BTR/Zar/Babushka 8, Vostok 10, Volga/Lobster 15, Lobster +5 and Scorcher 0.5 while shooting), Babushka: reload 10 s -> 7.5 s,Babushka: impact sound (whistle and explosion) for every rocket,13-launch Katyusha sound kit for the rockets, speed 90 -> 70,Realistic explosions and new craters (ragged rim, deep core, size by strength), Flag designer: bolt shape removed, forbidden symbols (hooked cross, SS runes, wolf hook) are detected and refused, Cartel text without speed bonus, Krasny sells oil at 25 times the price again, Atom bomb: real explosion recording at the impact, louder shell shock,Krasny: Gazprom research became a trait (800 $/s per oil tower level), oil price back to 20 times, Quicksell button under oil and chips (last sell percent, default 50), bigger and airier head quarters research window, Krasny sells oil at 25 times the price (was 20), Opponent-found screen: slam-in cards, VS shock rings, ring and READY stamp on accept, both-accepted launch flash,Windows-style windows (drag, pin, reset UI, saved positions), head quarters card opens research, building pictures per faction, weapons factory renamed vehicle factory, unit bar tiers as rows, resources with bar head,Atom bomb: shell shock shortened to 6 s,Atom bomb: new shell shock recording (20 s, quieter gain),Research view: own picture on the OPEC deal and field hospital cards,Research view: bigger names, centred headings and decision names,Research view: lines from the tier II preconditions to the tier III decision,Research view: own picture on each tier III decision card,Research view: background picture behind the tier III decision too,Research view: a background picture behind every branch,Mastodon shell impact: new sound (recording),Start page rearranged: big title, gold main match button, flat side bar, developer note as a card, Discord button bottom right, Research view: columns as separate bands, tier III decision labelled on the left, recruit card picture shows two men, Page headers unified (Close left), account card in the main menu, Mastodon: new gun shot sound (recording),Terra Firma battle tank: new shot sound (recording),Assault soldier: dull tone removed from the shot sound,English research-complete voice line,Molotov bottle: own impact sound (recording),Technical: M2 Browning sound, fire rate 0.15 s and damage 12.5 (same DPS),Artillery emplacement stands bigger at higher levels,Artillery shells throw up soil, sand and rocks,Atomic bomb: ringing in the ears for everybody, Zar: own shell impact sound,Boss move: the SUV drives straight to the new house, guards stay at the hideout,Burning wrecks do no damage any more (only the look stays), Burning wrecks: a destroyed ground vehicle leaves a small fire (radius 30, 10 HP/s, 5 s) and its flames are smaller, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */, Boss hideout can be evacuated and moved, Match time limit 30 min, Order trimmed when places bonus ends, End screen: the best unit is a live 3D model instead of a blurry picture, Recruit squad of Krasny Vektor: two men per card, three with the conscription decree, Camera modes on the keys 1 to 4 (normal, analysis, action, cinema) with buttons top left, the unit hotkeys are gone, Double click highlights all units of the same kind, helicopters can be clicked on the model, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Match time limit 30 min, Order trimmed when places bonus ends, Winner crowned at once, Points shown in full again, Boss hideout can be shot, Ochotnik tier II 200.000 and elite sniper look, HQ rework (fire from one flame kit, blasts, depth of field, benchmark), Unit overview: every faction page same blocks, own emplacements and buildings shown, Discord invite; Faction pick menu, build-site fix, discount shown in unit bar, Discounts by vehicle/air instead of tier, Building condition shown on research cards, Green discount tag on unit cards, Weapons factory menu: discount and upgrade only, Research bonuses as lists, Research conditions Krasny/Terra/Cartel, Pax Mafiosa Hoodlum level-up, Krasny worker 250, Rebels: recruit/recycling swapped, Flicker fix in performance mode (analysis wipe), Only one research at a time, Krasny without chips, Rebel tree and sniper camo, factory/airfield discounts, Card HP shows research, Narco armour model, Cartel: Hitman network research, Cartel: Capo decree removed, Terra Firma: ERA removed, Krasny research slimmed, Research window: slimmer head, Units menu shows research tree, Research: forks as own red decision block, Units menu without AURORA, Units menu: big faction tiles, Boss hideout 2000 HP instead of 5000; Narco junta gate, Briefing shake off, No shared researches, Boss hideout, research tidied (13 removed), emplacement upgrades for money, radio recon in the satellite station, Cartel without microchips; // Units overview: page per faction; End screen: best unit with model, top 3 trained; Rebels: range bonus +100 (was +200); Rebel vehicles +100 base range (Technical 800, armoured cart 900, dozer tank 1000, DIY helicopter 750); large tunnel exit: spawning at the base can be chosen again; Sicario (Cartel tier II, C4), Hoodlum brakes 80 % later; Drug lab: diamond shards (3 levels, 10.000 $ build), smuggler pays only the shards; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3 HQ: lamp and fire light toned down, house walls no longer orange; unit cards checked in game; Mounted Guerillero 30 damage like the Guerillero; Rebels: +200 range for every unit, Guerillero +10 damage, Hecken sniper +20 damage, mounted Guerillero 110k; Ranked: no daily limit per pair (a repeat counts half), Sound page music slider; No research centre, factory and airfield bought first (Cartel and Rebels: own models, 150k); Sound page /sound for the test system (mixer, stage, levels per sound saved in the test database; levels can be baked into the game); rebels: up to 3 large tunnel exits, a click picks the spawn point; high-quality mode: graphics menu (performance/normal/HQ) with benchmark, colour grading, anti-aliasing, lens, sun rays, heat haze, sky reflections on glass, contact shadows, lights from shots and blasts, lamps, oil, dust, smoke and fire, blasts, vehicle death blast, house damage, town life, unit motion; hologram leftovers removed; Factory Tier IV discount; Weapons factory 3 levels; Weapons factory building; Research trees per faction; Faction head quarters; Mosquito gun swing half speed, soft; Mosquito turret swings 60 degrees; flag designer undo/redo, banner turned; flag designer (own flag on bases and houses); unit menu open by default; Mosquito minigun: sound, 15 shots/s, run-up; MG nests: Browning shot; bullet hit sound half as loud; Shutters as pairs that fit the window, round sandbags; Ranking: rank points, ranked search, leaderboard; Barracks row finer (tents, trucks, tanks, containers, roof deco per compound); Air strike radius +50%; Uzi much quieter, artillery a little louder; Artillery twice as loud, Uzi quieter; Zarewitsch renamed Zar, new Zar gun sound; Artillery shot sound from a real recording; Artillery sounds: launch, whistle ends with the flight, bang on the impact; world: finer barrels, crates and baskets; world: finer jars, tyres, pots and awnings; Racketeer 100 HP; Faction texts: larger, bold only for the playstyle; world: flags and banners move the way they are fastened, lanterns glow in the HQ mode; Racketeer: +N over his head every 5 s; Radio: Krasny 01, all tracks by CRIMEPAYS97; world: the bush rebuilt for every mode (twigs with small leaves); Pathfinding and targeting: sight = range + 400 (aircraft + 800) for enemies and houses, thin cool sight ring on click, way round the houses to a house, stuck stages (1 s / 2 s / 4 s / 8 s / 12 s), motorbike aims further ahead, tunnel exit on a free spot; HQ mode: even walls instead of blotches, layered patches against flicker; HQ mode: the surfaces never loaded in the real game (fixed), window.__hq; HQ mode: 15 more surfaces from Ben's selection (42 in all); Fraktionstexte: Spielstil fett mit Leerzeile; Spielstil-Beschreibungen der Fraktionen; HQ mode: four variants per house, weathered walls, cloth keeps its colour; High-quality mode: real surfaces on all buildings (27 CC0 textures, loaded only in that mode); Drug lab finer; Hauptmenue: Hinweis immer sichtbar am unteren Rand; Hauptmenue: Hinweis an Tester; House collapse: roof edge sags, storeys tip; Lagebriefing ohne weisses Flackern; One wind with gusts for plants, cloth, flags and smoke; Sanitaets-LKW Tier II, 150k; Luftverkehr, leichter Bot; K2-Volga finer, rifle front sight; Performance-Modus: Animationen 20 fps; Unit models: finer Tigr, ambulance truck, boss SUV, wrecks without crew; Faction choice: lore and difficulty on the cards, 30 s; Performance-Modus: ohne Rueckstoss, Markisen, Haus-Deko, schlichtere Palmen, ruhige Fahnen; High-quality mode option; Notice when a new version is online while a match runs; A deploy no longer resets a running match; First-person view with weapon and hands, red screen edge when hurt, follow button in the house window, building card flashes on a lack, free camera does not enter houses, faction lore and difficulty in the unit overview; Performance-Modus: kein Muendungsfeuer/Geschosse/Explosionen (nur grauer Splash-Ring), einfarbiger Boden, 60 FPS mit 30er Animationen; kills pay no money any more; reload bar from 1.5 s; spawn arrow no longer draws a line across the field; Follow button (camera in the unit), empty-oil signals, big centred messages naming the missing resource; reload bar redone (state-based, from 0.5 s); new research-complete sound (2.1 s); German research-complete sound with radio static; field sounds fade out earlier and stronger when zoomed out; recruit squad rifle sound; Tigr fire rate matches the sound; Tigr machine gun sound; Ochotnik shot and bolt sound; research takes 20 s; RPG launch and impact sound; Elite soldier 28 damage per shot; the search at a contested house is a careful walk round the building; enemies in the same house area go for each other; Guerrilla FAL and Elite AK shot sounds; M16 shot sound kit for the Sturmsoldat; RPG, Scorcher, Ochotnik back to Tier I (prices stay); Tier IV takes 7 places; recruit squad 100 HP each; Tier II: Ochotnik 180k, RPG 150k, Scorcher 180k armoured 200 HP, Elite 250k; field sounds get quieter the farther the camera is zoomed out; Narco pickup gunners like the Hoodlum (5 dmg every 0.1 s); Hoodlum 5 damage; Hoodlum 80 HP, range 600; Hoodlum 4 damage every 0.1 s, impact sound 20 % quieter; impact sounds quieter; bullet impact sound (13 random flesh hits); pistol gun sound (ten random shots); Hoodlum 3 damage every 0.1 s; new looping Hoodlum gun sound; balance patch: drug lab (Cartel, 2M, 15k/s), racketeer 500, boss +20 %, Bufalo/Matador/Halcon HP; income/s includes the boss bonus and the racketeers, racketeer 250 $/s; Cartel Tier III bribed military: Bufalo (M113), Matador (Sherman), Halcon (H145M); version shown bottom left in the main menu; Smuggler runs through without stopping (no houses, no corner pauses); Narco bed gunners 360 degrees, each on his own target; Smuggler takes houses on his way; Narco pickup 750 HP; Cartel cars smaller and steadier in the streets, boss raises the order limit to 40; large tunnel exit for the Rebels (spawn point); Narco pickup makes attack runs like the biker (no drift, loops round); Cartel boss notices (banner, house window), racketeer take over his head, boss whose SUV was shot walks on to a house; slimmer score box; new Main Theme mix, the boss's empty SUV stays until he dies; Cartel hires no workers, +2.000 $/s base income instead; Narco pickup drives like the Technical (white, three guns, takes houses), cartel boss rides in a black SUV; Cartel boss (moves into a house: +15 % income and rate of fire, five guards); Cartel: Narco-Pickup (drives through, three Hoodlums); Cartel: Smuggler (runs through, pays cash) and Protection racketeer (collects at held houses); Vostok-7: rockets 125, MG 5; house click beats the oil rig (Krasny Vektor); Elite soldier (Krasny Vektor, tier II): burst of three, heavy armour; Panzerfaust blast radius halved, Molotov range 500; Technical 150k + 400 scrap; units overview cascade; nuclear warhead research for the K2-Volga (12 s fallout), aircraft and the machete biker cross the last line (used up, tier points); target 4000 points, new score box, scrap income shown; scrap collecting 10 per 0.1 s per unit; faction page without the special-units block; no special-unit stars or gold cards any more; Vostok-7 gunship (Krasny Vektor, tier III): chin MG + volleys of 4 rockets; DIY helicopter 320.000 + 800 scrap, scrap costs shown in the units overview; Rebels: scrap prices doubled (Panzerkarre 1000, Planierpanzer 1200); Rebels: 0.1 scrap per second per infantryman, wrecks 1 scrap per 10 HP, Panzerkarre 500 and Planierpanzer 600 scrap; Rebels: no pioneer, scrap from wrecks instead of microchips, sniper, Panzerkarre and Planierpanzer; K2-Volga 100 chips, blast drawn over the fog; K2-Volga higher and heavier, splash 600, three recruits on the card, copies every 2 s; Tigr jeep for Krasny Vektor; K2-Volga and RPG trooper for Krasny Vektor; saved match state for reloads; the winner is named in the middle of the briefing; Babushka 15 % smaller, money booked every 0.2 s; Tunnel: base speed x1.5 only inside; recruit squad of three; recruit squad of two; Tunnel 50 % faster and up to 3000 long, fire 15 HP/s, Panzerfaust hits everything with a grenade burst; Babushka rocket 50 damage; faction colours; Gazprom research for Krasny Vektor; Zarewitsch battle tank for Krasny Vektor; the closing title stands 8 s; recruits score 3 points each breaking through; end line priority taken back, Lobster smaller with the Krasny Vektor emblem; past the town the enemy end line comes first; Rebels' DIY helicopter; smaller BTR-97 and Babushka, Babushka scatter 250; recruits 80 HP, one shot every 0.7 s; Molotov impact 30 and friendly fire; the recruits carry the AK with 90 HP, range 700, 0.6 s; the Lobster burns 0.5 oil/s more while shooting; Babushka rocket truck for Krasny Vektor; Rebels: mounted Guerillero, Panzerfaust, Molotov thrower; BTR-97 and a seventh oil tower level for Krasny Vektor; the Scorcher burns oil while shooting; card tips show the base value in grey; Rebels' tunnel and tunnel digger; every unit card belongs to one faction, Krasny Vektor's Ochotnik sniper, overview per faction; tactical strikes: two of four chosen before the match (15 s, else by lot); bomber speed 350; Aegis Defence Group is now Terra Firma; the bomber always flies at 250; units overview in the main menu; Lobster 3000 HP, speed 60; bomber carpet, landing and airfield upgrades; Lobster flame tank for Aegis; the motorbike steers round things; ready click against the bot too; large faction choice; deeper yard with weapons factory and airfield; flags, banners and awnings are drawn as two instanced meshes; fog is drawn again; performance mode: 30 fps, no shadows, no bodies; match end runs on Frenemies, piano outro under the title; anti-tank emplacement prefers vehicles; fps readout; performance mode keeps the wrecks; performance mode: tracers, fog, scenery, falls; roof emplacements and garrisons reveal fog (over low houses); performance mode; staging worker, cheats only on staging, open-changes list; admin page: activity, load, retention, matchups, economy, feature use; fortification levels 2/3/** Countdown between "both players are here" and tick 0. */,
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
      const seat = (i: number) => seatRecord({ partner: isDuo(g) ? i ^ 2 : undefined, seat: i, fac: g.factions?.[i] ?? null, loadout: g.loadouts?.[i], tactics: g.tactics?.[i] ?? null, flat: stats?.[i & 1] ?? null, log: g.log, detail: g.detail, dur });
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
