// Measurement of vehicle steering in the town (docs/packages/vehicle-lookahead.md). Headless on the real simulation.
// Scenarios: march (own convoy of vehicles and support trucks, no enemy), fight (two mixed convoys meet in the town).
//   touch     ticks in which a vehicle's body touches a house (gap to the wall <= body radius + 1), per vehicle
//   frontal   touches that start while the vehicle drives straight at the wall (heading within 35 degrees of the wall normal, speed > 20)
//   hardTurn  worst heading change within 0.5 s after the touch started... (not measured; see touch/frontal)
//   medStill  support trucks: seconds (windows of 1 s, < 10 units moved) in which the truck stood although it was not parked (u.park) and had a goal
//   medMax    longest such stretch in seconds
// Usage: node tools/vehicle-measure.mjs [march|fight ...] [--seed n]
import { createRt, rtAdvance } from "../public/rt.js";
import { simUnit, hbOf, UNITS } from "../public/sim.js";

const args = process.argv.slice(2);
const si = args.indexOf("--seed"); const SEEDS = si >= 0 ? [Number(args.splice(si, 2)[1])] : [21, 22, 23];
const want = new Set(args);
const TPS = 60;
const mk = (seed, withEnemy) => {
  const b = createRt(seed, { factions: ["aegis", "aegis"] });
  b.units = []; b.oil = [1e9, 1e9];
  const items = [];
  const add = (team, t, x, y, extra = {}) => { const u = simUnit(b, { team, t, x, y, ...extra }, 0); u.id = b.nid++; b.units.push(u); items.push(u); return u; };
  const mix = ["kol", "zar", "btr", "apc", "tgr", "bab", "kol", "btr", "tec", "mas", "zar", "lob", "pkr", "shm", "plz"];
  for (const team of withEnemy ? [0, 1] : [0]) {
    const dir = team === 0 ? 1 : -1, x0 = team === 0 ? 3000 : b.w - 3000;
    mix.forEach((t, i) => add(team, t, x0 - dir * (i % 5) * 140, 500 + Math.floor(i / 5) * 1400 + (i % 5) * 230));
    for (let i = 0; i < 4; i++) add(team, "med", x0 - dir * (500 + (i % 2) * 120), 900 + i * 1100);
    add(team, "rad", x0 - dir * 600, 2500);
  }
  return { b, items };
};
function measure(seed, withEnemy, seconds) {
  const { b, items } = mk(seed, withEnemy);
  const veh = items.filter((u) => UNITS[u.t].armor && !UNITS[u.t].air);
  const sup = items.filter((u) => UNITS[u.t].support);
  const S = new Map(items.map((u) => [u, { touch: 0, frontal: 0, in: false, px: u.x, py: u.y, win: { x: u.x, y: u.y }, still: 0, stillMax: 0, stillSum: 0, flip: 0, hd: null }]));
  let cpu = 0;
  for (let i = 1; i <= seconds * TPS; i++) {
    const t0 = process.hrtime.bigint(); rtAdvance(b, b.tick + 1); cpu += Number(process.hrtime.bigint() - t0);
    for (const u of veh) {
      if (u.dead || u.hp <= 0) continue;
      const s = S.get(u), rad = (UNITS[u.t].wall ?? hbOf(u)) + 1;
      let hit = null;
      for (const c of b.city) { if (c.dead || Math.abs(u.x - c.x) > c.hw + rad + 2 || Math.abs(u.y - c.y) > c.hh + rad + 2) continue; const nx = Math.max(-c.hw, Math.min(c.hw, u.x - c.x)), ny = Math.max(-c.hh, Math.min(c.hh, u.y - c.y)); if (Math.hypot(u.x - c.x - nx, u.y - c.y - ny) <= rad) { hit = [u.x - c.x - nx, u.y - c.y - ny, c]; break; } }
      if (hit) {
        s.touch++;
        if (!s.in) { // new contact: frontal?
          const hx = Math.cos(u.a ?? 0), hy = Math.sin(u.a ?? 0), l = Math.hypot(hit[0], hit[1]) || 1, spd = Math.hypot(u.x - s.px, u.y - s.py) * TPS;
          if (spd > 20 && -(hx * hit[0] + hy * hit[1]) / l > Math.cos(35 * Math.PI / 180)) { s.frontal++; if (process.env.DBG) console.log('frontal', (i / TPS).toFixed(1), u.t, u.id, Math.round(u.x), Math.round(u.y), 'spd', Math.round(spd), 'tg', !!u.tg); }
        }
      }
      s.in = !!hit; s.px = u.x; s.py = u.y;
    }
    if (i % TPS === 0) for (const u of sup) {
      const s = S.get(u); if (u.dead || u.hp <= 0) continue;
      const mv = Math.hypot(u.x - s.win.x, u.y - s.win.y); s.win = { x: u.x, y: u.y };
      if (mv < 10 && !u.park) { if (process.env.DBG) console.log('medstill', i / TPS, u.t, u.id, Math.round(u.x), Math.round(u.y), 'sg', Math.round(u.sgx ?? -1), Math.round(u.sgy ?? -1), 'sn', u.sn); s.still++; s.stillSum++; s.stillMax = Math.max(s.stillMax, s.still); } else s.still = 0;
    }
  }
  const sum = (arr, k) => arr.reduce((a, u) => a + S.get(u)[k], 0);
  return { vehicles: veh.length, touch: sum(veh, "touch"), frontal: sum(veh, "frontal"), touchPerVeh: sum(veh, "touch") / veh.length / seconds, medStill: sum(sup, "stillSum"), medMax: Math.max(0, ...sup.map((u) => S.get(u).stillMax)), alive: veh.filter((u) => !u.dead).length, msTick: cpu / 1e6 / b.tick };
}
for (const name of ["march", "fight"]) {
  if (want.size && !want.has(name)) continue;
  const rows = SEEDS.map((sd) => measure(sd, name === "fight", name === "fight" ? 100 : 90));
  const f = (k, n = 1) => rows.map((r) => (typeof r[k] === "number" ? Number(r[k].toFixed(n)) : r[k])).join(" / ");
  console.log(name.padEnd(6), "seeds", SEEDS.join(","), "| touch-ticks", f("touch", 0), "| frontal", f("frontal", 0), "| medStill s", f("medStill", 0), "| medMax s", f("medMax", 0), "| ms/tick", f("msTick", 2));
}
