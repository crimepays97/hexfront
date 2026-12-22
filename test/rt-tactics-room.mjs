// Server test of the tactics screen: after both factions are chosen the room waits in phase "tac" (15 s); both choose two strikes -> match starts with them;
// whoever does not choose gets two by lot. Usage: BASE_URL=http://localhost:8801 node test/rt-tactics-room.mjs
import assert from "node:assert/strict";
import { passLoading } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801", WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7);
const client = (game, name) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`);
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout " + JSON.stringify(c.last?.ph)); };
  return c;
};
const ok = (n) => console.log("✓ " + n);
const room = async (g) => { const a = client(g, "A"), b = client(g, "B"); await Promise.all([a.open, b.open]); await a.until(() => a.last?.names?.[0] && a.last?.names?.[1]); a.send({ type: "ready" }); b.send({ type: "ready" }); await passLoading(a, b); return [a, b]; };
// 1: both choose
{
  const [a, b] = await room("tc1" + tag);
  a.send({ type: "faction", faction: "cartel" }); b.send({ type: "faction", faction: "krasny" });
  await a.until(() => a.last.ph === "tac"); ok("phase tac after both factions");
  assert.ok(a.last.tacEnd > Date.now() - 1000);
  a.send({ type: "tactics", keys: ["strike", "strike"] }); a.send({ type: "tactics", keys: ["strike", "bogus"] }); a.send({ type: "tactics", keys: ["strike"] });
  await new Promise((r) => setTimeout(r, 300)); assert.equal(a.last.ph, "tac"); ok("invalid choices ignored");
  a.send({ type: "tactics", keys: ["strike", "emp"] }); await new Promise((r) => setTimeout(r, 300)); assert.equal(a.last.ph, "tac"); assert.equal(a.last.tacPicked[a.seat], true);
  b.send({ type: "tactics", keys: ["gunship", "strike"] });
  await a.until(() => a.last.ph === "play");
  assert.deepEqual(a.last.tactics[a.seat], ["strike", "emp"]); assert.deepEqual(a.last.tactics[b.seat], ["gunship", "strike"]); ok("match starts with the chosen strikes");
}
// 2: one does not choose -> two by lot after 15 s
{
  const [a, b] = await room("tc2" + tag);
  a.send({ type: "faction", faction: "cartel" }); b.send({ type: "faction", faction: "krasny" });
  await a.until(() => a.last.ph === "tac");
  a.send({ type: "tactics", keys: ["emp", "strike"] });
  await a.until(() => a.last.ph === "play", 20000);
  assert.deepEqual(a.last.tactics[a.seat], ["emp", "strike"]); const t = a.last.tactics[b.seat]; assert.equal(t.length, 2); assert.notEqual(t[0], t[1]); ok("draw by lot after the timer");
}
process.exit(0);
