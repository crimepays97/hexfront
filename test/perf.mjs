// perf.mjs - frame time of the real renderer with many units (public/perf-view.html). Needs the running dev server.
//   node test/perf.mjs            150 units, whole field and zoom 6, 8 s each
// Env: BASE_URL (default http://localhost:8801), N (units, default 150), SECS (default 8), SHOT (file prefix for a screenshot of each view).
// The frame rate limit of the browser is switched off, so "frame" is the real time between two frames (GPU included), "cpu" the time inside R.frame().
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", N = process.env.N ?? "150", SECS = Number(process.env.SECS ?? 8);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
for (const [name, query] of [["feld", ""], ["zoom6", "&zoom=6"], ["zoom10", "&zoom=10"]]) {
  await page.goto(`${BASE}/perf-view.html?n=${N}${query}${process.env.EXTRA ?? ""}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.evaluate(() => window.__reset());
  await page.waitForTimeout(SECS * 1000);
  console.log(name, JSON.stringify(await page.evaluate(() => window.__perf())));
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${name}.png` });
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
