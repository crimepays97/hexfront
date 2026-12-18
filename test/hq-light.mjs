// hq-light.mjs - pictures and counts for the light effects of the high-quality mode (public/hq-fx/dyn-light.js point 6, lamps.js point 18).
//   node test/hq-light.mjs shots [scene,scene]   before/after pictures (effect off / on) of each scene at the moment of the flash and later
//   node test/hq-light.mjs lum [scene]           mean brightness of a crop, effect off / on (numbers instead of pictures)
//   node test/hq-light.mjs count                 how many pooled lights are granted in a busy fight (window.__hqfx.lights()), must stay <= MAX
// Needs the dev server. Env: BASE_URL (default http://127.0.0.1:8905), OUT (default docs/packages/aaa-grafik).
// The clock of the page is replaced by a manual one (performance.now and the time stamp of requestAnimationFrame), so "at the moment of
// the flash" and "150 ms later" are exact: the page stands still while the picture is taken and moves on in steps of one frame.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8905", OUT = process.env.OUT ?? "docs/packages/aaa-grafik", mode = process.argv[2] ?? "shots";
const only = process.argv[3] ? process.argv[3].split(",") : null;

// field points: units are put by hand next to the east face of the house at (4929, 3398), which lies in the shade of the desert sun.
// each scene: camera view, units to put (type, weapon, x, y, angle), what happens, the effect that is switched, frames to take (60 per second)
export const SCENES = {
  muzzle: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 14, yaw: 0.35, tilt: 0.38 }, units: [["sol", "ak", 5062, 3340, 0], ["sol", "ak", 5075, 3375, 0], ["sol", "uzi", 5058, 3410, 0], ["sol", "ak", 5072, 3445, 0], ["sol", "ak", 5085, 3360, 0]], act: "fireAll", frames: [1, 3, 9] },
  tank: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 11, yaw: 0.5, tilt: 0.4 }, units: [["kol", undefined, 5075, 3398, 0]], act: "fireAll", frames: [1, 4, 9] },
  grenade: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 11, yaw: 0.4, tilt: 0.42 }, units: [["sol", "ak", 5110, 3440, 3.14], ["sol", "ak", 5090, 3350, 3.14]], act: "nade:5070:3398", frames: [1, 9, 30] },
  bomb: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 9, yaw: 0.4, tilt: 0.45 }, units: [["sol", "ak", 5160, 3460, 3.14], ["sol", "ak", 5140, 3340, 3.14]], act: "bomb:5090:3398", frames: [1, 9, 40] },
  javelin: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 10, yaw: 0.4, tilt: 0.42 }, units: [["sol", "ak", 5150, 3470, 3.14]], act: "javhit:5075:3398", frames: [1, 9, 40] },
  // point 18 (lamps.js): the avenue of the town has a lantern every 230 units; a burning vehicle wreck stands in the lane
  lantern: { fx: "lamps", view: { x: 5700, y: 3225, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "none", frames: [20] },
  wreck: { fx: "lamps", view: { x: 5700, y: 3225, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "wreck:5700:3225", frames: [20, 90] },
  fire: { fx: "lamps", view: { x: 4361, y: 2980, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "none", frames: [20] },
};

const clockScript = () => {
  window.__clk = { t: 0, manual: false };
  const real = performance.now.bind(performance); performance.now = () => (window.__clk.manual ? window.__clk.t : real());
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((ts) => cb(window.__clk.manual ? window.__clk.t : ts));
};

async function open(browser, n = 24) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }); await ctx.addInitScript(clockScript);
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
  await page.goto(`${BASE}/world-view.html?n=${n}&x=5075&y=3398&zoom=10&hq=1`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  await page.waitForTimeout(3000); // the shaders of the mode compile on the first frames
  await page.evaluate(() => { window.__clk.t = performance.now(); window.__clk.manual = true; });
  page.errors = errors; return page;
}
const step = (page, frames) => page.evaluate(async (k) => { for (let i = 0; i < k; i++) { window.__clk.t += 1000 / 60; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); } }, frames);

