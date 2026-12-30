// Server test of the reports of "Tauziehen": accepted once, limited, refused when wrong, visible only to the admin under mode=tug.
// Usage (dev server with DISCORD_FAKE=1, SESSION_SECRET, ADMIN_UIDS=fake:ada): BASE_URL=http://127.0.0.1:8887 node test/rt-tug-report.mjs
import assert from "node:assert/strict";
import { newTugMatch } from "../public/tug-match.js";
import { TUG_LOADOUT } from "../public/tug-cards.js";
const HTTP = process.env.BASE_URL ?? "http://127.0.0.1:8887";

let sent = null;
const real = globalThis.fetch;
globalThis.fetch = async (_url, init) => { sent = init.body; return new Response(null); };
const m = newTugMatch({ seed: 5, loadouts: [TUG_LOADOUT], report: true });
m.act(0, { type: "queue", key: "uzi", d: 1 });
for (let i = 0; i < 600; i++) m.f.step(m.f, []);
m.leave();
globalThis.fetch = real;

const r = await fetch(`${HTTP}/api/auth/fake?name=Ada`, { redirect: "manual" });
const cookie = r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
assert.ok(cookie.includes("hf_session"), "test login needs DISCORD_FAKE=1");
// the test system is closed to anyone not signed in; the live site takes guests
const post = (body, origin = HTTP) => fetch(`${HTTP}/api/tug-report`, { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}) }, body });
assert.equal((await post(sent, null)).status, 403);
assert.equal((await post(sent, "https://example.com")).status, 403);
assert.equal((await post("{}")).status, 400);
assert.equal((await post("x".repeat(5000))).status, 413);
assert.equal((await post(sent)).status, 204);
assert.equal((await post(sent)).status, 429, "no flood");
const body = await (await fetch(`${HTTP}/api/admin/balance?mode=tug&all=1`, { headers: { Cookie: cookie } })).json();
assert.equal(body.excluded.aborted, 1);
assert.equal(body.matches, 0, "a match that was left counts for no quota");
assert.deepEqual(body.filters.kind, ["bot"]);
assert.equal((await (await fetch(`${HTTP}/api/admin/balance?mode=alt&all=1&kind=bot`, { headers: { Cookie: cookie } })).json()).matches, 0, "not mixed");
const full = { ...JSON.parse(sent), result: "win", ticks: 20000 };
await new Promise((r) => setTimeout(r, 21000));
assert.equal((await post(JSON.stringify(full))).status, 204);
const after = await (await fetch(`${HTTP}/api/admin/balance?mode=tug`, { headers: { Cookie: cookie } })).json();
assert.equal(after.matches, 1);
assert.equal(after.units.find((u) => u.key === "uzi").used, 1);
console.log("✓ Meldeweg für Tauziehen");
process.exit(0);
