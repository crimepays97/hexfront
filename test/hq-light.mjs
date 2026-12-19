// hq-light.mjs - pictures and counts for the light effects of the high-quality mode (public/hq-fx/dyn-light.js point 6, lamps.js point 18).
//   node test/hq-light.mjs shots [scene,scene]   before/after pictures (effect off / on) of each scene at the moment of the flash and later
//   node test/hq-light.mjs lum [scene]           mean brightness of a crop, effect off / on (numbers instead of pictures)
//   node test/hq-light.mjs gun                   brightening within 2 soldier lengths of a rifle shot (must stay < 8 %) and of a bomb (must be clearly more)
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
  rifle: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 14, yaw: 0.35, tilt: 0.38 }, units: [["sol", "ak", 5075, 3375, 0]], act: "fireAll", frames: [1, 3] },
  bomb: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 9, yaw: 0.4, tilt: 0.45 }, units: [["sol", "ak", 5160, 3460, 3.14], ["sol", "ak", 5140, 3340, 3.14]], act: "bomb:5090:3398", frames: [1, 9, 40] },
  javelin: { fx: "dyn-light", view: { x: 5075, y: 3398, zoom: 10, yaw: 0.4, tilt: 0.42 }, units: [["sol", "ak", 5150, 3470, 3.14]], act: "javhit:5075:3398", frames: [1, 9, 40] },
  // point 18 (lamps.js): the avenue of the town has a lantern every 230 units; a burning vehicle wreck stands in the lane
  lantern: { fx: "lamps", view: { x: 5700, y: 3225, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "none", frames: [20], wantMean: [0.4, 3] },
  wreck: { fx: "lamps", view: { x: 5700, y: 3225, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "wreck:5700:3225", frames: [20, 90], want: [8, 15] },
  fire: { fx: "lamps", view: { x: 5700, y: 3225, zoom: 13, yaw: 0.4, tilt: 0.42 }, units: [], act: "molotov:5700:3225", frames: [20], want: [8, 15], flames: true },
};

const clockScript = () => {
  window.__clk = { t: 0, manual: false };
  let rs = 1; window.__seedRandom = (v = 1) => { rs = v >>> 0 || 1; }; Math.random = () => { rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0; return rs / 4294967296; }; // seedable: off / on pictures of a blast then show the same smoke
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
  await page.evaluate(() => { const R = window.__hf3d.R, o = R.frame.bind(R); R.frame = (a) => { if (window.__FIRES) a.fires = window.__FIRES; return o(a); }; }); // an open fire (Molotov fire of the state) can be put anywhere: the camera of the test page cannot reach the fire pits that lie in the open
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
    window.__stage = place; window.__WR = []; window.__FIRES = [];
  }, sc);
  await aim(page, sc.view);
}
// the camera looks at a point above the screen middle: move the focus until the wanted field point stands in the middle (two finite differences)
async function aim(page, v) {
  const at = async (fx, fy) => { await page.evaluate(({ v, fx, fy }) => window.__go({ ...v, x: fx, y: fy }), { v, fx, fy }); await step(page, 90); return page.evaluate(({ x, y }) => window.__hf3d.R.projC(x, y).slice(0, 2), v); };
  let fx = v.x, fy = v.y; const D = 100;
  for (let i = 0; i < 3; i++) {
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
    else if (k === "molotov") window.__FIRES = [{ x: X, y: Y, r: 100, until: 150 }];
    else if (k === "wreck") window.__WR = [{ x: X, y: Y, kind: "kol", fire: true, a: 0.5, team: 0 }];
    else if (k === "javhit") R.shot.ev({ k: "javhit", x: X, y: Y, z: 8 });
  }, a);
}

const shotOf = async (page, file) => { const png = await page.screenshot({ type: "png" }); await sharp(png).jpeg({ quality: 88 }).toFile(file); return png; };
const lumOf = async (png, box) => { const { data, info } = await sharp(png).extract(box).raw().toBuffer({ resolveWithObject: true }); let s = 0; for (let i = 0; i < data.length; i += info.channels) s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; return s / (data.length / info.channels); };

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let window_stats, fail = 0; const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const names = (only || Object.keys(SCENES)).filter((n) => SCENES[n]);

