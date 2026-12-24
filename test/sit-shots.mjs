// sit-shots.mjs - looks at the situation cards, the instant order, the veterans and the crate of Classic in the running game (public/situation.js, public/probe-army.js).
// The clock of the cards and the crate is set forward in this browser, so that a part takes well under a minute; the rules stay the ones of the game.
//   EXE=<chrome> BASE_URL=http://127.0.0.1:8797 OUT=<folder> PART=cards|army|rare|end node test/sit-shots.mjs   (the parts may run at the same time)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const E = process.env, BASE = E.BASE_URL ?? "http://127.0.0.1:8797", OUT = E.OUT ?? "test-results/sit", PART = E.PART ?? "cards"; mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ ...(E.EXE ? { executablePath: E.EXE } : { channel: "msedge" }), args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: Number(E.W ?? 1600), height: Number(E.H ?? 900) } });
await ctx.addInitScript((l) => { localStorage.setItem("wf_name", "Ada"); localStorage.setItem("wf_lang", l); }, E.L ?? "de");
const p = await ctx.newPage(); p.on("crash", () => console.log("ABSTURZ")); p.on("pageerror", (e) => console.log("pageerror", e.message, (e.stack ?? "").split("\n")[1])); p.on("console", (m) => m.type() === "error" && console.log("console", m.text().slice(0, 300)));
const shot = async (n) => { await p.screenshot({ path: `${OUT}/${n}.jpg`, type: "jpeg", quality: 88 }); console.log("Bild", n, JSON.stringify(await p.evaluate(() => { const b = __hf.B(); return [b?.tick, b?.town.map(Math.round), b?.sit?.open?.cards, b?.sit?.shown?.keys, b?.drop?.key]; }))); };
const until = (f, ms = 45000) => p.waitForFunction(f, null, { timeout: ms, polling: 50 }).then(() => true, () => { console.log("nicht erreicht:", String(f).slice(0, 90)); return false; });
const press = (sel) => p.evaluate((s) => document.querySelector(s)?.click(), sel);
await p.goto(BASE + "/api/auth/fake?name=Ada"); await p.goto(BASE + "/?start&debug"); await p.waitForSelector("#start"); await p.waitForTimeout(1000);
await p.evaluate(async (part) => { const cards = part === "cards";
  const { SIT } = await import("/situation.js"), { PROBE } = await import("/probe.js"), { VET } = await import("/probe-army.js");
  if (cards) SIT.at = [25, 485, 845]; else { VET.kills = 1; PROBE.drop.first = part === "rare" ? 3 : 1; PROBE.drop.warn = 35; PROBE.acts[1].from = 1.6; }
}, PART);
await p.click("#start [data-go=bot]"); await p.click("#start [data-game=classic]"); await p.evaluate((l) => document.querySelector(`#start [data-level="${l}"]`).click(), E.LEVEL ?? "easy");
await until(() => window.__hf?.B()?.tick > 60, 90000);
for (let i = 0; i < 4; i++) await press("#cheat");
const cards = p.locator("#hotbar .hb-card[data-card]");
for (const i of [0, 0, 1, 1]) { await cards.nth(i).click(); await p.waitForTimeout(60); }
if (PART === "cards") {
  await p.keyboard.down("Control"); await cards.nth(1).click(); await cards.nth(3).click(); await cards.nth(0).hover(); await p.waitForTimeout(300); await shot("2-sofortbefehl"); await p.keyboard.up("Control"); await p.mouse.move(800, 560); await p.waitForTimeout(250); await shot("3-bestellt");
  await until(() => __hf.B().sit.open); await p.waitForTimeout(90); await shot("4a-kommt"); await p.waitForTimeout(500); await shot("4-lagekarten");
  await p.locator("#sitpick .sk").nth(0).hover(); await p.waitForTimeout(300); await shot("5-lagekarte-wort"); await p.locator("#sitpick .sk").nth(0).click(); await p.mouse.move(800, 620); await p.waitForTimeout(450); await shot("6-gewaehlt"); console.log(await p.evaluate(() => JSON.stringify([[...document.querySelectorAll("#sitpick .sk-row, #sitpick .sk")].map((e) => e.className + " " + getComputedStyle(e).opacity)])));
  await until(() => __hf.B().sit.shown); await p.waitForTimeout(650); await shot("8-aufgedeckt"); await until(() => __hf.B().tick > __hf.B().sit.shown.at + 300); await p.waitForTimeout(400); await shot("9-laeuft");
} else if (PART === "rare") { // states that a short match does not reach by itself are set by hand, for the picture only
  await until(() => __hf.B().tick > 1260); const b = (f) => p.evaluate(f);
  await b(() => { const b = __hf.B(); b.town = [40, 260]; b.sit = { ...b.sit, open: { cards: ["market", "roof", "hush"], at: b.tick, end: b.tick + 900, picks: [null, null] } }; }); await p.waitForTimeout(600); await shot("r1-neu-ziehen"); await p.locator("#sitpick .sk-new").hover(); await p.waitForTimeout(300); await shot("r2-neu-wort");
  await b(() => { const b = __hf.B(), t = b.tick; b.queue[1] = { ak: 4, gl: 2, kol: 1 }; b.sit = { ...b.sit, open: null, on: [{ post: 2, hush: t + 2400, bounty: true }, { market: t + 5000, red: 2 }] }; for (const u of b.units.filter((u) => u.born !== undefined)) u.vet = 1; }); await p.mouse.move(800, 640); await p.waitForTimeout(700); await shot("r3-laeuft");
  await b(() => { const b = __hf.B(), u = b.units.find((u) => u.vet && u.team === 0); if (u) __hf.R().focus(u.x, u.y, 2.2); }); await p.waitForTimeout(600); await shot("r4-veteranen");
  await b(async () => { const { PROBE } = await import("/probe.js"); PROBE.acts[1].from = __hf.B().tick / 3600; }); await p.waitForTimeout(900); await shot("r5-akt");
} else if (PART === "end") { // the points are set close to the goal, the end itself is the one of the game: twice, because the table scene may only be skipped from the second time on
  for (const n of [1, 2]) {
    if (n === 1) for (let i = 0; i < 2; i++) { await press("#spd"); await p.waitForTimeout(200); }
    await until(() => __hf.B()?.tick > 2500 && !__hf.B().over, 60000); await p.evaluate((n) => { const b = __hf.B(); b.town = n === 1 ? [3999.9, 3820] : [3700, 3999.9]; b.hz.own = b.hz.own.map((o, i) => (i < 12 ? n - 1 : o)); }, n);
    await until(() => __hf.SESS.ph === "over", 60000); const t0 = Date.now(); let k = 0;
    while (!(await p.$("#svAgain")) && Date.now() - t0 < 60000) { if (k === 4) await shot("e" + n + "-ablauf"); if (k++ > 5) await p.keyboard.press("Escape"); await p.waitForTimeout(700); }
    console.log("Endfenster nach", ((Date.now() - t0) / 1000).toFixed(1), "s"); await p.waitForTimeout(900); await shot("e" + n + "-ende"); await press("#svAgain");
    await p.waitForFunction(() => __hf.B()?.tick > 30 && !__hf.B().over, null, { timeout: 60000 }); console.log("Nochmal", await p.evaluate(() => JSON.stringify([__hf.SESS.factions, __hf.SESS.tactics, __hf.SESS.probe])));
  }
} else {
  await until(() => __hf.B().drop); await p.waitForTimeout(350); await p.mouse.move(800, 600); await p.waitForTimeout(150); await shot("a1-ankuendigung"); for (let i = 0; i < 2; i++) { await press("#spd"); await p.waitForTimeout(200); }
  await until(() => __hf.B().tick > __hf.B().drop?.at - 150); await p.evaluate(() => { const d = __hf.B().drop; __hf.R().focus(d.x, d.y, 1.4); }); await p.waitForTimeout(250); await shot("a2-fallschirm");
  await until(() => !__hf.B().drop || __hf.B().drop.ct >= 0, 15000); await p.waitForTimeout(200); await shot("a3-einnehmen"); await until(() => !__hf.B().drop, 15000); await p.waitForTimeout(250); await shot("a4-geholt");
  if (await until(() => __hf.B().units.some((u) => u.vet === 1 && !u.dead), 25000)) { await p.evaluate(() => { const u = __hf.B().units.find((u) => u.vet === 1 && !u.dead && u.team === 0) ?? __hf.B().units.find((u) => u.vet === 1 && !u.dead); __hf.R().focus(u.x, u.y, 2); }); await p.waitForTimeout(700); await shot("a5-veteran"); }
  await until(() => __hf.B().tick >= 5760); await p.waitForTimeout(500); await shot("a6-akt2");
}
await browser.close();
