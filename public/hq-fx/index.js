// hq-fx/index.js - the registry of the picture effects of the high-quality mode (docs/packages/aaa-grafik.md).
// One module per effect under public/hq-fx/; each registers itself here and is switched as a whole with HQ.on (R.setQuality in
// render3d.js). Looks only: nothing in here is read by the simulation, nothing uses Math.random for anything the rules see.
// While the mode is off no effect holds a render target, a texture, a light or a pass: the normal and the performance mode pay nothing.
//
//   register(name, { init(ctx), update(state, frame), dispose(state, ctx), cost, slot, skins })
//       init     builds the effect (passes, meshes, lights) and returns its state; called when the mode goes on
//       update   once per frame, before the picture is drawn; frame = { st, now, dt, t, skin }
//       dispose  frees everything init made; called when the mode goes off or the effect is switched off
//       cost     the measured frame time in ms (written here by hand from test/hq-fx-cost.mjs), shown by hqFxCosts()
//       skins    ['desert'] | ['holo'] | both (default): the effect is only alive in these looks
//   ctx.post.add(slot, pass) / ctx.post.remove(pass)   a pass of the composer at its place in ORDER (below)
//   ctx.depth.acquire() / .release()                   the depth of the scene as a texture for passes (see makeDepth below)
//   ctx.lights.claim(...)                              a share of the common light budget (budget.js)
//   hqFxEnable(name, on)                               one effect on or off while the game runs (kept in wf_hqfx_off)
//   window.__hqfx                                      the same for the console and the tests
import { createLightBudget } from './budget.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** The order of the passes between the picture of the scene and the output. 'bloom' and 'tilt' are the two passes render3d.js owns. */
export const ORDER = ['depth', 'ao', 'heat', 'rays', 'dof', 'bloom', 'tilt', 'lens', 'grade', 'aa', 'output', 'final'];
// 'output' is the OutputPass of render3d.js (tone mapping, sRGB). Everything before it works on linear light that may exceed 1; 'final' comes
// after it and sees the picture as the screen shows it (0..1, sRGB) - the place for anti-aliasing and sharpening that need display values.

const FX = new Map(); // name -> { def, state, live, off, cpu, n }
let ctx = null, on = false, skinNow = null, loaded = false;
const slots = new Map(); // pass -> slot
const store = { get() { try { return JSON.parse(localStorage.getItem('wf_hqfx_off') || '[]'); } catch { return []; } }, set(v) { try { localStorage.setItem('wf_hqfx_off', JSON.stringify(v)); } catch { /* private mode */ } } };

export function register(name, def) {
  if (FX.has(name)) throw new Error('hq-fx: ' + name + ' is registered twice');
  const e = { def, state: null, live: false, off: store.get().includes(name), cpu: 0, n: 0 };
  FX.set(name, e);
  if (on && ctx) wake(name, e);
}

const fits = (e) => !e.def.skins || e.def.skins.includes(skinNow);
function wake(name, e) {
  if (e.live || e.off || !fits(e)) return;
  try { e.state = e.def.init ? e.def.init(ctx) : null; e.live = true; } catch (err) { console.error('hq-fx ' + name + ' init', err); e.off = true; } // a broken effect never takes the picture down
}
function sleep(name, e) {
  if (!e.live) return;
  try { e.def.dispose && e.def.dispose(e.state, ctx); } catch (err) { console.error('hq-fx ' + name + ' dispose', err); }
  e.state = null; e.live = false;
}

const post = {
  /** Puts a pass at its slot: after every pass of an earlier slot, before every pass of a later one. */
  add(slot, pass) {
    const at = ORDER.indexOf(slot); if (at < 0) throw new Error('hq-fx: unknown slot ' + slot);
    const P = ctx.composer.passes; let i = 1; // 0 is the picture of the scene
    for (let k = 1; k < P.length; k++) { const s = slots.get(P[k]); if (s !== undefined && ORDER.indexOf(s) <= at) i = k + 1; else if (s === undefined && k < P.length - 1 && i === k) i = k + 1; } // passes without a slot at the front (the NaN scrub) stay in front
    slots.set(pass, slot); ctx.composer.insertPass(pass, i);
  },
  remove(pass) { if (!slots.has(pass)) return; slots.delete(pass); ctx.composer.removePass(pass); pass.dispose && pass.dispose(); },
};

/** The depth of the scene for passes (depth of field, light shafts, heat haze, soft particles). Shared and counted: the first acquire()
 * gives both targets of the composer a depth texture and puts a small pass right behind the picture of the scene, which writes the
 * distance from the camera in world units into depth.texture (one float per pixel, .r); the last release() takes all of it away again.
 * A pass reads it with texture2D(tDepth, vUv).r; depth.near / depth.far are the camera's planes. The sky reads as depth.far. */
