// End-to-end test with two browsers. Start `npm run dev` first, then `npm run test:e2e`.
// Uses the installed Google Chrome (set BROWSER=msedge for Edge).
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:8787";
const browser = await chromium.launch({ channel: process.env.BROWSER ?? "chrome" });
const errors = [];

async function open(label, url, name, options = {}) {
  const context = await browser.newContext({ locale: "de-DE", viewport: { width: 1100, height: 900 }, ...options });
  if (name) await context.addInitScript((n) => { localStorage.setItem("wf_name", n); localStorage.setItem("wf_look", "0"); }, name);
  // `wrangler dev` reloads (and drops every WebSocket, close 1006) whenever a file under src/ or public/ changes: count the drops to name that cause.
  await context.addInitScript(() => { window.__wsDrops = 0; const W = window.WebSocket; window.WebSocket = function (u, p) { const w = new W(u, p); w.addEventListener("close", () => window.__wsDrops++); return w; }; Object.assign(window.WebSocket, W); window.WebSocket.prototype = W.prototype; });
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${label}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${label}: ${e.message}`));
  await page.goto(url);
  return page;
}

// From round 2 on, the income overview appears after the round band and must be clicked away before anything else is clicked.
async function dismissIncome(page) {
  try {
    await page.waitForFunction(() => !window.hexfront?.income || !window.hexfront.income.pending || window.hexfront.income.open, null, { timeout: 15_000 });
    if (await page.evaluate(() => !!window.hexfront?.income?.open)) {
      page.lastIncome = await page.evaluate(() => ({ text: document.querySelector("#inc").innerText, pos: document.querySelectorAll("#inc .ir.pos").length })); // for the victory-bonus check
      if (page.lastIncome.pos) await page.waitForTimeout(1200); // the card slides in
      if (page.lastIncome.pos) await page.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/bonus.png" : "test-results/bonus.png" });
      await page.click("#incOk");
      await page.waitForFunction(() => !window.hexfront.income.pending, null, { timeout: 5_000 });
    }
  } catch (e) {
    if (!/closed|Target/.test(String(e))) throw e;
  }
}
const until = async (page, fn, arg) => {
  const r = await page.waitForFunction(fn, arg, { timeout: 90_000 });
  await dismissIncome(page);
  return r;
};
const phase = (page, ph) => until(page, (p) => window.hexfront?.state.ph === p, ph);
// The renderer adds the facing `ang` to units; it is not part of the server state.
const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.hexfront.view, (k, v) => (k === "ang" ? undefined : v))));
const text = (page, sel) => page.locator(sel).innerText();

const tab = async (page, id) => {
  if (!(await page.locator(`#${id}.on`).count())) await page.click(`#${id}`);
};
const money = (page) => page.evaluate(() => window.hexfront.view.sup);
const inField = (page) => page.evaluate(() => window.hexfront.view.ros[window.hexfront.seat].length);
/** Clicks a button that sends an action and waits for the answer. */
async function order(page, tabId, action) {
  await tab(page, tabId);
  if (tabId === "bFac" && action.type === "eco" && !(await page.locator('[data-cat="fac:eco"].on').count())) await page.click('[data-cat="fac:eco"]');
  if (action.n > 1 && (await page.locator(`[data-qty="${action.n}"]`).count())) await page.click(`[data-qty="${action.n}"]`); // quantity picker x1/x5/x10: the buttons send n = quantity
  const before = JSON.stringify(await state(page));
  // Weapons: the card also buys straight into the stock; the action is sent directly so the helper does not depend on the card layout.
  if (action.type === "weapons") await page.evaluate((a) => window.hexfront.send(a), action);
  else await page.click(`#shop [data-a='${JSON.stringify(action)}']`);
  await until(page, (s) => JSON.stringify(window.hexfront.view, (k, v) => (k === "ang" ? undefined : v)) !== s, before);
}
/** The desk keys are real buttons in the console (bottom left): #kReady #kSpeed #kUndo #kNew. A DOM click, independent of what lies over them. */
async function twin(page, sel) { await page.locator(sel).evaluate((el) => el.click()); }
/** Moves the cursor off the tablet and waits until the camera has eased back and rests. */
async function settle(page) {
  await page.mouse.move(3, 450);
  await page.waitForTimeout(800);
  for (let i = 0, last = "", same = 0; i < 30 && same < 3; i++) { const cur = JSON.stringify(await page.evaluate(() => window.hexfront.camera())); same = cur === last ? same + 1 : 0; last = cur; await page.waitForTimeout(150); }
}
async function clickField(page, x, y) {
  const before = await inField(page);
  await page.mouse.move(3, 450); // cursor away from the control area: the glide of the camera eases back before the position is measured
  await page.waitForTimeout(800); // the hover glide waits 450 ms after a key press before it eases back
  for (let i = 0, last = "", same = 0; i < 30 && same < 3; i++) { const cur = JSON.stringify(await page.evaluate(([a, b]) => window.hexfront.screen(a, b), [x, y])); same = cur === last ? same + 1 : 0; last = cur; await page.waitForTimeout(150); } // wait until the camera is calm (three equal reads)
  const [cx, cy] = await page.evaluate(([a, b]) => window.hexfront.screen(a, b), [x, y]);
  await page.mouse.click(cx, cy);
  try {
    await page.waitForFunction((n) => window.hexfront.view.ros[window.hexfront.seat].length > n, before, { timeout: 15_000 });
  } catch (e) {
    const why = await page.evaluate(([a, b]) => ({ on: (() => { const c = []; for (let e = document.elementFromPoint(a, b); e && e !== document.body; e = e.parentElement) c.push(e.tagName + (e.id ? "#" + e.id : "") + (e.className ? "." + e.className : "")); return c.join("<") + " " + document.elementFromPoint(a, b)?.textContent.slice(0, 40); })(), wsDrops: window.__wsDrops, msg: document.querySelector("#msg").textContent, info: document.querySelector("#uholo").hidden ? "" : document.querySelector("#uholo").textContent.slice(0, 40), sel: window.hexfront.state.sel, money: window.hexfront.view.sup, round: window.hexfront.view.rnd }), [cx, cy]);
    throw new Error(`Platzieren bei ${x},${y} (${cx | 0},${cy | 0}) ging nicht: ${JSON.stringify(why)}`);
  }
}
/** Recruits a soldier, gives them an AK-47 and sends them to (x, y). */
async function place(page, x, y) {
  await order(page, "bUni", { type: "recruit", n: 1 });
  await order(page, "bUni", { type: "weapons", w: "ak", n: 1 });
  await order(page, "bUni", { type: "arm", w: "ak", n: 1 });
  await clickField(page, x, y); // arming puts the soldier on the cursor
}
/** Buys a machine for fresh recruits and sends it to (x, y). */
async function machine(page, t, crew, x, y) {
  for (let i = 0; i < crew; i++) await order(page, "bUni", { type: "recruit", n: 1 });
  await order(page, "bBld", { type: "buy", t }); // the recruits board at once
  await clickField(page, x, y); // and the machine is on the cursor
}
/** Survivors the browser's own simulation computes for the last battle. */
const resimulate = (page) =>
  page.evaluate(async () => {
    const { createBattle, runBattle, outcome } = await import("/sim.js");
    const r = window.hexfront.view.replay;
    return outcome(runBattle(createBattle(r.ros, r.lv, r.seed, r.cmds, r.strikes))).map((t) => t.filter((s) => s.field).map((s) => s.id));
  });

