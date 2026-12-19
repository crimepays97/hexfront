// hq-post2.mjs - before/after pictures of three picture effects of the high-quality mode: depth of field (dof), light shafts and lens
// flare (sunrays), heat haze (heat). Opens public/world-view.html in the high-quality mode, switches one effect off and on with
// window.__hqfx.enable and saves both pictures of the same view as JPG.
//   node test/hq-post2.mjs cost [dof,sunrays,heat]    frame time with each effect on and off in a view where it works (SECS per run)
//   node test/hq-post2.mjs dof|sunrays|heat|all [outDir] [only,view,names]     default outDir docs/packages/aaa-grafik
// Needs the dev server (BASE_URL, default http://127.0.0.1:8903). 1600 x 900. OTHERS=0 switches the other two effects off for the pictures.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8903", which = process.argv[2] ?? "all", OUT = process.argv[3] ?? "docs/packages/aaa-grafik", only = process.argv[4] ? process.argv[4].split(",") : null;
const ALL = ["dof", "sunrays", "heat"], solo = process.env.OTHERS === "0";
// follow: index of the unit in the list of world-view (by type); war: wrecks, a fire and explosions are put into the frame (world-view has none)
const VIEWS = {
  dof: {
    z2: { n: 60, x: 5300, y: 1600, zoom: 2 }, z6: { n: 60, x: 5300, y: 1600, zoom: 6 }, z10: { n: 60, x: 5300, y: 1600, zoom: 10 }, z14: { n: 60, x: 5300, y: 1600, zoom: 14 },
    street: { n: 60, x: 5000, y: 1519, zoom: 8, yaw: 1.2, tilt: 0.35 }, low: { n: 60, x: 5300, y: 1600, zoom: 11, yaw: 0.6, tilt: 0.18 },
    smoke: { n: 60, x: 5300, y: 1600, zoom: 10, tilt: 0.3, war: 1 },
    "follow-sol": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol" }, "follow-kol": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "kol" },
  },
  sunrays: {
    against: { n: 60, x: 5300, y: 1600, zoom: 7, yaw: "sun", tilt: 0.12 }, against2: { n: 60, x: 5000, y: 1519, zoom: 10, yaw: "sun", tilt: 0.09 }, against3: { n: 60, x: 5700, y: 2532, zoom: 4, yaw: "sun", tilt: 0.2 },
    behind: { n: 60, x: 5300, y: 1600, zoom: 7, yaw: "sunback", tilt: 0.12 }, side: { n: 60, x: 5300, y: 1600, zoom: 7, yaw: "sunside", tilt: 0.12 }, top: { n: 60, x: 5300, y: 1600, zoom: 6 },
    "flare-low": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sun", lowSun: 0.14 }, "flare-a": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sun", lowSun: 0.2, faceOff: 0.55 }, "flare-b": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sun", lowSun: 0.2, faceOff: -0.55 }, "flare-low2": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sun", lowSun: 0.3 },
    "follow-sun": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sun" }, "follow-back": { n: 60, x: 5300, y: 1600, zoom: 6, follow: "sol", face: "sunback" },
  },
  heat: {
    vehicle: { n: 60, zoom: 13, tilt: 0.3, at: "kol" }, wreck: { n: 60, zoom: 12, tilt: 0.3, at: "wreck", war: 1 }, blast: { n: 60, zoom: 10, tilt: 0.3, at: "blast", war: 1 },
    manual: { n: 60, x: 5300, y: 1600, zoom: 9, tilt: 0.3, manual: 1 }, fire: { n: 60, zoom: 11, tilt: 0.28, at: "fire", war: 1 }, behind: { n: 60, zoom: 9, tilt: 0.2, at: "hidden", war: 1 }, wide: { n: 60, x: 5300, y: 1600, zoom: 5, war: 1 },
  },
};
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };

