// hq-smoke.mjs - before/after pictures and cost of the smoke and fire effect (smoke) of the high-quality mode. Same harness as hq-post2.mjs.
//   node test/hq-smoke.mjs cost          frame time with the effect on and off (SECS per run), and the draw calls
//   node test/hq-smoke.mjs smoke [outDir] [only,view,names]     default outDir docs/packages/aaa-grafik
//   node test/hq-smoke.mjs toggle        on / off / on at run time: passes, draw calls and meshes before and after (no leftovers)
// Needs the dev server (BASE_URL). 1600 x 900.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8922", which = process.argv[2] ?? "all", OUT = process.argv[3] ?? "docs/packages/aaa-grafik", only = process.argv[4] ? process.argv[4].split(",") : null;
const ALL = ["smoke"], solo = process.env.OTHERS === "0";
// follow: index of the unit in the list of world-view (by type); war: wrecks, a fire and explosions are put into the frame (world-view has none)
const POS = [1900, 2200]; // open desert, a burning wreck with a second fire next to it
const VIEWS = {
  smoke: {
    wreck: { n: 60, zoom: 12, tilt: 0.3, at: "wreck", war: 1, pos: POS, dy: -40 }, "wreck-side": { n: 60, zoom: 9, tilt: 0.16, yaw: 1.0, at: "wreck", war: 1, pos: POS },
    column: { n: 60, zoom: 4.5, tilt: 0.28, at: "wreck", war: 1, pos: POS, dy: -250 }, "column-low": { n: 60, zoom: 4, tilt: 0.12, yaw: 0.5, at: "wreck", war: 1, pos: POS, dy: -150 },
    sun: { n: 60, zoom: 5, tilt: 0.2, yaw: "sun", at: "wreck", war: 1, pos: POS }, vehicle: { n: 60, zoom: 11, tilt: 0.3, at: "kol", war: 1 }, fire: { n: 60, zoom: 11, tilt: 0.28, at: "fire", war: 1, pos: POS }, wide: { n: 60, x: 2500, y: 2200, zoom: 2.2, war: 1, pos: POS },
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
    const P0 = v.pos || [tank.x + 160, tank.y + 40]; W.WR = [{ id: 9001, x: P0[0], y: P0[1], kind: "kol", a: 0.7, team: 0, fire: true, t: 0 }, { id: 9002, x: mas.x - 150, y: mas.y + 60, kind: "tec", a: 2.1, team: 1, fire: false, t: 0 }];
    W.fires = [{ x: v.pos ? P0[0] + 650 : tank2.x + 120, y: v.pos ? P0[1] + 60 : tank2.y - 90, r: 60, until: 1e9, from: 0, team: 0 }];
    W.blasts = v.pos ? [] : [{ x: tank.x - 140, y: tank.y + 120, sp: 150 }];
    tank2.hp = tank2.mh * 0.15; // one tank burns
  }
  if (v.at === "kol") at = tank; else if (v.at === "wreck") at = W.WR[0]; else if (v.at === "blast") at = W.blasts[0]; else if (v.at === "fire") at = W.fires[0];
  else if (v.at === "hidden") { const c = window.__city.find((c) => !c.dead && !c.stall && c.fl >= 2) || window.__city[0]; at = { x: c.x, y: c.y }; W.WR.push({ id: 9003, x: c.x, y: c.y - 170, kind: "kol", a: 0, team: 0, fire: true, t: 0 }); W.houseYaw = 0; }
  R.follow(null);
  if (v.manual && !window.__manual) window.__manual = setInterval(() => { const p = ctx.f2w(5300, 1600, 10).applyMatrix4(ctx.ZG.matrixWorld); window.__hqfx.heatAt && window.__hqfx.heatAt(p.x, p.y, p.z, 2.5, 0.25); }, 8); // a source of its own in the middle of the picture (heatAt, one call per frame is enough: they are collected)
  window.__go({ x: (at ? at.x : v.x) + (v.dx || 0), y: (at ? at.y : v.y) + (v.dy || 0), zoom: v.zoom, yaw: v.at === "hidden" ? 0 : yaw, tilt: v.tilt });
  if (v.follow) { const u = units.find((u) => u.t === v.follow && !u.walk) || units.find((u) => u.t === v.follow); if (v.face) { const a = Math.atan2(sun.z, sun.x) + (v.face === "sunback" ? Math.PI : 0) + (v.faceOff || 0); u.ang = a; u.a = a; u.walk = false; u.lk = 0; } R.follow(u); }
  return { units: units.length, sunYaw: +sunYaw.toFixed(3), cam: camera.position.toArray().map((x) => +x.toFixed(2)) };
}, v);

