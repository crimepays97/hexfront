// hq-post1.mjs - before/after pictures and measurements of three post effects of the high-quality mode (public/hq-fx/): grade (point 3),
// aa (point 10), lens (point 17). Needs the dev server (BASE_URL, default http://127.0.0.1:8902). Pictures go to docs/packages/aaa-grafik/<effect>/.
//   node test/hq-post1.mjs shots grade|aa     the same frozen frame with the effect off and on: town (zoom 6), near (zoom 13), overview,
//                                             roofs and alley; for aa also magnified crops (8x, nearest pixel)
//   node test/hq-post1.mjs team               the grading pass itself on colour patches: team blue and red, sand, sky, white, a light of 4.0
//   node test/hq-post1.mjs flicker            thin lines under a slow camera move: how much the picture changes from frame to frame, aa off / on
//   node test/hq-post1.mjs lens               an explosion (shake of the table + flash) in the orbit view and in the follow camera
// The page is frozen for the pictures (own clock, frames stepped by hand), so off and on show exactly the same moment.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8902", mode = process.argv[2] ?? "shots", fx = process.argv[3] ?? "grade";
const OUT = process.env.OUT ?? "docs/packages/aaa-grafik";
const VIEWS = { town: "n=60&x=5300&y=1600&zoom=6", near: "n=60&x=5300&y=1600&zoom=13", overview: "n=60", roofs: "n=0&x=5600&y=2300&zoom=9&yaw=0.6&tilt=0.8", alley: "n=20&x=5000&y=1519&zoom=14&yaw=1.2&tilt=0.14" };
// crops for aa: [view, name, x, y, w, h] in the 1600 x 900 picture, shown 8 times as large
const CROPS = (process.env.CROPS ? JSON.parse(process.env.CROPS) : [["roofs", "lamp", 580, 380, 200, 112], ["roofs", "flag", 480, 260, 200, 112], ["alley", "line", 440, 220, 200, 112], ["alley", "lantern", 800, 220, 200, 112]]);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage(), errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
let fails = 0;
const wait = (ms) => page.waitForTimeout(ms);