async function stage(page, sc) {
  await page.evaluate(({ view, units }) => {
    const us = [...window.__hqfx.ctx().units().keys()]; const used = new Set();
    const take = (t, w) => { const u = us.find((q) => !used.has(q) && q.t === t && (w === undefined || q.w === w)) || us.find((q) => !used.has(q) && q.t === t); if (u) used.add(u); return u; };
    for (const q of us) q.walk = false;
    const place = [];
    for (const [t, w, x, y, a] of units) { const u = take(t, w); if (!u) continue; u.x = u.x0 = x; u.y = y; u.a = a; if (w) u.w = w; place.push(u); }
    for (const q of us) if (!used.has(q)) { q.x = q.x0 = -3000; q.y = -3000; }
    window.__stage = place; window.__WR = [];
  }, sc);
  await aim(page, sc.view);
}
// the camera looks at a point above the screen middle: move the focus until the wanted field point stands in the middle (two finite differences)
async function aim(page, v) {
  const at = async (fx, fy) => { await page.evaluate(({ v, fx, fy }) => window.__go({ ...v, x: fx, y: fy }), { v, fx, fy }); await step(page, 40); return page.evaluate(({ x, y }) => window.__hf3d.R.projC(x, y).slice(0, 2), v); };
  let fx = v.x, fy = v.y; const D = 100;
  for (let i = 0; i < 1; i++) {
    const p = await at(fx, fy), px = await at(fx + D, fy), py = await at(fx, fy + D);
    const a = (px[0] - p[0]) / D, b = (py[0] - p[0]) / D, c = (px[1] - p[1]) / D, d = (py[1] - p[1]) / D, ex = 800 - p[0], ey = 470 - p[1], det = a * d - b * c;
    if (Math.abs(det) < 1e-9) break; fx += (d * ex - b * ey) / det; fy += (-c * ex + a * ey) / det;
  }
  await at(fx, fy); await step(page, 20);
}

async function act(page, a) {
  await page.evaluate((a) => {
    const R = window.__hf3d.R, [k, x, y] = a.split(":"), X = +x, Y = +y, us = window.__stage || [];
    if (k === "fireAll") for (const u of us) { R.shot.ev({ k: "fire", u }); if (u.t === "kol") { const mx = u.x + Math.cos(u.a) * 70, my = u.y + Math.sin(u.a) * 70; R.shot.ev({ k: "muzzle", x: mx, y: my, z: 22, big: true, a: u.a, team: u.team }); R.flash(mx, my, 22, "#ffd9a0", 10, 0.09); } }
    else if (k === "nade") R.shot.ev({ k: "nade", x: X, y: Y, r: 150 });
    else if (k === "bomb") R.bomb.hit({ k: "bmbhit", x: X, y: Y, r1: 100, r2: 150, team: 0 });
    else if (k === "wreck") window.__WR = [{ x: X, y: Y, kind: "kol", fire: true, a: 0.5, team: 0 }];
    else if (k === "javhit") R.shot.ev({ k: "javhit", x: X, y: Y, z: 8 });
  }, a);
}

const shotOf = async (page, file) => { const png = await page.screenshot({ type: "png" }); await sharp(png).jpeg({ quality: 88 }).toFile(file); return png; };
const lumOf = async (png, box) => { const { data, info } = await sharp(png).extract(box).raw().toBuffer({ resolveWithObject: true }); let s = 0; for (let i = 0; i < data.length; i += info.channels) s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; return s / (data.length / info.channels); };

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let fail = 0; const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const names = (only || Object.keys(SCENES)).filter((n) => SCENES[n]);

