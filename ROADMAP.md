# Roadmap

Stand: 12.12.2026. Spiel „Hexfront“ (Auto-Battler für zwei Spieler), Cloudflare Workers + Durable Objects.

## Erledigt

- [x] Repository, Worker und Durable Object `GameRoom` (eine Instanz pro Partie, WebSockets mit Hibernation)
- [x] Deployment über Cloudflare Workers Builds (Lockfile-Fix für `npm ci`)
- [x] Vorlage `hexfrontv0.html` übernommen: Grafik, Kamera, Sound, Kampfsimulation, Sprachen (DE/EN/ZH)
- [x] KI-Gegner durch zweiten menschlichen Spieler ersetzt
- [x] Server-Regeln: Platzieren, Verkaufen, Forschung, „Bereit“, Rundenergebnis, Revanche (`src/game/rules.ts`)
- [x] Neue gegnerische Einheiten bleiben bis zum Kampf verborgen
- [x] Einladungslink, Platz bleibt nach Reload erhalten (Token), Zuschauer ab dem dritten Beitritt, automatischer Reconnect
- [x] Spieler 2 sieht das Feld gedreht, die eigene Seite ist immer links und blau
- [x] **Server simuliert den Kampf** (`public/sim.js`, gemeinsam mit dem Client). Clients können keine Ergebnisse mehr melden, und eigene Trigonometrie verhindert Abweichungen zwischen Browsern. Begrenzung: 100 Einheiten pro Spieler (100 gegen 100 rechnet lokal in ca. 1 s; Durable Objects erlauben standardmäßig 30 s CPU)
- [x] Kampf läuft nach Echtzeit und holt nach einem Hintergrund-Tab auf
- [x] Alte Partien werden 7 Tage nach der letzten Aktivität per Alarm gelöscht (Partien aus früheren Versionen erst, nachdem sie noch einmal geöffnet wurden)
- [x] Anzeige, wenn der Gegner offline ist
- [x] Spielernamen eingeben und anzeigen
- [x] Touch-Bedienung für die Kamera (1 Finger verschieben, 2 Finger zoomen/drehen/neigen)
- [x] Einheitlicher Name „Hexfront“
- [x] Zeitlimit von 120 s für die Aufstellung (pausiert, solange ein Spieler offline ist)
- [x] Matchmaking „Gegner suchen“ über das Durable Object `Lobby`
- [x] Kampf-Wiederholung und „Überspringen“-Taste
- [x] Spielfeld 50 % breiter (900 statt 600 quer zur Kampfrichtung)
- [x] Panzer: Nachladezeit 2,4 s, Schaden 60, Explosion mit Ton, Feuerball, Rauch und Krater (kein Flächenschaden)
- [x] Fensterfüllendes Spielfeld mit Vollbild-Knopf; größere Fenster zeigen mehr Gelände
- [x] Reichweitenkreis beim Platzieren (Touch: solange der Finger ruhig liegt)
- [x] Werte-Kasten beim Klick auf eine Einheit, Verkaufen über den Knopf darin
- [x] Rückgängig/Wiederherstellen in der Aufstellung (Knöpfe, Strg+Z, Strg+Y)
- [x] Unit-Tests (15) und End-to-End-Test mit zwei Browsern (`npm run test:e2e`, lokal mit Chrome)

## Offen

- [ ] **Live-Version prüfen**: Nach dem Deploy auf workers.dev mit zwei Geräten spielen, auch auf einem echten Touch-Gerät. Dabei die CPU-Zeit der Kämpfe in den Worker-Logs ansehen.
- [ ] **Preview Builds** im Cloudflare-Dashboard aus lassen (Worker mit Durable Objects haben keine Vorschau-URLs).
- [ ] **Balancing** der Einheiten und Upgrade-Kosten mit echten Partien.
- [ ] Firefox und Safari von Hand testen (der End-to-End-Test lief nur mit Chrome).
