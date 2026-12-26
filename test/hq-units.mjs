// hq-units.mjs - the lively units of the high-quality mode (public/hq-fx/unit-life.js): checks and the image sequences.
//   node test/hq-units.mjs            checks: on/off at run time leaves nothing behind, the spring body moves a braking tank, a slew limit on the
//                                     joints of a soldier (largest jump per frame, on against off), dust at the footfalls, at most MAXP particles
//   node test/hq-units.mjs shots      the image sequences (4 frames, 0.25 s apart, effect on and off) into docs/packages/aaa-grafik/unit-life/
// Needs a server for public/ (BASE_URL, default http://127.0.0.1:8907). world-view.html is served patched in memory (its list of units is
// exposed as window.__L); nothing in the repo changes.
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8907", mode = process.argv[2] ?? "check";
const OUT = path.resolve(import.meta.dirname, "../docs/packages/aaa-grafik/unit-life");
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
await page.route("**/world-view.html*", async (route) => { const r = await route.fetch(); const body = (await r.text()).replace("const S = { ph: 'bat'", "window.__L = L; const S = { ph: 'bat'"); await route.fulfill({ response: r, body }); });
await page.goto(`${BASE}/world-view.html?n=0&hq=1&x=2400&y=2400&zoom=8`);
await page.waitForFunction(() => window.__ready && window.__L, null, { timeout: 90000 });
await page.waitForFunction(() => window.__hqfx && window.__hqfx.costs()["unit-life"]?.live, null, { timeout: 60000 });
let fail = 0;
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const wait = (ms) => page.waitForTimeout(ms);

