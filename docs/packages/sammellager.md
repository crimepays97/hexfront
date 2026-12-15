# Sammellager — neue Befestigung (16.12.2026)

**Problem:** Eigene Einheiten laufen ungeordnet Richtung Gegner; der Spieler kann keine Linie halten und keinen Punkt sichern.
**Intent:** Eine Befestigung, die vorbeikommende eigene Einheiten einsammelt und sie als geordnete Stellung halten lässt.
**Goal:** Das Sammellager ist kaufbar und platzierbar wie MG-Nest und Panzerabwehr; eigene Einheiten, die in seine Reichweite 650 laufen, stellen sich nach Einheitentyp in einer Formation auf und halten die Stellung; fällt das Lager, ziehen sie weiter. Belegt durch einen Simulationstest und Bildschirmfotos.

## Entscheidungen (Ben, 16.12.2026)
1. Im Kampf: **Ausfall und zurück** — Einheiten verfolgen Gegner bis Reichweite + 300 (`MARCH_GAP`), aber höchstens `CAMP.leash` vom Lager entfernt, kehren dann auf ihren Platz zurück.
2. Dauer: **bis das Lager fällt oder die Einheit abläuft** (160 s). Fällt das Lager, marschieren alle sofort weiter.
3. Wer kommt: **alle Einheiten inklusive Luft** (Cobra schwebt über dem Lager).
4. Zahlen: **100.000 · 500 HP · zählt zu den 5 Befestigungen · höchstens 2** (`RT.maxPerFort`).
Vorgabe von Ben: Modell etwa so groß wie ein MG-Nest, dekoratives Lager mit Munitionsvorräten, Reichweite 650. Das Lager schießt nicht.

## Plan
1. Simulation (`sim.js`): `UNITS.camp` (`camp: 1`, `bld`, `immobile`, `d: 0`, `r: 650`), kein Schießen. Beitritt: eine eigene bewegliche Einheit im Radius 500 eines fertigen eigenen Lagers bekommt `u.cp` (Lager-ID). Fällt das Lager, wird `u.cp` gelöscht.
2. Formation (`camp-form.js`, reine Funktion, testbar): Plätze nach Rolle, Blick zum Gegner. Vorne Kampfpanzer und Mastodon, dann Nahkampf-Infanterie (Hoodlum, Scorcher, Sturmsoldat) mit Technical und Mosquito an den Flanken, dahinter Grenadier und Javelin, ganz hinten der Scharfschütze, Cobra schwebt über der Mitte. Je Reihe gleichmäßig verteilt, breite Reihen brechen in eine zweite Reihe um; alle Plätze innerhalb von 420 um das Lager.
3. Bewegung: im Schritt der Einheit (`campHold` vor dem Marsch): im Ausfallbereich normale Kampflogik, sonst zum Platz laufen, dort zum Gegnerende ausrichten und stehen. Kein Zufall, Reihenfolge nach ID.
4. Darstellung: Modell `model-camp.js` (Sandsackring mit Lücke, Munitionskisten und Granatenstapel, Tarnnetz mit Teamfarbe, Fässer); Karte in der Befestigungsleiste (`FORT_CARDS`), Name, Info-Text, Symbol.
5. Prüfung: Simulationstest (`test/camp.test.ts`), alle Tests, Screenshot Modell und Formation im Spiel, Konsole ohne Fehler.

## Stand
- [x] 1 Simulation  - [ ] 2 Formation  - [ ] 3 Bewegung  - [ ] 4 Darstellung  - [ ] 5 Prüfung

## Offen
- Auswahl-Markierung bei gewähltem Lager zeigt die Reichweite 650 (vorhandener Schimmer).

## Nachbesserung 17.12.2026: Einheiten liefen zurück, kreisten oder standen herum

