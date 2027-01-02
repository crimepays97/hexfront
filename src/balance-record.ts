// One finished match as the balance numbers keep it (docs/packages/auswertung-balance.md). Pure code, no storage: the room hands in what it has,
// everything that comes from a browser is checked and limited here. No account ids and no names are part of a record.
// @ts-ignore plain JS module, shared with the browser and the tests
import { fortCards, UNIT_CARDS } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { nodeOf, RESEARCH_KEYS } from "../public/research-tree.js";
// @ts-ignore plain JS module
import { STAR, STAR_KEYS } from "../public/research-star.js";
// @ts-ignore plain JS module
import { isWall } from "../public/wall.js";
import { canon, type Flat } from "../public/match-stats.js";
// @ts-ignore plain JS module
import { RT, TACTICS } from "../public/rt.js";
// @ts-ignore plain JS module
import { PLAYABLE_IDS } from "../public/factions.js";

export type Kind = "ranked" | "normal" | "link" | "bot";
export type Mode = "alt" | "classic" | "duo" | "tug";
export type End = "normal" | "forfeit" | "aborted" | "unrated" | "disputed";

export interface SeatRecord {
  fac: string | null;
  /** Unit -> chosen loadout. Always null until the lobby offers one. */
  loadout: Record<string, string> | null;
  tactics: string[] | null;
  /** card -> [number that appeared (or was placed), second of the first order]; null when there are no trustworthy numbers. */
  units: Record<string, [number, number | null]> | null;
  research: Record<string, number> | null;
  /** The new "Classic" only: strand of the research star -> [stage reached, second of the first stage]. Such a seat has `research` null. */
  star?: Record<string, [number, number]> | null;
  build: Record<string, number> | null;
  powers: Record<string, number> | null;
  /** The report said what this player really built: only then do walls and the buildings of PLACED_BUILDINGS count. */
  placed?: true;
}

export interface BalanceRecord {
  id: string; ts: number; ver: number; /** "duo" (two against two) and "tug" (only the player against the computer: one seat) are kept apart from the other modes. */
  mode: Mode; kind: Kind; bot: string | null;
  end: End; winner: 0 | 1 | null; dur: number;
  /** 1: both browsers reported the same numbers, 0: one report only, -1: the reports differ (no unit numbers). */
  checked: -1 | 0 | 1;
  /** False: the only report is the one of the player who claims the win (left out of the quotas unless asked for). */
  confirmed: boolean;
  /** Rank points of the two seats before the match (only from the placement on), added by the statistics object. */
  rating: [number | null, number | null];
  /** One per player: two, or four in "duo". Seat i plays for side i % 2. */
  seats: SeatRecord[];
  /** "tug" only: it went past the overtime mark. */
  overtime?: true;
}

export const MAX_COUNT = 5000;
// The allow-lists, taken from the data of the game. Every key that comes from a browser has to be on one of them, so that no free text
// (a name, a message) reaches the numbers and the size of the answer is bounded.
export const CARD_KEYS: readonly string[] = [...new Set<string>([...UNIT_CARDS, ...fortCards(true)])];
// hidden researches are offered to nobody
export const RESEARCH_LIST: readonly string[] = (RESEARCH_KEYS as string[]).filter((k) => !nodeOf(k)?.hide);
// buildCost still names two that no match can build: the research center is gone, the satellite station only lifts the fog, which is off
export const BUILDING_KEYS: readonly string[] = [...new Set<string>([...Object.keys(RT.buildCost), "chip", "oil"])].filter((k) => k !== "lab" && (k !== "sat" || (RT as { fog?: boolean }).fog));
/** The buildings the game leaves off its time axis (rt.js): they are read from what the player really built. */
export const PLACED_BUILDINGS = new Set(["meth", "fact", "air"]);
/** Which faction can build what (rt.js, "build"). */
export const buildingOpen = (key: string, faction: string | null) =>
  key === "meth" ? faction === "cartel" : key === "chip" ? faction !== "freedom" && faction !== "cartel" && faction !== "krasny" : true;
