// base-life.js - the people of a base who move (Bene 23.12.2026): they carry goods, work, radio, hold meetings, drill, party, every
// faction its own way. Looks only, left out in the performance mode. Each man is one of the faction's soldiers (base-units.js), posed
// here each frame from the clock alone, so both browsers show the same. Also the two moving leaves of the Cartel boss's gate.
// Places are the spots of base-scene.js: x towards the field, y across, z up (kit units). Chest coordinates of the arms as in
// model-soldier.js: forward, up, sideways (+ = his right); the shoulder is at height 14.2.
import * as THREE from 'three';
import { baseMan } from './base-units.js';
import { poseSoldier, legIK, armIK, HIPZ, HIPY, ANK, SKIN_ROLL } from './model-soldier.js';
import { mat, untinted } from './models3d.js';
import { SPOTS } from './base-scene.js';
import { PERF } from './perf.js';
import { Q } from './sim.js';

/** Where the boss's cars on their country road are right now (world points), written by render3d.js each frame. */
export const GATE_CARS = [];

// The people who walk about are drawn only where one of them is big enough to see (performance, V627): in the view of the whole field a man is
// a few pixels, and posing and drawing them cost as much there as close up. The men standing about stay.
export const LIFE_VIEW = { cam: null, h: 0, px: 7 }; // render3d.js sets the camera and the height of the picture; px: from this height of a man on
/** A holder for walking men at the site `at` (height: of one of them in the site's own units) and shown(): whether they are to be seen now. */
export function walkers(at, height) {
  const holder = new THREE.Group(), mid = new THREE.Vector3(), size = new THREE.Vector3();
  let seen = true;
  at.add(holder);
  holder.updateMatrixWorld = function (force) { if (this.visible) THREE.Group.prototype.updateMatrixWorld.call(this, force); }; // hidden: no work on their joints either
  const shown = () => {
    const { cam, h, px } = LIFE_VIEW;
    if (PERF.on) seen = false;
    else if (!cam) seen = true; // the gallery: always
    else {
      at.getWorldPosition(mid); at.getWorldScale(size);
      const on = (height * size.y * h * cam.projectionMatrix.elements[5]) / (2 * cam.position.distanceTo(mid));
      seen = on > (seen ? px * 0.85 : px); // a little give, so that they do not flicker at the edge
    }
    return (holder.visible = seen);
  };
  return { holder, shown };
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), frac = (x) => x - Math.floor(x);
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const hsh = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const BOX = new THREE.BoxGeometry(1, 1, 1), H = new THREE.Vector3();

// ---------------------------------------------------------------- what they hold: boxes of [x, y(up), z, along, high, across, colour]
const THINGS = {
  crate: [[0, 0, 0, 3.4, 2.8, 4.2, '#8a6a3c'], [0, 0, 0, 3.6, 0.5, 4.4, '#5a4128']],
  fruit: [[0, 0, 0, 3.4, 2, 4.4, '#b08a4a'], [0.4, 1.4, -1.2, 1.2, 1.2, 1.2, '#e8902a'], [-0.6, 1.4, 0, 1.2, 1.2, 1.2, '#d8c03a'], [0.3, 1.4, 1.2, 1.2, 1.2, 1.2, '#e8902a']],
  sack: [[0, 0, 0, 3, 2.6, 4, '#3a3a34'], [0, 1.6, 0, 1.4, 0.8, 1.4, '#8a6a3c']],
  wood: [[0, -0.2, 0, 1.2, 1.2, 5.6, '#8a6038'], [1.2, -0.2, 0, 1.2, 1.2, 5.2, '#7c5530'], [0.6, 0.9, 0, 1.2, 1.2, 5.4, '#a57a4a']],
  can: [[0, -1.4, 0, 2.6, 3.4, 1.6, '#55603f'], [0, 0.6, 0, 1.2, 0.5, 1.6, '#2b3033']],
  reel: [[0, 0, 0, 3.2, 3.2, 1.2, '#8a6a3c'], [0, 0, 0, 1.8, 1.8, 3, '#22241c']],
  hay: [[0, 0, 0, 3.6, 3, 5.4, '#c9a840']],
  radio: [[0, 0, 0, 0.8, 2.2, 1.1, '#202427'], [0, 2, 0.3, 0.25, 2.2, 0.25, '#202427']],
  bottle: [[0, 0, 0, 0.8, 2.2, 0.8, '#3a8a4a'], [0, 1.5, 0, 0.4, 0.9, 0.4, '#3a8a4a']],
  tray: [[0, 0, 0, 3.6, 0.3, 4.4, '#c9ccd0'], [0.4, 1, -1.1, 0.8, 1.8, 0.8, '#d8902a'], [-0.5, 1, 0.2, 0.8, 1.8, 0.8, '#e8e4d8'], [0.5, 1, 1.3, 0.8, 1.8, 0.8, '#c0392b']],
  money: [[0, 0, 0, 1.6, 0.9, 3, '#7fae6a'], [0, 0, 0, 1.7, 1, 0.7, '#e8e4d8']],
  hammer: [[1.2, 0, 0, 3, 0.5, 0.5, '#8a6a3c'], [2.8, 0, 0, 0.9, 1.6, 0.9, '#4a5257']],
  wrench: [[1.3, 0, 0, 3.2, 0.5, 0.6, '#868f94'], [2.9, 0, 0, 0.8, 1.2, 1.2, '#868f94']],
  hoe: [[3.4, -3, 0, 8.6, 0.45, 0.45, '#8a6a3c'], [7.6, -6.4, 0, 0.6, 1.2, 2.6, '#4a5257']],
  ladle: [[2.4, -2.2, 0, 0.45, 6, 0.45, '#868f94'], [2.4, -5.2, 0, 1.4, 0.7, 1.4, '#868f94']],
  cloth: [[0, -1.6, 0, 0.4, 3.6, 4.4, '#c8c0a8']],
};

