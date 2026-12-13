// measuring script (temporary): bot game, each tab at several window sizes: scrollHeight, smallest font, smallest button, console/tablet rects, screenshots
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8799";
const OUT = process.env.SHOT_DIR ?? "test-results";
const sizes = (process.env.SIZES ?? "1600x900").split(",").map((s) => s.split("x").map(Number));
const langs = (process.env.LANGS ?? "de").split(",");
const tag = process.env.TAG ?? "x";
const browser = await chromium.launch({ channel: "msedge" });
for (const [w, h] of sizes) for (const lang of langs) {
  const ctx = await browser.newContext({ locale: lang === "de" ? "de-DE" : "en-US", viewport: { width: w, height: h } });
  await ctx.addInitScript((l) => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_look", "0"); localStorage.setItem("wf_lang", l); }, lang);
  await ctx.addInitScript(() => { const f = () => Promise.resolve({ mode: "bot", level: "easy" }); Object.defineProperty(window, "HFStart", { get: () => f, set: () => {} }); });
  const p = await ctx.newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE);
  await p.waitForFunction(() => window.hexfront?.state?.ph === "dep", null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const send = (a) => p.evaluate((x) => window.hexfront.send(x), a);
  // a rich state: recruits, weapons in stock, one vehicle, a worker
  await send({ type: "recruit", n: 8 }); await p.waitForTimeout(250);
  await send({ type: "weapons", w: "ak", n: 3 }); await p.waitForTimeout(250);
  await send({ type: "arm", w: "ak", n: 2 }); await p.waitForTimeout(250);
  const rows = [];
  for (const id of ["bUni", "bBld", "bFac", "bFac-eco", "bRes"]) {
    await p.click(`#${id.slice(0, 4)}`); if (id === "bFac-eco") await p.click('[data-cat="fac:eco"]'); await p.waitForTimeout(400);
    const m = await p.evaluate(() => {
      const sh = document.getElementById("shop"), t = document.getElementById("tablet");
      const TS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ts")) || 1; let minFel = "", minF = 99, minB = 999, minBel = "";
      for (const el of t.querySelectorAll("*")) {
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
          const fs = parseFloat(getComputedStyle(el).fontSize) * TS; if (fs < minF) { minF = fs; minFel = el.tagName + "." + (el.className||"") + ":" + el.textContent.trim().slice(0,14) + "@" + getComputedStyle(el).fontSize; }
        }
        if (el.matches("button,.kchip,.kcard,[role=button]")) { const hh = el.offsetHeight * TS; if (el.closest && el.closest("#shop") && el.matches(".kcard")) continue; if (hh < minB) { minB = hh; minBel = el.tagName + "." + (el.className||el.id) + ":" + (el.textContent||"").trim().slice(0,12); } }
      }
      const sc = (e) => (e ? e.scrollHeight - e.clientHeight : null);
      const tr = t.getBoundingClientRect(), c = document.getElementById("console").getBoundingClientRect();
      return { minFel, scroll: sc(sh), tabScroll: sc(t), minFont: +minF.toFixed(1), minBtn: +minB.toFixed(1), minBtnEl: String(minBel).slice(0, 60), tablet: [tr.left, tr.top, tr.width, tr.height].map(Math.round), console: [c.left, c.top, c.width, c.height].map(Math.round), ts: getComputedStyle(document.documentElement).getPropertyValue("--ts") };
    });
    m.over = await p.evaluate(() => { const sh = document.getElementById("shop"), b = sh.getBoundingClientRect().bottom, o = []; for (const el of sh.querySelectorAll("*")) { const r = el.getBoundingClientRect(); if (r.height && r.bottom > b + 1) o.push((el.className||el.tagName).toString().slice(0,24) + ":" + Math.round(r.bottom - b)); } const t=document.getElementById("tablet"); return { shopH: sh.clientHeight, tabH: t.clientHeight, kids: [...t.children].map(c => c.id + "/" + c.offsetHeight).join(" "), o: o.slice(0,6) }; });
    rows.push({ id, ...m });
    await p.screenshot({ path: `${OUT}/${tag}-${w}x${h}-${lang}-${id}.png` });
  }
  const cov = await p.evaluate(() => { const R = (id) => document.getElementById(id).getBoundingClientRect(); const a = R("tablet"), b = R("console"); const A = (r) => r.width * r.height; return +((A(a) + A(b)) / (innerWidth * innerHeight) * 100).toFixed(1); });
  console.log(`COVER ${w}x${h} ${lang} ${cov}%`);
  console.log(`${w}x${h} ${lang}`, JSON.stringify(rows), errs.length ? "ERR " + errs.join("|") : "");
  await ctx.close();
}
await browser.close();
