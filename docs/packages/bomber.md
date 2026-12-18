# Bomber (Tier IV, Luft)

**Problem:** Tier IV besteht nur aus dem Mastodon (Boden). Es fehlt eine schwere Lufteinheit, die Bodenziele flächig bombardiert.
**Intent:** Ein Bomber im Stil der Boeing B-17, der Anflüge auf Bodenziele fliegt, Bomben mit sichtbarer Flugbahn abwirft, in weitem Bogen wendet und neu anfliegt. Teuer, durstig, mächtig.
**Goal:** Karte `bmb` (Tier IV, alle Fraktionen) im Spiel bestellbar; Bomber fliegt Anflug → Abwurf → Ausholen → neuer Anflug; Bombe 1500 Schaden bis 100, 500 im Ring 100–150, Häuser mit; schöne Explosion; drei Modelle (lebend, Wrack, vom Pionier repariert); Tests grün; nur auf `staging`, erst nach Abnahme von Ben und Bene nach `main`.

## Entschieden (Ben, 17.12.2026)
- **Vorbild:** Boeing B-17 (vier Propellertriebwerke, zwei je Tragfläche; Ben hatte erst „je eines links und rechts“ gesagt, dann „nimm die B-17“: es werden vier, wie beim Vorbild; Änderung auf zwei ist eine Zeile).
- **Karte:** Tier IV (10 Bestellplätze), 2.000.000 $ (Einheit 1.970.000 + 3 Mann Besatzung je 10.000), 150 Chips, 1500 HP, **Tempo 225** (seit 17.12.2026 VERSION 237 ein Drittel schneller als die Cobra plus 30 %, vorher 173 mit 130), **Öl 4/s** (Cobra 1,5, Mastodon 2,5), für alle Fraktionen bestellbar.
- **Bombe:** 1500 Schaden bis 100 vom Einschlag, 500 im Ring 100–150 (Ring außen, bestätigt), trifft Bodeneinheiten und Befestigungen, beschädigt Häuser wie Artillerie; keine Lufteinheiten, kein Eigenbeschuss. Flugbahn: fällt mit Vorwärtsschwung (Parabel), Fallzeit 0,9 s; Abwurf bei etwa 156 Abstand (Tempo × Fallzeit), Bombenschacht öffnet sich.
- **Verhalten:** Anflug auf das nächste Bodenziel in Sicht, Abwurf, dann Geradeausflug („Ausholen“, 2,4 Wendekreise), weiter Bogen, neuer Anflug; Wendekreis R = 420 (Drehrate = Tempo / R, also wächst der Kreis mit dem Tempo). Ohne Ziel: weiter Patrouillen-Bogen vor der letzten Linie wie beim Biker, nie über die Linie.
- **Drei Modelle (gilt für alle Fahrzeuge):** lebend (`model-bomber.js`), Wrack (`buildWreck`, abgestürzte Maschine), repariert durch den Pionier (`improvise`, Flickwerk). Der Bomber ist reparierbar (`REPAIRABLE`), er stürzt ab und bleibt 60 s als Wrack liegen.

## Plan
1. Regeln in `sim.js`: `UNITS.bmb`, `BMB`, `bomberStep`, Abwurf, `moveDrops`, Wendekreis.
2. Karte: `rt-cards.js`, `rt.js` (VEHICLE), Namen, Beschreibung, Icon, Chip-Preis.
3. Modell lebend, Wrack, repariert (`model-bomber.js`, `models3d.js`).
4. Bomben-Bild und Explosion (`bomb-fx.js`, `game.js`, `render3d.js`), Ton.
5. Tests (`test/bomber.test.ts`), Screenshots, `docs`, `CLAUDE.md`.
6. Push nur auf `staging`.

## Stand
- Plan und Werte stehen (17.12.2026). Regeln, Karte, drei Modelle, Bombe und Explosion gebaut, 9 Bomber-Tests grün. Offen: Gesamtlauf der Tests (Rechner überlastet), Spieltest im Browser, Push auf `staging` auf Bens Wort.

## DoD
- Tests grün, Screenshot Modell (lebend, Wrack, repariert) und Explosion, Bomber auf `nomanstable-test` bestellbar, Zahlen aus `docs` gemessen.
