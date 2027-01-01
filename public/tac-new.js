// tac-new.js - the four tactical strikes of 01.01.2027 (Bene): parachute drop (Terra Magnum), radar scan (everybody), drive-by (La Familia), minefield
// (Rebels). One table and one list for all of them: an order is checked in rt.js from the table, stands in b.tacs as { id, key, team, own?, x, y, tick }
// and is carried out here by its key. Everything follows from the state and the tick, so every browser does the same.
import { UNITS, dcos, dsin, datan2, hurt, roll, shoot, simUnit } from "./sim.js";
import { cityBlocked, cityFreeNear, cityHit, cityPath } from "./city.js";

const DT = 1 / 60; // the same as in sim.js, which may not be ready yet when this file is read (the two import each other)

/** cool: seconds until the next one; r: radius of the circle one aims with (34 units = 1 m); life: seconds the order stays in b.tacs. */
export const TAC_NEW = {
  para: { cool: 90, r: 320, life: 30 },
  recon: { cool: 60, r: 1700, life: 30 },
  drive: { cool: 60, r: 550, life: 22 },
  mines: { cool: 60, r: 420, life: 183 },
};
/** The parachute drop: `delay` s after the order the first pair leaves the plane, then a pair every `gap` ticks. end: the drop stays this far from the enemy's end (whoever gets there scores points). */
export const PARA = { delay: 10, gap: 18, men: ["ak", "ak", "snp", "ak", "ak", "ak"], height: 1300, speed: 900, side: 135, end: 3000, out: 900 };
/** The fall, 34 units = 1 m: gravity, terminal speed without and with the canopy (53 and 5.2 m/s), when it opens and how long it takes to fill. */
export const FALL = { g: 9.81 * 34, body: 53 * 34, chute: 5.2 * 34, open: 0.9, fill: 1.1 };
/** The drive-by: n riders cross the area side by side. hit: damage every `every` ticks to every enemy on the ground within `reach` of a rider and in his sight. */
export const DRIVE = { delay: 1, n: 10, fast: 760, slow: 560, turn: 3.4, hit: 9, every: 6, reach: 230, from: 900, max: 20, hp: 280 };
/** The minefield: n mines, armed after `arm` s. step: how near a foot or wheel has to come, r: blast, dmg: damage of one mine. */
export const MINES = { n: 16, arm: 3, secs: 180, step: 42, r: 95, dmg: 140 };

const len = (x, y) => Math.sqrt(x * x + y * y);
export const isTacNew = (key) => Object.hasOwn(TAC_NEW, key);
/** Where the order really goes: the drop keeps its distance from the enemy's end. */
export const tacPlace = (key, side, x, w) => Math.round(key !== "para" ? x : side === 0 ? Math.min(x, w - PARA.end) : Math.max(x, PARA.end));

/** The way of one jumper second by second of the rules: [height, distance flown on] per tick, from leaving the plane to the ground. Real forces: gravity, drag growing with the square of the
 *  speed, and a canopy that fills. The man keeps the speed of the plane until the canopy takes it from him. */
export const JUMP = (() => {
  const path = [[PARA.height, 0]], k0 = FALL.g / (FALL.body * FALL.body), k1 = FALL.g / (FALL.chute * FALL.chute);
  let z = PARA.height, x = 0, vx = PARA.speed, vz = 0;
  for (let i = 1; z > 0 && i < 1800; i++) {
    const q = canopy(i * DT), k = k0 + (k1 - k0) * q * q, v = len(vx, vz);
    vx -= k * v * vx * DT; vz -= (FALL.g + k * v * vz) * DT;
    x += vx * DT; z += vz * DT;
    path.push([Math.max(0, z), x]);
  }
  return path;
})();
/** How far the canopy is filled s seconds after the jump, 0..1. */
export function canopy(s) { const q = Math.max(0, Math.min(1, (s - FALL.open) / FALL.fill)); return q * q * (3 - 2 * q); }
const DRIFT = JUMP[JUMP.length - 1][1];

/** The transport plane of a drop s seconds after the order: it comes in from its own end, slows down to the speed of the jump and flies on. */
export function paraPlane(t, s, w) {
  const dir = t.team === 0 ? 1 : -1, over = t.x - dir * (DRIFT + PARA.speed * PARA.gap * DT), q = s - PARA.delay;
  const need = (dir > 0 ? over : w - over) + PARA.out, more = Math.max(0, need - PARA.speed * PARA.delay); // what it has to hurry on the way in
  const d = q < 0 ? PARA.speed * q - more * (q / PARA.delay) * (q / PARA.delay) : PARA.speed * q + 60 * q * q;
  return { x: over + dir * d, y: t.y, z: PARA.height + 60, dir, gone: dir > 0 ? over + d > w + PARA.out : over - d < -PARA.out };
}

