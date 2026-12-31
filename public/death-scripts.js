// death-scripts.js - how each vehicle dies, one script per vehicle (played by death-fx.js; no graphics library here, so tests can read it).
// A script: dur (seconds), char (when the paint is burnt off), pose(t) -> offsets of the parts in model units and radians (what is left at
// t = dur stays in the wreck), at = [[second, c => …]] once, flow = [[from, to, c => …]] every frame. A new vehicle needs a script here.
import { Q } from './sim.js';

export const FPM = Q * 2.88; // field units per model unit (2.88: the scale of the unit bodies in render3d.js)
const PI = Math.PI;
export const TAU = PI * 2;

// ---------- curves ----------
const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const q = (t, a, d) => cl((t - a) / d);
export const ease = (x) => 1 - (1 - x) * (1 - x);
export const smooth = (x) => x * x * (3 - 2 * x);
const hop = (t, a, d, H) => { const x = q(t, a, d); return 4 * H * x * (1 - x); }; // up and down again
const turn = (t, a, d, n) => TAU * n * ease(q(t, a, d)); // n whole turns: ends where it began
const go = (t, a, d, v) => v * ease(q(t, a, d)); // moves v and stays there
const fall = (t, a, d, v) => v * q(t, a, d) * q(t, a, d); // the same, getting faster (something dropping)
const jolt = (t, a, amp, f = 34) => (t < a ? 0 : amp * Math.exp(-(t - a) * 7) * Math.sin((t - a) * f)); // a hit that rings out
/** A part that hops and turns over once it is thrown: lands at (f, s, h) off its old place, having rolled `roll`. */
const toss = (t, a, d, H, f, s, h, roll, turns = 1, pitch = 0) => ({ f: go(t, a, d, f), s: go(t, a, d, s), h: hop(t, a, d, H) + fall(t, a, d, h), roll: (roll + TAU * turns) * q(t, a, d), pitch: pitch * q(t, a, d) });

const DUST = '150,128,96', BLACK = '34,30,28', GREY = '92,86,80', WHITE = '210,205,196';

/** Small puffs where something hits the ground. */
const thud = (c, f, s, n = 10) => { for (let i = 0; i < n; i++) c.smoke(f + c.rr(-5, 5), s + c.rr(-5, 5), 1, 1, c.rr(14, 24), DUST, 10); };
/** `n` pops in a row at random places of the hull. */
const pops = (from, n, gap, f, s, h, k = 0.45) => Array.from({ length: n }, (_, i) => [from + i * gap, (c) => { const pf = c.rr(-f, f), ps = c.rr(-s, s); c.boom(pf, ps, c.rr(2, h), k, i % 2 ? 0 : 0.4); c.spark(pf, ps, h, 8, 190); }]);
/** Ammunition cooking off: bright streaks in all directions. */
const tracers = (from, to, f, s, h, rate, lift = 0.5) => [from, to, (c) => c.every(rate, () => c.tracer(f, s, h, c.rr(0, TAU), c.rr(260, 620), c.rr(-0.05, lift)))];
const burn = (from, to, f, s, h, size, power = 0.8) => [from, to, (c) => c.fire(f, s, h, size, power)];
const column = (from, to, f, s, h, size = 20) => [from, to, (c) => c.every(9, () => c.smoke(f + c.rr(-2, 2), s + c.rr(-2, 2), h, 1, c.rr(size * 0.8, size * 1.3), BLACK, 60))];
const jet = (from, to, at, dir, speed, size, rate = 55) => [from, to, (c) => c.jet(at, dir, speed, size, rate)];

