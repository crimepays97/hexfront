// layout check (menu repair K1): per window size, language, tab and fill level it measures what "does not scroll" misses:
// overlapping buttons, cut-off text, text that sticks out of its area, text overlapping text inside one button, smallest font and smallest button.
// Layout coordinates (offsetLeft/offsetTop), not screen rectangles, so the tilt of the corner layout does not distort the numbers.
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:8799";
const OUT = process.env.SHOT_DIR ?? "test-results";
const SIZES = (process.env.SIZES ?? "1600x900,1366x768,1024x768,760x900").split(",").map((s) => s.split("x").map(Number));
const LANGS = (process.env.LANGS ?? "de,en").split(",");
const FILLS = (process.env.FILLS ?? "leer,voll").split(",");
const SHOTS = process.env.SHOTS === "1";
const MIN_FONT = 10, MIN_BTN = 22;
const INJECT = (process.env.INJECT || "").split(",").filter(Boolean); // e.g. INJECT=kaufen,ausruesten: draw the new tab modules with an invented stock (plan K11/K12)

// runs inside the page: returns the list of findings for the current screen
function measure([minFont, minBtn]) {
  const root = document.documentElement, cs = (n) => parseFloat(getComputedStyle(root).getPropertyValue(n)) || 1;
  const found = [];
  { const sh = document.getElementById("shop"); if (sh && sh.offsetHeight > 0 && sh.scrollHeight > sh.clientHeight + 1) found.push(["INHALT ZU HOCH", `#shop ${sh.scrollHeight}>${sh.clientHeight}`]); }
  const visible = (e) => e.offsetWidth > 0 && e.offsetHeight > 0 && !e.closest("[hidden]") && getComputedStyle(e).visibility !== "hidden";
  const box = (e, top) => { let x = 0, y = 0, n = e; while (n && n !== top) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return n === top ? { x, y, w: e.offsetWidth, h: e.offsetHeight } : null; };
  const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const label = (e) => (e.id ? "#" + e.id : "") + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + ":" + (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 22);
  for (const [rootId, scaleVar] of [["tablet", "--ts"], ["console", "--cs"]]) {
    const top = document.getElementById(rootId); if (!top || !visible(top)) continue;
    const sc = top.classList.contains("flat") ? 1 : cs(scaleVar);
    const all = [...top.querySelectorAll("*")].filter(visible);
    // 1 buttons overlapping (not nested)
    const btns = all.filter((e) => e.matches("button,.kcard,[role=button]"));
    for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) {
      const a = btns[i], b = btns[j]; if (a.contains(b) || b.contains(a)) continue;
      const A = box(a, top), B = box(b, top); if (!A || !B) continue;
      const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
      if (ox > 2.5 && oy > 2.5) found.push(["KNOEPFE UEBERLAPPEN", `${label(a)} | ${label(b)} ${ox.toFixed(0)}x${oy.toFixed(0)}`]);
    }
    // 2 cut off, 3 sticks out of its area, 4 text over text inside one button, 5 font, 6 button size
    const areas = ["shop", "army", "cmd", "dock", "place"].map((id) => document.getElementById(id)).filter((e) => e && visible(e));
    const texts = all.filter(ownText);
    for (const e of texts) {
      const st = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 1 && st.overflowX !== "visible" && e.clientWidth > 1) found.push(["ABGESCHNITTEN", `${label(e)} ${e.scrollWidth}>${e.clientWidth}`]);
      const area = areas.find((a) => a.contains(e)), E = box(e, top);
      if (area && E) { const A = box(area, top); if (A && (E.y + E.h > A.y + A.h + 3 || E.x + E.w > A.x + A.w + 3)) found.push(["RAGT RAUS", `${label(e)} in #${area.id}`]); }
      if (E && area && area.id === "shop") { // hidden clipping parents: text below the visible part of its own scroll-clipped ancestor
        for (let p = e.parentElement; p && p !== top; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.overflowY !== "visible" && p.clientHeight > 0 && p.scrollHeight > p.clientHeight + 3) { found.push(["INHALT ABGESCHNITTEN", `${label(p)} ${p.scrollHeight}>${p.clientHeight}`]); break; } }
      }
      const fs = parseFloat(st.fontSize) * sc; if (fs < minFont - 0.05) found.push(["SCHRIFT", `${label(e)} ${fs.toFixed(1)}px`]);
    }
    for (const b of btns) { if (b.matches(".kcard")) continue; const s = Math.min(b.offsetWidth, b.offsetHeight) * sc; if (s < minBtn - 0.05) found.push(["KNOPF KLEIN", `${label(b)} ${s.toFixed(1)}px`]); }
    for (const b of btns) {
      const inner = [...b.querySelectorAll("*")].filter((e) => visible(e) && ownText(e));
      for (let i = 0; i < inner.length; i++) for (let j = i + 1; j < inner.length; j++) {
        const a = inner[i], c = inner[j]; if (a.contains(c) || c.contains(a)) continue;
        const A = box(a, top), B = box(c, top); if (!A || !B) continue;
        const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
        if (ox > 2.5 && oy > 2.5) found.push(["TEXT UEBERLAPPT", `${label(a)} | ${label(c)} ${ox.toFixed(0)}x${oy.toFixed(0)}`]);
      }
    }
  }
  return found;
}

