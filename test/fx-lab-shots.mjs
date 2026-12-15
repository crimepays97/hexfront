// Pictures of the development view /fx-lab.html (shot effects with the real models): for every weapon the frozen moment of the shot with the
// anchor marks on (magenta = muzzle, turquoise = rear end of a tube), and the table of the anchor places as shot-fx.js found them.
//   node test/fx-lab-shots.mjs [ak,kol,...]     -> test-results/fx/lab-<weapon>.png, test-results/fx/lab-sheet.png, test-results/fx/anchors.json
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", OUT = process.env.OUT ?? "test-results/fx";
const guns = (process.argv[2] || "ak,uzi,snp,gl,jav,kol,mini,mas,tec,dro,mg,mgx,pak").split(",");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }), log = [], table = {}, shots = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
p.on("console", (m) => { if (m.type() === "error") log.push("console " + m.text().slice(0, 200)); });
for (const w of guns) {
  const big = !["ak", "uzi", "snp", "gl", "jav"].includes(w);
  await p.goto(`${BASE}/fx-lab.html?w=${w}&auto=0&fxmark=1&d=${big ? 300 : 150}&zoom=${big ? 1.5 : 2.1}&yaw=0.5&pitch=0.3`);
  await p.waitForFunction(() => window.lab && window.lab.me, null, { timeout: 30000 });
  await p.waitForTimeout(700);
  await p.evaluate(() => { window.lab.fire(); });
  await p.waitForTimeout(50); // a few pictures on: flash, casing, the round on its way
  await p.evaluate(() => { document.getElementById("rate").value = 0; });
  await p.waitForTimeout(200);
  Object.assign(table, Object.fromEntries((await p.evaluate(() => window.lab.table())).map((r) => [r.key, r])));
  const buf = await p.screenshot({ path: `${OUT}/lab-${w}.png` }); shots.push([w, buf.toString("base64")]);
  console.log("lab", w);
}
writeFileSync(`${OUT}/anchors.json`, JSON.stringify(table, null, 1));
await p.goto("about:blank"); await p.setViewportSize({ width: 1290, height: 400 });
await p.setContent(`<style>body{margin:0;background:#111;color:#eee;font:13px sans-serif;display:flex;flex-wrap:wrap}div{width:430px}img{width:430px;display:block}b{display:block;padding:2px 6px}</style>` + shots.map(([w, s]) => `<div><b>${w}</b><img src="data:image/png;base64,${s}"></div>`).join(""));
await p.screenshot({ path: `${OUT}/lab-sheet.png`, fullPage: true });
console.log("anchors", Object.keys(table).length, "errors", log.length ? log.slice(0, 6) : "none");
await browser.close();
