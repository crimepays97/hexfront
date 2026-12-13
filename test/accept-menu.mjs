// acceptance (temporary helper of the menu re-plan): per window size, check every row of plan table "Informationsbedarf" in the DOM (text + inside the window) and measure text contrast
import { chromium } from "playwright-core";
const BASE = process.env.BASE_URL ?? "http://localhost:8799";
const OUT = process.env.SHOT_DIR ?? "test-results";
const sizes = (process.env.SIZES ?? "1600x900,1366x768").split(",").map((s) => s.split("x").map(Number));
const lang = process.env.LANG_ ?? "de";
const browser = await chromium.launch({ channel: "msedge" });
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ locale: lang === "de" ? "de-DE" : "en-US", viewport: { width: w, height: h } });
  await ctx.addInitScript((l) => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_look", "0"); localStorage.setItem("wf_lang", l); }, lang);
  await ctx.addInitScript(() => { const f = () => Promise.resolve({ mode: "bot", level: "easy" }); Object.defineProperty(window, "HFStart", { get: () => f, set: () => {} }); });
  const p = await ctx.newPage();
  await p.goto(BASE);
  await p.waitForFunction(() => window.hexfront?.state?.ph === "dep", null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  const send = (a) => p.evaluate((x) => window.hexfront.send(x), a);
  const vis = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return "fehlt"; const r = e.getBoundingClientRect(), t = (e.textContent || "").trim().replace(/\s+/g, " "); const inside = r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; return (inside ? "ok " : "AUSSERHALB ") + t.slice(0, 70); }, sel);
  const rep = {};
  rep.konsole = {};
  for (const s of ["#hRnd", "#timer", "#hMe", "#hFoe", "#opp", "#lMoney", "#lUp", "#lInc", "#stp"]) rep.konsole[s] = await vis(s);
  rep.leerStart = { stp: await vis("#stp"), army: await vis("#army") };
  await send({ type: "recruit", n: 8 }); await p.waitForTimeout(250);
  await send({ type: "weapons", w: "ak", n: 3 }); await p.waitForTimeout(250);
  await send({ type: "arm", w: "ak", n: 2 }); await p.waitForTimeout(250);
  rep.armee = await vis("#army");
  await p.click("#bUni"); await p.waitForTimeout(300);
  rep.soldaten = { waffenlager: await vis(".p-lager"), hof: await vis(".p-hof"), place: await vis("#place"), cmd: await vis("#cmd") };
  await p.screenshot({ path: `${OUT}/acc-${w}x${h}-${lang}-uni.png` });
  await p.click("#bBld"); await p.waitForTimeout(300);
  rep.fahrzeuge = { stell: await vis(".tt-pk-row"), kaufen: await vis(".tt-grid"), unterstuetzung: await vis(".tt-sup") };
  await p.screenshot({ path: `${OUT}/acc-${w}x${h}-${lang}-fac.png` });
  // pick a card -> #place visible, Esc -> hidden
  await p.click("#bUni"); await p.waitForTimeout(200);
  await p.locator("#shop .kcard").first().click(); await p.waitForTimeout(300);
  rep.platzieren = { vorEsc: await vis("#place") };
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  rep.platzieren.nachEsc = await p.evaluate(() => { const e = document.getElementById("place"); return e.hidden || e.getBoundingClientRect().height === 0 ? "verborgen" : "SICHTBAR"; });
  // contrast: text colour against a sampled background next to it
  const shot = await p.screenshot();
  const low = await p.evaluate(async ([b64, THR]) => {
    const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob());
    const cv = new OffscreenCanvas(img.width, img.height), cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const out = [], seen = new Set();
    for (const el of document.querySelectorAll("#tablet *, #console *")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.top < 0 || r.bottom > innerHeight) continue;
      const cs = getComputedStyle(el), m = cs.color.match(/[\d.]+/g).map(Number); const a = m[3] ?? 1; if (a === 0 || +cs.opacity === 0) continue;
      const px = (x, y) => Array.from(cx.getImageData(Math.round(x), Math.round(y), 1, 1).data);
      // background: pixel just left of the text box and just above its top edge, averaged
      const pts = [px(r.left - 2, r.top + r.height / 2), px(r.right + 2, r.top + r.height / 2), px(r.left + r.width / 2, r.top - 2), px(r.left + r.width / 2, r.bottom + 2)];
      const bg = [0, 1, 2].map((i) => pts.reduce((s, q) => s + q[i], 0) / 4);
      const fg = [0, 1, 2].map((i) => m[i] * a + bg[i] * (1 - a));
      const L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const key = el.textContent.trim().slice(0, 18); if (cr < THR && !seen.has(key)) { seen.add(key); out.push(key + " " + cr.toFixed(1) + (el.closest("button:disabled,[aria-disabled=true],.locked") ? " (gesperrt)" : "")); }
    }
    return out;
  }, [shot.toString("base64"), +(process.env.CR || 4.5)]);

  // battle row + visible share of the field (light pixels with the controls shown / hidden)
  const share = async () => {
    const mask = async () => p.evaluate(async (b64) => { const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob()); const cv = new OffscreenCanvas(img.width, img.height), cx = cv.getContext("2d"); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, img.width, img.height).data; let out = ""; for (let i = 0; i < d.length; i += 4) out += d[i] + d[i + 1] + d[i + 2] > 420 ? "1" : "0"; return out; }, (await p.screenshot()).toString("base64"));
    const shown = await mask();
    await p.evaluate(() => { for (const id of ["tablet", "console"]) document.getElementById(id).style.visibility = "hidden"; });
    const all = await mask();
    await p.evaluate(() => { for (const id of ["tablet", "console"]) document.getElementById(id).style.visibility = ""; });
    let both = 0, tot = 0; for (let i = 0; i < all.length; i++) if (all[i] === "1") { tot++; if (shown[i] === "1") both++; }
    return Math.round((both / tot) * 100) + " %";
  };
  rep.feldSichtbar = { [w < 780 ? "aufgeklappt" : "mit Reiter offen"]: await share() };
  if (w < 780) { await p.click("#bUni"); await p.waitForTimeout(300); rep.feldSichtbar.zugeklappt = await share(); await p.click("#bUni"); await p.waitForTimeout(300); }
  await p.screenshot({ path: OUT + "/acc-" + w + "x" + h + "-" + lang + "-dep.png" });
  const ids = await p.evaluate(() => window.hexfront.view.base.filter((u) => u.at === "base" && u.w).map((u) => u.id));
  let yy = 200; for (const id of ids) { await send({ type: "place", id, x: 150, y: yy }); yy += 60; await p.waitForTimeout(200); }
  await send({ type: "ready", on: true });
  await p.waitForFunction(() => window.hexfront.state.ph === "bat", null, { timeout: 40000 });
  await p.waitForTimeout(3000);
  rep.kampf = { titel: await vis("#batT"), zeit: await vis("#batTime"), zaehler: await vis(".counts"), hinweis: await vis("#batHint"), tempoZeile: await p.evaluate(() => !!document.getElementById("tempoN")), skip: await vis("#skip") };
  await p.screenshot({ path: OUT + "/acc-" + w + "x" + h + "-" + lang + "-battle.png" });
  rep.kontrastUnter45 = low;
  console.log(`=== ${w}x${h} ${lang}`); console.log(JSON.stringify(rep, null, 1));
  await ctx.close();
}
await browser.close();
