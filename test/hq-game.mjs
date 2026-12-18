// hq-game.mjs - the high-quality surfaces in the REAL game (not the world viewer): starts a match against the easy bot the way a player does,
// pauses it, looks at a corner of the town and switches the option "High-Quality-Modus" in the options menu by a click.
// Writes <dir>/{near,normal}-{off,off2,on,off3}.png (same view; off2 = a second picture without any change, the noise of wind and smoke),
// preload-near.png (wf_hq=1 before the page loads), reload-near.png (reload in the middle of the match), and prints window.__hq after each
// step, the requests for /textures/hq/ with their status and the share of pixels that differ.
// Needs the game server: npx wrangler dev --port <p>; BASE_URL=http://127.0.0.1:<p>.     node test/hq-game.mjs <dir>
// OLD=1 serves public/render3d.js as it is in the last commit (git show HEAD:...), to show a bug of the committed state next to the fix.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import sharp from "sharp";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8787", dir = process.argv[2] ?? "test-results/hq-game";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [], reqs = [];
const old = process.env.OLD ? execSync("git show HEAD:public/render3d.js", { maxBuffer: 1 << 26 }).toString() : null;
const VIEWS = { near: [Number(process.env.X ?? 4500), Number(process.env.Y ?? 2532), 14], normal: [Number(process.env.X ?? 4500), Number(process.env.Y ?? 2532), 5] }; // own side of the town (seat 0 comes from the left), outside the fog
async function open(pre) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } }), page = await ctx.newPage();
  if (pre) await ctx.addInitScript(() => { localStorage.setItem("wf_hq", "1"); localStorage.setItem("wf_perf", "0"); });
  if (old) await page.route("**/render3d.js*", (r) => r.fulfill({ contentType: "text/javascript", body: old }));
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" || /hq textures|shader/i.test(m.text())) errors.push("console: " + m.text().slice(0, 300)); });
  page.on("response", (r) => { if (r.url().includes("/textures/hq/")) reqs.push([r.status(), Number(r.headers()["content-length"] ?? 0)]); });
  await page.goto(`${BASE}/?start&debug`);
  await page.waitForTimeout(3000);
  await page.fill("#stName", "Tester"); // the bot buttons need a name
  await page.getByText("leicht", { exact: true }).click();
  await page.waitForFunction(() => window.hexfront?.state?.units?.length > 0 || window.__hf?.B?.()?.units?.length > 0 || document.querySelector("#hotbar [data-card]"), null, { timeout: 90000 });
  await page.waitForTimeout(9000); // faction choice, tactics, countdown
  return page;
}
const hq = (page) => page.evaluate(() => JSON.stringify(window.__hq ?? "window.__hq fehlt"));
async function shot(page, view, name) {
  await page.evaluate(([x, y, z]) => window.__hf.R().focus(x, y, z), VIEWS[view]);
  await page.waitForTimeout(1500);
  const css = await page.addStyleTag({ content: "body > *:not(canvas) { visibility: hidden !important; }" }); // the picture of the world alone, without menus and the pause window
  await page.screenshot({ path: `${dir}/${view}-${name}.png` });
  await css.evaluate((e) => e.remove());
}
async function toggle(page) { // the way a player does it: gear, checkbox, gear
  await page.click("#gfxBtn"); await page.click(`#gfxMenu [data-g="${(await page.getAttribute("#gfxMenu .sel","data-g"))==="hq"?"normal":"hq"}"]`); // dropdown (AAA point 19) replaced the HQ checkbox
  await page.waitForTimeout(6000);
}
async function diff(a, b) { // share of pixels that differ by more than 12 of 255 in one channel, and the mean difference
  const [A, B] = await Promise.all([a, b].map((f) => sharp(`${dir}/${f}.png`).removeAlpha().raw().toBuffer()));
  let n = 0, sum = 0;
  for (let i = 0; i < A.length; i += 3) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); sum += d; if (d > 12) n++; }
  return `${(100 * n / (A.length / 3)).toFixed(1)} % der Pixel, mittlere Abweichung ${(sum / (A.length / 3)).toFixed(1)} von 255`;
}
const page = await open(false);
await page.waitForTimeout(8000); // shadows, far houses and the first smoke settle
await page.keyboard.press("p"); // pause: against the bot without a limit, so nothing but wind and smoke moves
console.log("start        ", await hq(page), "requests", reqs.length);
for (const v of ["near", "normal"]) { await shot(page, v, "off"); await shot(page, v, "off2"); }
await toggle(page);
console.log("option an    ", await hq(page), "requests", reqs.length, "status", [...new Set(reqs.map((r) => r[0]))].join(","), "MB", (reqs.reduce((s, r) => s + r[1], 0) / 1048576).toFixed(1));
for (const v of ["near", "normal"]) await shot(page, v, "on");
await toggle(page);
console.log("option aus   ", await hq(page));
for (const v of ["near", "normal"]) await shot(page, v, "off3");
for (const v of ["near", "normal"]) {
  console.log(v.padEnd(7), "aus gegen aus (Rauschen):", await diff(`${v}-off`, `${v}-off2`));
  console.log(v.padEnd(7), "aus gegen an            :", await diff(`${v}-off`, `${v}-on`));
  console.log(v.padEnd(7), "an gegen wieder aus     :", await diff(`${v}-on`, `${v}-off3`));
  console.log(v.padEnd(7), "aus gegen wieder aus    :", await diff(`${v}-off`, `${v}-off3`));
}
await toggle(page); // on again, then reload in the middle of the match (wf_hq=1 is stored)
await page.reload(); await page.waitForTimeout(15000);
console.log("neu geladen  ", await hq(page));
await shot(page, "near", "reload").catch((e) => errors.push("reload shot: " + e.message));
await page.context().close();
const p2 = await open(true);
await p2.keyboard.press("p");
console.log("vorab an     ", await hq(p2));
await shot(p2, "near", "preload");
console.log("errors", errors.length ? errors : "none");
await browser.close();
