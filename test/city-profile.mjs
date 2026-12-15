// city-profile.mjs - where the triangles and draw calls of the town view come from (by source of the mesh), for the performance package.
//   node test/city-profile.mjs [overview|town-z6|town-z10|street]      needs the running dev server
import { chromium } from "playwright-core";
import { VIEWS } from "./world-shots.mjs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", which = process.argv[2] ?? "overview";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const p = new URLSearchParams(); for (const [k, v] of Object.entries(VIEWS[which])) p.set(k, String(v));
await page.goto(`${BASE}/world-view.html?${p}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const rows = await page.evaluate(() => {
  let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
  const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const g = {};
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints) || !vis(o) || !o.geometry) return;
    const geo = o.geometry, n = (geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3 * (o.isInstancedMesh ? o.count : 1);
    // source: the nearest ancestor with a name, else the kind of parent
    let key = o.isInstancedMesh ? 'instanced' : o.isSkinnedMesh ? 'skinned' : o.isPoints ? 'points' : 'mesh';
    key += (o.parent && o.parent.isLOD ? '/lod' : '') + (o.castShadow ? '/shadow' : '') + (o.material && o.material.transparent ? '/transp' : '');
    const t = (o.parent && o.parent.name) || (o.parent && o.parent.parent && o.parent.parent.name) || ''; if (t) key += ' [' + t + ']';
    const r = (g[key] ??= { calls: 0, tris: 0 }); r.calls++; r.tris += n;
  });
  return Object.entries(g).sort((a, b) => b[1].tris - a[1].tris).slice(0, 16).map(([k, v]) => ({ k, calls: v.calls, tris: Math.round(v.tris) }));
});
console.log(which); for (const r of rows) console.log(String(r.tris).padStart(9), String(r.calls).padStart(5), r.k);
if (process.env.TOP) {
  const top = await page.evaluate((LIM) => {
    let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
    const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const out = [];
    scene.traverse((o) => { if (!o.isMesh || !vis(o) || !o.geometry || o.isInstancedMesh || o.isSkinnedMesh) return; const geo = o.geometry, n = (geo.index ? geo.index.count : geo.attributes.position.count) / 3; const chain = []; for (let q = o; q && chain.length < 5; q = q.parent) chain.push(q.type + (q.name ? ':' + q.name : '')); const bb = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox); out.push({ n: Math.round(n), chain: chain.join('<'), sh: o.castShadow, w: Math.round(bb.max.x - bb.min.x), h: Math.round(bb.max.z - bb.min.z), y: Math.round(o.position.y), wx: Math.round(o.getWorldPosition(new window.__hf3d.ZG.position.constructor()).x), wz: Math.round(o.getWorldPosition(new window.__hf3d.ZG.position.constructor()).z), mat: o.material && (o.material.name || o.material.type) }); });
    return out.sort((a, b) => b.n - a.n).slice(0, LIM);
  }, Number(process.env.TOP));
  for (const t of top) console.log(String(t.n).padStart(8), t.sh ? 'S' : '-', `${t.w}x${t.h}`, `@${t.wx},${t.wz}`, t.mat);
}
console.log(JSON.stringify(await page.evaluate(() => window.__stats())));
await browser.close();
