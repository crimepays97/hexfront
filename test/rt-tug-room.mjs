// "Tauziehen" one against one in the relay room against a running dev server (docs/packages/tauziehen-pvp.md P2).
// Usage: BASE_URL=http://127.0.0.1:8821 node test/rt-tug-room.mjs   (wrangler dev with --var STAGING:1; its sign-in wall needs
// --var DISCORD_FAKE:1 --var SESSION_SECRET:x --var ADMIN_UIDS:fake:ada,fake:bo)
import assert from "node:assert/strict";
import { startTug } from "./rt-helpers.mjs";
import { TUG_LOADOUT } from "../public/tug-cards.js";
const HTTP = process.env.BASE_URL ?? "http://127.0.0.1:8821", BASE = HTTP.replace(/^http/, "ws");
const id = () => Math.random().toString(36).slice(2, 12);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cookie = {};
for (const n of ["Ada", "Bo"]) cookie[n] = (await fetch(`${HTTP}/api/auth/fake?name=${n}`, { redirect: "manual" })).headers.get("set-cookie")?.split(";")[0] ?? "";
const open = [];
function client(game, name, extra = {}) {
  const ws = new WebSocket(`${BASE}/api/games/${game}/ws`, { headers: { Cookie: cookie[name] ?? cookie.Ada } });
  const c = { ws, acts: [], errors: [], resyncs: 0, seat: undefined, joined: null, last: null };
  c.ready = new Promise((res, rej) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name, tug: true, cards: TUG_LOADOUT, ...extra })); res(); }; ws.onerror = () => rej(new Error("no connection")); });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === "joined") { c.seat = m.seat; c.joined = m; }
    else if (m.type === "state") c.last = m.state;
    else if (m.type === "act") { c.acts.push(m.entry); c.last.log.push(m.entry); }
    else if (m.type === "resync") c.resyncs++;
    else if (m.type === "error") c.errors.push(m.code);
  };
  c.send = (a) => ws.send(JSON.stringify(a));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await sleep(30); } throw new Error("timeout: " + f); };
  open.push(c);
  return c;
}
async function pair(extraB) {
  const g = id(), a = client(g, "Ada");
  await a.ready; await a.until(() => a.seat === 0 && a.last);
  const b = client(g, "Bo", extraB);
  await b.ready; await b.until(() => b.seat === 1 && b.last);
  return { g, a, b };
}
let steps = 0;
const step = (s) => { steps++; console.log("✓ " + s); };
const queue = { type: "action", action: { type: "queue", key: "uzi", d: 1 } };
const sum = (c, tick, hash, v = 1, n = 0) => c.send({ type: "sum", tick, hash, n, v });
const rematch = async (a, b) => {
  a.send({ type: "restart" }); b.send({ type: "restart" });
  await a.until(() => a.last.ph === "pick" && b.last?.ph === "pick");
  a.send({ type: "loaded" }); b.send({ type: "loaded" });
  await a.until(() => a.last.ph === "play" && b.last.ph === "play");
};

const { g, a, b } = await pair();
assert.equal(a.joined.tug, true);
assert.deepEqual(a.last.tug, { v2: true, loadouts: [null, null] });
const noCards = client(g, "Cy", { cards: TUG_LOADOUT.slice(1) });
await noCards.ready; await noCards.until(() => noCards.joined);
assert.equal(noCards.seat, null);
assert.equal(noCards.joined.tug, true);
a.send({ type: "ready" }); b.send({ type: "ready" });
await a.until(() => a.last.ph === "pick" && a.last.loading);
assert.deepEqual(a.last.tug.loadouts, [null, null]);
a.send({ type: "loaded" }); b.send({ type: "loaded" });
await a.until(() => a.last.ph === "play" && b.last.ph === "play");
assert.deepEqual(a.last.tug.loadouts, [TUG_LOADOUT, TUG_LOADOUT]);
assert.deepEqual(a.last.factions, [null, null]);
assert.deepEqual(a.last.tactics, [null, null]);
assert.equal(a.last.probe, false);
assert.equal(a.last.alt, false);
assert.equal(a.last.draw, false);
assert.equal(a.last.unrated, false);
step("Start ohne Fraktionen: joined.tug, Karten erst ab Spielphase, ohne Karten kein Sitz");

