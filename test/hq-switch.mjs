// hq-switch.mjs - the high-quality surfaces (public/hq-tex.js) switch on and off while the game runs, and leave nothing behind.
// Opens public/world-view.html in the normal mode, switches on, off, on again and reads after each step: how many shader programs carry
// the surfaces, how many parts of the bases wear a high-quality copy, the texture memory, errors. Needs a server for public/ (BASE_URL).
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error" || /hq textures/.test(m.text())) errors.push("console: " + m.text().slice(0, 300)); });
await page.goto(`${BASE}/world-view.html?n=0&x=5200&y=2300&zoom=6`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const read = (label) => page.evaluate(async (label) => {
  await new Promise((r) => setTimeout(r, 1200));
  const { renderer, ZG } = window.__hf3d, hq = await import("/hq-tex.js");
  let scene = ZG; while (scene.parent) scene = scene.parent;
  let copies = 0, kit = 0; scene.traverse((o) => { if (o.isMesh && o.userData.hqWas) copies++; if (o.isMesh && o.material && o.material.userData && o.material.userData.hqOn && o.geometry.attributes.aMat) kit++; });
  const progs = renderer.info.programs, withHq = progs.filter((p) => /hq[AU]/.test(p.cacheKey)).length;
  return { label, on: hq.hqReady(), programs: progs.length, programsWithSurfaces: withHq, kitMeshesOn: kit, baseCopies: copies, textureMB: hq.hqMemory(), textures: renderer.info.memory.textures };
}, label);
const set = (v) => page.evaluate((v) => { window.__hf3d.R.setQuality({ hq: v }); }, v);
const out = [await read("start")];
await set(true); await page.waitForFunction(async () => (await import("/hq-tex.js")).hqReady(), null, { timeout: 60000 }); out.push(await read("on"));
await set(false); out.push(await read("off"));
await set(true); await page.waitForFunction(async () => (await import("/hq-tex.js")).hqReady(), null, { timeout: 60000 }); out.push(await read("on again"));
for (const o of out) console.log(JSON.stringify(o));
const [a, b, c, d] = out, ok = !a.on && a.programsWithSurfaces === 0 && a.baseCopies === 0 && b.on && b.programsWithSurfaces > 0 && b.baseCopies > 0 && b.textureMB > 0 && !c.on && c.baseCopies === 0 && c.kitMeshesOn === 0 && c.textureMB === 0 && c.textures === a.textures && d.on && d.baseCopies === b.baseCopies;
console.log(ok ? "switch ok" : "switch FAILED");
console.log(errors.length ? "errors\n" + errors.join("\n") : "errors none");
await browser.close();
