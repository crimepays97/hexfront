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
const set = (v) => page.evaluate((v) => { window.__hf3d.R.setQuality({ hq: v, tex: v }); }, v);
// Waits for the FINISHED state, not for the first sign of it. (Until 18.12.2026 this was waitForFunction(async () => (await import(...)).hqReady()):
// Playwright does not await a promise there, a promise is truthy, so the wait returned at once and the first read of "on" caught the pictures
// still on their way whenever they took longer than the 1.2 s pause of read(); the effect modules (hq-fx/all.js, loaded on first use) joined later still.)
// Finished = the mode reads as wanted AND the effect modules (hq-fx/all.js) have begun to register AND the state (textures on the card, number of effects) stood still for six samples of 0.3 s.
async function settle(want, label) {
  const t0 = Date.now(); let last = "", same = 0, s;
  while (Date.now() - t0 < 60000) {
    s = await page.evaluate(() => ({ on: window.__hq.on, wanted: window.__hq.wanted, err: window.__hq.fehler, fx: window.__hqfx ? window.__hqfx.list().length : 0, textures: window.__hf3d.renderer.info.memory.textures }));
    const done = s.on === want && (!want || s.fx > 0), key = JSON.stringify(s);
    same = done && key === last ? same + 1 : 0; last = key;
    if (same >= 6) return s;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`hq-switch: "${label}" not settled after 60 s (wanted on=${want}; last state ${JSON.stringify(s)})`);
}
const out = [await read("start")];
await set(true); await settle(true, "on"); out.push(await read("on"));
await set(false); await settle(false, "off"); out.push(await read("off"));
await set(true); await settle(true, "on again"); out.push(await read("on again"));
for (const o of out) console.log(JSON.stringify(o));
const [a, b, c, d] = out, ok = !a.on && a.programsWithSurfaces === 0 && a.baseCopies === 0 && b.on && b.programsWithSurfaces > 0 && b.baseCopies > 0 && b.textureMB > 0 && !c.on && c.baseCopies === 0 && c.kitMeshesOn === 0 && c.textureMB === 0 && c.textures === a.textures && d.on && d.baseCopies === b.baseCopies && d.textures === b.textures && d.textureMB === b.textureMB;
console.log(ok ? "switch ok" : "switch FAILED");
console.log(errors.length ? "errors\n" + errors.join("\n") : "errors none");
await browser.close();