export const POWER_KEYS: readonly string[] = TACTICS;
export const FACTION_KEYS: readonly string[] = PLAYABLE_IDS;
export const BOT_LEVELS = ["easy", "medium", "hard", "veryhard"];
/** Unit -> the loadout choices the game offers. Empty until there are loadouts: until then nothing is accepted. */
export const LOADOUT_CHOICES: Record<string, readonly string[]> = {};
const CARDS = new Set(CARD_KEYS), RESEARCH = new Set(RESEARCH_LIST), BUILDINGS = new Set(BUILDING_KEYS), POWERS = new Set(POWER_KEYS), FACTIONS = new Set(FACTION_KEYS);

/** The loadout of one seat: only units and choices the game knows. */
export function cleanLoadout(x: unknown, offered = LOADOUT_CHOICES): Record<string, string> | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const out: Record<string, string> = {};
  for (const [u, choices] of Object.entries(offered)) {
    const v = (x as Record<string, unknown>)[u];
    if (typeof v === "string" && choices.includes(v)) out[u] = v;
  }
  return Object.keys(out).length ? out : null;
}

/** The winner and the way the match ended, from what the room knows. `claims` are the reports of the human seats. */
export function endOf(x: { aborted?: boolean; unrated?: boolean; forfeit?: boolean; winner: number | null; claims: (number | null)[] }): { end: End; winner: 0 | 1 | null } {
  if (x.aborted) return { end: "aborted", winner: null };
  if (!x.forfeit && x.claims.some((c) => c !== null && c !== x.winner)) return { end: "disputed", winner: null };
  if (x.unrated || (x.winner !== 0 && x.winner !== 1)) return { end: "unrated", winner: null };
  return { end: x.forfeit ? "forfeit" : "normal", winner: x.winner as 0 | 1 };
}

/**
 * Whether a result needs no second report: decided by the server (forfeit), a match against a bot (there is no second one), both humans named
 * the same winner, or a player of the losing side names the winner (nobody gains by making up a loss). `seats[i]` is the side of the report `claims[i]`.
 */
export function confirmedBy(x: { forfeit?: boolean; bot?: boolean; winner: number | null; seats: number[]; claims: (number | null)[] }): boolean {
  if (x.forfeit || x.bot) return true;
  return x.claims.some((c, i) => c === x.winner && x.winner !== x.seats[i]);
}

/** The numbers both sides can be trusted with: one report as it is, two only when they agree. */
export function agreed(reports: ([Flat, Flat] | null | undefined)[]): { stats: [Flat, Flat] | null; checked: -1 | 0 | 1 } {
  const got = reports.filter((r): r is [Flat, Flat] => !!r);
  if (!got.length) return { stats: null, checked: 0 };
  if (got.length === 1) return { stats: got[0], checked: 0 };
  return got.every((r) => canon(r[0]) === canon(got[0][0]) && canon(r[1]) === canon(got[0][1])) ? { stats: got[0], checked: 1 } : { stats: null, checked: -1 };
}

type LogEntry = { tick: number; team: number; a?: unknown };

/** Second of the first order of each building by this seat, from the log of the server. */
function firstBuilds(log: LogEntry[], seat: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of log) {
    const a = e.a as { type?: string; key?: string } | undefined;
    if (e.team === seat && a?.type === "build" && typeof a.key === "string" && !out.has(a.key)) out.set(a.key, Math.round(e.tick / 60));
  }
  return out;
}

/** Second of the first order of each card by this seat, from the log of the server (an order may have been refused; units that never appeared are left out by the caller). */
function firstOrders(log: LogEntry[], seat: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of log) {
    if (e.team !== seat) continue;
    const a = e.a as { type?: string; key?: string; d?: number; units?: Record<string, number> } | undefined;
    const keys = a?.type === "deploy" ? Object.keys(a.units ?? {}) : a?.type === "fort" || ((a?.type === "queue" || a?.type === "now") && a.d === 1) ? [a.key!] : [];
    for (const k of keys) if (CARDS.has(k) && !out.has(k)) out.set(k, Math.round(e.tick / 60));
  }
  return out;
}

