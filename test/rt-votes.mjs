// Server test of the approvals on the admin page: yes / no / withdraw per admin account and what the open summary says.
// Needs DISCORD_FAKE=1, ADMIN_UIDS=fake:ada,fake:bob and PROXY_UID=fake:ada in .dev.vars. Usage: BASE_URL=http://localhost:8801 node test/rt-votes.mjs
import assert from "node:assert/strict";
const HTTP = process.env.BASE_URL ?? "http://localhost:8801";
const login = async (name) => {
  const r = await fetch(`${HTTP}/api/auth/fake?name=${name}`, { redirect: "manual" });
  return r.headers.getSetCookie().map((x) => x.split(";")[0]).join("; ");
};
const ada = await login("ada"), bob = await login("bob");
const ID = (await (await fetch(`${HTTP}/changes.json`)).json()).items.find((i) => i.status === "test").id; // any change that is on the test system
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

// "Beide einverstanden": only the PROXY_UID account (ada) may enter both approvals; bob's is marked as entered by ada (verbal consent)
const adm = async (cookie) => (await fetch(`${HTTP}/api/admin/approvals`, { headers: { Cookie: cookie } })).json();
const both = async (cookie, on = true) => (await fetch(`${HTTP}/api/admin/approve`, { method: "POST", headers: { Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify({ id: ID, vote: "both", on }) })).status;
const mine = async () => (await adm(ada)).items.find((i) => i.id === ID);
assert.equal((await adm(ada)).ext, "/api/admin/ext.js");
assert.equal(await fetch(`${HTTP}/api/admin/ext.js`, { headers: { Cookie: ada } }).then((r) => r.status), 200);
assert.equal(await both(bob), 400, "another account is answered like for an unknown call");
assert.equal(await fetch(`${HTTP}/api/admin/ext.js`, { headers: { Cookie: bob } }).then((r) => r.status), 404);
assert.equal((await sum()).approvals, 0, "403 changed nothing");
assert.equal(await fetch(`${HTTP}/api/admin/approve`, { method: "POST", body: JSON.stringify({ id: ID, vote: "both" }) }).then((r) => r.status), 401);
assert.equal(await both(ada), 200);
s = await sum();
assert.deepEqual([s.state, s.ok, s.approvals], ["ok", true, 2]);
let m = await mine();
const bobRow = m.by.find((x) => x.uid === "fake:bob"), adaRow = m.by.find((x) => x.uid === "fake:ada");
assert.equal(bobRow.via, "fake:ada", "the note says who entered it");
assert.equal(adaRow.via, null, "ada's own vote has no note");
console.log("✓ Beide einverstanden: nur Proxy-Konto (bob 400), ok:true, Vermerk via");

// nobody else sees a trace: bob's page and API answers (also after the entry) contain nothing of it
await both(ada);
const traces = [];
for (const path of ["/admin.html", "/admin", "/api/admin", "/api/admin/approvals", "/api/admin/pending", "/api/approvals", "/changes.json"]) {
  const r = await fetch(`${HTTP}${path}`, { headers: { Cookie: bob }, redirect: "follow" });
  const t = await r.text();
  const hits = t.match(/proxy|beide einverstanden|both|canProxy/gi) ?? [];
  traces.push([path, r.status, hits.length]);
  assert.equal(hits.length, 0, `trace in ${path}`);
}
console.log("✓ keine Spur für bob:", traces.map((x) => x.join(" ")).join(" | "));
await both(ada, false);
assert.equal(await both(ada, false), 200);
s = await sum();
assert.deepEqual([s.state, s.approvals], ["open", 0]);
console.log("✓ Rücknahme nimmt beide Stimmen zurück");

// bob approved by himself: stays when ada takes back; a rejection of bob's own is never overwritten
await vote(bob, 1); assert.equal(await both(ada), 200);
assert.equal((await mine()).by.find((x) => x.uid === "fake:bob").via, null, "bob's own click stays his own");
await both(ada, false);
s = await sum(); assert.equal(s.approvals, 1, "bob's own approval survives the take-back");
await vote(bob, -1);
assert.equal(await both(ada), 409, "bob rejected himself: not overwritten");
s = await sum(); assert.deepEqual([s.approvals, s.rejections], [0, 1]);
await vote(bob, 0); await vote(ada, 0);
assert.equal((await sum()).state, "open");
console.log("✓ eigene Stimme von bob bleibt; eigene Ablehnung wird nicht überschrieben (409)");

// bob approved an OLDER version himself: the proxy click puts his vote on the current version (and an old rejection does not block)
const SECRET = (process.env.APPROVAL_SECRET ?? (await import("node:fs")).readFileSync(new URL("../.dev.vars", import.meta.url), "utf8").match(/^APPROVAL_SECRET=(.*)$/m)?.[1] ?? "").trim();
const CUR = (await (await fetch(`${HTTP}/changes.json`)).json()).items.find((i) => i.id === ID).version;
const sync = (b) => fetch(`${HTTP}/api/approvals-sync`, { method: "POST", headers: { "x-approval-secret": SECRET, "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.status);
for (const old of [1, -1]) {
  assert.equal(await sync({ id: ID, ver: CUR - 1, uid: "fake:bob", name: "bob", vote: old }), 200);
  assert.equal(await both(ada), 200, `old vote ${old} of bob must not block or stay`);
  s = await sum(); assert.deepEqual([s.state, s.ok, s.approvals, s.rejections], ["ok", true, 2, 0], `old vote ${old}`);
  assert.equal((await mine()).by.find((x) => x.uid === "fake:bob").via, "fake:ada");
  await both(ada, false); await vote(bob, 0); await vote(ada, 0);
}
console.log("✓ alte Stimme von bob (Zustimmung/Ablehnung) zählt nicht: Proxy setzt sie auf die neue Version");
process.exit(0);
