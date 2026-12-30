// The report of a match of "Tauziehen" (public/balance-tug.js). It comes from one browser alone, so every key is checked against the data of
// the mode and every number is limited; a report with anything unknown is refused as a whole.
// @ts-ignore plain JS module, shared with the browser and the tests
import { loadoutOk, TUG, TUG_TIER } from "../public/tug-cards.js";
import type { BalanceRecord, SeatRecord } from "./balance-record";

export const TUG_CARD_KEYS: readonly string[] = Object.keys(TUG_TIER);
export const TUG_FORT_KEYS: readonly string[] = Object.keys(TUG.forts);
export const TUG_BUILD_KEYS: readonly string[] = ["worker", "workerup", "tier2", "tier3", "tier4"];
export const TUG_LEVELS = ["easy", "medium", "hard"];
/** The houses lose their last hit points by themselves shortly after the overtime: no match reaches 20 minutes. */
export const TUG_MAX_TICKS = 20 * 60 * 60;
export const TUG_MAX_BYTES = 4000;

const table = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/** The record of a report, without id, time and version (the server sets them); null when it is not a plausible report. */
export function tugRecord(x: unknown): Omit<BalanceRecord, "id" | "ts" | "ver"> | null {
  if (!table(x) || !TUG_LEVELS.includes(x.level as string) || !loadoutOk(x.loadout) || !["win", "loss", "draw", "left"].includes(x.result as string)) return null;
  if (!whole(x.ticks, 300, TUG_MAX_TICKS) || !whole(x.trench, 0, Math.ceil(x.ticks / TUG.trench.cool) + 1) || !table(x.units) || !table(x.build)) return null;
  const cards = x.loadout as string[], ticks = x.ticks;
  const units: NonNullable<SeatRecord["units"]> = {}, build: Record<string, number> = {};
  for (const [k, v] of Object.entries(x.units)) {
    if (!(cards.includes(k) || TUG_FORT_KEYS.includes(k)) || !Array.isArray(v) || !whole(v[0], 1, 500) || !whole(v[1], 0, ticks)) return null;
    units[k] = [v[0], Math.round(v[1] / 60)];
  }
  for (const [k, v] of Object.entries(x.build)) {
    if (!TUG_BUILD_KEYS.includes(k) || !whole(v, 0, ticks)) return null;
    build[k] = Math.round(v / 60);
  }
  const left = x.result === "left", winner = x.result === "win" ? 0 : x.result === "loss" ? 1 : null;
  const seat: SeatRecord = { fac: null, loadout: Object.fromEntries(cards.map((k) => [k, "in"])), tactics: null, units, research: {}, build, powers: x.trench ? { trench: x.trench } : {} };
  return {
    mode: "tug", kind: "bot", bot: x.level as string, end: left ? "aborted" : winner === null ? "unrated" : "normal", winner,
    dur: Math.round(ticks / 60), checked: 0, confirmed: true, rating: [null, null], seats: [seat], ...(ticks > TUG.overtime ? { overtime: true as const } : {}),
  };
}
