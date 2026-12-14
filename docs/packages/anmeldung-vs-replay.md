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

## Erweiterung 14.12.2026: Statistikseiten

- **Problem:** Die Statistik im Menü war ein kleiner Kasten (Siege, Niederlagen), das Matchende zeigte nur „SIEG gegen …“. Das Design-Umschalten stand unten im Menü.
- **Intent:** Eigene Statistikseite zum Vergleichen unter Freunden; Matchende und Menü im selben Stil.
- **Goal:** (1) Design-Auswahl oben mittig. (2) Statistikseite im Menü: Überblick, Wirtschaft (verdient, ausgegeben, Arbeiter, Öl gefördert/verkauft/verbraucht), Einheiten (meistgespielt, bestellt, erschienen, Abschüsse, Schaden, verloren), Gegner (Siege : Niederlagen je Spieler und Bot), Rekorde, Rangliste, letzte Spiele. (3) Matchende: Sieg/Niederlage, beide Seiten nebeneinander, Einheiten und beste Einheit, Knöpfe Nochmal, Replay, Spielfeld, Hauptmenü.
- **Bau:** Zähler in `rt.js` (`b.st`, nur durch neue Objekte verändert, weil `rtPreview` Kopien rechnet), `public/match-stats.js` (flache Tabellen je Seite), `public/stats-view.js` und `.css` (beide Seiten), Server `src/stats.ts` (Tabellen `totals`, Spalten `opp_uid`, `dur`; `full()`, `board()`), Weg `/api/stats`.
- **Prüfung der Zahlen:** Jeder Browser schickt mit `over` die Tabellen beider Seiten. Die Summen zählen nur, wenn alle menschlichen Browser dieselben Zahlen melden (`canon`); bei abweichenden Zahlen zählt nur das Ergebnis. Gegen den Bot reicht die Meldung des Menschen, die Zahlen sind dort nicht manipulationssicher (Spaßstatistik).
- **Test-Anmeldung:** erscheint nur noch, wenn Discord nicht eingerichtet ist (vorher lief Ben versehentlich über die Test-Anmeldung).
- **Getestet:** `npx vitest run` 206 grün (neu: `test/match-stats.test.ts`), `node test/rt-stats.mjs` (zwei angemeldete Spieler, übereinstimmende und abweichende Meldung), Browser: Bot-Match bis zum Ende, Endseite, Menü-Seite in Hologramm und Wüste.
- **Nicht getestet:** Tablet und Fenster unter 760 px; Statistik über zwei echte Discord-Konten.

## Erweiterung 14.12.2026: Tablet unten rechts entfernt

- **Problem:** Das alte Tablet passte nicht mehr zum Rest und diente nur noch vier Zwecken: Namensabfrage für Mitspieler per Link, „Warte auf Mitspieler“ mit Einladungslink, Zuschauer-Hinweis und Ende-Anzeige. Aus der Spielersuche kam man nicht zurück ins Menü.
- **Ersatz:** `public/waiting.js` + `waiting.css` (Fenster in der Mitte, gleicher Stil wie Bereit-Bildschirm): Namensfenster, Warte-Fenster mit „Suche abbrechen · Hauptmenü“, Zuschauer-Leiste oben mit Hauptmenü. Das Ende zeigt die Statistik-Endseite (`stats-view.js`), für Zuschauer die Leiste („Spiel vorbei · X hat gewonnen“).
- **Entfernt:** `tablet-lobby.*`, `tablet-battle.*`, das `#tablet`-Element, die Tablet-Regeln in `tablet.css`. Bleiben: `tablet-head.js` (Meldungsleiste), `tablet-system.js` (Werkzeugleiste oben rechts), `tablet-kit.css` (Kartenfarben).
