// End-to-end test with two browsers. Start `npm run dev` first, then `npm run test:e2e`.
// Uses the installed Google Chrome (set BROWSER=msedge for Edge).
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:8787";
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "chrome" });
const errors = [];

async function open(label, url, name, options = {}) {
  const context = await browser.newContext({ locale: "de-DE", viewport: { width: 1100, height: 900 }, ...options });
  if (name) await context.addInitScript((n) => localStorage.setItem("wf_name", n), name);
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${label}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  await page.goto(url);
  return page;
}

const until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 90_000 });
const phase = (page, ph) => until(page, (p) => window.hexfront?.state.ph === p, ph);
// The renderer adds the facing `ang` to units; it is not part of the server state.
const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.hexfront.view, (k, v) => (k === "ang" ? undefined : v))));
const text = (page, sel) => page.locator(sel).innerText();

async function place(page, unit, x, y) {
  const before = await page.evaluate(() => window.hexfront.view.sup);
  if ((await page.evaluate(() => window.hexfront.state.sel)) !== unit) {
    await page.click("#bUni");
    await page.click(`[data-b="${unit}"]`);
  }
  const [cx, cy] = await page.evaluate(([a, b]) => window.hexfront.screen(a, b), [x, y]);
  await page.mouse.click(cx, cy);
  await until(page, (s) => window.hexfront.view.sup < s, before);
}

/** Survivors the browser's own simulation computes for the last battle. */
const resimulate = (page) =>
  page.evaluate(async () => {
    const { createBattle, runBattle, survivors } = await import("/sim.js");
    const r = window.hexfront.view.replay;
    return survivors(runBattle(createBattle(r.ros, r.lv, r.seed)));
  });

const step = (s) => console.log("✓ " + s);

