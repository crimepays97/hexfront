// One finished match as the balance numbers keep it (docs/packages/auswertung-balance.md). Pure code, no storage: the room hands in what it has,
// everything that comes from a browser is checked and limited here. No account ids and no names are part of a record.
// @ts-ignore plain JS module, shared with the browser and the tests
import { fortCards, UNIT_CARDS } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { RESEARCH_KEYS } from "../public/research-tree.js";
import { canon, type Flat } from "../public/match-stats.js";

export type Kind = "ranked" | "normal" | "link" | "bot";
export type End = "normal" | "forfeit" | "aborted" | "unrated" | "disputed";

export interface SeatRecord {
  fac: string | null;
  /** Unit -> chosen loadout. Always null until the lobby offers one. */
  loadout: Record<string, string> | null;
  tactics: string[] | null;
  /** card -> [number that appeared (or was placed), second of the first order]; null when there are no trustworthy numbers. */
  units: Record<string, [number, number | null]> | null;
  research: Record<string, number> | null;
  build: Record<string, number> | null;
  powers: Record<string, number> | null;
}

export interface BalanceRecord {
  id: string; ts: number; ver: number; mode: "alt" | "classic"; kind: Kind; bot: string | null;
  end: End; winner: 0 | 1 | null; dur: number;
  /** 1: both browsers reported the same numbers, 0: one report only, -1: the reports differ (no unit numbers). */
  checked: -1 | 0 | 1;
  /** Rank points of the two seats before the match (only from the placement on), added by the statistics object. */
  rating: [number | null, number | null];
  seats: [SeatRecord, SeatRecord];
}

export const MAX_COUNT = 5000;
const CARDS = new Set<string>([...UNIT_CARDS, ...fortCards(true)]);
const RESEARCH = new Set<string>(RESEARCH_KEYS);
const POWERS = new Set(["strike", "nuke", "gunship", "emp"]);
const KEY = /^[a-z0-9]{1,12}$/;

/** The loadout of one seat as a small table of plain keys; anything else is dropped. */
export function cleanLoadout(x: unknown): Record<string, string> | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(x).slice(0, 60)) if (CARDS.has(k) && typeof v === "string" && KEY.test(v)) out[k] = v;
  return Object.keys(out).length ? out : null;
}

/** The winner and the way the match ended, from what the room knows. `claims` are the reports of the human seats. */
export function endOf(x: { aborted?: boolean; unrated?: boolean; forfeit?: boolean; winner: number | null; claims: (number | null)[] }): { end: End; winner: 0 | 1 | null } {
  if (x.aborted) return { end: "aborted", winner: null };
  if (!x.forfeit && x.claims.some((c) => c !== null && c !== x.winner)) return { end: "disputed", winner: null };
  if (x.unrated || (x.winner !== 0 && x.winner !== 1)) return { end: "unrated", winner: null };
  return { end: x.forfeit ? "forfeit" : "normal", winner: x.winner as 0 | 1 };
}

/** The numbers both sides can be trusted with: one report as it is, two only when they agree. */
export function agreed(reports: ([Flat, Flat] | null | undefined)[]): { stats: [Flat, Flat] | null; checked: -1 | 0 | 1 } {
  const got = reports.filter((r): r is [Flat, Flat] => !!r);
  if (!got.length) return { stats: null, checked: 0 };
  if (got.length === 1) return { stats: got[0], checked: 0 };
  return got.every((r) => canon(r[0]) === canon(got[0][0]) && canon(r[1]) === canon(got[0][1])) ? { stats: got[0], checked: 1 } : { stats: null, checked: -1 };
}

type LogEntry = { tick: number; team: number; a?: unknown };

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
  seat: 0 | 1; fac: string | null; loadout: unknown; tactics: string[] | null; flat: Flat | null; log: LogEntry[]; detail: string | null | undefined; dur: number;
}): SeatRecord {
  const sec = (v: number) => Math.max(0, Math.min(x.dur, Math.round(v)));
  let units: SeatRecord["units"] = null;
  if (x.flat) {
    const first = firstOrders(x.log, x.seat);
    units = {};
    for (const [k, v] of Object.entries(x.flat)) {
      const m = /^[sf]\.(.+)$/.exec(k);
      if (!m || !CARDS.has(m[1]) || !(v > 0)) continue;
      const at = first.get(m[1]);
      units[m[1]] = [Math.min(MAX_COUNT, (units[m[1]]?.[0] ?? 0) + Math.round(v)), at === undefined ? null : sec(at)];
    }
  }
  let research: SeatRecord["research"] = null, build: SeatRecord["build"] = null, powers: SeatRecord["powers"] = null;
  let events: { t?: unknown; team?: unknown; k?: unknown; key?: unknown }[] | null = null;
  try { const d = x.detail ? (JSON.parse(x.detail) as { events?: unknown }) : null; events = d && Array.isArray(d.events) ? d.events : null; } catch { events = null; }
  if (events) {
    research = {}; build = {}; powers = {};
    for (const e of events) {
      if (!e || e.team !== x.seat || typeof e.k !== "string" || typeof e.t !== "number" || !Number.isFinite(e.t)) continue;
      const key = typeof e.key === "string" && KEY.test(e.key) ? e.key : null, at = sec(e.t / 60);
      if (e.k === "research" && key && RESEARCH.has(key)) research[key] ??= at;
      else if ((e.k === "build" || e.k === "upgrade" || e.k === "oil") && (key ?? e.k) && Object.keys(build).length < 40) build[key ?? e.k] ??= at;
      else if (POWERS.has(e.k)) powers[e.k] = Math.min(MAX_COUNT, (powers[e.k] ?? 0) + 1);
    }
  }
  return { fac: x.fac, loadout: cleanLoadout(x.loadout), tactics: x.tactics, units, research, build, powers };
}
