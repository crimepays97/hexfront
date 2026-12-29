// hq-facade.mjs - depth on facades and roofs (public/hq-fx/facade-depth.js, effect "facade-depth" of the high-quality mode).
//   node test/hq-facade.mjs self           switch test: on/off/on, the full depth comes and goes, textures back to the count before, no errors
//   node test/hq-facade.mjs sign           which sign of the slopes makes the height agree with the colour pictures (the constants SX, SY of the module)
//   node test/hq-facade.mjs shots [out] [names]   before/after pictures 1600 x 900 (effect off, then on) of the VIEWS below; default out docs/packages/aaa-grafik/facade-depth
//   node test/hq-facade.mjs cost [name]    frame time (median, p95) in a view with the effect on and off
// Needs the dev server (BASE_URL, default http://127.0.0.1:8934). SECS: seconds per cost run (default 5).
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8934", mode = process.argv[2] ?? "self", SECS = Number(process.env.SECS ?? 5);
const OUT = process.argv[3] ?? "docs/packages/aaa-grafik/facade-depth", only = process.argv[4] ? process.argv[4].split(",") : null;
// the views (world-view.html query + camera)
const VIEWS = JSON.parse(process.env.VIEWS ?? "null") ?? {
  wall: { x: 5000, y: 1519, zoom: 14, yaw: 0.9, tilt: 0.15, sharp: 1 },
  brick: { x: 5000, y: 1519, zoom: 14, yaw: 2.4, tilt: 0.5, sharp: 1 },
  ground: { x: 5000, y: 1519, zoom: 14, yaw: 1.5, tilt: 0.1, sharp: 1 },
  street: { x: 5000, y: 1519, zoom: 8, yaw: 1.2, tilt: 0.35, sharp: 1 },
  overview: { x: 5300, y: 1600, zoom: 4, tilt: 0.9 },
};
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
const wait = (ms) => page.waitForTimeout(ms);
let fail = 0;
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const open = async (v = { x: 5000, y: 1519, zoom: 12 }) => { // a fresh page per view: the same state for the picture without and with the effect
  await page.goto(`${BASE}/world-view.html?n=${process.env.N ?? 0}&x=${v.x}&y=${v.y}&zoom=${v.zoom}${v.yaw !== undefined ? "&yaw=" + v.yaw : ""}${v.tilt !== undefined ? "&tilt=" + v.tilt : ""}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
};
await open();
const hqOn = async () => { await page.evaluate(async () => { window.__hf3d.R.setQuality({ hq: true }); await (await import("/hq-tex.js")).hqSet(true); }); await page.waitForFunction(() => window.__hqfx.list().includes("facade-depth"), null, { timeout: 30000 }); };
const built = () => page.evaluate(() => { const u = window.__hqfx.ctx(); return window.__hqfx.costs()["facade-depth"]; });
const waitBuilt = async () => { await page.waitForFunction(async () => { const r = await import("/relief.js"); return r.RELIEF.on; }, null, { timeout: 60000 }); await wait(600); };
const state = () => page.evaluate(async () => { const hq = await import("/hq-tex.js"), { renderer } = window.__hf3d; const { RELIEF } = await import("/relief.js"); return { ext: RELIEF.on && RELIEF.u.uHqStep.value.x === 1, key: hq.hqExt.key, textures: renderer.info.memory.textures, programsFd: renderer.info.programs.filter((p) => /\|fd/.test(p.cacheKey)).length, on: hq.hqReady() }; });
const sharpen = (v) => page.evaluate((sharp) => { window.__hqfx.enable("dof", false); window.__hqfx.enable("lens", false); if (sharp) window.__hqfx.ctx().anchors.tilt.uniforms.uAmt.value = 0; }, !!v.sharp); // the tilt shift and the depth of field blur the walls: for the close pictures they are off, in both pictures
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };

if (mode === "sign") {
  await hqOn(); await waitBuilt();
  const r = await page.evaluate(async () => {
    const hq = await import("/hq-tex.js"), fd = await import("/hq-fx/facade-depth.js"), wm = await import("/world-mats.js");
    const Nd = hq.hqUniforms.tHqN.value.image.data, Cd = hq.hqUniforms.tHqC.value.image.data, N = 512, out = {};
    for (const name of ["white_sandstone_bricks_03", "mixed_brick_wall", "cobblestone_floor_08", "clay_roof_tiles_02", "large_sandstone_blocks"]) {
      const l = wm.TEX.indexOf(name), res = {};
      for (const [sx, sy] of [[-1, 1], [-1, -1], [1, 1], [1, -1]]) {
        const h = fd.heightFromNormals(Nd, l * N * N * 4, new Uint8Array(N * N), sx, sy); let mh = 0, mc = 0; const lum = new Float32Array(N * N);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = l * 1024 * 1024 * 4 + ((y * 2) * 1024 + x * 2) * 4; lum[y * N + x] = Cd[o] + Cd[o + 1] + Cd[o + 2]; mh += h[y * N + x]; mc += lum[y * N + x]; }
        mh /= N * N; mc /= N * N; let a = 0, b = 0, c = 0; for (let i = 0; i < N * N; i++) { const dh = h[i] - mh, dc = lum[i] - mc; a += dh * dc; b += dh * dh; c += dc * dc; }
        res[sx + "," + sy] = +(a / Math.sqrt(b * c)).toFixed(3);
      }
      out[name] = res;
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
} else if (mode === "self") {
  const s0 = await state(); check("normal mode: not the full depth of the high-quality mode", !s0.ext, s0); // since V730 the normal mode has a lighter depth of its own (relief.js)
  await hqOn(); await waitBuilt(); await wait(800);
  const s1 = await state(); check("on: extension on, programs carry it", s1.ext && s1.programsFd > 0, s1);
  await page.evaluate(() => window.__hqfx.enable("facade-depth", false)); await wait(1200);
  const s2 = await state(); check("effect off alone: flat, the height texture stays for the next time", !s2.ext && s2.textures === s1.textures, s2); // programs of parts that are out of view stay until they are drawn again: not counted
  await page.evaluate(() => window.__hqfx.enable("facade-depth", true)); await waitBuilt(); await wait(800);
  const s3 = await state(); check("effect on again: back as before", s3.ext && s3.textures === s1.textures, s3);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1500);
  const s4 = await state(); check("mode off: extension gone, textures as in the normal mode", !s4.ext && !s4.on && s4.textures === s0.textures, s4);
  await hqOn(); await waitBuilt(); await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1500);
  const s5 = await state(); check("on and off again: same textures as after the first off", !s5.ext && s5.textures === s4.textures, s5);
} else if (mode === "shots") {
  mkdirSync(OUT, { recursive: true });
  for (const [name, v] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue;
    await open(v); await hqOn(); await waitBuilt(); await sharpen(v); await wait(1500);
    await page.evaluate(() => window.__hqfx.enable("facade-depth", false)); await wait(1200); await save(`${OUT}/${name}-off.jpg`);
    await page.evaluate(() => window.__hqfx.enable("facade-depth", true)); await waitBuilt(); await wait(1000); await save(`${OUT}/${name}-on.jpg`);
    console.log("saved", name);
  }
} else if (mode === "cost") {
  const run = async () => { await wait(800); await page.evaluate(() => window.__reset()); await wait(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
  for (const [name, v] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue;
    await open(v); await hqOn(); await waitBuilt(); await sharpen(v); const on = await run();
    await page.evaluate(() => window.__hqfx.enable("facade-depth", false)); const off = await run();
    await page.evaluate(() => window.__hqfx.enable("facade-depth", true)); await waitBuilt();
    console.log(name.padEnd(10), "on median", on[0], "p95", on[1], "| off median", off[0], "p95", off[1], "| cost median", +(on[0] - off[0]).toFixed(2), "ms");
  }
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(fail || errors.length ? 1 : 0);
