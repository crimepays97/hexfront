// matrix-check.mjs - quick-matrices.js must give every drawn part exactly the place three.js would have given it (V676).
//   node test/matrix-check.mjs        needs the running dev server. Env: BASE_URL (default http://127.0.0.1:8801), EDGE (path of the browser)
// After every fifth picture each shown object, each bone of a shown body and each bind matrix is compared with a fresh calculation; one difference = exit code 1.
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8801";
const browser = await chromium.launch({ ...(process.env.EDGE ? { executablePath: process.env.EDGE } : { channel: "msedge" }), args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });

const install = () => {
  const H = window.__hf3d, C = H.composer, draw = C.render.bind(C), M = H.scene.matrix.constructor, K = (window.__CK = { frames: 0, checked: 0, bad: 0, names: {} });
  let n = 0;
  C.render = (...a) => {
    draw(...a); if (n++ % 5) return; K.frames++;
    const ref = new Map();
    const world = (o) => {
      let m = ref.get(o); if (m) return m;
      const l = o.matrixAutoUpdate ? new M().compose(o.position, o.quaternion, o.scale) : o.matrix;
      m = !o.matrixWorldAutoUpdate ? o.matrixWorld.clone() : o.parent ? new M().multiplyMatrices(world(o.parent), l) : l.clone();
      ref.set(o, m); return m;
    };
    const same = (what, a, b, o) => { K.checked++; for (let i = 0; i < 16; i++) if (a[i] !== b[i]) { K.bad++; let s = what; for (let p = o; p && s.length < 160; p = p.parent) s += " < " + (p.name || p.type); K.names[s] = (K.names[s] || 0) + 1; return; } };
    H.scene.traverseVisible((o) => {
      same("object", world(o).elements, o.matrixWorld.elements, o);
      if (!o.isSkinnedMesh) return;
      for (const b of o.skeleton.bones) same("bone", world(b).elements, b.matrixWorld.elements, b);
      if (o.bindMode === "attached") same("bind", new M().copy(o.matrixWorld).invert().elements, o.bindMatrixInverse.elements, o);
    });
  };
};

let bad = 0;
async function run(name, url, views) {
  const p = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  p.on("pageerror", (e) => { bad++; console.log(name, "pageerror", e.message); });
  await p.goto(`${BASE}/${url}`);
  await p.waitForFunction(() => window.__ready && window.__hf3d, null, { timeout: 90000 });
  await p.evaluate(install); await p.waitForTimeout(2500);
  for (const v of views) { await p.evaluate((q) => window.__go(q), v); await p.waitForTimeout(1500); }
  const r = await p.evaluate(() => window.__CK);
  bad += r.bad + (r.checked ? 0 : 1);
  console.log(name, `pictures ${r.frames}, compared ${r.checked}, wrong ${r.bad}`, Object.entries(r.names).slice(0, 6));
  await p.close();
}
await Promise.all([
  run("town", "world-view.html?n=200&zoom=7&flags=1&fall=1&fallat=0.8", [{ zoom: 1 }, { zoom: 13, x: 5000, y: 2000 }, { zoom: 3, yaw: 2 }, { zoom: 9, x: 6500, y: 3000 }]),
  run("performance mode", "world-view.html?n=200&zoom=7&perf=1", [{ zoom: 1 }, { zoom: 10 }]),
  run("high quality", "world-view.html?n=120&zoom=7&hq=1", [{ zoom: 1 }, { zoom: 10 }]),
  run("the fallen", "perf-view.html?n=60&dead=1.2&zoom=8", []),
]);
await browser.close();
process.exit(bad ? 1 : 0);
