// Server test of the shared loading wait before the countdown: both seats report `loaded` -> 3 s countdown starts; one slow seat -> countdown starts anyway after LOAD_MAX_MS (15 s).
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
const room = async (g) => { const a = client(g, "A"), b = client(g, "B"); await Promise.all([a.open, b.open]); await a.until(() => a.last?.names?.[0] && a.last?.names?.[1]); a.send({ type: "ready" }); b.send({ type: "ready" }); await a.until(() => a.last.ph === "pick"); return [a, b]; };
const toPlay = async (g) => {
  const [a, b] = await room(g);
  a.send({ type: "faction", faction: "cartel" }); b.send({ type: "faction", faction: "krasny" });
  await a.until(() => a.last.ph === "tac");
  a.send({ type: "tactics", keys: ["emp", "nuke"] }); b.send({ type: "tactics", keys: ["gunship", "strike"] });
  await a.until(() => a.last.ph === "play");
  return [a, b];
};
// 1: both report -> countdown of 3 s starts at once
{
  const [a, b] = await toPlay("ld1" + tag);
  assert.equal(a.last.loading, true); assert.equal(b.last.loading, true); assert.ok(a.last.startAt - a.last.now > 10000); ok("match waits for both browsers (loading, start far ahead)");
  a.send({ type: "loaded" }); await new Promise((r) => setTimeout(r, 300));
  assert.equal(b.last.loading, true); ok("one report is not enough");
  b.send({ type: "loaded" });
  await a.until(() => a.last.loading === false);
  const d = a.last.startAt - a.last.now; assert.ok(d > 2000 && d <= 3000, "countdown 3 s, was " + d); ok("both reported -> 3 s countdown (" + d + " ms)");
}
// 2: one browser never reports -> the countdown starts anyway after 15 s
{
  const [a, b] = await toPlay("ld2" + tag);
  a.send({ type: "loaded" });
  const t0 = Date.now(); await a.until(() => a.last.loading === false, 20000);
  const waited = Date.now() - t0; assert.ok(waited > 12000 && waited < 18000, "timeout ~15 s, was " + waited); ok("timeout after " + waited + " ms");
  b.send({ type: "loaded" }); await new Promise((r) => setTimeout(r, 200)); ok("late report is harmless");
}
process.exit(0);
