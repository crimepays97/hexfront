// fire-shots.mjs - before/after pictures of every fire of the game (public/flame-kit.js, docs/packages/aaa-grafik/feuer.md).
//   node test/fire-shots.mjs <phase> [scene,scene,..] [outDir]     phase: "before" or "after" (only a name in the file, the code is the one on disk)
//   node test/fire-shots.mjs perf                                   performance mode: no fire effect (no flame-kit mesh, no fire particles)
// Scenes: blast (shell hit), wreck, vehicle, molotov, ground (big ground fire after bomb / air strike), jet (Scorcher), jetlob (Lobster), ball (fireball of a shell),
//         wreckwide (smoke column over a wreck, whole picture), bomb (bomb fireball), nuke, nukefire, camp (camp fire of the rebel HQ), town (fire pits and clay ovens of the town)
// Every scene is shot in the normal and in the high-quality mode: <outDir>/<scene>-<normal|hq>-<phase>.jpg. 1600 x 900. Needs the dev server (BASE_URL).
// world-view.html has no game loop: this script wraps R.frame like hq-smoke.mjs and hands the renderer what game.js would hand it.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8956", phase = process.argv[2] ?? "after", only = process.argv[3] && process.argv[3] !== "all" ? process.argv[3].split(",") : null;
const OUT = process.argv[4] ?? "docs/packages/aaa-grafik/feuer";
const POS = [1900, 2200]; // open desert
const SCENES = {
  wreck: { zoom: 14, tilt: 0.3, at: POS, war: { WR: [{ id: 9001, x: POS[0], y: POS[1], kind: "kol", a: 0.7, team: 0, fire: true, t: 0 }] }, dy: -10 },
  wreckwide: { zoom: 5, tilt: 0.3, at: POS, war: { WR: [{ id: 9001, x: POS[0], y: POS[1], kind: "kol", a: 0.7, team: 0, fire: true, t: 0 }] }, dy: 90, wait: 9000, wide: true }, // the whole column of smoke over a burning wreck (hq-fx/smoke.js)
  vehicle: { zoom: 14, tilt: 0.3, at: POS, war: { burn: [POS[0], POS[1]] }, dy: -10 },
  molotov: { zoom: 11, tilt: 0.32, at: POS, war: { fires: [{ x: POS[0], y: POS[1], r: 60, until: 1e9, from: 0, team: 0 }] } },
  ground: { zoom: 5, tilt: 0.32, at: POS, war: { fires: [{ x: POS[0], y: POS[1], r: 160, until: 1e9, from: 0, team: 0 }] } },
  jet: { zoom: 8, tilt: 0.3, at: [POS[0] + 80, POS[1]], war: { jet: { x: POS[0] - 100, y: POS[1] + 10, x2: POS[0] + 230, y2: POS[1], hot: 0 } } },
  jetlob: { zoom: 8, tilt: 0.3, at: [POS[0] + 80, POS[1]], war: { jet: { x: POS[0] - 100, y: POS[1] + 10, x2: POS[0] + 230, y2: POS[1], hot: 1 } } },
  ball: { zoom: 14, tilt: 0.3, at: POS, war: { ball: [POS[0], POS[1]], freeze: 0.22 }, wait: 1500, ah: 50 },
  blast: { zoom: 14, tilt: 0.3, at: POS, war: { ev: [{ k: "hit", x: POS[0], y: POS[1], z: 20, big: true, tank: true, team: 0 }, { k: "hit", x: POS[0] + 25, y: POS[1] + 15, z: 14, team: 0 }], slow: 0.1 }, wait: 3000, ah: 40 }, // a tank shell: the fireball of hq-fx/blast.js (high-quality mode) and shot-fx.js
  bomb: { zoom: 11, tilt: 0.3, at: POS, war: { bomb: [POS[0], POS[1]], slow: 0.1 }, wait: 4500, ah: 40 },
  nuke: { zoom: 2.2, tilt: 0.3, at: POS, war: { nuke: [POS[0], POS[1]], freeze: 3.0 }, wait: 4300, ah: 150 },
  nukefire: { zoom: 2.2, tilt: 0.3, at: POS, war: { nuke: [POS[0], POS[1]], freeze: 0.9 }, wait: 2600, ah: 150 }, // the first second of the atom bomb: the ball of fire
  camp: { base: "freedom", zoom: 14, tilt: 0.4, find: "camp", wait: 1500, ah: 10 },
  town: { zoom: 14, tilt: 0.4, find: "town", wait: 1500, ah: 10 },
};
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }); // the flame is shot close: a window of 800 x 450 round the fire, in real pixels of 2x
await ctx.addInitScript(() => localStorage.removeItem("wf_hqfx_off"));
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 400)); });
const save = async (file, at) => { // 800 x 450 round the point (screen pixels) the fire stands at, or the whole picture
  let clip; if (at) { const x = Math.max(0, Math.min(800, at[0] - 400)), y = Math.max(0, Math.min(450, at[1] - 225)); clip = { x, y, width: 800, height: 450 }; }
  await sharp(await page.screenshot(clip ? { clip } : {})).resize(1600, 900).jpeg({ quality: 92 }).toFile(file); };

