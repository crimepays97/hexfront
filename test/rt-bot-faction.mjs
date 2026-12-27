// Server test: against a bot the player chooses the faction it plays (message `botfaction`), only until the own choice.
//   BASE_URL=http://127.0.0.1:8787 node test/rt-bot-faction.mjs
import assert from "node:assert/strict";
import { passLoading } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://127.0.0.1:8797", wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cookie = (await fetch(HTTP + "/api/auth/fake?name=Ada", { redirect: "manual" })).headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
const open = async (id) => {
  const ws = new WebSocket(`${HTTP.replace(/^http/, "ws")}/api/games/${id}/ws`, { headers: { cookie } }), c = { seat: null, last: null };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m)); c.close = () => ws.close();
  c.until = async (f) => { for (let i = 0; i < 200; i++) { if (f()) return; await wait(40); } throw new Error("timeout " + JSON.stringify(c.last)?.slice(0, 400)); };
  await new Promise((r) => { ws.onopen = r; }); c.send({ type: "join", name: "bf" + id.slice(-4) }); await c.until(() => c.seat !== null && c.last); return c;
};
const id = () => "bf" + Math.random().toString(36).slice(2, 12);
const a = await open(id()); a.send({ type: "bot", level: "easy" }); a.send({ type: "ready" }); await passLoading(a, a);
await a.until(() => a.last.ph === "pick");
a.send({ type: "botfaction", faction: "aurora" }); a.send({ type: "botfaction", faction: "nix" }); await wait(200); assert.equal(a.last.botFac, null);
a.send({ type: "botfaction", faction: "krasny" }); await a.until(() => a.last.botFac === "krasny");
a.send({ type: "botfaction", faction: null }); await a.until(() => a.last.botFac === null);
a.send({ type: "botfaction", faction: "freedom" }); await a.until(() => a.last.botFac === "freedom");
a.send({ type: "faction", faction: "aegis" }); await a.until(() => a.last.ph === "tac");
a.send({ type: "botfaction", faction: "cartel" }); a.send({ type: "tactics", keys: ["strike", "emp"] }); await a.until(() => a.last.ph === "play");
assert.deepEqual(a.last.factions, ["aegis", "freedom"]); console.log("✓ Bot spielt die gewaehlte Fraktion, danach ist sie fest");
const g = id(), x = await open(g), y = await open(g); x.send({ type: "ready" }); y.send({ type: "ready" }); await passLoading(x, y); await x.until(() => x.last.ph === "pick");
x.send({ type: "botfaction", faction: "krasny" }); await wait(300); assert.equal(x.last.botFac, null); console.log("✓ gegen einen Menschen abgelehnt");
for (const c of [a, x, y]) c.close(); process.exit(0);
