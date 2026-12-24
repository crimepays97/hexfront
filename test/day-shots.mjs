// day-shots.mjs - the hours of the day in the real game (bot match).  node test/day-shots.mjs <dir>   Env: BASE_URL, HOURS (6,7,...), HQ=1, PITCH (low camera), OFF=1 (option off)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8851", OUT = process.argv[2] ?? "test-results/day"; mkdirSync(OUT, { recursive: true });
const HOURS = (process.env.HOURS ?? "6,7,9,13,18.5,19.7,20.5,21.5,24").split(",").map(Number), TAG = (process.env.HQ ? "hq-" : "") + (process.env.PITCH ? "low-" : "");
const browser = await chromium.launch({ ...(process.env.EXE ? { executablePath: process.env.EXE } : { channel: "msedge" }), args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } })).newPage(), log = [];
await p.addInitScript(([hq, off]) => { localStorage.setItem("wf_name", "Ada"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); if (hq) localStorage.setItem("wf_hq", "1"); if (off) localStorage.setItem("wf_day", "0"); }, [!!process.env.HQ, !!process.env.OFF]);
p.on("pageerror", (e) => { console.log("pageerror " + e.message); process.exit(1); }); p.on("console", (m) => { if (m.type() === "error" || /THREE|shader/i.test(m.text())) log.push(m.text().slice(0, 400)); });
await p.goto(BASE + "/api/auth/fake?name=Ada"); await p.goto(BASE + "/?start"); // the bot match needs a login await p.waitForSelector("#start", { timeout: 30000 }); await p.waitForTimeout(1000);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click('#start [data-level="hard"]'); await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 25000 });
await p.evaluate(() => { for (const key of ["ak", "kol", "gl", "dro"]) window.hexfront.order({ type: "queue", key, d: 1 }); });
await p.waitForTimeout(Number(process.env.WAIT ?? 20) * 1000);
if (process.env.PITCH) await p.evaluate((v) => { const c = window.__hf3d.cam; c.tiltT = v; c.zoom = 1.8; }, Number(process.env.PITCH));
for (const h of process.env.OFF ? ["off"] : HOURS) { if (h !== "off") await p.evaluate((v) => { window.__hf3d.hour = v; }, h); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${TAG}${h}.jpg`, quality: 80 }); }
console.log(JSON.stringify(await p.evaluate(() => { const h = window.__hf3d; delete h.hour; return { tick: window.hexfront.session.b.tick, option: !!document.querySelector("#gfxDay")?.checked }; })), log.length ? [...new Set(log)].slice(0, 8).join("\n") : "keine Fehler");
await browser.close();
