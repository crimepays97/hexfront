# Paket: Anmeldung (Discord), Name im Hauptmenü, Bereit-Bildschirm, Ende-Fenster mit Replay

- **Problem:** (1) Es gibt keine Konten und keine Statistik. (2) Der Name wird erst nach „Gegner suchen" abgefragt. (3) Ein Match startet, sobald zwei Spieler da sind; man wird überrascht. (4) Eine alte Adresse eines beendeten Spiels zeigt einfach das Ende-Fenster mit „Nochmal", ein Replay gibt es nicht.
- **Intent:** Spieler sind vor dem Match vorbereitet, haben ein Konto mit Sieg/Niederlage-Zahlen, und nichts startet von selbst.
- **Goal:**
  1. Hauptmenü: Namensfeld (Pflicht, die drei Karten bleiben bis dahin gesperrt), Knopf „Mit Discord anmelden" bzw. „Angemeldet als …" mit Abmelden, Knopf „Statistik" (Siege, Niederlagen, letzte Spiele).
  2. Gegen einen Menschen (Gegnersuche und Einladungslink): sobald beide Plätze besetzt sind, erscheint ein Bildschirm „links ich, rechts Gegner" mit kleiner Animation und Knopf „Bereit". Erst wenn beide bereit sind, startet der Countdown. Gegen den Bot startet es wie bisher sofort.
  3. Alte Adresse eines beendeten Spiels: ein Fenster „Das Spiel ist schon zu Ende" mit „Zurück zum Hauptmenü" und „Replay ansehen"; nichts startet von selbst.
  4. Replay: das Match läuft aus Startwert und Log noch einmal ab (nur zuschauen).

## Entwurf

- **Server:** `src/auth.ts` (Sitzungs-Cookie `hf_session`, HMAC-SHA256, Discord-OAuth `identify`), `src/stats.ts` (Durable Object `Stats` mit SQLite: Nutzer, Spiele; keine Cloudflare-Einrichtung nötig), `src/index.ts` (Wege `/api/auth/discord/login|callback`, `/api/auth/logout`, `/api/me`; reicht die geprüfte Kennung per Kopfzeile an den Raum), `src/game-room.ts` (Nachricht `ready`, Feld `ready`, Ergebnis zählt nur, wenn beide Browser denselben Sieger melden; Bot-Spiele zählen getrennt).
- **Geheimnisse:** `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET` als Worker-Geheimnisse (lokal `.dev.vars`, nicht im Repo). `DISCORD_FAKE=1` schaltet nur lokal einen Test-Anmeldeweg frei.
- **Client:** `public/account.js` (Konto laden, Anmelden, Abmelden), `public/start.js` (Name, Anmeldung, Statistik), `public/vs.js` (Bereit-Bildschirm), `public/ended.js` (Ende-Fenster), Replay in `public/rt-session.js` und `public/game.js`.

## Stand

- 14.12.2026 geplant.

## DoD

- Tests grün (`npx vitest run`, `node test/rt-room.mjs` gegen den Dev-Server, E2E).
- Screenshots: Hauptmenü mit Name und Anmeldung, Bereit-Bildschirm, Ende-Fenster, Replay.
- Offen bis Ben handelt: Discord-Anwendung anlegen (Client-ID, Geheimnis, Weiterleitungs-Adressen eintragen).

## Stand 14.12.2026 (gebaut, lokal, nicht gepusht)

- Server: `src/auth.ts`, `src/stats.ts`, Weg `/api/me`, `/api/auth/*`, Bereit-Ablauf und Ergebniszählung in `src/game-room.ts`; Migration v3 (Durable Object `Stats`).
- Client: Name und Anmeldung und Statistik im Menü (`start.js`), Bereit-Bildschirm und Ende-Fenster (`flow.js`, `flow.css`), Replay (`rt-session.js`, `game.js`).
- Dazu: Karten zeigen Preise als „62,7 K“, die Anzahl sitzt oben links (`priceK` in `hotbar.js`, `.hb-count`).
- Getestet: `npx vitest run` 200 grün, `node test/rt-room.mjs` 9 Schritte (mit Bereit), im Browser mit zwei Spielern (Bereit-Bildschirm, Sieg beider Browser zählt in der Statistik, Ende-Fenster, Replay).
- Einrichtung Discord (DEINE HANDLUNG): Anwendung im Discord Developer Portal anlegen, Weiterleitung `https://hexfront.benedict-moebius.workers.dev/api/auth/discord/callback` (und `http://localhost:8801/api/auth/discord/callback`) eintragen, dann `wrangler secret put DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET` (zufällige lange Zeichenfolge). Lokal: `.dev.vars` (gitignoriert) mit `DISCORD_FAKE=1` schaltet eine Test-Anmeldung frei; nie in Produktion setzen.
