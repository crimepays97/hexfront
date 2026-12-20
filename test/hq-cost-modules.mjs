// hq-cost-modules.mjs - frame time of the high-quality mode per module (docs/packages/aaa-grafik/kosten-19-12.md).
// Needs the dev server. Env: BASE_URL (default http://127.0.0.1:8906). world-view.html has no wrecks, particles or driving units: the page is patched in
// memory on its way to the browser (nothing on disk changes) so that the test can fill WR / PT / S.fx and move units. Edge headless, 1600 x 900, JPG.
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8906", FRAMES = +(process.env.FRAMES ?? 240), ROUNDS = +(process.env.ROUNDS ?? 2);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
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


// scene: 12 wrecks and 8 vehicles driving past, one camera; the same for every measurement. Frame time = median gap between two frames (window.__perf) over >= FRAMES frames.
await clearAll(); await go({ x: 2200, y: 2500, zoom: 7, tilt: 0.5, yaw: 0.3 });
for (let i = 0; i < 12; i++) await addWreck(["zar", "tec", "btr", "kol"][i % 4], 2000 + (i % 4) * 130, 2420 + Math.floor(i / 4) * 120, i * 0.7, 100 + i);
for (let i = 0; i < 8; i++) await addUnit(i % 2 ? "btr" : "zar", 1500 + i * 60, 2450 + i * 25, 0, 20 + i, 170, 0);
await wait(8000);
const renderer = await page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"); const e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "unknown"; });
const measure = async () => { await wait(300); await page.evaluate(() => window.__reset()); await page.waitForFunction((n) => { try { return window.__perf().frames >= n; } catch { return false; } }, FRAMES, { timeout: 180000 }); const p = await page.evaluate(() => window.__perf()); return { ms: p.frameMedian, p95: p.frameP95, frames: p.frames }; };
const names = await page.evaluate(() => window.__hqfx.list());
const res = { all: [], off: Object.fromEntries(names.map((n) => [n, []])) };
for (let r = 0; r < ROUNDS; r++) {
  res.all.push(await measure());
  for (const n of names) { await fx(n, false); res.off[n].push(await measure()); await fx(n, true); }
  console.log("round", r + 1, "of", ROUNDS, "done");
}
res.all.push(await measure());
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const base = med(res.all.map((x) => x.ms));
const rows = names.map((n) => ({ n, off: med(res.off[n].map((x) => x.ms)), frames: Math.min(...res.off[n].map((x) => x.frames)) })).map((r) => ({ ...r, saved: base - r.off })).sort((a, b) => b.saved - a.saved);
console.log("renderer", renderer);
console.log("all on (median ms of", res.all.length, "runs):", base.toFixed(2), "runs:", res.all.map((x) => x.ms.toFixed(2)).join(" "), "frames per run >=", Math.min(...res.all.map((x) => x.frames)));
console.log("| Modul | ms gespart wenn aus | Bildzeit ohne das Modul (ms) | Bilder je Lauf |"); console.log("|---|---|---|---|");
for (const r of rows) console.log(`| ${r.n} | ${r.saved.toFixed(2)} | ${r.off.toFixed(2)} | ${r.frames} |`);
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
