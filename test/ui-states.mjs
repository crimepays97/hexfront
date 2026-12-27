// ui-states.mjs - one contact sheet per window size with every state of the interface: hover, pressed, focus and locked on all four bars,
// the buttons of a building window, the start menu, the end window (#ended) and the help window (#help).
//   BASE_URL=http://localhost:8801 TAG=nachher OUT=docs/packages/img/ui-wueste SIZES=1600x900,1366x768,1024x768 node test/ui-states.mjs
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8801", TAG = process.env.TAG ?? "shot", OUT = process.env.OUT ?? "test-results/ui";
const SIZES = (process.env.SIZES ?? "1600x900,1366x768,1024x768").split(",").map((s) => s.split("x").map(Number));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });

for (const [W, H] of SIZES) {
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: W, height: H } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("pageerror", e.message));
  const tiles = [];
  const box = async (sels, m = 10) => {
    const r = await p.evaluate((sels) => { let a = null; for (const s of sels) for (const e of document.querySelectorAll(s)) { const b = e.getBoundingClientRect(); if (!b.width || !b.height || e.hidden) continue; a = a ? { l: Math.min(a.l, b.left), t: Math.min(a.t, b.top), r: Math.max(a.r, b.right), b: Math.max(a.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; } return a; }, sels);
    if (!r) return null;
    const x = Math.max(0, r.l - m), y = Math.max(0, r.t - m);
    return { x, y, width: Math.max(1, Math.min(W, r.r + m) - x), height: Math.max(1, Math.min(H, r.b + m) - y) };
  };
  const tile = async (label, sels, m) => { const clip = sels ? await box(sels, m) : null; if (sels && !clip) { console.log("FEHLT", W, label); return; } const buf = await p.screenshot({ type: "jpeg", quality: 88, ...(clip ? { clip } : {}) }); tiles.push([label, buf.toString("base64")]); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FEHLER", W, name, String(e).split("\n")[0]); } };
  const away = () => p.mouse.move(W / 2, H * 0.35);
  // hover, pressed and focus of one element; the press is released outside so that nothing is ordered
  const states = async (label, sel, clipSels) => {
    const el = p.locator(sel).first();
    await el.hover(); await p.waitForTimeout(350); await tile(`${label} · Hover`, clipSels && [...clipSels, "#cardtip"]);
    if (clipSels) { const g = await p.evaluate((sel) => { const t = document.getElementById("cardtip"), b = document.querySelector(sel); if (!t || t.hidden || !b) return null; const r = t.getBoundingClientRect(), q = b.getBoundingClientRect(); return [Math.round(q.top - r.bottom), Math.round(r.top), Math.round(r.left), Math.round(innerWidth - r.right)]; }, clipSels[0]); if (g) console.log("tip", W, label, "Abstand zur Leiste", g[0], "oben", g[1], "links", g[2], "rechts", g[3]); }
    await p.mouse.down(); await p.waitForTimeout(200); await tile(`${label} · gedrückt`, clipSels);
    await away(); await p.mouse.up(); await p.waitForTimeout(150);
    await el.focus(); await p.keyboard.press("Shift"); await p.waitForTimeout(250); await tile(`${label} · Fokus (Tastatur)`, clipSels);
    await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press("Escape");
  };

  await p.goto(BASE + "/?start"); await p.waitForSelector("#start"); await p.waitForTimeout(1500);
  await step("start", async () => {
    await away(); await p.evaluate(() => document.activeElement?.blur()); await tile("Startmenü · Ruhe", ["#start .mb"], 16);
    await p.hover('#start [data-go="match"]'); await p.waitForTimeout(350); await tile("Startmenü · Karte Hover", ["#start .mb"], 16);
    await p.mouse.down(); await p.waitForTimeout(200); await tile("Startmenü · Karte gedrückt", ["#start .mb"], 16); await away(); await p.mouse.up();
    await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.hover('#start [data-level="medium"]'); await p.waitForTimeout(300); await tile("Startmenü · Taste Hover", ['#start .st-rkb'], 10);
    await p.mouse.down(); await p.waitForTimeout(200); await tile("Startmenü · Taste gedrückt", ['#start .st-rkb'], 10); await away(); await p.mouse.up();
    await p.focus('#start [data-level="hard"]'); await p.keyboard.press("Shift"); await p.waitForTimeout(250); await tile("Startmenü · Taste Fokus", ['#start .st-rkb'], 10);
    await p.evaluate(() => { const n = document.getElementById("stName"); n.value = ""; n.dispatchEvent(new Event("input", { bubbles: true })); }); await p.waitForTimeout(300); await tile("Startmenü · gesperrt (kein Name)", ["#start .st-id", "#start .mb"], 16);
    await p.evaluate(() => { const n = document.getElementById("stName"); n.value = "Ben"; n.dispatchEvent(new Event("input", { bubbles: true })); });
  });
  await p.evaluate(() => document.querySelector('#start [data-level="easy"]').click());
  await p.waitForSelector("#hotbar .hb-card", { timeout: 60000 }); await p.waitForTimeout(7000);
  for (let i = 0; i < 4; i++) { await p.click("#cheat"); await p.waitForTimeout(120); }
  await p.locator("#hotbar .hb-card").nth(0).click(); await away(); await p.waitForTimeout(400);
  await tile("Ganzes Fenster", null);
  await tile("Leisten · Ruhe (Hoodlum bestellt)", ["#hotbar", "#fortbar", "#tacbar", "#yardbar"]);
  for (const [name, id, i] of [["Einheiten", "hotbar", 2], ["Befestigungen", "fortbar", 1], ["Taktik", "tacbar", 0], ["Gebäude", "yardbar", 2]]) await step(id, () => states(name, `#${id} .hb-card >> nth=${i}`, ["#" + id]));
  await step("sel", async () => { await p.evaluate(() => document.querySelector("#fortbar .hb-card").click()); await away(); await p.waitForTimeout(300); await tile("Befestigungen · gewählt", ["#fortbar"]); await p.keyboard.press("Escape"); });
  await step("tools", async () => { await states("Werkzeuge oben", "#spd", ["#tools"]); });
  await step("menubtn", async () => { await p.hover("#menubtn"); await p.waitForTimeout(300); await tile("Menü-Knopf · Hover", ["#menubtn"], 14); await away(); });
  await step("score", async () => { await tile("Punkteanzeige", ["#scorebox"], 12); await tile("Geld und Öl", ["#console"], 12); });
  await step("yardwin", async () => {
    await p.evaluate(() => document.querySelectorAll("#yardbar .hb-card")[1].click()); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('#yardwin [data-act="close"]')?.click()); await p.waitForTimeout(6500);
    await p.evaluate(() => document.querySelectorAll("#yardbar .hb-card")[1].click()); await p.waitForTimeout(600);
    await tile("Gebäudefenster · Ruhe", ["#yardwin"], 14);
    await states("Gebäudefenster-Knopf", "#yardwin .yw-row button, #yardwin button:not([data-act=close])", ["#yardwin"]);
    for (let i = 0; i < 8; i++) { await p.click("#cheatm"); await p.waitForTimeout(100); }
    await p.waitForTimeout(600); await away();
    await p.evaluate(() => { if (document.getElementById("yardwin")?.hidden) document.querySelectorAll("#yardbar .hb-card")[1].click(); }); await p.waitForTimeout(400);
    await tile("Gebäudefenster · gesperrt (kein Geld)", ["#yardwin"], 14);
    await p.evaluate(() => document.querySelector('#yardwin [data-act="close"]')?.click()); await p.waitForTimeout(200);
    await tile("Leisten · gesperrt (kein Geld)", ["#hotbar", "#fortbar", "#tacbar", "#yardbar"]);
    for (let i = 0; i < 8; i++) { await p.click("#cheat"); await p.waitForTimeout(100); }
  });
  await step("help", async () => { await p.evaluate(() => { const h = document.getElementById("help"); h.hidden = !h.hidden; }); await p.waitForTimeout(400); await tile("Hilfe-Fenster (#help)", ["#help"], 12); await p.evaluate(() => { const h = document.getElementById("help"); h.hidden = !h.hidden; }); });
  await step("ended", async () => {
    await p.evaluate(async () => { const f = await import("/flow.js"); f.endedShow({ lang: "de", replayDone: false, winner: "Ben", onMenu() {}, onReplay() {} }); }); await p.waitForTimeout(600);
    await tile("Ende-Fenster (#ended) · Ruhe", ["#ended .en-b"], 24);
    await p.hover("#ended .en-bt >> nth=0"); await p.waitForTimeout(300); await tile("Ende-Fenster · Hauptknopf Hover", ["#ended .en-b"], 24);
    const n = await p.locator("#ended .en-bt").count();
    if (n > 1) { await p.hover(`#ended .en-bt >> nth=${n - 1}`); await p.mouse.down(); await p.waitForTimeout(200); await tile("Ende-Fenster · Knopf gedrückt", ["#ended .en-b"], 24); await away(); await p.mouse.up(); }
    await p.evaluate(async () => { const f = await import("/flow.js"); f.endedShow({ lang: "de", replayDone: true, winner: "Ben", onMenu() {}, onReplay() {} }); }); await p.waitForTimeout(400);
    await tile("Ende-Fenster nach Replay", ["#ended .en-b"], 24);
    await p.evaluate(async () => (await import("/flow.js")).endedHide());
  });
  // contact sheet
  const sheet = await ctx.newPage(); await sheet.setViewportSize({ width: Math.max(W, 1100), height: 900 });
  const PER = 10; // tiles per sheet, so that a sheet stays readable
  for (let n = 0; n * PER < tiles.length; n++) {
    await sheet.setContent(`<body style="margin:0;padding:14px;background:#15110a;color:#f1dfb4;font:600 15px system-ui"><h2 style="margin:0 0 12px">Zustände bei ${W} × ${H}, Blatt ${n + 1}</h2>` + tiles.slice(n * PER, n * PER + PER).map(([l, b]) => `<div style="margin:0 0 14px"><div style="margin-bottom:4px">${l}</div><img style="max-width:100%;display:block;border:1px solid #4a3f26" src="data:image/jpeg;base64,${b}"></div>`).join("") + "</body>");
    await sheet.waitForTimeout(400);
    await sheet.screenshot({ path: `${OUT}/${TAG}-zustaende-${W}-${n + 1}.jpg`, type: "jpeg", quality: 72, fullPage: true });
  }
  console.log("blatt", W, tiles.length, "Kacheln");
  await ctx.close();
}
await browser.close();
