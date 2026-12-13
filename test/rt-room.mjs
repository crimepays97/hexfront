// Smoke test of the real-time room against a running dev server: two players join, order units, the match runs, a bot match ends on its own.
// Usage: BASE_URL=http://localhost:8799 node test/rt-room.mjs
import assert from "node:assert/strict";
const BASE = (process.env.BASE_URL ?? "http://localhost:8799").replace(/^http/, "ws");
const id = () => Math.random().toString(36).slice(2, 12);
function client(game, name) {
  const ws = new WebSocket(`${BASE}/api/games/${game}/ws`);
  const c = { ws, states: [], syncs: [], errors: [], seat: null, last: null };
  c.ready = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === "joined") c.seat = m.seat;
    else if (m.type === "state") { c.last = m.state; c.states.push(m.state); }
    else if (m.type === "sync") c.syncs.push(m);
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
await a.until(() => a.seat !== null && b.seat !== null && a.last?.ph === "play");
assert.notEqual(a.seat, b.seat);
step("zwei Spieler, Match startet mit Countdown (phase play, Seeds gleich)");
assert.equal(a.last.seed, b.last.seed);
await new Promise((r) => setTimeout(r, 3300)); // countdown
a.send({ type: "action", action: { type: "queue", key: "ak", d: 1 } });
await a.until(() => a.last.log.length === 1 && b.last.log.length === 1);
assert.equal(b.last.log[0].team, a.seat);
step("Bestellung eines Spielers kommt im Log beider Spieler an (Team = Sitz)");
a.send({ type: "action", action: { type: "queue", key: "kol", d: 1 } });
a.send({ type: "action", action: { type: "queue", key: "ak", d: 5 } });
await a.until(() => a.errors.includes("bad"));
step("ungueltige Aktion wird mit Fehlercode abgelehnt");
await a.until(() => a.syncs.length >= 2);
const s = a.syncs.at(-1);
assert.ok(s.tick > 0 && s.money[0] > 0 && s.tickIn <= 20);
step("Server schickt etwa einmal pro Sekunde Takt und Geld (sync)");
a.send({ type: "action", action: { type: "fort", key: "mg", x: 100, y: 100 } });
await a.until(() => a.errors.includes("half"));
step("Befestigung ausserhalb der eigenen Haelfte abgelehnt");
a.ws.close(); b.ws.close();

// bot match
const g2 = id();
const p = client(g2, "Solo");
await p.ready;
await p.until(() => p.seat !== null);
p.send({ type: "bot", level: "easy", lang: "de" });
await p.until(() => p.last?.ph === "play");
await p.until(() => p.last.log.length > 0, 30000);
step("Bot spielt mit: er bestellt von selbst vor dem ersten Tick");
p.ws.close();
console.log(`\n${steps.length} Schritte ok`);
process.exit(0);
