// Server test of the statistics: two signed-in players (test login, needs DISCORD_FAKE=1 in .dev.vars) play a short match; both browsers
// report the same result -> it counts, with their totals; a third match with different numbers counts the result but not the totals.
// Usage: BASE_URL=http://localhost:8801 node test/rt-stats.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801";
const WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7);
const login = async (name) => {
  const r = await fetch(`${HTTP}/api/auth/fake?name=${name}`, { redirect: "manual" });
  const c = r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
  assert.ok(c.includes("hf_session"), "test login needs DISCORD_FAKE=1");
  return c;
};
const client = (game, name, cookie) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`, { headers: { Cookie: cookie } });
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout: " + f); };
  return c;
};
const stats = async (cookie) => (await (await fetch(`${HTTP}/api/stats`, { headers: { Cookie: cookie } })).json()).me;

const ca = await login("ta" + tag), cb = await login("tb" + tag);
const before = await stats(ca);
async function match(statsA, statsB, winner) {
  const g = Math.random().toString(36).slice(2, 12);
  const a = client(g, "ta" + tag, ca), b = client(g, "tb" + tag, cb);
  await a.open; await b.open;
  await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await passLoading(a, b);
  a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" }); // the pick screen (20 s) ends as soon as both have chosen
  await passTactics(a, b);
  await a.until(() => a.last.ph === "play");
  a.send({ type: "over", winner, tick: 500, stats: statsA(a.seat) });
  await a.until(() => a.last.ph === "over");
  b.send({ type: "over", winner, tick: 500, stats: statsB(b.seat) });
  await new Promise((r) => setTimeout(r, 600));
  a.ws.close(); b.ws.close();
  return { aSeat: a.seat };
}
const flat = (extra = {}) => [{ "g.dmg": 100, "k.ak": 4, "b.ak": 2, "g.time": 30, ...extra }, { "g.dmg": 50 }];

const m1 = await match(() => flat(), () => flat(), 0);
let sa = await stats(ca);
assert.equal(sa.wins + sa.losses, before.wins + before.losses + 1, "match counted once");
assert.equal(sa.totals["g.dmg"] ?? 0, (before.totals["g.dmg"] ?? 0) + (m1.aSeat === 0 ? 100 : 50), "totals added for the own seat");
console.log("✓ beide Browser melden dasselbe: Ergebnis und Summen zaehlen");

await match((s) => flat({ "g.dmg": 999 }), () => flat(), 1);
const sb = await stats(ca);
assert.equal(sb.wins + sb.losses, sa.wins + sa.losses + 1, "result counted");
assert.equal(sb.totals["g.dmg"], sa.totals["g.dmg"], "different numbers: totals untouched");
console.log("✓ abweichende Zahlen: Ergebnis zaehlt, Summen nicht");
process.exit(0);
