// city-cost.mjs - what each part of the town view costs: frame time with one part switched off at a time (150 units, whole field).
//   node test/city-cost.mjs      needs the running dev server; each row is the median CPU time of R.frame() in ms over 5 s
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", N = process.env.N ?? "150", VIEW = process.env.VIEW ?? "";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/world-view.html?n=${N}${VIEW}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const run = async (name, setup) => {
  await page.evaluate(setup);
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__reset());
  await page.waitForTimeout(5000);
  const r = await page.evaluate(() => window.__perf());
  console.log(name.padEnd(34), JSON.stringify(r));
};
const GROUP = `
  const scene = (() => { let s = window.__hf3d.ZG; while (s.parent) s = s.parent; return s; })();
  window.__all = []; scene.traverse((o) => { if (o.isMesh || o.isPoints) window.__all.push(o); });
  window.__tri = (o) => { const g = o.geometry; return g ? (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 * (o.isInstancedMesh ? o.count : 1) : 0; };
  window.__show = (f, on) => { for (const o of window.__all) if (f(o)) o.visible = on; };
  window.__shadow = (on) => { for (const o of window.__all) { if (on) { if (o.__cs !== undefined) o.castShadow = o.__cs; } else { if (o.__cs === undefined) o.__cs = o.castShadow; o.castShadow = false; } } };
  window.__isLod = (o) => o.parent && o.parent.isLOD;
  window.__isUnit = (o) => o.isSkinnedMesh || o.isInstancedMesh;
  window.__isBig = (o) => !window.__isLod(o) && !window.__isUnit(o) && window.__tri(o) > 5000;
`;
await page.evaluate(GROUP);
await run("all on", () => {});
await run("no shadows", () => window.__shadow(false));
await run("shadows on again", () => window.__shadow(true));
await run("no houses (LOD)", () => window.__show(window.__isLod, false));
await run("houses back", () => window.__show(window.__isLod, true));
await run("no big meshes (>5000 tris)", () => window.__show(window.__isBig, false));
await run("big back", () => window.__show(window.__isBig, true));
await run("no units (skinned/instanced)", () => window.__show(window.__isUnit, false));
await run("units back", () => window.__show(window.__isUnit, true));
await browser.close();
