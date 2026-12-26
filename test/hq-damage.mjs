// hq-damage.mjs - the visible damage on houses (public/hq-fx/house-damage.js, point 14 of docs/packages/aaa-grafik.md).
//   node test/hq-damage.mjs check          marks come with the damage, stay when it is switched off and on, are gone with the effect off, with the mode off and for fallen houses;
//                                          the number of marks is the same on a second run (hash, no random); nothing is left in the scene after the effect is switched off
//   node test/hq-damage.mjs pics [outDir]  pictures 1600 x 900: one house at 100 / 60 / 30 / 10 % (and the same view with the effect off), a street with mixed damage
//   node test/hq-damage.mjs cost           frame time with the effect on and off with every house at 40 % (a worst case: all marks of the town are shown)
// Needs the dev server (BASE_URL, default http://127.0.0.1:8925). The damage is set here in the page (window.__city, the town of world-view.html), never in the game code.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8925", mode = process.argv[2] ?? "check", OUT = process.argv[3] ?? "docs/packages/aaa-grafik/house-damage";
const HOUSE = Number(process.env.HOUSE ?? 47);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
await page.goto(`${BASE}/world-view.html?n=${process.env.N ?? 0}&x=5300&y=1600&zoom=6`);
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const wait = (ms) => page.waitForTimeout(ms);
let fail = 0, VIEW = {};
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const hqOn = async () => { await page.evaluate(async () => { window.__hf3d.R.setQuality({ hq: true }); await (await import("/hq-tex.js")).hqSet(true); }); await wait(3500); };
const hp = (i, f) => page.evaluate(([i, f]) => { const c = window.__city[i]; c.hp = c.mh * f; }, [i, f]);
const allHp = (f) => page.evaluate((f) => { for (const c of window.__city) if (!c.stall) c.hp = c.mh * f; }, f);
const stats = () => page.evaluate(() => window.__hqfx.damageStats ? window.__hqfx.damageStats() : null);
const meshes = () => page.evaluate(() => { let n = 0; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") n++; }); return n; });
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };
const go = (v) => page.evaluate((v) => window.__go(v), v);
// The camera can only look at the middle of the town (render3d.js PANX/PANZ), so the houses are chosen from what the picture shows there: the 2-storey houses
// that stand nearest to the middle of the screen, once the camera has settled. Returns their numbers, nearest first, with the screen position of the middle of the wall.
const turn = (yaw) => page.evaluate(([v, yaw]) => { const X = window.__hqfx.ctx(); window.__go({ x: -X.f2w(0, 0, 0).x / 0.01, y: -X.f2w(0, 0, 0).z / 0.01, ...v, yaw }); }, [VIEW, yaw]);
const look = (v) => page.evaluate(async (v) => {
  const X = window.__hqfx.ctx(), cx = -X.f2w(0, 0, 0).x / 0.01, cy = -X.f2w(0, 0, 0).z / 0.01;
  window.__go({ x: cx, y: cy, ...v }); await new Promise((r) => setTimeout(r, 2800)); X.camera.updateMatrixWorld(true);
  return window.__city.map((c, i) => { if (c.stall || c.dead || c.fl < 2) return null; const p = X.f2w(c.x, c.y, 0.5 * 58 * 1.15 * c.fl).applyMatrix4(X.ZG.matrixWorld).project(X.camera); return { i, x: Math.round((p.x + 1) * 800), y: Math.round((1 - p.y) * 450), d: Math.hypot(p.x, p.y + 0.1) }; }).filter((h) => h && h.d < 1.2).sort((a, b) => a.d - b.d);
}, v);

await hqOn();
if (process.env.OTHERS === "0") await page.evaluate(() => { for (const n of ["dof", "sunrays", "heat", "lens"]) window.__hqfx.enable(n, false); }); // the pictures show the marks, not the depth of field
if (mode === "check") {
  const a = await stats(); check("mode on: effect alive, nothing to show at full health", a && a.instances === 0 && (await meshes()) === 1, a);
  await hp(HOUSE, 0.6); await wait(400); const b = await stats(); check("house at 60 %: a few marks", b.instances > 6 && b.instances < 24, b);
  await hp(HOUSE, 0.3); await wait(400); const c = await stats(); check("house at 30 %: more marks", c.instances > b.instances, c);
  await hp(HOUSE, 0.1); await wait(400); const d = await stats(); check("house at 10 %: most marks", d.instances > c.instances && d.instances <= 40, d);
  await hp(HOUSE, 1); await wait(400); const e = await stats(); check("no repair: the marks stay when the hit points are back", e.instances === d.instances, e);
  await page.evaluate(() => window.__hqfx.enable("house-damage", false)); await wait(400);
  check("effect off: mesh gone, no stats", (await meshes()) === 0 && (await stats()) === null);
  await page.evaluate(() => window.__hqfx.enable("house-damage", true)); await wait(600); const f = await stats(); check("effect on again: same marks (the same hash)", f && f.instances === 0 || f.instances === d.instances, f);
  await hp(HOUSE, 0.1); await wait(400); const g = await stats(); check("same damage again: same number of marks", g.instances === d.instances, g);
  await page.evaluate((i) => { window.__city[i].dead = true; window.__city[i].dieTick = -999; }, HOUSE); await wait(400); const h = await stats(); check("fallen house: no marks", h.instances === 0, h);
  await page.evaluate((i) => { window.__city[i].dead = false; }, HOUSE);
  await allHp(0.05); await wait(500); const m = await stats(); check("every house nearly gone: within the cap", m.instances > 1000 && m.instances <= m.cap, m);
  const stall = await page.evaluate(() => window.__city.filter((c) => c.stall).length); console.log("stalls in the town (never marked):", stall);
  await allHp(1);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1200);
  check("mode off: no mesh, no stats", (await meshes()) === 0 && (await stats()) === null);
  const gpu = await page.evaluate(() => { const i = window.__hf3d.renderer.info; return { textures: i.memory.textures, geometries: i.memory.geometries }; });
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: true })); await wait(2500); await allHp(0.2); await wait(500);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(1500);
  const gpu2 = await page.evaluate(() => { const i = window.__hf3d.renderer.info; return { textures: i.memory.textures, geometries: i.memory.geometries }; });
  check("on and off again: no textures or geometries left behind", gpu2.textures <= gpu.textures + 1 && gpu2.geometries <= gpu.geometries + 1, [gpu, gpu2]);
} else if (mode === "pics") {
  mkdirSync(OUT, { recursive: true });
  const view = { zoom: Number(process.env.ZOOM ?? 11), yaw: Number(process.env.YAW ?? 0.79), tilt: Number(process.env.TILT ?? 0.35) };
  VIEW = view; const near = await look(view); let H = process.env.HOUSE ? Number(process.env.HOUSE) : near[0].i;
  if (!process.env.HOUSE) { // the house and the turn of the camera from which most of its marks (every house at 10 % for a moment) face the camera and lie well inside the picture
    await allHp(0.1); await wait(900); let best = { n: -1 };
    for (let k = 0; k < 16; k++) {
      const yaw = process.env.YAW ? Number(process.env.YAW) : (k / 16) * 6.2832 - 3.1416; await turn(yaw); await wait(400);
      const seen = await page.evaluate(() => { let m; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") m = o; }); const X = window.__hqfx.ctx(), a = m.instanceMatrix.array, own = window.__hqfx.damageStats(true).owners, c = {}; X.camera.updateMatrixWorld(true);
        for (let i = 0; i < m.count; i++) { const p = new X.THREE.Vector3(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]).applyMatrix4(m.matrixWorld), to = X.camera.position.clone().sub(p).normalize(), f = to.x * a[i * 16 + 8] + to.z * a[i * 16 + 10], q = p.clone().project(X.camera); if (f > 0.4 && Math.abs(q.x) < 0.55 && Math.abs(q.y) < 0.5) c[own[i]] = (c[own[i]] || 0) + 1; } return c; });
      if (process.env.DEBUG) console.log("yaw", yaw.toFixed(2), JSON.stringify(seen), await stats().then((x) => x && x.instances));
      for (const [i, n] of Object.entries(seen)) if (n > best.n) best = { n, i: Number(i), yaw };
      if (process.env.YAW) break;
    }
    H = best.i; VIEW = { ...view }; console.log("close-up house", H, "from yaw", best.yaw.toFixed(2), "with", best.n, "marks facing the camera");
    await allHp(1); await page.evaluate(() => { window.__hqfx.enable("house-damage", false); window.__hqfx.enable("house-damage", true); }); await turn(best.yaw); await wait(900);
  }
  console.log("houses near the middle", near.slice(0, 8).map((h) => `${h.i}@${h.x},${h.y}`).join(" "), "-> close-up house", H);
  for (const f of [1, 0.6, 0.3, 0.1]) { await hp(H, f); await wait(900); if (process.env.DEBUG === "5" && f === 0.1) await page.evaluate(() => { let m; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") m = o; }); m.material.side = 2; m.material.needsUpdate = true; }); if (process.env.DEBUG === "4" && f === 0.1) await page.evaluate(() => { let m; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") m = o; }); m.material.transparent = false; m.material.alphaTest = 0.4; m.material.needsUpdate = true; }); if (process.env.DEBUG === "2" && f === 0.1) await page.evaluate((NODEPTH) => { let m; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") m = o; }); m.material.color.set(0xff3030); m.material.emissive.set(0xff0000); if (NODEPTH) m.material.depthTest = false; }, !!process.env.NODEPTH); if (process.env.DEBUG && f === 0.1) console.log(JSON.stringify(await page.evaluate(() => { let m; window.__hf3d.ZG.traverse((o) => { if (o.name === "hq-house-damage") m = o; }); const X = window.__hqfx.ctx(), a = m.instanceMatrix.array, out = []; X.camera.updateMatrixWorld(true);
    for (let i = 0; i < m.count; i++) { const p = new X.THREE.Vector3(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]).applyMatrix4(m.matrixWorld).project(X.camera); const q = new X.THREE.Matrix4().fromArray(a, i * 16), c = [[-.5, -.5], [.5, .5]].map(([u, v]) => { const w = new X.THREE.Vector3(u, v, 0).applyMatrix4(q).applyMatrix4(m.matrixWorld).project(X.camera); return [Math.round((w.x + 1) * 800), Math.round((1 - w.y) * 450)]; }); out.push([Math.round((p.x + 1) * 800), Math.round((1 - p.y) * 450), a[i * 16 + 8] + "," + a[i * 16 + 10], m.geometry.attributes.aCell.array[i], c.join(" ")]); } return out; }))); await save(`${OUT}/house-${Math.round(f * 100)}.jpg`); console.log("saved house", f, await stats()); }
  await page.evaluate(() => window.__hqfx.enable("house-damage", false)); await wait(600); await save(`${OUT}/house-10-off.jpg`);
  await page.evaluate(() => window.__hqfx.enable("house-damage", true)); await hp(H, 1);
  const fr = [1, 0.8, 0.55, 0.35, 0.18, 0.08, 0.6, 0.3], ids = near.slice(0, 8).map((h) => h.i);
  await Promise.all(ids.map((i, k) => hp(i, fr[k % fr.length])));
  await wait(900); await save(`${OUT}/street.jpg`); console.log("saved street", ids.join(","), (await stats()).instances);
  await page.evaluate(() => window.__hqfx.enable("house-damage", false)); await wait(600); await save(`${OUT}/street-off.jpg`);
} else if (mode === "cost") {
  await allHp(0.4); await go({ x: 5300, y: 1600, zoom: 6 }); await wait(1000);
  const run = async () => { await wait(800); await page.evaluate(() => window.__reset()); await wait(Number(process.env.SECS ?? 6) * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95, p.cpuMedian]; };
  const on = await run(); console.log("on ", "median", on[0], "p95", on[1], "cpu", on[2], await stats());
  await page.evaluate(() => window.__hqfx.enable("house-damage", false)); const off = await run(); console.log("off", "median", off[0], "p95", off[1], "cpu", off[2]);
  await page.evaluate(() => window.__hqfx.enable("house-damage", true)); const on2 = await run(); console.log("on ", "median", on2[0], "p95", on2[1], "cpu", on2[2]);
  const draws = await page.evaluate(() => window.__stats && window.__stats()); console.log("stats", JSON.stringify(draws));
  console.log("cost median ms", +(((on[0] + on2[0]) / 2) - off[0]).toFixed(2));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(fail || errors.length ? 1 : 0);
