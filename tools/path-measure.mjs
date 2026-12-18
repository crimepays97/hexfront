// Measurement tool for pathfinding and target choice (docs/packages/pathfinding-targeting.md).
// Runs scenarios headless on the real simulation (no browser) and prints key figures per scenario:
//   done      units that reached the goal line / captured the house within the time limit, of all
//   t50 / t90 seconds until half / nine tenths of the units were done (done only)
//   ratio     driven path divided by the straight line start -> goal (median / worst, done units only)
//   still     longest stretch in seconds in which a unit moved less than 10 units per second
//   noProg    longest stretch in seconds without 40 units of progress towards the goal (circling, back-and-forth)
//   rev       reversals of the heading (> 100 degrees within 0.5 s), summed over all units
//   loops     full turns of the heading (sum of |heading change| / 2pi), per unit (median / worst)
//   ms/tick   CPU time of one simulation tick (whole scenario, all units)
// Usage: node tools/path-measure.mjs [scenario-prefix ...] [--json out.json]   (no argument: all scenarios)
import { createRt, rtAdvance } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { cityBox } from "../public/city.js";
// houses.js does not export gapK: the same distance (to the nearest building of the complex) is rebuilt here
const gapBox = (c, x, y) => Math.hypot(Math.max(Math.abs(x - c.x) - c.hw, 0), Math.max(Math.abs(y - c.y) - c.hh, 0));
const gapK = (b, k, x, y) => { let d = 1e9; for (const i of b.hz.mem[k]) d = Math.min(d, gapBox(b.city[i], x, y)); return d; };

const args = process.argv.slice(2);
const jsonAt = args.indexOf("--json");
const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
const want = new Set(args);
const TPS = 60;
const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const fmt = (v, n = 1) => (v === null || v === undefined ? "-" : typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(n)) : String(v));

/** A fresh match without start nests and bots; `houses: false` switches the house rules off (pure walking). */
function world(seed, opts = {}) {
  const b = createRt(seed, { factions: ["aegis", "aegis"], houses: opts.houses });
  b.units = [];
  b.oil = [1e9, 1e9]; // vehicles must not run dry (oil use would stop them and spoil the measurement)
  return b;
}
function spawn(b, spec) {
  const u = simUnit(b, { team: 0, ...spec }, 0);
  u.id = b.nid++;
  b.units.push(u);
  return u;
}

/** Runs a scenario. `items`: [{ u, goal(u, b) -> true when done, goalPt?: {x,y} }]. */
function run(b, items, seconds) {
  const st = items.map(({ u }) => ({ u, x0: u.x, y0: u.y, path: 0, px: u.x, py: u.y, win: { x: u.x, y: u.y }, still: 0, stillMax: 0, best: null, bestT: 0, noProg: 0, hd: null, hdSum: 0, rev: 0, done: -1, hx: u.x, hy: u.y }));
  let cpu = 0;
  const N = seconds * TPS;
  for (let i = 1; i <= N; i++) {
    const t0 = process.hrtime.bigint();
    rtAdvance(b, b.tick + 1);
    cpu += Number(process.hrtime.bigint() - t0);
    let open = 0;
    items.forEach((it, k) => {
      const s = st[k], u = it.u;
      if (s.done >= 0) return;
      open++;
      s.path += Math.hypot(u.x - s.px, u.y - s.py); s.px = u.x; s.py = u.y;
      const prog = it.goalPt ? -Math.hypot(it.goalPt.x - u.x, it.goalPt.y - u.y) : (u.team === 0 ? u.x : -u.x);
      if (s.best === null || prog > s.best + 40) { s.best = prog; s.bestT = i; }
      s.noProg = Math.max(s.noProg, (i - s.bestT) / TPS);
      if (i % TPS === 0) {
        const mv = Math.hypot(u.x - s.win.x, u.y - s.win.y);
        s.still = mv < 10 ? s.still + 1 : 0; s.stillMax = Math.max(s.stillMax, s.still);
        s.win = { x: u.x, y: u.y };
      }
      if (i % 30 === 0) {
        const dx = u.x - s.hx, dy = u.y - s.hy; s.hx = u.x; s.hy = u.y;
        if (Math.hypot(dx, dy) > 6) {
          const h = Math.atan2(dy, dx);
          if (s.hd !== null) { let d = h - s.hd; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; s.hdSum += Math.abs(d); if (Math.abs(d) > 1.75) s.rev++; }
          s.hd = h;
        }
      }
      if (it.goal(u, b)) s.done = i;
    });
    if (!open) break;
  }
  return { st, cpuPerTick: cpu / 1e6 / Math.max(1, Math.min(N, b.tick)) };
}
function summarize(name, items, res, note = "") {
  const all = res.st.length, done = res.st.filter((s) => s.done >= 0);
  const ts = done.map((s) => s.done / TPS).sort((a, b) => a - b);
  const ratio = [];
  res.st.forEach((s, k) => { if (s.done < 0) return; const it = items[k], g = it.goalPt ?? { x: s.px, y: s.y0 }, straight = Math.hypot(g.x - s.x0, g.y - s.y0); if (straight > 50) ratio.push(s.path / straight); });
  return {
    name, note, units: all, done: done.length,
    t50: ts.length >= all / 2 ? ts[Math.ceil(all / 2) - 1] : null, t90: ts.length >= all * 0.9 ? ts[Math.ceil(all * 0.9) - 1] : null,
    ratioMed: med(ratio), ratioMax: ratio.length ? Math.max(...ratio) : null,
    stillMax: Math.max(0, ...res.st.map((s) => s.stillMax)), noProgMax: Math.max(0, ...res.st.map((s) => s.noProg)),
    rev: res.st.reduce((a, s) => a + s.rev, 0), loopsMed: med(res.st.map((s) => s.hdSum / (2 * Math.PI))), loopsMax: Math.max(0, ...res.st.map((s) => s.hdSum / (2 * Math.PI))),
    msTick: res.cpuPerTick,
  };
}