const open = async (hq, perf) => {
  await page.goto(`${BASE}/world-view.html?n=0${hq ? "&hq=1" : ""}${perf ? "&perf=1" : ""}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  if (hq) await page.waitForFunction(() => window.__hqfx && window.__hqfx.list().length > 0 && window.__hqfx.costs().smoke.live, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
};
// what game.js hands the renderer: wrecks, ground fires, jets, a persistent particle list; one scene at a time
const stage = (sc) => page.evaluate((sc) => {
  const { R } = window.__hf3d, w = sc.war || {};
  const W = window.__fw || (window.__fw = { PT: [], now: 0 });
  W.war = w; W.fz = null; W.jetObj = null; W.PT.length = 0; window.__hf3d.R.shot.slow = w.slow ?? 1; W.t0 = performance.now(); W.done = {};
  if (!R.__fw) {
    R.__fw = true; const f = R.frame;
    R.frame = (st) => {
      const w = W.war; st.S.ph = "bat"; st.PT = W.PT; st.ctick = 1; st.WR = w.WR || []; st.fires = w.fires || null;
      if (w.jet && !W.jetObj) W.jetObj = { seed: 3, ...w.jet }; if (!w.jet) W.jetObj = null; if (W.jetObj) W.jetObj.l = 0.25; st.S.fl = W.jetObj ? new Map([[1, W.jetObj]]) : new Map();
      const age = (performance.now() - W.t0) / 1000; if (w.freeze !== undefined && age >= w.freeze) { st.dt = 0; W.fz = W.fz ?? age; } const simAge = W.fz ?? age;
      if (w.burn) { // game.js damaged(): a vehicle below 20 % burns (here without the vehicle)
        if (R.flameAt) R.flameAt(w.burn[0], w.burn[1], 12, 20, 1, st.dt);
        else for (let i = 0; i < 3; i++) if (Math.random() < 0.6 * st.dt * 60) { const sm = Math.random() < 0.25, q = { x: w.burn[0] + (Math.random() - 0.5) * 22, y: w.burn[1] + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 10, h: sm ? 30 : 16, vh: sm ? 26 : 55, l: sm ? 1.6 : 0.6, m: sm ? 1.6 : 0.6, s: sm ? 10 : 15, k: sm ? 0 : 1, burn: !sm }; q.s *= 2.4; q.h += 40; q.vh += 45; W.PT.push(q); }
      }
      if (w.ball && !W.done.ball) { W.done.ball = 1; const [x, y] = w.ball, R_ = Math.random, a_ = () => R_() * 6.283; // game.js: a tank shell going in
        for (let i = 0; i < 26; i++) { const a = a_(), v = 30 + R_() * 130, l = 0.35 + R_() * 0.4; W.PT.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, h: 35 + R_() * 35, vh: 60 + R_() * 150, l, m: l, s: 40 + R_() * 34, k: 1, burn: 1 }); }
        for (let i = 0; i < 40; i++) { const a = a_(), v = 20 + R_() * 90, l = 1.5 + R_() * 1.5; W.PT.push({ x: x + (R_() - 0.5) * 30, y: y + (R_() - 0.5) * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, h: 40 + R_() * 40, vh: 40 + R_() * 80, l, m: l, s: 30 + R_() * 26, k: 0 }); } }
      if (w.ev && !W.done.ev) { W.done.ev = 1; for (const e of w.ev) { R.shot.ev(e); if (e.big) R.flash(e.x, e.y, 40, "#ffb060", 10, 0.4); } }
      if (w.bomb && !W.done.bomb) { W.done.bomb = 1; const e = { k: "bmbhit", x: w.bomb[0], y: w.bomb[1], z: 4 }; R.shot.ev(e); R.bomb.hit({ ...e, x1: e.x, y1: e.y }); }
      if (w.nuke) { st.tick = 1000 + Math.round(simAge * 60); st.nukes = [{ id: 1, x: w.nuke[0], y: w.nuke[1], tick: 700 }]; } // tick 700: the 5 s delay of the bomb is over at once
      return f(st);
    };
  }
  R.follow(null);
  if (sc.base) R.setBuildings([0, 0], undefined, [sc.base, sc.base]);
  window.__go({ x: (sc.at ? sc.at[0] : undefined) , y: (sc.at ? sc.at[1] : undefined) + (sc.dy || 0), zoom: sc.zoom, yaw: sc.yaw ?? 0.5, tilt: sc.tilt });
}, sc);
// camp / town: the fire is found in the scene (the camp fire is the glowing embers box of the rebel HQ, a town fire the lowest puff of a smoke source) and the camera goes there
const findFire = (sc) => page.evaluate(async (sc) => {
  const { RT } = await import('/rt.js'), { ZG, scene } = window.__hf3d; let hit = null; const V = ZG.position.constructor;
  scene.traverse((o) => {
    if (hit) return;
    if (sc.find === 'camp' && o.isMesh && o.material && o.material.color && [0xff9d3a, 0xff6a1a].includes(o.material.color.getHex()) && o.geometry.type === 'BoxGeometry') hit = o.getWorldPosition(new V());
    if (sc.find === 'town' && o.isPoints && o.geometry.attributes.position.count >= 14 && o.geometry.attributes.position.count % 7 === 0 && o.parent && o.parent !== scene) { const a = o.geometry.attributes.position; let b = 0; for (let j = 1; j < 7; j++) if (a.getY(j) < a.getY(b)) b = j; hit = new V(a.getX(b), a.getY(b), a.getZ(b)); o.localToWorld(hit); }
  });
  if (!hit) return null; const l = ZG.worldToLocal(hit.clone()), fx = l.x / 0.01 + RT.w / 2, fy = l.z / 0.01 + RT.h / 2;
  window.__go({ x: fx, y: fy, zoom: sc.zoom, yaw: 0.5, tilt: sc.tilt }); return [fx, fy];
}, sc);

const run = async (hq) => {
  const mode = hq ? "hq" : "normal";
  await open(hq, false);
  for (const [name, sc] of Object.entries(SCENES)) {
    if (only && !only.includes(name)) continue;
    await stage(sc); await page.waitForTimeout(sc.wait ?? 2600); if (sc.find) { sc.at = await findFire(sc); console.log(name, "fire at", sc.at); await page.waitForTimeout(800); if (!sc.at) continue; } if (process.env.DBG) console.log(name, JSON.stringify(await page.evaluate(() => { const c = window.__hf3d.R.cam; return { z: c.zoom, zs: c.zs, px: c.px, py: c.py, yaw: c.yaw, tilt: c.tilt }; })));
    const file = `${OUT}/${name}-${mode}-${phase}.jpg`; let at = sc.at && !sc.wide ? await page.evaluate(([x, y, h]) => window.__hf3d.R.projC(x, y, h), [sc.at[0], sc.at[1] + (sc.dy || 0), sc.ah ?? 20]) : null;
    if (process.env.DBG) console.log(name, "at", at); if (at && !(at[0] >= 0 && at[1] >= 0)) at = null; await save(file, at); console.log(file);
    await page.evaluate(() => { const W = window.__fw; W.war = {}; }); await page.waitForTimeout(400);
  }
};

mkdirSync(OUT, { recursive: true });
if (phase === "perf") {
  await open(false, true);
  await stage(SCENES.wreck); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => { let n = 0, v = 0; window.__hf3d.scene.traverse((o) => { if (o.name === "flame-kit") { n++; if (o.visible && o.geometry.instanceCount > 0) v++; } }); return { flameMeshes: n, drawing: v }; });
  console.log("perf mode:", JSON.stringify(r)); if (r.drawing) errors.push("flame-kit draws in performance mode");
  await save(`${OUT}/wreck-perf.jpg`);
} else { await run(false); await run(true); }
console.log("errors", errors.length ? [...new Set(errors)] : "none");
await browser.close();
process.exit(errors.length ? 1 : 0);
