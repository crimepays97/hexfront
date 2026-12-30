// tug-shots-r3.mjs - screenshots of round 3 (headless Edge): card choice, lane with trench buttons, rules. Needs the running dev server with test login.
//   BASE_URL=http://127.0.0.1:8885 OUT=<folder> node test/tug-shots-r3.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8885", OUT = process.env.OUT ?? "test-results/tug-r3";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [];
for (const size of (process.env.SIZES ?? "1600x900,1280x720").split(",")) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width, height } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Test"); localStorage.setItem("wf_lang", "de"); localStorage.removeItem("wf_tug"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${size} ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${size} console ${m.text()}`); });
  const shot = async (name) => { await p.screenshot({ path: `${OUT}/${size}-${name}.png` }); console.log("shot", size, name); };
  await p.goto(BASE + "/api/auth/fake?name=Ada");
  await p.goto(BASE + "/?start");
  await p.waitForSelector("#start", { timeout: 60000, state: "attached" });
  await p.waitForTimeout(2000);
  await p.evaluate(async () => { (await import("/tug-view.js")).openTug("de"); });
  await p.click('#tug [data-tab="1"][role="tab"]');
  await p.click('#tug [data-pick="gue"]'); // tier 1 is full: the oldest card gives way
  await shot("01-loadout");
  await p.click('#tug [data-lo="go"]');
  await p.waitForTimeout(6000);
  await p.evaluate(() => {
    const { M } = window.__tug;
    for (const u of M.b.units) u.hp = u.mh = 1e9;
    for (const team of [0, 1]) { M.b.money[team] = 900; for (let i = 0; i < 2; i++) M.act(team, { type: "tierup" }); }
    window.__tug.skip(1);
    for (const team of [0, 1]) for (const k of M.b.tug.lo[team].slice(0, 7)) M.act(team, { type: "queue", key: k, d: 1, n: 4 });
    window.__tug.skip(70);
  });
  await p.waitForTimeout(3000);
  await shot("02-fight");
  await p.keyboard.press("g");
  await p.waitForTimeout(1200);
  await shot("03-burn");
  await p.click('#tug [data-hud="help"]');
  await p.waitForTimeout(400);
  await shot("04-rules");
  await p.click('#tug [data-hud="on"]');
  await p.evaluate(() => { window.__tug.M.b.units.filter((u) => u.hq).forEach((u) => { u.hp = u.mh = 100; }); window.__tug.skip(900); });
  await p.waitForSelector('#tug [data-hud="cards"]', { timeout: 30000 });
  await shot("05-end");
  await p.click('#tug [data-hud="cards"]');
  await p.waitForSelector('#tug [data-lo="go"]');
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no errors");
if (errors.length) process.exit(1);
