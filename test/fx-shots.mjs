// fx-shots.mjs - pictures of every weapon firing in the REAL game (bot match), for before/after rows of shots, flight and impact.
// Needs the running dev server. It starts a match against the easy bot, then replaces the units of the local simulation by a small
// scene (one shooter, one target that never dies), slows the clock down and takes pictures at the muzzle and at the target.
//   node test/fx-shots.mjs <tag> [scene,scene,...]        e.g. node test/fx-shots.mjs vorher ak,kol
// Env: BASE_URL (default http://localhost:8801), OUT (default test-results/fx), SLOW (clock factor, default 0.2), FRAMES (default 3),
//      GAP (ms between frames, default 220), VIEWS (muzzle,flight,hit), QUERY (extra query string, e.g. fxold=1)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8801", OUT = process.env.OUT ?? "test-results/fx";
const SLOW = Number(process.env.SLOW ?? 0.2), FRAMES = Number(process.env.FRAMES ?? 3), GAP = Number(process.env.GAP ?? 220);
const VIEWS = (process.env.VIEWS ?? "muzzle,flight,hit").split(",");
const [tag = "shot", only] = process.argv.slice(2), PERF = tag === "perf";
mkdirSync(OUT, { recursive: true });

// shooter (team 0) at X0, target (team 1) d further on; tg: kind of the target (an artillery piece inside its dead zone never shoots back)
const X0 = 2300, Y0 = 2532;
const S = (w, d, extra = {}) => ({ sh: { t: "sol", w }, d, ...extra });
export const SCENES = {
  ak: S("ak", 380), uzi: S("uzi", 220), snp: S("snp", 520), gl: S("gl", 420), flame: S("flame", 300), jav: S("jav", 620, { tg: "kol" }),
  kol: { sh: { t: "kol" }, d: 520 }, mini: { sh: { t: "mini" }, d: 460 }, mas: { sh: { t: "mas" }, d: 560 }, tec: { sh: { t: "tec" }, d: 380 },
  dro: { sh: { t: "dro" }, d: 380 }, mg: { sh: { t: "mg" }, d: 420 }, mgx: { sh: { t: "mgx" }, d: 460 }, pak: { sh: { t: "pak" }, d: 520, tg: "kol" },
  mor: { sh: { t: "mor" }, d: 1000 },
  // impacts on other kinds of target
  "ak-sol": S("ak", 300, { tg: "sol" }), "kol-sol": { sh: { t: "kol" }, d: 420, tg: "sol" }, "mini-dro": { sh: { t: "mini" }, d: 420, tg: "dro" },
};

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...(PERF ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); });
const p = await ctx.newPage();
const log = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
p.on("console", (m) => { if (m.type() === "error") log.push("console " + m.text().slice(0, 200)); if (process.env.DBG && m.text().startsWith("hb ")) console.log(m.text()); });
await p.goto(BASE + "/?start" + (process.env.QUERY ? "&" + process.env.QUERY : ""));
await p.waitForSelector("#start", { timeout: 30000 });
await p.waitForTimeout(1200);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click('#start [data-level="easy"]');
await p.waitForSelector("#hotbar .hb-card", { timeout: 60000 });
await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 60000 });
await p.addStyleTag({ content: "#hud,#bars,#console,#scorebox,#menubtn,#spd,#cheat,#help,#msg,#cv+canvas{display:none!important}" });