function thing(name) {
  const g = new THREE.Group(), S = Q * 0.01;
  for (const [x, y, z, a, h, c, col] of THINGS[name]) {
    const m = new THREE.Mesh(BOX, untinted(() => mat(col)));
    m.position.set(x * S, y * S, z * S); m.scale.set(a * S, h * S, c * S); m.castShadow = true;
    g.add(m);
  }
  return g;
}

// ---------------------------------------------------------------- the body
const S = () => Q * 0.01; // one unit of the soldier's body in the world, before the man's own size
function hand(d, side, x, y, z, ex = -0.3, ey = -0.6, ez = side) { const a = d.arms[side > 0 ? 0 : 1]; (side > 0 ? d.ag : d.la || d.ag).rotation.set(0, 0, 0); armIK(a, H.set(x, y, z), ex, ey, ez); }
/** The pelvis comes down by `drop`, the feet stay on the ground `wide` apart; the chest leans and turns. */
function stance(d, drop, lean = 0, yaw = 0, wide = 0.5) {
  d.pel.position.y = (HIPZ - drop) * S(); d.pel.rotation.set(0, 0, 0);
  for (const l of d.legs) legIK(l, 0.2 + drop * 0.25, l.side * (HIPY + wide), ANK + drop, 0);
  d.up.rotation.set(0, yaw, -lean);
}
/** One knee on the ground. */
function kneel(d, lean) {
  d.pel.position.y = (HIPZ - 3.7) * S(); d.pel.rotation.set(0, 0, 0);
  legIK(d.legs[0], 3.0, -HIPY - 0.4, ANK + 3.7, 0); legIK(d.legs[1], -2.6, HIPY + 0.3, ANK + 3.9, -1.1);
  d.up.rotation.set(0, 0, -lean);
}
const stand = (p, t, lk = 0) => poseSoldier(p.d, 0, 0, 0, t * 1000, p.s1, p.s2, false, p.gv, lk, undefined, -1);
const walk = (p, t, sp) => poseSoldier(p.d, sp * 1.7, sp * 1.7 * t, 0, t * 1000, p.s1, p.s2, false, p.gv, 0, undefined, -1);
const place = (p, x, y, a) => { p.m.position.set(x * Q * 0.01, 0.7 * Q * 0.01, y * Q * 0.01); p.m.rotation.y = -a; };
const held = (p, name) => (p.things[name] ??= (() => { const g = thing(name); p.d.up.children[0].add(g); return g; })());
const holdAt = (p, name, x, y, z) => { const g = held(p, name); g.visible = true; g.position.set(x * S(), y * S(), z * S()); return g; };

/** Where a man on a round is at time t: { x, y, a, leg, stop: 0..1 while he pauses at a corner (else -1) }. */
function onPath(path, sp, wait, t, loop) {
  const pts = loop ? [...path, path[0]] : [...path, ...path.slice(0, -1).reverse()], legs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], T = Math.hypot(x1 - x0, y1 - y0) / sp; legs.push({ x0, y0, x1, y1, T, i }); total += T + wait; }
  let u = ((t % total) + total) % total;
  for (const l of legs) {
    const a = Math.atan2(l.y1 - l.y0, l.x1 - l.x0);
    if (u < wait) return { x: l.x0, y: l.y0, a, leg: l.i, stop: u / wait };
    u -= wait;
    if (u < l.T) { const k = u / l.T; return { x: l.x0 + (l.x1 - l.x0) * k, y: l.y0 + (l.y1 - l.y0) * k, a, leg: l.i, stop: -1 }; }
    u -= l.T;
  }
  const l = legs[0];
  return { x: l.x0, y: l.y0, a: 0, leg: 0, stop: 0 };
}

