// tally-ride.mjs - frame times while the camera rides over the field as in the briefing (tally.js: R.focus along the reading line, zoom 1.8),
// once in the normal view and once with the model view on (R.sim(1)). Needs the running dev server, 150 units, no frame limit.
//   node test/tally-ride.mjs      PROFILE=1 adds a CPU profile of the model-view ride (top functions)
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", N = process.env.N ?? "150";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.addInitScript(() => { window.requestIdleCallback = (f) => setTimeout(() => f({ timeRemaining: () => 10 }), 30); }); // uncapped frames leave no idle time: stand-in for the idle time of a real match
const errors = []; page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${BASE}/world-view.html?n=${N}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(Number(process.env.WARM ?? 15000)); // a real match runs minutes before the briefing: the idle warm-up of the edges has time
const ride = (sim) => page.evaluate(async (sim) => {
  const R = window.__hf3d.R, W = 11400, H = 5064, secs = 8;
  if (sim) R.sim(1);
  const d = []; let last = performance.now(); const t0 = last;
  await new Promise((res) => { const f = (t) => { d.push(t - last); last = t; const k = Math.min(1, (t - t0) / (secs * 1000)); R.focus(W * (0.27 + 0.46 * k), H / 2, 1.8); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
  if (sim) R.sim(0);
  const s = [...d.slice(5)].sort((a, b) => a - b), at = (q) => +s[Math.floor(s.length * q)].toFixed(1);
  return { frames: d.length, median: at(0.5), p95: at(0.95), p99: at(0.99), max: +s[s.length - 1].toFixed(0), over33: d.filter((x) => x > 33).length };
}, sim);
console.log("normal ", JSON.stringify(await ride(false)));
await page.waitForTimeout(1500);
let cdp;
if (process.env.PROFILE) { cdp = await page.context().newCDPSession(page); await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); }
console.log("model  ", JSON.stringify(await ride(true)));
if (cdp) {
  const { profile } = await cdp.send("Profiler.stop"), self = new Map(), by = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas; profile.samples.forEach((id, i) => { const n = by.get(id), k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) ?? 0) + dt[i] / 1000); });
  console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${v.toFixed(0)} ms  ${k}`).join("\n"));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
