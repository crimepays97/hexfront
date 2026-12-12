// Battle simulation shared by the server (authoritative result) and the browser (animation).
// Deterministic: only +, -, *, / and sqrt plus the trig functions below, because
// Math.sin/cos/atan2/hypot may differ between JavaScript engines.

export const W = 1600;
export const H = 600;
export const DT = 1 / 60;
export const MAX_SECONDS = 60;
export const Q = 1.15;
export const ART_FA = 0.22;
export const ART_EL = (78 * Math.PI) / 180;
export const TANK_G = 300;
const ASS = 237.5;

export const UNITS = {
  sol: { c: 100, hp: 100, d: 12, r: 280, s: 55, cd: 0.7, rad: 8 },
  kol: { c: 250, hp: 700, d: 30, r: 600, s: 30, cd: 1.2, rad: 14, noAir: 1 },
  mor: { c: 300, hp: 450, d: 90, r: 1000, s: 0, cd: 3.2, rad: 13, sp: 55, spl: 125, splF: 0.25, noAir: 1, bld: 1 },
  dro: { c: 150, hp: 70, d: 10, r: 150, s: 110, cd: 0.5, rad: 7, air: 1 },
  flak: { c: 180, hp: 120, d: 22, r: 200, s: 30, cd: 0.8, rad: 9, aa: 1 },
};

const PI = Math.PI;
const TAU = 2 * PI;

export function dsin(x) {
  x -= TAU * Math.floor((x + PI) / TAU); // [-PI, PI)
  if (x > PI / 2) x = PI - x;
  else if (x < -PI / 2) x = -PI - x;
  const q = x * x;
  return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - q / 210)))))));
}

export const dcos = (x) => dsin(x + PI / 2);

function datanUnit(z) {
  // Two argument halvings, then the series converges quickly.
  z = z / (1 + Math.sqrt(1 + z * z));
  z = z / (1 + Math.sqrt(1 + z * z));
  const q = z * z;
  return 4 * z * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q * (1 / 11 - q / 13))))));
}

