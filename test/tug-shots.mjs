// tug-shots.mjs - screenshots of the mode "Tauziehen" (headless Edge). Needs the running dev server.
//   BASE_URL=http://127.0.0.1:8815 OUT=test-results/tug node test/tug-shots.mjs
// The page is opened directly (tug-view.js openTug); orders go through window.__tug, both sides are played by the script.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8815", OUT = process.env.OUT ?? "test-results/tug";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [];
for (const size of (process.env.SIZES ?? "1600x900,1100x800,1366x768,844x390").split(",")) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width, height } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${size} ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${size} console ${m.text()}`); });
  await p.goto(BASE + "/?start");
  await p.waitForSelector("#start", { timeout: 30000 });
  await p.waitForTimeout(1500);
  const open = async () => { await p.evaluate(async () => { (await import("/tug-view.js")).openTug("de"); }); await p.click('#tug [data-lo="go"]'); };
  const shot = async (name) => { await p.screenshot({ path: `${OUT}/${size}-${name}.png` }); console.log("shot", size, name); };
  /** Both sides buy and order what they can, `rounds` times, with `seconds` of match between. */
  const play = (rounds, seconds) => p.evaluate(([rounds, seconds]) => {
    for (let r = 0; r < rounds; r++) {
      const { M } = window.__tug;
      for (const team of [0, 1]) {
        for (const a of [{ type: "worker" }, { type: "fort", key: ["mg", "pak", "mor"][r % 3], x: 0, y: 0 }, { type: "tierup" }]) if (r % 2 === team || a.type !== "tierup") M.act(team, a);
        const lo = M.b.tug.lo[team];
        for (let i = 0; i < 3; i++) M.act(team, { type: "queue", key: lo[(r * 3 + i + team * 2) % lo.length], d: 1 });
      }
      window.__tug.skip(seconds);
    }
  }, [rounds, seconds]);
  await open();
  await p.waitForTimeout(6000);
  await shot("01-start");
  await play(6, 14);
  await p.waitForTimeout(3000);
  await shot("02-early");
  /** Both sides get money for big waves: what a match looks like late. */
  await p.evaluate(() => {
    const { M } = window.__tug;
    for (const team of [0, 1]) {
      M.b.money[team] = 6000;
      for (let i = 0; i < 3; i++) M.act(team, { type: "tierup" });
    }
    window.__tug.skip(1);
    for (const team of [0, 1]) for (const k of M.b.tug.lo[team]) M.act(team, { type: "queue", key: k, d: 1, n: ["ak", "uzi"].includes(k) ? 12 : ["gl", "rpg", "flame"].includes(k) ? 6 : 2 });
    window.__tug.skip(42);
  });
  await p.waitForTimeout(2500);
  await shot("03-waves");
  if (size === (process.env.SIZES ?? "1600x900").split(",")[0]) {
    await p.evaluate(() => window.__tug.skip(600));
    await p.waitForTimeout(2500);
    await shot("04-end");
    for (let i = 0; i < 5; i++) { // open and close five times
      await p.evaluate(() => window.__tug.close());
      await p.waitForTimeout(400);
      await open();
      await p.waitForTimeout(1200);
    }
    await shot("05-reopened");
  }
  await p.evaluate(() => window.__tug.close());
  await p.waitForTimeout(800);
  await shot("06-closed");
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no page errors");
if (errors.length) process.exit(1);
