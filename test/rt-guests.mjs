// Server test of the guest list on the admin page: two players WITHOUT sign-in play a short match; it must appear in `guests`,
// and the running match must carry its room name for the "watch" link. Needs DISCORD_FAKE=1 and ADMIN_UIDS=fake:ada in .dev.vars.
// Usage: BASE_URL=http://localhost:8801 node test/rt-guests.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801";
const WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7);
const r0 = await fetch(`${HTTP}/api/auth/fake?name=ada`, { redirect: "manual" });
const admin = r0.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
const adminData = async () => (await fetch(`${HTTP}/api/admin`, { headers: { Cookie: admin } })).json();
const client = (game, name) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`);
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout"); };
  return c;
};
const before = (await adminData()).guests.total;
const g = Math.random().toString(36).slice(2, 12);
const a = client(g, "ga" + tag), b = client(g, "gb" + tag);
await a.open; await b.open;
await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
a.send({ type: "ready" }); b.send({ type: "ready" });
await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await passTactics(a, b);
await a.until(() => a.last.ph === "play");
await new Promise((r) => setTimeout(r, 400));
const live = (await adminData()).live.find((m) => m.names.includes("ga" + tag));
assert.ok(live, "running match is listed");
assert.equal(live.game, g, "the live row carries the room name for the watch link");
console.log("✓ laufendes Spiel hat den Raumnamen fuer den Zuschauen-Link");
a.send({ type: "over", winner: 0, tick: 500, stats: [{ "g.time": 30 }, { "g.time": 30 }] });
await a.until(() => a.last.ph === "over");
b.send({ type: "over", winner: 0, tick: 500, stats: [{ "g.time": 30 }, { "g.time": 30 }] });
await new Promise((r) => setTimeout(r, 700));
a.ws.close(); b.ws.close();
const after = (await adminData()).guests;
assert.equal(after.total, before + 1, "guest match counted once");
assert.ok(after.rows[0].names.includes("ga" + tag) && after.rows[0].guests === 2, "row says both are guests");
console.log("✓ Spiel ohne Anmeldung steht in der Gaesteliste");
process.exit(0);