const browser = await chromium.launch({ channel: "msedge" });
const total = {}, rows = [];
for (const [w, h] of SIZES) for (const lang of LANGS) for (const fill of FILLS) {
  const ctx = await browser.newContext({ locale: lang === "de" ? "de-DE" : "en-US", viewport: { width: w, height: h } });
  await ctx.addInitScript((l) => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_look", "0"); localStorage.setItem("wf_lang", l); }, lang);
  await ctx.addInitScript(() => { const f = () => Promise.resolve({ mode: "bot", level: "easy" }); Object.defineProperty(window, "HFStart", { get: () => f, set: () => {} }); });
  const p = await ctx.newPage();
  if (INJECT.includes("console")) { // echtzeit-umbau: console + tablet screens (gate, lobby, spect, over) + play with the hotbar, fed with invented rt states; game.js is blocked, so nothing overwrites them
    await p.route("**/game.js", (r) => r.abort());
    await p.goto(BASE);
    await p.waitForSelector("#moneyCv", { state: "attached", timeout: 15000 });
    await p.waitForTimeout(800);
    const base = { lang, screen: "play", seat: 0, me: 0, names: ["Benedikt-Ben der Zweite", "Gegnername ziemlich lang"], online: [true, true], money: 123456789, rate: 4321, bonus: false, foeBonus: false, tickIn: 14, tickSecs: 20, countdown: null, alive: [12, 9], won: false, winner: null, mute: false, inviteUrl: "https://hexfront.example/#room-abc123", flat: w < 780, keys: {} };
    const rtStates = {
      "console-play": {}, "console-bonus": { bonus: true, money: 999999999, rate: 9999 }, "console-foebonus": { foeBonus: true, online: [true, false] }, "console-countdown": { countdown: 3, alive: [0, 0], tickIn: 20 },
      "console-start": { screen: "lobby", names: ["Ben", ""], online: [true, false], alive: [0, 0] }, "console-lobby": { screen: "lobby", names: ["Ben", "Leon"], online: [true, true], countdown: 5 },
      "console-gate": { screen: "gate", names: ["", ""], online: [false, false] }, "console-spect": { screen: "spect", seat: null, money: 0, rate: 0 },
      "console-won": { screen: "over", won: true, winner: 0 }, "console-lost": { screen: "over", won: false, winner: 1 },
    };
    for (const [name, extra] of Object.entries(rtStates)) {
      const f = await p.evaluate(async ([rt, gate, hb]) => {
        const tab = await import("/tablet.js");
        document.getElementById("gate")?.classList.toggle("open", gate);
        tab.update(rt);
        if (!hb) for (const id of ["hotbar", "fortbar"]) document.getElementById(id)?.remove();
        if (hb) { // the unit bar lies at the bottom: it must not cover the console
          const h = await import("/hotbar.js"), f2 = await import("/fortbar.js"), b = await import("/base.js");
          for (const id of ["hotbar", "fortbar"]) { document.getElementById(id)?.remove(); const d = document.createElement("div"); d.id = id; document.body.append(d); }
          const c = { L: b.TEXT[rt.lang], lang: rt.lang, live: true, tickIn: 8, tickSecs: 20, maxForts: 5, money: 1e7, queue: {}, forts: 0, placing: null };
          document.getElementById("hotbar").innerHTML = h.hotbar(c); document.getElementById("fortbar").innerHTML = f2.fortbar(c);
          tab.update(rt); // game.js updates every second: the console lifts itself above the bars it finds
        }
        return true;
      }, [{ ...base, ...extra, screen: extra.screen ?? "play" }, (extra.screen ?? "play") === "gate", (extra.screen ?? "play") === "play"]).catch((e) => String(e));
      await p.waitForTimeout(250);
      let found = f === true ? await p.evaluate(measure, [MIN_FONT, MIN_BTN]) : [["EINSPRITZEN FEHLGESCHLAGEN", String(f).slice(0, 120)]];
      if (f === true) found = found.concat(await p.evaluate(() => { // console must stay inside the window and not overlap the unit bar / tablet
        const out = [], vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, vis = (e) => e && e.offsetWidth > 0;
        const R = (id) => { const e = document.getElementById(id); return vis(e) ? e.getBoundingClientRect() : null; };
        const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        const C = R("console"); if (C && (C.left < -0.5 || C.right > vw + 0.5 || C.top < -0.5 || C.bottom > vh + 0.5)) out.push(["RAGT UEBER FENSTERRAND", `#console ${C.left | 0}..${C.right | 0} x ${C.top | 0}..${C.bottom | 0} in ${vw}x${vh}`]);
        for (const id of ["tablet", "hotbar", "fortbar"]) if (ov(C, R(id))) out.push(["KONSOLE UEBERLAPPT", "#console | #" + id]);
        for (const e of document.querySelectorAll("#console #cStat *")) { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === "visible" && e.children.length === 0) out.push(["TEXT RAGT RAUS", `${e.id || e.className}:${e.textContent.slice(0, 20)}`]); }
        return out;
      }));
      rows.push({ w, h, lang, fill, name, f: found });
      if (SHOTS) await p.screenshot({ path: `${OUT}/lc-${w}x${h}-${lang}-${name}.png` });
    }
    await ctx.close(); continue;
  }
  await p.goto(BASE);
  await p.waitForFunction(() => window.hexfront?.state?.ph === "dep", null, { timeout: 30000 });
  await p.waitForTimeout(1200);
  const send = async (a) => { await p.evaluate((x) => window.hexfront.send(x), a); await p.waitForTimeout(200); };
  if (fill === "voll") {
    await send({ type: "recruit", n: 10 }); await send({ type: "weapons", w: "ak", n: 4 }); await send({ type: "weapons", w: "pzf", n: 1 }); await send({ type: "weapons", w: "sg", n: 2 }); // three weapon kinds in stock (plan K10, point 2)
    await send({ type: "buy", t: "mg" }); await p.keyboard.press("Escape"); await send({ type: "buy", t: "pak" }); await p.keyboard.press("Escape"); await send({ type: "arm", w: "ak", n: 2 });
  }
  const openTab = async (id) => { await p.click("#" + id); await p.waitForTimeout(250); if (!(await p.evaluate(() => document.getElementById("shop").classList.contains("open")))) { await p.click("#" + id); await p.waitForTimeout(250); } };
  const views = [["kaufen", "bUni", null], ["ausruesten", "bBld", null], ["fabrik", "bFac", '[data-cat="fac:factory"]'], ["wirtschaft", "bFac", '[data-cat="fac:eco"]']];
  if (await p.locator("#bRes").count()) views.push(["forschung", "bRes", null]); // research tab only while it exists
  const states = [];
  for (const [name, tab, seg] of views) {
    await openTab(tab);
    if (seg && (await p.locator(seg).count())) { await p.click(seg); await p.waitForTimeout(250); }
    states.push([name, null]);
    const f = await p.evaluate(measure, [MIN_FONT, MIN_BTN]);
    rows.push({ w, h, lang, fill, name, f });
    if (SHOTS) await p.screenshot({ path: `${OUT}/lc-${w}x${h}-${lang}-${fill}-${name}.png` });
  }
  if (INJECT) { // plan K11/K12: draw the new modules with an invented stock into #shop (they are not wired yet or must be tested with more than the bot game has)
    const U = (id) => ({ id, t: "sol", at: "base" });
    const mk = (t, id, crew = 0) => [{ id, t, at: "base", hp: 1 }, ...Array.from({ length: crew }, (_, i) => ({ id: id * 100 + i, t: "sol", at: "crew", veh: id }))];
    let nid = 5000;
    const recs = (n) => Array.from({ length: n }, () => ({ id: nid++, t: "sol", at: "base" }));
    const men = (w, n) => Array.from({ length: n }, () => ({ id: nid++, t: "sol", at: "base", w }));
    const fullBase = (freeRec) => [...recs(freeRec), ...men("ak", 3), ...men("pzf", 3), ...men("sg", 3), ...mk("kol", 70, 0), ...mk("mor", 71, 3), ...mk("dro", 72, 0), ...mk("flak", 73, 2), ...mk("mini", 74, 2), ...mk("mg", 75, 2), ...mk("pak", 76, 2), ...mk("kol", 77, 3)];
    const ALLV = ["kol", "mor", "dro", "flak", "mini", "mg", "pak"];
    const states = {
      "kaufen": ["/tab-buy.js", "buyTab", {}],
      "kaufen-x10": ["/tab-buy.js", "buyTab", { qty: 10, sup: 30000 }],
      "kaufen-ohne-rekrut": ["/tab-buy.js", "buyTab", { sup: 5000000 }],
      "kaufen-voll": ["/tab-buy.js", "buyTab", { sup: 5000000, base: ALLV.flatMap((t, i) => mk(t, 900 + i, 3)), stock: { ak: 12, pzf: 12, sg: 12 }, strike: {} }],
      "kaufen-ziel": ["/tab-buy.js", "buyTab", { sup: 5000000, strike: { x: 1500, y: 500 } }],
      "ausruesten": ["/tab-equip.js", "equipTab", { base: [...recs(3), ...men("ak", 2), ...mk("mg", 5, 2), ...mk("pak", 6, 0)], stock: { ak: 2, pzf: 1, sg: 2 } }],
      "ausruesten-x5": ["/tab-equip.js", "equipTab", { qty: 5, base: [...recs(3), ...men("ak", 6)], stock: { ak: 5 } }],
      "ausruesten-ohne-rekrut": ["/tab-equip.js", "equipTab", { base: [...mk("mg", 5, 0)], stock: { ak: 2, pzf: 1, sg: 2 } }],
      "ausruesten-voll": ["/tab-equip.js", "equipTab", { base: fullBase(6), stock: { ak: 12, pzf: 12, sg: 12 } }],
      "ausruesten-seiten": ["/tab-equip.js", "equipTab", { base: [...fullBase(0), ...mk("dro", 80, 2), ...mk("mg", 81, 0), ...mk("pak", 82, 0)], stock: { ak: 12, pzf: 12, sg: 12 } }],
      "ausruesten-sorten6": ["/tab-equip.js", "equipTab", { base: [...fullBase(6), ...men("ak+scope", 1), ...men("sg+ap", 1)], stock: { ak: 12, pzf: 12, sg: 12, "ak+scope": 2, "sg+scope+rapid+ap": 2, "sg+ap": 2 } }],
    };
    for (const [name, [mod, fn, extra]] of Object.entries(states)) {
      if (!INJECT.includes(name.split("-")[0])) continue;
      const ok = await p.evaluate(async ([mod, fn, extra, lang]) => {
        const m = await import(mod), base = await import("/base.js");
        const html = m[fn]({ L: base.TEXT[lang], lang, dep: true, sel: null, field: [], base: [], stock: {}, sup: 1000000, qty: 1, ...extra });
        const sh = document.getElementById("shop"); sh.className = "open"; sh.innerHTML = html; sh.dataset.html = html; return true;
      }, [mod, fn, extra, lang]).catch((e) => String(e));
      await p.waitForTimeout(200);
      rows.push({ w, h, lang, fill, name, f: ok === true ? await p.evaluate(measure, [MIN_FONT, MIN_BTN]) : [["EINSPRITZEN FEHLGESCHLAGEN", String(ok).slice(0, 120)]] });
      if (SHOTS) await p.screenshot({ path: `${OUT}/lc-${w}x${h}-${lang}-${fill}-${name}.png` });
    }
  }
  if (INJECT.includes("hotbar")) { // echtzeit-umbau: #hotbar / #fortbar (rt-cards.js, hotbar.js, fortbar.js) into the DOM, own checks (the tablet measure only looks at #tablet/#console)
    const hbStates = { "hotbar-leer": { money: 10000000, queue: {}, forts: 0, placing: null }, "hotbar-zaehler": { money: 10000000, queue: { ak: 12, pzf: 3, sg: 1, kol: 99, dro: 4, flak: 2, mini: 7 }, forts: 5, placing: "mg" }, "hotbar-ohne-geld": { money: 0, queue: { ak: 2 }, forts: 2, placing: null } };
    for (const [name, extra] of Object.entries(hbStates)) {
      const f = await p.evaluate(async ([extra, lang, minFont, minBtn]) => {
        const hb = await import("/hotbar.js"), fb = await import("/fortbar.js"), base = await import("/base.js");
        document.getElementById("shop")?.classList.remove("open");
        for (const id of ["hotbar", "fortbar"]) { document.getElementById(id)?.remove(); const d = document.createElement("div"); d.id = id; document.body.append(d); }
        const c = { L: base.TEXT[lang], lang, live: true, tickIn: 8, tickSecs: 20, maxForts: 5, ...extra };
        document.getElementById("hotbar").innerHTML = hb.hotbar(c); document.getElementById("fortbar").innerHTML = fb.fortbar(c);
        const out = [], vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        const H = document.getElementById("hotbar").getBoundingClientRect(), F = document.getElementById("fortbar").getBoundingClientRect();
        const ov = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        if (ov(H, F)) out.push(["LEISTEN UEBERLAPPEN", `hotbar ${H.left | 0},${H.top | 0},${H.right | 0} fortbar ${F.left | 0},${F.top | 0},${F.right | 0}`]);
        for (const [id, r] of [["hotbar", H], ["fortbar", F]]) if (r.left < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5 || r.top < 0) out.push(["RAGT UEBER FENSTERRAND", `#${id} ${r.left | 0}..${r.right | 0} x ${r.top | 0}..${r.bottom | 0} in ${vw}x${vh}`]);
        const cards = [...document.querySelectorAll("#hotbar .hb-card, #fortbar .hb-card")];
        for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) if (ov(cards[i].getBoundingClientRect(), cards[j].getBoundingClientRect())) out.push(["KNOEPFE UEBERLAPPEN", `${cards[i].dataset.card} | ${cards[j].dataset.card}`]);
        for (const b of cards) { const r = b.getBoundingClientRect(); if (Math.min(r.width, r.height) < minBtn) out.push(["KNOPF KLEIN", `${b.dataset.card} ${r.width | 0}x${r.height | 0}`]); }
        for (const e of document.querySelectorAll("#hotbar *, #fortbar *")) {
          if (!e.offsetWidth) continue;
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const st = getComputedStyle(e), fs = parseFloat(st.fontSize);
          if (fs < minFont + 1.95) out.push(["SCHRIFT", `${e.className}:${e.textContent.slice(0, 16)} ${fs}px`]); // plan: design size >= 12
          if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) out.push(["ABGESCHNITTEN", `${e.className}:${e.textContent.slice(0, 16)} ${e.scrollWidth}x${e.scrollHeight}>${e.clientWidth}x${e.clientHeight}`]);
          const card = e.closest(".hb-card"); if (card) { const r = e.getBoundingClientRect(), cr = card.getBoundingClientRect(); if (r.right > cr.right + 1 || r.left < cr.left - 1 || r.bottom > cr.bottom + 1) out.push(["RAGT AUS KARTE", `${e.className}:${e.textContent.slice(0, 16)}`]); }
        }
        for (const card of cards) { // text over text inside one card (price vs counter)
          const t = [...card.querySelectorAll("*")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
          for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i].getBoundingClientRect(), b = t[j].getBoundingClientRect(); const rng = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }; if (ov(rng(t[i]), rng(t[j]))) out.push(["TEXT UEBERLAPPT", `${card.dataset.card}: ${t[i].className} | ${t[j].className}`]); }
        }
        return out;
      }, [extra, lang, MIN_FONT, 28]).catch((e) => [["EINSPRITZEN FEHLGESCHLAGEN", String(e).slice(0, 120)]]);
      await p.waitForTimeout(150);
      rows.push({ w, h, lang, fill, name, f });
      if (SHOTS) await p.screenshot({ path: `${OUT}/lc-${w}x${h}-${lang}-${fill}-${name}.png` });
    }
  }
  if (fill === "voll") { // placing and battle once per size and language
    await openTab("bBld"); await p.locator("#shop [data-s]").first().click(); await p.waitForTimeout(300); // placing: first deploy button of the DEPLOY side (plan K10, point 3)
    if (!(await p.evaluate(() => { const e = document.getElementById("place"); return !!e && e.offsetHeight > 0; }))) rows.push({ w, h, lang, fill, name: "platzieren", f: [["PLATZIER-STREIFEN FEHLT", "#place nicht sichtbar"]] });
    rows.push({ w, h, lang, fill, name: "platzieren", f: await p.evaluate(measure, [MIN_FONT, MIN_BTN]) });
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    const ids = await p.evaluate(() => window.hexfront.view.base.filter((u) => u.at === "base" && u.w).map((u) => u.id));
    let y = 200; for (const id of ids) { await send({ type: "place", id, x: 150, y }); y += 60; }
    await send({ type: "ready", on: true });
    rows.push({ w, h, lang, fill, name: "bereit", f: await p.evaluate(measure, [MIN_FONT, MIN_BTN]) });
    await p.waitForFunction(() => window.hexfront.state.ph === "bat", null, { timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(2500);
    rows.push({ w, h, lang, fill, name: "kampf", f: await p.evaluate(measure, [MIN_FONT, MIN_BTN]) });
    if (SHOTS) await p.screenshot({ path: `${OUT}/lc-${w}x${h}-${lang}-kampf.png` });
  }
  await ctx.close();
}
await browser.close();

let bad = 0; const per = {};
for (const r of rows) {
  const key = `${r.w}x${r.h}`; per[key] ??= {}; for (const [k] of r.f) per[key][k] = (per[key][k] ?? 0) + 1;
  if (r.f.length) { bad += r.f.length; const seen = new Set(); const first = r.f.filter(([k, d]) => !seen.has(k + d.split(" ")[0]) && seen.add(k + d.split(" ")[0])).slice(0, 4); console.log(`${key} ${r.lang} ${r.fill} ${r.name}: ${r.f.length}`); for (const [k, d] of first) console.log(`   ${k} ${d}`); }
}
console.log("ZAEHLER je Fenstergroesse:", JSON.stringify(per));
console.log(bad === 0 ? "LAYOUT GRUEN: 0 Treffer" : `LAYOUT ROT: ${bad} Treffer`);
process.exit(bad === 0 ? 0 : 1);