**Problem (Ben):** Einheiten, die in die Reichweite laufen, liefen zurück oder „ganz random“, einige machten gar nichts mehr.
**Ursachen** (beobachtet mit `test/camp-watch.mjs`, 100 s Match mit Stadt):
1. Die Aufstellung wurde bei jedem neuen Mitglied neu verteilt: alle bekamen neue Plätze und liefen los.
2. Fahrzeuge überschossen ihren Platz (enger Ankunftsradius, Wendekreis) und umkreisten ihn; Soldaten zitterten, weil die Abstände kleiner waren als `separate()` verlangt.
3. Umlaufen stehender Fahrzeuge (`steer`) pendelte links/rechts; wer hinter dem Lager seinen Platz hatte, lief geradeaus gegen das Lager.
4. Kam jemand bis auf etwa 60 an seinen Platz und die Nachbarn standen im Weg, schlug nach 8 s das Entklemmen der Sim zu und schickte ihn 18 s im Kreis (Grenzzyklus).
**Maßnahmen:** feste Platznummer je Einheit (`u.sk`, kleinste freie Nummer der Rolle, bleibt bis zum Austritt), Plätze als reine Funktion ohne Zufall und ohne `Math.sin/cos` (`camp-form.js`), Abstände = Körper + `SPACING`, kein Platz im Haus oder im Stadtband, Ankunftsradius je Einheit (Soldat 30, Fahrzeug ≥ Tempo/2,2 + 8) mit Beharrung, Wachhund (2 s ohne Fortschritt nahe am Platz = Platz erreicht, `u.ar = 2`), Ausweichen um das Lager und um stehende Fahrzeuge mit einmal gewählter Seite, Freigabe beim Betreten der Stadt (`u.cpOff`).
**Belegt:** `test/camp.test.ts` (9 Tests, u. a. drei Matches mit Stadt: alle Mitglieder stehen am Ende auf ihrem Platz, ein Überfall wird abgewehrt, alle kehren zurück, größte Entfernung 576 statt 955, zweimal derselbe Verlauf bit-genau). `node test/camp-watch.mjs 100 1500`.
**Grenzen:** Plätze je Rolle begrenzt (Mastodon 2, Kampfpanzer 4, Linie 18, Unterstützung 16, Scharfschützen 14, Flanke 12, Luft 12); wer keinen Platz findet, marschiert weiter. Einheiten, die nicht in Reichweite 650 am Lager vorbeikommen, gehören nicht dazu.


**17.12.2026:** Reichweite von 500 auf 650 erhöht (Ben); `CAMP.leash` (Ausfall-Leine) bleibt 650.

**17.12.2026, Lager in der Stadt:** Vorher überging die Simulation alle Einheiten im Stadtband (`inTown`), ein Lager dort tat nichts. Jetzt nimmt ein Lager im Stadtband die Einheiten im Stadtband auf (ein Lager außerhalb weiter die außerhalb). Statt Reihenplätzen suchen sie Deckung an einer freien Hausecke (`townSpot` in `sim.js`): in Reichweite, in gerader Linie erreichbar, mit Abstand zu den anderen (Soldat 60, Fahrzeug 110), Ecken zur eigenen Basis hin zuerst; dort stehen sie, jeder mit eigenem Blickwinkel, und kämpfen bei Gegnern wie sonst (Ausfall mit Leine 650). Luft nicht. Test `test/camp.test.ts` „camp inside the town“.

**Live geprüft 17.12.2026** (Bot-Match, `?pick&debug`, Lager bei x 4700 im Stadtband, Fenster `window.__hf` zum Bestellen und Setzen): 6 Einheiten traten bei, alle 6 stehen an ihren Plätzen (`ar`). Nur die Stadt-Positionen der Ecken wurden nicht einzeln angesehen.

## Die Männer im Lager stehen nicht steif (17.12.2026)

**Problem:** Soldaten im Lager (draußen und in der Stadt) standen starr auf ihrem Platz und warteten. **Ziel:** sie sichern die Gegend, schauen sich um, wechseln Haltung und Platz.

`campIdle` in `sim.js`: Die Zeit ist in Abschnitte von 4 bis 8 s geschnitten (eigene Länge und Versatz je Mann, nur Ganzzahlen und Tick, keine Zufallszahlen). In jedem Abschnitt tut er eines von fünf Dingen:

1. **Wache** (30 %): der Körper dreht sich in einen eigenen Sektor; an den Flanken schauen die Männer nach außen, in der Stadt deckt jeder seine Ecke.
2. **Umschauen** (25 %): drei bis vier schnelle Blicke wie beim Räumen einer Ecke (`u.pz`/`lookRound`); das räumt auch Nebel (GAZE).
3. **Hocken** (17 %): `u.cs = 1`, gezeichnet als Hocke (`poseSoldier` Parameter `cs`).
4. **Platzwechsel** (18 %): draußen ein Schritt von 46 zur Seite oder nach vorn (höchstens 70 vom Stammplatz, nie auf einen Nachbarplatz oder ins Haus); in der Stadt die nächste Hausecke (`townSpot` mit den belegten Ecken).
5. **Stehen** (10 %): nur die ohnehin vorhandenen kleinen Bewegungen.

Fahrzeuge bleiben unverändert. Tests: `test/camp.test.ts` (Hocken, Umschauen, Platzwechsel, mehrere Blickrichtungen, draußen und in der Stadt, Determinismus).

**Live geprüft** (Bot-Match, Lager in der Stadt bei x 4700): 9 Männer, in 40 s hockten 5, 8 schauten um, 4 wechselten die Ecke, die Blickrichtungen wechselten bei allen.
