// game-check.mjs - the models in the REAL game (bot match): units in the field, selection, the follow view, corpses, wrecks, the own base.
// Needs the running dev server.   node test/game-check.mjs <dir>      Env: BASE_URL, LEVEL (easy|medium|hard), SECS (length of the fight, default 150)
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8811", OUT = process.argv[2] ?? "test-results/game-check", SECS = +(process.env.SECS ?? 150);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ locale: "de-DE", viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Ben"); localStorage.setItem("wf_lang", "de"); localStorage.setItem("wf_mute", "1"); });
const p = await ctx.newPage(), log = [];
p.on("pageerror", (e) => log.push("pageerror " + e.message));
p.on("console", (m) => { if (m.type() === "error") log.push("console " + m.text().slice(0, 200)); });
const FAC = process.env.FACTION; // aegis | cartel | krasny | freedom; without it the automated browser takes the first
await p.goto(BASE + "/?start" + (FAC ? "&pick" : ""));
await p.waitForSelector("#start", { timeout: 30000 });
await p.waitForTimeout(1200);
await p.click('#start [data-go="bot"]'); await p.click('#start [data-game="classic"]'); await p.click(`#start [data-level="${process.env.LEVEL ?? "hard"}"]`);
if (FAC) {
  await p.click("#vsGo", { timeout: 60000 }); // with ?pick the lobby waits for "ready"
  await p.click(`#pick [data-fac="${FAC}"]`, { timeout: 60000 });
  const tac = await p.waitForSelector("[data-tac]", { timeout: 20000 }).catch(() => null); // the two tactics cards, where the match asks for them
  if (tac) { const t = await p.$$("[data-tac]"); await t[0].click(); await t[1].click(); await p.click(".tp-ok").catch(() => {}); }
}
await p.waitForSelector("#hotbar .hb-card", { timeout: 90000, state: "attached" });
await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 60000 });
const shot = async (n) => { await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${n}.jpg`, quality: 85 }); };
const buy = async () => { for (const c of await p.$$("#hotbar .hb-card[data-card]:not(.hb-off)")) if (await c.isVisible()) await c.click({ timeout: 1500 }).catch(() => {}); };
const info = () => p.evaluate(() => {
  const h = window.hexfront, b = h.session.b, me = h.seat ?? 0, n = {};
  for (const u of b.units) if (!u.dead) { const k = (u.team === me ? "own " : "foe ") + (u.w || u.t); n[k] = (n[k] || 0) + 1; }
  return { tick: b.tick, me, units: n, corpses: window.__hf3d?.corpses?.size, wrecks: (b.wrecks || []).length };
});
await shot("1-start");
// units are ordered through the test handle (the tier menu opens fly-outs); the test money button pays for one of every kind
for (let i = 0; i < 6; i++) await p.click("#cheat").catch(() => {});
// GIVE=1: the test order "give" (the same one the money button uses) also fills oil and scrap, so aircraft fly and the Rebels can pay their scrap units
if (process.env.GIVE) await p.evaluate(() => { const me = window.hexfront.seat ?? 0; for (const res of ["oil", "scrap", "chips"]) window.hexfront.order({ type: "give", res, amount: 20000, to: me }); });
await p.waitForTimeout(1500);
const ordered = await p.evaluate(async (want) => {
  const { UNIT_CARDS } = await import("/rt-cards.js"), ok = [];
  for (const key of want ? want.split(",") : UNIT_CARDS) { if (window.hexfront.order({ type: "queue", key, d: 1 })) ok.push(key); await new Promise((r) => setTimeout(r, 150)); }
  return ok;
}, process.env.KEYS ?? "");
console.log("ordered", ordered.join(" "));
for (let t = 0; t < SECS; t += 10) { await buy(); await p.waitForTimeout(10000); }
console.log(JSON.stringify(await info()));
await shot("2-field");
// selection and follow view: the foremost own soldier and the foremost own vehicle
const pickIds = await p.evaluate(() => {
  const h = window.hexfront, b = h.session.b, me = h.seat ?? 0;
  const own = b.units.filter((u) => u.team === me && !u.dead && !u.home && !u.ghost && u.born !== undefined);
  const front = (l) => l.sort((a, c) => (me ? a.x - c.x : c.x - a.x))[0];
  const s = front(own.filter((u) => u.w)), v = front(own.filter((u) => !u.w));
  return [s && [s.id, s.w], v && [v.id, v.t]].filter(Boolean);
});
for (const [id, key] of pickIds) {
  await p.evaluate((i) => window.hexfront.pick(i), id); await shot(`3-pick-${key}`);
  await p.evaluate((i) => window.hexfront.follow(i), id); await p.waitForTimeout(2500); await shot(`4-follow-${key}-a`); await p.waitForTimeout(1500); await shot(`4-follow-${key}-b`);
  await p.evaluate(() => window.hexfront.follow(null)); await p.waitForTimeout(1200);
}
// zoom into the middle of the fight
const zoomAt = async (x, y, n) => { await p.mouse.move(x, y); for (let i = 0; i < n; i++) { await p.mouse.wheel(0, -240); await p.waitForTimeout(120); } await p.waitForTimeout(1500); };
const mid = await p.evaluate(() => {
  const h = window.hexfront, b = h.session.b, l = b.units.filter((u) => !u.dead && !u.home && u.born !== undefined);
  if (!l.length) return [800, 450];
  const x = l.reduce((a, u) => a + u.x, 0) / l.length, y = l.reduce((a, u) => a + u.y, 0) / l.length;
  return [x, y];
});
// the wheel zooms towards the pointer: aim again at the same field point before every step
for (let i = 0; i < 9; i++) {
  const s = await p.evaluate(([x, y]) => window.hexfront.screen(x, y), mid);
  await p.mouse.move(Math.min(1500, Math.max(100, s[0])), Math.min(800, Math.max(100, s[1]))); await p.mouse.wheel(0, -240); await p.waitForTimeout(350);
  if (i === 4) await shot("5-fight-near");
}
await shot("6-fight-close"); await p.waitForTimeout(1500); await shot("6-fight-close-b");
// corpses and wrecks from close by. A body lies only 30 s, so the script watches (LIE_SECS, default 60) and goes there the moment one appears.
const lying = [], seenKind = new Set();
for (let i = 0, n = Number(process.env.LIE_SECS ?? 60) / 2; i < n && lying.length < 6; i++) {
  const found = await p.evaluate((seen) => {
    const h = window.__hf3d, out = [];
    if (!seen.includes("corpse")) { const c = [...(h?.corpses?.keys() ?? [])].filter((q) => q && q.x !== undefined).pop(); if (c) out.push(["corpse", c.x, c.y]); }
    for (const w of h?.decals?.keys() ?? []) if (w && w.kind && !seen.includes("wreck-" + w.kind) && !out.some((o) => o[0] === "wreck-" + w.kind)) out.push(["wreck-" + w.kind, w.x, w.y]);
    return out.slice(0, 2);
  }, [...seenKind]);
  for (const [name, x, y] of found) {
    seenKind.add(name); lying.push([name]);
    await p.evaluate(([a, b]) => window.__hf3d.R.focus(a, b, 14), [x, y]); // the nearest zoom of the game, centred on the place
    await p.waitForTimeout(900); await shot("7-" + name);
  }
  if (!found.length) await p.waitForTimeout(2000);
}
console.log("lying", lying.map((l) => l[0]).join(" ") || "none");
// BASEROW=1: the own barracks row from close by, five places along it (own side = the lower x of the field for team 0)
if (process.env.BASEROW) for (const [i, off] of [-1900, -950, 0, 950, 1900].entries()) {
  await p.evaluate((o) => window.__hf3d.R.focus(170, 5064 / 2 + o, 11), off);
  await p.waitForTimeout(1800); await shot("8-baserow-" + i);
}
console.log(JSON.stringify(await info()), log.length ? [...new Set(log)].join("\n") : "errors none");
await browser.close();