if (mode === "shots" || mode === "lum") {
  const page = await open(browser);
  for (const name of names) {
    const sc = SCENES[name], dir = `${OUT}/${sc.fx === "lamps" ? "lamps" : "dyn-light"}`; mkdirSync(dir, { recursive: true });
    if (sc.fx === "lamps") { // the light of a lantern is steady: both pictures are taken from the same page at nearly the same moment (6 frames apart),
      // otherwise cloud shadows and the like drift between two runs and drown a difference of a few percent
      await page.evaluate(() => window.__hqfx.enable("lamps", true));
      // the flames, smoke, blast and heat haze of a burning wreck move from frame to frame (up to 13 % of the crop between two pictures 6 frames apart) and drown the few percent of the lamp:
      // for the lamp measurement they are off, the light of the wreck itself stays (it comes from lamps.js)
      await page.evaluate(() => { for (const n of ["smoke", "blast", "heat", "dust", "oil"]) window.__hqfx.enable(n, false); });
      await stage(page, sc); await step(page, 90); await act(page, sc.act);
      let done = 0;
      for (const f of sc.frames) {
        await step(page, f - done); done = f;
        const pair = {};
        for (const on of [true, false]) {
          await page.evaluate((on) => window.__hqfx.enable("lamps", on), on); await step(page, 6); done += 6;
          if (process.env.DEBUG_LIGHTS) console.log(name, on, JSON.stringify(await page.evaluate(() => window.__hf3d.ZG.children.filter((o) => o.userData.hqfx).map((o) => [+o.intensity.toFixed(3), o.distance, o.color.getHexString()]))), JSON.stringify(window_stats = await page.evaluate(() => window.__hqfx.lights())));
          const file = `${dir}/${name}-${on ? "on" : "off"}-f${f}.jpg`, png = await shotOf(page, file); pair[on ? "on" : "off"] = png;
        }
        const box = { left: 400, top: 200, width: 800, height: 500 }, a = await lumOf(pair.off, box), b = await lumOf(pair.on, box);
        // the brightest local change: the 40 x 40 block that is brightest on the picture with the light on compared to the same block without it
        const A = await sharp(pair.off).raw().toBuffer({ resolveWithObject: true }), B = await sharp(pair.on).raw().toBuffer(); let peak = 0, wide = 0, nb = 0;
        for (let by = 0; by + 40 <= A.info.height; by += 40) for (let bx = 0; bx + 40 <= A.info.width; bx += 40) {
          let s0 = 0, s1 = 0; for (let y = by; y < by + 40; y++) for (let x = bx; x < bx + 40; x++) { const i = (y * A.info.width + x) * A.info.channels; s0 += A.data[i] + A.data[i + 1] + A.data[i + 2]; s1 += B[i] + B[i + 1] + B[i + 2]; }
          const rel = (s1 - s0) / Math.max(1, s0); peak = Math.max(peak, rel); wide += Math.max(0, rel); nb++;
        }
        { // the glow around the source (the view is aimed so that it stands in the middle): mean brightness and warmth within one vehicle length (100 field units), and burn-out.
          // Open flames move by themselves: a third picture with the light still off, 6 frames after the first, gives the change that is not the light; it is taken off the numbers.
          await page.evaluate(() => window.__hqfx.enable("lamps", false)); await step(page, 6); done += 6; const C = await sharp(await page.screenshot({ type: "png" })).raw().toBuffer();
          const pr = await page.evaluate(({ x, y }) => { const P = window.__hf3d.R.projC; return [P(x, y), P(x + 100, y), P(x, y + 100)].map((q) => [q[0], q[1]]); }, sc.view);
          const cx = pr[0][0], cy = pr[0][1], rad = Math.max(Math.hypot(pr[1][0] - cx, pr[1][1] - cy), Math.hypot(pr[2][0] - cx, pr[2][1] - cy)), W = A.info.width, H = A.info.height, ch = A.info.channels;
          // the flames of an open fire are saturated by themselves and move between two pictures: pixels that are saturated on either picture without the light, and 14 px (40 px around an open flame, its bloom) around them, are not counted as burnt by the light
          const zone = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const j = i * ch; if (A.data[j] > 250 || A.data[j + 1] > 250 || A.data[j + 2] > 250 || C[j] > 250 || C[j + 1] > 250 || C[j + 2] > 250) zone[i] = 1; }
          { const R = sc.flames ? 40 : 14, t = new Uint8Array(W * H); for (let y = 0; y < H; y++) { let last = -1e9; for (let x = 0; x < W; x++) if (zone[y * W + x]) last = x, t[y * W + x] = 1; else if (x - last <= R) t[y * W + x] = 1; last = 1e9; for (let x = W - 1; x >= 0; x--) if (zone[y * W + x]) last = x, t[y * W + x] = 1; else if (last - x <= R) t[y * W + x] = 1; }
            for (let x = 0; x < W; x++) { let last = -1e9; for (let y = 0; y < H; y++) if (t[y * W + x]) last = y, zone[y * W + x] = 1; else if (y - last <= R) zone[y * W + x] = 1; last = 1e9; for (let y = H - 1; y >= 0; y--) if (t[y * W + x]) last = y, zone[y * W + x] = 1; else if (last - y <= R) zone[y * W + x] = 1; } }
          const statOf = (X) => { let n = 0, l0 = 0, l1 = 0, w0 = 0, w1 = 0, burnt = 0, burntAll = 0;
            for (let y = Math.max(0, Math.floor(cy - rad)); y < Math.min(H, cy + rad); y++) for (let x = Math.max(0, Math.floor(cx - rad)); x < Math.min(W, cx + rad); x++) {
              if (Math.hypot(x - cx, y - cy) > rad) continue; const i = (y * W + x) * ch; n++;
              l0 += 0.2126 * A.data[i] + 0.7152 * A.data[i + 1] + 0.0722 * A.data[i + 2]; l1 += 0.2126 * X[i] + 0.7152 * X[i + 1] + 0.0722 * X[i + 2]; w0 += A.data[i] / Math.max(1, A.data[i + 2]); w1 += X[i] / Math.max(1, X[i + 2]);
              for (let c = 0; c < 3; c++) if (X[i + c] > 250 && A.data[i + c] < 250) burnt++;
            }
            for (let i = 0; i < A.data.length; i += ch) { if (zone[i / ch]) continue; for (let c = 0; c < 3; c++) if (X[i + c] > 250 && A.data[i + c] < 250) burntAll++; }
            return { glow: 100 * (l1 / l0 - 1), w0: w0 / n, w1: w1 / n, burnt, burntAll }; };
          const on1 = statOf(B), base = statOf(C.length ? C : B), glow = on1.glow - base.glow, burntNet = on1.burntAll - base.burntAll;
          console.log(name, `f${f}`, `near source (at ${cx.toFixed(0)},${cy.toFixed(0)} r ${rad.toFixed(0)} px): brightness ${on1.glow.toFixed(1)} % (own movement of the picture ${base.glow.toFixed(1)} %, net ${glow.toFixed(1)} %), red/blue ${on1.w0.toFixed(2)} -> ${on1.w1.toFixed(2)}, channels burnt out ${on1.burntAll} (own movement ${base.burntAll})`);
          if (mode === "lum") { check(`${name} f${f}: nothing burnt out by the light (no channel over 250 where it was below without the light, own movement taken off)`, burntNet < (sc.flames ? 2000 : 100), burntNet); sc.want && check(`${name} f${f}: near glow ${sc.want[0]}..${sc.want[1]} % brighter`, glow >= sc.want[0] && glow <= sc.want[1], +glow.toFixed(1)); }
        }
        console.log(name, `f${f}`, `mean ${a.toFixed(2)} -> ${b.toFixed(2)} (${(100 * (b / a - 1)).toFixed(1)} %)`, `brightest 40x40 block +${(100 * peak).toFixed(1)} %`, `mean of positive block changes +${(100 * wide / nb).toFixed(2)} %`);
        if (mode === "lum" && sc.wantMean) check(`${name} f${f}: mean of the picture ${sc.wantMean[0]}..${sc.wantMean[1]} % brighter (a breath)`, 100 * (b / a - 1) >= sc.wantMean[0] && 100 * (b / a - 1) <= sc.wantMean[1], +(100 * (b / a - 1)).toFixed(2));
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

if (mode === "gun") { // brightening by the pooled lights and flash lights: the same frame twice (clock not advanced), once as it is, once with every point light of the scene switched to 0
  // (so cloud shadows and everything else that moves with the clock cancel out); mean luminance in a disc of 70 field units (2 soldier lengths) around the shot / the blast
  const page = await open(browser), R70 = 70, res = {};
  await page.evaluate(() => { window.__hqfx.enable("lamps", false); window.__hqfx.enable("dyn-light", true); });
  const disc = async (png, c, rad) => { const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true }); let s = 0, n = 0; const W = info.width, H = info.height, ch = info.channels;
    for (let y = Math.max(0, Math.floor(c[1] - rad)); y < Math.min(H, c[1] + rad); y++) for (let x = Math.max(0, Math.floor(c[0] - rad)); x < Math.min(W, c[0] + rad); x++) if (Math.hypot(x - c[0], y - c[1]) <= rad) { const i = (y * W + x) * ch; s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; n++; } return s / n; };
  const still = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // frames without moving the clock
  for (const name of ["rifle", "bomb"]) {
    const sc = SCENES[name], at = name === "rifle" ? [5075, 3375] : [5090, 3398], gain = [];
    await stage(page, sc); await step(page, 90); await page.evaluate(() => window.__seedRandom(7));
    await page.evaluate(() => { window.__NOL = 0; window.__hf3d.ZG.traverse((o) => { if (o.isPointLight && !o.__wrapped) { o.__wrapped = true; let v = o.intensity; Object.defineProperty(o, "intensity", { get: () => (window.__NOL ? 0 : v), set: (x) => { v = x; }, configurable: true }); } }); });
    await act(page, sc.act);
    let done = 0;
    for (const f of sc.frames) {
      await step(page, f - done); done = f;
      const c = await page.evaluate(({ x, y }) => { const q = window.__hf3d.R.projC(x, y); return [q[0], q[1]]; }, { x: at[0], y: at[1] });
      const r = await page.evaluate(({ x, y, d }) => { const P = window.__hf3d.R.projC, a = P(x, y), b = P(x + d, y), c = P(x, y + d); return Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1])); }, { x: at[0], y: at[1], d: R70 });
      const on = await page.screenshot({ type: "png" });
      await page.evaluate(() => { window.__NOL = 1; }); await still(page); const off = await page.screenshot({ type: "png" }); await page.evaluate(() => { window.__NOL = 0; });
      gain.push(100 * ((await disc(on, c, r)) / (await disc(off, c, r)) - 1));
      if (process.env.GUNDIR) { await sharp(on).jpeg({ quality: 85 }).toFile(`${process.env.GUNDIR}/${name}-on-f${f}.jpg`); await sharp(off).jpeg({ quality: 85 }).toFile(`${process.env.GUNDIR}/${name}-off-f${f}.jpg`); }
    }
    res[name] = gain; console.log(name, "brightening in the disc per frame", sc.frames.map((f, i) => `f${f} ${gain[i].toFixed(1)} %`).join("  "));
  }
  check("rifle shot: brightening within 2 soldier lengths under 8 %", Math.max(...res.rifle) < 8, res.rifle.map((v) => +v.toFixed(1)));
  check("bomb: clearly more than the rifle (at least 15 % and 3 x)", Math.max(...res.bomb) > Math.max(15, 3 * Math.max(...res.rifle)), res.bomb.map((v) => +v.toFixed(1)));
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

