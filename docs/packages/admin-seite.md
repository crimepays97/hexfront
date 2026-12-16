# Admin-Seite (geschützt per Discord)

**Problem:** Wir sehen nicht, wer wann spielt, wie viele Leute angemeldet sind und ob sich im Spiel etwas einseitig verschiebt (Fraktionen, Einheiten).
**Intent:** Ben und Bene beobachten laufende Spiele und werten alle Matches gesammelt aus, um Ungleichgewicht früh zu sehen.
**Goal:** `/admin` auf derselben Live-Adresse, nur für Discord-Konten aus der Worker-Variable `ADMIN_UIDS`; zeigt laufende Spiele, angemeldete Spieler, Gesamt-Match-Historie, Fraktions-Quoten und Einheiten-Nutzung mit Schaden.

## Entscheidungen
- Eigener Pfad statt eigener Domain: `https://hexfront.benedict-moebius.workers.dev/admin` (eine eigene Domain bräuchte DNS und einen zweiten Worker; der Schutz ist derselbe).
- Schutz: Seite und `/api/admin/*` laufen im Worker (`run_worker_first`), geprüft wird das signierte Sitzungs-Cookie und die Discord-ID gegen `ADMIN_UIDS` (Text-Variable, kommagetrennt, z. B. `d123…,d456…`; keine Geheimnisse, keine IDs im Repo). Ohne Eintrag kommt niemand hinein; wer angemeldet, aber nicht freigegeben ist, sieht die eigene ID zum Eintragen.
- Daten: bestehende `Stats`-Datenbank; neu `live` (laufende Spiele) und `first_seen`/`last_seen` je Spieler.

## Freigeben
1. Auf `/admin` mit Discord anmelden: die Seite zeigt die eigene ID (`d…`).
2. Cloudflare → Worker hexfront → Einstellungen → Variablen → `ADMIN_UIDS` = beide IDs, Komma getrennt (Typ Text).
