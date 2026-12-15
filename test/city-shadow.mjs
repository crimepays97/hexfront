// city-shadow.mjs - the order of the objects in the shadow pass: how often does the kind of mesh change from one object to the next?
// (three.js walks the scene graph without sorting there; every change can mean a new shader program lookup.)
//   node test/city-shadow.mjs      needs the running dev server
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`${BASE}/world-view.html?n=150`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
await page.waitForTimeout(3000);
const r = await page.evaluate(async () => {
  let scene = window.__hf3d.ZG; while (scene.parent) scene = scene.parent;
  const seq = []; let on = false;
  scene.traverse((o) => { if (o.isMesh) o.onBeforeShadow = function () { if (on) seq.push(this); }; });
  on = true; await new Promise((r) => setTimeout(r, 400)); on = false;
  // one frame = the objects up to the first repeat
  const first = seq[0], cut = seq.indexOf(first, 1), frame = seq.slice(0, cut > 0 ? cut : seq.length);
  const sig = (o) => (o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'S' : 'M') + '|' + o.material.uuid.slice(0, 6) + '|' + (o.geometry.attributes.color ? 'c' : '-');
  let kindChanges = 0, sigChanges = 0; const kinds = {};
  frame.forEach((o, i) => { const k = sig(o); kinds[k] = (kinds[k] ?? 0) + 1; if (i && sig(frame[i - 1]) !== k) sigChanges++; if (i && sig(frame[i - 1])[0] !== k[0]) kindChanges++; });
  return { objects: frame.length, kindChanges, sigChanges, distinct: Object.keys(kinds).length, top: Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 8) };
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