// ---------------------------------------------------------------- what they do
const DO = {
  /** A round: a patrol, a stroll, a sentry. `wait` s at every corner, where he looks about. */
  walk(p, t) {
    const c = onPath(p.path, p.sp || 13, p.wait ?? 2, t + p.off, p.loop);
    place(p, c.x, c.y, c.a);
    if (c.stop < 0) walk(p, t, p.sp || 13); else stand(p, t, Math.sin(c.stop * 6.28) * 0.9);
  },
  /** Goods from the first point to the second: he lifts them, carries them over, sets them down and goes back empty-handed. */
  carry(p, t) {
    const c = onPath(p.path, p.sp || 12, 2.4, t + p.off, false), there = c.leg === 0;
    const g = held(p, p.load || 'crate');
    place(p, c.x, c.y, c.a);
    if (c.stop < 0) {
      walk(p, t, p.sp || 12); g.visible = there;
      if (there) { hand(p.d, 1, 3.5, 11.2, 1.9); hand(p.d, -1, 3.5, 11.2, -1.9); g.position.set(3.9 * S(), 11.4 * S(), 0); }
    } else { // bending down: set it down at the far end, pick the next one up at the near end
      const b = Math.sin(Math.PI * c.stop), has = there ? c.stop > 0.5 : c.stop < 0.5;
      stand(p, t); stance(p.d, b * 2.6, b * 0.75);
      const y = 11.2 - b * 4.6; hand(p.d, 1, 4, y, 1.8); hand(p.d, -1, 4, y, -1.8);
      g.visible = has; g.position.set(4.3 * S(), (y + 0.2) * S(), 0);
    }
  },
  /** On the radio: the set at his ear, a few steps to and fro, the free hand talking along. */
  radio(p, t) {
    const u = t * 0.23 + p.off, k = Math.sin(u), moving = Math.abs(Math.cos(u)) > 0.55, x = p.at[0], y = p.at[1] + k * (p.pace ?? 16);
    const a = moving ? (Math.cos(u) > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.a || 0);
    place(p, x, y, a);
    if (moving) walk(p, t, 8); else stand(p, t, Math.sin(t * 0.7 + p.off) * 0.5);
    hand(p.d, 1, 1.2, 16.3, 1.7, -0.2, -1, 0.9); holdAt(p, 'radio', 1.3, 16.6, 1.7);
    if (!moving && frac(t * 0.19 + p.off) < 0.5) hand(p.d, -1, 4.6, 12.4 + Math.sin(t * 5) * 1.2, -2.6);
  },
  /** A meeting: they face each other, one speaks with his hands while the others listen; the turn goes round. */
  talk(p, t) {
    const who = Math.floor(t / 3.4 + (p.group || 0)) % (p.n || 2) === (p.i || 0);
    place(p, p.at[0], p.at[1], p.a);
    stand(p, t, who ? Math.sin(t * 1.3) * 0.35 : 0.15 * Math.sin(t * 0.5 + p.off));
    if (who) {
      hand(p.d, 1, 4.4 + Math.sin(t * 3.1) * 0.9, 12.6 + Math.sin(t * 4.3) * 1.5, 2.4);
      if (frac(t * 0.21) < 0.5) hand(p.d, -1, 4.2, 11.6 + Math.sin(t * 3.7) * 1.1, -2.6);
    } else p.d.up.rotation.z -= 0.06 * Math.max(0, Math.sin(t * 2.6 + p.off * 9)); // a nod
    if (p.drink) DO.sip(p, t);
  },
  /** A bottle: held at the hip, now and then at the mouth. */
  sip(p, t) {
    const u = frac(t / 7 + p.off), up = ease(u / 0.08) * (1 - ease((u - 0.3) / 0.08));
    const x = 2.6 + up * 0.2, y = 10.4 + up * 5.4, z = 2.4 - up * 1.8;
    hand(p.d, 1, x, y, z); holdAt(p, 'bottle', x + 0.3, y + up * 0.3, z).rotation.z = up * 1.5;
  },
  drink(p, t) { place(p, p.at[0], p.at[1], p.a || 0); stand(p, t, 0.3 * Math.sin(t * 0.4 + p.off * 7)); DO.sip(p, t); },
  /** Dancing: knees to the beat, hips turning, the arms up by turns. */
  dance(p, t) {
    const beat = t * 6.2 + p.off * 6, b = Math.abs(Math.sin(beat)), sw = Math.sin(beat * 0.5);
    place(p, p.at[0] + Math.sin(beat * 0.25) * 3, p.at[1] + sw * 3, (p.a || 0) + Math.sin(t * 0.55 + p.off * 9) * 1.2);
    stand(p, t); stance(p.d, 0.4 + b * 1.1, 0.06, sw * 0.45, 0.7);
    if (p.off % 1 < 0.5) { hand(p.d, 1, 1.5, 15.5 + sw * 3.4, 4.4, 0, -1, 1); hand(p.d, -1, 1.5, 15.5 - sw * 3.4, -4.4, 0, -1, -1); }
    else { hand(p.d, 1, 3.4 + sw, 12 + b * 2, 2.6); hand(p.d, -1, 3.4 - sw, 12 + (1 - b) * 2, -2.6); }
  },
  /** Celebrating: the fist in the air. */
  cheer(p, t) {
    const b = Math.abs(Math.sin(t * 4 + p.off * 5)), rest = frac(t / 9 + p.off) > 0.7;
    place(p, p.at[0], p.at[1], p.a || 0); stand(p, t);
    if (rest) { DO.sip(p, t); return; }
    stance(p.d, b * 0.8, -0.05); hand(p.d, 1, 1.4, 17.4 + b * 2.6, 2.2, 0, -1, 1);
    if (p.off % 1 < 0.4) hand(p.d, -1, 1.4, 17.4 + b * 2.6, -2.2, 0, -1, -1);
  },
  /** Morning drill: jumping jacks. */
  jacks(p, t) {
    const k = 0.5 - 0.5 * Math.cos(t * 5.2), up = ease(k);
    place(p, p.at[0], p.at[1], p.a || 0); stand(p, t); stance(p.d, 0.3 * (1 - up), 0, 0, 0.2 + up * 1.8);
    p.m.position.y += Math.sin(Math.PI * k) * 1.4 * S() * p.m.scale.x;
    const a = up * Math.PI * 0.92;
    for (const s of [1, -1]) hand(p.d, s, 0.4, 14.2 - Math.cos(a) * 6.4, s * (2.6 + Math.sin(a) * 4.6), -1, 0, 0);
  },
  /** A mechanic or welder on one knee: the tool strikes, the other hand holds the piece. */
  fix(p, t) {
    const beat = frac(t * (p.rate || 1.4) + p.off), lift = beat < 0.7 ? ease(beat / 0.7) : 1 - ease((beat - 0.7) / 0.12), pause = frac(t / 11 + p.off) > 0.8;
    place(p, p.at[0], p.at[1], p.a || 0); stand(p, t, pause ? 0.8 : 0); kneel(p.d, 0.3);
    const y = pause ? 10.4 : 7.6 + lift * 4.2;
    hand(p.d, 1, 4.6, y, 1.3); hand(p.d, -1, 4.8, 7.8, -1.3);
    holdAt(p, p.tool || 'hammer', 4.6, y, 1.3).rotation.z = pause ? 0 : lift * 0.9 - 0.4;
  },
  /** A cook at the cauldron, both hands on the ladle. */
  stir(p, t) {
    const a = t * 2.4 + p.off * 6, x = 3.9 + Math.cos(a) * 1.1, z = Math.sin(a) * 1.3;
    place(p, p.at[0], p.at[1], p.a || 0); stand(p, t); stance(p.d, 0.5, 0.2);
    hand(p.d, 1, x, 12.4, z + 0.7); hand(p.d, -1, x - 0.2, 10.8, z - 0.7); holdAt(p, 'ladle', x - 2.4, 12.6, z);
  },
  /** Hoeing the furrows. */
  hoe(p, t) {
    const b = frac(t * 0.75 + p.off), lift = b < 0.6 ? ease(b / 0.6) : 1 - ease((b - 0.6) / 0.15);
    place(p, p.at[0] + Math.floor(t / 4 + p.off) % 4 * 9, p.at[1], p.a || 0); stand(p, t); stance(p.d, 1.0, 0.5 - lift * 0.35);
    const y = 9.4 + lift * 3.6; hand(p.d, 1, 3.6, y, 0.8); hand(p.d, -1, 2.0, y + 1, -0.8); holdAt(p, 'hoe', 2.6, y, 0).rotation.z = lift * 0.55;
  },
  /** Washing on the line: up with both hands, a shake, then down to the basket. */
  hang(p, t) {
    const u = frac(t / 6 + p.off), up = ease((u - 0.2) / 0.15) * (1 - ease((u - 0.75) / 0.15));
    place(p, p.at[0], p.at[1] + Math.floor(t / 6 + p.off) % 3 * 14, p.a || 0); stand(p, t); stance(p.d, (1 - up) * 1.8, (1 - up) * 0.6);
    const y = 8 + up * 11.4; hand(p.d, 1, 3.2, y, 2.2, 0, -1, 1); hand(p.d, -1, 3.2, y, -2.2, 0, -1, -1); holdAt(p, 'cloth', 3.4, y, 0);
  },
  /** Counting money at a table: the notes go from one hand to the other, then on the pile. */
  count(p, t) {
    const k = Math.sin(t * 9 + p.off * 9), lay = frac(t / 3 + p.off) > 0.8;
    place(p, p.at[0], p.at[1], p.a || 0); stand(p, t, 0); stance(p.d, 0.2, 0.22);
    hand(p.d, 1, lay ? 5.4 : 3.8, lay ? 9.6 : 11.6 + k * 0.35, lay ? 2.6 : 0.6); hand(p.d, -1, 3.8, 11.2, -0.6); holdAt(p, 'money', 3.9, 11.4, -0.2);
  },
  /** The officer walks the front of his company and salutes. */
  inspect(p, t) {
    const c = onPath(p.path, p.sp || 9, 4, t + p.off, false);
    place(p, c.x, c.y, c.stop < 0 ? c.a : Math.PI);
    if (c.stop < 0) walk(p, t, p.sp || 9); else { stand(p, t); if (c.stop > 0.2 && c.stop < 0.75) hand(p.d, 1, 1.5, 16.9, 1.6, -0.2, -0.3, 1); }
  },
  /** A tray from the bar to the loungers and back. */
  serve(p, t) {
    const c = onPath(p.path, p.sp || 13, 2.5, t + p.off, false), full = c.leg === 0;
    place(p, c.x, c.y, c.a);
    if (c.stop < 0) walk(p, t, p.sp || 13); else stand(p, t);
    hand(p.d, -1, 3.4, 13.2, -2.8); const g = holdAt(p, 'tray', 3.8, 13.6, -2.8); g.children.forEach((m, i) => { m.visible = i === 0 || full; });
  },
  /** Kicking about: he runs after the ball of this spot. */
  play(p, t) {
    const at = (s) => [Math.sin(s * 0.71) * 100 + Math.sin(s * 1.9) * 30, Math.sin(s * 0.53 + 1) * 130 + Math.cos(s * 1.3) * 30];
    const lag = t - 0.5 - p.i * 0.55, off = [Math.cos(p.i * 2.1) * 26, Math.sin(p.i * 2.1) * 26];
    const [x, y] = at(lag), [x2, y2] = at(lag + 0.1), sp = Math.hypot(x2 - x, y2 - y) * 10;
    place(p, x + off[0], y + off[1], Math.atan2(y2 - y, x2 - x)); walk(p, t, Math.min(sp, 45));
    if (p.ball) { const [bx, by] = at(t); p.ball.position.set(bx * Q * 0.01, (3.4 + Math.abs(Math.sin(t * 3.3)) * 9) * Q * 0.01, by * Q * 0.01); }
  },
};

