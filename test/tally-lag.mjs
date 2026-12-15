// tally-lag.mjs - frame times while the briefing at the end of a match shows the uncovered simulation (R.sim in render3d.js, sim-view.js).
//   node test/tally-lag.mjs      needs the running dev server; real time between frames (no frame limit), 150 units
// Prints: normal view, the first 10 frames after R.sim(1) (the one-off cost), then the steady state with the model view on.
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", N = process.env.N ?? "150", Q = process.env.Q ?? "";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${BASE}/world-view.html?n=${N}${Q}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const res = await page.evaluate(async () => {
  const frames = (ms) => new Promise((res) => { const d = []; let last = performance.now(), end = last + ms; const f = (t) => { d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(d); }; requestAnimationFrame(f); });
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return +s[s.length >> 1].toFixed(1); };
  const p95 = (a) => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(s.length * 0.95)].toFixed(1); };
  const before = (await frames(3000)).slice(5);
  window.__hf3d.R.sim(1);
  const first = await frames(2500);
  const steady = (await frames(4000)).slice(5);
  window.__hf3d.R.sim(0);
  return { before: { median: med(before), p95: p95(before) }, first10: first.slice(0, 10).map((x) => +x.toFixed(0)), worstFirst: +Math.max(...first).toFixed(0), steady: { median: med(steady), p95: p95(steady), max: +Math.max(...steady).toFixed(0) } };
});
console.log(JSON.stringify(res)); console.log("errors", errors.length ? errors : "none");
await browser.close();