/** The jumpers of a drop: who, when he leaves the plane and where he comes down (free ground, off the houses). */
function jumpers(b, t) {
  const dir = t.team === 0 ? 1 : -1;
  return PARA.men.map((key, i) => {
    const pair = i >> 1, s = i % 2 ? 1 : -1, x = Math.max(300, Math.min(b.w - 300, t.x + dir * (pair - 1) * PARA.speed * PARA.gap * DT)), y = Math.max(60, Math.min(b.ch - 60, t.y + s * PARA.side));
    const p = cityFreeNear(b, 0, x, y), at = t.tick + PARA.delay * 60 + pair * PARA.gap + (i % 2) * 4;
    return { key, x: p.x, y: p.y, at, land: at + JUMP.length - 1 };
  });
}

/** Half the height of the field at x on a map with an outline of its own. */
const halfAt = (b, x) => (b.edge ? b.edge[Math.max(0, Math.min(b.edge.length - 1, Math.floor(x / (b.w / b.edge.length))))] : b.ch / 2);
/** The riders come from the nearer long side of the field, cross the area side by side towards the enemy and leave by the same side. */
function riders(b, t) {
  const fwd = t.team === 0 ? 1 : -1, up = t.y < b.ch / 2 ? -1 : 1, R = TAC_NEW.drive.r;
  const inX = (x) => Math.max(360, Math.min(b.w - 360, x)), rim = (x) => b.ch / 2 + up * (halfAt(b, x) + (b.edge ? -60 : 420)); // outside the field, on a map with walls just inside
  const x0 = inX(t.x - fwd * DRIVE.from), x1 = inX(t.x + fwd * DRIVE.from);
  const way = (from, to) => cityPath(b, 0, t.team, from[0], from[1], to[0], to[1]) ?? [to];
  for (let i = 0; i < DRIVE.n; i++) {
    const row = i >> 1, x = x0 + (i % 2 ? 55 : -55), y = rim(x0) + up * (b.edge ? 0 : row * 90);
    const lane = Math.max(40, Math.min(b.ch - 40, t.y - up * ((i + 0.5) / DRIVE.n * 2 - 1) * R * 0.9)); // the first in the pack take the far lanes
    const a = cityFreeNear(b, 0, inX(t.x - fwd * R), lane), c = cityFreeNear(b, 0, inX(t.x + fwd * R), lane), out = [x1 + (i % 2 ? 55 : -55), rim(x1)];
    const pts = [...way([x, y], [a.x, a.y]), ...way([a.x, a.y], [c.x, c.y]), ...way([c.x, c.y], out)];
    const u = simUnit(b, { id: b.nid++, t: "bku", team: t.team, ...(t.own !== undefined ? { own: t.own } : {}), x, y }, 0);
    u.card = "bku"; u.a = u.hd = datan2(pts[0][1] - y, pts[0][0] - x);
    u.ride = { x: t.x, y: t.y, r: R, go: b.tick, i: 0, pts };
    b.units.push(u);
  }
}
/** One tick of a rider (called from stepBattle for every unit with `ride`): along his way at full throttle, and in the area he empties his Uzi at everything in reach. */
export function rideStep(b, u, jam, dt, ev) {
  const r = u.ride, p = r.pts;
  for (; r.i < p.length; r.i++) { // the next point of the way he has not passed yet
    const q = p[r.i], o = r.i ? p[r.i - 1] : null, dx = u.x - q[0], dy = u.y - q[1], d = len(dx, dy);
    if (!(d < 80 || (o && d < 320 && dx * (q[0] - o[0]) + dy * (q[1] - o[1]) > 0))) break;
  }
  if (r.i >= p.length || b.tick - r.go > DRIVE.max * 60) { u.gone = true; return; }
  const q = p[r.i], on = len(u.x - r.x, u.y - r.y) < r.r * 1.2, want = datan2(q[1] - u.y, q[0] - u.x), sp = (on ? DRIVE.slow : DRIVE.fast) * (jam || 1);
  u.a = roll(u, dcos(want) * sp, dsin(want) * sp, dt, DRIVE.turn);
  if (!on) { delete u.ga; return; }
  const near = b.units.filter((o) => foot(o, u.team) && len(o.x - u.x, o.y - u.y) - UNITS[o.t].rad * 0.5 <= DRIVE.reach && !(b.city?.length && cityBlocked(b.city, u.x, u.y, o.x, o.y)));
  if ((b.tick + u.id) % DRIVE.every === 0) for (const o of near) { hurt(b, o, DRIVE.hit, "drive" + u.team); o.lh = { x: u.x, y: u.y }; }
  if (u.cd > 0) return;
  let e = null, best = 1e9;
  for (const o of near) { const d = len(o.x - u.x, o.y - u.y); if (o.hp > 0 && d < best) { best = d; e = o; } }
  if (e) { u.ga = datan2(e.y - u.y, e.x - u.x); shoot(b, u, e, best, ev); }
  else { // nobody there: he sprays the ground all the same
    const a = u.a + (b.rng() - 0.5) * 2.6, d = 90 + b.rng() * (DRIVE.reach - 90);
    u.ga = a; u.rc = 1; u.cd = UNITS.bku.cd;
    ev.push({ k: "fire", u }, { k: "muzzle", x: u.x + dcos(a) * 10, y: u.y + dsin(a) * 10, z: 10, a, team: u.team }, { k: "spray", x: u.x + dcos(a) * d, y: u.y + dsin(a) * d });
  }
}
/** An enemy of `team` who stands or drives on the ground (no aircraft, nobody on a roof). */
const foot = (o, team) => o.team !== team && !o.dead && !o.home && o.hp > 0 && !o.ghost && !o.safe && !UNITS[o.t].air && !UNITS[o.t].wire && o.roof === undefined && o.gar === undefined;

