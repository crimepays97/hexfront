# Roadmap

Stand: 12.12.2026. Spiel „Wüstenfront“ (Auto-Battler für zwei Spieler), Cloudflare Workers + Durable Objects.

## Erledigt

- [x] Repository, Worker und Durable Object `GameRoom` (eine Instanz pro Partie, WebSockets mit Hibernation)
- [x] Deployment über Cloudflare Workers Builds (Lockfile-Fix für `npm ci`)
- [x] Vorlage `hexfrontv0.html` übernommen: Grafik, Kamera, Sound, Kampfsimulation, Sprachen (DE/EN/ZH)
- [x] KI-Gegner durch zweiten menschlichen Spieler ersetzt
- [x] Server-Regeln: Platzieren, Verkaufen, Forschung, „Bereit“, Rundenergebnis, Revanche (`src/game/rules.ts`)
- [x] Neue gegnerische Einheiten bleiben bis zum Kampf verborgen
- [x] Kampf läuft in beiden Browsern mit gemeinsamem Seed; der erste fertige Browser meldet die Überlebenden
- [x] Einladungslink, Platz bleibt nach Reload erhalten (Token), Zuschauer ab dem dritten Beitritt, automatischer Reconnect
- [x] Spieler 2 sieht das Feld gedreht, die eigene Seite ist immer links und blau
- [x] Unit-Tests der Server-Regeln (7 Tests)

## Offen: als Nächstes

- [ ] **End-to-End-Test mit zwei Browsern**: Der Test wurde abgebrochen und ist noch nie gelaufen. Prüfen: Lobby, Platzieren per Klick, Bereit, Kampf, beide Browser melden dasselbe Ergebnis, Runde 2, Reload, Zuschauer, keine Konsolenfehler. Vorschlag: ein Playwright-Skript gegen `npm run dev`.
- [ ] **Live-Version prüfen**: Nach dem Deploy auf workers.dev mit zwei Geräten spielen.
- [ ] **Preview Builds** in Cloudflare aus lassen (Worker mit Durable Objects haben keine Vorschau-URLs).

## Offen: technische Risiken

- [ ] **Abweichende Kampfergebnisse zwischen Browsern**: Chrome, Firefox und Safari können bei `Math.sin`/`atan2`/`hypot` minimal unterschiedlich rechnen, dann laufen die Kämpfe auseinander. Gezählt wird das Ergebnis des zuerst fertigen Browsers. Lösungsideen: den Kampf auf dem Server simulieren (CPU-Limit des Plans beachten) oder beide Meldungen vergleichen und bei Abweichung anzeigen.
- [ ] **Schummeln möglich**: Ein Client könnte falsche Überlebende melden. Lösung wie oben (Server-Simulation oder Abgleich beider Meldungen).
- [ ] **Hintergrund-Tab**: `requestAnimationFrame` pausiert in inaktiven Tabs, der Kampf läuft dort erst beim Zurückkehren weiter. Das stört nicht, weil der andere Browser das Ergebnis liefert, ist aber unschön.
- [ ] **Alte Partien aufräumen**: Den Storage verwaister Durable Objects per Alarm nach X Tagen löschen.
- [ ] **Gegner getrennt**: Anzeigen, wenn der Gegner offline ist (die Verbindungen pro Platz sind im DO bekannt).

## Offen: Spiel und Bedienung

- [ ] Spielernamen eingeben und anzeigen (der Server unterstützt Namen schon, der Client schickt aber keinen)
- [ ] Touch-Bedienung für die Kamera (Drehen/Zoomen gibt es bisher nur mit Maus und Tastatur)
- [ ] Einheitliches Branding: Repo „Hexfront“ oder Spiel „Wüstenfront“?
- [ ] Zeitlimit für die Aufstellungsphase (Durable-Object-Alarm)
- [ ] Lobby/Matchmaking über ein zweites Durable Object
- [ ] Balancing der Einheiten und Upgrade-Kosten mit echten Partien
- [ ] Kampf-Wiederholung und „Überspringen“-Taste
