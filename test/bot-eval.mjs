// Final evaluation of the bots (docs/papers/). Usage: node test/bot-eval.mjs [gamesPerPair=16] [maxMin=8]
// Reads the trained champion from docs/papers/data/train-state.json and writes docs/papers/data/eval.json:
//  ladder   all against all (wins, games), seeds 9000+ (the training used 5000+: disjoint)
//  heldOut  hard-by-hand and trained against four opponents the training never saw
//  ablation each knob of the trained bot switched off, against the full trained bot
//  series   one sample match of trained vs hard-by-hand: units and money over time
import { readFileSync, writeFileSync } from "node:fs";
import { readFileSync as _rf } from "node:fs";
const HAND = JSON.parse(_rf(new URL("../docs/papers/data/hard-by-hand.json", import.meta.url), "utf8"));
import { BOT_TUNE } from "../public/rt-bot.js";
import { decode } from "./bot-pool.mjs";
import { HELD_OUT, TRAIN_POOL } from "./bot-pool.mjs";
import { runMatches, scoreOf } from "./match-pool.mjs";

const [gpp = "16", maxMin = "8"] = process.argv.slice(2);
const G = +gpp, M = +maxMin;
const state = JSON.parse(readFileSync(new URL("../docs/papers/data/train-state.json", import.meta.url), "utf8"));
const trained = decode(state.m);
const BOTS = {
  old: { old: true },
  easy: { tune: BOT_TUNE.easy },
  medium: { tune: BOT_TUNE.medium },
  hardByHand: { tune: HAND },
  trained: { tune: trained },
  akRush: TRAIN_POOL.akRush,
  mixEco: TRAIN_POOL.mixEco,
};
const t0 = Date.now();
const names = Object.keys(BOTS);

async function vs(pairs, seed0) {
  // pairs: [[specA, specB]] -> [{score of A, games, w, l, d}] ; each pair G games, seats alternate
  const jobs = [], idx = [];
  pairs.forEach(([a, b], pi) => { for (let k = 0; k < G; k++) { const swap = k % 2 === 1; jobs.push({ s0: swap ? b : a, s1: swap ? a : b, seed: seed0 + pi * 100 + k, maxMin: M }); idx.push([pi, swap]); } });
  const res = await runMatches(jobs, (d, n) => { if (d % 50 === 0) process.stderr.write(`  ${d}/${n}\n`); });
  const out = pairs.map(() => ({ w: 0, l: 0, d: 0, secs: 0, lim: 0, games: 0 }));
  res.forEach((r, i) => { const [pi, swap] = idx[i], s = scoreOf(r, swap), o = out[pi]; o.games++; o.secs += r.secs; if (r.limit) o.lim++; if (s === 1) o.w++; else if (s === 0) o.l++; else o.d++; });
  return out;
}

// 1 ladder
const pairs = [], meta = [];
for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { pairs.push([BOTS[names[i]], BOTS[names[j]]]); meta.push([names[i], names[j]]); }
console.log("ladder", pairs.length, "pairs");
const lad = await vs(pairs, 9000);
const ladder = meta.map(([a, b], i) => ({ a, b, ...lad[i] }));
writeFileSync(new URL("../docs/papers/data/eval.json", import.meta.url), JSON.stringify({ trained, G, M, ladder }, null, 1));

// 2 held-out
const ho = Object.entries(HELD_OUT);
const hp = [], hm = [];
for (const who of ["hardByHand", "trained"]) for (const [on, os] of ho) { hp.push([BOTS[who], os]); hm.push([who, on]); }
console.log("held-out", hp.length);
const hr = await vs(hp, 12000);
const heldOut = hm.map(([who, on], i) => ({ who, opp: on, ...hr[i] }));

// 3 ablations of the trained bot (each against the full trained bot)
const off = { counter: { counter: 0 }, lane: { lane: false, spread: true }, hire: { hire: 0 }, forts: { forts: 0 }, strike: { strike: false }, exact: { exact: false } };
const ap = [], am = [];
for (const [k, o] of Object.entries(off)) { ap.push([{ tune: { ...trained, ...o } }, BOTS.trained]); am.push(k); }
console.log("ablation", ap.length);
const ar = await vs(ap, 15000);
const ablation = am.map((k, i) => ({ knob: k, ...ar[i] }));

const doc = { trained, hand: HAND, state: { gen: state.gen, m: state.m, s: state.s }, G, M, ladder, heldOut, ablation, seconds: (Date.now() - t0) / 1000 };
writeFileSync(new URL("../docs/papers/data/eval.json", import.meta.url), JSON.stringify(doc, null, 1));
console.log("eval done in", doc.seconds, "s");
process.exit(0);
