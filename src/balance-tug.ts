// The report of a match of "Tauziehen" (public/balance-tug.js). It comes from one browser alone, so every key is checked against the data of
// the mode and every number is limited; a report with anything unknown is refused as a whole.
// @ts-ignore plain JS module, shared with the browser and the tests
import { draftDeckOk, loadoutOk, TUG, TUG_TIER } from "../public/tug-cards.js";
import type { BalanceRecord, SeatRecord } from "./balance-record";

export const TUG_CARD_KEYS: readonly string[] = Object.keys(TUG_TIER);
export const TUG_FORT_KEYS: readonly string[] = Object.keys(TUG.forts);
export const TUG_BUILD_KEYS: readonly string[] = ["worker", "workerup", "tier2", "tier3", "tier4", "keep1", "keep2", "keep3", "keep4", "wall", "guns", "spark", "lvl2", "lvl3"];
export const TUG_LEVELS = ["easy", "medium", "hard"];
/** The houses lose their last hit points by themselves shortly after the overtime: no match reaches 20 minutes. */
export const TUG_MAX_TICKS = 20 * 60 * 60;
export const TUG_MAX_BYTES = 4000;

const table = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/** The record of a report, without id, time and version (the server sets them); null when it is not a plausible report. */
export function tugRecord(x: unknown): Omit<BalanceRecord, "id" | "ts" | "ver"> | null {
  if (!table(x) || !TUG_LEVELS.includes(x.level as string) || !(loadoutOk(x.loadout) || draftDeckOk(x.loadout)) || !["win", "loss", "draw", "left"].includes(x.result as string)) return null;
  if (!whole(x.ticks, 300, TUG_MAX_TICKS) || !whole(x.trench, 0, Math.ceil(x.ticks / TUG.trench.cool) + 1) || !table(x.units) || !table(x.build)) return null;
  const cards = x.loadout as string[], ticks = x.ticks;
  const units: NonNullable<SeatRecord["units"]> = {}, build: Record<string, number> = {};
  for (const [k, v] of Object.entries(x.units)) {
    if (!(cards.includes(k) || TUG_FORT_KEYS.includes(k) || k === "brk") || !Array.isArray(v) || !whole(v[0], 1, 500) || !whole(v[1], 0, ticks)) return null;
    units[k] = [v[0], Math.round(v[1] / 60)];
  }
  for (const [k, v] of Object.entries(x.build)) {
    if (!TUG_BUILD_KEYS.includes(k) || !whole(v, 0, ticks)) return null;
    build[k] = Math.round(v / 60);
  }
  if (x.gaveUp !== undefined && (x.gaveUp !== true || x.result !== "loss")) return null;
  const left = x.result === "left", winner = x.result === "win" ? 0 : x.result === "loss" ? 1 : null;
  const seat: SeatRecord = { fac: null, loadout: Object.fromEntries(cards.map((k) => [k, "in"])), tactics: null, units, research: {}, build, powers: x.trench ? { trench: x.trench } : {} };
  return {
    mode: "tug", kind: "bot", bot: x.level as string, end: left ? "aborted" : winner === null ? "unrated" : x.gaveUp ? "forfeit" : "normal", winner,
    dur: Math.round(ticks / 60), checked: 0, confirmed: true, rating: [null, null], seats: [seat], ...(ticks > TUG.overtime ? { overtime: true as const } : {}),
  };
}

// Reports come straight from a browser: these limits keep them from flooding the table. All of it lives in memory; no address is stored.
// The caps count per hour, so whoever fills one shuts others out only until the next hour. Signed-in players have a quota of their own,
// which guests cannot use up.
export const TUG_GAP_MS = 20_000, TUG_PER_HOUR = 20, TUG_GUESTS_PER_HOUR = 500, TUG_SIGNED_PER_HOUR = 500;

/** Who a guest is for the limits: an IPv4 address as it is, of an IPv6 address the /64 network (one connection owns all of it). */
export function senderOf(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (ip.includes(".")) return ip.slice(ip.lastIndexOf(":") + 1); // IPv4 written as IPv6
  const [head, tail] = ip.toLowerCase().split("::"), h = head ? head.split(":") : [], t = tail ? tail.split(":") : [];
  const full = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return full.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":") + "::/64";
}

export class TugGate {
  private senders = new Map<string, number[]>();
  private hour = -1;
  private guests = 0;
  private signed = 0;

  /** `stored` reads how many reports of the running hour are in the table already (after a restart of the instance). */
  allow(ip: string, uid: string | null, now: number, stored: (hourStart: number) => number = () => 0): boolean {
    const hour = Math.floor(now / 3_600_000);
    if (this.hour !== hour) { this.guests = stored(hour * 3_600_000); this.signed = 0; this.hour = hour; }
    if (uid ? this.signed >= TUG_SIGNED_PER_HOUR : this.guests >= TUG_GUESTS_PER_HOUR) return false;
    const who = uid ? `u:${uid}` : senderOf(ip);
    const sent = (this.senders.get(who) ?? []).filter((t) => now - t < 3_600_000);
    if (sent.length >= TUG_PER_HOUR || now - (sent[sent.length - 1] ?? -TUG_GAP_MS) < TUG_GAP_MS) return false;
    if (this.senders.size > 5000) this.senders.clear();
    this.senders.set(who, [...sent, now]);
    if (uid) this.signed++; else this.guests++;
    return true;
  }
}
