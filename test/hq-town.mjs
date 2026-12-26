// hq-town.mjs - the living town of the high-quality mode (public/hq-fx/town-life.js): pictures, cost and a self test.
//   node test/hq-town.mjs self              on / off at run time leaves nothing behind (meshes, geometries, textures, programs), 3 draw calls at most,
//                                           nothing is drawn in the fog, the fallen houses carry nothing, no console errors
//   node test/hq-town.mjs pics [outDir]     before / after pictures 1600 x 900 (default docs/packages/aaa-grafik/town-life):
//                                           lane-on / lane-off (washing close), roofs-on / roofs-off (pigeons), seq-1..3 (pigeons take off at a blast), fog-on / fog-off (fog edge)
//   node test/hq-town.mjs cost              frame time with the effect on and off, in the view where it works (SECS per run)
// Needs the dev server (BASE_URL, default http://127.0.0.1:8926). world-view.html has no war: the script lays a fog and blasts into the frame (R.frame wrapped).
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8926", mode = process.argv[2] ?? "self", OUT = process.argv[3] ?? "docs/packages/aaa-grafik/town-life";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
const wait = (ms) => page.waitForTimeout(ms);
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };
let fail = 0;
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const open = async (q = "") => {
  await page.goto(`${BASE}/world-view.html?hq=1&n=${process.env.N ?? 60}${q}`);
  await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.town, null, { timeout: 120000 });
  // the other effects stay on (that is how the player sees the town); the frame wrapper lets a test lay a fog and blasts into the frame
  await page.evaluate(() => {
    const { R } = window.__hf3d, W = window.__W = { fog: null, fx: [], t: 0 };
    const f = R.frame; R.frame = (st) => {
      W.t++;
      if (W.fog) { const d = W.fog.d, W0 = 5700; st.fog = { side: 0, d, holes: [] }; st.fogAt = (x, y) => { const into = x - W0 + d; return Math.min(1, Math.max(0, into / 160)); }; }
      for (const e of W.fx.splice(0)) st.S.fx.push(e);
      for (let i = st.S.fx.length - 1; i >= 0; i--) { st.S.fx[i].l -= st.dt; if (st.S.fx[i].l <= 0) st.S.fx.splice(i, 1); }
      return f(st);
    };
  });
};
const go = (v) => page.evaluate((v) => { window.__go(v); }, v);
// the camera has a lens shift (the pivot is not in the middle of the picture): put the wanted field point z = v.z (default 30) in the middle by two corrections
const proj = (x, y, z) => page.evaluate(([x, y, z]) => { const c = window.__hqfx.ctx(), w = c.f2w(x, y, z).applyMatrix4(c.ZG.matrixWorld); w.project(c.camera); return [(w.x * 0.5 + 0.5) * 1600, (-w.y * 0.5 + 0.5) * 900]; }, [x, y, z]);
const look = async (v) => {
  const z = v.z ?? 30; let cur = { ...v }; delete cur.z;
  for (let k = 0; k < 3; k++) {
    await go(cur); await wait(2200);
    const p0 = await proj(v.x, v.y, z), px = await proj(v.x + 100, v.y, z), py = await proj(v.x, v.y + 100, z), ex = 800 - p0[0], ey = 450 - p0[1];
    if (Math.hypot(ex, ey) < 12) break;
    const a = px[0] - p0[0], b = py[0] - p0[0], c = px[1] - p0[1], d = py[1] - p0[1], det = a * d - b * c; // pixels per 100 field units
    cur = { ...cur, x: cur.x - (100 * (d * ex - b * ey)) / det, y: cur.y - (100 * (-c * ex + a * ey)) / det };
  }
};
const town = () => page.evaluate(() => { const t = window.__hqfx.town(); return { lines: t.lines.length, pigeons: t.pigeons.length, perches: t.perches.length, paper: t.paper.length, sand: t.sand.length }; });