// ---------------------------------------------------------------- who is where: w = the soldier's look, armed = with his weapon
const PI = Math.PI;
const talkers = (w, x, y, r, n, more = {}) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + 0.4; return { do: 'talk', w: w[i % w.length], at: [x + Math.cos(a) * r, y + Math.sin(a) * r], a: a + PI, n, i, ...more }; });
const LIFE = {
  aegis: {
    A: [
      { do: 'fix', w: 'ak', at: [92, -206], a: -PI / 2, tool: 'wrench' }, { do: 'fix', w: 'tf', at: [40, 160], a: PI / 2, tool: 'wrench', rate: 1.1 },
      { do: 'radio', w: 'tf', at: [160, -110], a: PI, pace: 40 }, { do: 'carry', w: 'tf', path: [[-66, 186], [20, 118]], load: 'can' },
      { do: 'walk', w: 'ak', armed: true, path: [[180, -370], [180, -60]], wait: 3 },
    ],
    B: [
      { do: 'walk', w: 'ak', path: [[6, -210], [6, 210]], sp: 15 }, { do: 'walk', w: 'tf', path: [[-8, 180], [-8, -40]], sp: 10, wait: 4 },
      { do: 'carry', w: 'tf', path: [[186, 140], [44, 108]] }, ...talkers(['tf', 'ak', 'tf'], -196, 60, 17, 3),
    ],
    C: [{ do: 'play', w: 'tf', i: 0, ball: true }, { do: 'play', w: 'ak', i: 1 }, { do: 'play', w: 'tf', i: 2 }, { do: 'jacks', w: 'tf', at: [-196, -40], a: 0 }, { do: 'jacks', w: 'tf', at: [-196, -8], a: 0, off: 0 }],
    D: [
      { do: 'carry', w: 'tf', path: [[82, 150], [-6, 148]], load: 'crate' }, { do: 'walk', w: 'ak', path: [[16, -250], [16, 250]], sp: 11, wait: 3 },
      ...talkers(['tf', 'ak'], 150, 55, 16, 2, { drink: true }),
    ],
    E: [
      { do: 'radio', w: 'tf', at: [-40, -150], a: 1.6, pace: 26 }, { do: 'carry', w: 'tf', path: [[20, 60], [-40, -70]], load: 'reel' },
      { do: 'fix', w: 'tf', at: [106, 70], a: PI, tool: 'wrench' },
    ],
    F: [
      { do: 'carry', w: 'tf', path: [[52, -90], [-34, -24]] }, { do: 'carry', w: 'tf', path: [[48, 56], [-28, 30]], off: 4 },
      { do: 'radio', w: 'ak', at: [110, 8], a: PI, pace: 22 },
    ],
  },
  krasny: {
    A: [
      { do: 'inspect', w: 'eli', path: [[78, -150], [78, -50], [78, 50], [78, 150]], sp: 10 },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ do: 'jacks', w: 'ama', at: [-70 + (i % 3) * 56, 220 + Math.floor(i / 3) * 44], a: 0, off: 0 })),
      { do: 'walk', w: 'ama', armed: true, path: [[206, -370], [206, -150]], wait: 4 }, { do: 'radio', w: 'eli', at: [140, 90], a: PI, pace: 20 },
    ],
    B: [
      { do: 'carry', w: 'ama', path: [[-98, 96], [-10, -12]], load: 'wood' }, { do: 'walk', w: 'ama', path: [[-6, -20], [46, -16]], sp: 9, wait: 6 },
      ...talkers(['ama', 'ama', 'eli'], 110, 70, 19, 3, { drink: true }),
    ],
    C: [
      { do: 'carry', w: 'ama', path: [[-46, -40], [36, -20]], load: 'can' }, { do: 'walk', w: 'ama', armed: true, path: [[150, -200], [150, -70], [20, -215]], loop: true },
      { do: 'fix', w: 'ama', at: [36, 120], a: 0, tool: 'wrench' }, { do: 'radio', w: 'eli', at: [140, 150], a: PI },
    ],
    D: [
      { do: 'stir', w: 'ama', at: [-82, -240], a: PI }, { do: 'stir', w: 'ama', at: [-82, -100], a: PI, off: 0.5 },
      { do: 'carry', w: 'ama', path: [[78, -160], [-60, -130]], load: 'sack' }, { do: 'walk', w: 'ama', path: [[62, 10], [62, 240]], sp: 9, wait: 3 },
    ],
    E: [
      { do: 'walk', w: 'ama', armed: true, path: [[180, -160], [-140, -150], [-140, 140], [170, 150]], loop: true, sp: 12 },
      { do: 'radio', w: 'eli', at: [40, 130], a: 0, pace: 24 }, { do: 'fix', w: 'ama', at: [-30, 52], a: -PI / 2, tool: 'wrench' },
    ],
    F: [
      { do: 'fix', w: 'ama', at: [-10, -104], a: 2.4 }, { do: 'fix', w: 'ama', at: [-6, 36], a: 2.4, tool: 'wrench', rate: 1.1 },
      { do: 'carry', w: 'ama', path: [[96, -86], [30, -40]], load: 'can' }, ...talkers(['eli', 'ama'], 130, 100, 15, 2),
    ],
  },
  cartel: {
    A: [
      ...[[-140, 252, 'uzi'], [-112, 290, 'sic'], [-78, 244, 'smu'], [-66, 312, 'erp'], [-36, 268, 'uzi'], [-134, 316, 'sic'], [-20, 236, 'smu']].map(([x, y, w], i) => ({ do: 'dance', w, at: [x, y], a: i * 0.9, off: (i * 0.37) % 1 })),
      { do: 'dance', w: 'smu', at: [-216, 250], a: 0, off: 0.2 }, // the DJ
      { do: 'serve', w: 'erp', path: [[-126, -190], [136, -190]] }, { do: 'radio', w: 'sic', at: [185, 310], a: PI, pace: 30 },
      { do: 'drink', w: 'smu', at: [-122, -140], a: PI * 0.8 }, { do: 'drink', w: 'uzi', at: [120, -40], a: PI },
      { do: 'walk', w: 'sic', armed: true, path: [[206, -340], [206, 180]], wait: 5 },
    ],
    B: [
      { do: 'count', w: 'smu', at: [24, -70], a: PI }, { do: 'count', w: 'erp', at: [24, 40], a: PI, off: 0.4 }, { do: 'count', w: 'smu', at: [-44, 62], a: 0, off: 0.7 },
      { do: 'carry', w: 'uzi', path: [[-156, -60], [-52, -40]], load: 'sack' }, { do: 'walk', w: 'sic', armed: true, path: [[170, -170], [170, 170], [-150, 180]], loop: true },
    ],
    C: [
      { do: 'carry', w: 'uzi', path: [[30, -150], [70, -96]], load: 'fruit' }, { do: 'carry', w: 'smu', path: [[36, 110], [66, 66]], load: 'fruit', off: 3 },
      { do: 'carry', w: 'erp', path: [[20, -20], [62, -70]], load: 'fruit', off: 6 }, { do: 'radio', w: 'erp', at: [150, -40], a: PI, pace: 40 },
    ],
    D: [
      { do: 'carry', w: 'smu', path: [[-108, 60], [30, 150]], load: 'hay' }, { do: 'walk', w: 'uzi', path: [[-60, 30], [150, 40], [150, 250], [-60, 250]], loop: true, sp: 9 },
      ...talkers(['sic', 'erp'], 130, 30, 16, 2, { drink: true }),
    ],
    E: [
      ...talkers(['smu', 'uzi', 'erp'], -70, 0, 20, 3, { drink: true }), { do: 'serve', w: 'erp', path: [[80, 40], [88, -64]] },
      { do: 'radio', w: 'sic', at: [150, 90], a: PI, pace: 34 },
    ],
    F: [
      { do: 'radio', w: 'uzi', at: [128, -20], a: PI, pace: 30 }, { do: 'carry', w: 'smu', path: [[-128, -60], [-30, -40]], load: 'sack' },
      { do: 'walk', w: 'sic', armed: true, path: [[140, -130], [-140, -130], [-140, 130], [140, 130]], loop: true, sp: 11 },
    ],
  },
  freedom: {
    A: [
      ...[[-86, 260, 'gue'], [-78, 312, 'mol'], [-30, 350, 'rsn'], [34, 330, 'gue']].map(([x, y, w], i) => ({ do: i % 2 ? 'cheer' : 'dance', w, at: [x, y], a: Math.atan2(280 - y, -30 - x), off: (i * 0.31) % 1 })),
      { do: 'carry', w: 'gue', path: [[88, -350], [52, -186]], load: 'wood' }, { do: 'radio', w: 'rsn', at: [100, -40], a: 0, pace: 36 },
      { do: 'fix', w: 'grb', at: [124, 116], a: 0.2, tool: 'wrench' }, { do: 'walk', w: 'gue', armed: true, path: [[206, -370], [206, 370]], wait: 3, sp: 11 },
    ],
    B: [
      { do: 'hang', w: 'gue', at: [118, -130], a: 0 }, { do: 'carry', w: 'grb', path: [[172, -60], [134, 80]], load: 'can' },
      ...talkers(['gue', 'rsn', 'mol'], -20, -20, 18, 3, { drink: true }),
    ],
    C: [
      { do: 'carry', w: 'grb', path: [[-124, 110], [-60, 100]], load: 'hay' }, { do: 'walk', w: 'gue', path: [[-170, -190], [150, -190], [150, 190], [-170, 190]], loop: true, sp: 9, wait: 4 },
      { do: 'cheer', w: 'gue', at: [20, -160], a: 1.4 },
    ],
    D: [
      { do: 'radio', w: 'rsn', at: [-40, 120], a: PI, pace: 10 }, ...talkers(['gue', 'gue', 'rsn'], 0, -30, 18, 3),
      { do: 'carry', w: 'gue', path: [[40, -190], [-20, -170]] }, { do: 'walk', w: 'gue', armed: true, path: [[170, -240], [170, 40]], wait: 4 },
    ],
    E: [
      { do: 'hoe', w: 'gue', at: [-150, -133], a: -PI / 2 }, { do: 'hoe', w: 'grb', at: [-110, -31], a: -PI / 2, off: 0.5 },
      { do: 'carry', w: 'gue', path: [[70, -100], [56, -30]], load: 'sack' }, { do: 'stir', w: 'grb', at: [136, -86], a: 2.5 },
    ],
    F: [
      { do: 'fix', w: 'grb', at: [26, -56], a: 3.5, rate: 1.8 }, { do: 'fix', w: 'gue', at: [-84, -62], a: 0.3, rate: 1.2 },
      { do: 'fix', w: 'mol', at: [-6, 118], a: -2.7, tool: 'wrench' }, { do: 'carry', w: 'gue', path: [[100, -90], [34, -92]], load: 'crate' },
    ],
  },
};

