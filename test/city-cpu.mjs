// city-cpu.mjs - CPU profile of the town view: which functions take the time (self time, top 25), 150 units.
//   node test/city-cpu.mjs [query]      needs the running dev server; query e.g. "&zoom=6"
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", N = process.env.N ?? "150", Q = process.argv[2] ?? "";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/world-view.html?n=${N}${Q}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const cdp = await page.context().newCDPSession(page);
await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
await cdp.send("Profiler.start"); await page.waitForTimeout(6000);
const { profile } = await cdp.send("Profiler.stop");
const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
const dt = profile.timeDeltas; let total = 0;
profile.samples.forEach((id, i) => { const n = byId.get(id), f = n.callFrame, key = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber + 1}`; self.set(key, (self.get(key) ?? 0) + dt[i]); total += dt[i]; });
const rows = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
for (const [k, v] of rows) console.log((v / total * 100).toFixed(1).padStart(5) + "%", k);
if (process.env.CALLERS) { // who calls the function that matches CALLERS: the chains of callers with their share of all samples
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const chains = new Map();
  profile.samples.forEach((id, i) => { const f = byId.get(id).callFrame; if (f.functionName !== process.env.CALLERS) return; const ch = []; for (let q = parent.get(id), k = 0; q && k < 7; q = parent.get(q), k++) { const g = byId.get(q).callFrame; ch.push(`${g.functionName || "(anon)"}@${g.url.split("/").pop()}:${g.lineNumber + 1}`); } const key = ch.join(" < "); chains.set(key, (chains.get(key) ?? 0) + dt[i]); });
  for (const [k, v] of [...chains.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log((v / total * 100).toFixed(1).padStart(5) + "%", k);
}
await browser.close();