if (mode === "self") {
  await open("&x=5300&y=1600&zoom=6"); await wait(2500);
  const snap = () => page.evaluate(() => {
    const { renderer, ZG } = window.__hf3d; let meshes = 0; ZG.traverse((o) => { if (o.name && o.name.startsWith("hq-town")) meshes++; });
    return { meshes, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, programs: renderer.info.programs.length, on: window.__hqfx.costs()["town-life"].live };
  });
  const a = await snap(); check("on: the effect is alive, three meshes (three draw calls)", a.on && a.meshes === 3, a);
  const t0 = await town(); check("on: washing lines, pigeons, perches, paper, sand are there", t0.lines > 3 && t0.pigeons > 8 && t0.perches > 20 && t0.paper > 0 && t0.sand > 0, t0);
  await page.evaluate(() => { window.__freed = []; for (const o of window.__hqfx.ctx().dyn.children) if (o.name && o.name.startsWith("hq-town")) { o.geometry.addEventListener("dispose", () => window.__freed.push("g")); o.material.addEventListener("dispose", () => window.__freed.push("m")); } });
  await page.evaluate(() => window.__hqfx.enable("town-life", false)); await wait(600);
  const b = await snap(); const freed = await page.evaluate(() => window.__freed.join(""));
  check("off: no mesh left, its three geometries and three materials are disposed", !b.on && b.meshes === 0 && freed.split("g").length === 4 && freed.split("m").length === 4, { freed, b });
  await page.evaluate(() => window.__hqfx.enable("town-life", true)); await wait(1500);
  await page.evaluate(() => window.__hqfx.enable("town-life", false)); await wait(600);
  const c = await snap(); check("on / off again: still nothing left (the geometry count of the scene grows by itself, also with other effects switched, so only textures are compared)", c.meshes === 0 && c.tex === b.tex, { b, c });
  for (let k = 0; k < 4; k++) { await page.evaluate(() => window.__hqfx.enable("town-life", true)); await wait(300); await page.evaluate(() => window.__hqfx.enable("town-life", false)); await wait(300); }
  const d = await snap(); check("eight switches later: nothing has grown", d.meshes === 0 && d.tex === b.tex && d.programs <= b.programs + 3, { b, d });
  await page.evaluate(() => window.__hqfx.enable("town-life", true)); await wait(1500);
  // the mode goes off: nothing of the effect stays
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await wait(800);
  const e = await snap(); check("the high-quality mode off: no mesh, effect asleep", e.meshes === 0 && !e.on, e);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: true })); await wait(1500);
  const e2 = await snap(); check("and on again: alive again", e2.meshes === 3 && e2.on, e2);
  // the fog: under it nothing may be drawn; a line of washing and a pigeon right in the fog have the visibility 0
  await page.evaluate(() => { window.__W.fog = { d: -300 }; }); await wait(1200);
  const fog = await page.evaluate(() => {
    const t = window.__hqfx.town(), c = window.__hqfx.ctx(), ws = c.f2w(1, 0, 0).x - c.f2w(0, 0, 0).x, g = t.pigeons, V = window.__hqfx.ctx().dyn.children.find((o) => o.name === "hq-town-pigeons").geometry.attributes.aV.array,
      A = c.dyn.children.find((o) => o.name === "hq-town-cloth").geometry.attributes.aC.array;
    let bad = 0, inFog = 0, n = 0;
    g.forEach((p, i) => { if (p.x > 6000 + 160) { inFog++; if (V[i * 4 + 3] > 0.01) bad++; } });
    t.lines.forEach((L) => { n++; const mx = (L.x0 + L.x1) / 2; if (mx > 6000 + 160) { inFog++; if (A[L.rope * 4 + 3] > 0.01) bad++; } });
    return { pigeons: g.length, lines: n, inFog, bad };
  });
  check("in the fog: every piece has visibility 0", fog.bad === 0 && fog.inFog > 0, fog);
  // a house falls: its washing goes and its pigeons fly
  const fell = await page.evaluate(async () => {
    window.__W.fog = null; const t = window.__hqfx.town(), city = window.__city, L = t.lines[0], A = window.__hqfx.ctx().dyn.children.find((o) => o.name === "hq-town-cloth").geometry.attributes.aC.array;
    const before = A[L.rope * 4 + 3]; city[L.ia].dead = true; await new Promise((r) => setTimeout(r, 400)); const after = A[L.rope * 4 + 3]; city[L.ia].dead = false;
    return { before, after, cloth: L.cloth.map((k) => A[k * 4 + 3]) };
  });
  check("a fallen house: its washing is gone", fell.before > 0.99 && fell.after === 0 && fell.cloth.every((x) => x === 0), fell);
  // a blast: the pigeons within reach fly up, those far away stay
  const blast = await page.evaluate(async () => {
    const t = window.__hqfx.town(), g = t.pigeons.find((p) => p.state === 0); const near = t.pigeons.filter((p) => Math.hypot(p.x - g.x, p.y - g.y) < 300).map((p) => p.i), far = t.pigeons.filter((p) => Math.hypot(p.x - g.x, p.y - g.y) > 1400).map((p) => p.i);
    window.__W.fx.push({ x: g.x, y: g.y, sp: 150, l: 0.4 }); await new Promise((r) => setTimeout(r, 900));
    const t2 = window.__hqfx.town(); return { near: near.map((i) => t2.pigeons[i].state), far: far.map((i) => t2.pigeons[i].state) };
  });
  check("a blast: the pigeons near it fly (state 1 or 2), the far ones sit", blast.near.length > 0 && blast.near.every((s) => s > 0) && blast.far.every((s) => s === 0), blast);
  check("no console errors", errors.length === 0, errors.slice(0, 4));
  await browser.close(); process.exit(fail ? 1 : 0);
}

