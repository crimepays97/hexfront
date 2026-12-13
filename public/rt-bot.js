// The computer opponent of the real-time match. It runs in the browser of the human player (the server only relays) and plays through
// the same log of actions as a human: a few seconds before each spawn tick it orders cards for about 80 % of its money.
import { RT, rtSchedule } from "./rt.js";
import { cardPrice } from "./rt-cards.js";

/** Ticks before the spawn tick from which the bot orders. */
export const BOT_LEAD_TICKS = 4 * 60;
const WEIGHTS = [["ak", 5], ["pzf", 3], ["sg", 1], ["kol", 2], ["mini", 1], ["flak", 1], ["dro", 1]];

/** True from BOT_LEAD_TICKS before the spawn tick on; order once per botPeriod. */
export const botDue = (b) => b.tick % RT.ticks >= RT.ticks - BOT_LEAD_TICKS;
export const botPeriod = (b) => Math.floor(b.tick / RT.ticks);

/** Returns the actions the bot orders now (cards by weight, about 80 % of its money); `rnd` gives 0..1. */
export function botPlan(b, team, rnd) {
  let budget = b.money[team] * 0.8;
  const count = {};
  for (let guard = 0; guard < 60; guard++) {
    const affordable = WEIGHTS.filter(([k]) => cardPrice(k) <= budget);
    if (!affordable.length) break;
    let r = rnd() * affordable.reduce((a, [, w]) => a + w, 0);
    let pick = affordable[0][0];
    for (const [k, w] of affordable) if ((r -= w) < 0) { pick = k; break; }
    count[pick] = (count[pick] ?? 0) + 1;
    budget -= cardPrice(pick);
  }
  // one action per card type (one message each), not one per unit
  return Object.entries(count).map(([key, n]) => ({ type: "queue", key, d: 1, n }));
}
export { rtSchedule };
