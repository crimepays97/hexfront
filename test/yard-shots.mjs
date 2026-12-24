// yard-shots.mjs - pictures of the yard behind the barracks in the real game (bot match): buildings at work and the workers.
// Needs the running dev server.
//   node test/yard-shots.mjs <tag> [view,view]     pictures <OUT>/<tag>-<view>.png and, for views with `strip`, a row of 12 pictures over 2 s
// Env: BASE_URL (default http://localhost:8801), OUT (default test-results/yard), QUERY (e.g. old=workers), WORKERS (default 50), OIL (level, default 6)
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", OUT = process.env.OUT ?? "test-results/yard";
const tag = process.argv[2] ?? "yard", only = process.argv[3], WORKERS = +(process.env.WORKERS ?? 50), OIL = +(process.env.OIL ?? 6);
mkdirSync(OUT, { recursive: true });
// field 11400 x 5064; the own yard lies behind x = 0: building sites at x = -560, y = 2532 -630 / -300 / +300 / +630; the workers in the middle
const VIEWS = {
  yard: { x: -520, y: 2532, zoom: 4.2, yaw: 0, tilt: 0.75 },
  crew: { x: -560, y: 2532, zoom: 9, yaw: 0.5, tilt: 0.5, strip: 1 },
  "crew-near": { x: -520, y: 2500, zoom: 13, yaw: -0.6, tilt: 0.4, strip: 1 },
  "crew-b": { x: -600, y: 2580, zoom: 13, yaw: 2.2, tilt: 0.4, strip: 1 },
  rock: { x: -700, y: 2532, zoom: 30, yaw: 1.2, tilt: 0.35, strip: 1 }, // close: pickaxes, wheelbarrows, shovels
  bench: { x: -530, y: 2532, zoom: 30, yaw: 1.9, tilt: 0.35, strip: 1 }, // close: welding, hammering, carrying
  lane: { x: -350, y: 2300, zoom: 14, yaw: 0.9, tilt: 0.45, strip: 1 }, // tank lorry, fork lift, signal masts
  oil: { x: -560, y: 1902, zoom: 8, yaw: 0.6, tilt: 0.5, strip: 1 },
  chip: { x: -560, y: 2232, zoom: 9, yaw: 0.6, tilt: 0.5 },
  lab: { x: -560, y: 2832, zoom: 9, yaw: -0.6, tilt: 0.5 },
  sat: { x: -560, y: 3162, zoom: 8, yaw: -0.6, tilt: 0.5 },
  barracks: { x: 150, y: 2532, zoom: 6, yaw: 0.4, tilt: 0.5, strip: 1 },
};
const MAG = +(process.env.MAG || 1); // MAG=3: the middle third of the screen at three times the pixels (the game's camera does not go closer)
let C = [800, 450]; // where the point the view looks at is on the screen
const mid = (w, h) => ({ x: Math.max(0, Math.min(1600 - w, C[0] - w / 2)), y: Math.max(0, Math.min(900 - h, C[1] - h * 0.6)), width: w, height: h });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 }, deviceScaleFactor: MAG });
await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); });
const p = await ctx.newPage(), log = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
p.on("console", (m) => { if (m.type() === "error") log.push("console " + m.text().slice(0, 200)); });
await p.goto(BASE + "/?start" + (process.env.QUERY ? "&" + process.env.QUERY : ""));
await p.waitForSelector("#start", { timeout: 30000 });
await p.waitForTimeout(1200);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click('#start [data-level="easy"]');
await p.waitForSelector("#hotbar .hb-card", { timeout: 60000 });
await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 60000 });
await p.addStyleTag({ content: "#hud,#bars,#console,#scorebox,#menubtn,#spd,#cheat,#help,#msg,#cv+canvas{display:none!important}" });
// everything built, the crew hired: set in the state of this page only
await p.evaluate(([n, oil]) => { const b = window.hexfront.session.b; b.oilLv = [oil, oil]; b.chip = [true, true]; b.lab = [true, true]; b.sat = [true, true]; b.gnss = [true, false]; b.workers = [n, n]; b.money = [5e6, 5e6]; b.oil = [5000, 5000]; }, [WORKERS, OIL]);
await p.waitForTimeout(2500);
for (const [name, v] of Object.entries(VIEWS)) {
  if (only && !only.split(",").includes(name)) continue;
  await p.evaluate((v) => { const R = window.__hf3d.R; R.focus(v.x, v.y, v.zoom); R.orbit(v.yaw, v.tilt); R.snapYaw(v.yaw); }, v);
  await p.waitForTimeout(1200);
  C = await p.evaluate(([x, y]) => window.hexfront.screen(x, y), [v.x, v.y]);
  await p.screenshot(MAG > 1 ? { path: `${OUT}/${tag}-${name}.png`, clip: mid(1600 / MAG, 900 / MAG) } : { path: `${OUT}/${tag}-${name}.png` });
  if (v.strip) { // 12 pictures over 2 s in one sheet: is there movement, and does it read?
    const W = 800, H = 450, shots = [];
    for (let i = 0; i < 12; i++) { shots.push((await p.screenshot({ clip: MAG > 1 ? mid(W / MAG, H / MAG) : { x: 400, y: 200, width: W, height: H } })).toString("base64")); await p.waitForTimeout(110); }
    const sheet = await p.evaluate(async ([shots, W, H]) => {
      const c = new OffscreenCanvas((W / 2) * 4, (H / 2) * 3), g = c.getContext("2d");
      for (let i = 0; i < shots.length; i++) g.drawImage(await createImageBitmap(await (await fetch("data:image/png;base64," + shots[i])).blob()), (i % 4) * (W / 2), Math.floor(i / 4) * (H / 2), W / 2, H / 2);
      const bl = await c.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await bl.arrayBuffer()); let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(s);
    }, [shots, W, H]);
    writeFileSync(`${OUT}/${tag}-${name}-strip.png`, Buffer.from(sheet, "base64"));
  }
  console.log("view", name);
}
console.log("errors", log.length ? log.slice(0, 8) : "none");
await browser.close();
