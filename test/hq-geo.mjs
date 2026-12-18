// hq-geo.mjs - guards the material tags of the world (world-kit.js mt(), world-mats.js): tagging must never change the picture of the
// normal mode. Opens public/world-view.html and reads every geometry built with the world kit (attribute aMat):
//   hash    one number over all corner positions, normals and colours: must stay the same before and after tagging
//   mats    triangles per material; `none` should only hold what glows or is a dark opening
// Needs a server for public/ (BASE_URL, default http://localhost:8801).   node test/hq-geo.mjs [fall]
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", fall = process.argv[2] === "fall";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
await page.goto(`${BASE}/world-view.html?n=0${fall ? "&fall=1" : ""}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const out = await page.evaluate(async () => {
  const { MATS } = await import("/world-mats.js");
  let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
  let h = 2166136261 >>> 0, meshes = 0, tris = 0; const count = new Array(MATS.length).fill(0);
  const eat = (a) => { const b = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619) >>> 0; };
  scene.traverse((o) => {
    const g = o.isMesh && o.geometry, m = g && g.attributes.aMat; if (!m) return;
    meshes++; eat(g.attributes.position.array); eat(g.attributes.normal.array); eat(g.attributes.color.array);
    for (let i = 0; i < m.count; i += 3) { count[m.array[i] & 63]++; tris++; }
  });
  return { hash: h.toString(16), meshes, tris, mats: Object.fromEntries(MATS.map((x, i) => [x.key, count[i]]).filter((x) => x[1])) };
});
console.log(JSON.stringify(out));
console.log("untagged", ((out.mats.none || 0) / out.tris * 100).toFixed(1) + " %");
console.log(errors.length ? "errors\n" + errors.join("\n") : "errors none");
await browser.close();
