// The computer opponent of the real-time match. It plays through the same actions as a human (rtDo), a few seconds before each spawn tick.
import { RT, rtDo, type RtMatch } from "../public/rt.js";

/** Seconds before the spawn tick at which the bot orders. */
export const BOT_LEAD_TICKS = 3 * 60;
// @ts-ignore plain JS module without declarations
import { cardPrice } from "../public/rt-cards.js";

const WEIGHTS: [string, number][] = [["ak", 5], ["pzf", 3], ["sg", 1], ["kol", 2], ["mini", 1], ["flak", 1], ["dro", 1]];

/** True from `BOT_LEAD_TICKS` before the spawn tick on; the caller orders once per `botPeriod`. */
export const botDue = (b: RtMatch) => b.tick % RT.ticks >= RT.ticks - BOT_LEAD_TICKS;
export const botPeriod = (b: RtMatch) => Math.floor(b.tick / RT.ticks);

/** Orders cards for about 80 % of the money, by weight; `rnd` returns 0..1. */
export function botOrder(b: RtMatch, team: 0 | 1, rnd: () => number): void {
  let budget = b.money[team] * 0.8;
  for (let guard = 0; guard < 60; guard++) {
    const affordable = WEIGHTS.filter(([k]) => cardPrice(k) <= budget);
    if (!affordable.length) break;
    let r = rnd() * affordable.reduce((a, [, w]) => a + w, 0);
    let pick = affordable[0][0];
    for (const [k, w] of affordable) if ((r -= w) < 0) { pick = k; break; }
    if (rtDo(b, team, { type: "queue", key: pick, d: 1 })) break;
    budget -= cardPrice(pick);
  }
}