/** The people of one spot: built into `at` (the site), returns tick(t, dt). size = the size of the base's figures, enemy = whose colour. */
function crowd(at, list, size, enemy) {
  const who = walkers(at, 18 * Q * 0.01 * 2.1 * size);
  const men = list.map((spec, i) => {
    SKIN_ROLL.force = i % 5 === 1;
    const m = baseMan(enemy, spec.w === 'uzi' ? `uzi${(i * 3 + 1) % 10}` : spec.w, !!spec.armed), p = { i: 0, off: hsh(i + 1, spec.w.length + list.length), ...spec, m, d: m.userData.d, things: {} };
    SKIN_ROLL.force = false;
    p.s1 = (i % 5) / 5; p.s2 = (i % 3) / 3; p.gv = i % 5;
    m.scale.setScalar(2.1 * size); who.holder.add(m);
    if (p.ball) { p.ball = new THREE.Mesh(new THREE.SphereGeometry(3.4 * Q * 0.01, 10, 8), untinted(() => mat('#ece6d6'))); p.ball.castShadow = true; who.holder.add(p.ball); }
    return p;
  });
  let wait = 0;
  return (t, dt) => {
    if (!who.shown()) { wait = 0; return; } // posed again the moment they are back
    if ((wait -= dt) > 0) return;
    wait = 1 / 40; // the yard behind the line needs no more
    for (const p of men) DO[p.do](p, t);
  };
}

