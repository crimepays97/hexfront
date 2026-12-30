// Invented records for the preview of the balance page (?demo=1). Made on request, never stored, never mixed with real matches.
// @ts-ignore plain JS module, shared with the browser and the tests
import { fortCards, fortOpen, UNIT_CARDS, unitOpen } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { researchOpen } from "../public/research-tree.js";
// @ts-ignore plain JS module
import { PLAYABLE_IDS } from "../public/factions.js";
import { BUILDING_KEYS, buildingOpen, RESEARCH_LIST } from "./balance-record";
import { TUG_CARD_KEYS } from "./balance-tug";
import type { BalanceRecord, SeatRecord, Mode } from "./balance-record";

export function demoRecords(mode: Mode, now = Date.now(), count = 600): BalanceRecord[] {
  let a = 12345;
  const rnd = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648);
  const facs = PLAYABLE_IDS as string[];
  if (mode === "tug") return Array.from({ length: count }, (_, i): BalanceRecord => {
    const ticks = 7200 + Math.floor(rnd() * 40_000), win = rnd() < 0.6;
    const cards = [...(TUG_CARD_KEYS as string[])].sort(() => rnd() - 0.5).slice(0, 11);
    const seat: SeatRecord = { fac: null, loadout: Object.fromEntries(cards.map((k) => [k, "in"])), tactics: null, research: {}, powers: rnd() < 0.5 ? { trench: 1 } : {},
      units: Object.fromEntries(cards.filter(() => rnd() < 0.6).map((k) => [k, [1 + Math.floor(rnd() * 6), Math.floor(rnd() * 200)]])), build: rnd() < 0.7 ? { worker: Math.floor(rnd() * 60) } : {} };
    return { id: `demo:${i}`, ts: now - Math.floor(rnd() * 30 * 86_400_000), ver: 755, mode, kind: "bot", bot: "medium", end: "normal", winner: win ? 0 : 1, dur: Math.round(ticks / 60), checked: 0, confirmed: true, rating: [null, null], seats: [seat] };
  });
  return Array.from({ length: count }, (_, i): BalanceRecord => {
    const dur = 240 + Math.floor(rnd() * 900);
    const seat = (): SeatRecord => {
      const fac = facs[Math.floor(rnd() * facs.length)];
      const units: NonNullable<SeatRecord["units"]> = {}, research: Record<string, number> = {};
      [...(UNIT_CARDS as string[]).filter((k) => unitOpen(k, fac)), ...(fortCards(mode === "alt") as string[]).filter((k) => fortOpen(k, fac))].forEach((k, n) => { if (rnd() < (n % 7 === 6 ? 0.02 : 0.15 + (n % 4) * 0.15)) units[k] = [1 + Math.floor(rnd() * 12), Math.floor(rnd() * dur)]; });
      (RESEARCH_LIST as string[]).filter((k) => researchOpen(k, fac)).forEach((k) => { if (rnd() < 0.2) research[k] = Math.floor(rnd() * dur); });
      return { fac, loadout: null, tactics: ["strike", "emp"], units, research, build: Object.fromEntries(BUILDING_KEYS.filter((k) => buildingOpen(k, fac) && rnd() < 0.3).map((k) => [k, Math.floor(rnd() * dur)])), placed: true, powers: rnd() < 0.3 ? { strike: 1 } : {} };
    };
    const seats: SeatRecord[] = mode === "duo" ? [seat(), seat(), seat(), seat()] : [seat(), seat()];
    // the first faction of the list wins a bit more often, so that the preview shows something "too strong"
    const edge = (seats[0].fac === facs[0] ? 0.15 : 0) - (seats[1].fac === facs[0] ? 0.15 : 0);
    return {
      id: `demo:${i}`, ts: now - Math.floor(rnd() * 30 * 86_400_000), ver: 753, mode, kind: rnd() < 0.4 ? "ranked" : rnd() < 0.5 ? "normal" : "link", bot: null,
      end: rnd() < 0.05 ? "forfeit" : "normal", winner: rnd() < 0.5 + edge ? 0 : 1, dur, checked: 1, confirmed: true,
      rating: [900 + Math.floor(rnd() * 300), 900 + Math.floor(rnd() * 300)], seats,
    };
  });
}
