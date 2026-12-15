// far-ghosts.mjs - zoomed out, no soldier may leave a stiff copy behind: a visible skinned mesh whose bones are no longer in the scene is such a copy.
//   node test/far-ghosts.mjs      needs the running dev server; prints per camera distance: visible skinned meshes, of them detached (must be 0)
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/world-view.html?n=150`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(2500);
let bad = 0;
for (const zoom of [1, 2.2, 6, 10, 2.2, 1]) {
  await page.evaluate((z) => window.__go({ x: 5700, y: 2532, zoom: z }), zoom);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
    const inScene = (o) => { for (let p = o; p; p = p.parent) if (p === scene) return true; return false; };
    const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    let skinned = 0, detached = 0, far = 0;
    scene.traverse((o) => { if (o.isSkinnedMesh && vis(o)) { skinned++; if (!inScene(o.skeleton.bones[0])) detached++; } if (o.userData && false) far++; });
    return { skinned, detached };
  });
  bad += r.detached;
  console.log("zoom", zoom, JSON.stringify(r));
}
console.log(bad === 0 ? "ok: no stiff copies" : `FAIL: ${bad} stiff copies`);
await browser.close();
process.exit(bad === 0 ? 0 : 1);
