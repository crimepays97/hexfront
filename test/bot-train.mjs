// Training of the hard bot (docs/papers/): a diagonal evolution strategy (cross-entropy style, log-rank weights) over the knobs of the bot,
// evaluated by whole matches against a pool of opponents, with a hall of fame of earlier champions. Resumable: state in docs/papers/data/.
// Usage: node test/bot-train.mjs [generations=14] [lambda=12] [gamesPerOpponent=2] [maxMinutes=10]
import { Worker } from "node:worker_threads";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { readFileSync as _rf } from "node:fs";
const HAND = JSON.parse(_rf(new URL("../docs/papers/data/hard-by-hand.json", import.meta.url), "utf8"));
import { BOT_TUNE } from "../public/rt-bot.js";
import { mulberry32 } from "../public/sim.js";
import { decode, encode, GENES, TRAIN_POOL } from "./bot-pool.mjs";

const [gens = "14", lambda = "12", gpo = "2", maxMin = "10"] = process.argv.slice(2);
const STATE = new URL("../docs/papers/data/train-state.json", import.meta.url), LOG = new URL("../docs/papers/data/train-log.json", import.meta.url);
const N = GENES.length, MU = Math.ceil(+lambda / 3), ALPHA = 0.5, FLOOR = 0.04;
const wts = Array.from({ length: MU }, (_, i) => Math.log(MU + 0.5) - Math.log(i + 1)); const ws = wts.reduce((a, b) => a + b, 0);

let st = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : { gen: 0, m: encode(HAND), s: Array(N).fill(0.25), hof: [encode(HAND)], seed: 20260 };
const log = existsSync(LOG) ? JSON.parse(readFileSync(LOG, "utf8")) : [];

const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(new URL("./bot-train-worker.mjs", import.meta.url)));
async function runJobs(jobs) {
  const out = new Map(); let next = 0, done = 0;
  return new Promise((resolve) => {
    const feed = (w) => { if (next < jobs.length) w.postMessage(jobs[next++]); };
    for (const w of workers) {
      w.removeAllListeners("message");
      w.on("message", (m) => { out.set(m.id, m.r); if (++done === jobs.length) resolve(out); else feed(w); });
      feed(w);
    }
  });
}

const randn = (rnd) => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clamp = (x) => Math.min(1, Math.max(0, x));

for (let g = st.gen; g < +gens; g++) {
  const t0 = Date.now(), rnd = mulberry32(st.seed + g * 97);
  // candidates: the mean itself plus lambda samples
  const cands = [st.m.slice(), ...Array.from({ length: +lambda }, () => st.m.map((m, i) => clamp(m + st.s[i] * randn(rnd))))];
  const opps = Object.entries(TRAIN_POOL).map(([n, s]) => [n, s]).concat(st.hof.map((z, i) => ["hof" + i, { tune: decode(z) }]));
  const jobs = []; let id = 0; const meta = [];
  cands.forEach((z, ci) => opps.forEach(([on, os], oi) => { for (let k = 0; k < +gpo; k++) {
    const swap = k % 2 === 1, seed = 5000 + g * 1000 + oi * 20 + k, me = { tune: decode(z) };
    jobs.push({ id, s0: swap ? os : me, s1: swap ? me : os, seed, maxMin: +maxMin }); meta[id++] = { ci, oi, swap };
  } }));
  const res = await runJobs(jobs);
  const score = cands.map(() => 0), per = cands.map(() => opps.map(() => 0)), cnt = opps.map(() => 0);
  for (const [jid, r] of res) {
    const { ci, oi, swap } = meta[jid];
    const mine = r.win === null ? 0.5 : (r.win === 0) === !swap ? 1 : 0;
    per[ci][oi] += mine; if (ci === 0) cnt[oi]++;
  }
  per.forEach((row, ci) => { row.forEach((v, oi) => { row[oi] = v / cnt[oi]; }); score[ci] = row.reduce((a, b) => a + b, 0) / row.length; });
  // selection among the samples (index 1..), the mean (index 0) is only measured
  const order = score.map((f, i) => [f, i]).slice(1).sort((a, b) => b[0] - a[0]);
  const elite = order.slice(0, MU).map(([, i]) => cands[i]);
  const m2 = Array(N).fill(0); elite.forEach((z, k) => z.forEach((v, i) => { m2[i] += (wts[k] / ws) * v; }));
  const s2 = Array(N).fill(0); elite.forEach((z, k) => z.forEach((v, i) => { s2[i] += (wts[k] / ws) * (v - m2[i]) ** 2; }));
  const champ = cands[order[0][1]];
  const entry = {
    gen: g, opponents: opps.map(([n]) => n), meanScore: score[0], bestScore: order[0][0], sampleMean: score.slice(1).reduce((a, b) => a + b, 0) / +lambda, sampleWorst: order[order.length - 1][0],
    perOpponentMean: per[0], perOpponentBest: per[order[0][1]], m: st.m.slice(), s: st.s.slice(), champ: champ.slice(), seconds: (Date.now() - t0) / 1000, matches: jobs.length,
  };
  log.push(entry);
  st = { gen: g + 1, seed: st.seed, m: st.m.map((m, i) => (1 - ALPHA) * m + ALPHA * m2[i]), s: st.s.map((s, i) => Math.max(FLOOR, (1 - ALPHA) * s + ALPHA * Math.sqrt(s2[i]))), hof: [...st.hof, champ].slice(-2) };
  writeFileSync(STATE, JSON.stringify(st)); writeFileSync(LOG, JSON.stringify(log));
  console.log(`gen ${g}: mean ${score[0].toFixed(3)} best ${order[0][0].toFixed(3)} sampleMean ${entry.sampleMean.toFixed(3)}  ${entry.matches} matches in ${entry.seconds.toFixed(0)} s`);
}
for (const w of workers) w.terminate();
