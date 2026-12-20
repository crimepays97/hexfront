// Server test: a ranked match that the SERVER breaks off (both humans drop together) is "aborted": no rank points, no history row, flag in the state.
// A player who leaves alone (the other drops much later) is not a server drop. Guests never count as ranked.
// Needs DISCORD_FAKE=1 in .dev.vars. Usage: BASE_URL=http://localhost:8801 node test/rt-abort.mjs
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
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`, { headers: cookie ? { Cookie: cookie } : {} });
  const c = { ws, seat: null, last: null };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout"); };
  return c;
};
const me = async (cookie) => (await (await fetch(`${HTTP}/api/stats`, { headers: { Cookie: cookie } })).json()).me;
const rows = async (cookie) => (await (await fetch(`${HTTP}/api/stats/matches`, { headers: { Cookie: cookie } })).json()).rows;
const search = async (cookie) => (await fetch(`${HTTP}/api/match?ranked=1`, { method: "POST", headers: { Cookie: cookie } })).json();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function toPlay(g, na, ca, nb, cb) {
  const a = client(g, na, ca), b = client(g, nb, cb);
  await a.open; await b.open;
  await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
  a.send({ type: "ready" }); b.send({ type: "ready" });
  await a.until(() => a.last.ph === "pick" || a.last.ph === "play");
  a.send({ type: "loaded" }); b.send({ type: "loaded" }); await a.until(() => a.last.loading === false); // since V516 the shared loading screen comes before the faction pick
  a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
  await a.until(() => a.last.ph === "tac" || a.last.ph === "play");
  if (a.last.ph === "tac") { a.send({ type: "tactics", keys: ["strike", "emp"] }); b.send({ type: "tactics", keys: ["strike", "emp"] }); }
  await a.until(() => a.last.ph === "play");
  return [a, b];
}
// both come back and report the same winner, like two browsers that finish the match
async function finish(g, na, ca, nb, cb, winnerSeat) {
  const a = client(g, na, ca), b = client(g, nb, cb);
  await a.open; await b.open;
  await a.until(() => a.last?.ph === "play" || a.last?.ph === "over");
  const flag = a.last.aborted;
  a.send({ type: "over", winner: winnerSeat, tick: 500 }); b.send({ type: "over", winner: winnerSeat, tick: 500 });
  await sleep(900);
  a.ws.close(); b.ws.close();
  return flag;
}

const na = "xa" + tag, nb = "xb" + tag;
const ca = await login(na), cb = await login(nb);

// 1) a ranked match, the server drops both at once: aborted, no points, no history row
{
  const ra = await search(ca); const rb = await search(cb);
  assert.equal(rb.id, ra.id);
  const [a, b] = await toPlay(ra.id, na, ca, nb, cb);
  a.ws.close(); b.ws.close(); // both at once, like a deploy
  await sleep(600);
  const flag = await finish(ra.id, na, ca, nb, cb, a.seat);
  assert.equal(flag, true, "state says aborted");
  assert.equal((await me(ca)).rank.games, 0, "no ranked game counted");
  assert.equal((await me(ca)).rank.rating, 1000);
  assert.equal((await rows(ca)).length, 0, "no history row");
  console.log("OK beide Verbindungen gleichzeitig weg: abgebrochen, nicht gewertet");
}

// 2) one player leaves, the other one drops much later: not a server drop, the match stays open
{
  const g = Math.random().toString(36).slice(2, 12);
  const [a, b] = await toPlay(g, na, ca, nb, cb);
  a.ws.close();
  await sleep(6000);
  b.ws.close();
  await sleep(600);
  const flag = await finish(g, na, ca, nb, cb, b.seat);
  assert.ok(!flag, "a player who leaves alone is no server drop");
  console.log("OK Spieler geht allein: kein Serverabbruch");
}

// 3) a guest in a ranked room: the match is not ranked (guests never count)
{
  const ra = await search(ca);
  const gname = "gast" + tag;
  const [a, g2] = await toPlay(ra.id, na, ca, gname, null);
  {
    const winner = a.seat;
    a.send({ type: "over", winner, tick: 500 }); g2.send({ type: "over", winner, tick: 500 });
    await sleep(900); a.ws.close(); g2.ws.close();
  }
  assert.equal((await me(ca)).rank.games, 0, "a guest never makes a ranked game");
  console.log("OK Gast im Ranked-Raum: nicht gewertet");
}
console.log("rt-abort: alle OK");
