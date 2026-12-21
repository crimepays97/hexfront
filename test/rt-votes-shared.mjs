// Server test: the votes of the admin page count globally. The test worker keeps them on the live worker (APPROVAL_SECRET).
// Needs two dev servers: live on :8801 and a test worker on :8802 (--var STAGING:1 --var LIVE_ORIGIN:http://localhost:8801), both with
// DISCORD_FAKE=1, ADMIN_UIDS=fake:ada,fake:bob, PROXY_UID=fake:ada and APPROVAL_SECRET in .dev.vars.  Usage: node test/rt-votes-shared.mjs
import assert from "node:assert/strict";
const LIVE = process.env.LIVE ?? "http://localhost:8801", TEST = process.env.TEST ?? "http://localhost:8802";
const login = async (base, name) => (await fetch(`${base}/api/auth/fake?name=${name}`, { redirect: "manual" })).headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
const [adaT, bobL] = [await login(TEST, "ada"), await login(LIVE, "bob")];
const ID = (await (await fetch(`${LIVE}/changes.json`)).json()).items.find((i) => i.status === "test").id; // any change that is on the test system
const vote = async (base, cookie, v) => (await fetch(`${base}/api/admin/approve`, { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ id: ID, vote: v }) })).status;
const sum = async (base) => (await (await fetch(`${base}/api/approvals`)).json()).items.find((i) => i.id === ID);
const adm = async (base, cookie) => (await fetch(`${base}/api/admin/approvals`, { headers: { Cookie: cookie } })).json();
await vote(TEST, adaT, 0); await vote(LIVE, bobL, 0);
assert.equal((await sum(LIVE)).state, "open");

assert.equal(await vote(TEST, adaT, 1), 200);
assert.equal((await sum(LIVE)).approvals, 1, "ada's vote from the TEST page counts on LIVE");
assert.equal((await adm(TEST, adaT)).shared, true);
console.log("✓ Stimme auf der Testseite zählt auf Live");

assert.equal(await vote(LIVE, bobL, 1), 200);
assert.equal((await sum(LIVE)).ok, true);
const seen = (await adm(TEST, adaT)).items.find((i) => i.id === ID);
assert.equal(seen.state, "ok", "bob's vote from LIVE shows on the TEST page");
assert.equal(seen.by.length, 2);
console.log("✓ Stimme auf Live zählt auf der Testseite, zwei Zustimmungen = ok");

assert.equal(await vote(LIVE, bobL, -1), 200);
assert.equal((await adm(TEST, adaT)).items.find((i) => i.id === ID).state, "disputed");
console.log("✓ Ablehnung auf Live macht es auf der Testseite strittig");

// the sync endpoint is closed without the secret, and the test worker has none
assert.equal((await fetch(`${LIVE}/api/approvals-sync`)).status, 403);
assert.equal((await fetch(`${LIVE}/api/approvals-sync`, { headers: { "x-approval-secret": "falsch" } })).status, 403);
assert.equal((await fetch(`${TEST}/api/approvals-sync`, { headers: { "x-approval-secret": "lokaler-test" } })).status, 403);
console.log("✓ Abgleich-Zugang nur mit Geheimwort, nie auf dem Testsystem");

await vote(TEST, adaT, 0); await vote(LIVE, bobL, 0);
assert.equal((await sum(LIVE)).state, "open");

// "Beide einverstanden" on the TEST page lands on LIVE, with the note; bob (no proxy right) gets 400 on both
const bobT = await login(TEST, "bob"), adaL = await login(LIVE, "ada");
const both = async (base, cookie, on = true) => (await fetch(`${base}/api/admin/approve`, { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ id: ID, vote: "both", on }) })).status;
assert.equal(await both(TEST, bobT), 400);
assert.equal(await both(LIVE, bobL), 400);
assert.ok((await adm(TEST, adaT)).ext);
assert.equal((await adm(TEST, bobT)).ext, undefined);
assert.equal(await both(TEST, adaT), 200);
let s = await sum(LIVE);
assert.deepEqual([s.ok, s.approvals], [true, 2], "proxy vote from the TEST page counts on LIVE");
assert.equal((await adm(LIVE, adaL)).items.find((i) => i.id === ID).by.find((x) => x.uid === "fake:bob").via, "fake:ada");
assert.equal(await both(TEST, adaT, false), 200);
assert.equal((await sum(LIVE)).state, "open");
console.log("✓ Beide einverstanden von der Testseite landet auf Live (mit Vermerk), Rücknahme auch");
process.exit(0);