function makeDepth() {
  const T = ctx.THREE; let refs = 0, pass = null;
  const api = { texture: null, get near() { return ctx.camera.near; }, get far() { return ctx.camera.far; },
    acquire() { if (refs++ === 0) build(); return api; },
    release() { if (refs > 0 && --refs === 0) free(); } };
  function build() {
    const c = ctx.composer;
    for (const t of [c.renderTarget1, c.renderTarget2]) { t.depthTexture = new T.DepthTexture(t.width, t.height); t.depthTexture.type = T.UnsignedIntType; t.dispose(); }
    const target = new T.WebGLRenderTarget(1, 1, { format: T.RedFormat, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    const mat = new T.ShaderMaterial({ uniforms: { tDepth: { value: null }, uNear: { value: 0.3 }, uFar: { value: 100 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: '#include <packing>\nuniform sampler2D tDepth; uniform float uNear; uniform float uFar; varying vec2 vUv; void main(){ float d = texture2D(tDepth, vUv).x; gl_FragColor = vec4(d >= 1.0 ? uFar : -perspectiveDepthToViewZ(d, uNear, uFar), 0.0, 0.0, 1.0); }' });
    const quad = new FullScreenQuad(mat);
    pass = new Pass(); pass.needsSwap = false;
    pass.setSize = (w, h) => target.setSize(w, h);
    pass.render = (renderer, writeBuffer, readBuffer) => { if (!readBuffer.depthTexture) return; mat.uniforms.tDepth.value = readBuffer.depthTexture; mat.uniforms.uNear.value = ctx.camera.near; mat.uniforms.uFar.value = ctx.camera.far; renderer.setRenderTarget(target); quad.render(renderer); };
    pass.dispose = () => { target.dispose(); mat.dispose(); quad.dispose(); };
    api.texture = target.texture; api.target = target; slots.set(pass, 'depth'); c.insertPass(pass, 1); // right behind the picture of the scene: the next pass already writes over that depth
  }
  function free() {
    const c = ctx.composer; slots.delete(pass); c.removePass(pass); pass.dispose(); pass = null; api.texture = null; api.target = null;
    for (const t of [c.renderTarget1, c.renderTarget2]) { if (t.depthTexture) { t.depthTexture.dispose(); t.depthTexture = null; t.dispose(); } }
  }
  return api;
}

/** Called once by render3d.js: what the effects may touch. anchors: { bloom, tilt, ao } passes that already sit in the composer. */
export function hqFxAttach(c) {
  ctx = c; ctx.post = post; ctx.depth = makeDepth(); ctx.lights = createLightBudget(c.THREE, c.lightParent);
  for (const [slot, pass] of Object.entries(c.anchors || {})) if (pass) slots.set(pass, slot);
  slots.set(c.composer.passes[c.composer.passes.length - 1], 'output');
  window.__hqfx = { ctx: () => ctx, enable: hqFxEnable, costs: hqFxCosts, list: () => [...FX.keys()], on: () => on, order: () => ctx.composer.passes.map((p) => slots.get(p) || p.constructor.name), lights: () => ctx.lights.stats() };
}

/** The mode goes on or off (R.setQuality). */
export function hqFxSet(v) {
  if (!ctx || v === on) return;
  on = v; skinNow = ctx.skin();
  if (on && !loaded) { loaded = true; import('./all.js').catch((err) => console.error('hq-fx modules', err)); } // the modules come with the first use of the mode; each wakes as it registers
  if (on) { ctx.lights.start(); for (const [n, e] of FX) wake(n, e); } else { for (const [n, e] of FX) sleep(n, e); ctx.lights.stop(); }
}

/** One frame, before the composer draws. */
export function hqFxFrame(st, now, dt, t) {
  if (!on) return;
  const skin = ctx.skin();
  if (skin !== skinNow) { skinNow = skin; for (const [n, e] of FX) { if (e.live && !fits(e)) sleep(n, e); else wake(n, e); } } // the look changed: effects of the other look go, those of this one come
  const frame = { st, now, dt, t, skin };
  for (const [n, e] of FX) {
    if (!e.live || !e.def.update) continue;
    const a = performance.now();
    try { e.def.update(e.state, frame); } catch (err) { console.error('hq-fx ' + n + ' update', err); sleep(n, e); e.off = true; }
    e.cpu += performance.now() - a; e.n++;
  }
  ctx.lights.flush(dt);
}

/** One effect on or off while the game runs; remembered. */
export function hqFxEnable(name, v) {
  const e = FX.get(name); if (!e) return false;
  e.off = !v; store.set([...FX].filter(([, x]) => x.off).map(([n]) => n));
  if (on && ctx) { if (v) wake(name, e); else sleep(name, e); }
  return true;
}

/** Per effect: alive, the measured cost of its module (ms per frame, from the cost script) and the time its update took on this machine. */
export function hqFxCosts() {
  const o = {};
  for (const [n, e] of FX) o[n] = { live: e.live, off: e.off, cost: e.def.cost ?? null, updateMs: e.n ? +(e.cpu / e.n).toFixed(3) : 0 };
  return o;
}