// ---------- the scripts ----------
export const DEATHS = {
  // Kampfpanzer: the blow-out panels do their job. Two panels fly, the turret stays in its ring, two pillars of fire stand on its rear.
  kol: { dur: 2.8, char: 0.45, pose: (t) => ({ body: { h: jolt(t, 0.45, 1.6), roll: jolt(t, 0.45, 0.05) }, turret: { pitch: jolt(t, 0.45, 0.09, 26) } }),
    at: [[0.45, (c) => { c.boom(-8, 0, 12, 1.1, 1); c.throw({ lid: [2, 2], plate: [1, 2] }, -8, 0, 11); }], [1.9, (c) => c.boom(-13, 0, 8, 0.6, 0.6)]],
    flow: [jet(0.45, 2.2, [-8, -6, 11], [0, -0.18, 1], 380, 21), jet(0.6, 2.4, [-8, 6, 11], [0, 0.18, 1], 350, 20), burn(1.8, 2.8, -12, 0, 8, 17), column(0.8, 2.8, -8, 0, 16, 24)] },
  // Zar: the ammunition under the turret goes up; the whole turret flies, tumbles twice and lands upside down beside the hull.
  zar: { dur: 2.6, char: 0.35, pose: (t) => ({ body: { h: jolt(t, 0.35, 3.2) + hop(t, 0.35, 0.3, 2), roll: jolt(t, 0.35, 0.09) + jolt(t, 1.6, 0.04) }, turret: toss(t, 0.35, 1.25, 62, -7, 21, -8, PI, 2) }),
    at: [[0.35, (c) => { c.boom(0, 0, 12, 1.9, 3.5); c.spark(0, 0, 12, 40, 420); c.throw({ track: [1, 2], wheel: [1, 2], plate: [2, 3], chunk: [2, 3] }, 0, 0, 10); }], [1.6, (c) => { thud(c, -7, 21, 16); c.spark(-7, 21, 2, 18, 200); c.sound('boom', 0.6, 1.2); }]],
    flow: [jet(0.35, 1.9, [0, 0, 10], [0, 0, 1], 420, 30, 75), burn(1.7, 2.6, 0, 0, 9, 20), column(0.6, 2.6, 0, 0, 14, 26)] },
  // Matador: hatch after hatch is blown open, then it brews up out of the engine deck; the turret is lifted and drops back crooked.
  shm: { dur: 3, char: 0.5, pose: (t) => ({ body: { h: jolt(t, 0.15, 1) + jolt(t, 0.45, 1) + jolt(t, 1.3, 2), pitch: jolt(t, 1.3, 0.05) }, turret: { h: hop(t, 1.3, 0.55, 14), yaw: go(t, 1.3, 0.55, 0.7), roll: go(t, 1.3, 0.55, 0.12) } }),
    at: [[0.15, (c) => { c.boom(3, -3, 14, 0.55, 0.6); c.throw({ lid: [1, 1] }, 3, -3, 13); }], [0.45, (c) => { c.boom(3, 3, 14, 0.55, 0.6); c.spark(3, 3, 14, 16, 260); }], [0.78, (c) => { c.boom(12, 3, 9, 0.55, 0.6); c.throw({ plate: [1, 1] }, 12, 3, 9); }], [1.3, (c) => { c.boom(0, 0, 10, 1.4, 2.5); c.throw({ bent: [2, 2], chunk: [2, 3], wheel: [1, 2] }, 0, 0, 9); }]],
    flow: [jet(0.8, 2.6, [-13, 0, 9], [-0.7, 0, 0.8], 250, 24), burn(0.2, 1.3, 3, -3, 13, 9), burn(2, 3, -11, 0, 9, 19), column(1.4, 3, -10, 0, 14, 24)] },
  // Planierpanzer: the engine blows in front, the nose rears up, the welded plates of the blade fly off and it grinds to a halt.
  plz: { dur: 2.6, char: 0.2, pose: (t) => ({ body: { f: go(t, 0.2, 1.1, 4), h: hop(t, 0.2, 0.55, 9) + jolt(t, 0.75, 1.4), pitch: hop(t, 0.2, 0.55, 0.24) - jolt(t, 0.75, 0.07), roll: jolt(t, 1.2, 0.06) }, turret: { yaw: go(t, 0.2, 0.8, -0.5), h: hop(t, 0.3, 0.4, 5) } }),
    at: [[0.2, (c) => { c.boom(13, 0, 7, 1.4, 2); c.throw({ bent: [3, 4], plate: [3, 4] }, 16, 0, 6); }], [0.75, (c) => { thud(c, 14, 0, 14); c.spark(18, 0, 2, 30, 260); c.throw({ track: [2, 2], wheel: [1, 2] }, 0, 0, 4); }], [1.2, (c) => { c.boom(6, -4, 9, 0.9, 1.2); for (let i = 0; i < 10; i++) c.smoke(8, 0, 9, 1, c.rr(24, 36), BLACK, 70); }]],
    flow: [[0.2, 1.1, (c) => c.every(40, () => c.spark(17, c.rr(-9, 9), 1, 2, 160))], burn(1.2, 2.6, 11, 0, 9, 18), column(0.3, 2.6, 12, 0, 12, 28)] },
  // Mastodon: too big for one blow. A chain of explosions walks along the hull, then the magazine lifts the whole thing off the ground.
  mas: { dur: 3.8, char: 0.7, pose: (t) => ({ body: { h: jolt(t, 0.15, 1.2) + jolt(t, 0.55, 1.2) + jolt(t, 0.95, 1.4) + jolt(t, 1.35, 1.6) + hop(t, 2, 0.6, 9) + jolt(t, 2.6, 2.4), roll: jolt(t, 0.55, 0.04) - jolt(t, 1.35, 0.05) + jolt(t, 2.6, 0.06), pitch: hop(t, 2, 0.6, 0.07) }, turret: { h: hop(t, 2, 0.75, 30), yaw: go(t, 2, 0.75, 0.9), roll: go(t, 2, 0.75, 0.2), f: go(t, 2, 0.75, -4) } }),
    at: [[0.15, (c) => { c.boom(-18, 6, 10, 0.8, 1); c.spark(-18, 6, 10, 14, 250); }], [0.55, (c) => { c.boom(-6, -9, 11, 0.9, 1); c.throw({ plate: [2, 2] }, -6, -9, 10); }], [0.95, (c) => { c.boom(7, 8, 10, 1, 1.2); c.throw({ wheel: [2, 2], track: [2, 2] }, 7, 8, 4); }], [1.35, (c) => { c.boom(17, -5, 9, 1.1, 1.4); c.throw({ bent: [2, 3] }, 17, -5, 9); }],
      [2, (c) => { c.boom(0, 0, 14, 2.6, 6); c.boom(-10, 0, 10, 1.4, 0); c.boom(12, 0, 10, 1.4, 0); c.spark(0, 0, 14, 60, 520); c.throw({ lid: [1, 1], plate: [4, 5], bent: [3, 4], chunk: [4, 5], wheel: [2, 3] }, 0, 0, 12); }], [2.6, (c) => { thud(c, 14, 8, 10); thud(c, -14, -8, 10); }]],
    flow: [burn(0.3, 2, -16, 6, 9, 14), burn(1, 2, 7, 8, 9, 14), jet(2, 3.2, [0, 0, 13], [0, 0, 1], 440, 36, 80), burn(2.6, 3.8, -11, 0, 10, 24), burn(2.6, 3.8, 11, 0, 9, 18), column(2.2, 3.8, 0, 0, 16, 34)] },
  // Lobster: the fuel tanks burst. Sheets of burning fuel spray out both sides while the hull slews round, a second tank, a lake of fire.
  lob: { dur: 3.4, char: 0.35, pose: (t) => ({ body: { h: jolt(t, 0.3, 2) + jolt(t, 1.3, 2.4), yaw: go(t, 0.3, 1.6, 0.45), roll: jolt(t, 0.3, 0.07) - jolt(t, 1.3, 0.09) }, turret: { h: hop(t, 1.3, 0.5, 11), roll: go(t, 1.3, 0.5, 0.3), s: go(t, 1.3, 0.5, 5) } }),
    at: [[0.3, (c) => { c.boom(-12, 0, 9, 1.3, 2); c.wave(120); }], [1.3, (c) => { c.boom(-6, 0, 11, 1.8, 3); c.wave(190); c.throw({ plate: [2, 3], bent: [2, 3], chunk: [2, 3], lid: [1, 1] }, -6, 0, 10); }]],
    flow: [jet(0.3, 1.6, [-10, 9, 7], [-0.15, 1, 0.28], 340, 22), jet(0.45, 1.75, [-10, -9, 7], [-0.15, -1, 0.28], 340, 22), jet(1.3, 2.5, [-6, 0, 11], [0.1, 0, 1], 330, 30),
      burn(0.6, 3.4, -22, 12, 1, 17), burn(0.8, 3.4, -20, -13, 1, 15), burn(1.4, 3.4, 4, 19, 1, 13), burn(1.5, 3.4, -4, -20, 1, 13), burn(1.6, 3.4, -30, 0, 1, 14), column(0.6, 3.4, -10, 0, 12, 30)] },
  // Búfalo: the rear ramp is blown out and fire shoots from the troop room; the box lurches forward, a second blast lifts the roof hatches.
  apc: { dur: 2.5, char: 0.25, pose: (t) => ({ body: { f: go(t, 0.2, 0.7, 5), pitch: -hop(t, 0.2, 0.5, 0.15) + jolt(t, 1.1, 0.06), h: hop(t, 1.1, 0.35, 5) }, turret: { h: hop(t, 1.1, 0.7, 24), s: go(t, 1.1, 0.7, -9), roll: (TAU + 0.5) * q(t, 1.1, 0.7) } }),
    at: [[0.2, (c) => { c.boom(-14, 0, 6, 1, 1.5); c.throw({ plate: [2, 2], bent: [1, 1] }, -14, 0, 6); c.spark(-14, 0, 6, 26, 320); }], [1.1, (c) => { c.boom(-2, 0, 9, 1.3, 2); c.throw({ lid: [1, 2], wheel: [1, 2], chunk: [1, 2] }, -2, 0, 9); }], [1.8, (c) => thud(c, -2, -9)]],
    flow: [jet(0.2, 1.4, [-13, 0, 6], [-1, 0, 0.12], 420, 22, 70), burn(1.3, 2.5, -8, 0, 7, 17), column(0.5, 2.5, -10, 0, 9, 22)] },
  // BTR-97: the eight tyres burst one after another and the hull sags from side to side, then the turret pops off its ring.
  btr: { dur: 2.8, char: 0.8, pose: (t) => ({ body: { h: -jolt(t, 0.1, 1) - jolt(t, 0.3, 1) - jolt(t, 0.5, 1) - jolt(t, 0.7, 1) + hop(t, 1.25, 0.35, 3), roll: jolt(t, 0.1, 0.08, 18) - jolt(t, 0.3, 0.08, 18) + jolt(t, 0.5, 0.08, 18) - jolt(t, 0.7, 0.08, 18), pitch: jolt(t, 0.9, 0.05) }, turret: toss(t, 1.25, 0.8, 26, -4, -12, -3, 0.45, 1) }),
    at: [...Array.from({ length: 8 }, (_, i) => [0.1 + i * 0.1, (c) => { const s = i % 2 ? 9 : -9, f = -12 + Math.floor(i / 2) * 8; c.pop(f, s, 3); c.spark(f, s, 3, 8, 170); if (i % 3 === 0) c.throw({ wheel: [1, 1] }, f, s, 3); }]), [1.25, (c) => { c.boom(0, 0, 10, 1.5, 2.5); c.throw({ lid: [1, 1], plate: [2, 3], chunk: [2, 2] }, 0, 0, 10); }], [2.05, (c) => thud(c, -4, -12)]],
    flow: [jet(1.25, 2.1, [0, 0, 10], [0, 0, 1], 300, 22), burn(1.9, 2.8, -6, 0, 8, 17), column(1.3, 2.8, -4, 0, 10, 22)] },
  // Babushka: the rockets on the rails cook off one after another and scream away in every direction, then the truck itself.
  bab: { dur: 3.4, char: 0.3, pose: (t) => ({ body: { h: jolt(t, 0.15, 1.2) + hop(t, 2.5, 0.45, 8) + jolt(t, 2.95, 1.6), roll: jolt(t, 0.5, 0.04) - jolt(t, 1.1, 0.04) + jolt(t, 1.7, 0.04) + go(t, 2.5, 0.45, 0.12), pitch: hop(t, 2.5, 0.45, 0.12) }, rockets: 1 - q(t, 0.35, 2.1) }),
    at: [[0.15, (c) => { c.boom(12, 0, 8, 0.8, 1); }], ...Array.from({ length: 14 }, (_, i) => [0.35 + i * 0.15, (c) => c.rocket(c.rr(-12, 4), c.rr(-4, 4), 13, c.rr(0, TAU), c.rr(0.25, 1.15), c.rr(330, 560))]), [2.5, (c) => { c.boom(4, 0, 9, 1.9, 3.5); c.boom(-8, 0, 12, 1.1, 0); c.throw({ lid: [1, 1], wheel: [3, 4], plate: [2, 3], bent: [3, 4], chunk: [2, 3] }, 0, 0, 9); }]],
    flow: [burn(0.2, 2.5, -5, 0, 12, 11), burn(2.6, 3.4, 10, 0, 8, 17), burn(2.6, 3.4, -8, 0, 9, 14), column(1, 3.4, -4, 0, 12, 24)] },
  // K2-Volga: the erector gives way, the great missile slides off and its solid fuel lights - a white-hot torch along the ground, then it goes.
  vol: { dur: 3.8, char: 0.2, pose: (t) => ({ body: { h: jolt(t, 0.2, 1) + jolt(t, 0.95, 1.6) + hop(t, 2.6, 0.5, 8) + jolt(t, 3.1, 2), roll: go(t, 2.6, 0.5, -0.08) }, missile: { f: go(t, 0.25, 0.75, -20) + go(t, 1.2, 1.4, -7), s: go(t, 0.35, 0.6, 19), h: fall(t, 0.35, 0.6, -13) + hop(t, 0.95, 0.3, 4), yaw: go(t, 1.2, 1.4, -0.75), roll: go(t, 0.35, 0.6, 1.2) + turn(t, 1.2, 1.4, 2) } }),
    at: [[0.2, (c) => { c.boom(6, 0, 10, 0.6, 0.6); c.spark(0, 4, 10, 14, 200); }], [0.95, (c) => { thud(c, -20, 19, 14); c.spark(-20, 19, 3, 24, 260); c.sound('boom', 0.6, 1); }], [2.6, (c) => { c.boom(-27, 19, 6, 2.4, 6); c.boom(-8, 4, 10, 1.6, 0); c.wave(160); c.throw({ lid: [1, 1], wheel: [4, 5], plate: [3, 4], bent: [3, 4], chunk: [3, 4] }, -6, 2, 9); }]],
    flow: [jet(1.1, 2.6, [-52, 19, 5], [-1, 0.25, 0.1], 520, 30, 85), burn(1.1, 2.6, -46, 19, 4, 16), burn(2.7, 3.8, -20, 16, 3, 24), burn(2.7, 3.8, 6, 0, 10, 18), column(1.3, 3.8, -30, 19, 8, 30)] },
  // DARIA-2: the boosters light inside their canisters; flames roar out the back, two missiles leave crooked, then the launcher.
  dar: { dur: 3.2, char: 0.3, pose: (t) => ({ body: { h: jolt(t, 0.2, 1.4) + jolt(t, 0.7, 1.4) + hop(t, 2.1, 0.45, 9), roll: jolt(t, 0.2, 0.05) - jolt(t, 0.7, 0.07) + go(t, 2.1, 0.45, 0.1), f: go(t, 0.2, 0.4, 3) + go(t, 0.7, 0.4, 3) }, turret: { roll: go(t, 2.1, 0.6, 0.55), h: hop(t, 2.1, 0.6, 20), s: go(t, 2.1, 0.6, 10), f: go(t, 2.1, 0.6, -5) } }),
    at: [[0.2, (c) => { c.boom(-14, -3, 12, 0.8, 1); }], [0.55, (c) => c.rocket(8, -4, 14, c.a(0.35), 0.45, 620)], [0.7, (c) => { c.boom(-14, 3, 12, 0.8, 1); }], [1.25, (c) => c.rocket(8, 4, 14, c.a(-0.6), 0.8, 540)], [2.1, (c) => { c.boom(-6, 0, 11, 2, 4); c.throw({ lid: [1, 1], wheel: [3, 4], plate: [3, 4], bent: [2, 3], chunk: [2, 3] }, -6, 0, 10); }]],
    flow: [jet(0.2, 1.3, [-13, -3, 12], [-1, -0.1, 0.35], 460, 24, 70), jet(0.7, 1.9, [-13, 3, 12], [-1, 0.1, 0.35], 460, 24, 70), burn(2.1, 3.2, -8, 0, 10, 20), column(0.6, 3.2, -10, 0, 12, 26)] },
  // Tigr: hit from below - it leaps, does a full somersault forwards and comes down on what is left of its wheels.
  tgr: { dur: 2.2, char: 0.12, pose: (t) => ({ body: { f: go(t, 0.05, 1.05, 6), h: hop(t, 0.05, 0.95, 30) + hop(t, 1, 0.3, 4) + jolt(t, 1.3, 1), pitch: -turn(t, 0.05, 0.95, 1) + jolt(t, 1, 0.08) }, turret: toss(t, 0.3, 0.9, 34, -12, 11, -9, 1.4, 1) }),
    at: [[0.05, (c) => { c.boom(0, 0, 2, 1.1, 1.5); c.throw({ wheel: [2, 2], plate: [2, 2], bent: [1, 2] }, 0, 0, 4); }], [1, (c) => { thud(c, 8, 0, 14); c.spark(12, 0, 2, 22, 240); c.sound('boom', 0.5, 1); }]],
    flow: [burn(0.1, 0.9, 2, 0, 8, 11), burn(1.1, 2.2, 7, 0, 7, 15), column(1.1, 2.2, 6, 0, 9, 18)] },
  // HUM-R: blown onto its side it barrel-rolls a full turn; the weapon station tears off and lands by itself.
  hmr: { dur: 2.2, char: 0.12, pose: (t) => ({ body: { s: go(t, 0.08, 1, 7), h: hop(t, 0.08, 0.9, 19) + hop(t, 0.98, 0.3, 3), roll: turn(t, 0.08, 0.95, 1) - jolt(t, 1.05, 0.09) }, turret: toss(t, 0.45, 0.85, 26, 8, -20, -10, PI * 0.85, 2) }),
    at: [[0.08, (c) => { c.boom(0, -6, 3, 1, 1.4); c.throw({ wheel: [1, 2], plate: [1, 2] }, 0, -6, 4); }], [0.7, (c) => c.glass(0, 4, 9, 30)], [0.98, (c) => { thud(c, 0, 12, 14); c.spark(0, 12, 2, 20, 220); c.sound('boom', 0.45, 0.8); }], [1.3, (c) => thud(c, 8, -20, 6)]],
    flow: [burn(0.2, 0.9, 6, 0, 7, 10), burn(1.1, 2.2, 7, 0, 6, 13), column(1, 2.2, 6, 0, 8, 17)] },
  // Technical: flips end over end backwards; the gun is ripped off the bed and ammunition and brass rain down.
  tec: { dur: 2.4, char: 0.15, pose: (t) => ({ body: { f: go(t, 0.1, 1.15, -7), h: hop(t, 0.1, 1.05, 34) + hop(t, 1.15, 0.3, 5), pitch: turn(t, 0.1, 1.05, 1) - jolt(t, 1.2, 0.1) }, turret: toss(t, 0.15, 1.1, 40, 14, 12, -8, 1.9, 2, 1.2) }),
    at: [[0.1, (c) => { c.boom(9, 0, 4, 1, 1.4); c.throw({ wheel: [1, 2], plate: [1, 1], bent: [1, 2] }, 8, 0, 5); }], [0.45, (c) => c.brass(-8, 0, 14, 34)], [1.15, (c) => { thud(c, -8, 0, 14); c.sound('boom', 0.45, 0.8); }], [1.5, (c) => c.boom(-5, 0, 6, 0.6, 0.5)]],
    flow: [tracers(0.35, 1.9, -6, 0, 8, 14), burn(1.3, 2.4, -6, 0, 7, 14), column(0.8, 2.4, -6, 0, 8, 17)] },
  // Narco-Pickup: at full speed - it yaws, rolls over twice, sheds its wheels and empties a sack of dollar bills over the road.
  nar: { dur: 2.6, char: 0.3, pose: (t) => ({ body: { f: go(t, 0, 1.5, 9), s: go(t, 0.1, 1.3, -3), h: hop(t, 0.15, 0.55, 15) + hop(t, 0.7, 0.45, 8) + hop(t, 1.15, 0.25, 2.5), roll: turn(t, 0.15, 1.15, 2), yaw: hop(t, 0, 1.3, 0.5) } }),
    at: [[0.08, (c) => { c.boom(8, 5, 4, 0.8, 1); }], [0.3, (c) => { c.money(2, 0, 11, 46); c.throw({ wheel: [1, 1], plate: [1, 2] }, 4, 0, 6); }], [0.7, (c) => { thud(c, 5, -2); c.spark(5, -2, 2, 20, 260); c.money(4, 0, 9, 30); c.throw({ wheel: [1, 2], bent: [1, 1] }, 5, -2, 5); c.glass(5, 0, 9, 24); }], [1.15, (c) => { thud(c, 8, -3); c.spark(8, -3, 2, 16, 220); c.sound('boom', 0.45, 0.8); }], [1.7, (c) => c.boom(9, -3, 7, 0.9, 1)]],
    flow: [burn(1.7, 2.6, 10, -3, 7, 14), column(1.5, 2.6, 9, -3, 8, 18)] },
  // Boss-SUV: armoured - it does not fly. The charge goes off inside: doors and windows blow outwards, gold and glass, then it burns.
  bsv: { dur: 2.6, char: 0.2, pose: (t) => ({ body: { h: jolt(t, 0.18, 2.4) + hop(t, 0.18, 0.3, 3) + jolt(t, 1.2, 1.4), roll: jolt(t, 0.18, 0.05) } }),
    at: [[0.18, (c) => { c.boom(0, 0, 8, 1.2, 2); c.glass(0, 5, 10, 44); c.glass(0, -5, 10, 44); c.throw({ plate: [2, 3], bent: [2, 2] }, 0, 0, 8); c.gold(0, 0, 10, 50); }], [1.2, (c) => { c.boom(9, 0, 7, 0.9, 1.2); c.throw({ wheel: [1, 2], bent: [1, 1] }, 10, 0, 7); }]],
    flow: [jet(0.18, 0.75, [0, 7, 7], [0, 1, 0.15], 300, 17), jet(0.18, 0.75, [0, -7, 7], [0, -1, 0.15], 300, 17), jet(0.22, 0.8, [-9, 0, 8], [-1, 0, 0.35], 260, 15), burn(0.6, 2.6, 0, 0, 8, 17), burn(1.2, 2.6, 10, 0, 7, 12), column(0.6, 2.6, 0, 0, 12, 22)] },
  // Macheten-Biker: the bike goes down and slides away on its side, spinning in a tail of sparks.
  bik: { dur: 1.8, char: 0.1, pose: (t) => ({ body: { f: go(t, 0, 1.2, 12), h: hop(t, 0, 0.35, 7), yaw: turn(t, 0.05, 1.2, 1.5) - PI * ease(q(t, 0.05, 1.2)) * q(t, 0.05, 1.2), roll: hop(t, 0, 0.3, 0.5) } }),
    at: [[0.03, (c) => { c.boom(0, 0, 4, 0.5, 0.6); c.throw({ wheel: [1, 1], bent: [1, 1] }, 4, 0, 4); }], [0.35, (c) => c.throw({ plate: [1, 1], chunk: [1, 1] }, 6, 0, 3)], [1.25, (c) => { c.boom(12, 0, 3, 0.6, 0.5); thud(c, 12, 0, 6); }]],
    flow: [[0.2, 1.15, (c) => c.every(55, () => c.slide(2 + 10 * ease(q(c.t, 0, 1.2)), 0))], burn(1.25, 1.8, 12, 0, 3, 9)] },
  // Sanitäts-LKW: the blast tips the box body over onto its side and the supplies spill across the ground.
  med: { dur: 2.4, char: 0.35, pose: (t) => ({ body: { s: go(t, 0.35, 0.75, 5), h: jolt(t, 0.1, 2) + hop(t, 0.35, 0.75, 7) + jolt(t, 1.1, 1.6), roll: fall(t, 0.3, 0.8, 1.22) - jolt(t, 1.1, 0.14) } }),
    at: [[0.1, (c) => { c.boom(0, -7, 6, 0.9, 1.2); c.glass(10, 0, 10, 20); }], [1.1, (c) => { thud(c, 0, 14, 18); c.sound('boom', 0.4, 0.8); c.supplies(-4, 12, 8, 34); c.throw({ wheel: [1, 1], plate: [2, 2] }, -4, 10, 6); }], [1.6, (c) => c.boom(8, 8, 6, 0.6, 0.5)]],
    flow: [burn(1.5, 2.4, 9, 7, 5, 13), column(1.2, 2.4, 6, 7, 7, 17)] },
  // Spawn-LKW: the fuel tank goes up under the body, the lorry jumps, tips onto its side and burns.
  spw: { dur: 2.4, char: 0.5, pose: (t) => ({ body: { h: jolt(t, 0.1, 1.4) + hop(t, 0.45, 0.7, 9) + jolt(t, 1.15, 1.6), s: go(t, 0.45, 0.7, 5), roll: fall(t, 0.45, 0.7, 1.15) - jolt(t, 1.15, 0.12) } }),
    at: [[0.1, (c) => { c.boom(0, -6, 6, 0.7, 1); c.glass(10, 0, 14, 20); }], [0.45, (c) => { c.boom(-6, 0, 6, 1.1, 1.5); c.throw({ wheel: [1, 2], plate: [2, 2], bent: [1, 1] }, -6, 0, 6); }], [1.15, (c) => { thud(c, 0, 12, 16); c.supplies(-10, 10, 8, 18); }]],
    flow: [burn(1.0, 2.4, -6, 6, 6, 14), column(1.2, 2.4, -6, 6, 8, 18)] },
  // Radar-LKW: the electronics short out in blue arcs, then the dish is flung off and spins away like a plate.
  rad: { dur: 2.6, char: 0.9, pose: (t) => ({ body: { h: jolt(t, 0.95, 2.6), roll: jolt(t, 0.95, 0.08) }, turret: { h: hop(t, 0.95, 1, 40) + fall(t, 0.95, 1, -9), f: go(t, 0.95, 1, -10), s: go(t, 0.95, 1, 22), yaw: turn(t, 0.95, 1.1, 3), roll: go(t, 0.95, 1, 1.45) } }),
    at: [[0.95, (c) => { c.boom(-3, 0, 10, 1.1, 1.6); c.arc(-3, 0, 12, 40); c.throw({ plate: [2, 3], bent: [1, 2], wheel: [1, 1], chunk: [1, 2] }, -3, 0, 9); }], [1.95, (c) => { thud(c, -13, 22, 8); c.arc(-13, 22, 2, 14); c.spark(-13, 22, 2, 12, 200); }]],
    flow: [[0, 0.95, (c) => c.every(26, () => c.arc(c.rr(-10, 8), c.rr(-5, 5), c.rr(7, 15), 5))], [1.2, 2.3, (c) => c.every(8, () => c.arc(c.rr(-6, 4), c.rr(-4, 4), 9, 4))], burn(1.3, 2.6, -5, 0, 8, 15), column(1.2, 2.6, -5, 0, 10, 19)] },
  // Mosquito: the minigun's ammunition cooks off; the mount whirls round spraying streaks in all directions before the car goes up.
  mini: { dur: 2.8, char: 0.6, pose: (t) => ({ body: { h: jolt(t, 0.1, 1) + hop(t, 1.9, 0.4, 11) + jolt(t, 2.3, 1.6), roll: jolt(t, 0.5, 0.03) - jolt(t, 1.2, 0.03) + go(t, 1.9, 0.4, 0.1), pitch: hop(t, 1.9, 0.4, 0.1) }, turret: { yaw: turn(t, 0.15, 1.75, 5), h: hop(t, 1.9, 0.55, 22), s: go(t, 1.9, 0.55, -12), f: go(t, 1.9, 0.55, -6) } }),
    at: [[0.1, (c) => c.boom(-4, 0, 8, 0.6, 0.6)], ...pops(0.45, 6, 0.22, 8, 5, 10, 0.35), [1.9, (c) => { c.boom(-2, 0, 8, 1.3, 2); c.brass(0, 0, 12, 40); c.throw({ wheel: [3, 4], plate: [1, 2], bent: [1, 2], chunk: [1, 2] }, 0, 0, 7); }]],
    flow: [tracers(0.15, 1.9, -4, 0, 11, 42), burn(0.3, 1.9, -4, 0, 9, 9), burn(2, 2.8, 0, 0, 7, 16), column(1.9, 2.8, 0, 0, 9, 19)] },
  // Panzerkarre: its welded-on plates come off one by one, side after side, then the engine lets go and the gun drum sags.
  pkr: { dur: 2.8, char: 0.55, pose: (t) => ({ body: { h: jolt(t, 0.1, 0.8) + jolt(t, 0.4, 0.8) + jolt(t, 0.7, 0.8) + jolt(t, 1, 0.8) + hop(t, 1.45, 0.4, 8), roll: jolt(t, 0.1, 0.05) - jolt(t, 0.4, 0.05) + go(t, 1.45, 0.4, 0.1), pitch: hop(t, 1.45, 0.4, 0.14) }, turret: { h: hop(t, 1.45, 0.45, 10), roll: go(t, 1.45, 0.45, 0.35) } }),
    at: [...[[0.1, 0, 9], [0.4, 0, -9], [0.7, 13, 0], [1, -13, 0]].map(([t, f, s]) => [t, (c) => { c.pop(f, s, 7); c.spark(f, s, 7, 14, 230); c.throw({ plate: [1, 2], bent: [1, 1] }, f, s, 7); c.sound('boom', 0.3, 0.3); }]), [1.45, (c) => { c.boom(9, 0, 8, 1.6, 2.5); c.throw({ lid: [1, 1], wheel: [3, 4], plate: [1, 2], chunk: [2, 3] }, 6, 0, 8); }], [1.85, (c) => thud(c, 8, 0, 8)]],
    flow: [burn(1.5, 2.8, 10, 0, 8, 17), burn(1.7, 2.8, -7, 0, 8, 11), column(1.5, 2.8, 8, 0, 10, 24)] },

  // ---- aircraft: the fall itself is wreck-fall.js (FALL there); these are what happens on the way and on the ground ----
  // Cobra: the tail rotor is shot off; it spins wildly all the way down and digs in.
  dro: { dur: 2.2, char: 0, pose: () => ({}),
    at: [[0, (c) => { c.airBoom(-20, 0, 0.6); c.throw({ blade: [1, 1], bent: [1, 2] }, -20, 0, c.alt() / FPM + 8); }], [1.0, (c) => { c.boom(0, 0, 5, 1.4, 2.5); c.throw({ blade: [2, 3], chunk: [2, 3], bent: [1, 2] }, 0, 0, 6); thud(c, 0, 0, 16); }]],
    flow: [[0, 1, (c) => c.every(45, () => c.airSmoke(-20, 0))], burn(1, 2.2, 0, 0, 5, 16), column(1.1, 2.2, 0, 0, 8, 22)] },
  // Vostok-7: heavy, it rolls over on the way down, its pods fire blindly, and it hits like a bomb.
  vos: { dur: 2.6, char: 0, pose: () => ({}),
    at: [[0, (c) => c.airBoom(0, 6, 0.9)], ...Array.from({ length: 7 }, (_, i) => [0.08 + i * 0.1, (c) => c.rocket(0, i % 2 ? 9 : -9, c.alt() / FPM, c.rr(0, TAU), c.rr(-0.5, 0.3), c.rr(380, 520))]), [0.92, (c) => { c.boom(0, 0, 6, 2.2, 4.5); c.wave(130); c.throw({ fuse: [1, 1], blade: [2, 3], plate: [2, 3], chunk: [3, 4] }, 0, 0, 8); }], [1.5, (c) => c.boom(-10, 5, 6, 1, 1.2)]],
    flow: [[0, 0.92, (c) => c.every(55, () => c.airSmoke(0, 0, true))], burn(0.92, 2.6, 0, 0, 6, 22), burn(1, 2.6, -14, 6, 2, 13), column(1, 2.6, 0, 0, 10, 30)] },
  // Halcón: the engine dies, it autorotates down slowly; the rotor beats into the ground, shatters and throws the dirt up.
  hal: { dur: 2.8, char: 0, pose: () => ({}),
    at: [[0, (c) => { c.airBoom(-3, 0, 0.4); for (let i = 0; i < 6; i++) c.airSmoke(-3, 0, true); }], [1.5, (c) => { thud(c, 0, 0, 20); c.spark(0, 0, 3, 34, 340); c.sound('boom', 0.7, 1.2); }], [1.62, (c) => { c.throw({ blade: [3, 4], bent: [1, 2] }, 0, 0, 10); c.dirt(9, 9, 30); c.dirt(-8, -10, 30); }], [2.1, (c) => c.boom(0, 0, 7, 1.1, 1.5)]],
    flow: [[0, 1.5, (c) => c.every(32, () => c.airSmoke(-3, 0))], burn(2.1, 2.8, 0, 0, 6, 17), column(1.8, 2.8, 0, 0, 8, 21)] },
  // DIY helicopter: the home-made frame comes apart in the air - engine, tubes and tank rain down around what is left of it.
  dhe: { dur: 2.2, char: 0, pose: () => ({}),
    at: [[0.2, (c) => { c.airBoom(0, 0, 1.2); c.throw({ bent: [3, 4], chunk: [3, 4], plate: [1, 2], blade: [1, 2] }, 0, 0, c.alt() / FPM); }], [0.5, (c) => c.airBoom(2, -4, 0.6)], [0.85, (c) => { c.boom(0, 0, 4, 1, 1.5); thud(c, 0, 0, 14); }], [1.3, (c) => c.boom(8, -7, 3, 0.6, 0.6)]],
    flow: [[0.2, 0.85, (c) => c.every(40, () => c.airSmoke(0, 0, true))], burn(0.85, 2.2, 0, 0, 4, 13), burn(1.3, 2.2, 8, -7, 1, 9), column(0.9, 2.2, 0, 0, 6, 16)] },
  // Nordstar: engines on fire, a wing tears, it comes in flat and the bombs still aboard go off one after another along the crash.
  bmb: { dur: 4, char: 0, pose: () => ({}),
    at: [[0, (c) => c.airBoom(4, 18, 1.2)], [0.55, (c) => { c.airBoom(2, -16, 1.4); c.throw({ plate: [2, 3], bent: [2, 3] }, 2, -16, c.alt() / FPM); }], [1.6, (c) => { c.boom(0, 0, 6, 2.2, 5); c.wave(160); thud(c, 0, 0, 24); c.throw({ plate: [3, 4], bent: [3, 4], chunk: [3, 4] }, 0, 0, 8); }],
      ...[[2, 24, 0], [2.3, -20, 6], [2.6, 6, -26], [2.95, -30, -4], [3.3, 2, 24]].map(([t, f, s]) => [t, (c) => { c.boom(f, s, 4, 1.5, 2.5); c.spark(f, s, 4, 18, 300); }])],
    flow: [[0, 1.6, (c) => c.every(60, () => { c.airSmoke(4, 18, true); c.airSmoke(4, -18, false); })], burn(1.6, 4, 0, 0, 8, 28), burn(2.3, 4, -22, 6, 4, 16), burn(2.6, 4, 6, -26, 3, 15), column(1.7, 4, 0, 0, 12, 36)] },
};
DEATHS.bku = DEATHS.bik; // the Uzi biker of "Tauziehen" goes down like the Macheten-Biker