if (mode === "cost") {
  await open("&x=5300&y=1600&zoom=6"); await wait(2500);
  const SECS = Number(process.env.SECS ?? 6);
  const run = async () => { await wait(600); await page.evaluate(() => window.__reset()); await wait(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95, p.cpuMedian]; };
  const res = { on: [], off: [] };
  for (let k = 0; k < 3; k++) { res.on.push(await run()); await page.evaluate(() => window.__hqfx.enable("town-life", false)); res.off.push(await run()); await page.evaluate(() => window.__hqfx.enable("town-life", true)); await wait(800); }
  const avg = (a, i) => a.map((x) => x[i]).reduce((x, y) => x + y) / a.length;
  const upd = await page.evaluate(() => window.__hqfx.costs()["town-life"].updateMs), st = await page.evaluate(() => window.__stats());
  console.log("on  median", avg(res.on, 0).toFixed(2), "p95", avg(res.on, 1).toFixed(2), "cpu", avg(res.on, 2).toFixed(2));
  console.log("off median", avg(res.off, 0).toFixed(2), "p95", avg(res.off, 1).toFixed(2), "cpu", avg(res.off, 2).toFixed(2));
  console.log("cost (median on - off)", (avg(res.on, 0) - avg(res.off, 0)).toFixed(2), "ms; update() on the CPU", upd, "ms; stats", JSON.stringify(st), JSON.stringify(res));
  console.log("errors", errors.length ? [...new Set(errors)] : "none"); await browser.close(); process.exit(0);
}

if (mode === "pics") {
  mkdirSync(OUT, { recursive: true });
  await open("&x=5300&y=1600&zoom=6"); await wait(3000);
  if (process.env.OFF) await page.evaluate((o) => { for (const n of o.split(",")) window.__hqfx.enable(n, false); }, process.env.OFF); // OFF=lamps,dof: other effects off, to look at this one alone
  const onoff = async (name, view, settle = 1800) => {
    await look(view); await wait(settle); await save(`${OUT}/${name}-on.jpg`);
    await page.evaluate(() => window.__hqfx.enable("town-life", false)); await wait(900); await save(`${OUT}/${name}-off.jpg`);
    await page.evaluate(() => window.__hqfx.enable("town-life", true)); await wait(1500);
  };
  const info = await page.evaluate(() => { const t = window.__hqfx.town(); return { lines: t.lines.map((L) => ({ ...L, cloth: L.cloth.length })), perches: t.perches.slice(0, 200).map((p) => [p.x, p.y]), pigeons: t.pigeons.map((p) => [p.x, p.y, p.perch]) }; });
  if (process.env.LIST) { console.log(JSON.stringify(info.lines.map((L) => [Math.round((L.x0 + L.x1) / 2), Math.round((L.y0 + L.y1) / 2), Math.round(L.len), L.axis, L.cloth, Math.round(L.z)]))); console.log(JSON.stringify(info.pigeons.map((p) => [Math.round(p[0]), Math.round(p[1])]))); }
  const V = JSON.parse(process.env.VIEWS ?? "{}");
  const view = (k, d) => V[k] ?? d;
  const L0 = info.lines.slice().sort((a, b) => Math.abs(a.x0 - 5300) + Math.abs(a.y0 - 1600) - (Math.abs(b.x0 - 5300) + Math.abs(b.y0 - 1600)))[0];
  const lc = (L) => ({ x: (L.x0 + L.x1) / 2, y: (L.y0 + L.y1) / 2 });
  await onoff("lane", view("lane", { ...lc(L0), zoom: 11, yaw: 0.5, tilt: 0.35 }));
  await onoff("roofs", view("roofs", { x: info.pigeons[0][0], y: info.pigeons[0][1], zoom: 12, yaw: 0.4, tilt: 0.5 }));
  // a sequence: the pigeons sit, a shell lands next to them, 0.5 s and 1.1 s later
  const sv = view("seq", { x: info.pigeons[0][0], y: info.pigeons[0][1], zoom: 9, yaw: 0.4, tilt: 0.55 });
  await look(sv); await wait(500); await save(`${OUT}/seq-1.jpg`);
  await page.evaluate((v) => { window.__W.fx.push({ x: v.x + 260, y: v.y + 190, sp: 150, l: 0.4 }); }, sv); await wait(550); await save(`${OUT}/seq-2.jpg`);
  await wait(650); await save(`${OUT}/seq-3.jpg`);
  // the fog edge: fog from x = 5700 + 300 on; the view looks across the edge
  await page.evaluate(() => { window.__W.fog = { d: -300 }; });
  await onoff("fog", view("fog", { x: 6000, y: 1700, zoom: 6, yaw: 0, tilt: 0.7 }), 2500);
  console.log("errors", errors.length ? [...new Set(errors)] : "none");
  await browser.close(); process.exit(0);
}
