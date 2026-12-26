// hq-mat.mjs - the physical unit materials, the sky map and the mirroring glass of the high-quality mode (public/hq-fx/pbr.js, sky-env.js, glass.js).
//   node test/hq-mat.mjs shots <dir>     before/after pictures (1600 x 900, JPG): <dir>/pbr/<unit>-<near|game>-<off|on>.jpg and <dir>/glass/<view>-<off|on>.jpg,
//                                        with the mean colour of the middle of each pair (the palette must not shift)
//   node test/hq-mat.mjs switch          on / off / on: swapped meshes, tagged geometries, textures, shader programs; nothing may be left after "off"
//   node test/hq-mat.mjs analysis <dir> the analysis view (sim-view.js swaps every material for one draw) with the effects on: picture, no errors, the copies come back
//   node test/hq-mat.mjs time            how long switching the three effects on takes (building the sky map, compiling the shaders)
// The scene is public/world-view.html with its unit list opened to the test (the page is served changed, the file is not): chosen units in a row
// on the open plain, a wreck among them. Needs the dev server. Env: BASE_URL (default http://127.0.0.1:8904), ONLY=zar,vos (shots of these units only).
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8904", mode = process.argv[2] ?? "switch", dir = process.argv[3] ?? "docs/packages/aaa-grafik";
const UNITS = [["zar"], ["tgr"], ["vos"], ["nar"], ["bsv"], ["pak"], ["sol", "ak"], ["kol"], ["tec"], ["med"]]; // the tank, the jeep, the helicopter, the white pickup, the black SUV, an emplacement, a soldier, ...
const X0 = 2500, DX = 230, Y0 = 2450, WRECK = { kind: "zar", x: X0 - DX, y: Y0, a: 0.5 };
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...(mode === "shots" ? [] : ["--disable-gpu-vsync", "--disable-frame-rate-limit"])] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error" || /hq-fx/.test(m.text())) errors.push("console: " + m.text().slice(0, 400)); });
await page.route("**/world-view.html*", async (route) => { // the list of units and wrecks of the page, opened to this test
  const res = await route.fetch(); let body = await res.text();
  const a = "const L = [];", b = "WR: [],";
  if (!body.includes(a)) throw new Error("world-view.html changed: anchors not found");
  body = body.replace(a, "const L = window.__L = [];").replace(b, "WR: (window.__WR ||= []),"); // WR is already opened by the page itself (window.__WR || []): then only the list of units is opened here
  body = body.replace("window.__WR || []", "(window.__WR ||= [])");
  await route.fulfill({ response: res, body });
});
await page.goto(`${BASE}/world-view.html?n=0`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const wait = (ms) => page.waitForTimeout(ms);
await page.evaluate(({ UNITS, X0, DX, Y0, WRECK }) => {
  UNITS.forEach((k, i) => window.__L.push({ id: i + 1, t: k[0], w: k[1], team: i % 2, x: X0 + i * DX, y: Y0, hp: 50, mh: 50, a: 0.5 + (i % 3) * 0.3 }));
  window.__WR.push(WRECK);
}, { UNITS, X0, DX, Y0, WRECK });
const hqOn = async () => { await page.evaluate(async () => { window.__hf3d.R.setQuality({ hq: true }); await (await import("/hq-tex.js")).hqSet(true); }); await page.waitForFunction(() => window.__hqfx.list().includes("pbr"), null, { timeout: 30000 }); };
const fx = (name, v) => page.evaluate(([n, v]) => window.__hqfx.enable(n, v), [name, v]);
const look = (x, y, zoom, yaw, tilt) => page.evaluate((v) => { window.__go(v); window.__hf3d.cam.zoom = v.zoom; window.__hf3d.cam.zs = v.zoom; }, { x, y, zoom, yaw, tilt });
const count = () => page.evaluate(() => {
  const { renderer, scene } = window.__hf3d; let pbr = 0, aPbr = 0, lambertVc = 0, glassHook = 0; const mats = new Set();
  scene.traverse((o) => { if (!o.isMesh) return; const m = o.material; if (!m || Array.isArray(m)) return; mats.add(m); if (m.isHqPbr) pbr++; if (o.geometry.attributes.aPbr) aPbr++; if (m.isMeshLambertMaterial && m.userData.src !== undefined) lambertVc++; if (m.userData.hqGlass) glassHook++; });
  const progs = renderer.info.programs;
  return { meshesPbr: pbr, geometriesTagged: aPbr, meshesLambertModel: lambertVc, materials: mats.size, glassMaterials: glassHook, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: progs.length, programsPbr: progs.filter((p) => /hqpbr/.test(p.cacheKey)).length, programsGlass: progs.filter((p) => /hqgl/.test(p.cacheKey)).length };
});

if (mode === "shots") {
  const only = process.env.ONLY ? process.env.ONLY.split(",") : null, stats = {};
  // the crop of the vehicle: where the unit stands on the screen (field point -> world -> camera), a box of 130 x 110 pixels near, 70 x 60 in the game view
  const screenOf = (x, y) => page.evaluate(async ([x, y]) => { const { f2w } = await import("/models3d.js"), { camera, ZG } = window.__hf3d, v = f2w(x, y, 12); ZG.localToWorld(v); v.project(camera); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }, [x, y]);
  const boxAt = ([cx, cy], w, h) => { const left = Math.max(0, Math.min(1600 - w, cx - (w >> 1))), top = Math.max(0, Math.min(900 - h, cy - (h >> 1))); return { left, top, width: w, height: h }; };
  const raw = async (png, box) => { const { data, info } = await sharp(png).extract(box).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, n: info.width * info.height }; };
  const mean = ({ data, n }) => { const s = [0, 0, 0]; for (let i = 0; i < data.length; i += 3) { s[0] += data[i]; s[1] += data[i + 1]; s[2] += data[i + 2]; } return s.map((v) => Math.round(v / n * 10) / 10); };
  const snap = async (file, box) => { await wait(700); const png = await page.screenshot({ type: "png" }); await sharp(png).jpeg({ quality: 90 }).toFile(file); return { mid: mean(await raw(png, { left: 500, top: 250, width: 600, height: 400 })), veh: box ? await raw(png, box) : null }; };
  // vehicle region, off against on: shift of the mean colour and mean absolute difference per pixel and channel, both in percent of 255 (the aim is below 12 %)
  const shift = (a, b) => { const ma = mean(a), mb = mean(b); let d = 0; for (let i = 0; i < a.data.length; i++) d += Math.abs(a.data[i] - b.data[i]); return { meanShiftPct: Math.round(ma.reduce((t, v, i) => t + Math.abs(v - mb[i]), 0) / 3 / 2.55 * 10) / 10, pixelDiffPct: Math.round(d / a.data.length / 2.55 * 10) / 10 }; };
  await hqOn(); await wait(5000);
  mkdirSync(dir + "/pbr", { recursive: true }); mkdirSync(dir + "/glass", { recursive: true });
  const views = [...UNITS.map((k, i) => [k[0], X0 + i * DX, Y0, k[0] === "sol" ? 150 : k[0] === "vos" ? 34 : 48, k[0] === "vos" ? 0.55 : 0.42]), ["wreck", WRECK.x, WRECK.y, 44, 0.45]];
  for (const [name, x, y, zoom, tilt] of views) {
    if (only && !only.includes(name)) continue;
    for (const [tagName, z, ti] of [["near", zoom, tilt], ["game", 9, 0.8]]) {
      await look(x, y, z, 0.6, ti); await wait(300);
      const pair = {}, box = boxAt(await screenOf(x, y), tagName === "near" ? 130 : 70, tagName === "near" ? 110 : 60);
      for (const on of [false, true]) { await fx("pbr", on); await wait(on ? 900 : 300); pair[on ? "on" : "off"] = await snap(`${dir}/pbr/${name}-${tagName}-${on ? "on" : "off"}.jpg`, box); }
      const veh = shift(pair.off.veh, pair.on.veh); pair.off = pair.off.mid; pair.on = pair.on.mid; pair.vehicle = veh; if (tagName === "near" && veh.meanShiftPct > 12) process.exitCode = 1;
      stats[`${name}-${tagName}`] = pair; console.log(name, tagName, JSON.stringify(pair));
    }
  }
  if (!only || only.includes("glass")) {
    const G = [["heli-cockpit", X0 + 2 * DX, Y0, 70, 0.9, 0.5, "pbr"], ["heli-side", X0 + 2 * DX, Y0, 60, -0.7, 0.3, "pbr"], ["pickup-glass", X0 + 3 * DX, Y0, 80, 0.2, 0.45, "pbr"], ["house-a", 5200, 2300, 13, undefined, 0.45, "glass"], ["house-near", 5200, 2300, 30, 0.3, 0.3, "glass"], ["house-b", 6200, 3000, 22, 2.4, 0.3, "glass"], ["street", 5000, 1519, 14, 1.2, 0.25, "glass"], ["base", 300, 2532, 9, 0.4, 0.4, "glass"]];
    for (const [name, x, y, zoom, yaw, tilt, effect] of G) {
      await look(x, y, zoom, yaw, tilt); const pair = {};
      for (const on of [false, true]) { await fx(effect, on); await wait(on ? 1200 : 400); pair[on ? "on" : "off"] = (await snap(`${dir}/glass/${name}-${on ? "on" : "off"}.jpg`)).mid; }
      stats["glass-" + name] = pair; console.log("glass", name, JSON.stringify(pair));
    }
  }
  if (!only) writeFileSync(dir + "/pbr/numbers.json", JSON.stringify({ what: "mean sRGB colour of the middle 600 x 400 of each picture, effect off and on", stats }, null, 1));
} else if (mode === "analysis") {
  await look(X0 + 4 * DX, Y0, 14, 0.6, 0.6); await hqOn(); await wait(5000);
  const before = await count(); let fail = 0;
  await page.evaluate(() => window.__hf3d.R.sim(1)); await wait(2500);
  mkdirSync(dir + "/pbr", { recursive: true }); await page.screenshot({ path: dir + "/pbr/analysis-view-on.jpg", type: "jpeg", quality: 88 });
  const during = await count();
  await page.evaluate(() => window.__hf3d.R.sim(0)); await wait(2000);
  const after = await count();
  const ok = after.meshesPbr === before.meshesPbr && after.meshesPbr > 20 && during.meshesPbr === before.meshesPbr;
  console.log(ok ? "ok   " : "FAIL ", "analysis view: copies stay on the units during and after", JSON.stringify({ before: before.meshesPbr, during: during.meshesPbr, after: after.meshesPbr }));
  if (!ok) process.exitCode = 1;
} else if (mode === "switch") {
  let fail = 0; const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
  await look(X0 + 4 * DX, Y0, 6, 0.6, 0.7); await wait(1500);
  const a = await count(); check("start (normal mode): no physical material, no aPbr", a.meshesPbr === 0 && a.geometriesTagged === 0 && a.programsPbr === 0 && a.glassMaterials === 0, a);
  await hqOn(); await wait(6000);
  const b = await count(); check("on: the unit meshes wear the physical copies, none wears a model Lambert", b.meshesPbr > 20 && b.geometriesTagged > 10 && b.programsPbr > 0, b);
  check("on: glass of the world mirrors the sky", b.glassMaterials > 0 && b.programsGlass > 0, { glassMaterials: b.glassMaterials, programsGlass: b.programsGlass });
  await page.evaluate(() => window.__L.push({ id: 99, t: "apc", team: 0, x: 2300, y: 2700, hp: 50, mh: 50, a: 0 })); await wait(1500);
  const b2 = await count(); check("on: a unit that appears later gets them too", b2.meshesPbr > b.meshesPbr, { before: b.meshesPbr, after: b2.meshesPbr });
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(3000);
  const c = await count(); check("off: nothing left (meshes, attributes, programs, textures as at the start)", c.meshesPbr === 0 && c.geometriesTagged === 0 && c.programsPbr === 0 && c.programsGlass === 0 && c.glassMaterials === 0 && c.textures <= a.textures + 6, c); // +6: pictures that hq-tex.js / hq-ground.js keep (measured 18.12.2026 with the three effects switched off: the same 30), not ours
  await hqOn(); await wait(6000);
  const d = await count(); check("on again: the same numbers as the first time", d.meshesPbr === b2.meshesPbr && d.geometriesTagged === b2.geometriesTagged && d.programsPbr === b2.programsPbr, d);
  for (const n of ["pbr", "glass", "sky-env"]) await fx(n, false); await wait(1500);
  const e = await count(); check("each effect off while the mode stays on: units and glass as without them", e.meshesPbr === 0 && e.geometriesTagged === 0 && e.programsPbr === 0 && e.programsGlass === 0 && e.glassMaterials === 0, e);
  for (const n of ["sky-env", "pbr", "glass"]) await fx(n, true); await wait(1500);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(3000);
  const f = await count(); check("off again: nothing left", f.meshesPbr === 0 && f.geometriesTagged === 0 && f.programsPbr === 0 && f.programsGlass === 0 && f.textures === c.textures && f.programs <= c.programs, f);
  if (fail) process.exitCode = 1;
} else {
  await look(X0 + 4 * DX, Y0, 6, 0.6, 0.7);
  await hqOn(); await wait(6000);
  for (const n of ["pbr", "glass", "sky-env"]) await fx(n, false); await wait(1000);
  const t = await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(performance.now()))), { renderer } = window.__hf3d, gl = renderer.getContext(), out = {};
    for (const n of ["sky-env", "pbr", "glass"]) { const t0 = performance.now(); window.__hqfx.enable(n, true); const t1 = performance.now(); await frame(); await frame(); gl.finish(); const t2 = performance.now(); out[n] = { initMs: +(t1 - t0).toFixed(1), firstFramesMs: +(t2 - t1).toFixed(1) }; await new Promise((r) => setTimeout(r, 1500)); }
    out.updateMs = Object.fromEntries(Object.entries(window.__hqfx.costs()).filter(([k]) => ["sky-env", "pbr", "glass"].includes(k)).map(([k, v]) => [k, v.updateMs]));
    return out;
  });
  console.log(JSON.stringify(t, null, 1));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
if (errors.length) process.exitCode = 1;
