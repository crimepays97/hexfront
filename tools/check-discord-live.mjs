// Checks the Discord login of a deployed Hexfront from the outside (no secrets needed). Usage: node tools/check-discord-live.mjs [https://host]
// It finds the mistakes that happened on 16.12.2026: a secret missing, the Client ID replaced by the 64-character "Public Key", a wrong redirect.
// What it cannot see: whether the Client Secret is right. Only a real login shows that (the callback then says why, e.g. "(invalid_client)").
const base = (process.argv[2] ?? "https://hexfront.benedict-moebius.workers.dev").replace(/\/$/, "");
let bad = 0;
const ok = (m) => console.log("✓ " + m);
const no = (m, fix) => { bad++; console.log("✗ " + m + (fix ? "\n    → " + fix : "")); };

const me = await (await fetch(base + "/api/me")).json();
me.discord ? ok("/api/me meldet discord:true") : no("/api/me meldet discord:false", "Secret fehlt: DISCORD_CLIENT_ID und/oder DISCORD_CLIENT_SECRET oder SESSION_SECRET (Typ Secret, Production), dann Deploy");
me.fake ? no("fake:true auf der Live-Seite", "DISCORD_FAKE darf live nie gesetzt sein") : ok("fake:false");

const r = await fetch(base + "/api/auth/discord/login", { redirect: "manual" });
if (r.status === 503) no("Login antwortet 503 (not-configured)", "mindestens eines der drei Secrets fehlt");
else if (r.status !== 302) no("Login antwortet " + r.status + " statt 302");
else {
  const to = new URL(r.headers.get("location"));
  const id = to.searchParams.get("client_id") ?? "";
  /^\d{17,20}$/.test(id)
    ? ok("client_id ist eine Zahl mit " + id.length + " Ziffern (" + id + ")")
    : no("client_id sieht falsch aus (" + id.length + " Zeichen" + (/^[0-9a-f]{64}$/.test(id) ? ", das ist der \"Öffentliche Schlüssel\"" : "") + ")", "DISCORD_CLIENT_ID = die 'Client-ID' aus OAuth2 (19 Ziffern), nicht der Öffentliche Schlüssel");
  to.searchParams.get("redirect_uri") === base + "/api/auth/discord/callback"
    ? ok("redirect_uri = " + to.searchParams.get("redirect_uri"))
    : no("redirect_uri weicht ab: " + to.searchParams.get("redirect_uri"), "bei Discord unter OAuth2 → Redirects zeichengenau eintragen");
  to.searchParams.get("scope") === "identify" ? ok("scope identify") : no("scope ist " + to.searchParams.get("scope"));
  (r.headers.get("set-cookie") ?? "").includes("Secure") ? ok("State-Cookie ist Secure") : no("State-Cookie ohne Secure");
}
console.log(bad ? `\n${bad} Problem(e). Zum Beheben: docs/packages/discord-live-einrichten.md, Abschnitt „Fallen“.` : "\nAlles von außen Prüfbare stimmt. Das Client Secret bestätigt nur ein echter Login im Browser.");
process.exit(bad ? 1 : 0);
