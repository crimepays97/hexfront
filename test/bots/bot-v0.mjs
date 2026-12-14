// Baseline: the first real-time bot (before the level system), kept unchanged so the arena can show how much stronger the new bots are.
// The computer opponent of the real-time match. It runs in the browser of the human player (the server only relays) and plays through
// the same log of actions as a human: a few seconds before each spawn tick it orders cards for about 80 % of its money.
import { oilDemand, oilNext, oilRate, RT, rtSchedule, workerPrice } from "../../public/rt.js";
import { UNITS } from "../../public/sim.js";
import { cardPrice } from "../../public/rt-cards.js";

/** Ticks before the spawn tick from which the bot orders. */
export const BOT_LEAD_TICKS = 4 * 60;
const WEIGHTS = [["ak", 4], ["uzi", 3], ["pzf", 1], ["gl", 3], ["jav", 1], ["flame", 2], ["snp", 2], ["kol", 2], ["mini", 1], ["flak", 1], ["dro", 1]];

/** True from BOT_LEAD_TICKS before the spawn tick on; order once per botPeriod. */
export const botDue = (b) => b.tick % RT.ticks >= RT.ticks - BOT_LEAD_TICKS;
export const botPeriod = (b) => Math.floor(b.tick / RT.ticks);

/** Returns the actions the bot orders now (cards by weight, about 80 % of its money); `rnd` gives 0..1. */
export function botPlan(b, team, rnd) {
  let budget = b.money[team] * 0.8;
  const out = [];
  // the oil tower comes with the second wave; upgrades when the machines burn more than it delivers
  const price = oilNext(b, team);
  if (price !== null && price <= budget && (b.oilLv[team] ? oilDemand(b, team) > oilRate(b, team) : botPeriod(b) > 0)) {
    out.push(b.oilLv[team] ? { type: "upgrade" } : { type: "build", key: "oil" });
    budget -= price;
  }
  // one worker per wave in the first minutes, while he is cheap
  const hire = workerPrice(b.workers[team]);
  if (b.workers[team] < 8 && hire <= budget) {
    out.push({ type: "worker" });
    budget -= hire;
  }
  if (b.oil[team] > 500) out.push({ type: "sell", n: Math.floor(b.oil[team]) - 300 });
  out.push({ type: "spawn", y: Math.round(200 + rnd() * (RT.h - 400)) });
  // only as many machines as the oil lasts for: production plus the storage spread over a minute
  // standing orders spawn again at every tick, so what is already ordered counts as demand too
  let fuel = oilRate(b, team) + b.oil[team] / 60 - oilDemand(b, team) - Object.entries(b.queue[team]).reduce((a, [k, n]) => a + (UNITS[k]?.fuel ?? 0) * n, 0);
  const count = {};
  for (let guard = 0; guard < 60; guard++) {
    const affordable = WEIGHTS.filter(([k]) => cardPrice(k) <= budget && (UNITS[k]?.fuel ?? 0) <= Math.max(0, fuel));
    if (!affordable.length) break;
    let r = rnd() * affordable.reduce((a, [, w]) => a + w, 0);
    let pick = affordable[0][0];
    for (const [k, w] of affordable) if ((r -= w) < 0) { pick = k; break; }
    count[pick] = (count[pick] ?? 0) + 1;
    budget -= cardPrice(pick);
    fuel -= UNITS[pick]?.fuel ?? 0;
  }
  // one action per card type (one message each), not one per unit
  return [...out, ...Object.entries(count).map(([key, n]) => ({ type: "queue", key, d: 1, n }))];
}
export { rtSchedule };