export function seatRecord(x: {
  seat: number; fac: string | null; loadout: unknown; tactics: string[] | null; flat: Flat | null; log: LogEntry[]; detail: string | null | undefined; dur: number;
  /** Two against two: the seat of the partner. The unit numbers are those of the side, so a seat gets only the cards it ordered itself. */
  partner?: number;
  /** The new "Classic": it has the research star, not the faction research. */
  alt?: boolean;
}): SeatRecord {
  const sec = (v: number) => Math.max(0, Math.min(x.dur, Math.round(v)));
  let units: SeatRecord["units"] = null;
  if (x.flat) {
    const first = firstOrders(x.log, x.seat), other = x.partner === undefined ? null : firstOrders(x.log, x.partner);
    units = {};
    for (const [k, v] of Object.entries(x.flat)) {
      const m = /^[sf]\.(.+)$/.exec(k);
      if (!m || !CARDS.has(m[1]) || !(v > 0)) continue;
      const at = first.get(m[1]);
      if (other && at === undefined) continue;
      units[m[1]] = [Math.min(MAX_COUNT, (units[m[1]]?.[0] ?? 0) + Math.round(other?.has(m[1]) ? v / 2 : v)), at === undefined ? null : sec(at)]; // count halved when both partners ordered the card
    }
  }
  let research: SeatRecord["research"] = null, build: SeatRecord["build"] = null, powers: SeatRecord["powers"] = null, star: SeatRecord["star"] = null;
  let events: { t?: unknown; team?: unknown; own?: unknown; k?: unknown; key?: unknown }[] | null = null;
  let placed: Record<string, unknown> | null = null;
  try {
    const d = x.detail ? (JSON.parse(x.detail) as { events?: unknown; placed?: unknown }) : null;
    events = d && Array.isArray(d.events) ? d.events : null;
    const p: unknown = d && Array.isArray(d.placed) ? d.placed[x.seat] : null;
    placed = p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : null;
  } catch { events = null; }
  if (events) {
    build = {}; powers = {};
    if (x.alt) star = {}; else research = {};
    for (const e of events) {
      if (!e || (e.own ?? e.team) !== x.seat || /* two against two: `own` is the player, `team` the side */ typeof e.k !== "string" || typeof e.t !== "number" || !Number.isFinite(e.t)) continue;
      const key = typeof e.key === "string" ? e.key : null, at = sec(e.t / 60);
      if (e.k === "research") { if (research && key && RESEARCH.has(key)) research[key] ??= at; }
      else if (e.k === "star") { // one event per stage bought
        if (star && key && (STAR_KEYS as string[]).includes(key)) star[key] = [Math.min(STAR.list[0].values.length, (star[key]?.[0] ?? 0) + 1), Math.min(at, star[key]?.[1] ?? at)];
      }
      else if (e.k === "build" || e.k === "upgrade" || e.k === "oil") { const b = e.k === "oil" ? "oil" : key; if (b && BUILDINGS.has(b)) build[b] ??= at; }
      else if (POWERS.has(e.k)) powers[e.k] = Math.min(MAX_COUNT, (powers[e.k] ?? 0) + 1);
    }
  }
  if (placed) {
    const count = (k: string) => { const v = placed![k]; return typeof v === "number" && v >= 1 ? Math.min(MAX_COUNT, Math.round(v)) : 0; };
    const ordered = firstBuilds(x.log, x.seat);
    if (build) for (const k of PLACED_BUILDINGS) if (count(k)) build[k] ??= sec(ordered.get(k) ?? x.dur);
    if (units) { // walls are not in the unit numbers of the report (match-stats.js): count them from what was built
      const first = firstOrders(x.log, x.seat);
      for (const k of CARD_KEYS) if (isWall(k) && count(k)) units[k] = [count(k), first.has(k) ? sec(first.get(k)!) : null];
    }
  }
  const fac = x.fac && FACTIONS.has(x.fac) ? x.fac : null, tactics = x.tactics ? x.tactics.filter((k) => POWERS.has(k)).slice(0, 2) : null;
  return { fac, loadout: cleanLoadout(x.loadout), tactics, units, research, build, powers, ...(x.alt ? { star } : {}), ...(placed ? { placed: true as const } : {}) };
}