// toggle: the effect on, off, on, off at run time; what the renderer holds (geometries, textures, programs), the passes of the composer and the hook flag must come back to the start
if (which === "toggle") {
  await page.goto(`${BASE}/world-view.html?hq=1&n=60`);
  await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().length > 0, null, { timeout: 120000 });
  await setup(VIEWS.smoke.column); await page.waitForTimeout(3000);
  await page.evaluate(() => { const T = window.__hqfx.ctx().THREE; window.__d = { geo: 0, mat: 0 };
    const g = T.InstancedBufferGeometry.prototype.dispose; T.InstancedBufferGeometry.prototype.dispose = function () { if (this.attributes && this.attributes.iA) window.__d.geo++; return g.call(this); };
    const m = T.ShaderMaterial.prototype.dispose; T.ShaderMaterial.prototype.dispose = function () { if (this.fragmentShader && this.fragmentShader.includes("kind < 1.5")) window.__d.mat++; return m.call(this); }; });
  const snap = () => page.evaluate(() => ({ passes: window.__hqfx.order().filter((p) => p === "ao").length, hook: !!window.__hqSmoke, smokeAt: typeof window.__hqfx.smokeAt, disposed: { ...window.__d }, depthPass: window.__hqfx.order().includes("depth") }));
  const out = []; let ok = true;
  const A = await snap(); out.push(["on", A]);
  await page.evaluate(() => window.__hqfx.enable("smoke", false)); await page.waitForTimeout(1500);
  const B = await snap(); out.push(["off", B]);
  await page.evaluate(() => window.__hqfx.enable("smoke", true)); await page.waitForTimeout(1500);
  const C = await snap(); out.push(["on again", C]);
  await page.evaluate(() => window.__hqfx.enable("smoke", false)); await page.waitForTimeout(1500);
  const D = await snap(); out.push(["off again", D]);
  await page.evaluate(() => { for (const n of window.__hqfx.list()) window.__hqfx.enable(n, false); }); await page.waitForTimeout(1200);
  const E = await snap(); out.push(["all effects off", E]);
  for (const [n, v] of out) console.log(n, JSON.stringify(v));
  const chk = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) ok = false; };
  chk(A.hook && !B.hook && C.hook && !D.hook, "hook flag follows the effect (the old smoke is back while it is off)");
  chk(A.smokeAt === "function" && B.smokeAt === "undefined", "smokeAt only while alive");
  chk(A.passes === 2 && B.passes === 1 && C.passes === 2 && D.passes === 1, "its pass sits in the composer only while alive");
  chk(A.disposed.geo === 0 && B.disposed.geo === 1 && C.disposed.geo === 1 && D.disposed.geo === 2 && D.disposed.mat === 2, "geometry and material are disposed at every switch off");
  chk(E.passes === 1 && !E.depthPass, "with every effect off the shared depth pass is gone too (depth released)");
  await page.evaluate(() => window.__hqfx.enable("smoke", true));
  console.log("errors", errors.length ? [...new Set(errors)] : "none"); await browser.close(); process.exit(ok && !errors.length ? 0 : 1);
}
// cost: frame time with the effect on and off, in a view where the effect is at work (median and p95 of window.__perf, frame limit off by the flags below)
if (which === "cost") {
  const CV = { smoke: { v: VIEWS.smoke.column } }, SECS = Number(process.env.SECS ?? 6);
  for (const fx of process.argv[3] ? process.argv[3].split(",") : ALL) {
    await page.goto(`${BASE}/world-view.html?hq=1&n=60`);
    await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().length > 0, null, { timeout: 120000 });
    await page.evaluate(() => { window.__hqfx.enable("smoke", true); });
    await setup(CV[fx].v); await page.waitForTimeout(3000);
    const run = async () => { await page.waitForTimeout(600); await page.evaluate(() => window.__reset()); await page.waitForTimeout(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
    const res = { on: [], off: [] };
    for (let k = 0; k < 2; k++) { res.on.push(await run()); await page.evaluate((fx) => window.__hqfx.enable(fx, false), fx); res.off.push(await run()); await page.evaluate((fx) => window.__hqfx.enable(fx, true), fx); }
    const med = (a) => a.map((x) => x[0]).reduce((x, y) => x + y) / a.length, p95 = (a) => a.map((x) => x[1]).reduce((x, y) => x + y) / a.length;
    console.log("update ms (cpu, per frame, effect on)", JSON.stringify(await page.evaluate(() => window.__hqfx.costs().smoke)));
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
    console.log(fx, name, JSON.stringify(info));
  }
}
console.log("errors", errors.length ? [...new Set(errors)] : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