if (mode === "shots" || mode === "lum") {
  const page = await open(browser);
  for (const name of names) {
    const sc = SCENES[name], dir = `${OUT}/${sc.fx === "lamps" ? "lamps" : "dyn-light"}`; mkdirSync(dir, { recursive: true });
    if (sc.fx === "lamps") { // the light of a lantern is steady: both pictures are taken from the same page at nearly the same moment (6 frames apart),
      // otherwise cloud shadows and the like drift between two runs and drown a difference of a few percent
      await page.evaluate(() => window.__hqfx.enable("lamps", true));
      await stage(page, sc); await step(page, 90); await act(page, sc.act);
      let done = 0;
      for (const f of sc.frames) {
        await step(page, f - done); done = f;
        const pair = {};
        for (const on of [true, false]) {
          await page.evaluate((on) => window.__hqfx.enable("lamps", on), on); await step(page, 6); done += 6;
          const file = `${dir}/${name}-${on ? "on" : "off"}-f${f}.jpg`, png = await shotOf(page, file); pair[on ? "on" : "off"] = png;
        }
        const box = { left: 400, top: 200, width: 800, height: 500 }, a = await lumOf(pair.off, box), b = await lumOf(pair.on, box);
        // the brightest local change: the 40 x 40 block that is brightest on the picture with the light on compared to the same block without it
        const A = await sharp(pair.off).raw().toBuffer({ resolveWithObject: true }), B = await sharp(pair.on).raw().toBuffer(); let peak = 0, wide = 0, nb = 0;
        for (let by = 0; by + 40 <= A.info.height; by += 40) for (let bx = 0; bx + 40 <= A.info.width; bx += 40) {
          let s0 = 0, s1 = 0; for (let y = by; y < by + 40; y++) for (let x = bx; x < bx + 40; x++) { const i = (y * A.info.width + x) * A.info.channels; s0 += A.data[i] + A.data[i + 1] + A.data[i + 2]; s1 += B[i] + B[i + 1] + B[i + 2]; }
          const rel = (s1 - s0) / Math.max(1, s0); peak = Math.max(peak, rel); wide += Math.max(0, rel); nb++;
        }
        console.log(name, `f${f}`, `mean ${a.toFixed(2)} -> ${b.toFixed(2)} (${(100 * (b / a - 1)).toFixed(1)} %)`, `brightest 40x40 block +${(100 * peak).toFixed(1)} %`, `mean of positive block changes +${(100 * wide / nb).toFixed(2)} %`);
        if (mode === "lum") check(`${name} f${f}: no 40x40 block more than 80 % brighter (the lamp head itself is allowed to glow)`, peak < 0.8 || name === "wreck", +peak.toFixed(3));
      }
      continue;
    }
    for (const on of [false, true]) {
      await page.evaluate(({ fx, on }) => { window.__hqfx.enable(fx, on); }, { fx: sc.fx, on });
      await stage(page, sc); await step(page, 90); // quiet before: old flashes and smoke are gone
      await act(page, sc.act);
      let done = 0; const lums = [];
      for (const f of sc.frames) {
        await step(page, f - done); done = f;
        const file = `${dir}/${name}-${on ? "on" : "off"}-f${f}.jpg`, png = await shotOf(page, file);
        lums.push([f, +(await lumOf(png, { left: 400, top: 200, width: 800, height: 500 })).toFixed(2)]);
      }
      console.log(name, on ? "on " : "off", JSON.stringify(lums));
    }
  }
  check("no page errors", page.errors.length === 0, page.errors.slice(0, 4));
}

if (mode === "count") { // a busy fight: five shooters fire every 3 frames, a grenade and a bomb go off, the wreck burns; never more than MAX lights granted
  const page = await open(browser); let max = 0, asked = 0, maxLit = 0;
  await stage(page, SCENES.muzzle); await act(page, "wreck:5700:3225");
  for (let i = 0; i < 40; i++) {
    if (i % 3 === 0) await act(page, "fireAll"); if (i === 10) await act(page, "nade:5070:3398"); if (i === 20) await act(page, "bomb:5090:3398");
    await step(page, 3);
    const r = await page.evaluate(() => { const l = window.__hqfx.lights(), ZG = window.__hf3d.ZG; return { l, lit: ZG.children.filter((o) => o.userData.hqfx && o.intensity > 0.001).length, total: ZG.children.filter((o) => o.userData.hqfx).length }; });
    max = Math.max(max, r.l.granted); asked = Math.max(asked, r.l.asked); maxLit = Math.max(maxLit, r.lit); if (i === 0) check("pool size is fixed", r.total === r.l.max, r.total);
  }
  const total = await page.evaluate(() => window.__hf3d.ZG.children.filter((o) => o.userData.hqfx).length);
  check("never more than MAX lights granted", max <= 8 && max > 0, { asked, granted: max, lit: maxLit });
  check("pool size unchanged after the fight (no shader change)", total === 8, total);
  check("no page errors", page.errors.length === 0, page.errors.slice(0, 4));
}
if (mode === "sim") { // the analysis view (sim-view.js) must not be lit by the pooled lights: with the effects on or off the picture is the same
  const page = await open(browser); const lums = [];
  for (const on of [false, true]) {
    for (const fx of ["dyn-light", "lamps"]) await page.evaluate(({ fx, on }) => window.__hqfx.enable(fx, on), { fx, on });
    await stage(page, SCENES.muzzle); await step(page, 60); await act(page, "wreck:5700:3225"); await act(page, "fireAll");
    await page.evaluate(() => window.__hf3d.R.sim(1)); await step(page, 3);
    lums.push(await lumOf(await page.screenshot({ type: "png" }), { left: 400, top: 200, width: 800, height: 500 }));
    await page.evaluate(() => window.__hf3d.R.sim(0)); await step(page, 3);
  }
  check("analysis view: same brightness with the light effects off and on", Math.abs(lums[0] - lums[1]) < 0.5, lums);
  check("no page errors", page.errors.length === 0, page.errors.slice(0, 4));
}
await browser.close();
process.exit(fail ? 1 : 0);
