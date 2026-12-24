// ui-shots-extra.mjs - the screens ui-shots.mjs does not reach: waiting room, tutorial, research window, unit info, card states (hover, pressed, focus), end of the match.
//   BASE_URL=http://localhost:8801 TAG=vorher node test/ui-shots-extra.mjs
// Env: TAG, OUT, SIZE, CSS as in ui-shots.mjs; ONLY=wait,tut,match,end picks parts.
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8801";
const TAG = process.env.TAG ?? "shot";
const OUT = process.env.OUT ?? "test-results/ui";
const [W, H] = (process.env.SIZE ?? "1600x900").split("x").map(Number);
const CSS = process.env.CSS ? readFileSync(process.env.CSS, "utf8") : "";
const ONLY = (process.env.ONLY ?? "wait,tut,match,end").split(",");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async () => {
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: W, height: H } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("pageerror", e.message));
  await p.goto(BASE + "/?start");
  await p.waitForSelector("#start", { timeout: 30000 });
  if (CSS) await p.addStyleTag({ content: CSS });
  await p.waitForTimeout(1200);
  return p;
};
const shot = async (p, name, clip) => { await p.screenshot({ path: `${OUT}/${TAG}-${name}.png`, ...(clip ? { clip } : {}) }); console.log("shot", name); };
const around = async (p, sels, m = 14) => {
  const r = await p.evaluate((sels) => { let a = null; for (const s of sels) for (const e of document.querySelectorAll(s)) { const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue; a = a ? { l: Math.min(a.l, b.left), t: Math.min(a.t, b.top), r: Math.max(a.r, b.right), b: Math.max(a.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; } return a; }, sels);
  if (!r) return undefined;
  const x = Math.max(0, r.l - m), y = Math.max(0, r.t - m);
  return { x, y, width: Math.min(W, r.r + m) - x, height: Math.min(H, r.b + m) - y };
};
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FEHLER", name, String(e).split("\n")[0]); } };
const js = (p, sel, i = 0) => p.evaluate(([s, i]) => document.querySelectorAll(s)[i]?.click(), [sel, i]);

if (ONLY.includes("wait")) await step("wait", async () => {
  const p = await open();
  await p.click('#start [data-go="match"]'); await p.click('#start [data-game="classic"]'); await p.click('.st-rk [data-mode="invite"]');
  await p.waitForTimeout(4000);
  await shot(p, "40-warten");
  await p.context().close();
});
if (ONLY.includes("tut")) await step("tut", async () => {
  const p = await open();
  await p.click('#start .mb-f');
  await p.waitForTimeout(9000);
  await shot(p, "41-tutorial");
  await p.context().close();
});
if (ONLY.includes("match") || ONLY.includes("end")) {
  const p = await open();
  await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click('#start [data-level="easy"]');
  await p.waitForSelector("#hotbar .hb-card", { timeout: 60000 });
  if (CSS) await p.addStyleTag({ content: CSS });
  await p.waitForTimeout(7000);
  for (let i = 0; i < 4; i++) { await p.click("#cheat"); await p.waitForTimeout(120); }
  if (ONLY.includes("match")) {
    await step("states", async () => {
      const c = p.locator("#hotbar .hb-card");
      await c.nth(0).click(); await c.nth(2).hover(); await p.waitForTimeout(500);
      await shot(p, "50-karte-hover", await around(p, ["#hotbar"]));
      await p.mouse.down(); await p.waitForTimeout(200);
      await shot(p, "51-karte-gedrueckt", await around(p, ["#hotbar"]));
      await p.mouse.up(); await p.mouse.move(W / 2, H / 3);
      await c.nth(4).focus(); await p.waitForTimeout(300);
      await shot(p, "52-karte-fokus", await around(p, ["#hotbar"]));
      await p.hover("#tools button >> nth=1"); await p.waitForTimeout(300);
      await shot(p, "53-werkzeug-hover", { x: W - 520, y: 0, width: 520, height: 70 });
      await p.mouse.move(W / 2, H / 3);
    });
    await step("lab", async () => {
      const n = await p.locator("#yardbar .hb-card").count();
      for (let i = 1; i < n; i++) { await js(p, "#yardbar .hb-card", i); await p.waitForTimeout(300); await js(p, '#yardwin [data-act="close"]'); await p.waitForTimeout(150); }
      await p.waitForTimeout(6500); // build time 5 s
      for (let i = 1; i < n; i++) {
        await js(p, "#yardbar .hb-card", i); await p.waitForTimeout(600);
        if (await p.locator("#yardwin:not([hidden])").count()) await shot(p, `6${i}-gebaeude-${i}`, await around(p, ["#yardwin"], 30));
        if (await p.locator("#yardwin.lab:not([hidden])").count()) { await js(p, "#yardwin .yw-res", 0); await p.waitForTimeout(500); await shot(p, "60-forschung", await around(p, ["#yardwin"], 30)); }
        await js(p, '#yardwin [data-act="close"]'); await p.waitForTimeout(200);
      }
    });
    await step("unit", async () => {
      await p.waitForTimeout(16000); // first tick: the ordered unit appears at the barracks
      const pts = await p.evaluate(() => { const h = window.hexfront; return (h.session.b?.units || []).filter((u) => !u.dead && !u.home).slice(0, 12).map((u) => { const c = h.screen(u.x, u.y); return [c.x ?? c[0], c.y ?? c[1]]; }); });
      console.log("units", pts.length);
      for (const [x, y] of pts) { if (!(x > 0 && y > 0 && x < W && y < H)) continue; await p.mouse.click(x, y); await p.waitForTimeout(500); if (await p.locator("#unitbox:not([hidden])").count()) { await shot(p, "65-einheiten-info", await around(p, ["#unitbox"], 70)); break; } }
    });
  }
  if (ONLY.includes("end")) await step("end", async () => {
    for (let i = 0; i < 40; i++) { await p.click("#cheat"); await p.waitForTimeout(40); }
    const n = await p.locator("#hotbar .hb-card").count();
    for (let i = 0; i < 4; i++) { await js(p, "#hotbar .hb-card", n - 3); await p.waitForTimeout(100); }
    for (let i = 0; i < 6; i++) { await p.locator("#hotbar .hb-card").nth(1).click({ modifiers: ["Shift"] }); await p.waitForTimeout(100); }
    await p.click("#spd"); await p.waitForTimeout(300); await p.click("#spd");
    await p.waitForFunction(() => ["#ended", "#fin", ".bf"].some((s) => [...document.querySelectorAll(s)].some((e) => e.offsetWidth > 0 && !e.hidden)), null, { timeout: 480000 });
    await p.waitForTimeout(2500); await shot(p, "70-ende-1");
    await p.waitForTimeout(12000); await shot(p, "71-ende-2");
    await p.waitForTimeout(25000); await shot(p, "72-ende-3");
    await p.waitForTimeout(30000); await shot(p, "73-ende-4");
  });
  await p.context().close();
}
await browser.close();
