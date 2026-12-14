# Paket: Discord-Anmeldung auf der Live-Seite einrichten

- **Problem:** Auf `https://hexfront.benedict-moebius.workers.dev` fehlt der Knopf „Mit Discord anmelden“. `GET /api/me` antwortet mit `"discord": false`, weil dem Worker `hexfront` im Cloudflare-Konto von Bene drei Geheimnisse fehlen.
- **Intent:** Spieler melden sich mit Discord an, ihre Siege und Statistiken werden gespeichert. Die Zugangsdaten gehören in das Cloudflare-Konto des Besitzers (Bene) und nirgends sonst hin.
- **Goal:** `GET /api/me` liefert `"discord": true`, ein Klick auf „Mit Discord anmelden“ führt zu Discord und danach zurück ins Menü mit „Angemeldet als …“.

## Was der Code erwartet (`src/auth.ts`)

- Geheimnisse (Typ Secret, Name genau so): `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET` (langer Zufallswert, nur für die Live-Seite).
- `DISCORD_FAKE` darf auf der Live-Seite nie gesetzt sein (das ist nur die Test-Anmeldung für lokal).
- Login-Weg: `/api/auth/discord/login` → Discord → `/api/auth/discord/callback`. Die Rücksprung-Adresse wird aus der Adresse der Seite gebildet und muss bei Discord **zeichengenau** eingetragen sein: `https://hexfront.benedict-moebius.workers.dev/api/auth/discord/callback`.
- Scope: nur `identify`. Kein Bot, keine weiteren Rechte.
- Nichts davon in Dateien, `wrangler.jsonc`, Commits oder den Chat schreiben.

## Ablauf

1. Discord Developer Portal: Anwendung anlegen, Client ID und Client Secret holen, Redirect eintragen.
2. Cloudflare: Worker `hexfront` → drei Secrets setzen.
3. Neue Version live schalten (beim Speichern eines Secrets im Dashboard geschieht das von selbst, sonst „Deployments“).
4. Prüfen: `/api/me` und ein echter Anmeldeversuch.

## Stand

- 14.12.2026 Ben hat seine lokalen Zugangsdaten gelöscht (`.dev.vars`), Bene richtet die Live-Seite mit seinem Agenten ein (Prompt in der Nachricht an Bene).

## DoD

- `curl https://hexfront.benedict-moebius.workers.dev/api/me` → `"discord":true,"fake":false`; Anmeldung im Browser klappt, Name erscheint im Menü.