try {
  const a = await open("A", BASE, "Ada");
  await phase(a, "lobby");
  await until(a, () => location.hash.length > 6);
  const url = a.url();
  const b = await open("B", url, "Bob");
  await phase(a, "dep");
  await phase(b, "dep");
  assert.match(await text(a, "#top"), /Bob/);
  assert.match(await text(b, "#top"), /Ada/);
  assert.match(await text(a, "#timer"), /\d+ s/);
  step("Lobby, Namen, Zeitlimit-Anzeige");

  await place(a, "sol", 600, 260);
  await place(a, "sol", 600, 340);
  await place(a, "dro", 450, 300);
  await place(b, "sol", 1000, 300);
  assert.equal((await state(a)).ros[1].length, 0, "enemy units must be hidden");
  step("Platzieren per Klick, Gegner verborgen");

  const screen = (page, x, y) => page.evaluate(([x, y]) => window.hexfront.screen(x, y), [x, y]);
  const sup = (page, n) => until(page, (s) => window.hexfront.view.sup === s, n);
  await a.mouse.click(...(await screen(a, 450, 300))); // the helicopter
  assert.match(await text(a, "#info"), /Hubschrauber[\s\S]*HP\s+70[\s\S]*Angriff\s+10[\s\S]*Feuerrate\s+2 \/s[\s\S]*keiner[\s\S]*Boden \+ Luft/);
  await a.click("#info button");
  await sup(a, 200);
  assert.equal(await a.locator("#info").isHidden(), true);
  await a.click("#undo");
  await sup(a, 50);
  await a.click("#redo");
  await sup(a, 200);
  await a.keyboard.press("Control+z");
  await sup(a, 50);
  step("Werte-Kasten, Verkaufen, Rückgängig/Wiederherstellen");

  const size = await a.locator("#cv").boundingBox();
  assert.deepEqual([size.width, size.height], [1100, 900]);
  await a.setViewportSize({ width: 1600, height: 900 });
  await until(a, () => document.querySelector("#cv").width === Math.round(1600 * Math.min(devicePixelRatio || 1, 1.5)));
  await a.setViewportSize({ width: 1100, height: 900 });
  await until(a, () => document.querySelector("#cv").width === Math.round(1100 * Math.min(devicePixelRatio || 1, 1.5)));
  step("Spielfeld füllt das Fenster");

  await a.click("#go");
  await b.click("#go");
  await phase(a, "bat");
  await phase(b, "bat");
  await a.click("#sp"); // ×2
  await phase(a, "dep");
  await phase(b, "dep");
  await until(b, () => window.hexfront.view.rnd === 2);
  const [va, vb] = [await state(a), await state(b)];
  assert.deepEqual(va.last, vb.last);
  assert.deepEqual(va.hp, vb.hp);
  assert.deepEqual(va.ros, vb.ros);
  const survivorsServer = va.ros.map((r) => r.map((u) => u.id));
  assert.deepEqual(await resimulate(a), survivorsServer);
  assert.deepEqual(await resimulate(b), survivorsServer);
  step(`Kampf: beide Browser und Server einig (${JSON.stringify(va.last)})`);

  await b.click("#rep");
  await phase(b, "bat");
  await b.click("#skip");
  await phase(b, "dep");
  assert.equal((await state(b)).rnd, 2);
  step("Wiederholen und Überspringen");

  await place(a, "sol", 600, 140);
  await place(b, "kol", 1150, 300);
  await a.click("#go");
  await b.click("#go");
  await phase(a, "bat");
  await a.click("#skip");
  await until(a, () => window.hexfront.view.rnd === 3);
  await until(b, () => window.hexfront.view.rnd === 3);
  await phase(b, "bat"); // B is still watching
  await b.click("#skip");
  await phase(b, "dep");
  assert.deepEqual((await state(a)).ros, (await state(b)).ros);
  step("Runde 2");

  const before = await state(a);
  await a.reload();
  await phase(a, "dep");
  const after = await state(a);
  assert.equal(await a.evaluate(() => window.hexfront.seat), 0);
  assert.deepEqual(after.ros, before.ros);
  assert.equal(after.sup, before.sup);
  step("Reload behält den Platz");

  const c = await open("C", url, "Cleo");
  await phase(c, "dep");
  assert.equal(await c.evaluate(() => window.hexfront.seat), null);
  assert.equal(await c.locator("#go").isDisabled(), true);
  step("Zuschauer");

  await b.context().close();
  await until(a, () => window.hexfront.view.online[1] === false);
  assert.match(await text(a, "#opp"), /offline/);
  assert.equal((await state(a)).timeLeft, null);
  step("Gegner offline angezeigt, Uhr angehalten");

  const d = await open("D", BASE, "Dora");
  await phase(d, "lobby");
  await d.click("#find");
  await until(d, () => document.querySelector("#msg").textContent.length > 0);
  await d.waitForTimeout(500);
  const e = await open("E", BASE, "Emil");
  await phase(e, "lobby");
  await e.click("#find");
  await phase(e, "dep");
  await phase(d, "dep");
  assert.equal(new URL(e.url()).hash, new URL(d.url()).hash);
  step("Matchmaking");

  // --- Einblendungen, Endbildschirm, Revanche (Spiel D/E aus dem Matchmaking) ---
  const banners = (p) => p.evaluate(() => [...window.hexfront.banners]);
  const seatD = await d.evaluate(() => window.hexfront.seat);
  const [w, l] = seatD === 0 ? [d, e] : [e, d]; // w setzt vier Soldaten, l nur einen und verliert
  const xw = seatD === 0 ? 600 : 1000;
  assert.deepEqual(await banners(d), ["round1"]);
  assert.deepEqual(await banners(e), ["round1"]);
  step("Einblendung: Runde 1 bei beiden");

  let spot = 0; // jeder Platz nur einmal: Überlebende bleiben stehen
  const fill = async () => {
    let n = 0;
    while ((await w.evaluate(() => window.hexfront.view.sup)) >= 100 && n < 4) await place(w, "sol", xw + (spot % 4) * 30, 60 + Math.floor(spot++ / 4) * 40), n++;
    if (!(await l.evaluate(() => window.hexfront.view.ros[window.hexfront.seat].length))) await place(l, "sol", 1600 - xw, 300); // #go braucht eine Einheit
  };
  const playRound = async () => {
    const r0 = await w.evaluate(() => window.hexfront.view.rnd);
    await fill();
    await w.click("#go");
    await l.click("#go");
    for (const p of [w, l]) {
      await phase(p, "bat");
      await p.click("#skip");
    }
    for (const p of [w, l]) await until(p, (r) => window.hexfront.view.phase === "over" || (window.hexfront.view.rnd > r && window.hexfront.state.ph === "dep"), r0);
  };

  await playRound();
  assert.deepEqual(await banners(w), ["round1", "fight", "win", "round"].slice(0, (await w.evaluate(() => window.hexfront.view.phase)) === "over" ? 3 : 4));
  assert.deepEqual((await banners(l)).slice(0, 3), ["round1", "fight", "loss"]);
  step("Einblendungen: Kampf, Sieg (Gewinner), Niederlage (Verlierer), Runde");

  for (let i = 0; i < 30 && (await w.evaluate(() => window.hexfront.view.phase)) !== "over"; i++) await playRound();
  await until(w, () => !document.querySelector("#fin").hidden);
  await until(l, () => !document.querySelector("#fin").hidden);
  assert.equal(await w.evaluate(() => window.hexfront.state.ph), "over");
  assert.match(await text(w, "#finT"), /gewonnen/i);
  assert.match(await text(l, "#finT"), /verloren/i);
  step("Spielende: Endbildschirm Gewonnen / Verloren");

  const nBan = [(await banners(w)).length, (await banners(l)).length];
  await l.click("#finAgain");
  for (const p of [w, l]) {
    await phase(p, "dep");
    await until(p, () => window.hexfront.view.rnd === 1 && document.querySelector("#fin").hidden);
  }
  for (const p of [w, l]) assert.ok((await banners(p)).slice(nBan[p === w ? 0 : 1]).includes("round1"), "round1 nach Revanche");
  step("Revanche: Runde 1 bei beiden, Endbildschirm weg, neue Einblendung");

  const t = await open("T", BASE, "Tom", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phase(t, "lobby");
  const cdp = await t.context().newCDPSession(t);
  const box = await t.locator("#cv").boundingBox();
  const mid = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const fingers = (r, turn) => [0, Math.PI].map((o, id) => ({ id, x: mid.x + r * Math.cos(o + turn), y: mid.y + r * Math.sin(o + turn) }));
  const cam = () => t.evaluate(() => window.hexfront.camera());
  const start = await cam();
  await touch("touchStart", fingers(30, 0));
  for (let i = 1; i <= 8; i++) await touch("touchMove", fingers(30 + i * 8, i * 0.06));
  await touch("touchEnd", []);
  const pinched = await cam();
  assert.ok(pinched.zoom > 1.5, `zoom ${pinched.zoom}`);
  assert.ok(Math.abs(pinched.yaw - start.yaw) > 0.2, "rotated");
  await touch("touchStart", [{ id: 0, ...mid }]);
  for (let i = 1; i <= 5; i++) await touch("touchMove", [{ id: 0, x: mid.x + i * 12, y: mid.y }]);
  await touch("touchEnd", []);
  const dragged = await cam();
  assert.equal(dragged.px, 0, "kein Verschieben");
  assert.notEqual(dragged.yaw, pinched.yaw, "ein Finger dreht");
  step("Touch: Zoomen und Drehen, kein Verschieben");

  // Namensabfrage: ohne gespeicherten Namen verbindet das Spiel erst nach der Eingabe
  // Hologramm gedreht: Platzieren trifft trotzdem den angeklickten Feldpunkt, die Kamera bleibt fest
  const rp = await open("R", BASE, "Rita");
  await until(rp, () => location.hash.length > 6);
  const rq = await open("Q", rp.url(), "Quin");
  await phase(rp, "dep");
  const tilt0 = (await rp.evaluate(() => window.hexfront.camera())).tilt;
  for (let i = 0; i < 5; i++) await rp.keyboard.press("e");
  await rp.waitForTimeout(1500);
  await place(rp, "sol", 480, 410);
  const pu = await rp.evaluate(() => window.hexfront.view.ros[window.hexfront.seat][0]);
  assert.ok(Math.abs(pu.x - 480) < 12 && Math.abs(pu.y - 410) < 12, `platziert bei ${pu.x},${pu.y}`);
  assert.equal((await rp.evaluate(() => window.hexfront.camera())).tilt, tilt0, "Neigung bleibt fest");
  await rq.context().close();
  step("Hologramm gedreht: Platzieren trifft, Neigung fest");
  const gp = await open("G", BASE, null);
  await until(gp, () => document.querySelector("#gate").classList.contains("open"));
  assert.equal(await gp.evaluate(() => window.hexfront.seat), null, "vor der Eingabe nicht verbunden");
  assert.equal((await gp.evaluate(() => window.hexfront.state.ph)), "lobby");
  await gp.click("#gateGo"); // leer: bleibt offen
  assert.equal(await gp.evaluate(() => document.querySelector("#gate").classList.contains("open")), true);
  await gp.fill("#nm", "Gina");
  await gp.click("#gateGo");
  await until(gp, () => window.hexfront.seat === 0);
  assert.match(await text(gp, "#top"), /Gina/);
  assert.equal(await gp.evaluate(() => localStorage.getItem("wf_name")), "Gina");
  step("Namensabfrage vor dem Spiel");

  assert.deepEqual(errors, []);
  step("Keine Konsolenfehler");
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
}
