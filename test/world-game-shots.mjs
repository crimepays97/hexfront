// world-game-shots.mjs - pictures of the desert world in the REAL game (bot match): the fog of war over the town and own units in it.
// Needs the running dev server.   node test/world-game-shots.mjs <dir>      Env: BASE_URL, QUERY (e.g. oldworld=1)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", OUT = process.argv[2] ?? "test-results/world-game";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } });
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
const cards = await p.$$("#hotbar .hb-card");
for (let i = 0; i < 4; i++) await cards[1].click(); // four assault troopers per wave
await p.waitForTimeout(6000);
await p.screenshot({ path: `${OUT}/fog-start.png` }); // the whole field: the enemy half under the veil
const zoomAt = async (x, y, n) => { await p.mouse.move(x, y); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, -240); await p.waitForTimeout(120); } await p.waitForTimeout(1500); };
await zoomAt(800, 430, 6);
await p.screenshot({ path: `${OUT}/fog-town.png` }); // the edge of the veil in the town, close
await p.waitForFunction(() => { const b = window.hexfront.session.b; return b.units.some((u) => u.team === 0 && u.x > 4300 && !u.dead) || b.tick > 60 * 110; }, null, { timeout: 150000 });
await p.waitForTimeout(9000);
await p.screenshot({ path: `${OUT}/fog-units.png` }); // own units in the town open the veil
console.log("tick", await p.evaluate(() => window.hexfront.session.b.tick), log.length ? log.join("\n") : "errors none");
await browser.close();