const box = cityBox(createRt(1, {}).city); // the town: x 4210..7190
const scenarios = {};
const through = (u) => (u.team === 0 ? u.x >= box.x1 + 250 : u.x <= box.x0 - 250);

// ---- A: one vehicle type drives through the town at many heights (the narrow lanes), no enemy, house rules off ----
for (const t of ["kol", "zar", "btr", "mas", "lob", "bab", "tec", "apc", "tgr", "bik"]) {
  scenarios["lane-" + t] = () => {
    const b = world(11, { houses: false });
    const items = [];
    let n = 0;
    for (let y = 200; y < 4900; y += 235, n++) { const u = spawn(b, { t, team: 0, x: box.x0 - 250 - (n % 4) * 160, y }); items.push({ u, goal: through }); }
    return { b, items, seconds: 150, note: n + " lanes" };
  };
}
// ---- B: infantry crowd through the town (they only walk), house rules off ----
scenarios["inf-crowd"] = () => {
  const b = world(12, { houses: false });
  const items = [];
  for (let i = 0; i < 40; i++) { const u = spawn(b, { t: "sol", w: "ak", team: 0, x: box.x0 - 150 - (i % 5) * 40, y: 1800 + ((i * 53) % 1500) }); items.push({ u, goal: through }); }
  return { b, items, seconds: 120, note: "40 men, one side" };
};
// ---- C: men come up out of the tunnel at spots inside the town ----
scenarios["tunnel-exit"] = () => {
  const b = world(13, { houses: false });
  const items = [];
  let n = 0;
  for (let gx = 0; gx < 14 && n < 36; gx++) for (let gy = 0; gy < 12 && n < 36; gy++) {
    const x = box.x0 + 120 + gx * 200 + (gy % 3) * 37, y = 150 + gy * 400 + (gx % 4) * 53;
    if (b.city.some((c) => Math.abs(x - c.x) < c.hw + 30 && Math.abs(y - c.y) < c.hh + 30)) continue;
    if ((gx * 7 + gy * 3) % 4) continue;
    const u = spawn(b, { t: "sol", w: "ak", team: 0, x, y }); items.push({ u, goal: through }); n++;
  }
  return { b, items, seconds: 90, note: n + " exits (open ground in the town)" };
};
// ---- D: one free house, all others already ours: what does a unit do when it lies ahead / behind at several distances ----
function houseCase(t, gap, ahead) {
  return () => {
    const b = world(14, {});
    const h = b.hz;
    h.own.fill(0); h.kn[0].fill(0); h.kn[1].fill(0);
    const u = spawn(b, { t, w: t === "sol" ? "ak" : undefined, team: 0, x: ahead ? box.x0 - 40 : box.x1 + 40, y: 2600 });
    let bk = -1, bd = 1e9;
    for (let k = 0; k < h.ids.length; k++) {
      const g = gapK(b, k, u.x, u.y), c = b.city[h.ids[k]];
      if (ahead ? c.x < u.x : c.x > u.x) continue;
      const dd = Math.abs(g - gap) + Math.abs(c.y - u.y) * 0.05;
      if (dd < bd) { bd = dd; bk = k; }
    }
    h.own[bk] = -1; h.kn[0][bk] = -1; h.kn[1][bk] = -1;
    const g0 = gapK(b, bk, u.x, u.y);
    const items = [{ u, goal: (uu, bb) => bb.hz.own[bk] === 0 }];
    return { b, items, seconds: 50, note: `${t} house ${Math.round(g0)} away (${ahead ? "ahead" : "behind"}), taken = done`, extra: () => ({ x: Math.round(u.x), y: Math.round(u.y), taken: b.hz.own[bk] === 0, gap0: Math.round(g0), gapEnd: Math.round(gapK(b, bk, u.x, u.y)) }) };
  };
}
for (const t of ["sol", "kol", "tec"]) for (const gap of [250, 450, 650, 900, 1300]) scenarios[`house-${t}-${gap}-ahead`] = houseCase(t, gap, true);
for (const gap of [450, 900]) scenarios[`house-sol-${gap}-behind`] = houseCase("sol", gap, false);

const names = Object.keys(scenarios).filter((n) => !want.size || [...want].some((w) => n === w || n.startsWith(w)));
const out = [];
console.log("scenario".padEnd(26), "done".padEnd(7), "t50".padStart(4), "t90".padStart(5), "ratio(med/max)".padStart(15), "still".padStart(6), "noProg".padStart(7), "rev".padStart(5), "loops(med/max)".padStart(15), "ms/tick".padStart(8));
for (const n of names) {
  const sc = scenarios[n]();
  const res = run(sc.b, sc.items, sc.seconds);
  const s = summarize(n, sc.items, res, sc.note);
  if (sc.extra) s.extra = sc.extra();
  out.push(s);
  console.log(n.padEnd(26), `${s.done}/${s.units}`.padEnd(7), fmt(s.t50, 0).padStart(4), fmt(s.t90, 0).padStart(5), `${fmt(s.ratioMed, 2)}/${fmt(s.ratioMax, 2)}`.padStart(15), fmt(s.stillMax, 0).padStart(6), fmt(s.noProgMax, 0).padStart(7), String(s.rev).padStart(5), `${fmt(s.loopsMed, 2)}/${fmt(s.loopsMax, 2)}`.padStart(15), fmt(s.msTick, 2).padStart(8), s.extra ? JSON.stringify(s.extra) : "");
}
if (jsonOut) { const fs = await import("node:fs"); fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1)); console.log("written", jsonOut); }
