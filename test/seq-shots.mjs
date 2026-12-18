// seq-shots.mjs - an image sequence of one dev page, to show that something moves (flags, cloth, smoke, a collapse). Needs the running dev server.
//   node test/seq-shots.mjs <outdir> <name> "<path-and-query>" [count] [gapMs] ["<js to run before the first shot>"]
//   e.g. node test/seq-shots.mjs docs/packages/img/x fahnen "/world-view.html?flags=1&x=5300&y=1600&zoom=9" 3 500
// Writes <outdir>/<name>-1.png ... and prints how many pixels differ between the first and each later picture (0 = nothing moved).
// Env: BASE_URL (default http://127.0.0.1:8811), SIZE (WxH, default 1500x800), WAIT (ms before the first shot, default 2500).
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8811";
const [W, H] = (process.env.SIZE ?? "1500x800").split("x").map(Number);
const [out, name, path, count = "3", gap = "500", js] = process.argv.slice(2);
if (!out || !name || !path) { console.log('usage: node test/seq-shots.mjs <outdir> <name> "<path-and-query>" [count] [gapMs] [js]'); process.exit(1); }
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto(BASE + path);
try { await page.waitForFunction(() => window.__ready, null, { timeout: 45000 }); } catch { /* pages without the flag: the wait below is enough */ }
await page.waitForTimeout(Number(process.env.WAIT ?? 2500));
if (js) await page.evaluate(js);
const shots = [];
for (let i = 1; i <= Number(count); i++) {
  if (i > 1) await page.waitForTimeout(Number(gap));
  const buf = await page.screenshot({ path: `${out}/${name}-${i}.png` });
  shots.push(buf.toString("base64"));
}
// count differing pixels in the page itself (no image library needed)
const diffs = await page.evaluate(async (list) => {
  const load = (b) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = "data:image/png;base64," + b; });
  const ims = await Promise.all(list.map(load)), c = document.createElement("canvas"); c.width = ims[0].width; c.height = ims[0].height;
  const x = c.getContext("2d", { willReadFrequently: true }), data = ims.map((im) => { x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; });
  return data.slice(1).map((d) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - data[0][i]) + Math.abs(d[i + 1] - data[0][i + 1]) + Math.abs(d[i + 2] - data[0][i + 2]) > 24) n++; return n; });
}, shots);
console.log(name, "differing pixels against picture 1:", diffs.join(", "), "| errors", errors.length ? errors : "none");
await browser.close();
