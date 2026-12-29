// tug-measure.mjs - "Tauziehen" bot against bot: how long a game takes, how many reach overtime, seat 1 against seat 2, which cards win.
// Run: node tools/tug-measure.mjs [games] [first seed]. Loadouts: every second game the default one for both, else drawn by the seed (same one for both seats).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { mulberry32 } from '../public/sim.js';
import { TUG, TUG_TIER, TUG_SLOTS, TUG_LOADOUT } from '../public/tug-cards.js';
import { newTugMatch } from '../public/tug-match.js';

function draw(rnd) {
  return [1, 2, 3, 4].flatMap((t) => {
    const pool = Object.keys(TUG_TIER).filter((k) => TUG_TIER[k] === t);
    return Array.from({ length: TUG_SLOTS[t] }, () => pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  });
}

function play(seed) {
  const rnd = mulberry32(seed * 7 + 1);
  const mirror = seed % 2 === 0;
  const a = mirror ? TUG_LOADOUT : draw(rnd), c = mirror ? TUG_LOADOUT : draw(rnd);
  const { f, b } = newTugMatch({ seed, loadouts: [a, c], bot: [0, 1] });
  const ev = [];
  let peak = 0;
  while (!b.over && b.tick < 40_000) { f.step(f, ev); ev.length = 0; if (b.tick % 300 === 0) peak = Math.max(peak, b.units.filter((u) => !u.dead).length); }
  const hp = b.tug.hq.map((id) => Math.round(b.units.find((u) => u.id === id).hp));
  const heavy = [0, 1].map((t) => Object.entries(b.st.spawned[t]).reduce((s, [k, n]) => s + (TUG_TIER[k] === 4 ? n : 0), 0));
  const cards4 = [0, 1].map((t) => Object.entries(b.queue[t]).reduce((s, [k, n]) => s + (TUG_TIER[k] === 4 ? n : 0), 0));
  const men = [0, 1].map((t) => Object.values(b.st.spawned[t]).reduce((s, n) => s + n, 0));
  return { seed, secs: b.tick / 60, winner: b.over ? b.winner : 'open', hp, lo: [a, c], mirror, tier: b.tug.tier, heavy, cards4, men, peak, wl: b.tug.wl };
}

if (!isMainThread) {
  for (const seed of workerData) parentPort.postMessage(play(seed));
} else {
  const games = +(process.argv[2] ?? 200), first = +(process.argv[3] ?? 1);
  const n = Math.max(1, Math.min(8, availableParallelism() - 2));
  const seeds = Array.from({ length: games }, (_, i) => first + i);
  const all = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((res, rej) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: seeds.filter((_, i) => i % n === w) });
    worker.on('message', (m) => { all.push(m); if (all.length % 20 === 0) console.error(`${all.length}/${games} (${Math.round((Date.now() - t0) / 1000)} s)`); });
    worker.on('error', rej); worker.on('exit', res);
  })));
  const pct = (x, of = all.length) => `${Math.round((100 * x) / of)} %`;
  const secs = all.map((g) => g.secs).sort((x, y) => x - y);
  const min = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const wins = [0, 1].map((t) => all.filter((g) => g.winner === t).length);
  console.log(`Spiele ${all.length}, offen ${all.filter((g) => g.winner === 'open').length}`);
  console.log(`Dauer: Median ${min(secs[secs.length >> 1])}, kürzestes ${min(secs[0])}, längstes ${min(secs.at(-1))}, 5 bis 9 min ${pct(secs.filter((s) => s >= 300 && s <= 540).length)}`);
  console.log(`Verlängerung: ${pct(all.filter((g) => g.secs * 60 > TUG.overtime).length)}`);
  console.log(`Sitz 1 / Sitz 2 / unentschieden: ${wins[0]} / ${wins[1]} / ${all.length - wins[0] - wins[1]} (Sitz 1: ${pct(wins[0], wins[0] + wins[1] || 1)} der entschiedenen)`);
  for (const [name, set] of [['gleiche Karten', all.filter((g) => g.mirror)], ['geloste Karten', all.filter((g) => !g.mirror)]]) {
    const w = [0, 1].map((t) => set.filter((g) => g.winner === t).length);
    console.log(`  ${name}: ${w[0]} / ${w[1]} / ${set.length - w[0] - w[1]}`);
  }
  const sides = all.flatMap((g) => [0, 1].map((t) => ({ tier: g.tier[t], heavy: g.heavy[t], cards4: g.cards4[t], men: g.men[t], wl: g.wl[t] })));
  const med = (l) => l.sort((x, y) => x - y)[l.length >> 1];
  console.log(`Stufe erreicht: 2+ ${pct(sides.filter((s) => s.tier >= 2).length, sides.length)}, 3+ ${pct(sides.filter((s) => s.tier >= 3).length, sides.length)}, 4 ${pct(sides.filter((s) => s.tier >= 4).length, sides.length)}`);
  console.log(`Stufe 4 in der Bestellung: Seiten mit mindestens 1 ${pct(sides.filter((s) => s.cards4 > 0).length, sides.length)}, Median ${med(sides.map((s) => s.cards4))}, Höchstwert ${Math.max(...sides.map((s) => s.cards4))}; gelieferte Stufe-4-Einheiten Median ${med(sides.map((s) => s.heavy))}`);
  console.log(`Geliefert je Seite Median ${med(sides.map((s) => s.men))}, gleichzeitig auf dem Feld Spitze Median ${med(all.map((g) => g.peak))}; Arbeiter-Level (Summe) Median ${med(sides.map((s) => s.wl.reduce((a, v) => a + v, 0)))}`);
  const card = {};
  for (const g of all) if (!g.mirror && (g.winner === 0 || g.winner === 1)) for (const t of [0, 1]) for (const k of g.lo[t]) {
    const c = (card[k] ??= [0, 0]); c[1]++; if (g.winner === t) c[0]++;
  }
  console.log('Siegquote je Karte (geloste Spiele):', Object.entries(card).sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1]).map(([k, [w, m]]) => `${k} ${pct(w, m)} (${m})`).join(', '));
}
