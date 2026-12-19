// hq-ground.mjs - pictures of oil under wrecks (public/hq-fx/oil.js) and of the dust of vehicles and impacts (public/hq-fx/dust.js).
//   node test/hq-ground.mjs oil  <dir>    wreck over time (1 s, 3 s, 8 s), flat and steep view, two wrecks side by side; before/after with the effect off
//   node test/hq-ground.mjs dust <dir>    a tank and a jeep driving by, a column, a shell impact; before/after with the effect off
// Needs the dev server. Env: BASE_URL (default http://127.0.0.1:8906). world-view.html has no wrecks, particles or driving units: the page is patched in
// memory on its way to the browser (nothing on disk changes) so that the test can fill WR / PT / S.fx and move units. Edge headless, 1600 x 900, JPG.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8906", mode = process.argv[2] ?? "oil", dir = process.argv[3] ?? "out";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.route("**/world-view.html*", async (route) => {
  let html = await (await route.fetch()).text();
  const need = (a, b) => { if (!html.includes(a)) throw new Error("anchor missing: " + a); html = html.replace(a, b); };
  need("const S = { ph: 'bat', sh: [], bu: [], fx: [] };", "const S = { ph: 'bat', sh: [], bu: [], fx: [] }; window.__S = S; window.__L = L; window.__WR = []; window.__PT = []; window.__CR = []; window.__tickf = 0; window.__tick = 0; window.__driven = [];\n" +
    "window.__hook = (now, dt) => { window.__tickf += dt * 60; window.__tick = Math.floor(window.__tickf); for (const d of window.__driven) { d.u.x += d.vx * dt; d.u.y += d.vy * dt; if (d.u.x > d.xmax) d.u.x = d.xmin; } for (let i = S.fx.length - 1; i >= 0; i--) { S.fx[i].l -= dt; if (S.fx[i].l <= 0) S.fx.splice(i, 1); } };");
  need("R.frame({ S,", "window.__hook(now, dt); R.frame({ tick: window.__tick, S,");
  need("CR: [], WR: window.__WR || [], CP: [], PT: []", "CR: window.__CR, WR: window.__WR, CP: [], PT: window.__PT");
  await route.fulfill({ response: await route.fetch(), body: html, contentType: "text/html" });
});
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(`${BASE}/world-view.html?n=0&hq=1&x=2200&y=2532&zoom=1`);
await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
await wait(3000);
if (process.env.ONLY) await page.evaluate((keep) => { for (const n of window.__hqfx.list()) if (n !== keep) window.__hqfx.enable(n, false); }, process.env.ONLY); // ONLY=oil: every other effect off, so the picture shows this one alone
const shot = async (name) => { await page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 90 }); console.log("shot", name); };
const go = (v) => page.evaluate((v) => window.__go(v), v);
const fx = (name, on) => page.evaluate(([n, o]) => window.__hqfx.enable(n, o), [name, on]);
const addWreck = (kind, x, y, a, id) => page.evaluate(([kind, x, y, a, id]) => window.__WR.push({ id, x, y, kind, a, team: 0, fire: false, t: window.__tick }), [kind, x, y, a, id]);
const clearAll = () => page.evaluate(() => { window.__WR.length = 0; window.__L.length = 0; window.__driven.length = 0; window.__PT.length = 0; window.__S.fx.length = 0; });
const addUnit = (t, x, y, a, id, vx = 0, vy = 0) => page.evaluate(([t, x, y, a, id, vx, vy]) => { const u = { id, t, team: 0, x, y, w: "ak", hp: 50, mh: 50, a }; window.__L.push(u); if (vx || vy) window.__driven.push({ u, vx, vy, xmin: x - 900, xmax: x + 900 }); }, [t, x, y, a, id, vx, vy]);