/** ctx: { add, lane, duo, enemy, size, machine } - see buildBasesInner in models3d.js. */
export function lifeOf(fac, { add, lane, duo, enemy, size, machine }) {
  const set = LIFE[fac];
  if (!set || PERF.on) return;
  for (const [name, [u, v]] of Object.entries(SPOTS)) {
    if (duo && name !== 'F') continue;
    if (set[name]) add(-u / Q, lane(v) / Q, (k, g) => machine(g, (at) => crowd(at, set[name], size, enemy)));
  }
}

// ---------------------------------------------------------------- the boss's gate
const GOLD = '#d8aa45', IRON = '#1d1c1a';

/** The two wrought-iron leaves at (x, y) of the front row: they swing open towards the field while a car of the boss is near. */
export function gateLeaves(at, x, y) {
  const s = Q * 0.01, box = (g, bx, by, bz, a, h, c, col) => { const m = new THREE.Mesh(BOX, untinted(() => mat(col))); m.position.set(bx * s, by * s, bz * s); m.scale.set(a * s, h * s, c * s); m.castShadow = true; g.add(m); };
  const leaves = [-1, 1].map((side) => {
    const g = new THREE.Group(); g.position.set(x * s, 2 * s, (y + side * 50) * s); at.add(g);
    const to = -side; // from the hinge towards the middle of the opening
    for (let i = 0; i <= 8; i++) { const z = to * (2 + i * 5.8), h = 76 + 16 * Math.sin((i / 8) * Math.PI * 0.5); box(g, 0, h / 2 + 4, z, 1.6, h, 1.6, IRON); box(g, 0, h + 6, z, 2.6, 4, 2.6, GOLD); }
    for (const [h, col] of [[8, IRON], [20, GOLD], [66, GOLD], [76, IRON]]) box(g, 0, h, to * 25, 2.4, 3, 49, col);
    box(g, 0, 43, to * 25, 2.2, 18, 18, GOLD); box(g, 0, 43, to * 25, 3, 9, 9, IRON); // the medallion
    return { g, side };
  });
  at.updateMatrixWorld(true);
  const mid = at.localToWorld(new THREE.Vector3(x * s, 0, y * s));
  let open = 0;
  return (t, dt) => {
    const near = GATE_CARS.some((c) => Math.hypot(c.x - mid.x, c.z - mid.z) < 3.4);
    open = clamp(open + (near ? 1 : -1) * Math.min(dt, 0.1) * 1.4, 0, 1);
    for (const l of leaves) l.g.rotation.y = -l.side * ease(open) * 1.6;
  };
}
