// Server test of the match history: two signed-in players (test login, needs DISCORD_FAKE=1 in .dev.vars) play a short match; both report the
// same numbers and the end-page data -> the match is in the history of both with factions and version, its detail can be opened by the two
// players and by nobody else, a match with different numbers is in the history without numbers and without detail.
// Usage: BASE_URL=http://localhost:8801 node test/rt-history.mjs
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
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout"); };
  return c;
};
const get = async (path, cookie) => { const r = await fetch(HTTP + path, { headers: cookie ? { Cookie: cookie } : {} }); return { status: r.status, body: await r.json().catch(() => null) }; };

const ca = await login("ha" + tag), cb = await login("hb" + tag), cc = await login("hc" + tag);
const flat = (extra = {}) => [{ "g.dmg": 100, "g.kills": 3, "k.ak": 4, "s.ak": 6, "g.time": 30, ...extra }, { "g.dmg": 50, "g.kills": 1 }];
const detail = (names) => ({ series: [{ t: 0 }, { t: 300 }], events: [], power: [12, 7], secs: 30, names, facs: ["aegis", "cartel"], stats: flat() });

async function match(statsA, statsB, winner) {
  const g = Math.random().toString(36).slice(2, 12);
  const a = client(g, "ha" + tag, ca), b = client(g, "hb" + tag, cb);
  await a.open; await b.open;
  await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await passLoading(a, b);
  a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
  await passTactics(a, b);
  await a.until(() => a.last.ph === "play");
  const names = a.seat === 0 ? ["ha" + tag, "hb" + tag] : ["hb" + tag, "ha" + tag];
  a.send({ type: "over", winner, tick: 500, stats: statsA, detail: detail(names) });
  await a.until(() => a.last.ph === "over");
  b.send({ type: "over", winner, tick: 500, stats: statsB, detail: detail(names) });
  await new Promise((r) => setTimeout(r, 700));
  const aSeat = a.seat;
  a.ws.close(); b.ws.close();
  return { aSeat };
}

const m1 = await match(flat(), flat(), 0);
let h = await get("/api/stats/matches", ca);
assert.equal(h.status, 200);
assert.equal(typeof h.body.ver, "number", "the current rules version comes with the list");
assert.equal(h.body.rows.length, 1, "one match in the history of A");
const row = h.body.rows[0];
assert.equal(row.has, true, "has detail");
assert.equal(row.ver, h.body.ver, "stored with the version of today");
assert.equal(row.seat, m1.aSeat);
assert.ok(row.flat && row.flat["g.dmg"] > 0, "own numbers kept per match");
assert.ok(row.fac && row.oppFac && row.fac !== row.oppFac, "both factions kept: " + row.fac + " vs " + row.oppFac);
console.log("✓ Spiel steht in der Historie mit Zahlen, Fraktionen und Version");

const d = await get("/api/stats/match?id=" + encodeURIComponent(row.id), ca);
assert.equal(d.status, 200);
assert.equal(d.body.detail.series.length, 2);
assert.deepEqual(d.body.detail.power, [12, 7]);
const d2 = await get("/api/stats/match?id=" + encodeURIComponent(row.id), cb);
assert.equal(d2.status, 200, "the opponent can open it too");
const d3 = await get("/api/stats/match?id=" + encodeURIComponent(row.id), cc);
assert.equal(d3.status, 404, "somebody who did not play it cannot");
assert.equal((await get("/api/stats/match?id=" + encodeURIComponent(row.id))).status, 401, "not signed in: 401");
assert.equal((await get("/api/stats/matches")).status, 401);
console.log("✓ Detail nur fuer die beiden Teilnehmer");

await match(flat({ "g.dmg": 999 }), flat(), 1);
h = await get("/api/stats/matches", ca);
assert.equal(h.body.rows.length, 2);
const noNums = h.body.rows.find((r) => r.id !== row.id);
assert.equal(noNums.flat, null, "different numbers: no numbers kept");
assert.equal(noNums.has, false, "and no detail");
console.log("✓ abweichende Zahlen: Spiel in der Historie, ohne Zahlen und ohne Detail");
process.exit(0);
