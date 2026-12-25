// hq-fx/lamps.js - point 18: small warm islands of light at lanterns, fires, burning wrecks and windows (docs/packages/aaa-grafik.md).
// Every source is a claim on the shared light budget (budget.js, 8 lights for all effects, the strongest win; the muzzle and explosion lights of
// dyn-light.js compete in the same pool, and an explosion beats a lantern because its claim is far stronger). The number of lights never changes:
// a source that loses its place fades out (strength 0), nothing is added or hidden, so no shader is recompiled.
// Where the sources are comes from data that exist anyway, nothing is drawn by chance: the lanterns, fire pits and ovens from the list of the
// decoration of the town (city3d.js decoLayout, the same list the rules use for obstacles), the wrecks and the Molotov fires from the state of
// the frame, one window per house from its box and a hash of its index. Looks only; the flicker comes from a hash of the source and the time.
// By day (AI's choice, Ben has not confirmed it): lanterns and windows glow faintly with a low priority, fires and burning wrecks strongly.
import { register } from './index.js';
import { MAP } from '../map-theme.js';
import { decoLayout } from '../city3d.js';
import { HAS_WRECK } from '../models3d.js';

const hash = (n) => { let h = (n ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
// kind -> [colour, strength (candela, point light with square falloff and no stronger than at 10 field units; the sun adds about 4 to a surface in light, about 1 in shade), reach in world units (1 = 100 field units
// = about 5 m), priority, height in field units, flicker]. By day (the only time there is): a lantern is a faint warm breath, a window gives nothing,
// a fire or a burning wreck glows clearly but only a few metres around it (Ben's acceptance 18.12.2026: houses were burnt out orange by the first values).
const KIND = {
  lantern: [0xffd9a0, 0.04, 0.4, 0.55, 62, 0.06],
  window: [0xffb55e, 0.012, 0.3, 0.35, 0, 0.03],
  fire: [0xff9a3a, 0.1, 0.9, 3.0, 50, 0.22],
  wreck: [0xff7d2a, 0.09, 1.1, 4.0, 26, 0.3],
};
const DIM = { lantern: 0.07, window: 0.03 };
const WINDOWS = false; // windows by day: a light just outside a wall at a random place only burns a spot into the plaster (accepted: off; their places stay for a night mode)
const FIRE_KINDS = new Set(['firePit', 'clayOven']);
// A point light has a 1/d^2 fall-off: next to a wall (a fire pit 20 units from a house, measured 18.12.2026: +25 of 255 in red on the whole wall of a house at
// the picture edge although the strength was only 0.03) it paints the wall orange. So every source is dimmed by the cube of its distance to the nearest
// house wall (field units) below WALL: the light on the wall itself never gets stronger than a source at WALL units would give it, the ground keeps its glow.
const WALL = 100;
const wallScale = (city, x, y) => { let d = 1e9; for (const c of city) { if (c.dead) continue; const dx = Math.max(Math.abs(x - c.x) - c.hw, 0), dy = Math.max(Math.abs(y - c.y) - c.hh, 0); d = Math.min(d, Math.hypot(dx, dy)); } return Math.min(1, (d / WALL) ** 3); };
const SEE = 11; // world units around the point the camera looks at: sources farther away are not asked at all (cheap and nothing to see)

export function windowSpots(city) { // one window per house, on a wall chosen by a hash of the house's place in the list: [{ x, y, z }] in field units
  const out = [];
  city.forEach((c, i) => {
    if (c.dead) return;
    const r = hash(i * 31 + 7), side = Math.floor(hash(i * 17 + 3) * 4), f = (hash(i * 13 + 5) - 0.5) * 1.3, floor = Math.floor(hash(i * 29 + 1) * Math.max(1, (c.fl || 0) + 1));
    const z = 1.15 * (2 + floor * 58 * MAP.lift + 26), out0 = 7;
    const x = side < 2 ? c.x + f * c.hw : c.x + (side === 2 ? 1 : -1) * (c.hw + out0), y = side < 2 ? c.y + (side === 0 ? 1 : -1) * (c.hh + out0) : c.y + f * c.hh;
    out.push({ x, y, z, seed: i * 7 + Math.floor(r * 1000), i });
  });
  return out;
}

register('lamps', {
  skins: ['desert'],
  cost: 1.4, // ms per frame, node test/hq-fx.mjs cost <name>, 1600x900, 18.12.2026, under load of 7 parallel agents (the main session re-measures)
  init(ctx) {
    const T = ctx.THREE, col = {}; for (const k in KIND) col[k] = new T.Color(KIND[k][0]).multiplyScalar(DIM[k] ?? 1); // the budget ignores claims under 0.01: a faint light is claimed with a darker colour
    return { ctx, col, city: null, srcs: [], focus: new ctx.THREE.Vector3(), dir: new ctx.THREE.Vector3(), p: new ctx.THREE.Vector3(), keys: new WeakMap(), n: 0 };
  },
  update(st, frame) {
    const { ctx } = st, L = ctx.lights, now = frame.now, S = frame.st || {};
    if (S.city && S.city !== st.city) { // a new town: its lanterns, fires and one window per house
      st.city = S.city; st.srcs = [];
      (S.city.deco ?? decoLayout(S.city)).forEach((d, n) => { // a map of the editor brings its own scenery (mapCity in map-data.js); the layout of the match town would light fires on bare sand there
        const k = d.kind === 'lantern' ? 'lantern' : FIRE_KINDS.has(d.kind) ? 'fire' : null; if (!k) return;
        st.srcs.push({ key: 'l' + n, kind: k, seed: n * 13 + 5, w: ctx.f2w(d.x, d.y, KIND[k][4]), house: -1, wall: wallScale(S.city, d.x, d.y) });
      });
      if (WINDOWS) windowSpots(S.city).forEach((s) => st.srcs.push({ key: 'w' + s.i, kind: 'window', seed: s.seed, w: ctx.f2w(s.x, s.y, s.z), house: s.i }));
    }
    // where the camera looks on the ground
    const cam = ctx.camera; cam.getWorldDirection(st.dir);
    if (st.dir.y > -0.05) return; // looking at the sky: no ground in view
    const tt = -cam.position.y / st.dir.y; st.focus.copy(cam.position).addScaledVector(st.dir, Math.min(tt, 60));
    const near = (w) => { const dx = w.x - st.focus.x, dz = w.z - st.focus.z; return Math.sqrt(dx * dx + dz * dz); };
    const ask = (key, w, kd, seed, scale = 1) => {
      const d = near(w); if (d > SEE) return;
      const t = now / 1000, k = KIND[kd], fl = 1 + k[5] * (Math.sin(t * 9 + hash(seed) * 6.28) * 0.6 + Math.sin(t * 23 + hash(seed + 1) * 6.28) * 0.4);
      L.claim(key, w, st.col[kd], k[1] * fl * scale, k[2], k[3] / (1 + d / 5));
    };
    for (const s of st.srcs) { if (s.kind === 'window' && S.city[s.house] && S.city[s.house].dead) continue; ask(s.key, s.w, s.kind, s.seed, s.wall ?? 1); }
    for (const w of S.WR || []) { // burning wrecks (the fire of a vehicle that is still burning); wrecks without fire only smoulder: no light
      if (!w.fire || !HAS_WRECK[w.kind]) continue;
      let lk = st.keys.get(w); if (!lk) st.keys.set(w, lk = { key: 'wr' + st.n++, w: ctx.f2w(w.x, w.y, KIND.wreck[4]), seed: Math.round(w.x * 3 + w.y * 5), wall: S.city ? wallScale(S.city, w.x, w.y) : 1 });
      ask(lk.key, lk.w, 'wreck', lk.seed, lk.wall);
    }
    for (const f of S.fires || []) { // the Molotov fires on the ground
      let lk = st.keys.get(f); if (!lk) st.keys.set(f, lk = { key: 'mf' + st.n++, w: ctx.f2w(f.x, f.y, KIND.fire[4]), seed: Math.round(f.x * 3 + f.y * 5), wall: S.city ? wallScale(S.city, f.x, f.y) : 1 });
      ask(lk.key, lk.w, 'fire', lk.seed, Math.min(1.6, 0.6 + f.r / 150) * lk.wall);
    }
  },
  dispose(st) { st.srcs = []; st.city = null; /* the lights are the pool's: with no claims they fade out, the pool itself goes with the mode */ },
});
