// hq-contact.mjs - the contact shadows (public/hq-fx/contact.js): before/after pictures, cost, on/off without leftovers.
//   node test/hq-contact.mjs shots [outDir] [only,view,names]   pictures 1600x900 (default outDir docs/packages/aaa-grafik/contact)
//   node test/hq-contact.mjs cost                               frame time with the effect on and off
//   node test/hq-contact.mjs switch                             on/off/on at run time: render targets and textures come back to the start value
// Needs the dev server (BASE_URL, default http://127.0.0.1:8924).
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8924", which = process.argv[2] ?? "shots", OUT = process.argv[3] ?? "docs/packages/aaa-grafik/contact", only = process.argv[4] ? process.argv[4].split(",") : null;
const VIEWS = {
  soldiers: { n: 60, x: 5300, y: 1600, zoom: 4, tilt: 0.45, yaw: 0.5 },
  soldiers2: { n: 60, x: 5300, y: 1600, zoom: 3, tilt: 0.6, yaw: 2.2 },
  vehicle: { n: 60, zoom: 12, tilt: 0.4, at: "kol" },
  vehicle2: { n: 60, zoom: 8, tilt: 0.3, at: "kol", yaw: 1.6 },
  house: { n: 60, zoom: 8, tilt: 0.4, at: "house" },
  house2: { n: 60, x: 5000, y: 1519, zoom: 8, yaw: 1.2, tilt: 0.35 },
  overview: { n: 60, x: 5300, y: 1600, zoom: 1.6 },
};
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const bctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await bctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await bctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
const open = async (n = 60) => { await page.goto(`${BASE}/world-view.html?hq=1&n=${n}`); await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().includes("contact"), null, { timeout: 120000 }); };
const setup = (v) => page.evaluate((v) => {
  const { R } = window.__hf3d, units = [...window.__hqfx.ctx().units().keys()], tank = units.find((u) => u.t === "kol");
  let at = null; if (v.at === "kol") at = tank; else if (v.at === "house") { const c = window.__city.find((c) => !c.dead && !c.stall && c.fl >= 2) || window.__city[0]; at = { x: c.x, y: c.y }; }
  R.follow(null); window.__go({ x: at ? at.x : v.x, y: at ? at.y : v.y, zoom: v.zoom, yaw: v.yaw, tilt: v.tilt });
  return { units: units.length, at: at && [Math.round(at.x), Math.round(at.y)] };
}, v);
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };
const mem = () => page.evaluate(() => { const i = window.__hf3d.renderer.info.memory; return { textures: i.textures, geometries: i.geometries, passes: window.__hqfx.order().length, live: window.__hqfx.costs().contact.live }; });

if (which === "cost") {
  const SECS = Number(process.env.SECS ?? 6);
  for (const name of (process.env.VIEW ?? "soldiers,vehicle,overview").split(",")) {
    await open(); await setup(VIEWS[name]); await page.waitForTimeout(3000);
    const run = async () => { await page.waitForTimeout(600); await page.evaluate(() => window.__reset()); await page.waitForTimeout(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
    const res = { on: [], off: [] };
    for (let k = 0; k < Number(process.env.REPS ?? 2); k++) { res.on.push(await run()); await page.evaluate(() => window.__hqfx.enable("contact", false)); res.off.push(await run()); await page.evaluate(() => window.__hqfx.enable("contact", true)); }
    const med = (a) => a.map((x) => x[0]).reduce((x, y) => x + y) / a.length;
    console.log(name, "on", med(res.on).toFixed(2), "off", med(res.off).toFixed(2), "cost", (med(res.on) - med(res.off)).toFixed(2), "ms (under load)", JSON.stringify(res));
  }
} else if (which === "switch") {
  await open(); await setup(VIEWS.soldiers); await page.waitForTimeout(2500);
  const out = [["on", await mem()]];
  await page.evaluate(() => window.__hqfx.enable("contact", false)); await page.waitForTimeout(800); out.push(["effect off", await mem()]);
  await page.evaluate(() => window.__hqfx.enable("contact", true)); await page.waitForTimeout(800); out.push(["effect on", await mem()]);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await page.waitForTimeout(800); out.push(["mode off", await mem()]);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: true })); await page.waitForTimeout(1500); out.push(["mode on", await mem()]);
  for (const [l, m] of out) console.log(l.padEnd(10), JSON.stringify(m));
  const [, a] = out[0], [, b] = out[1], [, c] = out[2];
  console.log(b.passes === a.passes - 1 && !b.live && c.live && c.passes === a.passes && c.textures === a.textures ? "switch ok" : "switch CHECK");
} else {
  mkdirSync(OUT, { recursive: true });
  for (const [name, v] of Object.entries(VIEWS)) {
    if (only && !only.includes(name)) continue;
    await open(v.n); await page.evaluate(() => window.__hqfx.enable("contact", false));
    const info = await setup(v); await page.waitForTimeout(3200);
    await save(`${OUT}/${name}-before.jpg`);
    await page.evaluate(() => window.__hqfx.enable("contact", true)); await page.waitForTimeout(1600);
    await save(`${OUT}/${name}-after.jpg`);
    console.log(name, JSON.stringify(info));
  }
}
console.log("errors", errors.length ? [...new Set(errors)] : "none");
await browser.close(); process.exit(errors.length ? 1 : 0);