if (mode === "diag") { // who lights the house at the lower left of the lantern picture? lists every lit point light (screen place, strength, reach), then switches kinds off one by one
  const page = await open(browser), sc = SCENES[process.argv[3] || "lantern"], BOX = { left: 0, top: 560, width: 120, height: 140 };
  await page.evaluate(() => window.__hqfx.enable("lamps", true)); await stage(page, sc); await act(page, sc.act); await step(page, 100);
  const dump = () => page.evaluate(() => { const R = window.__hf3d.R, ZG = window.__hf3d.ZG, cam = R.camera || window.__hqfx.ctx().camera; const out = [];
    ZG.traverse((o) => { if (o.isPointLight && o.intensity > 0.002) { const v = o.getWorldPosition(o.position.clone().set(0, 0, 0)).project(cam); out.push({ hq: !!o.userData.hqfx, sx: Math.round((v.x + 1) * 800), sy: Math.round((1 - v.y) * 450), int: +o.intensity.toFixed(3), dist: +o.distance.toFixed(2), col: o.color.getHexString() }); } }); return out; });
  console.log("fire claims", JSON.stringify(await page.evaluate(async (v) => { const c = window.__hqfx.ctx(), out = [], o = c.lights.claim; c.lights.claim = (k, w, col, i, d, pr) => { if (d > 0.5 && i > 0.005) out.push([k, +w.x.toFixed(1), +w.z.toFixed(1), +i.toFixed(3), +pr.toFixed(2)]); return o(k, w, col, i, d, pr); }; await new Promise((r) => setTimeout(r, 300)); c.lights.claim = o; const f = c.f2w(v.x, v.y, 36); return { src: [+f.x.toFixed(1), +f.z.toFixed(1)], cam: [+c.camera.position.x.toFixed(1), +c.camera.position.z.toFixed(1)], out: out.slice(0, 6) }; }, sc.view)));
  console.log("lit lights", JSON.stringify(await dump())); console.log("pool", JSON.stringify(await page.evaluate(() => window.__hqfx.lights())));
  const meanRgb = async (png) => { const { data, info } = await sharp(png).extract(BOX).raw().toBuffer({ resolveWithObject: true }); const m = [0, 0, 0]; const n = data.length / info.channels; for (let i = 0; i < data.length; i += info.channels) for (let c = 0; c < 3; c++) m[c] += data[i + c]; return m.map((v) => +(v / n).toFixed(1)); };
  await page.evaluate(() => window.__hqfx.enable("lamps", false)); await step(page, 40); console.log("lamps off, box rgb", await meanRgb(await page.screenshot({ type: "png" })));
  await page.evaluate(() => window.__hqfx.enable("lamps", true)); await step(page, 40); console.log("lamps on, box rgb", await meanRgb(await page.screenshot({ type: "png" })));
  console.log("lit lights (on)", JSON.stringify(await dump()));
  check("no page errors", page.errors.length === 0, page.errors.slice(0, 4));
}

if (mode === "noise") { // how much does the picture move by itself? two pictures with the light off, 6 frames apart, near the source (the same disc as in "lum")
  const page = await open(browser), sc = SCENES[process.argv[3] || "fire"]; await page.evaluate(() => window.__hqfx.enable("lamps", false)); await stage(page, sc); await act(page, sc.act); await step(page, 100);
  const pr = await page.evaluate(({ x, y }) => { const P = window.__hf3d.R.projC; return [P(x, y), P(x + 100, y)].map((q) => [q[0], q[1]]); }, sc.view), rad = Math.hypot(pr[1][0] - pr[0][0], pr[1][1] - pr[0][1]);
  const lum = async (png) => { const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true }); let s = 0, n = 0; for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (Math.hypot(x - pr[0][0], y - pr[0][1]) < rad * 1.4) { const i = (y * info.width + x) * info.channels; s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; n++; } return s / n; };
  const L = []; for (let k = 0; k < 6; k++) { L.push(+(await lum(await page.screenshot({ type: "png" }))).toFixed(2)); await step(page, 6); }
  console.log("light off, near-source brightness every 6 frames", L.join(" "));
}
await browser.close();
process.exit(fail ? 1 : 0);
