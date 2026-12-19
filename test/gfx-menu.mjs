// gfx-menu.mjs - the graphics dropdown (Performance / Normal / HQ) and the graphics benchmark in the REAL game, driven like a player does it.
// Checks: the old options window has no Performance/HQ switch any more (shadows and resolution stay), the dropdown in the start menu and in a running bot match switches
// PERF.on / HQ.on and wf_perf / wf_hq, the benchmark runs in <= 12 s, shows a result, leaves the level as it was until "Uebernehmen", can be cancelled, aborts without a verdict
// when the tab is hidden; the texts are German and English. Writes screenshots (1600 x 900, JPG) to <dir> (default docs/packages/aaa-grafik/menu).
// Needs the game server: npx wrangler dev --port <p>; BASE_URL=http://127.0.0.1:<p>.     node test/gfx-menu.mjs [dir]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8787", dir = process.argv[2] ?? "docs/packages/aaa-grafik/menu";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [], fails = [];
const check = (ok, what) => { console.log(ok ? "ok    " : "FEHLER", what); if (!ok) fails.push(what); };
async function open(lang, name = "Ben") {
  const ctx = await browser.newContext({ locale: lang === "de" ? "de-DE" : "en-GB", viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(([l, n]) => { if (!sessionStorage.getItem("__init")) { sessionStorage.setItem("__init", "1"); localStorage.clear(); localStorage.setItem("wf_name", n); localStorage.setItem("wf_lang", l); } }, [lang, name]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
  await page.goto(`${BASE}/?start&debug`);
  await page.waitForSelector("#gfxBtn", { timeout: 60000 });
  await page.waitForTimeout(2500);
  return page;
}
const state = (page) => page.evaluate(async () => { const m = await import("/perf.js"); return { perf: m.PERF.on, hq: m.HQ.on, wf_perf: localStorage.getItem("wf_perf"), wf_hq: localStorage.getItem("wf_hq") }; });
const shot = (page, name) => page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 90 });
const LV = { perf: [true, false, "1", "0"], normal: [false, false, "0", "0"], hq: [false, true, "0", "1"] };
async function pick(page, level) { // the way a player does it: open the dropdown, click an entry
  await page.click("#gfxBtn");
  await page.click(`#gfxMenu [data-g="${level}"]`);
  await page.waitForTimeout(level === "hq" ? 3500 : 1200);
  const s = await state(page), want = LV[level];
  check(s.perf === want[0] && s.hq === want[1] && s.wf_perf === want[2] && s.wf_hq === want[3], `Stufe ${level}: PERF.on=${s.perf} HQ.on=${s.hq} wf_perf=${s.wf_perf} wf_hq=${s.wf_hq}`);
}

// ---- start menu, German ----
let page = await open("de");
check(await page.$("#gfxPerf") === null && await page.$("#gfxHq") === null, "Optionsfenster: keine Schalter Performance-Modus / High-Quality-Modus mehr");
check(await page.$("#gfxShadows") !== null && await page.$("#gfxRes") !== null, "Optionsfenster: Schatten und Aufloesung bleiben");
check((await page.locator("#gfxMenu button").count()) === 3, "Dropdown: genau drei Eintraege");
check((await page.locator("#gfxMenu button").allTextContents()).join("|") === "Performance|Normal|HQ", "Dropdown: Performance|Normal|HQ");
check((await page.textContent("#gfxBtn")).includes("Grafik: Normal"), "Knopf zeigt \"Grafik: Normal\" (Standard)");
await shot(page, "01-start-dropdown-zu");
await page.click("#gfxBtn"); await page.waitForTimeout(300);
await shot(page, "02-start-dropdown-offen");
await page.keyboard.press("Escape"); await page.waitForTimeout(150);
check(await page.isHidden("#gfxMenu"), "Escape schliesst das Dropdown");
await page.click("#optBtn"); await page.waitForTimeout(250);
check(await page.isHidden("#gfxMenu"), "Zahnrad oeffnen schliesst das Dropdown");
await shot(page, "03-start-optionen");
await page.click("#optBtn");
for (const l of ["hq", "perf", "normal"]) await pick(page, l);

// ---- benchmark: start from Performance so that "Uebernehmen" of a higher level is visible ----
await pick(page, "perf");
const before = await state(page);
await page.evaluate(async () => { const P = await import("/perf.js"), D = await import("/menu-demo.js"); window.__seq = []; setInterval(() => { const l = P.PERF.on ? "perf" : P.HQ.on ? "hq" : "normal", e = window.__seq.at(-1); if (!e || e[0] !== l) window.__seq.push([l, D.DEMO.seed, D.DEMO.b?.factions?.join("/")]); }, 50); });
const t0 = Date.now();
await page.click("[data-bench]");
await page.waitForSelector("#gfxBench .gb-bar", { timeout: 5000 });
await page.waitForTimeout(4200);
check((await page.getAttribute("#gfxBench .gb-bar", "aria-valuenow")) > "0", "Fortschrittsbalken laeuft: " + await page.getAttribute("#gfxBench .gb-bar", "aria-valuenow") + " %");
check(await page.isHidden("#start"), "Startmenue waehrend des Tests ausgeblendet");
await shot(page, "04-benchmark-laeuft");
await page.waitForSelector("#gfxBench.gb-res", { timeout: 15000 });
const wall = Date.now() - t0;
await page.waitForTimeout(400);
const bench = await page.evaluate(() => window.__gfxBench);
console.log("Benchmark: Wanduhr", wall, "ms, gemessen", bench.ms, "ms, Abbruch:", bench.abort);
for (const k of ["perf", "normal", "hq"]) { const m = bench.result.m[k]; console.log("  ", k.padEnd(7), "Bilder", m.frames, "Median", m.median.toFixed(1), "p95", m.p95.toFixed(1), "Ruckler", m.janky, "max", m.maxGap.toFixed(0), "gueltig", m.valid); }
console.log("   Empfehlung:", bench.result.level, bench.result.valid ? "" : "(ungueltig: " + bench.result.reason + ")");
check(bench.ms <= 14000 && wall <= 14500, `Benchmark-Dauer ${bench.ms} ms (Wanduhr ${wall} ms) <= 14 s (RUN_MAX_MS; etwa 7 s plus einmalige Aussetzer von HQ)`);
check(bench.abort === null && !!bench.result.level, "Ergebnis mit Empfehlung: " + bench.result.level);
const after = await state(page);
check(JSON.stringify(after) === JSON.stringify(before), "Nach dem Test gilt die Stufe von vorher (ohne Klick keine Aenderung): " + JSON.stringify(after));
check((await page.textContent("#gfxBench .gb-rec")).startsWith("Empfohlen: "), "Ergebnisfenster: " + await page.textContent("#gfxBench .gb-rec"));
check(await page.evaluate(() => !!JSON.parse(localStorage.getItem("wf_gfx_bench") || "null")?.t), "Ergebnis und Zeitpunkt in localStorage (wf_gfx_bench)");
check((await page.textContent("#start .st-bl")).includes("Letzter Test"), "Zeile \"Letzter Test\" im Menue: " + await page.textContent("#start .st-bl"));
await shot(page, "05-benchmark-ergebnis");
const seq = await page.evaluate(() => window.__seq);
console.log("Stufen und Szene (Stufe, Seed, Fraktionen):", JSON.stringify(seq));
check(seq.map((x) => x[0]).join(",") === "perf,normal,hq,perf", "Stufen nacheinander gemessen, danach zurueck: " + seq.map((x) => x[0]).join(","));
check(new Set(seq.map((x) => x[1] + "|" + x[2])).size === 1, "feste Szene: gleicher Seed und gleiche Fraktionen in jeder Stufe");
const rec = bench.result.level;
if (rec !== "perf") {
  await page.click("#gfxBench .gb-apply"); await page.waitForTimeout(rec === "hq" ? 3500 : 1200);
  const s = await state(page), want = LV[rec];
  check(s.perf === want[0] && s.hq === want[1] && s.wf_perf === want[2] && s.wf_hq === want[3], `"Uebernehmen" setzt ${rec} und speichert es`);
} else { check(await page.isDisabled("#gfxBench .gb-apply"), "Empfehlung = Stufe von vorher: \"Schon aktiv\""); await page.click("#gfxBench .gb-close"); }
check(await page.$("#gfxBench") === null, "Ergebnisfenster zu");
check(await page.isVisible("#start"), "Startmenue wieder da");

// ---- cancel ----
const stamp = await page.evaluate(() => localStorage.getItem("wf_gfx_bench"));
await pick(page, "normal");
await page.click("[data-bench]"); await page.waitForSelector("#gfxBench .gb-cancel"); await page.waitForTimeout(1500);
await page.click("#gfxBench .gb-cancel"); await page.waitForTimeout(600);
check(await page.$("#gfxBench") === null, "Abbrechen: Fenster zu, kein Ergebnis");
let s = await state(page);
check(!s.perf && !s.hq && s.wf_perf === "0" && s.wf_hq === "0", "Abbrechen: Stufe wie vorher (Normal)");
// ---- hidden tab: abort without a verdict ----
await page.click("[data-bench]"); await page.waitForSelector("#gfxBench .gb-cancel"); await page.waitForTimeout(1200);
await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
await page.waitForSelector("#gfxBench.gb-res", { timeout: 5000 });
await page.evaluate(() => { delete document.hidden; });
check((await page.textContent("#gfxBench h2")) === "Test abgebrochen" && (await page.textContent("#gfxBench .gb-rec")) === "Keine Empfehlung", "Tab im Hintergrund: Abbruch ohne Wertung");
s = await state(page);
check(!s.perf && !s.hq, "Abbruch: Stufe wie vorher");
check((await page.evaluate(() => localStorage.getItem("wf_gfx_bench"))) === stamp, "nach Abbruch und Abbrechen: gespeichertes Ergebnis unveraendert");
await page.click("#gfxBench .gb-close");

// ---- in the running match ----
await page.fill("#stName", "Tester");
await page.getByText("leicht", { exact: true }).click();
await page.waitForFunction(() => document.querySelector("#hotbar [data-card]") || window.__hf?.B?.()?.units?.length > 0, null, { timeout: 90000 });
await page.waitForTimeout(9000);
check(await page.isVisible("#gfxBtn"), "Spiel: Dropdown sichtbar in der Leiste");
check(await page.$("[data-bench]") === null, "Spiel: kein Benchmark-Knopf (nur im Hauptmenue)");
await shot(page, "06-spiel-dropdown-zu");
await page.click("#gfxBtn"); await page.waitForTimeout(300);
await shot(page, "07-spiel-dropdown-offen");
await page.keyboard.press("Escape");
for (const l of ["hq", "perf", "normal"]) await pick(page, l);
await page.context().close();

// ---- English ----
page = await open("en");
check((await page.textContent("#gfxBtn")).includes("Graphics: Normal"), "Englisch: " + (await page.textContent("#gfxBtn")).trim());
check((await page.textContent("[data-bench]")) === "Test graphics", "Englisch: Knopf \"Test graphics\"");
await page.click("[data-bench]"); await page.waitForSelector("#gfxBench .gb-bar"); await page.waitForTimeout(1500);
check((await page.textContent("#gfxBench h2")) === "Testing graphics", "Englisch: Fortschrittsfenster");
await shot(page, "08-benchmark-laeuft-en");
await page.waitForSelector("#gfxBench.gb-res", { timeout: 15000 });
check((await page.textContent("#gfxBench .gb-rec")).startsWith("Recommended: "), "Englisch: " + await page.textContent("#gfxBench .gb-rec"));
await shot(page, "09-benchmark-ergebnis-en");
await page.context().close();

console.log("errors", errors.length ? errors : "none");
console.log(fails.length ? "FEHLGESCHLAGEN: " + fails.length : "alles in Ordnung");
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
