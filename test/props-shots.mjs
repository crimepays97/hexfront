// props-shots.mjs - pictures and triangle counts of the props in public/world-props.js (public/props-view.html). Needs the running dev server.
//   node test/props-shots.mjs [indices] [yaw] [pitch] [v]   overview plus one close picture per piece (or only the listed indices, e.g. 0,5,9)
// Output: test-results/props/overview.png and <index>-<name>.png (1600 x 900); prints triangles per piece, the worst case over 60 seeds and console errors.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", dir = "test-results/props";
const only = process.argv[2] && process.argv[2] !== "all" ? process.argv[2].split(",").map(Number) : null, yaw = process.argv[3], pitch = process.argv[4], vv = process.argv[5];
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
const open = async (qs) => { await page.goto(`${BASE}/props-view.html?${qs}`); await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await page.waitForTimeout(500); };
await open("");
const names = await page.evaluate(() => window.__names), counts = await page.evaluate(() => window.__counts);
if (!only) await page.screenshot({ path: `${dir}/overview.png` });
const stress = await page.evaluate(() => window.__stress());
for (const [i, [n, lo, hi]] of stress.entries()) console.log(String(i).padStart(2), n.padEnd(12), "shown", JSON.stringify(counts[n]), "min", lo, "max", hi);
for (let i = 0; i < names.length; i++) {
  if (only && !only.includes(i)) continue;
  await open(`i=${i}` + (yaw ? `&yaw=${yaw}` : "") + (pitch ? `&pitch=${pitch}` : "") + (vv ? `&v=${vv}` : ""));
  await page.screenshot({ path: `${dir}/${i}-${names[i]}${yaw ? "-y" + yaw : ""}${vv ? "-v" + vv : ""}.png` });
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
