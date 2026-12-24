// ui-shots.mjs - screenshots of every part of the interface (start menu, match with all bars, console, score box, card tip, building window, pause, end).
// Used for before/after comparisons of pure styling work. Needs the running dev server.
//   BASE_URL=http://localhost:8801 TAG=vorher node test/ui-shots.mjs
// Env: TAG (file prefix), OUT (folder), SIZE (WxH, default 1600x900), SCALE (device pixel ratio, default 1), END=1 (play until the end screen), CSS (path of an extra stylesheet injected into the page, for variants)
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const TAG = process.env.TAG ?? "shot";
const OUT = process.env.OUT ?? "test-results/ui";
const [W, H] = (process.env.SIZE ?? "1600x900").split("x").map(Number);
const SCALE = Number(process.env.SCALE ?? 1);
const CSS = process.env.CSS ? readFileSync(process.env.CSS, "utf8") : "";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); });
const p = await ctx.newPage();
const log = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
const css = async () => { if (CSS) await p.addStyleTag({ content: CSS }); };
const shot = async (name, clip) => { await p.screenshot({ path: `${OUT}/${TAG}-${name}.png`, ...(clip ? { clip } : {}) }); console.log("shot", name); };
// bounding box around several elements, with a margin, clamped to the window
const around = async (sels, m = 14) => {
  const r = await p.evaluate((sels) => { let a = null; for (const s of sels) for (const e of document.querySelectorAll(s)) { const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue; a = a ? { l: Math.min(a.l, b.left), t: Math.min(a.t, b.top), r: Math.max(a.r, b.right), b: Math.max(a.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; } return a; }, sels);
  if (!r) return null;
  const x = Math.max(0, r.l - m), y = Math.max(0, r.t - m);
  return { x, y, width: Math.min(W, r.r + m) - x, height: Math.min(H, r.b + m) - y };
};
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FEHLER", name, String(e).split("\n")[0]); } };

await p.goto(BASE + "/?start");
await p.waitForSelector("#start", { timeout: 30000 });
await css();
await p.waitForTimeout(1500);
await shot("01-start");
await step("start-hover", async () => { await p.hover('#start [data-go="match"]'); await p.waitForTimeout(300); await shot("02-start-hover"); });
await step("start-focus", async () => { await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.focus('#start [data-level="medium"]'); await p.hover("#start .st-rkb h2"); await p.waitForTimeout(300); const c = await around(["#start .st-rkb"]); await shot("03-start-karten", c); });

await p.click('#start [data-level="easy"]');
await p.waitForSelector("#hotbar .hb-card", { timeout: 60000 });
await css();
await p.waitForTimeout(7000); // countdown 3-2-1
for (let i = 0; i < 3; i++) { await p.click("#cheat"); await p.waitForTimeout(150); }
await p.waitForTimeout(800);
await step("order", async () => { const cards = p.locator("#hotbar .hb-card"); await cards.nth(0).click(); await cards.nth(0).click(); await cards.nth(1).click(); await p.waitForTimeout(400); });
await p.mouse.move(W / 2, H / 2);
await p.waitForTimeout(400);
await shot("10-match");
await step("bars", async () => shot("11-leisten", await around(["#bars", "#hotbar", "#fortbar", "#tacbar", "#yardbar"])));
await step("console", async () => shot("12-konsole", await around(["#console"])));
await step("score", async () => shot("13-punkte", await around(["#scorebox"])));
await step("tools", async () => shot("14-ecke-oben-rechts", { x: W - 420, y: 0, width: 420, height: 120 }));
await step("card-hover", async () => { await p.hover("#hotbar .hb-card >> nth=1"); await p.waitForTimeout(900); await shot("15-karte-hover-fenster", await around(["#cardtip", "#hotbar"])); });
await step("fort-sel", async () => { await p.click("#fortbar .hb-card >> nth=0"); await p.mouse.move(W / 2, H / 3); await p.waitForTimeout(400); await shot("16-befestigung-gewaehlt", await around(["#fortbar", "#tacbar", "#yardbar"])); await p.keyboard.press("Escape"); });
await step("yard", async () => {
  await p.click("#yardbar .hb-card >> nth=0"); await p.waitForTimeout(700);
  if (!(await p.locator("#yardwin:not([hidden])").count())) { await p.click("#yardbar .hb-card >> nth=0"); await p.waitForTimeout(700); }
  await shot("17-gebaeude-fenster", await around(["#yardwin", "#yardbar"]));
  await shot("17b-match-mit-fenster");
});
await step("lab", async () => {
  const n = await p.locator("#yardbar .hb-card").count();
  for (let i = 1; i < n; i++) { await p.click(`#yardbar .hb-card >> nth=${i}`); await p.waitForTimeout(350); }
  await p.waitForTimeout(6000); // build time 5 s
  for (let i = 0; i < n; i++) { await p.click(`#yardbar .hb-card >> nth=${i}`); await p.waitForTimeout(500); if (await p.locator("#yardwin.lab:not([hidden])").count()) break; }
  await shot("18-forschung-fenster");
  await p.keyboard.press("Escape");
});
await step("unit", async () => { await p.waitForTimeout(500); await shot("19-match-spaeter"); });
await step("broke", async () => { for (let i = 0; i < 6; i++) { await p.click("#cheatm"); await p.waitForTimeout(120); } await p.waitForTimeout(700); await p.mouse.move(W / 2, H / 3); await shot("20-leisten-gesperrt", await around(["#bars", "#hotbar", "#fortbar", "#tacbar", "#yardbar"])); await shot("21-konsole-ohne-geld", await around(["#console"])); for (let i = 0; i < 6; i++) { await p.click("#cheat"); await p.waitForTimeout(120); } });
await step("pause", async () => { await p.keyboard.press("p"); await p.waitForTimeout(600); await shot("22-pause", await around(["#pausebox"], 60)); await p.keyboard.press("p"); });
if (process.env.END === "1") await step("end", async () => {
  for (let i = 0; i < 30; i++) { await p.click("#cheat"); await p.waitForTimeout(60); }
  const cards = p.locator("#hotbar .hb-card"); const n = await cards.count();
  for (let i = 0; i < 6; i++) await cards.nth(n - 2).click({ modifiers: ["Shift"] });
  for (let i = 0; i < 2; i++) { await p.click("#spd"); await p.waitForTimeout(300); }
  await p.waitForFunction(() => /over|won|lost/.test(document.body.className) || [...document.querySelectorAll("#tablet *,#banner *")].some((e) => /SIEG|NIEDERLAGE|VICTORY|DEFEAT/i.test(e.textContent || "") && e.offsetWidth > 0), null, { timeout: 420000 });
  await p.waitForTimeout(3000); await shot("30-ende");
  await p.waitForTimeout(25000); await shot("31-ende-spaeter");
});
console.log(log.slice(0, 8).join("\n") || "keine Seitenfehler");
await browser.close();
