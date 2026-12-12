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
- [x] **Währung in USD**: Startkapital 10 Mio., je Runde +2 Mio. Soldat 10.000, Panzer 500.000, Hubschrauber 1.000.000.
- [x] **Basis mit Rekrutierung** vor jeder Runde (auch vor der ersten): Soldaten kommen in den Hof, Geräte in den Fuhrpark.
- [x] **Bewaffnung** über die Basis: AK-47 oder M-16. Bewaffnete Soldaten gehen aufs Feld oder in ein Fahrzeug.
- [x] **Besatzungen**: Panzer 3, Hubschrauber 2, Flugabwehr 2, Artillerie 3, MG-Nest 2.
- [x] **Brennende Fahrzeuge**: Unter 10 % HP brennen sie und stehen still; die Besatzung steigt aus. Bewaffnet kämpft sie weiter, unbewaffnet flieht sie zur Basis.
- [x] **Rückzug**: Je Einheit einstellbar, ab welcher Gesundheit sie zur Basis zurückzieht. In der Basis ist sie unverwundbar und nimmt nicht mehr teil.
- [x] **Reparatur**: Schäden bleiben erhalten und kosten anteilig zum Kaufpreis Geld.
- [x] **Basisschaden** zählt nur Einheiten, die am Ende im Feld stehen.
- [x] **MG-Nest**: stark gegen Infanterie, schwach gegen gepanzerte Ziele.
- [x] **Balance**: Hubschrauber dreifache HP und mehr Reichweite, Flugabwehr mehr Reichweite.
- [x] **Besatzungen unbewaffnet**: Sie steigen aus und laufen zur Basis, sie kämpfen nicht weiter.
- [x] **Befehle im Kampf**: Angeklickte Einheit zurückziehen (mit Fahrzeug) oder evakuieren (Fahrzeug bleibt liegen). Kämpfe laufen dafür live bei Tempo ×1.
- [x] Tempo in den Einheiten-Werten; auf dem Rückzug 20 % schneller.
- [x] M-16 doppelt so teuer (4.000 USD) und 10 % mehr Schaden.
- [x] Mindestabstand beim Aufstellen (50 Feldeinheiten).
- [x] **Waffenfabrik** (5 Mio. USD, Ausbau 2 Mio. USD bis Stufe 4): 10 Waffen je Stufe und Runde, zu einem Fünftel des Ladenpreises; Upgrades Zielfernrohr, Schnellfeuer, Panzerbrechend.
- [x] Ladenpreise AK-47 50.000 USD, M-16 200.000 USD, damit sich die Fabrik lohnt.
- [x] Basis aufgeräumt: nur eine Kaserne, gekaufte Gebäude kommen dazu.
- [x] Frontlinie 25 % breiter (Feld 2400 × 1688).
- [x] Gebäude als große Module hinter der Basis; Kaserne und Waffenfabrik werden per Klick bedient.
- [x] Panzergranaten treffen Panzer 2,5-fach; Forschung endet bei Stufe III, Stufe neben der Lebensleiste.
- [x] Soldaten marschieren aus der Kaserne in den Hof, lassen sich anklicken, benennen und einzeln ausrüsten; Bewaffnen/Besetzen führt direkt zum Platzieren.
- [x] Ein Waffenlager für gekaufte und produzierte Waffen; Trompete bzw. Trommelwirbel beim Rekrutieren.
- [x] Balance: AK-47 50.000 USD (Fabrik 15.000), M-16 100.000 USD (Fabrik 30.000), Fabrik 30 Waffen je Stufe, höchstens Stufe 3.

## Ausbaustufe Wirtschaft und Taktik

- [x] Knappere Wirtschaft: 1 Mio. USD Start; Einkommen 750.000 USD, jede Runde 250.000 USD mehr; Waffenfabrik 1,5 Mio. USD.
- [x] Arbeiter: im Menü „Rekrutieren“ (früher „Infanterie“) anwerben, bringen jede Runde Geld. Dort gibt es nur Arbeiter und Soldaten.
- [x] Waffenfabrik kostet 25.000 USD Betriebskosten pro Runde.
- [x] Knopf „Alle bewaffnen“: verteilt die Waffen aus dem Lager auf unbewaffnete Soldaten.
- [x] Schrotflinte: ihr Träger läuft schneller, hat weniger HP und tötet Soldaten auf kurze Distanz sofort.
- [x] Minigun-Panzer: schnell, stark gegen Infanterie und schwach gepanzerte Fahrzeuge, schwach gegen Panzerung.
- [x] Artillerie: 20 % niedrigere Feuerrate.
- [x] Powerup Luftschlag: 500.000 USD in der Kaserne, Zielbereich auf der Gegnerseite, schlägt in den ersten 5 Sekunden ein, verheerend gegen Ungepanzertes.
- [x] Wirtschaftsgebäude mit Skill-Trees (Geld, Produktion, Taktik), zunächst als Platzhalter mit Beispielideen.
- [x] Evakuierte Fahrzeuge und MG-Nester bleiben stehen und können neu besetzt werden; das MG-Nest kann sich nicht zurückziehen.
- [x] Minigun-Panzer 40 % mehr HP; Infanterie 15 % weniger Reichweite, ohne Panzerbrechend 20 % Schaden an Panzerung.
- [x] Arbeiter stehen hinter der Fabrik und hacken Steine.
- [x] Fahrzeuge und Geschütze gibt es nur mit genug freien Soldaten, die sofort einsteigen.
- [x] Bis zu 50 Arbeiter; die des Gegners sind jederzeit sichtbar.
- [x] Arbeiter bringen 50.000 USD je Runde.
- [x] Luftschlag: kleinerer Zielkreis, stärker gegen Gepanzertes, 1,5 Mio. USD.
- [x] Kampfpanzer: ein Direkttreffer tötet Soldaten, 20 % Splash im kleinen Radius.
- [x] Soundtrack (Entwurf 1) läuft in Schleife; Lautstärke für Musik und Effekte.
- [x] Grafikoptionen für schwache GPUs: Auflösung 100/75/50 %, Schatten an/aus.
- [x] Siegbonus: 20 % vom Wert aller gegnerischen Verluste, mit goldener Einblendung.

## Offen

- [ ] **Live-Version prüfen**: Nach dem Deploy auf workers.dev mit zwei Geräten spielen, auch auf einem echten Touch-Gerät. Dabei die CPU-Zeit der Kämpfe in den Worker-Logs ansehen.
- [ ] **Preview Builds** im Cloudflare-Dashboard aus lassen (Worker mit Durable Objects haben keine Vorschau-URLs).
- [ ] **Balancing** der Einheiten und Upgrade-Kosten mit echten Partien. Bekannt: Infanterie ist im Verhältnis zum Preis viel stärker als Panzer (30 Soldaten für 330.000 USD schlagen einen Panzer für 500.000 USD).
- [ ] Firefox und Safari von Hand testen (der End-to-End-Test lief nur mit Chrome).
