// Server test of the mode Classic (public/probe.js): every match one against one has its rules, also on the live site; the rematch with the same faction, the score of the day.
//   BASE_URL=http://127.0.0.1:8797 node test/rt-probe-room.mjs
import assert from "node:assert/strict";
import { passLoading } from "./rt-helpers.mjs";
const HTTP = process.env.BASE_URL ?? "http://127.0.0.1:8797", tag = Math.random().toString(36).slice(2, 7);
const login = async (name) => { const r = await fetch(HTTP + "/api/auth/fake?name=" + name, { redirect: "manual" }); return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "); }; // the test system lets only signed-in players in
const client = async (game, name, more = {}) => {
  const cookie = await login("Ada"); // the one account of .dev.vars that may play there
  const ws = new WebSocket(`${HTTP.replace(/^http/, "ws")}/api/games/${game}/ws`, { headers: { cookie } }), c = { seat: null, last: null };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "joined") c.seat = m.seat; if (m.type === "state") c.last = m.state; };
  c.send = (m) => ws.send(JSON.stringify(m)); c.close = () => ws.close();
  c.until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 40)); } throw new Error("timeout: " + JSON.stringify(c.last)?.slice(0, 600)); };
  await new Promise((r) => { ws.onopen = r; }); c.send({ type: "join", name, ...more }); await c.until(() => c.seat !== null && c.last); return c;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const g = "pr" + Math.random().toString(36).slice(2, 12), a = await client(g, "pa" + tag), b = await client(g, "pb" + tag);
a.send({ type: "ready" }); b.send({ type: "ready" }); await passLoading(a, b);
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
await a.until(() => a.last.ph === "tac"); a.send({ type: "tactics", keys: ["strike", "emp"] }); b.send({ type: "tactics", keys: ["emp", "gunship"] });
await a.until(() => a.last.ph === "play"); assert.equal(a.last.probe, true); assert.equal(b.last.probe, true); console.log("✓ Partie laeuft mit probe =", a.last.probe);
const over = async (w) => { a.send({ type: "over", winner: w, tick: 500 }); b.send({ type: "over", winner: w, tick: 500 }); await a.until(() => a.last.ph === "over"); await wait(200); };
await over(1);
assert.deepEqual(a.last.series, [0, 1]);
const seed = a.last.seed;
a.send({ type: "restart", keep: true }); b.send({ type: "restart", keep: true }); await a.until(() => a.last.ph !== "over");
if (a.last.ph === "pick") for (const c of [a, b]) c.send({ type: "loaded" });
await a.until(() => a.last.ph === "play"); assert.deepEqual(a.last.factions, ["aegis", "cartel"]); assert.deepEqual(a.last.tactics, [["strike", "emp"], ["emp", "gunship"]]); assert.notEqual(a.last.seed, seed); console.log("✓ Nochmal: gleiche Fraktionen und Schlaege, neue Karte, ohne Wahlbildschirm");
await over(0); assert.deepEqual(b.last.series, [1, 1]); console.log("✓ Tagesstand 1 : 1");
a.send({ type: "restart", keep: true }); b.send({ type: "restart", keep: false }); await passLoading(a, b); await wait(200);
assert.equal(a.last.ph, "pick"); b.send({ type: "faction", faction: "freedom" }); await a.until(() => a.last.ph === "tac"); b.send({ type: "tactics", keys: ["emp", "nuke"] });
await a.until(() => a.last.ph === "play"); assert.deepEqual(a.last.factions, ["aegis", "freedom"]); assert.deepEqual(a.last.tactics, [["strike", "emp"], ["emp", "nuke"]]); console.log("✓ einer behaelt, der andere waehlt neu");
const d = await client("pd" + Math.random().toString(36).slice(2, 12), "pd" + tag, { size: 4 }); assert.equal(d.last.probe, false); console.log("✓ zwei gegen zwei: ohne");
for (const c of [a, b, d]) c.close(); process.exit(0);