// perf: 150 units of every kind (75 a side, nobody dies) in a fire fight at close range; time between two frames over SECS seconds per view
//   node test/fx-shots.mjs perf        Env: N (default 150), SECS (default 8)
if (PERF) {
  if (process.env.PRE) await p.evaluate(process.env.PRE); // development: an expression run in the page before the units are set up
  const N = Number(process.env.N ?? 150), SECS = Number(process.env.SECS ?? 8);
  await p.evaluate(({ N }) => {
    const s = window.hexfront.session, b = s.b, base = { cd: 0.4, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, hp: 1e9, mh: 1e9 };
    const MIX = [["sol", "ak"], ["sol", "uzi"], ["sol", "ak"], ["sol", "snp"], ["tec"], ["sol", "gl"], ["kol"], ["sol", "flame"], ["mini"], ["sol", "ak"], ["dro"], ["sol", "jav"], ["sol", "uzi"], ["mas"], ["sol", "ak"], ["mor"], ["mg"], ["pak"], ["sol", "ak"], ["kol"]];
    b.units = []; b.bullets = []; b.shells = []; b.nades = []; b.missiles = []; b.queue = [{}, {}]; b.oil = [1e9, 1e9]; b.log = b.log.slice(0, b.li);
    let id = 9000; const per = Math.ceil(N / 2), rows = 9;
    for (const team of [0, 1]) for (let i = 0; i < per; i++) { const k = MIX[i % MIX.length], row = i % rows, col = Math.floor(i / rows), dir = team ? -1 : 1;
      b.units.push({ ...base, id: id++, t: k[0], w: k[1], team, x: 2600 - dir * (170 + col * 95), y: 2532 + (row - (rows - 1) / 2) * 105, a: team ? Math.PI : 0, ta: team ? Math.PI : 0 }); }
    const gaps = []; let last = performance.now(); (function loop() { const n = performance.now(); gaps.push(n - last); last = n; requestAnimationFrame(loop); })();
    window.__gaps = gaps;
    // PROF: milliseconds per frame spent inside the functions of shot-fx.js
    const sh = window.__hf3d.R.shot, P = (window.__prof = {}); for (const k of ["frame", "bullets", "lobbed", "flush", "ev", "rig", "shellOff", "nozzle"]) { const fn = sh[k]; if (typeof fn !== "function") continue; P[k] = 0; sh[k] = (...a) => { const t = performance.now(), r = fn(...a); P[k] += performance.now() - t; return r; }; }
  }, { N });
  if (process.env.HACK) await p.evaluate(process.env.HACK); // development: an expression run in the page before measuring
  for (const [name, zoom] of (process.env.ZOOMS ? [["feld", 1]] : [["feld", 1], ["zoom6", 6], ["zoom10", 10]])) {
    await p.evaluate((zoom) => { const R = window.__hf3d.R; if (zoom > 1) R.focus(2600, 2532, zoom); else R.home(); }, zoom);
    await p.waitForTimeout(3000);
    await p.evaluate(() => { window.__gaps.length = 0; for (const k in window.__prof) window.__prof[k] = 0; });
    const cdp = process.env.CPUPROF ? await ctx.newCDPSession(p) : null; // CPUPROF=1: where the time goes, by function (self time)
    if (cdp) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); }
    await p.waitForTimeout(SECS * 1000);
    if (cdp) { const { profile } = await cdp.send("Profiler.stop"), self = new Map(), dts = profile.timeDeltas, byId = new Map(profile.nodes.map((n) => [n.id, n]));
      profile.samples.forEach((id, i) => { const n = byId.get(id), k = n.callFrame.functionName + " " + n.callFrame.url.split("/").pop() + ":" + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + dts[i] / 1000); });
      console.log([...self].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, v]) => (v / SECS).toFixed(1).padStart(7) + " ms/s  " + k).join("\n")); }
    const r = await p.evaluate(() => { const s = [...window.__gaps].sort((a, b) => a - b), pk = (q) => +s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(2); const b = window.hexfront.session.b; return { frames: s.length, median: pk(0.5), p95: pk(0.95), units: b.units.length, bullets: b.bullets.length, fxMsPerFrame: +(Object.values(window.__prof).reduce((a, x) => a + x, 0) / s.length).toFixed(2), stats: window.__hf3d.R.shot.stats, calls: window.__hf3d.R.info ? window.__hf3d.R.info() : undefined }; });
    console.log(name, JSON.stringify(r));
    if (process.env.SHOT) await p.screenshot({ path: `${OUT}/${process.env.SHOT}-perf-${name}.png` });
  }
}
// The clock of the match is driven from here: rate 1 = real time, 0 = frozen. A picture is taken with everything standing still.
await p.evaluate(() => {
  const s = window.hexfront.session, T = (window.__tc = { rate: 1, tick: s.b.tick, last: performance.now(), want: null });
  s.target = () => Math.floor(T.tick);
  (function loop() {
    const n = performance.now(), dt = Math.min(0.05, (n - T.last) / 1000); T.last = n;
    const R = window.__hf3d.R, sh = R.shot;
    if (T.want && T.want(s.b, sh)) { T.want = null; T.rate = 0; T.done && T.done(); }
    T.tick += dt * 60 * T.rate; if (sh) sh.slow = T.rate;
    if (window.__hb && (T.hb = (T.hb || 0) + 1) % 6 === 0) { const u = s.b.units[0] || {}; console.log("hb " + [s.b.tick, s.b.units.length, s.b.bullets.length, +(u.cd || 0).toFixed(2), JSON.stringify(sh && sh.stats), T.rate, s.b.bullets[0] && Math.round(s.b.bullets[0].x)].join(" ")); }
    requestAnimationFrame(loop);
  })();
});
// runs the match at `rate` until cond(b, shot) holds, then freezes it
const until = async (rate, cond, arg) => (process.env.DBG && console.log('until', rate, String(cond).slice(0, 40), arg, await p.evaluate(() => { const b = window.hexfront.session.b; return [Math.round(performance.memory.usedJSHeapSize / 1e6), b.tick, b.units.length, b.bullets.length, b.log.length, document.querySelectorAll('*').length]; })), 0) || p.evaluate(([rate, cond, arg]) => new Promise((res) => { const T = window.__tc, f = new Function("b", "sh", "arg", "T", "return (" + cond + ")"); T.mark = undefined; T.want = (b, sh) => f(b, sh, arg, T); const mine = (T.want = (b, sh) => f(b, sh, arg, T)); T.done = res; T.rate = rate; setTimeout(() => { if (T.want === mine) { T.want = null; T.rate = 0; res("timeout"); } }, 25000); }), [rate, cond, arg]);
if (process.env.DBG) await p.evaluate(() => { window.__hb = 1; });
// no 20-s wave in the test scenes (the page hung at that tick with the emptied field); only in this test page, nothing in the game changes
await p.evaluate(async () => { const m = await import("/rt.js"); m.RT.ticks = 1e9; }); // also keeps the bot quiet
const flying = "(b.bullets.length + b.shells.length + b.nades.length + b.missiles.length)";
for (const [name, sc] of PERF ? [] : Object.entries(SCENES)) {
  if (only && !only.split(",").includes(name)) continue;
  await p.evaluate(({ sc, X0, Y0 }) => {
    const s = window.hexfront.session, b = s.b;
    s.bots = [false, false]; // no bot orders into the scene
    const base = { cd: 0.6, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false };
    b.units = []; b.bullets = []; b.shells = []; b.nades = []; b.missiles = []; b.queue = [{}, {}]; b.oil = [1e6, 1e6]; b.log = b.log.slice(0, b.li);
    const tgT = sc.tg || "mor";
    b.units.push({ ...base, id: 9001, team: 0, x: X0, y: Y0, a: 0, ta: 0, hp: 1e7, mh: 1e7, ...sc.sh });
    b.units.push({ ...base, id: 9002, team: 1, x: X0 + sc.d, y: Y0, a: Math.PI, ta: Math.PI, hp: 1e7, mh: 1e7, t: tgT, w: tgT === "sol" ? "ak" : undefined, cd: 1e6 });
    window.__tc.rate = 1;
  }, { sc, X0, Y0 });
  const cams = { muzzle: [X0 + 20, Y0, 14, 0.9, 0.3], flight: [X0 + sc.d / 2, Y0, Math.min(9, 3400 / sc.d), 0.5, 0.45], hit: [X0 + sc.d - 10, Y0, 12, -0.7, 0.4] };
  // every picture is taken on fresh ground a little further along, so craters and smoke of the picture before are not in it
  let lane = 0, dy = 0;
  const look = async (v) => { dy = (lane++ % 14 - 7) * 110; const [x, y, zoom, yaw, tilt] = cams[v]; await p.evaluate(([x, y, zoom, yaw, tilt, yy]) => { const R = window.__hf3d.R, b = window.hexfront.session.b; for (const u of b.units) if (u.id > 9000) u.y = yy; b.bullets = []; b.shells = []; b.nades = []; b.missiles = []; R.focus(x, y, zoom); R.orbit(yaw, tilt); R.snapYaw(yaw); }, [x, y + dy, zoom, yaw, tilt, Y0 + dy]); await p.waitForTimeout(700); };
  const snap = async (v, i) => {
    const [x, y] = cams[v], c = await p.evaluate(([x, y]) => window.hexfront.screen(x, y), [x, y + dy]), w = v === "flight" ? 1600 : 960, h = v === "flight" ? 900 : 540;
    const clip = { x: Math.max(0, Math.min(1600 - w, c[0] - w / 2)), y: Math.max(0, Math.min(900 - h, c[1] - h * 0.6)), width: w, height: h };
    await p.screenshot({ path: `${OUT}/${tag}-${name}-${v}-${i}.png`, clip });
  };
  await look("muzzle");
  if (process.env.PROBE) { await p.waitForTimeout(3000); console.log("probe", JSON.stringify(await p.evaluate(process.env.PROBE))); continue; } // development: PROBE="<js expression>" prints it for the scene and goes on
  // the flame jet lives on the real clock of the page (it fades within 0.25 s when the match stands), so it is photographed while running
  if (sc.sh.w === "flame") { for (const v of VIEWS) for (let i = 0; i < FRAMES; i++) { await look(v); await p.evaluate(() => { window.__tc.want = 0; window.__tc.rate = 1; }); await p.waitForTimeout(900 + i * 350); await snap(v, i); } console.log("scene", name); continue; }
  // the muzzle: the moment something leaves the weapon (a new round in the air, or the flame jet), a few hundredths of a second on
  const fire = sc.sh.w === "flame" ? "b.units[0].rc > 0.5" : `(T.mark === undefined ? (T.mark = ${flying}, false) : ${flying} > T.mark || (${flying} < T.mark && (T.mark = ${flying}, false))) || b.units[0].rc > 0.97`;
  if (VIEWS.includes("muzzle")) for (let i = 0; i < FRAMES; i++) { if (i) await look("muzzle"); await until(1, fire); await until(0.25, "(T.n = (T.n || 0) + 1) > arg", 2 + i * 3); await p.evaluate(() => { window.__tc.n = 0; }); await p.waitForTimeout(120); await snap("muzzle", i); }
  if (VIEWS.includes("flight")) { for (let i = 0; i < FRAMES; i++) {
    await look("flight"); await until(1, fire);
    await until(0.3, `(() => { const o = b.bullets[0] || b.missiles[0], s = b.shells[0] || b.nades[0]; if (o) return o.t !== undefined ? o.t > 0.25 + 0.5 * ${i} : Math.abs(o.x - ${X0}) > arg; if (s) return s.t / s.T > 0.3 + 0.2 * ${i}; return b.units[0].rc > 0.5 && false; })()`, sc.d * (0.3 + 0.2 * i));
    // the camera goes to the round itself, so the picture shows it close
    const at = await p.evaluate(() => { const b = window.hexfront.session.b, o = b.bullets[0] || b.missiles[0], s = b.shells[0] || b.nades[0], R = window.__hf3d.R; const q = o ? [o.x, o.y, o.z || 0] : s ? [s.x0 + (s.x1 - s.x0) * (s.t / s.T), s.y0 + (s.y1 - s.y0) * (s.t / s.T), s.z0 !== undefined ? 900 : 0] : null; if (q) R.focus(q[0], q[1], q[2] > 150 ? 6.5 : 11); return q; });
    await p.waitForTimeout(700);
    if (at) { const c = await p.evaluate(([x, y]) => window.hexfront.screen(x, y), at); await p.screenshot({ path: `${OUT}/${tag}-${name}-flight-${i}.png`, clip: { x: Math.max(0, Math.min(640, c[0] - 480)), y: at[2] > 150 ? 0 : Math.max(0, Math.min(360, c[1] - 300)), width: 960, height: at[2] > 150 ? 900 : 540 } }); }
    else await snap("flight", i); } }
  if (VIEWS.includes("hit")) { for (let i = 0; i < FRAMES; i++) {
    await look("hit"); await until(1, fire); await until(1, `${flying} === 0`); await until(0.3, "(T.n = (T.n || 0) + 1) > arg", 2 + i * 8); await p.evaluate(() => { window.__tc.n = 0; });
    await p.waitForTimeout(120); await snap("hit", i); } }
  console.log("scene", name);
}
console.log("errors", log.length ? log.slice(0, 8) : "none");
await browser.close();