const T0 = Date.now();
const step = (s) => console.log(`✓ ${s} (${((Date.now() - T0) / 1000).toFixed(0)} s)`);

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

  await place(a, 600, 260);
  await place(a, 600, 340);
  await machine(a, "flak", 2, 450, 300);
  await place(b, 1800, 300);
  assert.equal((await state(a)).ros[1].length, 0, "enemy units must be hidden");
  step("Rekrutieren, Bewaffnen, Besetzen, Platzieren; Gegner verborgen");

  const screen = (page, x, y) => page.evaluate(([x, y]) => window.hexfront.screen(x, y), [x, y]);
  const sup = (page, n) => until(page, (s) => window.hexfront.view.sup === s, n);
  const full = await money(a);
  await a.mouse.click(...(await screen(a, 450, 300))); // the anti-air gun
  assert.match(await text(a, "#uholo"), /Flugabwehr[\s\S]*HP\s+120[\s\S]*Angriff\s+60[\s\S]*Feuerrate\s+1,25 \/s[\s\S]*450[\s\S]*Tempo\s+30[\s\S]*Tempo Rückzug\s+36[\s\S]*Besatzung\s+2/i);
  await a.click(`#uholo [data-a*='"at":0.5']`);
  await until(a, () => window.hexfront.view.ros[0].some((u) => u.t === "flak" && u.ret === 0.5));
  await a.click("#uholo button.sell");
  await sup(a, full + 300_000);
  assert.equal(await a.locator("#uholo").isHidden(), true);
  await twin(a, "#kUndo");
  await sup(a, full);
  await a.keyboard.press("Control+z"); // already undone: nothing happens
  await sup(a, full);
  step("Werte-Kasten, Rückzug, Verkaufen, Rückgängig");
  const size = await a.locator("#cv").boundingBox();
  assert.deepEqual([size.width, size.height], [1100, 900]);
  await a.setViewportSize({ width: 1600, height: 900 });
  await until(a, () => document.querySelector("#cv").width === Math.round(1600 * Math.min(devicePixelRatio || 1, 1.5)));
  await a.setViewportSize({ width: 1100, height: 900 });
  await until(a, () => document.querySelector("#cv").width === Math.round(1100 * Math.min(devicePixelRatio || 1, 1.5)));
  step("Spielfeld füllt das Fenster");

  // a soldier marches into the yard, gets a name and a weapon there, and is placed
  await order(a, "bUni", { type: "recruit", n: 1 });
  await order(a, "bUni", { type: "weapons", w: "pzf", n: 1 });
  const rookie = await a.evaluate(() => window.hexfront.view.base.filter((u) => u.t === "sol" && u.at === "base" && !u.w).at(-1).id);
  await until(a, (id) => { const u = window.hexfront.yard.find((u) => u.id === id); return u && !u.path.length; }, rookie);
  await settle(a);
  await a.mouse.click(...(await a.evaluate((id) => { const u = window.hexfront.yard.find((u) => u.id === id); return window.hexfront.screen(u.x, u.y); }, rookie)));
  const picked = await a.evaluate(() => window.hexfront.state.info);
  await a.fill(`#uholo input[data-name="${picked}"]`, "Kowalski");
  await a.press(`#uholo input[data-name="${picked}"]`, "Enter");
  await until(a, (id) => window.hexfront.view.callsigns[id] === "Kowalski", picked);
  assert.equal(await a.locator(`#uholo [data-a*='"type":"arm"']`).count(), 0, "Hologramm: kein Waffentausch mehr, bewaffnet wird im LAGER");
  await order(a, "bUni", { type: "arm", w: "pzf", n: 1 }); // the one way to arm: the stock chip hands the weapon to the free recruit
  await until(a, (id) => window.hexfront.state.sel?.id === id, picked);
  await clickField(a, 500, 700);
  assert.ok((await state(a)).ros[0].some((u) => u.id === picked && u.w === "pzf"));
  step("Hof: Soldat anklicken, benennen, ausrüsten, platzieren");

  await twin(a, "#kReady");
  await twin(b, "#kReady");
  await phase(a, "bat");
  await phase(b, "bat");
  assert.ok(!(await a.locator("#sp").isVisible()) || (await a.locator("#sp").isDisabled()), "live: kein Einzel-Tempo");
  // an order during the battle: click an own soldier and tell them to retreat
  const sol = await a.evaluate(() => { const u = window.hexfront.state.bat.find((u) => u.team === 0 && u.t === "sol"); return window.hexfront.screen(u.x, u.y); });
  await a.mouse.click(...sol);
  await a.click(`#uholo [data-a*='"c":"retreat"']`);
  await until(a, () => window.hexfront.view.cmds.length === 1);
  await until(b, () => window.hexfront.view.cmds.length === 1);
  step("Befehl im Kampf kommt bei beiden an");
  await phase(a, "dep");
  await phase(b, "dep");
  await until(b, () => window.hexfront.view.rnd === 2);
  const [va, vb] = [await state(a), await state(b)];
  // only the winner is told about the victory bonus
  assert.deepEqual({ ...va.last, bonus: null }, { ...vb.last, bonus: null });
  assert.equal([va.last.bonus, vb.last.bonus].filter(Boolean).length, va.last.win === null ? 0 : 1);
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

  await place(a, 600, 140);
  await machine(b, "kol", 3, 1750, 300);
  await twin(a, "#kReady");
  await twin(b, "#kReady");
  await phase(a, "bat");
  await a.click("#skip");
  await phase(b, "bat"); // B is still watching, so the round goes on
  assert.equal(await a.evaluate(() => window.hexfront.view.rnd), 2);
  await b.click("#skip");
  await until(a, () => window.hexfront.view.rnd === 3);
  await until(b, () => window.hexfront.view.rnd === 3);
  await phase(b, "dep");
  assert.deepEqual((await state(a)).ros, (await state(b)).ros);
  step("Runde 2 mit Panzer");
  const before = await state(a);
  await a.reload();
  await phase(a, "dep");
  const after = await state(a);
  assert.equal(await a.evaluate(() => window.hexfront.seat), 0);
  assert.deepEqual(after.ros, before.ros);
  assert.equal(after.sup, before.sup);
  assert.deepEqual(after.base, before.base);
  step("Reload behält den Platz");

  const c = await open("C", url, "Cleo");
  await phase(c, "dep");
  assert.equal(await c.evaluate(() => window.hexfront.seat), null);
  assert.equal(await c.evaluate(() => window.hexfront.key?.("ready")?.state ?? "locked"), "locked");
  step("Zuschauer");

  await b.context().close();
  await until(a, () => window.hexfront.view.online[1] === false);
  assert.match(await text(a, "#opp"), /offline/);
  assert.equal((await state(a)).timeLeft, null);
  step("Gegner offline angezeigt, Uhr angehalten");

  const d = await open("D", BASE, "Dora");
  await phase(d, "lobby");
  await d.waitForSelector("#msg", { state: "attached" });
  await d.evaluate(() => document.getElementById("find").click()); // the button is not shown any more (start screen and lobby card offer it); the handler stays
  await until(d, () => document.querySelector("#msg").textContent.length > 0);
  await d.waitForTimeout(500);
  const e = await open("E", BASE, "Emil");
  await phase(e, "lobby");
  await e.waitForSelector("#msg", { state: "attached" });
  await e.evaluate(() => document.getElementById("find").click());
  await phase(e, "dep");
  await phase(d, "dep");
  assert.equal(new URL(e.url()).hash, new URL(d.url()).hash);
  step("Matchmaking");

  // --- Einblendungen, Endbildschirm, Revanche (Spiel D/E aus dem Matchmaking) ---
  const banners = (p) => p.evaluate(() => [...window.hexfront.banners]);
  const seatD = await d.evaluate(() => window.hexfront.seat);
  const [w, l] = seatD === 0 ? [d, e] : [e, d]; // w schickt je Runde Fünfer-Trupps, l nur einen Soldaten
  const xw = seatD === 0 ? 600 : 1000;
  assert.deepEqual(await banners(d), ["round1"]);
  assert.deepEqual(await banners(e), ["round1"]);
  step("Einblendung: Runde 1 bei beiden");

  let spot = 0; // jeder Platz nur einmal: Überlebende bleiben stehen
  const fill = async () => {
    for (let k = 0; k < 3 && (await inField(w)) < 25 && (await money(w)) >= 300_000; k++) {
      await order(w, "bUni", { type: "recruit", n: 5 });
      await order(w, "bUni", { type: "weapons", w: "ak", n: 5 });
      await order(w, "bUni", { type: "arm", w: "ak", n: 5 });
      await clickField(w, xw + ((spot % 3) - 1) * 130, 120 + Math.floor(spot++ / 3) * 160);
    }
    if (!(await inField(l))) await place(l, 2400 - xw, 300); // #kReady braucht eine Einheit
  };
  const playRound = async () => {
    const r0 = await w.evaluate(() => window.hexfront.view.rnd);
    await fill();
    await twin(w, "#kReady");
    await twin(l, "#kReady");
    for (const p of [w, l]) {
      await phase(p, "bat");
      await p.click("#skip");
    }
    for (const p of [w, l]) await until(p, (r) => window.hexfront.view.phase === "over" || (window.hexfront.view.rnd > r && window.hexfront.state.ph === "dep"), r0);
  };

  await playRound();
  if ((await w.evaluate(() => window.hexfront.view.phase)) !== "over") {
    assert.deepEqual(await banners(w), ["round1", "fight", "win", "round"]);
    // the victory bonus is a row of the income card (no band of its own): the winner sees it, the sum includes it, the loser sees no such row
    const bonus = (await state(w)).last.bonus.money;
    assert.ok(bonus > 0, "the winner gets a victory bonus");
    // the income card was read when `until` clicked it away
    assert.match(w.lastIncome.text, /Siegbonus/);
    assert.equal(w.lastIncome.pos, 1);
    const fmtNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    assert.ok(w.lastIncome.text.includes(fmtNum(bonus)), "bonus row shows the amount");
    assert.equal(l.lastIncome?.pos ?? 0, 0, "the loser has no bonus row");
  }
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
  const mid = { x: box.x + box.width / 2, y: box.y + box.height * 0.2 }; // flat mode: tablet and console cover the lower half, the free field lies above
  const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const fingers = (r, turn) => [0, Math.PI].map((o, id) => ({ id, x: mid.x + r * Math.cos(o + turn), y: mid.y + r * Math.sin(o + turn) }));
  const cam = () => t.evaluate(() => window.hexfront.camera());
  const start = await cam();
  await touch("touchStart", fingers(30, 0));
  for (let i = 1; i <= 8; i++) await touch("touchMove", fingers(30 + i * 8, i * 0.06));
  await touch("touchEnd", []);
  const pinched = await cam();
  assert.ok(pinched.zoom > 1 && pinched.zoom <= 5, "Zoom im Hologramm " + pinched.zoom);
  assert.ok(Math.abs(pinched.yaw - start.yaw) > 0.2, "rotated");
  await touch("touchStart", [{ id: 0, ...mid }]);
  for (let i = 1; i <= 5; i++) await touch("touchMove", [{ id: 0, x: mid.x + i * 12, y: mid.y }]);
  await touch("touchEnd", []);
  const dragged = await cam();
  assert.equal(dragged.px, pinched.px, "ein Finger verschiebt nicht");
  assert.notEqual(dragged.yaw, pinched.yaw, "ein Finger dreht");
  step("Touch: Zoomen und Drehen, ein Finger verschiebt nicht");

  // Namensabfrage: ohne gespeicherten Namen verbindet das Spiel erst nach der Eingabe
  // Hologramm gedreht: Platzieren trifft trotzdem den angeklickten Feldpunkt, die Kamera bleibt fest
  const rp = await open("R", BASE, "Rita");
  await until(rp, () => location.hash.length > 6);
  const rq = await open("Q", rp.url(), "Quin");
  await phase(rp, "dep");
  const tilt0 = (await rp.evaluate(() => window.hexfront.camera())).tilt;
  for (let i = 0; i < 5; i++) await rp.keyboard.press("e");
  await rp.waitForTimeout(1500);
  await place(rp, 480, 410);
  const pu = await rp.evaluate(() => window.hexfront.view.ros[window.hexfront.seat][0]);
  assert.ok(Math.abs(pu.x - 480) < 12 && Math.abs(pu.y - 410) < 12, `platziert bei ${pu.x},${pu.y}`);
  assert.equal((await rp.evaluate(() => window.hexfront.camera())).tilt, tilt0, "Neigung bleibt fest");
  // Linsen-Zoom: Mausrad vergroessert das Bild wie ein Fernglas, die Kamera bleibt am Platz, Platzieren trifft weiter
  const [zx, zy] = await rp.evaluate(() => window.hexfront.screen(560, 450));
  await rp.mouse.move(zx, zy);
  for (let i = 0; i < 4; i++) { await rp.mouse.wheel(0, -120); await rp.waitForTimeout(60); }
  await rp.waitForTimeout(400);
  const zc = await rp.evaluate(() => window.hexfront.camera());
  assert.ok(zc.zoom > 1.5 && zc.tilt === tilt0, "gezoomt, Kamera fest");
  const n0 = await inField(rp), s0 = await rp.evaluate(() => window.hexfront.screen(560, 450));
  await rp.mouse.move(zx, zy); await rp.mouse.down({ button: "middle" }); await rp.mouse.move(zx + 120, zy + 30, { steps: 6 }); await rp.mouse.up({ button: "middle" }); // the left button draws the selection frame here
  await rp.waitForTimeout(1800); // the lens follows softly
  const s1 = await rp.evaluate(() => window.hexfront.screen(560, 450));
  assert.ok(s1[0] - s0[0] > 40 && s1[1] > s0[1] + 5, `verschoben um ${s1[0] - s0[0]},${s1[1] - s0[1]}`);
  assert.equal(await inField(rp), n0, "Ziehen platziert nichts");
  for (let i = 0; i < 6; i++) { await rp.mouse.wheel(0, 120); await rp.waitForTimeout(60); } // zoom out again: the zoomed view may hide the point behind the tablet
  await rp.waitForTimeout(1800);
  await place(rp, 560, 450);
  const pz = await rp.evaluate(() => window.hexfront.view.ros[window.hexfront.seat].slice(-1)[0]);
  assert.ok(Math.abs(pz.x - 560) < 12 && Math.abs(pz.y - 450) < 12, `gezoomt platziert bei ${pz.x},${pz.y}`);
  for (let i = 0; i < 12; i++) { await rp.mouse.wheel(0, 120); await rp.waitForTimeout(40); }
  assert.ok((await rp.evaluate(() => window.hexfront.camera())).zoom <= 1, "wieder herausgezoomt");
  await rq.context().close();
  step("Hologramm gedreht: Platzieren trifft, Neigung fest");
  // workers, "arm everyone", the air strike from the barracks and the economy building
  const sa = await open("S", BASE, "Sam");
  await until(sa, () => location.hash.length > 6);
  const sb = await open("U", sa.url(), "Uma");
  await phase(sa, "dep");
  await phase(sb, "dep");
  await tab(sa, "bFac"); if (!(await sa.locator('[data-cat="fac:eco"].on').count())) await sa.click('[data-cat="fac:eco"]'); // workers live in BUILDINGS > Economy
  await order(sa, "bFac", { type: "hire", n: 1 });
  await place(sb, 1800, 400);
  const clickAt = async (page, x, y) => {
    await page.mouse.move(3, 450);
    await page.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(...(await page.evaluate(([a, b]) => window.hexfront.screen(a, b), [x, y])));
      await page.waitForTimeout(600);
    }
    await page.mouse.click(...(await page.evaluate(([a, b]) => window.hexfront.screen(a, b), [x, y])));
  };
  await order(sa, "bUni", { type: "recruit", n: 1 });
  await order(sa, "bUni", { type: "weapons", w: "sg", n: 1 });
  await order(sa, "bUni", { type: "armAll" });
  assert.equal((await state(sa)).base.filter((u) => u.w === "sg").length, 1);
  assert.equal((await state(sa)).workers[0], 1);
  assert.deepEqual((await state(sb)).workers, [0, 0], "the enemy's workers stay hidden while placing");
  assert.doesNotMatch(await text(sb, "#top"), /Arbeiter/);
  assert.match(await text(sa, "#top"), /Arbeiter 1/);
  await order(sb, "bFac", { type: "eco" });
  await clickAt(sb, 2400 + 260, 844 - 700); // the own economy building, seat 1
  await sb.waitForFunction(() => document.querySelector("#bFac.on") && document.querySelector('[data-cat="fac:eco"].on')); // the click on the building jumps to the tab
  assert.match(await text(sb, "#shop"), /Wirtschaft|Ausbau/i);
  await sb.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/eco.png" : "test-results/eco.png" });
  await sb.keyboard.press("Escape");
  // round 1 earns the money for the strike
  await clickField(sa, 500, 1200);
  await sa.click("#kReady");
  await sb.click("#kReady");
  for (const q of [sa, sb]) {
    await phase(q, "bat");
    await q.click("#skip");
  }
  for (const q of [sa, sb]) await until(q, () => window.hexfront.view.rnd === 2 && window.hexfront.state.ph === "dep");
  const foe = (await state(sa)).ros[1][0] ?? { x: 1800, y: 600 };
  await clickAt(sa, -260, 454); // the own barracks
  await tab(sa, "bBld"); // the air strike lives in TECHNIK now
  await sa.click(`#shop [data-a='${JSON.stringify({ type: "strike" })}']`);
  await until(sa, () => window.hexfront.state.sel?.key === "strike");
  await clickAt(sa, foe.x, foe.y);
  await until(sa, () => window.hexfront.view.strike?.x > 0);
  assert.equal((await state(sb)).strike, null, "the strike stays secret");
  await sa.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/strike.png" : "test-results/strike.png" });
  if (!(await inField(sa))) await place(sa, 500, 1400);
  if (!(await inField(sb))) await place(sb, 1800, 600);
  await sa.click("#kReady");
  await sb.click("#kReady");
  for (const q of [sa, sb]) await phase(q, "bat");
  for (const q of [sa, sb]) await q.click("#skip").catch(() => {});
  await until(sa, () => window.hexfront.view.rnd === 3);
  const after3 = await state(sa);
  assert.equal(after3.strike, null, "the strike is used up");
  assert.deepEqual(await resimulate(sa), after3.ros.map((r) => r.map((u) => u.id)));
  step("Arbeiter, alle bewaffnen, Luftschlag, Wirtschaftsgebäude");

  // options: music loops, volume and graphics settings work and are remembered
  const op = await open("O", BASE, "Olli");
  await phase(op, "lobby");
  await op.click("#optBtn");
  await until(op, () => window.hexfront.music);
  await op.fill("#volMusic", "30");
  await op.selectOption("#gfxRes", "0.5");
  await op.uncheck("#gfxShadows");
  const q = await op.evaluate(() => window.hexfront.quality);
  assert.deepEqual([q.scale, q.shadows], [0.5, false]);
  assert.ok(q.pixelRatio <= 0.75, `pixelRatio ${q.pixelRatio}`);
  // camera keys: E turns the view, D moves it, both smoothly while held
  const c0 = await op.evaluate(() => window.hexfront.cam);
  await op.keyboard.down("e"); await op.waitForTimeout(400); await op.keyboard.up("e");
  await op.keyboard.down("d"); await op.waitForTimeout(400); await op.keyboard.up("d");
  const c1 = await op.evaluate(() => window.hexfront.cam);
  assert.ok(c1.yaw > c0.yaw + 0.3, `Q/E dreht: ${c0.yaw} -> ${c1.yaw}`);
  assert.ok(Math.hypot(c1.px - c0.px, c1.py - c0.py) > 1, `W/A/S/D verschiebt: ${JSON.stringify([c0, c1])}`);
  // colours: a swatch per colour opens the wheel; the UI colour shifts the theme, the team colours are saved and reset to the defaults
  const dh = () => op.evaluate(() => document.documentElement.style.getPropertyValue("--ui-dh"));
  assert.ok(["", "0"].includes(await dh()), "UI-Farbe zu Beginn Standard");
  for (const [k, key] of [["ui", "wf_col_ui"], ["own", "wf_col_own"], ["enemy", "wf_col_enemy"]]) {
    await op.click(`#optMenu .sw[data-k="${k}"]`);
    const bb = await op.locator("#colWheel").boundingBox();
    await op.mouse.click(bb.x + bb.width * 0.3, bb.y + bb.height * 0.75); // lower left of the wheel = green
    await until(op, (kk) => !!localStorage.getItem(kk), key);
    assert.match(await op.evaluate((kk) => localStorage.getItem(kk), key), /^#[0-9a-f]{6}$/);
    if (k === "ui") assert.notEqual(await dh(), "0", "UI-Farbe verschiebt die Oberfläche");
    if (k !== "ui") assert.ok(await op.locator("#colVal").isVisible(), "Helligkeit nur für Team-Farben");
    await op.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + `/colors-${k}.png` : `test-results/colors-${k}.png` });
    await op.click("#colReset");
    assert.equal(await op.evaluate((kk) => localStorage.getItem(kk), key), { ui: "#2cc4e6", own: "#2f78ff", enemy: "#ff3b3b" }[k]);
  }
  assert.ok(["", "0"].includes(await dh()), "nach Zurücksetzen wieder Standard");
  await op.waitForTimeout(500);
  await op.screenshot({ path: process.env.SHOT_DIR ? process.env.SHOT_DIR + "/options.png" : "test-results/options.png" });
  await op.reload();
  await phase(op, "lobby");
  assert.deepEqual(await op.evaluate(() => [localStorage.getItem("wf_vol_music"), window.hexfront.quality.scale, window.hexfront.quality.shadows]), ["0.3", 0.5, false]);
  await op.context().close();
  step("Optionen: Musik läuft, Auflösung und Schatten einstellbar und gemerkt");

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

  // ---- Abnahme Menue (M13): Preis auf der Karte == Abbuchung, Verlust-Liste, Zaehler, Streifen ----
  const ma = await open("MA", BASE, "Mia");
  await phase(ma, "lobby");
  await until(ma, () => location.hash.length > 6);
  const mb = await open("MB", ma.url(), "Max");
  await phase(ma, "dep");
  await phase(mb, "dep");
  await ma.waitForTimeout(500);
  const parsePrice = (s) => { // "60.000" -> 60000, "1,05 Mio" -> 1050000, "1 Mio" -> 1000000
    const t = s.replace(/\s/g, "");
    return /Mio|M$/.test(t) ? Math.round(parseFloat(t.replace(/Mio|M/, "").replace(".", "").replace(",", ".")) * 1e6) : parseInt(t.replace(/\./g, ""), 10);
  };
  const undoAll = async (p, want) => { for (let i = 0; i < 4 && (await money(p)) !== want; i++) { if (await p.locator("#kUndo[aria-disabled='true']").count()) break; const m0 = await money(p); await twin(p, "#kUndo"); await p.waitForTimeout(300); if ((await money(p)) === m0) await p.waitForTimeout(500); } };
  // R6: without recruits every vehicle card is locked and names the missing recruits; nothing is bought along
  await tab(ma, "bBld");
  const veh0 = await ma.locator("#shop .kcard[data-veh]").evaluateAll((els) => els.map((e) => ({ off: e.disabled, t: e.innerText })));
  assert.ok(veh0.length >= 6 && veh0.every((v) => v.off && /Rekr/.test(v.t)), "ohne Rekruten sind alle Fahrzeugkarten gesperrt: " + JSON.stringify(veh0));
  await order(ma, "bUni", { type: "recruit", n: 10 });
  const money0 = await money(ma);
  const priced = [];
  for (const tabId of ["bUni", "bBld"]) {
    await tab(ma, tabId);
    const cards = await ma.locator("#shop .kcard:not([disabled])").count();
    for (let i = 0; i < cards; i++) {
      await tab(ma, tabId);
      const card = ma.locator("#shop .kcard:not([disabled])").nth(i);
      const txt = (await card.locator(".k-price b").count()) ? await card.locator(".k-price b").first().innerText() : "";
      if (!txt) continue;
      const want = parsePrice(txt), before = await money(ma);
      if (before < want) continue;
      const name = (await card.locator(".k-name").innerText()).replace(/\s+/g, " ");
      await card.click();
      await until(ma, (m) => window.hexfront.view.sup !== m, before);
      assert.equal(before - (await money(ma)), want, `Karte "${name}" (${tabId}): Preis ${want} != Abbuchung ${before - (await money(ma))}`);
      priced.push(`${name}=${want}`);
      await ma.keyboard.press("Escape");
      assert.ok(!(await ma.locator("#place").isVisible()), `Esc schliesst die Platzierleiste nach "${name}" (U10)`);
      await undoAll(ma, before);
      assert.equal(await money(ma), before, `Rueckgaengig stellt das Geld nach "${name}" nicht her`);
    }
  }
  assert.ok(priced.length >= 5, "mindestens fuenf Karten geprueft: " + priced.join(", "));
  // B7: Bewaffnen steht nur noch im Lager, nie in der Zeile BASIS
  await tab(ma, "bUni");
  assert.equal(await ma.locator("#shop .p-hof [data-a*='\"arm\"']").count(), 0, "kein Bewaffnen-Knopf in BASIS");
  // B12: keine Einnahmen im Tablet, die Konsole zeigt sie
  await tab(ma, "bFac");
  assert.equal(await ma.locator("#shop .b-inc").count(), 0, "keine Einnahmen in GEBAEUDE");
  assert.ok((await ma.locator("#incCv").count()) === 1, "Einnahmen stehen in der Konsole");
  // M10: Platzier-Streifen mit Abbrechen
  await tab(ma, "bUni");
  await ma.locator("#shop .kcard[data-a*='\"type\":\"weapons\"']").first().click(); // a weapon card buys into the stock only
  await until(ma, (m) => window.hexfront.view.sup < m, money0);
  assert.equal(await ma.locator("#shop .p-lager [data-a*='\"type\":\"arm\"']").count() >= 1, true, "LAGER zeigt die Waffe zum Ausgeben");
  await ma.locator("#shop .p-lager [data-a*='\"type\":\"arm\"']").first().click(); // issuing: the weapon goes to a free recruit, he hangs on the cursor
  await until(ma, () => !!window.hexfront.state.sel);
  assert.ok(await ma.locator("#place").isVisible(), "Platzier-Streifen sichtbar");
  await ma.locator("#place button").first().click();
  await until(ma, () => window.hexfront.state.sel === null);
  await undoAll(ma, money0);
  // B1: Fahrzeug-Zaehler zaehlt Parkplatz und Feld (2 MG-Nester -> 2/20)
  await tab(ma, "bBld");
  for (let i = 0; i < 2; i++) await ma.locator("#shop [data-a*='\"t\":\"mg\"']").first().click();
  await until(ma, () => window.hexfront.view.base.filter((u) => u.t === "mg").length === 2);
  assert.match(await text(ma, "#army"), /Fahrzeuge\s*2\s*\/\s*20/, "Fahrzeug-Zaehler 2/20 in der Bestandsleiste");
  step(`Abnahme Menue: ${priced.length} Karten Preis = Abbuchung und Rueckgaengig (${priced.join(", ")}), BASIS ohne Bewaffnen, keine Einnahmen im Tablet, Platzier-Streifen, Zaehler`);

  assert.deepEqual(errors, []);
  step("Keine Konsolenfehler");
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
}
