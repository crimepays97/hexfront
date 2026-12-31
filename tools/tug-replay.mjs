// tug-replay.mjs - computes a saved "Tauziehen" match again in Node (seed, loadouts, v2, command log) and compares the check sums (docs/packages/tauziehen-pvp.md, P4).
// Run: node tools/tug-replay.mjs <file.json> [more]. Exit code: 0 the same, 1 a difference, 2 a file that cannot be read.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createRt, rtAdvance } from '../public/rt.js';
import { tugSum } from '../public/tug-sum.js';

/** rec: the JSON of tugRecord (tug-net.js). sums: all of the replay; diff: the first difference ({ tick, saved, replay }) or null. */
export function replay(rec) {
  if (rec?.kind !== 'tug-replay' || !Array.isArray(rec.log) || !Array.isArray(rec.sums) || !Number.isInteger(rec.tick)) throw new Error('not a tug-replay file');
  const b = createRt(rec.seed, { tug: { loadouts: rec.loadouts, v2: rec.v2, strikes: rec.strikes } });
  b.log = rec.log.map((e) => ({ ...e }));
  rtAdvance(b, rec.tick);
  const sums = b.sums ?? [];
  const mine = new Map(sums.map((s) => [s.tick, s.hash])), saved = new Map(rec.sums.map((s) => [s.tick, s.hash]));
  let diff = null;
  for (const tick of [...new Set([...mine.keys(), ...saved.keys()])].sort((x, y) => x - y)) {
    if (mine.get(tick) !== saved.get(tick)) { diff = { tick, saved: saved.get(tick) ?? null, replay: mine.get(tick) ?? null }; break; }
  }
  const final = tugSum(b);
  // the match may differ between the last sum and its end
  if (!diff && (b.tick !== rec.tick || final !== rec.final)) diff = { tick: b.tick, saved: rec.final, replay: final };
  return { sums, tick: b.tick, final, winner: b.winner, diff };
}

const hex = (h) => (h === null ? 'none' : h.toString(16).padStart(8, '0'));
function main(files) {
  if (!files.length) { console.error('usage: node tools/tug-replay.mjs <file.json> [more]'); return 2; }
  let code = 0;
  for (const file of files) {
    let rec, r;
    try { rec = JSON.parse(readFileSync(file, 'utf8')); r = replay(rec); } catch (e) { console.error(`${file}: ${e.message}`); code = 2; continue; }
    console.log(`${file}: seed ${rec.seed}, version ${rec.v}, v2 ${rec.v2}, ${rec.log.length} orders`);
    for (const s of r.sums) console.log(`  tick ${s.tick}  ${hex(s.hash)}`);
    console.log(`  end  ${r.tick}  ${hex(r.final)}  winner ${r.winner}`);
    if (r.diff) { console.log(`  FIRST DIFFERENCE at tick ${r.diff.tick}: saved ${hex(r.diff.saved)}, replay ${hex(r.diff.replay)}`); code ||= 1; } else console.log('  same');
  }
  return code;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2));
