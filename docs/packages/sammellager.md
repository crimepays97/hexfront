# Sammellager — neue Befestigung (16.12.2026)

**Problem:** Eigene Einheiten laufen ungeordnet Richtung Gegner; der Spieler kann keine Linie halten und keinen Punkt sichern.
**Intent:** Eine Befestigung, die vorbeikommende eigene Einheiten einsammelt und sie als geordnete Stellung halten lässt.
**Goal:** Das Sammellager ist kaufbar und platzierbar wie MG-Nest und Panzerabwehr; eigene Einheiten, die in seine Reichweite 500 laufen, stellen sich nach Einheitentyp in einer Formation auf und halten die Stellung; fällt das Lager, ziehen sie weiter. Belegt durch einen Simulationstest und Bildschirmfotos.

## Entscheidungen (Ben, 16.12.2026)
1. Im Kampf: **Ausfall und zurück** — Einheiten verfolgen Gegner bis Reichweite + 300 (`MARCH_GAP`), aber höchstens `CAMP.leash` vom Lager entfernt, kehren dann auf ihren Platz zurück.
2. Dauer: **bis das Lager fällt oder die Einheit abläuft** (160 s). Fällt das Lager, marschieren alle sofort weiter.
3. Wer kommt: **alle Einheiten inklusive Luft** (Cobra schwebt über dem Lager).
4. Zahlen: **100.000 · 500 HP · zählt zu den 5 Befestigungen · höchstens 2** (`RT.maxPerFort`).
Vorgabe von Ben: Modell etwa so groß wie ein MG-Nest, dekoratives Lager mit Munitionsvorräten, Reichweite 500. Das Lager schießt nicht.

## Plan
1. Simulation (`sim.js`): `UNITS.camp` (`camp: 1`, `bld`, `immobile`, `d: 0`, `r: 500`), kein Schießen. Beitritt: eine eigene bewegliche Einheit im Radius 500 eines fertigen eigenen Lagers bekommt `u.cp` (Lager-ID). Fällt das Lager, wird `u.cp` gelöscht.
2. Formation (`camp-form.js`, reine Funktion, testbar): Plätze nach Rolle, Blick zum Gegner. Vorne Kampfpanzer und Mastodon, dann Nahkampf-Infanterie (Hoodlum, Scorcher, Sturmsoldat) mit Technical und Mosquito an den Flanken, dahinter Grenadier und Javelin, ganz hinten der Scharfschütze, Cobra schwebt über der Mitte. Je Reihe gleichmäßig verteilt, breite Reihen brechen in eine zweite Reihe um; alle Plätze innerhalb von 420 um das Lager.
3. Bewegung: im Schritt der Einheit (`campHold` vor dem Marsch): im Ausfallbereich normale Kampflogik, sonst zum Platz laufen, dort zum Gegnerende ausrichten und stehen. Kein Zufall, Reihenfolge nach ID.
4. Darstellung: Modell `model-camp.js` (Sandsackring mit Lücke, Munitionskisten und Granatenstapel, Tarnnetz mit Teamfarbe, Fässer); Karte in der Befestigungsleiste (`FORT_CARDS`), Name, Info-Text, Symbol.
5. Prüfung: Simulationstest (`test/camp.test.ts`), alle Tests, Screenshot Modell und Formation im Spiel, Konsole ohne Fehler.

## Stand
- [ ] 1 Simulation  - [ ] 2 Formation  - [ ] 3 Bewegung  - [ ] 4 Darstellung  - [ ] 5 Prüfung

## Offen
- Auswahl-Markierung bei gewähltem Lager zeigt die Reichweite 500 (vorhandener Schimmer).
