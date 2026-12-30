// Server test of the balance numbers: two signed-in players finish a match over an invite link and one over the search; both browsers report,
// then GET /api/admin/balance. Needs .dev.vars with DISCORD_FAKE=1, SESSION_SECRET and ADMIN_UIDS=fake:ada,fake:bob, and an empty state folder.
// Usage: BASE_URL=http://127.0.0.1:8887 node test/rt-balance.mjs
import assert from "node:assert/strict";
import { passLoading, passTactics } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://127.0.0.1:8887";
const WS = HTTP.replace(/^http/, "ws");
const login = async (name) => {
  const r = await fetch(`${HTTP}/api/auth/fake?name=${name}`, { redirect: "manual" });
  const c = r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
  assert.ok(c.includes("hf_session"), "test login needs DISCORD_FAKE=1");
  return c;
};
const client = (game, name, cookie) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`, { headers: { Cookie: cookie } });
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name, alt: true })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout: " + f); };
  return c;
};
const api = async (cookie, q = "") => { const r = await fetch(`${HTTP}/api/admin/balance${q}`, { headers: cookie ? { Cookie: cookie } : {}, redirect: "manual" }); return { status: r.status, body: r.status === 200 ? await r.json() : null }; };
const ca = await login("Ada"), cb = await login("Bob"), cc = await login("Carl");

async function match(game) {
  const a = client(game, "Ada", ca), b = client(game, "Bob", cb);
  await a.open; await b.open;
  await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await passLoading(a, b);
  a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
  await passTactics(a, b);
  await a.until(() => a.last.ph === "play");
  a.send({ type: "action", action: { type: "deploy", units: { ak: 2 } } }); b.send({ type: "action", action: { type: "deploy", units: { uzi: 3 } } });
  await new Promise((r) => setTimeout(r, 300));
  const stats = a.seat === 0 ? [{ "s.ak": 2 }, { "s.uzi": 3 }] : [{ "s.uzi": 3 }, { "s.ak": 2 }];
  const over = { type: "over", winner: a.seat, tick: 1e15, stats, detail: { events: [{ t: 120, team: a.seat, k: "research", key: "stahl" }], series: [], placed: [0, 1].map((i) => (i === a.seat ? { air: 1, bag: 2 } : {})) } };
  a.send(over); await a.until(() => a.last.ph === "over");
  b.send(over); await new Promise((r) => setTimeout(r, 800));
  a.ws.close(); b.ws.close();
}
await match(Math.random().toString(36).slice(2, 12)); // invite link
const id1 = (await (await fetch(`${HTTP}/api/match?mode=alt`, { method: "POST", headers: { Cookie: ca } })).json()).id;
const id2 = (await (await fetch(`${HTTP}/api/match?mode=alt`, { method: "POST", headers: { Cookie: cb } })).json()).id;
assert.ok(id1, "signed in for the search");
assert.equal(id1, id2, "the search paired the two");
await match(id1); // searched match
assert.equal((await api(null)).status, 401);
assert.equal((await api(cc)).status, 403);
const short = (await api(ca)).body;
assert.equal(short.matches, 0, "a few seconds: left out of the quotas");
assert.equal(short.excluded.short, 2);
const { status, body } = await api(ca, "?minN=10&all=1");
assert.ok(body.duration.medianSec < 30, "a made-up tick does not make the match longer than the clock of the server");
assert.equal(status, 200);
assert.equal(body.demo, false);
assert.equal(body.matches, 2, "two finished matches, once each");
assert.deepEqual(body.checked, { both: 2, single: 0, mismatch: 0 });
assert.equal(body.factions.find((x) => x.key === "aegis").games, 2);
const ak = body.units.find((u) => u.key === "ak"), uzi = body.units.find((u) => u.key === "uzi");
assert.equal(ak.used, 2); assert.equal(ak.avgCount, 2); assert.equal(uzi.avgCount, 3);
assert.equal(body.research.find((x) => x.key === "stahl").used, 2);
assert.equal(body.buildings.find((x) => x.key === "air").used, 2, "what was really built arrives");
assert.equal(body.units.find((x) => x.key === "bag").used, 2, "walls too");
assert.ok(!JSON.stringify(body).match(/Ada|Bob|fake:/), "no names, no accounts");
console.log("✓ zwei Partien gespeichert und ausgewertet:", JSON.stringify({ ak, kinds: body.filters.kind, unfinished: body.unfinished }));
assert.equal((await api(ca, "?all=1&kind=ranked")).body.matches, 0);
assert.equal((await api(ca, "?all=1&kind=link")).body.matches, 1);
assert.equal((await api(ca, "?all=1&kind=normal")).body.matches, 1);
const demo = (await api(ca, "?demo=1")).body;
assert.ok(demo.demo && demo.matches > 100);
assert.equal((await api(ca, "?all=1")).body.matches, 2, "demo stores nothing");
console.log("✓ Zugang, Filter, Beispieldaten");

// two against two: two humans and two bots, its own mode
const duo = "duo" + Math.random().toString(36).slice(2, 7);
const room = (name, cookie, size) => {
  const ws = new WebSocket(`${WS}/api/games/${duo}/ws`, { headers: { Cookie: cookie } }), c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name, size })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout: " + f); };
  return c;
};
const p = room("Ada", ca, 4); await p.open; await p.until(() => p.last?.names?.length === 4);
const q = room("Bob", cb); await q.open; await q.until(() => q.seat !== null);
p.send({ type: "bot", level: "easy", lang: "de", seat: 1 }); p.send({ type: "bot", level: "easy", lang: "de", seat: 3 });
await p.until(() => p.last.names[3]);
if (p.last.ph === "lobby") { p.send({ type: "ready" }); q.send({ type: "ready" }); }
await passLoading(p, q);
p.send({ type: "faction", faction: "cartel" }); q.send({ type: "faction", faction: "krasny" });
await p.until(() => p.last.ph === "tac"); p.send({ type: "tactics", keys: ["strike", "emp"] }); q.send({ type: "tactics", keys: ["strike", "gunship"] });
await p.until(() => p.last.ph === "play");
await new Promise((r) => setTimeout(r, Math.max(0, (p.last.startAt ?? 0) - Date.now()) + 300));
p.send({ type: "action", action: { type: "deploy", units: { uzi: 2 } } });
p.send({ type: "action", action: { type: "build", key: "meth" } });
await new Promise((r) => setTimeout(r, 300));
const end = { type: "over", winner: 0, tick: 200, stats: [{ "s.uzi": 2 }, {}], detail: { events: [], series: [], placed: [0, 1, 2, 3].map((i) => (i === p.seat ? { meth: 1 } : {})) } };
p.send(end); q.send(end); await p.until(() => p.last.ph === "over");
await new Promise((r) => setTimeout(r, 800));
const two = (await api(ca, "?mode=duo&kind=bot&all=1")).body;
assert.equal(two.matches, 1, "two against two is its own mode");
assert.ok(two.factions.find((x) => x.key === "cartel").games >= 1); // the bots draw their own
assert.equal(two.buildings.find((x) => x.key === "meth")?.used, 1);
assert.equal(two.units.find((x) => x.key === "uzi")?.used, 1);
assert.equal((await api(ca, "?all=1&kind=bot")).body.matches, 0, "not mixed with Classic");
console.log("✓ 2 gegen 2 als eigener Modus");
p.ws.close(); q.ws.close();
process.exit(0);
