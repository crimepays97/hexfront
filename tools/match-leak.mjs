// match-leak.mjs - misst, ob ein Tab ueber mehrere Matches hintereinander (ohne Neuladen) waechst (Anlass: "das zweite Match friert ein", 20.12.2026).
// Je Match zwei Messpunkte: "start" (kurz nach Spielbeginn) und "ende" (vor dem Beenden): JS-Heap nach gc, renderer.info (Geometrien/Texturen/Programme),
// Szenen-Objekte, Listener (Performance.JSEventListeners + DOMDebugger an window/document), aktive Intervalle/Timeouts, rAF-Aufrufe je Bild, offene WebSockets,
// DOM-Knoten, IndexedDB, Long-Task-Summe und FPS ueber FPSMS (Standard 20 s). Beenden = Punktestand auf den Siegwert setzen (der echte Weg:
// Siegbanner, Zaehlung, Hoehepunkt, Finale, Auswertung).
// Aufruf (Server: npx wrangler dev --port 8871 --persist-to <ordner> --var STAGING:1, .dev.vars mit DISCORD_FAKE=1):
//   BASE_URL=http://127.0.0.1:8871 MODE=bot|human PATHX=again|menu N=3 FPSMS=20000 PLAY=20000 node tools/match-leak.mjs
// MODE=human: zwei Tabs (Fake-Logins Ada, Bob) spielen gegeneinander; again = Revanche ("Nochmal"), menu = Neuladen ueber das Menue.
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8871", MODE = process.env.MODE ?? "bot", PATHX = process.env.PATHX ?? "again";
const N = Number(process.env.N ?? 3), FPSMS = Number(process.env.FPSMS ?? 20000), PLAY = Number(process.env.PLAY ?? 20000), NAMES = ["Ada", "Bob"];
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--js-flags=--expose-gc"] });
const errors = [];
const hook = () => { // vor jedem Seitenskript: zaehlt Intervalle/Timeouts/rAF/WebSockets/Long Tasks
  const M = (window.__m = { intervals: new Set(), timeouts: new Set(), raf: 0, longMs: 0, socks: [] });
  const si = window.setInterval, ci = window.clearInterval, st = window.setTimeout, ct = window.clearTimeout, raf = window.requestAnimationFrame;
  window.setInterval = (f, t, ...a) => { const id = si(f, t, ...a); M.intervals.add(id); return id; };
  window.clearInterval = (id) => { M.intervals.delete(id); return ci(id); };
  window.setTimeout = (f, t, ...a) => { const id = st(typeof f === "function" ? (...x) => { M.timeouts.delete(id); return f(...x); } : f, t, ...a); M.timeouts.add(id); return id; };
  window.clearTimeout = (id) => { M.timeouts.delete(id); return ct(id); };
  window.requestAnimationFrame = (f) => { M.raf++; return raf(f); };
  const WS0 = window.WebSocket; window.WebSocket = function (...a) { const w = new WS0(...a); M.socks.push(w); return w; }; window.WebSocket.prototype = WS0.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) M.longMs += e.duration; }).observe({ type: "longtask", buffered: true }); } catch {}
};
async function open(name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: "de-DE" });
  await ctx.addInitScript(hook);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(name + ": " + e.message.slice(0, 200)));
  await page.goto(`${BASE}/api/auth/fake?name=${name}`);
  const cdp = await ctx.newCDPSession(page); await cdp.send("Performance.enable"); return { name, ctx, page, cdp };
}
const st = (p) => p.page.evaluate(() => ({ ph: window.__hf?.SESS?.ph, tick: window.__hf?.B?.()?.tick ?? -1, over: !!window.__hf?.B?.()?.over, again: window.__hf?.SESS?.again ?? null }));
const until = async (p, f, ms, what) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await p.page.evaluate(f)) return; } catch {} await p.page.waitForTimeout(400); } throw new Error(`${p.name}: Zeitueberschreitung: ${what}`); };
async function measure(p, label) {
  await p.cdp.send("HeapProfiler.collectGarbage"); await p.cdp.send("HeapProfiler.collectGarbage");
  const perf = Object.fromEntries((await p.cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const lis = async (expr) => { const { result } = await p.cdp.send("Runtime.evaluate", { expression: expr }); return (await p.cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId })).listeners.length; };
  const L = { win: await lis("window"), doc: await lis("document"), body: await lis("document.body") };
  const t0 = await p.page.evaluate(() => ({ lm: window.__m.longMs, raf: window.__m.raf, t: performance.now() }));
  const f0 = await p.page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const go = () => { n++; if (performance.now() - t < 20000 * 0 + 1) requestAnimationFrame(go); else r(n); }; requestAnimationFrame(go); })); // Aufwaermen (1 ms)
  const fr = await p.page.evaluate((ms) => new Promise((r) => { let n = 0; const t = performance.now(); const R = window.__m.raf, go = () => { n++; if (performance.now() - t < ms) requestAnimationFrame(go); else r({ frames: n, ms: performance.now() - t, rafAll: window.__m.raf - R }); }; requestAnimationFrame(go); }), FPSMS);
  const t1 = await p.page.evaluate(() => window.__m.longMs);
  const d = await p.page.evaluate(async () => {
    const T = window.__hf3d, info = T?.renderer?.info; let objs = 0; T?.scene?.traverse(() => objs++);
    let idb = null; try { const dbs = await indexedDB.databases(); idb = dbs.map((x) => x.name).join(","); } catch {}
    const est = await navigator.storage.estimate().catch(() => ({}));
    const M = window.__m;
    return { geo: info?.memory.geometries, tex: info?.memory.textures, prog: info?.programs?.length, objs, intervals: M.intervals.size, timeouts: M.timeouts.size, socks: M.socks.filter((s) => s.readyState < 2).length, socksAll: M.socks.length, idb, idbUse: est.usageDetails?.indexedDB ?? null, dom: document.getElementsByTagName("*").length, canvases: document.querySelectorAll("canvas").length };
  });
  const row = { label, heapMB: +(perf.JSHeapUsedSize / 1048576).toFixed(1), ...d, lisPerf: perf.JSEventListeners, lisWin: L.win, lisDoc: L.doc, lisBody: L.body, nodesPerf: perf.Nodes, docsPerf: perf.Documents, fps: +(fr.frames / fr.ms * 1000).toFixed(1), rafPerFrame: +(fr.rafAll / fr.frames).toFixed(2), longTaskMsPer20s: Math.round((t1 - t0.lm) * (20000 / fr.ms)) };
  p.rows.push(row); console.log(p.name, JSON.stringify(row)); return row;
}
async function startBot(p) {
  await p.page.goto(`${BASE}/?start&debug`); await p.page.waitForTimeout(2500);
  await p.page.getByText("leicht", { exact: true }).click();
  await until(p, () => window.__hf?.B?.()?.tick > 120, 90000, "Bot-Match laeuft");
}
async function endFlow(ps, again) { // Punktestand setzen, durch Banner/Zaehlung/Finale bis zur Auswertung, dann Revanche oder Menue
  for (const p of ps) await p.page.evaluate(() => { window.__hf.B().town[0] = 1e9; });
  for (const p of ps) await until(p, () => window.__hf.SESS.ph === "over" && !!document.querySelector("#svAgain, #svMenu"), 240000, "Auswertung");
}
async function playPhases(ps) { // Lobby bereit, Fraktion, Taktik bis tick>120 (nur MODE=human)
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    let done = true;
    for (const p of ps) {
      const s = await st(p);
      if (!(s.ph === "play" && s.tick > 120)) done = false;
      await p.page.evaluate((i) => {
        const v = (e) => e && e.offsetParent !== null && !e.disabled;
        const go = document.querySelector("#vsGo"); if (v(go)) go.click();
        const f = [...document.querySelectorAll("[data-fac]")].filter(v); if (f.length) (f[i] ?? f[0]).click();
        const t = [...document.querySelectorAll("#tac [data-k], .tac-card, #tacpick [data-k]")].filter(v); if (t.length && t[0]) t[0].click();
      }, ps.indexOf(p) + 1);
    }
    if (done) return;
    await ps[0].page.waitForTimeout(700);
  }
  throw new Error("Phasen: Zeitueberschreitung " + JSON.stringify(await Promise.all(ps.map(st))));
}
const ps = [];
const t00 = Date.now();
try {
  for (const n of MODE === "human" ? NAMES : NAMES.slice(0, 1)) ps.push({ ...(await open(n)), rows: [] });
  if (MODE === "bot") await startBot(ps[0]);
  else {
    const { id } = await ps[0].page.evaluate(async () => (await fetch("/api/games", { method: "POST" })).json());
    for (const p of ps) { await p.page.evaluate((n) => localStorage.setItem("wf_name", n), p.name); await p.page.goto(`${BASE}/?debug#${id}`); }
    await playPhases(ps);
  }
  for (let m = 1; m <= N; m++) {
    for (const p of ps) await p.page.waitForTimeout(0);
    await ps[0].page.waitForTimeout(PLAY / 2);
    for (const p of ps) await measure(p, `m${m}-start`);
    await ps[0].page.waitForTimeout(PLAY / 2);
    for (const p of ps) await measure(p, `m${m}-ende`);
    await endFlow(ps);
    for (const p of ps) await measure(p, `m${m}-auswertung`);
    if (m === N) break;
    if (PATHX === "menu") {
      for (const p of ps) await p.page.click("#svMenu");
      if (MODE === "bot") await startBot(ps[0]);
      else { const { id } = await ps[0].page.evaluate(async () => (await fetch("/api/games", { method: "POST" })).json()); for (const p of ps) { await p.page.goto(`${BASE}/?debug#${id}`); } await playPhases(ps); }
    } else {
      for (const p of ps) await p.page.click("#svAgain");
      if (MODE === "human") await playPhases(ps); else await until(ps[0], () => window.__hf?.B?.()?.tick > 120 && window.__hf.SESS.ph === "play", 120000, "Revanche laeuft");
    }
  }
} catch (e) { console.log("FEHLER:", e.message); for (const p of ps) console.log(p.name, JSON.stringify(await st(p).catch(() => null))); }
console.log("pageerrors:", JSON.stringify(errors.slice(0, 8)), "Laufzeit s:", Math.round((Date.now() - t00) / 1000));
await browser.close();
