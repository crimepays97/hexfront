// ui-shots-duo.mjs - screens that need two players or a finished match: ready screen (#vs), spectator bar (#wspect), tool buttons (hover, menus), end window and replay bar.
//   BASE_URL=http://localhost:8801 TAG=nachher node test/ui-shots-duo.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://localhost:8801", TAG = process.env.TAG ?? "shot", OUT = process.env.OUT ?? "test-results/ui";
const W = 1600, H = 900; mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = async (name, url) => { const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: W, height: H } }); await ctx.addInitScript((n) => { localStorage.setItem("wf_name", n); localStorage.setItem("wf_lang", "de"); }, name); const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("pageerror", e.message)); await p.goto(url); return p; };
const shot = async (p, name, clip) => { await p.screenshot({ path: `${OUT}/${TAG}-${name}.png`, ...(clip ? { clip } : {}) }); console.log("shot", name); };
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FEHLER", name, String(e).split("\n")[0]); } };
const vis = (p, s) => p.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.offsetWidth > 0 && !e.hidden), s);

const a = await page("Ben", BASE + "/?start");
await a.waitForSelector("#start"); await a.waitForTimeout(1000);
await a.click('#start [data-go="match"]'); await a.click('#start [data-game="classic"]'); await a.click('.st-rk [data-mode="invite"]'); await a.waitForTimeout(3500);
const url = a.url(); console.log("raum", url.includes("#"));
const b = await page("Leon", url); await b.waitForTimeout(5000);
await step("vs", async () => { await shot(a, "80-bereit"); if (await vis(a, "#vs .vs-go")) { await a.hover("#vs .vs-go"); await a.waitForTimeout(300); await shot(a, "81-bereit-hover"); await a.click("#vs .vs-go"); await a.waitForTimeout(800); await shot(b, "82-bereit-gegner-ist-bereit"); await b.click("#vs .vs-go"); } });
await step("spect", async () => { await a.waitForSelector("#hotbar .hb-card", { timeout: 40000 }); const c = await page("Gast", url); await c.waitForTimeout(9000); await shot(c, "83-zuschauer"); await c.context().close(); });
await step("tools", async () => {
  await a.waitForTimeout(4000);
  const clip = { x: W - 560, y: 0, width: 560, height: 260 };
  await a.hover("#spd"); await a.waitForTimeout(300); await shot(a, "84-werkzeug-hover", clip);
  await a.click("#optBtn"); await a.waitForTimeout(400); await shot(a, "85-einstellungen", { x: W - 560, y: 0, width: 560, height: 520 });
  await a.click("#optBtn"); await a.click("#langBtn"); await a.waitForTimeout(400); await shot(a, "86-sprache", clip); await a.click("#langBtn");
  await a.evaluate(() => { document.getElementById("help").hidden = false; }); await a.waitForTimeout(400); await shot(a, "87-hilfe"); await a.click("#help");
  await a.click("#menubtn"); await a.waitForTimeout(400); await shot(a, "88-menue-frage", { x: 0, y: 0, width: 520, height: 160 });
});
if (process.env.END !== "0") await step("end", async () => {
  for (let i = 0; i < 40; i++) { await a.click("#cheat"); await a.waitForTimeout(40); }
  for (let i = 0; i < 6; i++) { await a.locator("#hotbar .hb-card").nth(1).click({ modifiers: ["Shift"] }); await a.waitForTimeout(100); }
  await a.click("#spd"); await b.click("#spd"); await a.waitForTimeout(300); await a.click("#spd"); await b.click("#spd");
  await a.waitForFunction(() => document.querySelector(".sv-over") && document.querySelector(".sv-over").offsetWidth > 0, null, { timeout: 540000, polling: 1000 }).catch(async () => { await a.keyboard.press("Escape"); await a.waitForTimeout(3000); });
  await a.waitForTimeout(1500); await a.evaluate(() => document.querySelector(".sv-over")?.scrollTo(0, 0)); await shot(a, "89-statistik-oben"); await shot(b, "90-statistik-verlierer");
  const btns = await a.evaluate(() => [...document.querySelectorAll(".sv-foot button")].map((e) => e.textContent));
  console.log("knoepfe", btns.join(" | "));
  const rep = a.locator(".sv-foot button", { hasText: /replay/i });
  if (await rep.count()) { await rep.first().click(); await a.waitForTimeout(6000); await shot(a, "91-replay"); }
  await b.close(); await a.waitForTimeout(5000);
  if (await vis(a, "#ended")) await shot(a, "92-ende-fenster");
});
await browser.close();
