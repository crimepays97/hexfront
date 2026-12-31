// starts a match against the bot in Chrome and hands over the page: import { boot } from "./boot.mjs" (BASE: the address of the dev server)
import { chromium } from "playwright-core";
export async function boot({ w = 1920, h = 1080, map = "vostokgorod", init = null, free = false, dpr = 1, pre = null } = {}) {
  const br = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", ...(free ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : [])] });
  const p = await (await br.newContext({ locale: "de-DE", viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); const said = new Set(); p.on("console", (m) => { const t = m.text().slice(0, 300); if ((m.type() === "error" || /ost:|warm/.test(t)) && !said.has(t) && said.size < 6) { said.add(t); console.log("KONSOLE", t); } });
  await p.addInitScript(() => { localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); }); if (init) await p.addInitScript(init); const B = (process.env.BASE ?? "http://127.0.0.1:8795") + "";
  await p.goto(B + "/api/auth/fake?name=Ada"); await p.goto(B + "/?start&debug&noshow"); await p.waitForSelector("#start"); await p.waitForTimeout(900);
  if (pre) await pre(p);
  await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="alt"]'); await p.waitForTimeout(300); await p.evaluate((id) => document.querySelector(`#start [data-map="${id}"]`)?.click(), map); await p.waitForTimeout(200);
  for (let i = 0; i < 60 && !(await p.evaluate(() => window.hexfront?.session?.b?.tick > 30).catch(() => false)); i++) { await p.evaluate(() => { const v = (e) => e && e.offsetParent; [...document.querySelectorAll('#start [data-bot],#start [data-level],#start [data-lv],[data-fac="aegis"],[data-f="aegis"],.pk-go,#pick button')].filter(v)[0]?.click(); [...document.querySelectorAll("button")].filter((b) => v(b) && /Bereit|Bestätigen|Leicht|Starten/.test(b.textContent)).forEach((b) => b.click()); }).catch(() => {}); await p.waitForTimeout(500); }
  return { br, p };
}
