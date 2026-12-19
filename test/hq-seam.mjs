// hq-seam.mjs - looks for a hard, exactly horizontal edge across the whole picture in high-quality mode (a bright band / veil on one side only).
//   node test/hq-seam.mjs [dir]     scenes: oil close (wreck, flat), explosion on ground; env OFF=name,name switches hq-fx effects off first
// Measure: mean brightness per image row (smoothed over 3 columns-free rows),  Needs the dev server (BASE_URL, default http://127.0.0.1:8957).
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8957", dir = process.argv[2] ?? "out/seam", LIMIT = 1.3;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.route("**/world-view.html*", async (route) => {
  let html = await (await route.fetch()).text();
  const need = (a, b) => { if (!html.includes(a)) throw new Error("anchor missing: " + a); html = html.replace(a, b); };
  need("const S = { ph: 'bat', sh: [], bu: [], fx: [] };", "const S = { ph: 'bat', sh: [], bu: [], fx: [] }; window.__S = S; window.__L = L; window.__WR = []; window.__PT = []; window.__CR = []; window.__tickf = 0; window.__tick = 0;\n" +
    "window.__hook = (now, dt) => { window.__tickf += dt * 60; window.__tick = Math.floor(window.__tickf); for (let i = S.fx.length - 1; i >= 0; i--) { S.fx[i].l -= dt; if (S.fx[i].l <= 0) S.fx.splice(i, 1); } };");
  need("R.frame({ S,", "window.__hook(now, dt); R.frame({ tick: window.__tick, S,");
  need("CR: [], WR: window.__WR || [], CP: [], PT: []", "CR: window.__CR, WR: window.__WR, CP: [], PT: window.__PT");
  await route.fulfill({ response: await route.fetch(), body: html, contentType: "text/html" });
});
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(`${BASE}/world-view.html?n=0&hq=1&x=2200&y=2532&zoom=1`);
await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
await wait(3000);
for (const n of (process.env.OFF ?? "").split(",").filter(Boolean)) await page.evaluate((n) => window.__hqfx.enable(n, false), n);
const go = (v) => page.evaluate((v) => window.__go(v), v);
// returns { y, ratio, step }: row of the largest jump, its size relative to the mean jump, and the jump itself (0..255)
const measure = async (name) => {
  const buf = await page.screenshot({ type: "png" });
  writeFileSync(`${dir}/${name}.png`, buf);
  const r = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, L = (x, y) => { const i = (y * W + x) * 4; return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; };
    // per pair of rows: the MEDIAN over all columns of the brightness difference. Texture and objects average out; a seam over the whole width does not.
    const col = new Float32Array(W), ms = [0]; for (let y = 1; y < c.height; y++) { for (let x = 0; x < W; x++) col[x] = L(x, y) - L(x, y - 1); ms.push(Array.from(col).sort((a, b) => a - b)[W >> 1]); }
    // a seam is a spike of that median over its neighbours (a smooth gradient, e.g. of the tilt-shift, is not)
    let max = 0, at = 0; for (let y = 6; y < c.height - 6; y++) { let nb = 0; for (let k = 2; k <= 5; k++) nb += ms[y - k] + ms[y + k]; const sp = Math.abs(ms[y] - nb / 8); if (sp > max) { max = sp; at = y; } }
    return { y: at, spike: +max.toFixed(2) };
  }, buf.toString("base64"));
  console.log(name.padEnd(12), JSON.stringify(r), r.spike > LIMIT ? "SEAM" : "ok");
  return r;
};
let bad = 0;
const check = async (name) => { const r = await measure(name); if (r.spike > LIMIT) bad++; };
await page.evaluate(() => window.__WR.push({ id: 101, x: 2200, y: 2532, kind: "zar", a: 0.4, team: 0, fire: false, t: window.__tick }));
await go({ x: 2200, y: 2532, zoom: 30, tilt: 0.45, yaw: 0.3 }); await wait(8000); await check("oil-close");
await go({ x: 2200, y: 2532, zoom: 13, tilt: 0.55, yaw: 0.3 }); await wait(800); await check("oil-mid");
await go({ x: 2200, y: 2532, zoom: 20, tilt: 0.9, yaw: 0.3 }); await wait(800); await check("oil-steep");
await go({ x: 2200, y: 2532, zoom: 4, tilt: 0.6, yaw: 0.3 }); await wait(800); await check("normal");
if (errors.length) console.log(errors.join("\n"));
await browser.close();
console.log(bad ? `seam: ${bad} scene(s) with an edge` : "seam ok"); process.exit(bad ? 1 : 0);