// One scene: a single unit moved by a script, the camera on it. Returns what the checks read and, when asked, the frames at the given times.
// kind: brake (a tank speeds up, runs, brakes), curve (a jeep drives a tight circle), walk (a soldier walks, takes aim at 1.0 s)
const med0 = (a) => { const s = [...a].sort((x, y) => x - y); return +(s[s.length >> 1] || 0).toFixed(2); };
const SCENE = (cfg) => page.evaluate(async ({ kind, on, shots, secs }) => {
  const L = window.__L; L.length = 0; window.__hqfx.enable("unit-life", on); await new Promise((r) => setTimeout(r, 400));
  const cv = document.getElementById("cv");
  const u = kind === "brake" ? { id: 7, t: "kol", team: 0, x: 2000, y: 2400, a: 0, hp: 1200, mh: 1200 } : kind === "curve" ? { id: 11, t: "tec", team: 0, x: 2400, y: 2400, a: 0, hp: 350, mh: 350 } : { id: 5, t: "sol", w: "ak", team: 0, x: 2300, y: 2400, a: 0, hp: 100, mh: 100 };
  L.push(u);
  const cam = kind === "brake" ? { dx: 90, dy: 0, zoom: 14, yaw: 0.0, tilt: 0.4 } : kind === "curve" ? { dx: 0, dy: 100, zoom: 14, yaw: 0.0, tilt: 0.4 } : { dx: 100, dy: 0, zoom: 14, yaw: 0.0, tilt: 0.4 };
  window.__go({ x: u.x + cam.dx, y: u.y + cam.dy, zoom: cam.zoom, yaw: cam.yaw, tilt: cam.tilt });
  const out = { shots: [], maxJump: 0, jumps: [], rates: [], particlesMax: 0, bonesMax: 0, tilt: [], y: [], frames: 0 };
  const rig = () => { const e = window.__hf3d.R && window.__unitEntity?.(u); return e; };
  const start = performance.now(); let last = start, vx = 0, ang = 0, prevQ = null, nextShot = 0;
  const sheet = shots ? document.createElement("canvas") : null; if (sheet) { sheet.width = 1600; sheet.height = 900; }
  await new Promise((resolve) => {
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), t = (now - start) / 1000; last = now;
      // state after the picture of this frame was drawn: read what was drawn, then move the unit for the next frame
      const un = window.__hqfx.ctx().units(); let ent = null; for (const [uu, e] of un) if (uu === u) ent = e;
      if (ent) {
        out.frames++;
        const g = ent.group; out.tilt.push([g.rotation.x, g.rotation.z]); out.y.push(g.position.y);
        if (kind === "walk" && ent.dyn && ent.dyn.rig) { // largest rotation of any joint from one drawn frame to the next
          const qs = []; ent.dyn.rig.traverse((o) => { if (o !== ent.dyn.rig && !o.isMesh) qs.push(o.quaternion.clone()); });
          if (prevQ && prevQ.length === qs.length) { let m = 0; for (let i = 0; i < qs.length; i++) { const dot = Math.min(1, Math.abs(qs[i].dot(prevQ[i]))); m = Math.max(m, 2 * Math.acos(dot)); } if (t > 0.3) { out.jumps.push(m); out.rates.push(m / Math.max(dt, 0.004)); out.maxJump = Math.max(out.maxJump, m); } }
          prevQ = qs;
        }
        if (window.__unitLife) { out.particlesMax = Math.max(out.particlesMax, window.__unitLife.particles); out.bonesMax = Math.max(out.bonesMax, window.__unitLife.bones); }
      }
      if (sheet && nextShot < shots.length && t >= shots[nextShot]) { const c = sheet.getContext("2d"), i = nextShot, w = 800, h = 450; const cw = 400, ch = 225; let sx = 800, sy = 450; if (ent) { const v = new (ent.group.position.constructor)(); ent.group.getWorldPosition(v); v.y += 0.05; v.project(window.__hf3d.camera); sx = (v.x * 0.5 + 0.5) * cv.width; sy = (-v.y * 0.5 + 0.5) * cv.height; } sx = Math.max(0, Math.min(cv.width - cw, sx - cw / 2)); sy = Math.max(0, Math.min(cv.height - ch, sy - ch / 2)); c.drawImage(cv, sx, sy, cw, ch, (i % 2) * w, Math.floor(i / 2) * h, w, h); c.fillStyle = "#fff"; c.font = "20px monospace"; c.fillText("t=" + t.toFixed(2) + "s " + (on ? "on" : "off"), (i % 2) * w + 10, Math.floor(i / 2) * h + 24); out.shots.push(+t.toFixed(3)); nextShot++; }
      // the script
      if (kind === "brake") { const tt = t; const v = tt < 0.4 ? 150 * tt / 0.4 : tt < 1.2 ? 150 : tt < 1.7 ? 150 * (1.7 - tt) / 0.5 : 0; u.x += v * dt; u.a = 0; vx = v; }
      else if (kind === "curve") { const sp = 120, R = 100; ang += (sp / R) * dt; u.x = 2400 + R * Math.sin(ang); u.y = 2400 + R * (1 - Math.cos(ang)) - R * 0; u.a = ang; }
      else { u.x += 70 * dt; u.a = 0; u.tg = t > 1.0 && t < 1.6 ? 1 : 0; }
      if (t >= secs) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (sheet) out.sheet = sheet.toDataURL("image/jpeg", 0.9);
  return out;
}, cfg);
const save = (name, d) => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name), Buffer.from(d.split(",")[1], "base64")); };

