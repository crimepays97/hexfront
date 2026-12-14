// Counter matrix: every card type as a single-card army against every other (all money into one card, oil tower when needed).
// Output: docs/papers/data/matrix.json. Usage: node test/bot-matrix.mjs [gamesPerPair=6] [maxMinutes=8]
import { writeFileSync } from "node:fs";
import { runMatches, scoreOf } from "./match-pool.mjs";
import { arch } from "./bot-pool.mjs";

const [gpp = "6", maxMin = "8"] = process.argv.slice(2);
const KINDS = ["ak", "uzi", "snp", "gl", "flame", "pzf", "jav", "kol", "mini", "flak", "dro"];
const jobs = [], meta = [];
for (let a = 0; a < KINDS.length; a++) for (let b = a + 1; b < KINDS.length; b++) for (let k = 0; k < +gpp; k++) {
  const swap = k % 2 === 1, A = { tune: arch({ [KINDS[a]]: 1 }) }, B = { tune: arch({ [KINDS[b]]: 1 }) };
  jobs.push({ s0: swap ? B : A, s1: swap ? A : B, seed: 7000 + k, maxMin: +maxMin }); meta.push({ a, b, swap });
}
const t0 = Date.now();
const res = await runMatches(jobs, (d, n) => { if (d % 50 === 0) console.log(d + "/" + n); });
const wins = KINDS.map(() => KINDS.map(() => 0)), games = KINDS.map(() => KINDS.map(() => 0));
res.forEach((r, i) => { const { a, b, swap } = meta[i], s = scoreOf(r, swap); wins[a][b] += s; wins[b][a] += 1 - s; games[a][b]++; games[b][a]++; });
writeFileSync(new URL("../docs/papers/data/matrix.json", import.meta.url), JSON.stringify({ kinds: KINDS, wins, games, gamesPerPair: +gpp, maxMin: +maxMin, seconds: (Date.now() - t0) / 1000 }));
console.log("done in", ((Date.now() - t0) / 1000).toFixed(0), "s");
