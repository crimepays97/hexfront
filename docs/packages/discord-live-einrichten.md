# Paket: Discord-Anmeldung auf der Live-Seite einrichten

- **Problem:** Auf `https://hexfront.benedict-moebius.workers.dev` fehlt der Knopf „Mit Discord anmelden“. `GET /api/me` antwortet mit `"discord": false`, weil dem Worker `hexfront` im Cloudflare-Konto von Bene drei Geheimnisse fehlen.
- **Intent:** Spieler melden sich mit Discord an, ihre Siege und Statistiken werden gespeichert. Die Zugangsdaten gehören in das Cloudflare-Konto des Besitzers (Bene) und nirgends sonst hin.
- **Goal:** `GET /api/me` liefert `"discord": true`, ein Klick auf „Mit Discord anmelden“ führt zu Discord und danach zurück ins Menü mit „Angemeldet als …“.

## Anweisung für den KI-Agenten von Bene

Du hilfst Bene (Besitzer des Repos und des Cloudflare-Kontos), die Discord-Anmeldung für „No Man's Table“ auf der Live-Seite einzurichten. Der Code ist fertig und live. Es fehlen nur eine Discord-Anwendung und drei Geheimnisse beim Cloudflare-Worker `hexfront`. Antworte auf Deutsch. Führe Bene in kleinen Schritten: immer nur einen Schritt nennen, dann auf sein „fertig“ warten, und bei jedem Klick sagen, wo er ihn findet.

### Feste Regeln

- Zugangsdaten (Client Secret, `SESSION_SECRET`) nie in den Chat, nie in eine Datei, nie in `wrangler.jsonc`, nie in einen Commit. Bene tippt sie direkt in die Cloudflare-Eingabe. Bitte ihn nie, sie dir zu zeigen.
- Ändere keinen Code und pushe nichts. Das hier ist nur Einrichtung.
- `DISCORD_FAKE` darf auf der Live-Seite nie gesetzt werden (nur die Test-Anmeldung für lokal).
- Schlägt etwas fehl: Fehlertext oder Screenshot von Bene ansehen, nicht raten.

### Was der Code erwartet (`src/auth.ts`)

- Drei Secrets beim Worker `hexfront`, Namen genau so: `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET`.
- Anmelde-Weg: `/api/auth/discord/login` → Discord → `/api/auth/discord/callback`. Scope nur `identify` (kein Bot, keine weiteren Rechte).
- Die Rücksprung-Adresse muss bei Discord **zeichengenau** eingetragen sein (https, kein Schrägstrich am Ende):
  `https://hexfront.benedict-moebius.workers.dev/api/auth/discord/callback`

### Schritte

1. **Discord:** <https://discord.com/developers/applications> → „New Application“ (Name z. B. „No Man's Table“) → links „OAuth2“. Unter „Redirects“ die Rücksprung-Adresse von oben eintragen und speichern. Dann die „Client ID“ kopieren (steht oben) und beim „Client Secret“ auf „Reset Secret“ klicken und es kopieren (wird nur einmal angezeigt). Beides nur in der Zwischenablage halten.
2. **Cloudflare:** <https://dash.cloudflare.com> → Workers & Pages → `hexfront` → Settings → Variables and Secrets → „Add“. Drei Einträge vom Typ **Secret** (nicht „Text“):
   1. `DISCORD_CLIENT_ID` = die Client ID
   2. `DISCORD_CLIENT_SECRET` = das Client Secret
   3. `SESSION_SECRET` = ein neuer Zufallswert. Erzeugen und direkt in die Zwischenablage legen, ohne ihn anzuzeigen (PowerShell):
      `-join ((1..48) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) }) | Set-Clipboard`
   Speichern bzw. „Deploy“ klicken und im Reiter „Deployments“ prüfen, dass eine neue Version aktiv ist.
3. **Prüfen** (den Befehl darfst du für Bene ausführen): `curl https://hexfront.benedict-moebius.workers.dev/api/me`
   Erwartet: `"discord":true` und `"fake":false`. Bei `"discord":false` fehlt ein Secret oder die neue Version ist noch nicht aktiv: Namen und Typ „Secret“ prüfen.
4. **Echter Test im Browser:** Live-Seite öffnen, „Mit Discord anmelden“ klicken, bei Discord „Autorisieren“. Danach zeigt das Menü „Angemeldet als <Name>“. Bei „Invalid OAuth2 redirect_uri“ stimmt die Adresse bei Discord nicht zeichengenau (Schritt 1).
5. **Abschluss:** Sag Bene in einem Satz, ob alles geklappt hat, damit er Ben Bescheid geben kann.

## Stand

- 14.12.2026 Ben hat seine lokalen Zugangsdaten gelöscht, Bene richtet die Live-Seite mit seinem Agenten ein. Offen bis `/api/me` `"discord":true` zeigt.

## DoD

- `curl https://hexfront.benedict-moebius.workers.dev/api/me` → `"discord":true,"fake":false`; Anmeldung im Browser klappt, Name erscheint im Menü.
