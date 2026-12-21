// Server test of the tactic orders (`tac`, `tacnext`): accepted and relayed, bad shapes refused, spam limit 8 per second and seat.
// Usage: BASE_URL=http://localhost:8921 node test/rt-tac-room.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const BASE = (process.env.BASE_URL ?? "http://localhost:8921").replace(/^http/, "ws");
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
const ok = (n) => console.log("✓ " + n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const g = id();
const a = client(g, "Ana"), b = client(g, "Bo");
await a.ready; await b.ready;
await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
a.send({ type: "ready" }); b.send({ type: "ready" });
await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last?.ph === "play" && b.last?.ph === "play");

const act = (c, action) => c.send({ type: "action", action });
act(a, { type: "tac", ids: [9, 3, 9], mode: 2 });
act(a, { type: "tacnext", mode: 1 });
await a.until(() => a.acts.length === 2 && b.acts.length === 2);
assert.deepEqual(b.acts[0].a, { type: "tac", ids: [3, 9], mode: 2 });
assert.deepEqual(b.acts[1].a, { type: "tacnext", mode: 1 });
assert.equal(b.acts[0].team, a.seat);
ok("tac and tacnext are accepted, cleaned and relayed");

for (const bad of [{ type: "tac", ids: [], mode: 1 }, { type: "tac", ids: [1], mode: 3 }, { type: "tac", ids: [-1], mode: 1 }, { type: "tacnext", mode: 4 }, { type: "tac", ids: [1], mode: "1" }]) act(a, bad);
await a.until(() => a.errors.length === 5);
assert.equal(a.acts.length, 2);
ok("bad shapes are refused (error bad)");

await sleep(1100); // the window of one second is empty again
a.errors.length = 0; const n0 = a.acts.length;
for (let i = 0; i < 12; i++) act(a, { type: "tac", ids: [i + 1], mode: 1 });
await sleep(1000);
assert.equal(a.acts.length - n0, 8, "exactly 8 pass in one second");
assert.equal(a.errors.length, 4);
ok("spam limit: 8 per second and seat, the rest refused");

act(b, { type: "tac", ids: [5], mode: 2 }); // the other seat has its own budget
await b.until(() => b.acts.some((e) => e.team === b.seat && e.a.ids?.[0] === 5));
ok("the other seat has its own budget");
process.exit(0);
