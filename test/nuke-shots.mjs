// nuke-shots.mjs - the atom bomb in the real game (bot match), pictures at given seconds after the blast.  node test/nuke-shots.mjs <dir>   Env: BASE_URL, EXE, AT (0.3,1,2,...), HOUR (fixed hour), TILT, ZOOM, PERF=1, HQ=1
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const E = process.env, BASE = E.BASE_URL ?? "http://127.0.0.1:8851", OUT = process.argv[2] ?? "test-results/nuke", TAG = E.TAG ?? ""; mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ ...(E.EXE ? { executablePath: E.EXE } : { channel: "msedge" }), args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await (await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } })).newPage(), log = [];
await p.addInitScript(([perf, hq]) => { localStorage.setItem("wf_name", "Ada"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); if (perf) localStorage.setItem("wf_perf", "1"); if (hq) localStorage.setItem("wf_hq", "1"); }, [!!E.PERF, !!E.HQ]);
p.on("pageerror", (e) => { console.log("pageerror " + e.message); process.exit(1); }); p.on("console", (m) => { if (/ERROR|not compiled|must be|undeclared/i.test(m.text()) || (m.type() === "error" && !/401/.test(m.text()))) log.push(m.text().slice(0, 700)); });
await p.goto(BASE + "/api/auth/fake?name=Ada"); await p.goto(BASE + "/?start"); await p.waitForSelector("#start", { timeout: 20000 }); await p.waitForTimeout(1000);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click('#start [data-level="easy"]'); await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 25000 }); await p.waitForTimeout(3000);
await p.evaluate(([h, tilt, zoom, py]) => { const f = window.__hf3d, b = window.hexfront.session.b; if (h) f.hour = h; f.cam.tiltT = tilt; f.cam.zoom = zoom; f.cam.px = (3300 - 5700) * 0.01 * f.K; f.cam.py = Number(py); b.nukes.push({ id: 7, team: 0, x: 3300, y: 2500, tick: b.tick - 60 }); }, [Number(E.HOUR ?? 0), Number(E.TILT ?? 0.4), Number(E.ZOOM ?? 1.9), E.PY ?? -3]);
for (const s of (E.AT ?? "0.3,1,2,3.5,5.5,8,12,18").split(",")) { await p.waitForFunction((v) => { const b = window.hexfront.session.b, n = b.nukes.find((q) => q.id === 7); return !n || (b.tick - n.tick) / 60 - 5 >= v; }, Number(s), { timeout: 30000, polling: 30 }); await p.screenshot({ path: `${OUT}/${TAG}${s}.jpg`, quality: 82 }); }
console.log(await p.evaluate(() => document.body.innerText.match(/\d+ FPS/)?.[0]), log.length ? [...new Set(log)].slice(0, 6).join("\n") : "keine Fehler");
await browser.close();
