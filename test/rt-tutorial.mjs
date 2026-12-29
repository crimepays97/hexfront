// Server test of the tutorial match: joined with alt it is a real Classic match against the tutorial bot (probe + alt, Terra Magnum on both sides), without alt it keeps the old rules. Run without STAGING: the tutorial gets its gift of money there too.
// Usage: BASE_URL=http://localhost:8801 node test/rt-tutorial.mjs
import assert from "node:assert/strict";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801", WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7);
const client = (game, alt) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`);
  const c = { ws, seat: null, last: null, acts: [] };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name: "A", ...(alt ? { alt: true } : {}) })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; if (m.type === "act") c.acts.push(m.entry); };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timeout " + JSON.stringify(c.last?.ph)); };
  return c;
};
const ok = (n) => console.log("✓ " + n);
for (const alt of [true, false]) {
  const a = client(`tu${alt ? "a" : "c"}${tag}`, alt);
  await a.open;
  await a.until(() => a.seat !== null);
  a.send({ type: "bot", level: "tutorial", lang: "de" });
  await a.until(() => a.last?.ph === "play");
  assert.equal(a.last.probe, alt); assert.equal(a.last.alt, alt);
  assert.deepEqual(a.last.factions, alt ? ["aegis", "aegis"] : [null, null]); assert.equal(a.last.botLv[1 - a.seat], "tutorial");
  ok(alt ? "tutorial joined with alt: Classic rules" : "tutorial without alt: old rules");
  const give = (to, res = "money") => ({ type: "action", action: { type: "give", res, amount: 50000, to } });
  a.send(give(a.seat)); await a.until(() => a.acts.some((e) => e.a.type === "give" && e.a.to === a.seat)); ok("money for the tutorial player");
  const n = a.acts.length; a.send(give(1 - a.seat)); a.send(give(a.seat, "oil")); await new Promise((r) => setTimeout(r, 300)); assert.equal(a.acts.length, n); ok("no gift for the bot, none but money");
  if (alt) { a.send({ type: "action", as: 1 - a.seat, action: { type: "deploy", units: { ak: 2 } } }); await a.until(() => a.acts.some((e) => e.a.type === "deploy")); ok("the enemy deploys through the player"); }
}
// two against two: no tutorial bot, so nobody gets free money there
{
  const game = `tud${tag}`, ws = new WebSocket(`${WS}/api/games/${game}/ws`), got = [];
  let seat = null;
  await new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name: "A", size: 4 })); res(); }; ws.onmessage = (e) => { const m = JSON.parse(e.data); got.push(m); if (m.type === "joined") seat = m.seat; }; });
  const wait = () => new Promise((r) => setTimeout(r, 500));
  await wait();
  ws.send(JSON.stringify({ type: "bot", level: "tutorial", seat: 1 })); await wait();
  assert.equal(seat, 0); assert.ok(got.some((m) => m.type === "error" && m.code === "bad"), "tutorial bot refused");
  assert.ok(!got.some((m) => m.type === "state" && m.state.bots?.some(Boolean)), "no bot in the room");
  ok("two against two: no tutorial bot");
}
process.exit(0);
