// Counts the rows a Durable Object room writes (Cloudflare bills SQLite storage by rows written: put = 1 row per key, setAlarm = 1 row).
// Usage: node tools/count-writes.mjs <repo-dir> <port> <actions>   (copies <repo-dir> to a temp dir, wraps storage.put/setAlarm with a
// counter, starts `wrangler dev`, plays test/rt-writes.mjs against it, prints rows per phase). <repo-dir> needs node_modules.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";
const [dir, port = "8841", actions = "344"] = process.argv.slice(2);
const src = resolve(dir);
const tmp = mkdtempSync(join(tmpdir(), "count-writes-"));
for (const f of ["src", "public", "wrangler.jsonc", "package.json", "tsconfig.json", "worker-configuration.d.ts"]) if (existsSync(join(src, f))) cpSync(join(src, f), join(tmp, f), { recursive: true });
symlinkSync(join(src, "node_modules"), join(tmp, "node_modules"), "junction");
const p = join(tmp, "src/game-room.ts");
let s = readFileSync(p, "utf8");
const hook = `export class GameRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const st = ctx.storage as any, put = st.put.bind(st), alarm = st.setAlarm.bind(st);
    st.put = (a: any, b?: any) => { console.log("MEASURE rows " + (typeof a === "string" ? 1 : Object.keys(a).length)); return put(a, b); };
    st.setAlarm = (t: any) => { console.log("MEASURE rows 1"); return alarm(t); };
  }`;
if (!s.includes("export class GameRoom extends DurableObject<Env> {")) throw new Error("class header not found");
s = s.replace("export class GameRoom extends DurableObject<Env> {", hook);
writeFileSync(p, s);
const logFile = join(tmp, "wrangler.log");
const w = spawn("npx", ["wrangler", "dev", "--port", port, "--persist-to", join(tmp, "state")], { cwd: tmp, shell: true });
let out = ""; w.stdout.on("data", (d) => (out += d)); w.stderr.on("data", (d) => (out += d));
for (let i = 0; i < 120 && !/Ready on/.test(out); i++) await new Promise((r) => setTimeout(r, 500));
if (!/Ready on/.test(out)) { console.log("wrangler did not become ready:\n" + out.slice(-2500)); spawnSync("taskkill", ["/PID", String(w.pid), "/T", "/F"]); process.exit(1); }
const mark = () => (out.match(/MEASURE rows (\d+)/g) ?? []).reduce((n, m) => n + Number(m.split(" ")[2]), 0);
const BASE = `ws://127.0.0.1:${port}`;
const N = Number(actions);
function client(game, name) {
  const ws = new WebSocket(`${BASE}/api/games/${game}/ws`);
  const c = { ws, seat: null, last: null, msgs: 0, token: null };
  c.ready = new Promise((res) => { ws.onopen = () => { ws.send(JSON.stringify({ type: "join", name, token: process.env.TOKEN_FOR?.[name] })); res(); }; });
  ws.onmessage = (e) => { c.msgs++; const m = JSON.parse(e.data); if (m.type === "joined") { c.seat = m.seat; c.token = m.token; } else if (m.type === "state") c.last = m.state; };
  c.send = (a) => ws.send(JSON.stringify(a));
  c.until = async (f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return; await new Promise((r) => setTimeout(r, 40)); } throw new Error("timeout " + f); };
  return c;
}
const T0 = Date.now(), log = (m) => console.error(((Date.now() - T0) / 1000).toFixed(1) + "s " + m);
const settle = () => new Promise((r) => setTimeout(r, 400));
const game = Math.random().toString(36).slice(2, 12);
const a = client(game, "Ana"), b = client(game, "Bo");
a.ws.onerror = b.ws.onerror = (e) => { console.log("ws error", e.message); process.exit(1); };
log("wrangler ready");
await a.ready; await b.ready; log("connected");
await a.until(() => a.seat !== null && b.seat !== null && a.last?.names?.[0] && a.last?.names?.[1]);
await settle(); const r0 = mark();
a.send({ type: "ready" }); b.send({ type: "ready" });
await a.until(() => a.last?.ph === "pick" || a.last?.loading);
if (a.last.loading) { a.send({ type: "loaded" }); b.send({ type: "loaded" }); await a.until(() => a.last?.ph === "pick" && !a.last.loading); }
a.send({ type: "faction", faction: "aegis" }); b.send({ type: "faction", faction: "cartel" });
log("picked");await a.until(() => a.last?.ph === "tac");log("tac");
a.send({ type: "tactics", keys: ["strike", "emp"] }); b.send({ type: "tactics", keys: ["strike", "emp"] });
await a.until(() => a.last?.ph === "play");
await settle(); const r1 = mark();
log("play");await new Promise((r) => setTimeout(r, Math.max(0, a.last.startAt - a.last.now + 300)));
const r1b = mark();
for (let i = 0; i < N; i++) { (i % 2 ? a : b).send({ type: "action", action: { type: "queue", key: "ak", d: i % 4 < 2 ? 1 : -1 } }); await new Promise((r) => setTimeout(r, 4)); }
await settle(); const r2 = mark();
const spect = [client(game, "Zu1"), client(game, "Zu2"), client(game, "Zu3")];
await Promise.all(spect.map((c) => c.ready)); await settle(); const r3 = mark();
const a2 = new WebSocket(`${BASE}/api/games/${game}/ws`); // a reload of Ana: same token, same name
await new Promise((r) => (a2.onopen = r)); a2.send(JSON.stringify({ type: "join", name: "Ana", token: a.token })); a.ws.close(); await settle(); const r4 = mark();
console.log(JSON.stringify({ actions: N, rowsLobbyAndStart: r1 - r0 + r0, rowsPerAction: +((r2 - r1b) / N).toFixed(3), rowsActionsTotal: r2 - r1b, rowsThreeSpectators: r3 - r2, rowsReload: r4 - r3, rowsTotal: r4, msgsToRoomEstimate: N + 12, msgsFromRoomA: a.msgs }, null, 1));
for (const c of [a, b, ...spect]) try { c.ws.close(); } catch {}
spawnSync("taskkill", ["/PID", String(w.pid), "/T", "/F"]);
process.exit(0);
