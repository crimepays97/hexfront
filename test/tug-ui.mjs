// tug-ui.mjs - the controls of "Tauziehen" by clicks only (headless Edge). Needs the running dev server with DISCORD_FAKE (cheats).
//   BASE_URL=http://127.0.0.1:8815 OUT=test-results/tug-ui node test/tug-ui.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8815", OUT = process.env.OUT ?? "test-results/tug-ui";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [];
const check = (ok, what) => { if (!ok) errors.push(what); };
for (const size of (process.env.SIZES ?? "1600x900,1366x768,844x390").split(",")) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width, height } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Test"); localStorage.setItem("wf_lang", "de"); localStorage.removeItem("wf_tug"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${size} ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${size} console ${m.text()}`); });
  const shot = async (name) => { await p.screenshot({ path: `${OUT}/${size}-${name}.png` }); console.log("shot", size, name); };
  const game = () => p.evaluate(() => { const b = window.__tug.M.b; return { money: b.money[0], queue: b.queue[0], workers: b.workers[0], tier: b.tug.tier[0], forts: Object.keys(b.tug.forts[0]), tick: b.tick }; });
  const click = async (sel, options) => { await p.click(sel, options); await p.waitForTimeout(250); };
  await p.goto(BASE + "/?start");
  await p.waitForSelector('#start[data-test="1"]', { timeout: 30000, state: "attached" });
  await p.waitForTimeout(2500);
  await click('#start [data-go="bot"]');
  const tiles = await p.$$eval("#start .st-gm b", (l) => l.map((b) => b.textContent));
  check(tiles.join("|") === "Classic|Tauziehen|Endless Spawn 20s|Operation", `${size} tiles ${tiles}`);
  await shot("01-menu");
  await click('#start [data-game="tug"]');
  await p.waitForSelector('#tug [data-lo="go"]');
  await shot("02-loadout");
  await click('#tug [data-pick="ak"]');
  check(await p.isDisabled('#tug [data-lo="go"]'), `${size} start open with 10 cards`);
  await click('#tug [data-pick="ak"]');
  await click('#tug [data-lo="go"]');
  await p.waitForTimeout(5000);
  await shot("03-start");
  await click('#tug [data-buy="uzi"]');
  await click('#tug [data-buy="ak"]');
  check((await game()).queue.uzi === 1, `${size} order`);
  await click('#tug [data-less="uzi"]');
  check(!(await game()).queue.uzi, `${size} minus button`);
  await click('#tug [data-buy="ak"]', { button: "right" });
  check(!(await game()).queue.ak, `${size} right click`);
  await click('#tug [data-buy="snp"]', { force: true }); // aria-disabled: a player can still tap it and reads why
  check(!(await game()).queue.snp, `${size} locked tier was ordered`);
  await p.evaluate(() => { const b = window.__tug.M.b, own = b.units.find((u) => u.id === b.tug.hq[0]); own.hp = own.mh = 1e9; window.__tug.skip(60); b.money[0] = 300; }); // the house holds: an idle player would lose before the end of the script
  await click("#tug .tg-worker");
  await click('#tug [data-tier="2"] .tg-unlock');
  await click('#tug [data-fort="mg"]');
  check((await game()).forts.length === 0, `${size} first tap built`);
  await shot("04-range");
  await click('#tug [data-fort="mg"]');
  await p.evaluate(() => window.__tug.skip(60));
  await click('#tug [data-buy="snp"]');
  await click('#tug [data-buy="ak"]');
  let g = await game();
  check(g.workers === 1 && g.tier === 2 && g.forts.includes("mg") && g.queue.snp === 1, `${size} actions ${JSON.stringify(g)}`);
  await p.evaluate(() => window.__tug.skip(45));
  await p.waitForTimeout(3000);
  await shot("05-fight");
  await p.keyboard.press("p");
  await p.waitForTimeout(400);
  const held = (await game()).tick;
  await p.waitForTimeout(600);
  check((await game()).tick === held, `${size} pause does not hold`);
  await shot("06-pause");
  await click('#tug [data-hud="on"]');
  await p.evaluate(() => window.__tug.skip(240));
  await p.waitForTimeout(2500);
  await shot("07-overtime");
  await p.evaluate(() => window.__tug.skip(600));
  await p.waitForSelector('#tug [data-hud="again"]', { timeout: 15000 });
  await shot("08-end");
  // nothing of the controls lies outside the window or over another control
  const bad = await p.evaluate(() => [...document.querySelectorAll("#tug .tg-top,#tug .tg-bottom")].map((e) => e.getBoundingClientRect()).filter((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).length);
  check(!bad, `${size} controls outside the window`);
  await click('#tug [data-hud="again"]');
  await p.waitForTimeout(1500);
  check((await game()).tick < 600, `${size} again`);
  await click('#tug [data-hud="pause"]');
  await click('#tug [data-hud="give"]');
  await click('#tug [data-hud="give"]');
  await click('#tug [data-hud="menu"]');
  check(!(await p.$("#tug")), `${size} back to the menu`);
  await ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no errors");
if (errors.length) process.exit(1);
