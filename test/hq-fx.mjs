// hq-fx.mjs - the registry of the picture effects of the high-quality mode (public/hq-fx/index.js) and the cost of each effect.
//   node test/hq-fx.mjs                 self test: a probe effect goes on and off with the mode, its pass sits at its slot, the light pool
//                                       comes and goes, nothing is left behind (passes, lights, shader programs)
//   node test/hq-fx.mjs cost [names]    frame time (median, p95 in ms) with all effects on, and with each one switched off in turn:
//                                       the difference is what that effect costs. 1600 x 900, frame limit off.
// Needs the dev server. Env: BASE_URL (default http://127.0.0.1:8898), N (units, default 60), SECS (per run, default 5),
// VIEW (query of world-view.html, default x=5300&y=1600&zoom=6), SKIN (desert | holo).
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8898", mode = process.argv[2] ?? "self";
const N = process.env.N ?? "60", SECS = Number(process.env.SECS ?? 5), VIEW = process.env.VIEW ?? "x=5300&y=1600&zoom=6";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
if (process.env.SKIN) await ctx.addInitScript((s) => localStorage.setItem("wf_skin", s), process.env.SKIN);
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
await page.goto(`${BASE}/world-view.html?n=${N}&${VIEW}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const wait = (ms) => page.waitForTimeout(ms);
let fail = 0;
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };

if (mode === "self") {
  const snap = () => page.evaluate(() => { const { renderer, ZG } = window.__hf3d; let lights = 0; ZG.traverse((o) => { if (o.isPointLight && o.userData.hqfx) lights++; }); return { passes: window.__hqfx.order(), lights, programs: renderer.info.programs.length, probe: window.__probe }; });
  await page.evaluate(async () => {
    const { register } = await import("/hq-fx/index.js"), THREE = await import("three"), { ShaderPass } = await import("three/addons/postprocessing/ShaderPass.js");
    window.__probe = { init: 0, update: 0, dispose: 0 };
    const copy = { uniforms: { tDiffuse: { value: null } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tDiffuse, vUv); }" };
    register("probe", { init(c) { window.__probe.init++; const pass = new ShaderPass(copy); c.post.add("grade", pass); const early = new ShaderPass(copy); c.post.add("heat", early); const last = new ShaderPass(copy); c.post.add("final", last); return { pass, early, last, p: new THREE.Vector3(0, 1, 0) }; },
      update(s) { window.__probe.update++; }, dispose(s, c) { window.__probe.dispose++; c.post.remove(s.pass); c.post.remove(s.early); c.post.remove(s.last); } });
  });
  const a = await snap(); check("off at the start: no pooled lights, probe asleep", a.lights === 0 && a.probe.init === 0, a);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: true })); await wait(1500);
  // the self-test checks the frame alone: the real effects (all.js) take the same slots and hold the depth pass, so they sleep here
  await page.waitForFunction(() => window.__hqfx.list().length > 1, null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => { for (const n of window.__hqfx.list()) if (n !== "probe") window.__hqfx.enable(n, false); }); await wait(500);
  await page.waitForFunction(() => window.__probe.update > 5, null, { timeout: 30000 }).catch(() => {}); // the first frames of the mode compile its shaders
  const b = await snap();
  check("on: probe built once and updated", b.probe.init === 1 && b.probe.update > 5, b.probe);
  check("on: light pool is there", b.lights === 8, b.lights);
  const o = b.passes, ih = o.indexOf("heat"), ib = o.indexOf("bloom"), it = o.indexOf("tilt"), ig = o.indexOf("grade");
  check("on: order heat < bloom < tilt < grade < output < final", ih > 0 && ih < ib && ib < it && it < ig && ig === o.length - 3 && o[o.length - 2] === "output" && o[o.length - 1] === "final", o);
  const dep = await page.evaluate(async () => { const c = window.__hqfx.ctx(), d = c.depth.acquire(); await new Promise((r) => setTimeout(r, 400)); const { renderer, composer } = c; const buf = new Float32Array(8); const tgt = d.target; renderer.readRenderTargetPixels(tgt, tgt.width >> 1, tgt.height >> 1, 1, 1, buf); renderer.readRenderTargetPixels(tgt, tgt.width >> 1, tgt.height - 2, 1, 1, buf.subarray(4)); const o = { order: window.__hqfx.order(), mid: buf[0], top: buf[4], far: d.far, has: !!d.texture }; d.release(); await new Promise((r) => setTimeout(r, 200)); o.after = window.__hqfx.order(); o.left = !!composer.renderTarget1.depthTexture; return o; });
  check("depth: a pass right behind the scene, plausible distances, gone after release", dep.has && dep.order[1] === "depth" && dep.mid > 0.5 && dep.mid < dep.far && !dep.after.includes("depth") && !dep.left, dep);
  await page.evaluate(() => window.__hqfx.enable("probe", false)); await wait(300);
  const c = await snap(); check("one effect off while the mode stays on", c.probe.dispose === 1 && !c.passes.includes("grade") && c.lights === 8, c.passes);
  await page.evaluate(() => window.__hqfx.enable("probe", true)); await wait(300);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1500);
  const d = await snap();
  check("off: probe freed, passes and lights gone", d.probe.dispose === 2 && d.lights === 0 && d.passes.length === a.passes.length, d);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: true })); await wait(1500);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1500);
  const e = await snap(); check("on and off again: same number of passes, no lights", e.lights === 0 && e.passes.length === a.passes.length && e.probe.init === 3, e.probe);
} else {
  await page.evaluate(async () => { window.__hf3d.R.setQuality({ hq: true }); await (await import("/hq-tex.js")).hqSet(true); });
  await wait(4000);
  const names = process.argv[3] ? process.argv[3].split(",") : await page.evaluate(() => Object.entries(window.__hqfx.costs()).filter(([, v]) => v.live).map(([k]) => k));
  const run = async () => { await wait(800); await page.evaluate(() => window.__reset()); await wait(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
  const all = await run(); console.log("all on".padEnd(16), "median", all[0], "p95", all[1]);
  for (const n of names) {
    await page.evaluate((n) => window.__hqfx.enable(n, false), n); const r = await run(); await page.evaluate((n) => window.__hqfx.enable(n, true), n);
    console.log(("without " + n).padEnd(16), "median", r[0], "p95", r[1], "  cost median", +(all[0] - r[0]).toFixed(2), "ms");
  }
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(500);
  const off = await run(); console.log("mode off".padEnd(16), "median", off[0], "p95", off[1]);
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(fail || errors.length ? 1 : 0);