// the scene of the war views: wraps R.frame once, so that wrecks, a fire and explosions reach the renderer like in a match
const setup = (v) => page.evaluate(async (v) => {
  const { R, camera } = window.__hf3d, ctx = window.__hqfx.ctx(), units = [...ctx.units().keys()];
  if (v.lowSun) { const q = ctx.sun.position.clone().sub(ctx.sun.target.position).normalize(), h = Math.hypot(q.x, q.z); window.__hqfx.sunDir = [(q.x / h) * Math.cos(Math.asin(v.lowSun)), v.lowSun, (q.z / h) * Math.cos(Math.asin(v.lowSun))]; } // a low sun, only for the picture of the flare (the sunrays effect reads it)
  const sun = window.__hqfx.sunDir ? new ctx.THREE.Vector3(...window.__hqfx.sunDir) : ctx.sun.position.clone().sub(ctx.sun.target.position), sunYaw = Math.atan2(-sun.x, -sun.z); // the orbit camera stands at (sin yaw, cos yaw): it looks at the sun from the opposite side
  const yaw = v.yaw === "sun" ? sunYaw : v.yaw === "sunback" ? sunYaw + Math.PI : v.yaw === "sunside" ? sunYaw + Math.PI / 2 : v.yaw;
  const W = window.__war || (window.__war = { on: false, WR: [], fires: [], blasts: [], tick: 0 });
  if (!R.__wrapped) { const f = R.frame; R.frame = (st) => { W.tick++; if (W.on) { st.WR = W.WR; st.fires = W.fires; st.ctick = 1; st.S.ph = "bat"; if (W.tick % 50 === 0) for (const b of W.blasts) st.S.fx.push({ x: b.x, y: b.y, sp: b.sp, l: 0.45 }); for (let i = st.S.fx.length - 1; i >= 0; i--) { st.S.fx[i].l -= st.dt; if (st.S.fx[i].l <= 0) st.S.fx.splice(i, 1); } } else { st.S.ph = "bat0"; st.S.fx.length = 0; } return f(st); }; R.__wrapped = true; }
  const tank = units.find((u) => u.t === "kol"), tank2 = units.filter((u) => u.t === "kol")[1] || tank, mas = units.find((u) => u.t === "mas") || tank;
  W.on = !!v.war; let at = null;
  if (v.war) {
    W.WR = [{ id: 9001, x: tank.x + 160, y: tank.y + 40, kind: "kol", a: 0.7, team: 0, fire: true, t: 0 }, { id: 9002, x: mas.x - 150, y: mas.y + 60, kind: "tec", a: 2.1, team: 1, fire: false, t: 0 }];
    W.fires = [{ x: tank2.x + 120, y: tank2.y - 90, r: 60, until: 1e9, from: 0, team: 0 }];
    W.blasts = [{ x: tank.x - 140, y: tank.y + 120, sp: 150 }];
    tank2.hp = tank2.mh * 0.15; // one tank burns
  }
  if (v.at === "kol") at = tank; else if (v.at === "wreck") at = W.WR[0]; else if (v.at === "blast") at = W.blasts[0]; else if (v.at === "fire") at = W.fires[0];
  else if (v.at === "hidden") { const c = window.__city.find((c) => !c.dead && !c.stall && c.fl >= 2) || window.__city[0]; at = { x: c.x, y: c.y }; W.WR.push({ id: 9003, x: c.x, y: c.y - 170, kind: "kol", a: 0, team: 0, fire: true, t: 0 }); W.houseYaw = 0; }
  R.follow(null);
  if (v.manual && !window.__manual) window.__manual = setInterval(() => { const p = ctx.f2w(5300, 1600, 10).applyMatrix4(ctx.ZG.matrixWorld); window.__hqfx.heatAt && window.__hqfx.heatAt(p.x, p.y, p.z, 2.5, 0.25); }, 8); // a source of its own in the middle of the picture (heatAt, one call per frame is enough: they are collected)
  window.__go({ x: at ? at.x : v.x, y: at ? at.y : v.y, zoom: v.zoom, yaw: v.at === "hidden" ? 0 : yaw, tilt: v.tilt });
  if (v.follow) { const u = units.find((u) => u.t === v.follow && !u.walk) || units.find((u) => u.t === v.follow); if (v.face) { const a = Math.atan2(sun.z, sun.x) + (v.face === "sunback" ? Math.PI : 0) + (v.faceOff || 0); u.ang = a; u.a = a; u.walk = false; u.lk = 0; } R.follow(u); }
  return { units: units.length, sunYaw: +sunYaw.toFixed(3), cam: camera.position.toArray().map((x) => +x.toFixed(2)) };
}, v);

