// tug-ui.mjs - the controls of "Tauziehen" by clicks only (headless Edge). Needs the running dev server with DISCORD_FAKE (cheats).
//   BASE_URL=http://127.0.0.1:8815 OUT=test-results/tug-ui node test/tug-ui.mjs
// Then the match of two by invite link: two windows, seat 0 and seat 1 (SIZES for one player, PVP_SIZES for two; ONLY=pvp skips the first part).
// With --var STAGING:1 the server also needs DISCORD_FAKE:1, SESSION_SECRET and ADMIN_UIDS:fake:ada,fake:bob.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8815", OUT = process.env.OUT ?? "test-results/tug-ui";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const errors = [];
const check = (ok, what) => { if (!ok) errors.push(what); };
for (const size of process.env.ONLY === "pvp" ? [] : (process.env.SIZES ?? "1600x900,1366x768,844x390").split(",")) {
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ locale: "de-DE", viewport: { width, height } });
  await ctx.addInitScript(() => { localStorage.setItem("wf_name", "Test"); localStorage.setItem("wf_lang", "de"); localStorage.removeItem("wf_tug"); });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${size} ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${size} console ${m.text()}`); });
  const shot = async (name) => { await p.screenshot({ path: `${OUT}/${size}-${name}.png` }); console.log("shot", size, name); };
  const game = () => p.evaluate(() => { const b = window.__tug.M.b; return { money: b.money[0], queue: b.queue[0], workers: b.workers[0], tier: b.tug.tier[0], forts: Object.keys(b.tug.forts[0]), tick: b.tick }; });
  const click = async (sel, options) => { await p.click(sel, options); await p.waitForTimeout(250); };
  await p.goto(BASE + "/api/auth/fake?name=Ada");
  await p.goto(BASE + "/?start");
  await p.waitForSelector('#start[data-test="1"]', { timeout: 30000, state: "attached" });
  await p.waitForTimeout(2500);
  await click('#start [data-go="bot"]');
  const tiles = await p.$$eval("#start .st-gm b", (l) => l.map((b) => b.textContent));
  check(tiles.join("|") === "Classic|Tauziehen|Endless Spawn 20s|Operation", `${size} tiles ${tiles}`);
  await shot("01-menu");
  await click('#start [data-game="tug"]');
  await p.waitForSelector('#tug [data-lo="go"]');
  await shot("02-loadout");
  await click('#tug [data-pick="ak"]');
  check(await p.isDisabled('#tug [data-lo="go"]'), `${size} start open with 10 cards`);
  await click('#tug [data-pick="ak"]');
  await click('#tug [data-lo="go"]');
  await p.waitForTimeout(5000);
  await shot("03-start");
  await click('#tug [data-buy="uzi"]');
  await click('#tug [data-buy="ak"]');
  check((await game()).queue.uzi === 1, `${size} order`);
  await click('#tug [data-less="uzi"]');
  check(!(await game()).queue.uzi, `${size} minus button`);
  await click('#tug [data-buy="ak"]', { button: "right" });
  check(!(await game()).queue.ak, `${size} right click`);
  await click('#tug [data-buy="snp"]', { force: true }); // aria-disabled: a player can still tap it and reads why
  check(!(await game()).queue.snp, `${size} locked tier was ordered`);
  await p.evaluate(() => { const b = window.__tug.M.b, own = b.units.find((u) => u.id === b.tug.hq[0]); own.hp = own.mh = 1e9; window.__tug.skip(60); b.money[0] = 300; }); // the house holds: an idle player would lose before the end of the script
  await click("#tug .tg-worker");
  await click('#tug [data-tier="2"] .tg-unlock');
  await click('#tug [data-fort="mg"]');
  check((await game()).forts.length === 0, `${size} first tap built`);
  await shot("04-range");
  await click('#tug [data-fort="mg"]');
  await p.evaluate(() => window.__tug.skip(60));
  await click('#tug [data-buy="snp"]');
  await click('#tug [data-buy="ak"]');
  let g = await game();
  check(g.workers === 1 && g.tier === 2 && g.forts.includes("mg") && g.queue.snp === 1, `${size} actions ${JSON.stringify(g)}`);
  await p.evaluate(() => window.__tug.skip(45));
  await p.waitForTimeout(3000);
  await shot("05-fight");
  await p.keyboard.press("p");
  await p.waitForTimeout(400);
  const held = (await game()).tick;
  await p.waitForTimeout(600);
  check((await game()).tick === held, `${size} pause does not hold`);
  await shot("06-pause");
  await click('#tug [data-hud="on"]');
  await p.evaluate(() => window.__tug.skip(240));
  await p.waitForTimeout(2500);
  await shot("07-overtime");
  await p.evaluate(() => window.__tug.skip(600));
  await p.waitForSelector('#tug [data-hud="again"]', { timeout: 15000 });
  await shot("08-end");
  // nothing of the controls lies outside the window or over another control
  const bad = await p.evaluate(() => [...document.querySelectorAll("#tug .tg-top,#tug .tg-bottom")].map((e) => e.getBoundingClientRect()).filter((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).length);
  check(!bad, `${size} controls outside the window`);
  await click('#tug [data-hud="again"]');
  await p.waitForTimeout(1500);
  check((await game()).tick < 600, `${size} again`);
  await click('#tug [data-hud="pause"]');
  await click('#tug [data-hud="give"]');
  await click('#tug [data-hud="give"]');
  await click('#tug [data-hud="menu"]');
  check(!(await p.$("#tug")), `${size} back to the menu`);
  await ctx.close();
}
// ----- two against each other -----
for (const size of (process.env.PVP_SIZES ?? "1600x900,1280x720,390x844").split(",")) {
  const [width, height] = size.split("x").map(Number), sums = [new Map(), new Map()];
  let resyncs = 0;
  const open = async (seat) => {
    const ctx = await browser.newContext({ locale: "de-DE", viewport: { width, height } });
    await ctx.addInitScript((n) => { localStorage.setItem("wf_name", n); localStorage.setItem("wf_lang", "de"); localStorage.removeItem("wf_tug"); }, seat ? "Bob" : "Ada");
    const p = await ctx.newPage(), tag = `${size} seat${seat}`;
    p.on("pageerror", (e) => errors.push(`${tag} ${e.message}`));
    p.on("console", (m) => { if (m.type() === "error") errors.push(`${tag} console ${m.text()}`); });
    p.on("websocket", (ws) => {
      ws.on("framesent", (f) => { const m = JSON.parse(f.payload); if (m.type === "sum") sums[seat].set(m.tick, `${m.hash}/${m.n}`); });
      ws.on("framereceived", (f) => { if (String(f.payload).startsWith('{"type":"resync"')) resyncs++; });
    });
    await p.goto(`${BASE}/api/auth/fake?name=${seat ? "Bob" : "Ada"}`);
    return { ctx, p };
  };
  const a = await open(0), c = await open(1), A = a.p, B = c.p;
  const shot = async (name) => { for (const [i, p] of [A, B].entries()) await p.screenshot({ path: `${OUT}/pvp-${size}-seat${i}-${name}.png` }); console.log("shot pvp", size, name); };
  const read = (p) => p.evaluate(() => { const M = window.__tug?.M, b = M?.b; return b ? { seat: M.seat, ph: M.session.ph, tick: b.tick, queue: b.queue[M.seat], over: !!M.f.over, winner: M.f.over?.winner } : null; });
  const playing = (p) => p.waitForFunction(() => { const M = window.__tug?.M; return M?.session.ph === "play" && M.b && M.b.tick > 30; }, null, { timeout: 90000 });
  const both = async (fn) => { await fn(A); await fn(B); };
  const click = async (p, sel, options) => { await p.click(sel, options); await p.waitForTimeout(300); };
  const both2 = async (fn) => [await fn(A), await fn(B)];

  await A.goto(BASE + "/?start");
  await A.waitForSelector('#start[data-test="1"]', { timeout: 30000, state: "attached" });
  await A.waitForTimeout(2500);
  await click(A, '#start [data-go="match"]');
  await click(A, '#start [data-game="tug"]');
  await A.screenshot({ path: `${OUT}/pvp-${size}-invite-menu.png` });
  await click(A, '#start [data-mode="tug"]');
  await A.waitForSelector("#tug .tg-link", { timeout: 30000 });
  const link = await A.inputValue("#tug .tg-link");
  check(/\?m=tug#[a-z0-9]{6,32}$/.test(link), `${size} link ${link}`);
  await A.screenshot({ path: `${OUT}/pvp-${size}-seat0-waiting.png` });
  await B.goto(link);
  await both((p) => click(p, '#tug [data-net="ready"]'));
  await both(playing);
  check((await read(A))?.seat === 0 && (await read(B))?.seat === 1, `${size} seats`);
  // the draft (an automated browser takes the first card at once): 16 cards each, none shared, two strikes each
  const decks = await A.evaluate(() => ({ lo: window.__tug.M.b.tug.lo, s: window.__tug.M.b.tug.strikes }));
  check(decks.lo.every((l) => l.length === 16) && !decks.lo[0].some((k) => decks.lo[1].includes(k)), `${size} decks ${JSON.stringify(decks.lo)}`);
  check(decks.s?.flat().length === 4 && new Set(decks.s.flat()).size === 4, `${size} strikes ${JSON.stringify(decks.s)}`);
  check(!(await A.$('#tug [data-hud="pause"]')) && !(await B.$('#tug [data-hud="pause"]')), `${size} pause button online`);
  const first = await both2((p) => p.evaluate(() => document.querySelector('#tug .tg-tier[data-tier="1"] [data-buy]').dataset.buy));
  await click(A, `#tug [data-buy="${first[0]}"]`);
  await click(B, `#tug [data-buy="${first[1]}"]`);
  await A.keyboard.press("p");
  await A.waitForTimeout(1500);
  check((await read(A)).queue[first[0]] === 1 && (await read(B)).queue[first[1]] === 1, `${size} orders`);
  await A.waitForTimeout(25000);
  await shot("fight");
  // a tactical strike: the key, the ring under the pointer, a click on the lane (the money is given to both browsers only for the picture, so no check sum yet)
  await A.waitForFunction(() => window.__tug.M.b.money[0] >= 300, null, { timeout: 90000 });
  await A.keyboard.press("x");
  await A.mouse.move(width / 2, height * 0.45);
  await A.waitForTimeout(600);
  await A.screenshot({ path: `${OUT}/pvp-${size}-seat0-aim.png` });
  await A.mouse.down(); await A.mouse.up();
  await A.waitForTimeout(1500);
  await shot("strike");
  check(await A.evaluate(() => Object.keys(window.__tug.M.b.tug.blastAt[0]).length === 1), `${size} strike ordered`);
  // seat 1 goes to the background: no pictures, its own timer goes on
  await B.evaluate(() => { const raf = window.requestAnimationFrame.bind(window), held = []; window.__show = () => { window.requestAnimationFrame = raf; delete document.hidden; for (const f of held) raf(f); }; window.requestAnimationFrame = (f) => held.push(f); Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); });
  const before = (await read(B)).tick;
  await click(A, `#tug [data-buy="${first[0]}"]`);
  await A.waitForTimeout(12000);
  check((await read(B)).tick > before + 600, `${size} hidden window stands still (${before} -> ${(await read(B)).tick})`);
  await B.evaluate(() => window.__show());
  // seat 1 reloads and goes on
  await B.reload();
  await playing(B); // straight back into the match, without choosing cards again
  await B.waitForTimeout(6000);
  const [x, y] = [await read(A), await read(B)];
  check(y.seat === 1 && Math.abs(x.tick - y.tick) < 120 && y.queue[first[1]] === 1, `${size} after the reload ${JSON.stringify([x, y])}`);
  await A.waitForTimeout(12000);
  await shot("later");
  const common = [...sums[0].keys()].filter((t) => sums[1].has(t));
  const differ = common.filter((t) => sums[0].get(t) !== sums[1].get(t));
  console.log("sums", size, "compared", common.length, "different", differ.length, "resyncs", resyncs);
  check(common.length >= 2 && !differ.length && !resyncs, `${size} check sums`);
  await click(B, '#tug [data-hud="quit"]');
  await click(B, '#tug [data-hud="give"]');
  await click(B, '#tug [data-hud="give"]');
  await both((p) => p.waitForSelector('#tug [data-hud="again"]', { timeout: 20000 }));
  check((await read(A)).winner === 0 && (await read(B)).winner === 0, `${size} giving up`);
  await A.waitForSelector("#tug .tg-pair:not([hidden])", { timeout: 20000 });
  await shot("end");
  const pair = await A.textContent("#tug .tg-pair");
  console.log("pair:", pair, "| moves:", await A.locator("#tug .tg-moves li").allTextContents(), "| turn:", await A.locator("#tug .tg-turn").allTextContents());
  check(/ \d+ : \d+ /.test(pair), `${size} balance ${pair}`);
  await click(A, '#tug [data-hud="again"]');
  await B.waitForSelector('#tug [data-hud="again"].tg-glow', { timeout: 10000 });
  check(/Ada will Revanche/.test(await B.textContent('#tug [data-hud="again"]')), `${size} rematch offer`);
  await B.screenshot({ path: `${OUT}/pvp-${size}-seat1-offer.png` });
  await click(B, '#tug [data-hud="again"]');
  await both(playing);
  check((await read(A)).tick < 900 && !(await read(B)).over, `${size} rematch`);
  check((await read(A)).seat === 1 && (await read(B)).seat === 0, `${size} sides not changed`);
  const mine = await A.evaluate(() => document.querySelector('#tug .tg-tier[data-tier="1"] [data-buy]').dataset.buy); // the decks of the new match are drafted anew
  await click(A, `#tug [data-buy="${mine}"]`);
  await A.waitForTimeout(2000);
  check((await read(A)).queue[mine] === 1, `${size} order after the change of sides`);
  await shot("rematch");
  await click(A, '#tug [data-hud="quit"]');
  await click(A, '#tug [data-hud="give"]');
  await click(A, '#tug [data-hud="give"]');
  await A.waitForSelector('#tug [data-hud="menu"]', { timeout: 20000 });
  await click(A, '#tug [data-hud="menu"]');
  await A.waitForTimeout(3000);
  check(!(await A.$("#tug")), `${size} back to the menu`);
  await a.ctx.close(); await c.ctx.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no errors");
if (errors.length) process.exit(1);