if (mode === "cost") {
  // 12 wrecks and 8 vehicles driving, view over them; frame time (median ms) with the effect on and off, three rounds each, alternating
  await clearAll(); await go({ x: 2200, y: 2500, zoom: 7, tilt: 0.5, yaw: 0.3 });
  for (let i = 0; i < 12; i++) await addWreck(["zar", "tec", "btr", "kol"][i % 4], 2000 + (i % 4) * 130, 2420 + Math.floor(i / 4) * 120, i * 0.7, 100 + i);
  for (let i = 0; i < 8; i++) await addUnit(i % 2 ? "btr" : "zar", 1500 + i * 60, 2450 + i * 25, 0, 20 + i, 170, 0);
  await wait(8000);
  const run = async () => { await wait(500); await page.evaluate(() => window.__reset()); await wait(5000); return (await page.evaluate(() => window.__perf())).frameMedian; };
  const res = {};
  for (const n of ["oil", "dust"]) { const d = []; for (let k = 0; k < 3; k++) { await fx(n, true); const a = await run(); await fx(n, false); const b = await run(); await fx(n, true); d.push(+(a - b).toFixed(2)); } res[n] = d; console.log(n, "cost per round (ms)", d.join(" ")); }
  console.log("costs", JSON.stringify(await page.evaluate(() => window.__hqfx.costs())));
} else if (mode === "oilclose") {
  await clearAll(); await addWreck("zar", 2200, 2532, 0.4, 101); await go({ x: 2200, y: 2532, zoom: 30, tilt: 0.45, yaw: 0.3 }); await fx("oil", false); await wait(9000); await shot("06-off-close");
  await fx("oil", true); await wait(6000); await shot("06-on-close");
} else if (mode === "oil") {
  await clearAll(); await go({ x: 2200, y: 2532, zoom: 13, tilt: 0.55, yaw: 0.3 });
  for (const off of [true, false]) await fx("oil", !off); // warm shaders both ways
  await fx("oil", false); await addWreck("zar", 2200, 2532, 0.4, 101); await wait(1200); await shot("00-off-zar");
  await fx("oil", true); await wait(300);
  // time series: a new wreck every run so the spread starts at 0
  await clearAll(); await addWreck("zar", 2200, 2532, 0.4, 101); const t0 = Date.now();
  for (const s of [1, 3, 8]) { await wait(Math.max(0, s * 1000 - (Date.now() - t0))); await shot(`01-on-zar-${s}s`); }
  await go({ x: 2200, y: 2532, zoom: 13, tilt: 0.14, yaw: 0.3 }); await wait(600); await shot("02-on-zar-flat");
  await go({ x: 2200, y: 2532, zoom: 9, tilt: 1.5, yaw: 0.3 }); await wait(600); await shot("03-on-zar-steep");
  await fx("oil", false); await wait(400); await shot("03-off-zar-steep");
  await fx("oil", true);
  await clearAll(); await addWreck("zar", 2130, 2532, 0.4, 101); await addWreck("tec", 2290, 2540, 2.2, 202); await addWreck("btr", 2210, 2640, 1.1, 303);
  await go({ x: 2210, y: 2570, zoom: 9, tilt: 0.5, yaw: 0.3 }); await wait(8000); await shot("04-on-three");
  await fx("oil", false); await wait(400); await shot("04-off-three");
  await fx("oil", true);
  await go({ x: 2210, y: 2570, zoom: 4, tilt: 0.6 }); await wait(500); await shot("05-on-normal-view");
} else if (mode === "dust") {
  await clearAll();
  const view = async (v) => { await go(v); await wait(300); };
  // a tank and a jeep driving from left to right, seen from the side
  await addUnit("zar", 1900, 2480, 0, 11, 150, 0); await addUnit("tec", 1700, 2600, 0, 12, 275, 0);
  await view({ x: 1800, y: 2540, zoom: 11, tilt: 0.45, yaw: 0.3 });
  for (const on of [false, true]) {
    await fx("dust", on); await page.evaluate(() => { for (const d of window.__driven) { d.u.x = d.xmin + 650; } }); await wait(1800);
    await shot(`01-${on ? "on" : "off"}-side`);
  }
  await clearAll(); for (let i = 0; i < 4; i++) await addUnit(i % 2 ? "btr" : "zar", 1300 + i * 70, 2500 + (i % 2) * 30, 0, 20 + i, 170, 0);
  await view({ x: 1700, y: 2500, zoom: 9, tilt: 0.5, yaw: 0.3 });
  for (const on of [false, true]) { await fx("dust", on); await page.evaluate(() => { let k = 0; for (const d of window.__driven) { d.u.x = 1300 + k++ * 70; } }); await wait(2600); await shot(`02-${on ? "on" : "off"}-column`); }
  await clearAll(); await view({ x: 2200, y: 2400, zoom: 7, tilt: 0.5, yaw: 0.3 });
  for (const on of [false, true]) {
    await fx("dust", on);
    await page.evaluate(() => { window.__S.fx.push({ x: 2200, y: 2540, sp: 150, l: 0.35 }); window.__S.fx.push({ x: 2200, y: 2540, wave: 170, l: 0.5, m: 0.5 }); });
    await wait(900); await shot(`03-${on ? "on" : "off"}-impact-1s`); await wait(1300); await shot(`03-${on ? "on" : "off"}-impact-2s`);
    await wait(3000);
  }
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