/** Where the mines lie: an even spread with some disorder, never in a house. A place that is taken goes to another one in the circle, so the number stays the same. */
function layMines(b, t) {
  const out = [];
  for (let i = 0; i < MINES.n; i++) for (let k = 0; k < 60; k++) {
    const a = k < 6 ? i * 2.39996 + b.rng() * 0.9 : b.rng() * 6.28318, r = TAC_NEW.mines.r * Math.sqrt(k < 6 ? (i + 0.25 + b.rng() * 0.5) / MINES.n : b.rng()), x = Math.round(t.x + dcos(a) * r), y = Math.round(t.y + dsin(a) * r);
    if (x < 30 || x > b.w - 30 || Math.abs(y - b.ch / 2) > halfAt(b, x) - 30 || (b.city?.length && cityHit(b.city, x, y, 14))) continue;
    out.push({ x, y }); break;
  }
  return out;
}
function stepMines(b, t, ev) {
  const reach = TAC_NEW.mines.r + MINES.r + 60, here = b.units.filter((o) => foot(o, t.team) && len(o.x - t.x, o.y - t.y) < reach);
  if (!here.length) return;
  const blown = t.mines.filter((m) => here.some((o) => !UNITS[o.t].bld && !UNITS[o.t].immobile && len(o.x - m.x, o.y - m.y) < MINES.step + UNITS[o.t].rad * 0.5));
  for (const m of blown) {
    ev.push({ k: "rkthit", x: m.x, y: m.y, r: MINES.r, team: t.team });
    for (const o of here) if (o.hp > 0 && len(o.x - m.x, o.y - m.y) < MINES.r + UNITS[o.t].rad * 0.5) { hurt(b, o, MINES.dmg, "mines" + t.team); if (o.t === "sol" && o.hp <= 0) o.blown = { x: m.x, y: m.y }; }
  }
  if (blown.length) t.mines = t.mines.filter((m) => !blown.includes(m));
}

/** One tick of all orders, before the fight. land(team, key, x, y): puts a soldier of that player on the field; off(u): takes a rider out of the match. */
export function tacNewStep(b, ev, land, off) {
  if (!b.tacs?.length) return;
  for (const t of b.tacs) {
    const age = b.tick - t.tick;
    if (age === 0) ev.push({ k: "tacset", key: t.key, x: t.x, y: t.y, team: t.team });
    if (t.key === "para") {
      if (age === PARA.delay * 60) { t.men = jumpers(b, t); ev.push({ k: "jump", x: t.x, y: t.y, team: t.team }); }
      for (const m of t.men ?? []) if (m.land === b.tick) { land(t.own ?? t.team, m.key, m.x, m.y); ev.push({ k: "touch", x: m.x, y: m.y, team: t.team }); }
    } else if (t.key === "drive") { if (age === DRIVE.delay * 60) riders(b, t); }
    else if (t.key === "mines") { if (age === 0) t.mines = layMines(b, t); if (age >= MINES.arm * 60 && age % 2 === 0) stepMines(b, t, ev); }
  }
  const gone = b.units.filter((u) => u.ride && u.gone);
  if (gone.length) { for (const u of gone) { u.home = true; off(u); } b.units = b.units.filter((u) => !gone.includes(u)); }
  b.tacs = b.tacs.filter((t) => b.tick - t.tick < TAC_NEW[t.key].life * 60 && !(t.key === "mines" && !t.mines.length));
}
/** The circles the radar scans of a side uncover right now: [{ x, y, r }], for the rules and the picture of the fog (outpost.js postEyes). */
export const reconEyes = (b, side) => (b.tacs?.length ? b.tacs.filter((t) => t.key === "recon" && t.team === side).map((t) => ({ x: t.x, y: t.y, r: TAC_NEW.recon.r })) : []);
