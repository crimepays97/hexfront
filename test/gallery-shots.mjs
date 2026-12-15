// gallery-shots.mjs - screenshots of the model gallery (public/gallery.html) for before/after comparisons. Needs the running dev server.
//   node test/gallery-shots.mjs <tag> "<name>=<query>" ["<name>=<query>" ...]
//   e.g. node test/gallery-shots.mjs vorher "reihe=k=row&cols=7" "panzer-feuer=k=kol&state=fire&t=100"
// Env: BASE_URL (default http://localhost:8801), OUT (default test-results/gallery), SIZE (WxH, default 1600x900), STATS=1 prints the model numbers.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8801", OUT = process.env.OUT ?? "test-results/gallery";
const [W, H] = (process.env.SIZE ?? "1600x900").split("x").map(Number);
const [tag, ...jobs] = process.argv.slice(2);
if (!tag || !jobs.length) { console.log('usage: node test/gallery-shots.mjs <tag> "<name>=<query>" ...'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
for (const job of jobs) {
  const i = job.indexOf("="), name = job.slice(0, i), query = job.slice(i + 1);
  await page.goto(`${BASE}/gallery.html?bare=1&${query}`);
  try { await page.waitForFunction(() => window.__ready, null, { timeout: 45000 }); } catch { console.log('FEHLER', name, 'Seite wurde nicht fertig', errors); continue; }
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${tag}-${name}.png` });
  console.log("shot", `${OUT}/${tag}-${name}.png`);
  if (process.env.STATS) console.log(JSON.stringify(await page.evaluate(() => window.__stats)));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
