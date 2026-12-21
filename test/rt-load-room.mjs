// Server test of the shared loading wait BEFORE the faction pick (since V516): the room sits in phase "pick" with loading=true and ignores `faction`;
// both seats report `loaded` -> the 30 s of the pick start (pickEnd); one slow seat -> the pick starts anyway after LOAD_MAX_MS (15 s).
// Usage: BASE_URL=http://localhost:8801 node test/rt-load-room.mjs
import assert from "node:assert/strict";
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
const room = async (g) => { const a = client(g, "A"), b = client(g, "B"); await Promise.all([a.open, b.open]); await a.until(() => a.last?.names?.[0] && a.last?.names?.[1]); a.send({ type: "ready" }); b.send({ type: "ready" }); await a.until(() => a.last.ph === "pick"); return [a, b]; }; // the room is in "pick" at once, with the loading screen on
// 1: both report -> the pick (30 s) starts at once; a faction sent while loading is ignored
{
  const [a, b] = await room("ld1" + tag);
  assert.equal(a.last.loading, true); assert.equal(b.last.loading, true); assert.equal(a.last.pickEnd, 0); ok("room waits for both browsers (loading, no pick timer yet)");
  a.send({ type: "faction", faction: "cartel" }); await new Promise((r) => setTimeout(r, 300));
  assert.deepEqual(a.last.picked, [false, false]); assert.equal(a.last.ph, "pick"); ok("faction while loading is ignored");
  a.send({ type: "loaded" }); await new Promise((r) => setTimeout(r, 300));
  assert.equal(b.last.loading, true); ok("one report is not enough");
  b.send({ type: "loaded" });
  await a.until(() => a.last.loading === false);
  const d = a.last.pickEnd - a.last.now; assert.ok(d > 27000 && d <= 30000, "pick timer 30 s, was " + d); ok("both reported -> pick timer of 30 s (" + d + " ms)");
  a.send({ type: "faction", faction: "cartel" }); b.send({ type: "faction", faction: "krasny" });
  await a.until(() => a.last.ph === "tac"); ok("factions count after the loading");
}
// 2: one browser never reports -> the pick starts anyway after 15 s
{
  const [a, b] = await room("ld2" + tag);
  a.send({ type: "loaded" });
  const t0 = Date.now(); await a.until(() => a.last.loading === false, 20000);
  const waited = Date.now() - t0; assert.ok(waited > 12000 && waited < 18000, "timeout ~15 s, was " + waited); ok("timeout after " + waited + " ms");
  assert.ok(a.last.pickEnd > a.last.now, "pick timer runs after the timeout");
  b.send({ type: "loaded" }); await new Promise((r) => setTimeout(r, 200)); ok("late report is harmless");
}
process.exit(0);
