// hq-blast.mjs - the effect `blast` of the high-quality mode (public/hq-fx/blast.js): explosions and hits.
//   node test/hq-blast.mjs shots [outDir]   three pictures in a row, effect off and on, of: grenade, tank shell on a vehicle, bomb
//   node test/hq-blast.mjs death [outDir]   four pictures each, effect off and on, of a destroyed tank, a destroyed light vehicle and a helicopter crash (event 'death' with the type of the unit; the unit of world-view stays standing as the stand-in of the wreck)
//   node test/hq-blast.mjs cost              frame time with the effect on and off while explosions happen (a salvo every 600 ms), median / p95
//   node test/hq-blast.mjs switch            on and off at run time leaves nothing behind (meshes, draw calls, programs, event listener), pools stay fixed
// Needs the dev server (BASE_URL, default http://127.0.0.1:8923). 1600 x 900. The events are the ones of the simulation (nade, hit, bmbhit)
// handed to R.shot.ev like game.js does; world-view.html has no game loop, so the old picture of the normal mode is only what shot-fx.js
// and bomb-fx.js draw (no game.js particles): "off" is therefore a bit poorer than the real game without the effect.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8923", which = process.argv[2] ?? "shots", OUT = process.argv[3] ?? "docs/packages/aaa-grafik/blast";
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
let fail = 0;
const SLOW = Number(process.env.SLOW ?? 0.1); // the pictures are taken in slow motion (time scale 0.1 of shot-fx.js and of this effect): a screenshot takes ~0.9 s
const check = (name, ok, got) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + name + (got === undefined ? "" : "  " + JSON.stringify(got))); };
const open = async () => {
  await page.goto(`${BASE}/world-view.html?hq=1&n=60`);
  await page.waitForFunction(() => window.__ready && window.__hqfx && window.__hqfx.list().includes("blast") && window.__hqfx.costs().blast.live, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
};
// the scenes: where the camera looks and which events fall (field units relative to a unit of the list)
const SCENES = {
  grenade: { at: "sol", zoom: 18, tilt: 0.32, ev: (p) => [{ k: "nade", x: p.x + 40, y: p.y + 10, r: 150 }, { k: "nade", x: p.x - 30, y: p.y - 25, r: 150 }] },
  shell: { at: "kol", zoom: 16, tilt: 0.3, ev: (p) => [{ k: "hit", x: p.x, y: p.y, z: 20, big: true, tank: true, team: 0 }, { k: "hit", x: p.x + 20, y: p.y + 15, z: 14, team: 0 }, { k: "hit", x: p.x - 18, y: p.y - 10, z: 12, team: 0 }, { k: "hit", x: p.x + 5, y: p.y - 24, z: 16, team: 0 }] },
  bomb: { at: "kol", zoom: 13, tilt: 0.3, ev: (p) => [{ k: "bmbhit", x: p.x + 60, y: p.y + 40, z: 4 }] },
};
SCENES.dtank = { at: "kol", zoom: 10, tilt: 0.3, death: { t: "kol", mh: 1200 } };
SCENES.dlight = { at: "kol", zoom: 10, tilt: 0.3, death: { t: "tgr", mh: 400 } };
SCENES.dheli = { at: "kol", zoom: 8, tilt: 0.25, death: { t: "dro", mh: 650 } };
const setup = (sc0) => page.evaluate(({ sc }) => {
  // the units of world-view stand all over the town; for the pictures a tank and three soldiers are put on open sand (looks only, world-view has no rules)
  const { R } = window.__hf3d, units = [...window.__hqfx.ctx().units().keys()], OX = 1500, OY = 2500;
  if (!window.__moved) { window.__moved = 1; const kol = units.filter((q) => q.t === "kol"), sol = units.filter((q) => q.t === "sol" && !q.walk);
    kol[0].x = OX; kol[0].y = OY; kol[0].ang = 0.4; kol[0].a = 0.4; kol[1].x = OX + 380; kol[1].y = OY + 120;
    [[-60, 90], [-20, 120], [70, -80], [110, -50]].forEach(([dx, dy], i) => { const q = sol[i]; q.x = q.x0 = OX + 1000 + dx; q.y = OY + dy; }); }
  const u = sc.at === "kol" ? units.find((q) => q.t === "kol" && q.x === OX) : { x: OX + 1000, y: OY + 20, t: "sol" };
  R.follow(null); window.__go({ x: u.x, y: u.y, zoom: sc.zoom, tilt: sc.tilt, yaw: 0.5 });
  return { x: u.x, y: u.y, t: u.t };
}, { sc: { at: sc0.at, zoom: sc0.zoom, tilt: sc0.tilt } });
const fire = (sc, p) => page.evaluate(({ sc, p }) => {
  const { R } = window.__hf3d; const evs = sc.death ? [{ k: "death", u: { ...sc.death, id: 4711, x: p.x, y: p.y, team: 0, dead: true } }] : new Function("p", "return (" + sc.ev + ")(p)")(p);
  for (const e of evs) { R.shot.ev(e); if (e.k === "bmbhit") R.bomb.hit({ ...e, x1: e.x, y1: e.y }); if (e.k === "nade" || e.k === "hit" && e.big) R.flash(e.x, e.y, e.k === "nade" ? 16 : 40, "#ffb060", 10, 0.4); }
  return performance.now();
}, { sc: { ...sc, ev: sc.ev.toString() }, p });
const save = async (file) => { await sharp(await page.screenshot()).jpeg({ quality: 92 }).toFile(file); };

if (which === "shots") {
  mkdirSync(OUT, { recursive: true });
  await open();
  for (const [name, sc] of Object.entries(SCENES)) {
    if (!sc.ev || (process.argv[4] && !process.argv[4].split(",").includes(name))) continue; // death scenes have their own mode
    for (const mode of ["off", "on"]) {
      await page.evaluate((m) => window.__hqfx.enable("blast", m === "on"), mode);
      const p = await setup(sc); await page.waitForTimeout(1800);
      await page.evaluate((v) => { window.__hf3d.R.shot.slow = v; }, SLOW);
      const t0 = await fire(sc, p), times = [];
      for (let i = 0; i < 3; i++) { await page.waitForTimeout(i === 0 ? 40 : 160); await save(`${OUT}/${name}-${mode}-${i + 1}.jpg`); times.push(Math.round(await page.evaluate((t) => performance.now() - t, t0))); }
      console.log(name, mode, "pictures at ms after the event:", times.join(", "), "| stats", JSON.stringify(await page.evaluate(() => { const c = window.__hqfx.ctx(); return window.__blastStats ? window.__blastStats() : null; })));
      await page.evaluate(() => { window.__hf3d.R.shot.slow = 1; }); await page.waitForTimeout(2500);
    }
  }
} else if (which === "death") {
  const OUTD = process.argv[3] ?? "docs/packages/aaa-grafik/blast"; mkdirSync(OUTD, { recursive: true });
  await open();
  for (const name of ["dtank", "dlight", "dheli"]) {
    const sc = SCENES[name];
    for (const mode of ["off", "on"]) {
      await page.evaluate((m) => window.__hqfx.enable("blast", m === "on"), mode);
      const p = await setup(sc); await page.waitForTimeout(1800);
      await page.evaluate((v) => { window.__hf3d.R.shot.slow = v; }, SLOW);
      const t0 = await fire({ ...sc, ev: () => [] }, p), times = [];
      for (let i = 0; i < 4; i++) { await page.waitForTimeout(i === 0 ? 40 : 330); await save(`${OUTD}/death-${name.slice(1)}-${mode}-${i + 1}.jpg`); times.push(Math.round(await page.evaluate((t) => performance.now() - t, t0))); }
      console.log(name, mode, "pictures at ms after the event:", times.join(", "));
      await page.evaluate(() => { window.__hf3d.R.shot.slow = 1; }); await page.waitForTimeout(2500);
    }
  }
} else if (which === "cost") {
  await open();
  const SECS = Number(process.env.SECS ?? 8);
  const setScene = async () => { const p = await setup(SCENES.shell); return p; };
  const salvo = () => page.evaluate(() => { // a salvo of every 600 ms: grenade, shell, bomb at three places around the camera focus + small arms hits
    const { R } = window.__hf3d, units = [...window.__hqfx.ctx().units().keys()], k = units.find((u) => u.t === "kol") || units[0];
    window.__salvo = setInterval(() => {
      const r = (a) => (Math.random() - 0.5) * a;
      R.shot.ev({ k: "nade", x: k.x + r(200), y: k.y + r(200) });
      R.shot.ev({ k: "hit", x: k.x + r(160), y: k.y + r(160), z: 20, big: true, tank: true });
      if (Math.random() < 0.3) { const e = { k: "bmbhit", x: k.x + r(240), y: k.y + r(240), z: 4 }; R.shot.ev(e); R.bomb.hit({ ...e, x1: e.x, y1: e.y }); }
      for (let i = 0; i < 6; i++) R.shot.ev({ k: "hit", x: k.x + r(120), y: k.y + r(120), z: 12 });
    }, 600);
  });
  await setScene(); await salvo();
  const run = async () => { await page.waitForTimeout(800); await page.evaluate(() => window.__reset()); await page.waitForTimeout(SECS * 1000); const p = await page.evaluate(() => window.__perf()); return [p.frameMedian, p.frameP95]; };
  const res = { on: [], off: [] };
  for (let k = 0; k < Number(process.env.REPS ?? 3); k++) { res.on.push(await run()); await page.evaluate(() => window.__hqfx.enable("blast", false)); res.off.push(await run()); await page.evaluate(() => window.__hqfx.enable("blast", true)); }
  const med = (a) => a.map((x) => x[0]).reduce((x, y) => x + y) / a.length, p95 = (a) => a.map((x) => x[1]).reduce((x, y) => x + y) / a.length;
  console.log("blast on median", med(res.on).toFixed(2), "p95", p95(res.on).toFixed(2), " off median", med(res.off).toFixed(2), "p95", p95(res.off).toFixed(2), " cost median", (med(res.on) - med(res.off)).toFixed(2), "ms", JSON.stringify(res));
  console.log("update on the CPU (ms per frame, window.__hqfx.costs().blast.updateMs):", JSON.stringify(await page.evaluate(() => window.__hqfx.costs().blast)));
  console.log("draw calls (stats):", JSON.stringify(await page.evaluate(() => window.__stats())));
} else if (which === "switch") {
  await open();
  const snap = () => page.evaluate(() => { const { renderer, scene } = window.__hf3d; let names = []; scene.traverse((o) => { if (o.name && o.name.startsWith("hq-blast")) names.push(o.name); }); return { names, programs: renderer.info.programs.length, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, live: window.__hqfx.costs().blast.live }; });
  const a = await snap(); check("on: two meshes, effect alive", a.names.length === 2 && a.live, a);
  const sc = SCENES.bomb; const p = await setup(sc); await fire(sc, p); await page.waitForTimeout(500);
  await page.evaluate(() => { window.__gone = 0; window.__hf3d.scene.traverse((o) => { if (o.name && o.name.startsWith("hq-blast")) { o.geometry.addEventListener("dispose", () => window.__gone++); o.material.addEventListener("dispose", () => window.__gone++); } }); });
  await page.evaluate(() => window.__hqfx.enable("blast", false)); await page.waitForTimeout(500);
  const b = await snap(); const gone = await page.evaluate(() => window.__gone);
  check("off: meshes gone, geometries and materials freed (4 dispose events), effect asleep", b.names.length === 0 && !b.live && gone === 4, { ...b, gone });
  await page.evaluate(() => window.__hqfx.enable("blast", true)); await page.waitForTimeout(500); await fire(sc, p); await page.waitForTimeout(500);
  const c0 = await snap(); check("on again: built anew", c0.names.length === 2 && c0.live, c0);
  await page.evaluate(() => window.__hqfx.enable("blast", false)); await page.waitForTimeout(300);
  const c = await snap(); check("off again: nothing left", c.names.length === 0 && !c.live, c);
  await page.evaluate(() => window.__hqfx.enable("blast", true)); await page.waitForTimeout(500);
  const bursts = await page.evaluate(async () => { const { R } = window.__hf3d, k = [...window.__hqfx.ctx().units().keys()][0]; for (let i = 0; i < 400; i++) R.shot.ev({ k: "bmbhit", x: k.x + (i % 20) * 7, y: k.y + (i % 13) * 9, z: 4 }); await new Promise((r) => setTimeout(r, 120)); let n = 0; window.__hf3d.scene.traverse((o) => { if (o.name === "hq-blast-puffs") n = o.geometry.instanceCount; if (o.name === "hq-blast-streaks") n += 1000 * o.geometry.instanceCount; }); return n; });
  check("a flood of 400 bombs keeps the pools at their ceilings (puffs <= 520, streaks <= 120)", bursts % 1000 <= 520 && Math.floor(bursts / 1000) <= 120, bursts);
  // 60 vehicles die in the same tick (an atomic bomb): the pools stay at their ceilings, nobody throws, soldiers get nothing
  await page.evaluate(() => window.__hqfx.enable("blast", false)); await page.evaluate(() => window.__hqfx.enable("blast", true)); await page.waitForTimeout(500);
  const crowd = await page.evaluate(async () => { const { R } = window.__hf3d, k = [...window.__hqfx.ctx().units().keys()][0], ts = ["kol", "tgr", "dro", "mas", "bmb", "sol"];
    for (let i = 0; i < 60; i++) R.shot.ev({ k: "death", u: { t: ts[i % ts.length], id: 100 + i, mh: 1200, x: k.x + (i % 10) * 12, y: k.y + Math.floor(i / 10) * 12, blown: i % 3 === 0 ? { nuke: 1 } : undefined } });
    let max = 0; for (let j = 0; j < 12; j++) { await new Promise((r) => setTimeout(r, 60)); let n = 0; window.__hf3d.scene.traverse((o) => { if (o.name === "hq-blast-puffs") n = Math.max(n, o.geometry.instanceCount); if (o.name === "hq-blast-streaks") n = Math.max(n, 0); }); max = Math.max(max, n); }
    let sk = 0; window.__hf3d.scene.traverse((o) => { if (o.name === "hq-blast-streaks") sk = o.geometry.instanceCount; });
    return { puffs: max, streaks: sk }; });
  check("60 vehicles die in one tick: puffs <= 520, streaks <= 120", crowd.puffs <= 520 && crowd.puffs > 0 && crowd.streaks <= 120, crowd);
  await page.evaluate(() => window.__hf3d.R.setQuality({ hq: false, tex: false })); await page.waitForTimeout(800);
  const d = await snap(); check("mode off: nothing of the effect left", d.names.length === 0 && !d.live, d);
}
console.log("errors", errors.length ? [...new Set(errors)] : "none");
await browser.close();
process.exit(fail || errors.length ? 1 : 0);
