# Testsystem (Staging), Adresse, Rüberziehen

**Problem:** Jede Änderung geht sofort live; unfertige Sachen und die Test-Cheats sehen alle Spieler. Die Adresse trägt einen alten Konto-Namen.
**Intent:** Erst auf einem Testsystem nur für Ben und Bene ausprobieren (auch gegeneinander), dann gebündelt live nehmen; Live ohne Cheats.
**Goal:** Zweiter Worker `nomanstable-test` aus dem Zweig `staging`, nur per Discord für `ADMIN_UIDS` offen; `/admin` zeigt „Offene Änderungen“; `main` ändert sich nur durch Rüberziehen; kürzere kostenlose Adresse.

## Entschieden (Ben, 17.12.2026)
- Zweiter Worker mit eigener Datenbank (Testspiele verfälschen die Live-Statistik nicht).
- Rüberziehen: Liste auf `/admin`, Ben sagt dem Claude „Staging auf Live ziehen“ (kein GitHub-Schlüssel in Cloudflare).
- Alle pushen nur auf `staging`; Regel steht oben in `CLAUDE.md`.
- `hexfront` soll nirgends mehr in der Adresse stehen. Kostenlos geht bei Cloudflare nur `NAME.KONTO.workers.dev` (zwei Teile vor `workers.dev`, eine einteilige Adresse gibt es nur mit gekaufter Domain oder als `pages.dev`, das Durable Objects nicht trägt). Gewählt: Worker `nomanstable` (Live) und `nomanstable-test` (Test), Konto-Teil möglichst kurz, gewählt: `winningson`. Adressen dann `nomanstable.winningson.workers.dev` und `nomanstable-test.winningson.workers.dev`.
- **Preis dafür:** Ein Worker lässt sich nicht umbenennen. `nomanstable` ist ein neuer Worker mit neuer, leerer Datenbank: Konten-Statistik und Match-Historie von heute sind weg (Discord-Anmeldung selbst bleibt, die Konten legen sich beim nächsten Login neu an).

## Einrichtung in Cloudflare (Ben, Konto von Bene), in dieser Reihenfolge
1. **Konto-Teil ändern (erledigt 17.12.2026, jetzt `winningson`; der alte Worker `hexfront` läuft bis zum Löschen unter `hexfront.winningson.workers.dev`):** Workers & Pages → Übersicht → „Your subdomain“ → Change (kurz, gewählt: `winningson`; Cloudflare prüft, ob frei). Ab dann geht die alte Adresse nicht mehr.
2. **Live-Worker neu:** Create → Import a repository → `crimepays97/hexfront`, Worker-Name `nomanstable`, Zweig `main`, Deploy-Befehl `npx wrangler deploy`. Secrets `ADMIN_UIDS`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `SESSION_SECRET` setzen (Ben tippt die Werte selbst).
3. **Test-Worker neu:** wie 2, Worker-Name `nomanstable-test`, Zweig `staging`, Deploy-Befehl `npx wrangler deploy --env staging`, dieselben vier Secrets.
4. **Discord:** Developer Portal → OAuth2 → Redirects: `https://nomanstable.<konto>.workers.dev/api/auth/discord/callback` und `https://nomanstable-test.<konto>.workers.dev/api/auth/discord/callback` eintragen, die alten streichen.
5. **Alten Worker `hexfront` löschen**, sobald der neue läuft.
6. **Bei `nomanstable`** unter Settings → Builds die Builds für Nicht-`main`-Zweige ausschalten.

Der Zweig `staging` entsteht beim ersten Push (`git push origin HEAD:staging`, macht Claude).

## Ablauf danach
Arbeiten → Push auf `staging` → Testsystem baut → ausprobieren → `/admin` listet die offenen Änderungen → „Staging auf Live ziehen“ → Live baut.
