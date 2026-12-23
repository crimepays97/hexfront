// wreck-fall.js - a helicopter that is shot down does not lie on the ground at once: its burning hull drops from flight
// height, spinning round its mast and rolling over, trails smoke, hits, bounces once and settles (looks only; the simulation
// has removed the unit at the tick of its death). Everything follows from the tick of the death: both browsers show the same.
//   fallWrecks(decals, tick, PT, dt, WS)  decals: the map of render3d.js (wreck -> group; the hull carries userData.fall = wreck)
import { DT } from './sim.js';

export const AIR = { dro: 62, dhe: 62, vos: 62, hal: 62, bmb: 62 }; // flight height in field units, as drawn in render3d.js
const DROP = 0.95, BOUNCE = 0.3; // seconds of the fall and of the one bounce after it
const frac = (v) => v - Math.floor(v);

export function fallWrecks(decals, tick, PT, dt, WS, extra = 0, plane = 0) { // plane: the height a plane flies at (they fly higher than helicopters) // extra: how much higher than the minimum the aircraft fly now (field units; they always stay above the highest house)
  for (const [w, g] of decals) {
    const h = plane && w.kind === 'bmb' ? plane : AIR[w.kind] + extra; if (!AIR[w.kind] || w.nuke) continue; // a wreck flung by the atom bomb has its own flight (render3d.js)
    const body = g.children[1]; if (!body || body.userData.fall !== w) continue;
    const age = (tick - w.t) * DT, st = body.userData;
    if (st.y0 === undefined) { st.y0 = body.position.y; st.ry = body.rotation.y; }
    if (age >= DROP + BOUNCE) { if (!st.done) { st.done = true; body.position.y = st.y0; body.rotation.set(0, st.ry, 0); for (const c of body.children) c.visible = true; } continue; }
    st.done = false;
    for (let i = 1; i < body.children.length; i++) body.children[i].visible = age >= DROP; // the torn-off plates of the wreck lie on the ground only after the hit
    const seed = frac(w.x * 0.731 + w.y * 0.317), dir = seed < 0.5 ? -1 : 1;
    if (age < DROP) {
      const q = Math.max(0, age) / DROP;
      body.position.y = st.y0 + h * WS * (1 - q * q); // it falls faster and faster
      body.rotation.set((1 - q) * 0.5 * dir, st.ry + dir * (1 - q) * (1 - q) * 7.5, (1 - q) * -0.35); // the tail swings round, the nose drops; it comes down in the pose of the wreck
      if (PT && PT.length < 540 && frac(age * 31 + seed) < dt * 40) PT.push({ x: w.x + (frac(age * 77) - 0.5) * 16, y: w.y + (frac(age * 53) - 0.5) * 16, vx: (frac(age * 19) - 0.5) * 20, vy: -6, h: h * (1 - q * q) + 8, vh: 18, l: 1.3, m: 1.3, s: 16 + 10 * frac(age * 7), c: '40,38,36' }); // smoke trail
    } else {
      const q = (age - DROP) / BOUNCE;
      body.position.y = st.y0 + 5 * WS * 4 * q * (1 - q);
      body.rotation.set(0, st.ry, 0.12 * dir * (1 - q) * Math.sin(q * Math.PI));
      if (PT && !st.hit && PT.length < 540) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; PT.push({ x: w.x, y: w.y, vx: Math.cos(a) * (50 + 40 * frac(i * 0.37 + seed)), vy: Math.sin(a) * (50 + 40 * frac(i * 0.61 + seed)), h: 4, vh: 10 + 20 * frac(i * 0.83), l: 1.4, m: 1.4, s: 26, c: i % 2 ? '201,176,135' : '120,104,84' }); } // dust ring where it hits
      st.hit = true;
    }
  }
}
