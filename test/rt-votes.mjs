// Server test of the approvals on the admin page: yes / no / withdraw per admin account and what the open summary says.
// Needs DISCORD_FAKE=1 and ADMIN_UIDS=fake:ada,fake:bob in .dev.vars. Usage: BASE_URL=http://localhost:8801 node test/rt-votes.mjs
import assert from "node:assert/strict";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801";
const login = async (name) => {
  const r = await fetch(`${HTTP}/api/auth/fake?name=${name}`, { redirect: "manual" });
  return r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
};
const ada = await login("ada"), bob = await login("bob");
const ID = "bomber";
const vote = async (cookie, v) => (await fetch(`${HTTP}/api/admin/approve`, { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ id: ID, vote: v }) })).status;
const sum = async () => (await (await fetch(`${HTTP}/api/approvals`)).json()).items.find((i) => i.id === ID);
await vote(ada, 0); await vote(bob, 0);
assert.equal((await sum()).state, "open");

await vote(ada, 1);
assert.equal((await sum()).ok, false, "one approval is not enough");
await vote(bob, 1);
let s = await sum();
assert.deepEqual([s.state, s.ok, s.approvals, s.rejections], ["ok", true, 2, 0]);
console.log("✓ zwei Zustimmungen: ok");

await vote(bob, -1);
s = await sum();
assert.deepEqual([s.state, s.ok, s.approvals, s.rejections], ["disputed", false, 1, 1]);
console.log("✓ einer zu, einer ab: strittig, nicht ok");

await vote(ada, -1);
s = await sum();
assert.deepEqual([s.state, s.ok, s.approvals, s.rejections], ["rejected", false, 0, 2]);
console.log("✓ beide ab: abgelehnt, bleibt in der Liste (status test)");
assert.equal(s.status, "test");

await vote(ada, 0);
s = await sum();
assert.equal(s.state, "rejecting");
await vote(bob, 0);
assert.equal((await sum()).state, "open");
console.log("✓ Stimmen lassen sich zurücknehmen");

assert.equal(await vote(ada, 5), 400, "a wrong vote value is refused");
assert.equal(await fetch(`${HTTP}/api/admin/approve`, { method: "POST", body: "{}" }).then((r) => r.status), 401, "signed out: refused");
// the old form of the call still works
const old = await fetch(`${HTTP}/api/admin/approve`, { method: "POST", headers: { Cookie: ada, "Content-Type": "application/json" }, body: JSON.stringify({ id: ID, on: true }) });
assert.equal(old.status, 200);
assert.equal((await sum()).approvals, 1);
await vote(ada, 0);
console.log("✓ falsche Werte und fehlende Anmeldung werden abgewiesen, alte Aufrufform geht noch");
process.exit(0);
