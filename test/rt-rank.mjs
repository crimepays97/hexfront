// Server test of the rank points: two signed-in players (test login, needs DISCORD_FAKE=1 and ADMIN_UIDS=fake:ada in .dev.vars) use the ranked search.
// Ranked: the winner gains points, the loser loses the same; an invite match never changes points; a guest cannot search ranked;
// the same pair has no daily limit any more (the 4th search pairs; each repeat counts half); a player is on the leaderboard after 5 ranked matches;
// the recalculation (admin ban and unban) gives exactly the points of the live calculation.
// Usage: BASE_URL=http://localhost:8801 node test/rt-rank.mjs
import assert from "node:assert/strict";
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
const stats = async (cookie) => (await (await fetch(`${HTTP}/api/stats`, { headers: { Cookie: cookie } })).json());
const me = async (cookie) => (await stats(cookie)).me;
const rows = async (cookie) => (await (await fetch(`${HTTP}/api/stats/matches`, { headers: { Cookie: cookie } })).json()).rows;
const search = async (cookie, ranked = true) => (await fetch(`${HTTP}/api/match${ranked ? "?ranked=1" : ""}`, { method: "POST", headers: { Cookie: cookie } })).json();

async function play(g, na, ca, nb, cb, winnerIsA) {
  const a = client(g, na, ca), b = client(g, nb, cb);
  await a.open; await b.open;
  await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await a.until(() => a.last.ph === "pick" || a.last.ph === "play");
  a.send({ type: "loaded" }); b.send({ type: "loaded" }); await a.until(() => a.last.loading === false); // since V516 the shared loading screen comes before the faction pick
  const choose = [[a, "aegis"], [b, "cartel"]];
  if (a.last.draft) { // ranked: one after the other, who goes first is drawn by lot
    if (a.last.draft.turn !== a.seat) choose.reverse();
    const [[first, fa], [second, fb]] = choose;
    second.send({ type: "faction", faction: fb }); // out of turn: ignored
    first.send({ type: "faction", faction: fa });
    await second.until(() => second.last.draft?.turn === second.seat && second.last.factions[first.seat] === fa && !second.last.factions[second.seat]); // the choice is visible to the other one
    second.send({ type: "faction", faction: fb });
  } else for (const [c, f] of choose) c.send({ type: "faction", faction: f });
  await a.until(() => a.last.ph === "tac" || a.last.ph === "play");
  if (a.last.ph === "tac") { a.send({ type: "tactics", keys: ["strike", "emp"] }); b.send({ type: "tactics", keys: ["strike", "emp"] }); } // the tactics screen (15 s) ends as soon as both have chosen
  await a.until(() => a.last.ph === "play");
  const winner = winnerIsA ? a.seat : b.seat;
  a.send({ type: "over", winner, tick: 500 }); await a.until(() => a.last.ph === "over");
  b.send({ type: "over", winner, tick: 500 });
  await new Promise((r) => setTimeout(r, 700));
  a.ws.close(); b.ws.close();
}

const na = "ra" + tag, nb = "rb" + tag;
const ca = await login(na), cb = await login(nb);

const guest = await fetch(`${HTTP}/api/match?ranked=1`, { method: "POST" });
assert.equal(guest.status, 401);
console.log("OK Gast darf nicht ranked suchen");

for (let i = 0; i < 3; i++) {
  const ra = await search(ca); const rb = await search(cb);
  assert.equal(rb.id, ra.id, "the second search joins the waiting player");
  await play(ra.id, na, ca, nb, cb, true);
}
let A = await me(ca), B = await me(cb);
assert.ok(A.rank.rating > 1000 && B.rank.rating < 1000, `A gains, B loses (${A.rank.rating}/${B.rank.rating})`);
assert.equal(A.rank.games, 3);
assert.ok(Math.abs(A.rank.rating + B.rank.rating - 2000) <= 2, "what A wins, B loses (new players: same K)");
assert.equal((await rows(ca)).filter((r) => r.ranked).length, 3);
console.log(`OK drei Ranked-Spiele: A ${A.rank.rating}, B ${B.rank.rating}`);

const wa = await search(ca); const wb = await search(cb);
const gap = Math.abs(A.rank.rating - B.rank.rating);
if (gap < 95) { assert.equal(wb.id, wa.id, "no pair limit any more: the fourth search pairs"); console.log("OK kein Tageslimit je Paar: vierter Ranked-Treffer kommt zustande"); }
else console.log(`HINWEIS: Punkteabstand ${gap} liegt am Rand des Suchfensters 100: der vierte Treffer kommt hier nur durch das Fenster nicht zustande (Limit gibt es keines mehr; geprueft in test/rank.test.ts)`);

const before = A.rank.rating;
await play(Math.random().toString(36).slice(2, 12), na, ca, nb, cb, true);
A = await me(ca);
assert.equal(A.rank.rating, before, "invite match: points unchanged");
assert.equal((await rows(ca)).filter((r) => !r.ranked).length, 1);
console.log("OK Einladungs-Spiel ist unranked");

const lb = await (await fetch(`${HTTP}/api/leaderboard`, { headers: { Cookie: ca } })).json();
assert.equal(lb.me.place, null); assert.equal(lb.me.need, 2);
assert.ok(!lb.rows.some((r) => r.uid === lb.uid));
console.log("OK Platzierung: noch 2 Spiele bis zur Rangliste");

// two more ranked matches against a third player: A has played 5 and stands on the leaderboard
await new Promise((r) => setTimeout(r, 11_000)); // the waiting rooms of the failed searches above close (10 s grace)
const nc = "rc" + tag, cc = await login(nc);
for (let i = 0; i < 2; i++) { const r1 = await search(ca); const r2 = await search(cc); assert.equal(r2.id, r1.id, JSON.stringify({ r1, r2, i })); await play(r1.id, na, ca, nc, cc, i === 1); } // C wins the first, A the second: the ratings stay within the search window of 100
const lb2 = await (await fetch(`${HTTP}/api/leaderboard`, { headers: { Cookie: ca } })).json();
assert.equal(lb2.me.games, 5); assert.ok(lb2.me.place >= 1, "placed after 5 ranked matches");
const mineRow = lb2.rows.find((r) => r.uid === lb2.uid);
assert.ok(mineRow && mineRow.games === 5 && mineRow.wins === 4, "A is listed with 4 wins");
assert.ok(!lb2.rows.some((r) => r.name === nc), "C (2 matches) is not listed yet");
console.log("OK nach 5 Ranked-Spielen steht A auf Platz " + lb2.me.place);

// recalculation: banning an account (admin) rebuilds all points from the matches; taking the ban back gives exactly the same points
const admin = await login("ada");
const ban = (uid, on) => fetch(`${HTTP}/api/admin/rank-ban`, { method: "POST", headers: { Cookie: admin, "Content-Type": "application/json" }, body: JSON.stringify({ uid, on }) });
const uidB = (await stats(cb)).uid;
const keep = (await me(ca)).rank.rating;
assert.equal((await ban(uidB, true)).status, 200);
const without = (await me(ca)).rank; assert.equal(without.games, 2, "without the banned opponent only the two matches against C count"); assert.notEqual(without.rating, keep);
assert.equal((await ban(uidB, false)).status, 200);
assert.equal((await me(ca)).rank.rating, keep, "recalculation gives the same points as the live calculation");
console.log("OK Nachrechnen = Live-Rechnung, Sperre nimmt Spiele zurueck");
process.exit(0);