if (mode === "shots") {
  const plan = { brake: [1.05, 1.3, 1.55, 1.8], curve: [1.5, 1.75, 2.0, 2.25], walk: [0.9, 1.15, 1.4, 1.65] };
  for (const [kind, shots] of Object.entries(plan)) for (const on of [false, true]) { const r = await SCENE({ kind, on, shots, secs: shots[3] + 0.2 }); save(`${kind}-${on ? "on" : "off"}.jpg`, r.sheet); console.log(kind, on ? "on" : "off", r.shots.join(" ")); }
} else {
  // 1. a stationary tank: with the effect off the group is exactly level; on and off again leaves nothing
  const lvl = () => page.evaluate(() => { const un = window.__hqfx.ctx().units(); const o = []; for (const [, e] of un) o.push([e.group.rotation.x, e.group.rotation.z, e.group.position.y]); return o; });
  await page.evaluate(() => { const L = window.__L; L.length = 0; L.push({ id: 7, t: "kol", team: 0, x: 2400, y: 2400, a: 0, hp: 1200, mh: 1200 }, { id: 5, t: "sol", w: "ak", team: 0, x: 2440, y: 2440, a: 0, hp: 100, mh: 100 }); });
  await wait(800);
  const sceneCount = () => page.evaluate(() => { let n = 0; window.__hf3d.ZG.traverse((o) => { if (o.name === "unit-life dust") n++; }); return n; });
  check("on: dust object in the scene", (await sceneCount()) === 1);
  await page.evaluate(() => window.__hqfx.enable("unit-life", false)); await wait(500);
  const off = await lvl();
  check("off: dust object gone", (await sceneCount()) === 0);
  check("off: stationary tank exactly level (pitch 0, roll 0)", off.every((o) => o[0] === 0 && o[1] === 0), off);
  // 2. the brake scene on against off: the springs move the hull; off it moves only as poseUnit alone moves it
  const spread = (r) => { const z = r.tilt.map((v) => v[1]); return Math.max(...z) - Math.min(...z); };
  const bOff = await SCENE({ kind: "brake", on: false, secs: 2.2 }), bOn = await SCENE({ kind: "brake", on: true, secs: 2.2 });
  const yOn = Math.max(...bOn.y) - Math.min(...bOn.y), yOff = Math.max(...bOff.y) - Math.min(...bOff.y);
  check("braking tank: pitch moves, and moves differently with the springs", spread(bOn) > 0.01 && Math.abs(spread(bOn) - spread(bOff)) > 0.002, { on: +spread(bOn).toFixed(4), off: +spread(bOff).toFixed(4) });
  check("braking tank: heave only with the effect", yOn > yOff + 1e-5, { on: yOn, off: yOff });
  check("tilt stays small (under 0.2 rad)", Math.max(...bOn.tilt.flat().map(Math.abs)) < 0.2);
  // 3. soldier: slew limit and dust
  const wOff = await SCENE({ kind: "walk", on: false, secs: 2.2 }), wOn = await SCENE({ kind: "walk", on: true, secs: 2.2 }), wOff2 = await SCENE({ kind: "walk", on: false, secs: 2.2 });
  const big = (r) => r.jumps.filter((j) => j > 0.5).length; // a joint turning more than half a radian in one picture: a pop in the pose
  check("soldier: fewer pops of the pose (joint jump over 0.5 rad in one frame) with the effect", big(wOn) <= big(wOff) && wOn.maxJump < 0.9, { onPops: big(wOn), offPops: big(wOff), onMax: +wOn.maxJump.toFixed(3), offMax: +wOff.maxJump.toFixed(3) });
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] || 0; };
  check("soldier: ordinary stride untouched (median joint speed inside the spread of two runs without the effect)", med(wOn.rates) > 0.85 * Math.min(med(wOff.rates), med(wOff2.rates)) && med(wOn.rates) < 1.15 * Math.max(med(wOff.rates), med(wOff2.rates)), { on: med0(wOn.rates), offRuns: [med0(wOff.rates), med0(wOff2.rates)] });
  check("soldier: dust at the steps, never more than 140", wOn.particlesMax > 0 && wOn.particlesMax <= 140, wOn.particlesMax);
  check("effect off: no particles", wOff.particlesMax === 0);
  await page.evaluate(() => window.__hqfx.enable("unit-life", false)); await wait(500);
  check("off at the end: no dust object, no leftovers", (await sceneCount()) === 0 && (await page.evaluate(() => window.__unitLife === undefined)));
  await page.evaluate(() => { window.__hqfx.enable("unit-life", true); window.__L.length = 0; }); await wait(500);
  check("on again: dust object is back, once", (await sceneCount()) === 1);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(800);
  check("mode off: dust object gone", (await sceneCount()) === 0);
}
console.log(errors.length ? "errors\n" + errors.join("\n") : "errors none");
console.log(fail ? "FAILED " + fail : "all ok");
await browser.close();
process.exit(fail ? 1 : 0);
