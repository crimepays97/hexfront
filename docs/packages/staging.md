# Testsystem (Staging), Adresse, Rüberziehen

**Problem:** Jede Änderung geht sofort live; unfertige Sachen und die Test-Cheats sehen alle Spieler. Die Adresse trägt einen alten Konto-Namen.
**Intent:** Erst auf einem Testsystem nur für Ben und Bene ausprobieren (auch gegeneinander), dann gebündelt live nehmen; Live ohne Cheats.
**Goal:** Zweiter Worker `hexfront-staging` aus dem Zweig `staging`, nur per Discord für `ADMIN_UIDS` offen; `/admin` zeigt „Offene Änderungen“; `main` ändert sich nur durch Rüberziehen; kürzere kostenlose Adresse.

## Entschieden (Ben, 17.12.2026)
- Zweiter Worker mit eigener Datenbank (Testspiele verfälschen die Live-Statistik nicht).
- Rüberziehen: Liste auf `/admin`, Ben sagt dem Claude „Staging auf Live ziehen“ (kein GitHub-Schlüssel in Cloudflare).
- Alle pushen nur auf `staging`; Regel steht oben in `CLAUDE.md`.
- Adresse: nur der kostenlose `workers.dev`-Teil wird geändert (Konto-Name, siehe unten), Worker-Name und Daten bleiben.

## Einrichtung in Cloudflare (Ben, Konto von Bene)
1. **Adresse kürzen:** Workers & Pages → Übersicht → „Your subdomain“ → Change, z. B. `nomanstable` (frei prüft Cloudflare beim Eintippen). Danach heißen die Adressen `hexfront.nomanstable.workers.dev` und `hexfront-staging.nomanstable.workers.dev`. Die alte Adresse geht dann nicht mehr. Daten bleiben, weil der Worker-Name bleibt.
2. **Discord:** im Developer Portal unter OAuth2 → Redirects beide Rückkehr-Adressen eintragen: `https://<worker>.<name>.workers.dev/api/auth/discord/callback` für Live und Staging; die alten streichen.
3. **Zweiten Worker anlegen:** Workers & Pages → Create → Import a repository → `crimepays97/hexfront`, Worker-Name `hexfront-staging`, Produktions-Zweig `staging`, Deploy-Befehl `npx wrangler deploy --env staging`. Danach Variablen und Secrets wie beim Live-Worker: `ADMIN_UIDS` (beide IDs), `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET` (Typ Secret; Ben trägt die Werte selbst ein).
4. **Live-Worker:** unter Settings → Builds bei Nicht-Produktions-Zweigen „Builds deaktivieren“, damit `staging` dort keine Vorschau baut.
5. **Zweig anlegen:** erledigt Claude beim ersten Push (`git push origin HEAD:staging`).

## Ablauf danach
Arbeiten → Push auf `staging` → Testsystem baut → ausprobieren → `/admin` listet die offenen Änderungen → „Staging auf Live ziehen“ → Live baut.
