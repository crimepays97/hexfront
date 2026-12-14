// One whole real-time match between two bots without a browser. A bot is { tune } (a knob set for public/rt-bot.js) or { old: true } (test/bots/bot-v0.mjs).
import { createRt, rtAdvance, rtApply, standing } from "../public/rt.js";
import { mulberry32 } from "../public/sim.js";
import * as cur from "../public/rt-bot.js";
import * as v0 from "./bots/bot-v0.mjs";

/** Builds the plan/react functions of a bot spec; tunes are registered under a private key so two different tunes can play each other. */
function make(spec, slot) {
  if (spec.old) return { plan: (b, t, rnd) => v0.botPlan(b, t, rnd), react: () => [] };
  const key = "slot" + slot;
  cur.BOT_TUNE[key] = spec.tune;
  return { plan: (b, t, rnd, memo) => cur.botPlan(b, t, rnd, key, memo), react: (b, t, rnd, memo) => cur.botReact(b, t, rnd, key, memo) };
}

/** Plays seat 0 = spec0, seat 1 = spec1. Returns { win: 0 | 1 | null, secs, limit, units: [alive0, alive1], money: [..] }. */
export function playMatch(spec0, spec1, seed, maxMin = 12) {
  const bots = [make(spec0, 0), make(spec1, 1)];
  const b = createRt(seed);
  const rnd = [mulberry32(seed * 7 + 1), mulberry32(seed * 7 + 2)], memo = [{}, {}], last = [-1, -1];
  const maxTicks = maxMin * 3600;
  while (!b.over && b.tick < maxTicks) {
    for (const t of [0, 1]) {
      if (cur.botDue(b) && cur.botPeriod(b) !== last[t]) {
        last[t] = cur.botPeriod(b);
        for (const a of bots[t].plan(b, t, rnd[t], memo[t])) rtApply(b, t, a);
      }
      if (b.tick % 120 === 60 + t * 7) for (const a of bots[t].react(b, t, rnd[t], memo[t])) rtApply(b, t, a);
    }
    rtAdvance(b, b.tick + 1);
  }
  const { on, all } = standing(b);
  if (b.over) return { win: b.winner, secs: b.tick / 60, limit: false, on, all };
  return { win: on[0] !== on[1] ? (on[0] > on[1] ? 0 : 1) : all[0] === all[1] ? null : all[0] > all[1] ? 0 : 1, secs: b.tick / 60, limit: true, on, all };
}

/** Score of spec A against spec B over `games` games (seat swapped every second game): wins 1, draws 0.5. */
export function duel(A, B, games, seed0, maxMin) {
  let score = 0, w = 0, l = 0, d = 0, lim = 0, secs = 0;
  for (let i = 0; i < games; i++) {
    const swap = i % 2 === 1;
    const r = playMatch(swap ? B : A, swap ? A : B, seed0 + i, maxMin);
    const aWon = r.win === null ? null : (r.win === 0) === !swap;
    if (aWon === null) { d++; score += 0.5; } else if (aWon) { w++; score += 1; } else l++;
    if (r.limit) lim++;
    secs += r.secs;
  }
  return { score, w, l, d, lim, secs, games };
}
