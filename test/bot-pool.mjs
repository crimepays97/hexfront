// Opponent pool of the bot training (docs/papers/): the old bot, the hand-written levels and single-card archetypes.
import { BOT_TUNE } from "../public/rt-bot.js";

export const arch = (base, over = {}) => ({ spend: 1, hire: 0, hireShare: 0.6, workers: 0, payback: 0, counter: 0, lane: true, forts: 0, strike: false, strikeF: 1, danger: 1800, exact: true, spread: false, base, ...over });

/** Training opponents. `old` has no tune (it is test/bots/bot-v0.mjs). */
export const TRAIN_POOL = {
  old: { old: true },
  easy: { tune: structuredClone(BOT_TUNE.easy) },
  medium: { tune: structuredClone(BOT_TUNE.medium) },
  akRush: { tune: arch({ ak: 1 }) },
  uziRush: { tune: arch({ uzi: 1 }) },
  snpMass: { tune: arch({ snp: 1 }) },
  // the same single-card armies with an economy: they are the hard part of the pool
  akEco: { tune: arch({ ak: 1 }, { hire: 3, workers: 25, payback: 260 }) },
  uziEco: { tune: arch({ uzi: 1 }, { hire: 3, workers: 25, payback: 260 }) },
  mixEco: { tune: arch({ ak: 4, uzi: 3, snp: 2, jav: 0.5, pzf: 0.5 }, { hire: 3, workers: 25, payback: 260, counter: 1 }) },
};

/** Opponents the training never sees: it checks that the result is not just fitted to the pool. */
export const HELD_OUT = {
  mixedEco: { tune: arch({ ak: 3, uzi: 2, gl: 1, flame: 1 }, { hire: 2, workers: 16, payback: 220, counter: 0.5 }) },
  armored: { tune: arch({ kol: 2, mini: 2, ak: 2, flak: 1 }, { hire: 1, workers: 8, payback: 120 }) },
  airAndAA: { tune: arch({ dro: 2, pzf: 2, ak: 3 }, { hire: 1, workers: 8, payback: 120 }) },
  forter: { tune: arch({ ak: 4, uzi: 2 }, { hire: 1, workers: 10, payback: 160, forts: 5, counter: 0.5 }) },
};

/** Knobs the training changes. [name, low, high, integer?]. Card weights come first. */
export const GENES = [
  ["ak", 0, 12], ["uzi", 0, 12], ["snp", 0, 12], ["gl", 0, 8], ["flame", 0, 8], ["pzf", 0, 8], ["jav", 0, 8], ["kol", 0, 8], ["mini", 0, 8], ["flak", 0, 8], ["dro", 0, 8],
  ["counter", 0, 2.5], ["hire", 0, 6, true], ["hireShare", 0.1, 1], ["workers", 0, 50, true], ["payback", 30, 500], ["spend", 0.3, 1], ["danger", 500, 3500], ["forts", 0, 5, true], ["strikeF", 0.5, 4],
];
const CARDS = new Set(["ak", "uzi", "snp", "gl", "flame", "pzf", "jav", "kol", "mini", "flak", "dro"]);

/** Genome (each gene scaled to 0..1) -> bot tune. */
export function decode(z) {
  const tune = { lane: true, strike: true, exact: true, spread: false, base: {} };
  GENES.forEach(([name, lo, hi, int], i) => {
    let v = lo + Math.min(1, Math.max(0, z[i])) * (hi - lo);
    if (int) v = Math.round(v);
    if (CARDS.has(name)) tune.base[name] = v; else tune[name] = v;
  });
  return tune;
}
/** Bot tune -> genome (inverse of decode, used for the starting point). */
export function encode(tune) {
  return GENES.map(([name, lo, hi]) => ((CARDS.has(name) ? tune.base[name] ?? 0 : tune[name]) - lo) / (hi - lo));
}