export function datan2(y, x) {
  if (x === 0 && y === 0) return 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let a = ay <= ax ? datanUnit(ay / ax) : PI / 2 - datanUnit(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
}

const len = (x, y) => Math.sqrt(x * x + y * y);

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mul = (b, team, k) => 1 + 0.35 * (b.lv[team][k] - 1);

/** ros: [team0 units, team1 units], lv: [team0 levels, team1 levels]. */
export function createBattle(ros, lv, seed) {
  const b = { lv, rng: mulberry32(seed), t: 0, over: false, units: [], shells: [], bullets: [] };
  b.units = [...ros[0], ...ros[1]].map((r) => {
    const hp = UNITS[r.t].hp * mul(b, r.team, r.t);
    return { id: r.id, t: r.t, team: r.team, x: r.x, y: r.y, hp, mh: hp, cd: b.rng() * 0.5, dead: false };
  });
  checkEnd(b);
  return b;
}

export function survivors(b) {
  return [0, 1].map((t) => b.units.filter((u) => !u.dead && u.team === t).map((u) => u.id));
}

/** Runs the battle to its end (no rendering). */
export function runBattle(b) {
  const events = [];
  while (!b.over) {
    stepBattle(b, events);
    events.length = 0;
  }
  return b;
}

function checkEnd(b) {
  let a = false;
  let c = false;
  for (const u of b.units) if (!u.dead) u.team === 0 ? (a = true) : (c = true);
  b.over = !a || !c || b.t > MAX_SECONDS;
}

function target(b, u) {
  const a = UNITS[u.t];
  let best = null;
  let bd = 1e18;
  for (const e of b.units) {
    if (e.team === u.team || e.dead) continue;
    const air = UNITS[e.t].air;
    if (a.aa && !air) continue;
    if (a.noAir && air) continue;
    const dx = e.x - u.x;
    const dy = e.y - u.y;
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

function aim(u, e, dt) {
  u.ax = e.x;
  u.ay = e.y;
  u.el = 2.4;
  if (u.ta === undefined) u.ta = u.a !== undefined ? u.a : u.team === 1 ? PI : 0;
  let df = datan2(e.y - u.y, e.x - u.x) - u.ta;
  df = datan2(dsin(df), dcos(df));
  const m = 2.2 * dt;
  u.ta += Math.abs(df) <= m ? df : Math.sign(df) * m;
  u.al = Math.abs(df) < 0.06;
}

function fire(b, u, e, dist, ev) {
  const d = UNITS[u.t];
  u.cd = d.cd;
  ev.push({ k: "fire", u });
  const dm = d.d * mul(b, u.team, u.t);
  if (d.sp) {
    const ha = u.a !== undefined ? u.a : u.team === 1 ? PI : 0;
    const px = u.x - dcos(ha) * Q;
    const py = u.y - dsin(ha) * Q;
    const Lb = d.rad + 16;
    const ml = (d.rad * 0.5 + 1 + Lb * dcos(ART_EL)) * Q;
    const mx = px + dcos(u.ta) * ml;
    const my = py + dsin(u.ta) * ml;
    const sa = b.rng() * 6.283;
    const sr = Math.sqrt(b.rng()) * (6 + dist * 0.035);
    const tx = u.ax + dcos(sa) * sr;
    const ty = u.ay + dsin(sa) * sr;
    const T = len(tx - mx, ty - my) / ASS;
    u.rc = 1;
    b.shells.push({ x0: mx, y0: my, z0: (8 + Lb * dsin(ART_EL)) * Q, x1: tx, y1: ty, t: 0, T, dm, team: u.team });
    ev.push({ k: "mortar", u, x: mx, y: my, x1: tx, y1: ty, T });
  } else if (u.t === "sol" || u.t === "kol") {
    const tk = u.t === "kol";
    const BS = tk ? 1000 : 1406;
    let ft = dist / BS;
    let tx = e.x;
    let ty = e.y;
    for (let i = 0; i < 3; i++) {
      tx = e.x + (e.vx || 0) * ft;
      ty = e.y + (e.vy || 0) * ft;
      ft = len(tx - u.x, ty - u.y) / BS;
    }
    const an = datan2(ty - u.y, tx - u.x) + (b.rng() - 0.5) * (tk ? 0.03 : 0.07);
    const ml = Math.min(tk ? 40 : 10, dist * 0.5);
    const mx = u.x + dcos(an) * ml;
    const my = u.y + dsin(an) * ml;
    b.bullets.push({
      x: mx, y: my, px: mx, py: my, vx: dcos(an) * BS, vy: dsin(an) * BS, team: u.team, dm,
      l: (d.r * 1.25) / BS, z: tk ? 11 : 7, vz: tk ? (6 - 11) / ft + (TANK_G * ft) / 2 : 0,
      big: tk, ng: tk, tl: (tk ? 22 : 12.6) / BS,
    });
    ev.push({ k: "muzzle", x: mx, y: my, big: tk, team: u.team });
  } else {
    e.hp -= dm;
    e.lh = { x: u.x, y: u.y };
    ev.push({ k: "zap", x: u.x, y: u.y, x2: e.x, y2: e.y, team: u.team });
  }
}

/** Advances the battle by one tick and appends what happened (for effects) to ev. */
export function stepBattle(b, ev) {
  if (b.over) return;
  const dt = DT;
  b.t += dt;
  for (const u of b.units) {
    if (u.dead) continue;
    const d = UNITS[u.t];
    u.cd -= dt;
    if (u.rc) u.rc = Math.max(0, u.rc - dt * 5);
    u.vx = 0;
    u.vy = 0;
    const e = target(b, u);
    if (!e) continue;
    const dx = e.x - u.x;
    const dy = e.y - u.y;
    const dist = len(dx, dy) || 1;
    if (!d.sp) u.a = datan2(dy, dx);
    else aim(u, e, dt);
    if (dist <= d.r) {
      if (u.cd <= 0 && (!d.sp || u.al)) fire(b, u, e, dist, ev);
    } else if (!d.bld) {
      u.vx = (dx / dist) * d.s;
      u.vy = (dy / dist) * d.s;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
    }
  }
  separate(b);
  for (const u of b.units) {
    u.x = Math.max(28, Math.min(W - 28, u.x));
    u.y = Math.max(5, Math.min(H - 5, u.y));
    if (u.hp <= 0 && !u.dead) {
      u.dead = true;
      ev.push({ k: "death", u });
    }
  }
  moveShells(b, dt, ev);
  moveBullets(b, dt, ev);
  checkEnd(b);
}

function separate(b) {
  const g = b.units.filter((u) => !u.dead && !UNITS[u.t].air);
  for (let i = 0; i < g.length; i++)
    for (let j = i + 1; j < g.length; j++) {
      const a = g[i];
      const c = g[j];
      const m = UNITS[a.t].rad + UNITS[c.t].rad;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = len(dx, dy) || 0.01;
      if (d >= m) continue;
      const ba = UNITS[a.t].bld;
      const bb = UNITS[c.t].bld;
      const fa = ba ? 0 : bb ? 2 : 1;
      const fb = bb ? 0 : ba ? 2 : 1;
      const p = (m - d) / 2 / d;
      a.x -= dx * p * fa;
      a.y -= dy * p * fa;
      c.x += dx * p * fb;
      c.y += dy * p * fb;
    }
}

function moveShells(b, dt, ev) {
  const mor = UNITS.mor;
  for (const s of b.shells) {
    s.t += dt;
    if (s.t < s.T) continue;
    s.done = 1;
    ev.push({ k: "impact", x: s.x1, y: s.y1 });
    for (const o of b.units) {
      if (o.team === s.team || o.dead || UNITS[o.t].air) continue;
      const dd = len(o.x - s.x1, o.y - s.y1) - UNITS[o.t].rad * 0.5;
      if (dd > mor.spl) continue;
      o.hp -= dd <= mor.sp ? s.dm : s.dm * mor.splF;
      o.lh = { x: s.x1, y: s.y1 };
    }
  }
  b.shells = b.shells.filter((s) => !s.done);
}

function moveBullets(b, dt, ev) {
  for (const s of b.bullets) {
    s.px = s.x;
    s.py = s.y;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.l -= dt;
    if (s.big) {
      s.vz -= TANK_G * dt;
      s.z += s.vz * dt;
      if (s.z <= 0) {
        s.l = -1;
        ev.push({ k: "ground", x: s.x, y: s.y });
        continue;
      }
    }
    const sx = s.x - s.px;
    const sy = s.y - s.py;
    const L2 = sx * sx + sy * sy || 1;
    for (const o of b.units) {
      if (o.dead || o.team === s.team || o.hp <= 0 || (s.ng && UNITS[o.t].air)) continue;
      const rr = UNITS[o.t].rad + 1.5;
      let q = ((o.x - s.px) * sx + (o.y - s.py) * sy) / L2;
      q = q < 0 ? 0 : q > 1 ? 1 : q;
      const hx = s.px + sx * q;
      const hy = s.py + sy * q;
      if ((o.x - hx) * (o.x - hx) + (o.y - hy) * (o.y - hy) > rr * rr) continue;
      o.hp -= s.dm;
      o.lh = { x: o.x - s.vx, y: o.y - s.vy };
      s.l = -1;
      ev.push({ k: "hit", x: hx, y: hy, big: s.big, team: s.team });
      break;
    }
  }
  b.bullets = b.bullets.filter((s) => s.l > 0);
}
