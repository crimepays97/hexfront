// world-shots.mjs - pictures and numbers of the desert world (public/world-view.html). Needs the running dev server.
//   node test/world-shots.mjs shots <dir> [view,view]   the fixed views as <dir>/<view>.png (all, or only the named ones)
//   node test/world-shots.mjs perf                      frame time with 150 units in the town: whole field, zoom 6, zoom 10
//   node test/world-shots.mjs stats                     draw calls and triangles of the visible scene
// Env: BASE_URL (default http://localhost:8801), N (units for perf, default 150), SECS (default 8).
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", mode = process.argv[2] ?? "shots";
// field: 11400 x 5064, the town lies round x 5700. tilt is the elevation (1.57 = straight down), yaw turns the view.
export const VIEWS = {
  overview: { n: 60 },
  "town-top": { n: 60, x: 5700, y: 2532, zoom: 2.2, tilt: 1.45 },
  "town-z6": { n: 60, x: 5300, y: 1600, zoom: 6 },
  "town-z10": { n: 60, x: 5300, y: 1600, zoom: 10 },
  street: { n: 60, x: 5000, y: 1519, zoom: 8, yaw: 1.2, tilt: 0.35 },
  market: { n: 60, x: 5700, y: 2532, zoom: 7, tilt: 0.6 },
  "house-a": { n: 0, x: 5200, y: 2300, zoom: 13, tilt: 0.45 },
  "house-b": { n: 0, x: 6200, y: 3000, zoom: 13, yaw: 2.4, tilt: 0.4 },
  "house-c": { n: 0, x: 5450, y: 900, zoom: 14, yaw: -0.8, tilt: 0.3 },
  base: { n: 0, x: 300, y: 2532, zoom: 5, tilt: 0.6 },
  yard: { n: 0, x: -300, y: 2532, zoom: 7, yaw: 0.7, tilt: 0.5 },
  grove: { n: 0, x: 4050, y: 1700, zoom: 9, tilt: 0.4 },
  "grove-far": { n: 0, x: 4050, y: 1700, zoom: 4, tilt: 0.7 },
  "palm-near": { n: 0, x: 4080, y: 1730, zoom: 14, tilt: 0.3 },
  palms: { n: 20, x: 2600, y: 2400, zoom: 9, tilt: 0.35 },
  edge: { n: 0, x: 3000, y: 150, zoom: 5, yaw: 0.5, tilt: 0.3 },
  horizon: { n: 0, x: 5700, y: 2532, zoom: 3.2, tilt: 0.2 },
  sky: { n: 0, x: 5700, y: 2532, zoom: 3.2, yaw: 0.75, tilt: 0.1 },
  "sky-sun": { n: 0, x: 3000, y: 2532, zoom: 4, yaw: 2.0, tilt: 0.09 },
  dunes: { n: 0, x: 5700, y: 300, zoom: 2.2, yaw: 3.14, tilt: 0.5 },
  "horizon-side": { n: 0, x: 5700, y: 2532, zoom: 2, yaw: 1.57, tilt: 0.12 },
  fight: { n: 150, x: 5700, y: 2400, zoom: 5, tilt: 0.7 },
  "fight-near": { n: 150, x: 5500, y: 1519, zoom: 11, tilt: 0.5 },
  ruins: { n: 30, x: 5600, y: 2300, zoom: 6, fall: 1 },
  alley: { n: 20, x: 5000, y: 1519, zoom: 14, yaw: 1.2, tilt: 0.14 }, // three composed scenes for the surfaces of the high-quality mode (docs/packages/hq-texturen.md)
  roofs: { n: 0, x: 5600, y: 2300, zoom: 9, yaw: 0.6, tilt: 0.8 },
  "market-near": { n: 20, x: 5700, y: 2532, zoom: 11, yaw: 0.5, tilt: 0.42 },
};
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...(mode === "perf" ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
const open = async (v) => {
  const p = new URLSearchParams(); for (const [k, val] of Object.entries(v)) p.set(k, String(val));
  await page.goto(`${BASE}/world-view.html?${p}${process.env.OLDWORLD ? '&oldworld=1' : ''}${process.env.HQ ? '&hq=1' : ''}${process.env.PERFMODE ? '&perf=1' : ''}`); // OLDWORLD=1: the world as it was before (for before/after pictures and a fair measurement); HQ=1: high-quality mode; PERFMODE=1: performance mode
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
};
if (mode === "shots") {
  const dir = process.argv[3] ?? "test-results/world", only = process.argv[4] ? process.argv[4].split(",") : null;
  mkdirSync(dir, { recursive: true });
  for (const [name, v] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue;
    await open(v); await page.waitForTimeout(2600);
    await page.screenshot({ path: `${dir}/${name}.png` });
    console.log(name, JSON.stringify(await page.evaluate(() => window.__stats())));
  }
} else if (mode === "motion") { // does the world move? two pictures 1.5 s apart without units, share of pixels that changed
  for (const name of (process.argv[3] ?? "palms,street,sky,edge,dunes").split(",")) {
    await open({ ...VIEWS[name], n: 0 }); await page.waitForTimeout(2600);
    const A = (await page.screenshot()).toString("base64"); await page.waitForTimeout(1500); const B = (await page.screenshot()).toString("base64");
    console.log(name, JSON.stringify(await page.evaluate(async ([A, B]) => {
      const px = async (d) => { const im = await createImageBitmap(await (await fetch("data:image/png;base64," + d)).blob()), c = new OffscreenCanvas(im.width, im.height), g = c.getContext("2d"); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height); };
      const p = await px(A), q = await px(B); let n = 0, top = 0;
      for (let i = 0; i < p.data.length; i += 4) { const d = Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]); if (d > 24) { n++; if (i / 4 < p.width * p.height / 3) top++; } }
      return { changed: n, percent: +(100 * n / (p.width * p.height)).toFixed(2), inTopThird: top };
    }, [A, B])));
  }
} else if (mode === "strip") { // a film strip: 12 pictures over 2 s of one cut-out, side by side in one file (to look at motion). node test/world-shots.mjs strip <dir> <view> <x> <y>
  const dir = process.argv[3] ?? "test-results/world", name = process.argv[4] ?? "palm-near", cx = Number(process.argv[5] ?? 440), cy = Number(process.argv[6] ?? 200), W = 400, Hh = 300;
  mkdirSync(dir, { recursive: true });
  await open({ ...VIEWS[name], n: 0 }); await page.waitForTimeout(2600);
  const shots = []; for (let i = 0; i < 12; i++) { shots.push((await page.screenshot({ clip: { x: cx, y: cy, width: W, height: Hh } })).toString("base64")); await page.waitForTimeout(140); }
  const sheet = await page.evaluate(async ([shots, W, Hh]) => {
    const c = document.createElement("canvas"); c.width = W * 4; c.height = Hh * 3; const g = c.getContext("2d");
    for (let i = 0; i < shots.length; i++) g.drawImage(await createImageBitmap(await (await fetch("data:image/png;base64," + shots[i])).blob()), (i % 4) * W, Math.floor(i / 4) * Hh);
    return c.toDataURL("image/png").split(",")[1];
  }, [shots, W, Hh]);
  writeFileSync(`${dir}/strip-${name}.png`, Buffer.from(sheet, "base64")); console.log("strip", name);
} else if (mode === "perf") {
  const N = process.env.N ?? "150", SECS = Number(process.env.SECS ?? 8);
  for (const [name, v] of [["feld", { n: N }], ["zoom6", { n: N, x: 5700, y: 2400, zoom: 6 }], ["zoom10", { n: N, x: 5500, y: 1519, zoom: 10 }]]) {
    await open(v); await page.waitForTimeout(4000);
    await page.evaluate(() => window.__reset());
    await page.waitForTimeout(SECS * 1000);
    console.log(name, JSON.stringify(await page.evaluate(() => window.__perf())), JSON.stringify(await page.evaluate(() => window.__stats())));
  }
} else {
  await open({ n: process.env.N ?? "150" }); await page.waitForTimeout(3000);
  console.log(JSON.stringify(await page.evaluate(() => window.__stats())));
  console.log("houses", JSON.stringify(await page.evaluate(async () => { // triangles per house, built the way city3d.js builds them
    const { makeWorldKit } = await import("/world-kit.js"), { buildHouse } = await import("/world-house.js"), { Q } = await import("/sim.js");
    const P = { walls: ["#c49a6c", "#b98a5f", "#a8794f"], roof: ["#9a7650"], trim: "#dcc29a", edge: "#8a6342", dark: "#2a2018", wood: "#5a3f28", shut: ["#4f6a4a", "#7a4a32"], cloth: ["#a39a6c"], steel: "#6b6f72", char: "#3b3027" };
    const n = []; for (const c of window.__city) { if (c.stall) continue; const k = makeWorldKit(Q * 0.01); buildHouse(k, c, P, window.__city); n.push(k.count); }
    n.sort((a, b) => a - b); return { houses: n.length, min: n[0], median: n[n.length >> 1], max: n[n.length - 1], sum: n.reduce((s, v) => s + v, 0) };
  })));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
