// Server test of the room for two against two (V586): four places, partner first, change of place, bots, choice of faction and strikes per player, orders per seat,
// only the first human orders for the bots, rematch. Usage: BASE_URL=http://localhost:8801 node test/rt-duo-room.mjs
import assert from "node:assert/strict";
import { passLoading } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801", WS = HTTP.replace(/^http/, "ws");
const tag = Math.random().toString(36).slice(2, 7), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (n) => console.log("✓ " + n);
const client = (game, name, size) => {
  const ws = new WebSocket(`${WS}/api/games/${game}/ws`), c = { ws, seat: null, last: null, acts: [], errs: [] };
  c.open = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name, size })); res(); }; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; if (m.type === "act") c.acts.push(m); if (m.type === "error") c.errs.push(m.code); c.any = m; };
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await sleep(40); } throw new Error("timeout " + f + " " + JSON.stringify(c.last).slice(0, 600)); };
  return c;
};
const g = "duo" + tag;
const a = client(g, "A", 4); await a.open; await a.until(() => a.last?.names?.length === 4); assert.equal(a.seat, 0); ok("the first player opens a room with four places");
const b = client(g, "B"); await b.open; await b.until(() => b.seat !== null); assert.equal(b.seat, 2); ok("the second one sits next to the first (seat 2)");
b.send({ type: "seat", to: 0 }); await sleep(200); assert.equal(b.seat, 2); ok("a taken place stays taken");
b.send({ type: "seat", to: 1 }); await b.until(() => b.seat === 1 && b.last.names[1] === "B" && !b.last.names[2]); ok("a free place can be taken");
b.send({ type: "seat", to: 2 }); await b.until(() => b.seat === 2);
a.send({ type: "ready" }); a.send({ type: "bot", level: "easy", lang: "de", seat: 1 }); await a.until(() => a.last.names[1] && a.last.bots[1]);
a.send({ type: "unbot", seat: 1 }); await a.until(() => !a.last.names[1]); ok("a bot can be added and removed");
b.send({ type: "ready" }); await sleep(200); assert.equal(a.last.ph, "lobby"); ok("no start while places are free");
a.send({ type: "bot", level: "easy", lang: "de", seat: 1 }); a.send({ type: "bot", level: "easy", lang: "de", seat: 3 });
await a.until(() => a.last.names[3]); if (a.last.ph === "lobby") { a.send({ type: "ready" }); b.send({ type: "ready" }); }
await passLoading(a, b);
a.send({ type: "faction", faction: "cartel" }); await b.until(() => b.last.factions[0] === "cartel"); ok("the partner sees the choice");
b.send({ type: "faction", faction: "krasny" });
await a.until(() => a.last.ph === "tac"); a.send({ type: "tactics", keys: ["strike", "emp"] }); b.send({ type: "tactics", keys: ["strike", "gunship"] });
await a.until(() => a.last.ph === "play"); assert.equal(a.last.factions.length, 4); assert.equal(a.last.factions[0], "cartel"); assert.equal(a.last.factions[2], "krasny"); assert.equal(a.last.tactics.length, 4); ok("four factions, four choices of strikes");
const s = client(g, "S"); await s.open; await s.until(() => s.last); assert.equal(s.seat, null); ok("a fifth one watches");
await sleep(Math.max(0, (a.last.startAt ?? 0) - Date.now()) + 300);
const act = { type: "worker" };
const n0 = a.acts.length; b.send({ type: "action", action: act }); await sleep(300); assert.equal(a.acts[n0].entry.team, 2); ok("an order carries the place of the player");
b.errs.length = 0; b.send({ type: "action", as: 1, action: act }); await sleep(300); assert.ok(b.errs.length > 0); ok("the second human cannot order for a bot");
a.errs.length = 0; a.send({ type: "action", as: 1, action: act }); await sleep(300); assert.equal(a.errs.length, 0); ok("the first human orders for the bots");
a.send({ type: "over", winner: 0, tick: 500 }); b.send({ type: "over", winner: 0, tick: 500 }); await a.until(() => a.last.ph === "over");
a.send({ type: "restart" }); await sleep(300); assert.equal(a.last.ph, "over"); b.send({ type: "restart" }); await a.until(() => a.last.ph !== "over"); ok("a rematch needs both humans");
process.exit(0);
