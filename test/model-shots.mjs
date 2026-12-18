// model-shots.mjs - screenshots of any development page (model-view.html, gallery.html, ...) for model reviews. Needs the running dev server.
//   node test/model-shots.mjs <outdir> "<name>=<path-and-query>" ...
//   e.g. node test/model-shots.mjs test-results/models "smu=/model-view.html?w=smu&zoom=3&yaw=0"
// Env: BASE_URL (default http://localhost:8801), SIZE (WxH, default 1200x800), WAIT (ms after load, default 1200).
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", [W, H] = (process.env.SIZE ?? "1200x800").split("x").map(Number), WAIT = Number(process.env.WAIT ?? 1200);
const [out, ...jobs] = process.argv.slice(2);
if (!out || !jobs.length) { console.log('usage: node test/model-shots.mjs <outdir> "<name>=<path-and-query>" ...'); process.exit(1); }
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
for (const job of jobs) {
  const i = job.indexOf("="), name = job.slice(0, i), url = job.slice(i + 1);
  await page.goto(BASE + url); await page.waitForTimeout(WAIT);
  await page.screenshot({ path: `${out}/${name}.png` }); console.log("shot", `${out}/${name}.png`);
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