// cost: frame time with the effect on and off, in a view where the effect is at work (median and p95 of window.__perf, frame limit off by the flags below)
if (which === "cost") {
  const CV = { dof: { v: VIEWS.dof.z10 }, sunrays: { v: VIEWS.sunrays.against2 }, heat: { v: { ...VIEWS.heat.wide, manual: 1 } } }, SECS = Number(process.env.SECS ?? 6);
  for (const fx of process.argv[3] ? process.argv[3].split(",") : ALL) {
    await page.goto(`${BASE}/world-view.html?hq=1&n=60`);
    await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().length > 0, null, { timeout: 120000 });
    await page.evaluate(() => { for (const n of ["dof", "sunrays", "heat"]) window.__hqfx.enable(n, true); });
    await setup(CV[fx].v); await page.waitForTimeout(3000);
    const run = async () => { await page.waitForTimeout(600); await page.evaluate(() => window.__reset()); await page.waitForTimeout(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
    const res = { on: [], off: [] };
    for (let k = 0; k < 2; k++) { res.on.push(await run()); await page.evaluate((fx) => window.__hqfx.enable(fx, false), fx); res.off.push(await run()); await page.evaluate((fx) => window.__hqfx.enable(fx, true), fx); }
    const med = (a) => a.map((x) => x[0]).reduce((x, y) => x + y) / a.length, p95 = (a) => a.map((x) => x[1]).reduce((x, y) => x + y) / a.length;
    console.log(fx, "on median", med(res.on).toFixed(2), "p95", p95(res.on).toFixed(2), " off median", med(res.off).toFixed(2), "p95", p95(res.off).toFixed(2), " cost median", (med(res.on) - med(res.off)).toFixed(2), "ms", JSON.stringify(res));
  }
  console.log("errors", errors.length ? [...new Set(errors)] : "none"); await browser.close(); process.exit(0);
}
for (const fx of which === "all" ? ALL : which.split(",")) {
  const dir = `${OUT}/${fx}`; mkdirSync(dir, { recursive: true });
  for (const [name, v] of Object.entries(VIEWS[fx])) {
    if (only && !only.includes(name)) continue;
    await page.goto(`${BASE}/world-view.html?hq=1&n=${v.n}`);
    await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().length > 0, null, { timeout: 120000 });
    await page.evaluate(([fx, ALL, solo]) => { for (const n of ALL) window.__hqfx.enable(n, n === fx ? false : !solo); }, [fx, ALL, solo]);
    const info = await setup(v);
    await page.waitForTimeout(v.war ? 5200 : 3200);
    await save(`${dir}/${name}-before.jpg`);
    await page.evaluate((fx) => window.__hqfx.enable(fx, true), fx);
    await page.waitForTimeout(v.war ? 3000 : 1600);
    await save(`${dir}/${name}-after.jpg`);
    if (fx === "dof") { // sharpness in the middle of the picture: mean gradient with the effect on, as a share of the value with it off
      const grad = async (f) => { const { data, info } = await sharp(f).extract({ left: 600, top: 300, width: 400, height: 300 }).greyscale().raw().toBuffer({ resolveWithObject: true }); let g = 0; for (let y = 0; y < info.height - 1; y++) for (let x = 0; x < info.width - 1; x++) { const i = y * info.width + x; g += Math.abs(data[i + 1] - data[i]) + Math.abs(data[i + info.width] - data[i]); } return g / (info.width * info.height); };
      const a = await grad(`${dir}/${name}-before.jpg`), b = await grad(`${dir}/${name}-after.jpg`), share = a > 0 ? b / a : 1;
      console.log("dof sharpness middle", name, (100 * share).toFixed(1), "% of the value without the effect"); if (share < 0.9) { console.log("FAIL dof", name, "middle below 90 %"); errors.push("dof middle sharpness " + name); }
    }
    console.log(fx, name, JSON.stringify(info));
  }
}
console.log("errors", errors.length ? [...new Set(errors)] : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
