// Smoke test of the real-time relay room against a running dev server: two players join, order, the log reaches both, the match ends and restarts.
// Usage: BASE_URL=http://localhost:8799 node test/rt-room.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const BASE = (process.env.BASE_URL ?? "http://localhost:8799").replace(/^http/, "ws");
const id = () => Math.random().toString(36).slice(2, 12);
function client(game, name) {
  const ws = new WebSocket(`${BASE}/api/games/${game}/ws`);
  const c = { ws, acts: [], errors: [], seat: null, last: null };
  c.ready = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === "joined") c.seat = m.seat;
    else if (m.type === "state") c.last = m.state;
    else if (m.type === "act") { c.acts.push(m.entry); c.last.log.push(m.entry); }
    else if (m.type === "error") c.errors.push(m.code);
  };
  c.send = (a) => ws.send(JSON.stringify(a));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout: " + f); };
  return c;
}
const steps = [];
const step = (s) => { steps.push(s); console.log("✓ " + s); };

const g = id();
const a = client(g, "Ana"), b = client(g, "Bo");
await a.ready; await b.ready;
await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
assert.equal(a.last.ph, "lobby", "beide da, aber noch kein Start ohne Bereit");
a.send({ type: "ready" });
await a.until(() => a.last?.ready?.[a.seat] === true);
assert.equal(a.last.ph, "lobby", "einer bereit reicht nicht");
b.send({ type: "ready" });
await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last?.ph === "play" && b.last?.ph === "play");
assert.notEqual(a.seat, b.seat);
assert.equal(a.last.seed, b.last.seed);
step("zwei Spieler, Match startet mit Countdown (phase play, gleicher Startwert)");

a.send({ type: "action", action: { type: "queue", key: "ak", d: 1 } });
await a.until(() => a.acts.length === 1 && b.acts.length === 1);
assert.equal(b.acts[0].team, a.seat);
assert.ok(b.acts[0].tick >= 30, "Tick = Serveruhr + Vorlauf");
step("Bestellung eines Spielers kommt beim anderen an, Team = Sitz, Tick = Serveruhr + Vorlauf");

a.send({ type: "action", action: { type: "queue", key: "ak", d: 5 } });
await a.until(() => a.errors.includes("bad"));
step("ungueltige Aktion wird mit Fehlercode abgelehnt");

a.send({ type: "action", action: { type: "fort", key: "mg", x: 100.4, y: 100 } });
await a.until(() => a.acts.length >= 2);
assert.equal(a.acts[1].a.x, 100);
step("Befestigung wird mit gerundeten Koordinaten weitergegeben (die Regelpruefung machen die Browser)");

a.send({ type: "action", action: { type: "queue", key: "ak", d: 1 }, as: 1 - a.seat });
await a.until(() => a.errors.filter((c) => c === "bad").length >= 2);
step("Sitz des Gegners ohne Bot darf nicht gespielt werden");

await new Promise((r) => setTimeout(r, Math.max(0, a.last.startAt - a.last.now + 200)));
const start0 = a.last.startAt;
b.send({ type: "pause" });
await a.until(() => a.last.pausedAt > 0 && b.last.pausedAt > 0 && a.last.pauseMax === 30000);
a.send({ type: "action", action: { type: "queue", key: "ak", d: 1 } });
await a.until(() => a.errors.includes("paused"));
await new Promise((r) => setTimeout(r, 600));
a.send({ type: "resume" });
await a.until(() => a.last.pausedAt === 0 && b.last.pausedAt === 0);
assert.ok(a.last.startAt - start0 >= 500, "start moved on by the pause");
step("P pausiert fuer beide (Befehle abgelehnt), Weiter verschiebt den Start um die Pause");

b.send({ type: "over", winner: 1, tick: 999 });
await a.until(() => a.last.ph === "over" && b.last.ph === "over");
assert.equal(a.last.winner, 1);
step("Siegmeldung eines Browsers beendet das Match bei beiden");

a.send({ type: "restart" }); b.send({ type: "restart" });
await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last.ph === "play" && a.last.log.length === 0);
step("Nochmal: neues Match mit denselben Spielern, Log leer");
a.ws.close(); b.ws.close();

// bot match: the human plays the bot's seat
const g2 = id();
const p = client(g2, "Solo");
await p.ready;
await p.until(() => p.seat !== null);
p.send({ type: "bot", level: "easy", lang: "de" });
await p.until(() => p.last?.players?.every?.(Boolean) || p.last?.ph === "lobby");
p.send({ type: "ready" });
await passLoading(p);
p.send({ type: "faction", faction: "aegis" });
await passTactics(p);
await p.until(() => p.last?.ph === "play");
const botSeat = 1 - p.seat;
p.send({ type: "action", action: { type: "queue", key: "ak", d: 1 }, as: botSeat });
await p.until(() => p.acts.length === 1);
assert.equal(p.acts[0].team, botSeat);
step("Bot-Match: der Mensch spielt den Bot-Sitz, die Aktion traegt das Team des Bots");
p.ws.close();
console.log(`\n${steps.length} Schritte ok`);
process.exit(0);