async function open(view) {
  await page.goto(`${BASE}/world-view.html?hq=1&${VIEWS[view] ?? view}`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  await page.waitForFunction(() => window.__hqfx && window.__hqfx.list().includes("aa"), null, { timeout: 30000 });
  await page.evaluate(() => { for (const n of ["grade", "aa", "lens"]) window.__hqfx.enable(n, true); });
  await wait(3500); // surfaces, shaders, the two lookup pictures of SMAA
  await page.evaluate(() => { // freeze: own clock, frames only when __step() is called
    let cb = null, fake = performance.now();
    window.requestAnimationFrame = (f) => { cb = f; return 0; };
    performance.now = () => fake;
    window.__step = (n = 1, ms = 16.7) => { for (let i = 0; i < n; i++) { fake += ms; const f = cb; cb = null; if (f) f(fake); } };
    const R = window.__hf3d.R, frame = R.frame; window.__shk = 0;
    R.frame = (st) => frame.call(R, Object.assign(st, { shk: window.__shk, boom: window.__boom || 0 }));
    window.__play = (n) => { for (let i = 0; i < n; i++) { window.__step(1); window.__shk = window.__shk > 0.2 ? window.__shk * 0.86 : 0; } }; // the shake decays as in game.js
  });
  await wait(300);
}
const set = async (name, on) => { await page.evaluate(([n, v]) => { window.__hqfx.enable(n, v); window.__step(3, 0.01); }, [name, on]); await wait(250); await page.evaluate(() => window.__step(2, 0.01)); await wait(150); };
const grab = async () => page.screenshot({ type: "png" });
const save = async (buf, file) => { await sharp(buf).jpeg({ quality: 93, chromaSubsampling: "4:4:4" }).toFile(file); console.log("wrote", file); };
const crop = async (buf, [x, y, w, h], file) => { await sharp(await sharp(buf).extract({ left: x, top: y, width: w, height: h }).png().toBuffer()).resize(w * 8, h * 8, { kernel: "nearest" }).jpeg({ quality: 95, chromaSubsampling: "4:4:4" }).toFile(file); console.log("wrote", file); };

if (mode === "shots") {
  const dir = `${OUT}/${fx}`; mkdirSync(dir, { recursive: true });
  const views = process.argv[4] ? process.argv[4].split(",") : Object.keys(VIEWS);
  for (const v of views) {
    await open(v);
    if (fx === "aa") await set("grade", false); // the grain would hide what a single pixel does; lens is idle anyway
    await set(fx, false); const off = await grab(); await save(off, `${dir}/${v}-off.jpg`);
    await set(fx, true); const on = await grab(); await save(on, `${dir}/${v}-on.jpg`);
    if (fx === "aa") for (const c of CROPS.filter((c) => c[0] === v)) { await crop(off, c.slice(2), `${dir}/${v}-crop-${c[1]}-off.jpg`); await crop(on, c.slice(2), `${dir}/${v}-crop-${c[1]}-on.jpg`); }
    const a = await sharp(off).raw().toBuffer(), b = await sharp(on).raw().toBuffer(); let d = 0, ch = 0; for (let i = 0; i < a.length; i++) { const x = Math.abs(a[i] - b[i]); d += x; if (x > 6) ch++; }
    console.log(v, "mean difference per channel", (d / a.length).toFixed(3), "of 255; share of values changed by more than 6:", (100 * ch / a.length).toFixed(2), "%");
    if (fx === "grade" && !(d / a.length > 4 && d / a.length < 9.5)) { console.log("FAIL grade: mean difference", v, "should be 4 to 8 (limit 9.5 with the grain)"); fails++; } // visible at a direct comparison, but not heavy-handed
  }
} else if (mode === "team") {
  await open("town");
  const res = await page.evaluate(async () => {
    const c = window.__hqfx.ctx(), T = c.THREE, pass = c.composer.passes[window.__hqfx.order().indexOf("grade")];
    const hex = { ownBlue: "#2f78ff", enemyRed: "#ff3b3b", blueShade: "#34506f", redShade: "#6a2f28", sand: "#d9b26a", sky: "#9cc4e8", white: "#ffffff", grey18: "#777777", black: "#050505" };
    const names = Object.keys(hex), n = names.length + 2, data = new Float32Array(n * 4);
    names.forEach((k, i) => { const col = new T.Color(hex[k]); data.set([col.r, col.g, col.b, 1], i * 4); }); // T.Color turns sRGB into linear light, as the materials do
    data.set([4, 3.2, 2, 1], names.length * 4); data.set([24, 24, 24, 1], (names.length + 1) * 4); names.push("light 4.0 warm", "light 24");
    const src = new T.DataTexture(data, n, 1, T.RGBAFormat, T.FloatType); src.needsUpdate = true;
    const rt = new T.WebGLRenderTarget(n, 1, { type: T.FloatType }), u = pass.uniforms, keep = [u.uVig.value.x, u.uVig.value.z];
    u.uVig.value.x = 0; u.uVig.value.z = 0; u.tDiffuse.value = src; // no vignette, no grain: the colour work alone
    c.renderer.setRenderTarget(rt); pass.fsQuad.render(c.renderer); c.renderer.setRenderTarget(null);
    const out = new Float32Array(n * 4); c.renderer.readRenderTargetPixels(rt, 0, 0, n, 1, out);
    u.uVig.value.x = keep[0]; u.uVig.value.z = keep[1]; src.dispose(); rt.dispose();
    const enc = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
    const hue = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 1e-6) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round(((h * 60) + 360) % 360); };
    return names.map((k, i) => { const a = [...data.slice(i * 4, i * 4 + 3)], b = [...out.slice(i * 4, i * 4 + 3)]; return { name: k, before: a.map(enc), after: b.map(enc), hueBefore: hue(...a), hueAfter: hue(...b), finite: b.every(Number.isFinite) }; });
  });
  const dh = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  for (const r of res) {
    console.log(r.name.padEnd(16), "before", String(r.before).padEnd(12), "after", String(r.after).padEnd(12), "hue", r.hueBefore, "->", r.hueAfter, r.finite ? "" : "NOT FINITE");
    if (!r.finite) fails++;
    if ((r.name === "ownBlue" || r.name === "enemyRed") && dh(r.hueBefore, r.hueAfter) > 6) { console.log("FAIL team colour", r.name, "changes its hue by more than 6 degrees"); fails++; }
    if (r.name === "enemyRed" && r.after[0] < r.after[2] + 100) { console.log("FAIL red is no longer red"); fails++; }
    if (r.name === "ownBlue" && r.after[2] < r.after[0] + 100) { console.log("FAIL blue is no longer blue"); fails++; }
    if (r.name === "black" && r.after.some((c) => c > 12)) { console.log("FAIL black is lifted"); fails++; }
    if (r.name === "blueShade" && r.after[2] < 60) { console.log("FAIL a dark team shade sinks"); fails++; }
  }
} else if (mode === "flicker") {
  for (const v of (process.argv[3] ? process.argv[3].split(",") : ["roofs", "alley"])) {
    await open(v);
    await page.evaluate(() => { window.__hqfx.enable("grade", false); window.__hqfx.enable("lens", false); });
    const q = new URLSearchParams(VIEWS[v]), x0 = Number(q.get("x")), y0 = Number(q.get("y")), zoom = Number(q.get("zoom"));
    const run = async (on) => {
      await set("aa", on); const frames = [];
      for (let i = 0; i < 12; i++) { // a slow pan: a third of a field unit per frame, well under a pixel
        await page.evaluate(([x, y, z]) => { window.__hf3d.R.focus(x, y, z); window.__hf3d.R.cam.zs = z; window.__step(1, 0.01); }, [x0 + i * 0.35, y0 + i * 0.2, zoom]); await wait(60);
        frames.push(await sharp(await grab()).greyscale().raw().toBuffer());
      }
      let sum = 0, big = 0, n = 0; for (let k = 1; k < frames.length; k++) { const a = frames[k - 1], b = frames[k]; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); sum += d; if (d > 24) big++; n++; } }
      return { meanChange: +(sum / n).toFixed(4), pixelsJumping: +(1e6 * big / n).toFixed(1) };
    };
    const off = await run(false), on = await run(true);
    console.log(v, "aa off", JSON.stringify(off), "aa on", JSON.stringify(on), "(meanChange: grey levels per pixel and frame; pixelsJumping: per million pixels a change of more than 24 grey levels between two frames)");
  }
} else if (mode === "lens") {
  const dir = `${OUT}/lens`; mkdirSync(dir, { recursive: true });
  // 1. orbit view: a hit shakes the table (the shake jumps to 20 and decays as in game.js) and flashes near the middle of the view
  await open("town");
  const hit = (shk, x, y, z, inten) => page.evaluate(([shk, x, y, z, inten]) => { window.__shk = shk; if (inten) window.__hf3d.R.flash(x, y, z, "#ffb066", inten, 0.9); }, [shk, x, y, z, inten]);
  const state = () => page.evaluate(() => { const c = window.__hqfx.ctx(), p = c.composer.passes[window.__hqfx.order().indexOf("lens")]; return { enabled: p.enabled, fx: p.uniforms.uFx.value.toArray().map((v) => +v.toFixed(4)), dirt: p.uniforms.uDirt.value.toArray().map((v) => +v.toFixed(3)), camShift: window.__hf3d.camera.position.toArray().map((v) => +v.toFixed(3)) }; });
  await page.evaluate(() => window.__play(2)); await wait(150); await save(await grab(), `${dir}/orbit-0-quiet.jpg`); console.log("quiet", JSON.stringify(await state()));
  for (const on of [false, true]) {
    await page.evaluate((on) => { window.__hqfx.enable("lens", on); window.__play(40); }, on); // settle
    await hit(20, 5300, 1600, 60, 34);
    await page.evaluate(() => window.__play(3)); await wait(150); await save(await grab(), `${dir}/orbit-1-hit-${on ? "on" : "off"}.jpg`); if (on) console.log("hit +3 frames", JSON.stringify(await state()));
    await page.evaluate(() => window.__play(9)); await wait(150); await save(await grab(), `${dir}/orbit-2-after200ms-${on ? "on" : "off"}.jpg`); if (on) console.log("+12 frames", JSON.stringify(await state()));
    await page.evaluate(() => window.__play(24)); await wait(150); await save(await grab(), `${dir}/orbit-3-after600ms-${on ? "on" : "off"}.jpg`); if (on) console.log("+36 frames", JSON.stringify(await state()));
    await page.evaluate(() => window.__play(120)); await wait(100); if (on) console.log("+156 frames", JSON.stringify(await state()));
  }
  // 2. the follow camera: the lens carries sand and drops; then an explosion close by
  await open("n=60&x=5300&y=1600&zoom=6");
  const who = await page.evaluate(() => { const c = window.__hqfx.ctx(), us = [...c.units().keys()].filter((u) => u && u.t === "sol" && !u.walk); const u = us[Math.floor(us.length / 2)] || us[0]; window.__fu = u; window.__hf3d.R.follow(u); window.__play(90); return u ? { id: u.id, x: Math.round(u.x), y: Math.round(u.y), w: u.w } : null; });
  console.log("following", JSON.stringify(who));
  await wait(200);
  for (const on of [false, true]) { await set("lens", on); await page.evaluate(() => window.__play(90)); await wait(150); await save(await grab(), `${dir}/follow-0-${on ? "on" : "off"}.jpg`); if (on) console.log("follow", JSON.stringify(await state())); }
  await hit(22, who.x + 120, who.y + 40, 40, 60);
  await page.evaluate(() => window.__play(3)); await wait(150); await save(await grab(), `${dir}/follow-1-blast-near.jpg`); console.log("blast +3", JSON.stringify(await state()));
  await page.evaluate(() => window.__play(27)); await wait(150); await save(await grab(), `${dir}/follow-2-blast-after500ms.jpg`); console.log("blast +30", JSON.stringify(await state()));
  await page.evaluate(() => window.__play(150)); await wait(150); await save(await grab(), `${dir}/follow-3-blast-after3s.jpg`); console.log("blast +180", JSON.stringify(await state()));
  // 3. back in the orbit view: the dirt of the explosion fades, and without anything going on the pass is off again
  await page.evaluate(() => { window.__hf3d.R.follow(null); window.__play(60 * 45); }); console.log("orbit, 45 s later", JSON.stringify(await state()));
}
console.log("errors", errors.length ? errors : "none");
await browser.close();
process.exit(errors.length || fails ? 1 : 0);
