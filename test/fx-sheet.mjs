// Contact sheet of the pictures test/fx-shots.mjs took: one row per scene, columns muzzle / flight / hit (the middle frame of each).
// node test/fx-sheet.mjs <tag> <out.png> [scene,scene] [frame]   - needs no server, only the PNG files in test-results/fx
import { chromium } from "playwright-core";
import { readFileSync, existsSync } from "node:fs";
const [tag, out, only, frame = "1"] = process.argv.slice(2), DIR = process.env.OUT || "test-results/fx";
const scenes = (only || "ak,uzi,snp,gl,flame,jav,kol,mini,mas,tec,dro,mg,mgx,pak,mor").split(","), tags = tag.split(",");
const img = (t, s, v) => { const f = `${DIR}/${t}-${s}-${v}-${frame}.png`; return existsSync(f) ? `<img src="data:image/png;base64,${readFileSync(f).toString("base64")}">` : "<i></i>"; };
const html = `<style>body{margin:0;background:#111;color:#eee;font:13px sans-serif}.r{display:flex;align-items:center}.r b{width:70px;text-align:center}img,i{width:${tags.length > 1 ? 300 : 400}px;height:${tags.length > 1 ? 169 : 225}px;object-fit:cover;margin:1px;display:block}</style>` +
  scenes.map((s) => `<div class="r"><b>${s}</b>${tags.map((t) => ["muzzle", "flight", "hit"].map((v) => img(t, s, v)).join("")).join("<b>&rarr;</b>")}</div>`).join("");
const b = await chromium.launch({ channel: "msedge" }), p = await b.newPage({ viewport: { width: tags.length > 1 ? 1960 : 1290, height: 400 } });
await p.setContent(html); await p.screenshot({ path: out, fullPage: true }); await b.close(); console.log("sheet", out);
