// gfx-bench.mjs - the graphics benchmark ("Grafik testen") in the real game: runs it once and checks that it tells the three levels apart.
// The benchmark measures the WORK per frame (game callback + gl.finish()), not the gap between frames, so the 60 Hz cap of the browser does not flatten the levels.
// Prints median / p95 / stutters of Performance, Normal and HQ and the recommendation; fails unless the three medians differ and Performance <= Normal <= HQ.
// Writes a screenshot of the result to <dir> (default docs/packages/aaa-grafik/menu). Needs the game server: npx wrangler dev --port <p>; BASE_URL=http://127.0.0.1:<p>.
// Usage: node test/gfx-bench.mjs [dir]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8787", dir = process.argv[2] ?? "docs/packages/aaa-grafik/menu";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => { if (!sessionStorage.getItem("__init")) { sessionStorage.setItem("__init", "1"); localStorage.clear(); localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); } });
const page = await ctx.newPage();
const errors = [], fails = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 300)); });
const check = (ok, what) => { console.log(ok ? "ok    " : "FEHLER", what); if (!ok) fails.push(what); };
await page.goto(`${BASE}/?start&debug`);
await page.waitForSelector("#gfxBtn", { timeout: 60000 });
await page.waitForTimeout(2500);
for (let run = 1; run <= 3; run++) { // the first HQ start hitches (shaders, textures): a void HQ measurement ("few") is run again, at most twice
  await page.click("[data-bench]");
  await page.waitForSelector("#gfxBench.gb-res", { timeout: 25000 });
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => window.__gfxBench.result);
  if (r?.valid || run === 3) break;
  console.log("Lauf", run, "ohne gueltiges Ergebnis (" + r?.reason + "), noch einmal");
  await page.click("#gfxBench .gb-close").catch(() => {});
  await page.waitForTimeout(500);
}
await page.screenshot({ path: `${dir}/10-benchmark-rechenzeit.jpg`, type: "jpeg", quality: 90 });
const bench = await page.evaluate(() => window.__gfxBench);
check(!bench.abort && bench.result, "Test lief ohne Abbruch (" + bench.ms + " ms, Abbruch: " + bench.abort + ", Stufen mit Werten: " + Object.keys(bench.times).join(",") + ")");
if (!bench.result) { await browser.close(); process.exit(1); }
const m = bench.result.m;
for (const k of ["perf", "normal", "hq"]) console.log("  ", k.padEnd(7), "Bilder", m[k].frames, "Median", m[k].median.toFixed(2), "p95", m[k].p95.toFixed(2), "Ruckler", m[k].janky, "max", m[k].maxGap.toFixed(1), "gueltig", m[k].valid);
console.log("   Empfehlung:", bench.result.level, bench.result.valid ? "" : "(ungueltig: " + bench.result.reason + ")");
check(m.perf.median !== m.normal.median && m.normal.median !== m.hq.median, "die drei Mediane unterscheiden sich");
check(m.perf.median <= m.normal.median && m.normal.median <= m.hq.median, "Performance <= Normal <= HQ (Median)");
const { TARGET_P95_MS, MAX_JANKY } = await page.evaluate(() => import("/gfx-bench-logic.js").then((x) => ({ TARGET_P95_MS: x.TARGET_P95_MS, MAX_JANKY: x.MAX_JANKY })));
const holds = (k) => m[k].p95 <= TARGET_P95_MS[k] && m[k].janky <= MAX_JANKY;
const want = holds("hq") ? "hq" : holds("normal") ? "normal" : "perf";
check(bench.result.level === want, `Empfehlung ${bench.result.level} folgt dem Kriterium (p95 <= ${TARGET_P95_MS.hq} ms, Ruckler <= ${MAX_JANKY}): erwartet ${want}`);
console.log("errors", errors.length ? errors : "none");
await browser.close();
if (fails.length) { console.log("FEHLER:", fails.length); process.exit(1); }
console.log("gfx-bench ok");