a.send(queue); b.send({ type: "action", action: { type: "tierup" } });
await a.until(() => a.acts.length === 2 && b.acts.length === 2);
for (const action of [{ type: "spawn", y: 1 }, { type: "give", res: "money", amount: 1, to: 0 }]) a.send({ type: "action", action });
a.send({ ...queue, as: 1 });
for (const type of ["pause", "speed", "bot"]) a.send({ type, v: 2, level: "easy" });
await a.until(() => a.errors.length === 6);
assert.equal(b.acts.length, 2);
step("Befehle kommen an; gesperrte Arten, fremder Sitz, Pause, Tempo, Bot abgelehnt");

await sleep(1100);
for (let i = 0; i < 12; i++) a.send(queue);
await a.until(() => a.errors.length === 10);
b.send(queue);
await b.until(() => b.acts.filter((e) => e.team === 1).length === 2);
assert.equal(b.acts.filter((e) => e.team === 0).length, 9);
step("Grenze 8 je Sekunde und Sitz");

sum(a, 600, 111); sum(b, 600, 111); await sleep(300);
assert.equal(a.resyncs + b.resyncs, 0);
sum(a, 1200, 111); sum(b, 1200, 222, 1, 3); await sleep(300); // other number of log entries: not compared
assert.equal(a.resyncs, 0);
sum(a, 1800, 111); sum(b, 1800, 222);
await a.until(() => a.resyncs === 1 && b.resyncs === 1);
assert.equal(a.last.unrated, false);
step("gleiche Summe still, abweichende Summe einmal: resync an beide, noch gewertet");

sum(a, 1800, 5); sum(b, 1800, 6);
await a.until(() => a.last.unrated === true && b.last.unrated === true);
assert.equal(a.last.unratedWhy, "diverged");
assert.equal(a.resyncs, 1);
step("zweite Abweichung: nicht gewertet (diverged)");

a.send({ type: "over", winner: 0, tick: 100 });
await a.until(() => a.last.ph === "over" && b.last.ph === "over");
assert.equal(b.last.unratedWhy, "diverged");
a.send({ type: "restart" });
await b.until(() => b.last.again[0]);
assert.equal(b.last.ph, "over");
await rematch(a, b);
assert.equal(a.last.log.length, 0);
assert.equal(a.last.unrated, false);
assert.equal(a.last.unratedWhy, null);
assert.deepEqual(a.last.tug.loadouts, [TUG_LOADOUT, TUG_LOADOUT]);
step("Revanche braucht beide; Wertung und Summen zurück, Karten bleiben");

sum(a, 600, 1, 1); sum(b, 600, 1, 2);
await a.until(() => a.last.unrated === true);
assert.equal(a.last.unratedWhy, "version");
assert.equal(a.resyncs, 1);
step("verschiedene Versionen: sofort nicht gewertet");

b.ws.close();
await a.until(() => a.last.online[1] === false);
const b2 = client(g, "Bo", { token: b.joined.token });
await b2.ready; await b2.until(() => b2.seat === 1 && b2.last?.ph === "play");
assert.deepEqual(b2.last.tug.loadouts, [TUG_LOADOUT, TUG_LOADOUT]);
step("Wiedereinstieg mit Token: gleicher Sitz, Stand mit Karten");

b2.send({ type: "resign" });
await a.until(() => a.last.ph === "over");
assert.equal(a.last.winner, 0);
assert.equal(a.last.forfeit, true);
step("Aufgeben: Sieger ist der Gegner");

await rematch(a, b2);
for (const [first, second] of [[a, b2], [b2, a]]) {
  first.send({ type: "over", draw: true, tick: 100 });
  await a.until(() => a.last.ph === "over" && b2.last.ph === "over");
  second.send({ type: "over", draw: true, tick: 100 });
  await sleep(200);
  assert.equal(a.last.draw, true);
  assert.equal(a.last.winner, null);
  await rematch(a, b2);
  assert.equal(a.last.draw, false);
}
step("Unentschieden in beiden Reihenfolgen");

for (const c of open) c.ws.close();
console.log(`\n${steps} Schritte ok`);
process.exit(0);
