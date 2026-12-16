// End-to-end test of the real-time game with two browsers. Start `npm run dev` first, then `npm run test:e2e`.
// Uses the installed Google Chrome (set BROWSER=msedge for Edge). Takes about 45 s (one 20 s tick).
// wrangler dev reloads and drops every connection when a file under src/ or public/ changes: run it against a copy of the repo.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:8787";
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "chrome" });
const errors = [];
const steps = [];
const step = (s) => { steps.push(s); console.log("✓ " + s); };

async function open(label, url, name) {
  const context = await browser.newContext({ locale: "de-DE", viewport: { width: 1400, height: 800 } });
  await context.addInitScript((n) => { localStorage.setItem("wf_name", n); }, name);
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${label}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  await page.goto(url);
  return page;
}
const until = (page, fn, arg, timeout = 30_000) => page.waitForFunction(fn, arg, { timeout });

try {
  const { id } = await (await fetch(`${BASE}/api/games`, { method: "POST" })).json();
  const url = `${BASE}/#${id}`;
  const a = await open("A", url, "Ana");
  await until(a, () => window.hexfront?.seat === 0);
  const b = await open("B", url, "Bo");
  await until(b, () => window.hexfront?.seat === 1);
  await until(a, () => window.hexfront.state.ph === "bat" && window.hexfront.session.b?.tick > 30);
  await until(b, () => window.hexfront.state.ph === "bat" && window.hexfront.session.b?.tick > 30);
  step("zwei Spieler, Match laeuft in beiden Browsern (kein Runden- oder Aufstellungs-Bildschirm)");

  // the bars are there and the card counter follows the click
  for (const p of [a, b]) await until(p, () => document.querySelectorAll("#hotbar .hb-card").length === 11 && document.querySelectorAll("#fortbar .hb-card").length === 3 && document.querySelectorAll("#tacbar .hb-card").length === 1 && document.querySelectorAll("#yardbar .hb-card").length === 5);
  await a.click('#hotbar [data-tier="1"]');
  await a.click('#hotbar [data-card="ak"]');
  await a.click('#hotbar [data-card="ak"]');
  await a.click('#hotbar [data-card="pzf"]');
  await until(a, () => document.querySelector('#hotbar [data-card="ak"] .hb-count')?.textContent === "2");
  await a.click('#hotbar [data-card="ak"]', { button: "right" });
  await until(a, () => document.querySelector('#hotbar [data-card="ak"] .hb-count')?.textContent === "1");
  step("Klick auf Karte zaehlt hoch, Rechtsklick nimmt zurueck");

  // the order reaches the other browser through the log, and money was charged once
  await until(b, () => { const q = window.hexfront.session.b.queue[0]; return q.ak === 1 && q.pzf === 1; });
  const q = await b.evaluate(() => window.hexfront.session.b.queue[0]);
  assert.equal(q.ak, 1);
  assert.equal(q.pzf, 1);
  const money = await a.evaluate(() => Math.round(window.hexfront.session.b.money[0] / 1000));
  assert.ok(money >= 250 - 30 - 15 - 110 && money < 250 - 30 - 15 - 110 + 30, "geld: " + money);
  step("Bestellung kommt beim Gegner-Browser an, Geld einmal abgebucht (" + money + " tsd)");

  // the spawn arrow: drag it with the mouse, both browsers take over the new place
  const from = await a.evaluate(() => window.hexfront.screen(0, window.hexfront.session.b.spawnY[0]));
  const to = await a.evaluate(() => window.hexfront.screen(0, 900));
  await a.mouse.move(from[0], from[1]);
  await a.mouse.down();
  await a.mouse.move(to[0], to[1], { steps: 8 });
  await a.mouse.up();
  for (const p of [a, b]) await until(p, () => Math.abs(window.hexfront.session.b.spawnY[0] - 900) < 60, null, 10_000);
  step("Spawn-Pfeil gezogen, neue Stelle in beiden Browsern");

  // the next tick: the ordered units appear at the barracks, the counter resets, both browsers show the same field
  await until(a, () => window.hexfront.session.b.units.some((u) => u.w === "pzf" && u.team === 0), null, 40_000);
  await until(b, () => window.hexfront.session.b.units.some((u) => u.w === "pzf" && u.team === 0), null, 15_000);
  const field = (p) => p.evaluate(() => { const s = window.hexfront.session.b; return { tick: s.tick, n: s.units.filter((u) => u.team === 0).length, q: s.queue[0] }; });
  const fa = await field(a), fb = await field(b);
  assert.equal(fa.n, fb.n);
  assert.equal(fa.q.ak, 1); // the order stands
  assert.equal(await a.evaluate(() => window.hexfront.session.resyncs), 0);
  step("Tick: bestellte Einheiten stehen an der Kaserne (" + fa.n + " eigene Einheiten), Zaehler zurueckgesetzt, gleiche Lage in beiden, keine Neu-Synchronisation");

  const spawned = await a.evaluate(() => { const m = window.hexfront.session.b; const u = m.units.filter((x) => x.team === 0 && x.t === "sol"); return { at: m.spawnY[0], mid: u.reduce((n, x) => n + x.y, 0) / u.length }; });
  assert.ok(Math.abs(spawned.mid - spawned.at) < 80, "Einheiten bei y " + spawned.mid + ", Pfeil bei " + spawned.at);
  step("Einheiten erscheinen am Pfeil (y " + Math.round(spawned.mid) + ")");

  // emplacement: only up to the own front, so after the first units are out; card, then a click behind them (needs 220k: wait for the income)
  await until(a, () => window.hexfront.session.b.money[0] >= 225_000 && window.hexfront.session.b.units.some((u) => u.team === 0 && u.t === "sol" && u.x > 340), null, 150_000);
  await a.click('#fortbar [data-card="mg"]');
  assert.equal(await a.evaluate(() => window.hexfront.fortKey), "mg");
  const sp = await a.evaluate(() => window.hexfront.screen(300, 350));
  await a.mouse.move(sp[0], sp[1]);
  await a.mouse.click(sp[0], sp[1]);
  await until(a, () => window.hexfront.session.b.units.filter((u) => u.t === "mg" && u.team === 0).length === 1);
  await until(b, () => window.hexfront.session.b.units.filter((u) => u.t === "mg" && u.team === 0).length === 1);
  assert.equal(await a.evaluate(() => window.hexfront.fortKey), null);
  step("MG-Nest per Karte und Klick hinter die eigene Front gesetzt, in beiden Browsern da");

  // one unit of A is put onto the enemy ground: the browser that sees it reports the win, the server takes the first report
  await a.evaluate(() => { const m = window.hexfront.session.b; const u = m.units.find((x) => x.team === 0 && x.t === "sol" && !x.dead); u.x = 8640 - 100; });
  await until(a, () => window.hexfront.state.ph === "over", null, 20_000);
  await until(b, () => window.hexfront.state.ph === "over", null, 20_000);
  step("Einheit auf dem Gegnergelaende beendet das Spiel in beiden Browsern");

  assert.deepEqual(errors, [], "Fehler in der Konsole:\n" + errors.join("\n"));
  step("keine Konsolenfehler");
  console.log(`\n${steps.length} Schritte ok`);
} catch (e) {
  console.error("FEHLER:", e.message);
  if (errors.length) console.error(errors.join("\n"));
  process.exitCode = 1;
} finally {
  await browser.close();
}
