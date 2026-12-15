// city-mats.mjs - which materials are shared between different kinds of mesh (plain / instanced / skinned / vertex colours).
// three.js has to pick the shader program again every time such a material is drawn after a mesh of another kind (measured: getParameters 28 % of CPU).
//   node test/city-mats.mjs      needs the running dev server
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/world-view.html?n=150`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const out = await page.evaluate(() => {
  let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
  const m = new Map(), kinds = new Map();
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints) || !o.visible || !o.geometry) return;
    const k = (o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'S' : 'M') + (o.geometry.attributes.color ? 'c' : '') + (o.material.vertexColors ? 'v' : '');
    const mat = o.material, e = m.get(mat) ?? { n: 0, kinds: new Set(), type: mat.type, hasObc: !!mat.onBeforeCompile && mat.onBeforeCompile.toString().length > 60, key: mat.customProgramCacheKey ? mat.customProgramCacheKey() : '' };
    e.n++; e.kinds.add(k); m.set(mat, e);
  });
  const rows = [...m.values()].map((e) => ({ n: e.n, kinds: [...e.kinds].join(','), type: e.type, obc: e.hasObc, key: String(e.key).slice(0, 30) }));
  return { shared: rows.filter((r) => r.kinds.includes(',')).sort((a, b) => b.n - a.n), total: rows.length, objects: rows.reduce((a, r) => a + r.n, 0), byKind: rows.reduce((a, r) => (a[r.kinds] = (a[r.kinds] ?? 0) + r.n, a), {}) };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
