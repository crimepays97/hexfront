// tug-measure.mjs - "Tauziehen" bot against bot: how long a game takes, how many reach overtime, seat 1 against seat 2, which cards win.
// Run: node tools/tug-measure.mjs [games] [first seed] [rush]. Loadouts: every second game the default one for both, else drawn by the seed (same one for both seats).
// "rush": one side (seat alternates) plays the fixed strategy "6 workers, then masses of tier 1 and 2" against the computer, default cards.
// Lead: the middle of the two foremost ground units lies beyond 60 % of the lane (side 0) or before 40 % (side 1); a change is the other side taking it over.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { mulberry32, UNITS } from '../public/sim.js';
import { rtPreview } from '../public/rt.js';
import { TUG, TUG_TIER, TUG_SLOTS, TUG_LOADOUT, tugRules } from '../public/tug-cards.js';
import { newTugMatch } from '../public/tug-match.js';

// V2='{}' plays with the rules of the test system (b.tug.v2); V2='{"w":10000,"pay":2}' tries other values.
const V2 = !!process.env.V2;
if (V2) Object.assign(TUG.v2, JSON.parse(process.env.V2));

function draw(rnd) {
  return [1, 2, 3, 4].flatMap((t) => {
    const pool = Object.keys(TUG_TIER).filter((k) => TUG_TIER[k] === t);
    return Array.from({ length: TUG_SLOTS[t] }, () => pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  });
}

/** The fixed strategy of the measurement: six workers, tier 2, then every coin into tier 1 and 2 cards in turn. */
function rush(M, team) {
  const b = rtPreview(M.b, team), lo = b.tug.lo[team];
  if (b.workers[team] < TUG.maxWorkers) return void M.act(team, { type: 'worker' });
  if (b.tug.tier[team] < 2) return void M.act(team, { type: 'tierup' });
  const list = lo.filter((k) => TUG_TIER[k] <= 2);
  for (let i = 0; i < 40; i++) if (M.act(team, { type: 'queue', key: list[(Math.floor(M.b.tick / 30) + i) % list.length], d: 1 })) return;
}

/** One-card strategy: (six workers,) the card's tier, then every coin into that one card. */
function single(M, team, key, workers) {
  const b = rtPreview(M.b, team);
  if (workers && b.workers[team] < TUG.maxWorkers) return void M.act(team, { type: 'worker' });
  if (b.tug.tier[team] < TUG_TIER[key]) return void M.act(team, { type: 'tierup' });
  for (let i = 0; i < 40; i++) if (M.act(team, { type: 'queue', key, d: 1 })) return;
}
/** The default cards with `key` in place of the last one of its tier. */
const withCard = (key) => {
  if (TUG_LOADOUT.includes(key)) return TUG_LOADOUT;
  const i = TUG_LOADOUT.findLastIndex((k) => TUG_TIER[k] === TUG_TIER[key]);
  return TUG_LOADOUT.map((k, n) => (n === i ? key : k));
};
/** "one": every card as the only one, with and without workers, against the computer of `level` (`games` per case, seats alternating). */
function playOne({ seed, key, workers, level }) {
  const seat = seed % 2, lo = [TUG_LOADOUT, TUG_LOADOUT];
  lo[seat] = withCard(key);
  const M = newTugMatch({ seed, loadouts: lo, bot: [1 - seat], level, v2: V2 }), { f, b } = M;
  while (!b.over && b.tick < 80_000) {
    if (b.tick % 30 === 0) single(M, seat, key, workers);
    f.step(f, []);
  }
  return { key, workers, win: b.winner === seat ? 1 : 0, secs: b.tick / 60 };
}

function front(b) {
  let a = -Infinity, c = Infinity;
  for (const u of b.units) {
    if (u.dead || u.born === undefined || UNITS[u.t].air) continue;
    if (u.team === 0) a = Math.max(a, u.x); else c = Math.min(c, u.x);
  }
  return a === -Infinity && c === Infinity ? 0.5 : ((a === -Infinity ? 0 : a) + (c === Infinity ? b.w : c)) / 2 / b.w;
}

function play(seed, mode) {
  const rnd = mulberry32(seed * 7 + 1);
  const isRush = mode === 'rush', seat = seed % 2; // the seat of the fixed strategy
  const mirror = isRush || seed % 2 === 0;
  const a = mirror ? TUG_LOADOUT : draw(rnd), c = mirror ? TUG_LOADOUT : draw(rnd);
  const M = newTugMatch({ seed, loadouts: [a, c], bot: isRush ? [1 - seat] : [0, 1], v2: V2 }), { f, b } = M;
  const ev = [];
  let peak = 0;
  let contact = null, at4 = null; // first hit (s), who leads at 4:00
  // every 10 s from 3:00: per side the waves alive (a delivery with at least 3 men still standing), and all men on the field
  const waves = [], field = [], takt = tugRules(V2).takt;
  const count = () => {
    for (const t of [0, 1]) {
      const n = new Map();
      for (const u of b.units) if (!u.dead && u.born !== undefined && u.team === t) { const k = Math.floor(u.born / takt); n.set(k, (n.get(k) ?? 0) + 1); }
      waves.push([...n.values()].filter((v) => v >= 3).length);
    }
    field.push(b.units.filter((u) => !u.dead && u.born !== undefined).length);
  };
  let lead = null, first = null, changes = 0, ignites = [0, 0];
  while (!b.over && b.tick < 80_000) {
    if (isRush && b.tick % 30 === 0) rush(M, seat);
    f.step(f, ev);
    for (const e of ev) if (e.k === 'ignite') ignites[e.team]++;
    ev.length = 0;
    if (contact === null && b.tick % 6 === 0 && Object.values(b.stat).some((s) => s.dmg > 0)) contact = b.tick / 60;
    if (b.tick % 600 === 0 && b.tick >= 3 * 60 * 60) count();
    if (b.tick % 300 === 0) {
      peak = Math.max(peak, b.units.filter((u) => !u.dead).length);
      const x = front(b), now = x > 0.6 ? 0 : x < 0.4 ? 1 : lead;
      if (now !== null && lead !== null && now !== lead) changes++;
      lead = now; first ??= now;
      if (b.tick === 4 * 60 * 60) at4 = lead;
    }
  }
  const hp = b.tug.hq.map((id) => Math.round(b.units.find((u) => u.id === id).hp));
  const heavy = [0, 1].map((t) => Object.entries(b.st.spawned[t]).reduce((s, [k, n]) => s + (TUG_TIER[k] === 4 ? n : 0), 0));
  const cards4 = [0, 1].map((t) => Object.entries(b.queue[t]).reduce((s, [k, n]) => s + (TUG_TIER[k] === 4 ? n : 0), 0));
  const men = [0, 1].map((t) => Object.values(b.st.spawned[t]).reduce((s, n) => s + n, 0));
  return { seed, seat, waves, field, contact, at4, first, changes, ignites, secs: b.tick / 60, winner: b.over ? b.winner : 'open', hp, lo: [a, c], mirror, tier: b.tug.tier, heavy, cards4, men, peak, wl: b.tug.wl };
}

if (!isMainThread && workerData.mode === 'one') {
  for (const job of workerData.seeds) parentPort.postMessage(playOne(job));
} else if (!isMainThread) {
  for (const seed of workerData.seeds) parentPort.postMessage(play(seed, workerData.mode));
} else if (process.argv[4] === 'one') {
  // node tools/tug-measure.mjs games first one [level] [key,key,...]
  const games = +process.argv[2], first = +process.argv[3], level = process.argv[5] ?? 'hard';
  const keys = process.argv[6]?.split(',') ?? Object.keys(TUG_TIER);
  const jobs = keys.flatMap((key) => (process.env.ONLY === 'mit' ? [true] : [true, false]).flatMap((workers) => Array.from({ length: games }, (_, i) => ({ seed: first + i, key, workers, level }))));
  const n = Math.max(1, Math.min(8, availableParallelism() - 2)), res = {};
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((ok, no) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { mode: 'one', seeds: jobs.filter((_, i) => i % n === w) } });
    worker.on('message', (m) => { const r = (res[`${m.key} ${m.workers ? 'mit' : 'ohne'}`] ??= [0, 0]); r[0] += m.win; if (++r[1] === games) console.log(`${m.key} ${m.workers ? 'mit' : 'ohne'} Arbeiter: ${r[0]}/${games}`); });
    worker.on('error', no); worker.on('exit', ok);
  })));
  console.log(`über die Hälfte (${level}): ${Object.entries(res).filter(([, [w, m]]) => w * 2 > m).map(([k, [w, m]]) => `${k} ${w}/${m}`).join(', ') || 'keine'}`);
} else {
  const games = +(process.argv[2] ?? 200), first = +(process.argv[3] ?? 1), mode = process.argv[4] ?? '';
  const n = Math.max(1, Math.min(6, availableParallelism() - 4));
  const seeds = Array.from({ length: games }, (_, i) => first + i);
  const all = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((res, rej) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { mode, seeds: seeds.filter((_, i) => i % n === w) } });
    worker.on('message', (m) => { all.push(m); console.log(`#${m.seed} ${Math.round(m.secs)} s, Sieger ${m.winner}, Wechsel ${m.changes}, erster ${m.first}, Spitze ${m.peak}${mode === 'rush' ? `, Strategie ${m.winner === m.seat ? 'gewinnt' : 'verliert'}` : ''}`); if (all.length % 20 === 0) console.error(`${all.length}/${games} (${Math.round((Date.now() - t0) / 1000)} s)`); });
    worker.on('error', rej); worker.on('exit', res);
  })));
  const pct = (x, of = all.length) => `${Math.round((100 * x) / of)} %`;
  const secs = all.map((g) => g.secs).sort((x, y) => x - y);
  const min = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const wins = [0, 1].map((t) => all.filter((g) => g.winner === t).length);
  console.log(`Spiele ${all.length}, offen ${all.filter((g) => g.winner === 'open').length}`);
  console.log(`Dauer: Median ${min(secs[secs.length >> 1])}, kürzestes ${min(secs[0])}, längstes ${min(secs.at(-1))}, 5 bis 9 min ${pct(secs.filter((s) => s >= 300 && s <= 540).length)}`);
  console.log(`Führungswechsel je Spiel: Mittel ${(all.reduce((s, g) => s + g.changes, 0) / all.length).toFixed(2)}, Spiele ohne Wechsel ${pct(all.filter((g) => !g.changes).length)}`);
  const led = all.filter((g) => g.first !== null && (g.winner === 0 || g.winner === 1));
  console.log(`Wer zuerst führt, gewinnt: ${pct(led.filter((g) => g.winner === g.first).length, led.length || 1)} (${led.length} Spiele)`);
  const four = all.filter((g) => g.at4 !== null && (g.winner === 0 || g.winner === 1)), hit = all.map((g) => g.contact ?? Infinity).sort((x, y) => x - y);
  console.log(`Erster Treffer: Median ${hit[hit.length >> 1].toFixed(1)} s, spätester ${hit.at(-1).toFixed(1)} s`);
  console.log(`Wer bei 4:00 führt, gewinnt: ${pct(four.filter((g) => g.winner === g.at4).length, four.length || 1)} (${four.length} von ${all.length} Spielen mit Führendem)`);
  const w = all.flatMap((g) => g.waves).sort((x, y) => x - y), men_ = all.flatMap((g) => g.field).sort((x, y) => x - y), q = (l, p) => l[Math.floor((l.length - 1) * p)];
  console.log(`Wellen je Seite ab 3:00 (alle 10 s): Median ${q(w, 0.5)}, unteres Zehntel ${q(w, 0.1)}, mindestens 5 in ${pct(w.filter((v) => v >= 5).length, w.length)}; Einheiten auf dem Feld Median ${q(men_, 0.5)}, oberes Zehntel ${q(men_, 0.9)}`);
  console.log(`Brandgraben gezündet je Spiel (beide Seiten): ${(all.reduce((s, g) => s + g.ignites[0] + g.ignites[1], 0) / all.length).toFixed(1)}`);
  if (mode === 'rush') console.log(`Strategie "6 Arbeiter, Masse 1/2": Siegquote ${pct(all.filter((g) => g.winner === g.seat).length)}`);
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
