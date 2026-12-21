// Server test of the rematch against a human: one click is only an offer, nobody is pulled off the end page; it starts when both asked.
// Usage: BASE_URL=http://localhost:8801 node test/rt-rematch.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801";
const WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7);
const client = (game, name) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`);
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout: " + JSON.stringify(c.last && { ph: c.last.ph, again: c.last.again })); };
  return c;
};
const g = Math.random().toString(36).slice(2, 12);
const a = client(g, "ra" + tag), b = client(g, "rb" + tag);
await a.open; await b.open;
await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
a.send({ type: "ready" }); b.send({ type: "ready" });
await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last.ph === "play");
a.send({ type: "over", winner: 0, tick: 500, stats: [{ "g.time": 30 }, { "g.time": 30 }] });
await a.until(() => a.last.ph === "over");
b.send({ type: "over", winner: 0, tick: 500, stats: [{ "g.time": 30 }, { "g.time": 30 }] });
await new Promise((r) => setTimeout(r, 500));

a.send({ type: "restart" });
await b.until(() => b.last.again?.[a.seat] === true);
await new Promise((r) => setTimeout(r, 600));
assert.equal(b.last.ph, "over", "the other player stays on the end page");
assert.equal(a.last.ph, "over", "the offering player stays too");
console.log("✓ ein Klick ist nur ein Angebot: beide bleiben auf der Auswertung");

a.send({ type: "restart", cancel: true });
await b.until(() => b.last.again?.[a.seat] === false);
console.log("✓ das Angebot laesst sich zurueckziehen");

a.send({ type: "restart" });
await b.until(() => b.last.again?.[a.seat] === true);
b.send({ type: "restart" });
await a.until(() => a.last.ph === "pick");
await b.until(() => b.last.ph === "pick");
assert.deepEqual(b.last.again, [false, false]);
await passLoading(a, b);
console.log("✓ stimmen beide zu, geht es in die Fraktionswahl");

// a rematch offer of someone who leaves is gone
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last.ph === "play");
a.send({ type: "over", winner: 1, tick: 500, stats: [{ "g.time": 30 }, { "g.time": 30 }] });
await a.until(() => a.last.ph === "over");
a.send({ type: "restart" });
await b.until(() => b.last.again?.[a.seat] === true);
a.ws.close();
await b.until(() => b.last.again?.[a.seat] === false && b.last.online?.[a.seat] === false);
console.log("✓ verlaesst der Anbieter den Raum, verschwindet sein Angebot");
process.exit(0);
