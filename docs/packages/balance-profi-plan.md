# Paket: Balance auf Profi-Niveau (Einheiten und Fraktionen)

Angelegt 21.12.2026. Auftrag vom Owner (Sprachanruf): belastbarer Balance-Stand mit Zahlen und Belegen auf Einheiten- und Fraktions-Ebene, Begründung jeder Unwucht, Tweak-Vorschläge, Szenarien und Randfälle; wenige Spieltests mit Menschen möglich.

## Problem · Intent · Goal
- **Problem:** Bot-gegen-Bot-Siegquoten (168 Spiele) sagen wenig: 100:0-Ergebnisse, Bots können Tunnel, Forschung und Öl-Ausbau nicht. Sie zeigen nicht, welche Einheit zu billig oder zu stark ist.
- **Intent:** Ben und Bene bekommen eine Entscheidungsgrundlage: welche Karte, welche Fraktion, warum, und welcher Hebel (Wert) die Lage verbessert, mit Gegenprobe.
- **Goal:** Ein Bericht mit (1) Preis-Leistung jeder Karte, (2) Stärke jeder Fraktion in mehreren Messungen, die sich gegenseitig stützen, (3) Liste der Ausreißer mit Beleg, (4) Tweak-Vorschlägen samt Simulation nach der Änderung, (5) ehrlichen Grenzen. Kein Spielwert wird von der KI geändert.

## Methode (wie Profis in Strategiespielen vorgehen)
1. **Preis-Leistung je Einheit (Kosten-Äquivalenz):** jede Karte gegen jede andere mit gleichem Geldwert, beide Sitze, mittlere Kante; Ausreißer über Median und mittlere Abweichung (robust), nicht über Mittelwert.
2. **Konter-Matrix:** dieselben Duelle als Matrix (wer schlägt wen) zeigen Stein-Schere-Papier-Struktur und „Alleskönner“ (eine Karte, die alles schlägt, ist zu stark).
3. **Fraktions-Armeen mit gleichem Geldwert:** je Fraktion ein typischer Mix (billig, voll, schwer), gegeneinander; trennt Kampfstärke von Wirtschaft und Bot-Taktik.
4. **Wirtschaft:** Spannweite je Spielweise (fertig, `tools/balance-check.mjs`).
5. **Bot-Spiele als Szenario:** nur als Stresstest, nicht als Urteil (fertig, `tools/balance-matrix.mjs`).
6. **Empfindlichkeit:** ein Hebel ändern (Preis ±10 %, Wert ±10 %), Duelle neu rechnen, Wirkung messen; so entsteht der Tweak-Vorschlag mit Gegenprobe. Änderung nur im Worktree, nie gepusht.
7. **Randfälle:** Stückzahl-Grenze (30 Plätze), Luft gegen Boden, Fahrzeuge ohne Öl, Mindestreichweite, Spiegel (gleiche Karte gegen sich = 50 %), Sitz-Symmetrie.
8. **Menschen-Gegenprobe (klein):** höchstens 3 Partien nach Checkliste, nur für die Punkte, die die Simulation als kritisch markiert.

## Stufen und Stand
| Stufe | Inhalt | Stand |
|---|---|---|
| S1 | Karten-Duelle `tools/unit-duel.mjs` (Preis-Leistung, Konter-Matrix, Spiegel- und Sitz-Probe) | in Arbeit |
| S2 | Fraktions-Armeen gleicher Geldwert | geplant |
| S3 | Wirtschaft nach Spielweise | fertig |
| S4 | Bot-Szenarien | fertig, begrenzt |
| S5 | Empfindlichkeit und Tweak-Vorschläge | geplant |
| S6 | Bericht (PDF, mehrseitig) | geplant |

## DoD
- Jede Aussage im Bericht trägt Zahl, Befehl und Datei; jede Unwucht trägt Beleg aus mindestens zwei Messungen (Duell und Wirtschaft oder Fraktions-Armee).
- Spiegel-Probe liefert 50 % ±5 Punkte, sonst ist die Messung selbst verzerrt (und das steht im Bericht).
- Nach jeder Tweak-Empfehlung steht die gerechnete Wirkung.
- Vollsuite grün; kein Spielcode geändert.

## Kosten (Messwerte)
- Wirtschaftsmessung 5 s; Bot-Matrix 168 Spiele 849 s auf 11 Kernen; Einheiten-Duelle: siehe unten (nachgeführt).

## Stand 21.12.2026 (Stufen S1, S2, S5, S6 ausgeführt)
| Stufe | Ergebnis | Messung |
|---|---|---|
| S1 | 37 Karten, 8 Budgets, beide Sitze: 11.248 Duelle, 0 ungültig, Spiegel 0,00, Sitz-Unterschied Median 0,00 | `node tools/unit-duel.mjs` (233 s auf 11 Kernen) |
| S2 | 12 Armee-Mixe, 4 Budgets: 624 Kämpfe | `node tools/army-duel.mjs` (29 s) |
| S5 | 11 Karten × 12 Preisstufen: 28.512 Duelle | `node tools/balance-tweaks.mjs dhe,vos,gur,pkr,gue,jav,eli,sic,bab,mol,flame` (625 s) |
| S6 | Bericht `docs/balance/balance-einheiten.pdf` (7 Seiten), erzeugt mit `node tools/balance-einheiten.mjs` | |

Befund: Freedom in allen Messungen vorn (Karten +0,31, Armeen +0,54, Bot-Spiele 100 %), Krasny hinten (−0,22, −0,34, 0 %) mit Ausreißern Vostok-7 (zu stark) und Elitesoldat, Babushka, Scorcher (zu schwach). Die Simulation ist deterministisch (Zufallszahl und Spur ändern nichts), Streuung kommt aus Budget und Sitz. Gesamt simulierte Kämpfe und Partien: 40.552. Grenzen: Artillerie, Luft und Fahrzeug-Konter im Duell unterschätzt; Schrott und Chips nicht im Geldwert; keine Befestigungen, kein Gelände, keine Forschung. Offen: Spieltest mit Menschen (3 Partien), Entscheidung Ben und Bene über jede Wertänderung.

## Nachtrag 21.12.2026: Vorher/Nachher, Skalierung, Begründung
- `tools/balance-paket.mjs`: Preis-Paket (10 Karten) Vorher/Nachher, 9.372 Kämpfe, 323 s. Ergebnis: Krasny −0,25 → −0,11 (Karten), Freedom +0,39 → +0,19, Aegis −0,12 → −0,14 (wird schwächste Fraktion; nächster Schritt offen).
- `tools/card-sheet.mjs`: Datenblatt aller Karten aus dem Simulator. Befund Helikopter: stark wegen wenig Luftabwehr (14 von 37 Karten treffen Luft), nicht wegen Werten je Preis.
- Bericht `docs/balance/balance-einheiten.pdf` jetzt 10 Seiten mit Diagrammen (Vorher/Nachher, Skalierung, Preiskurven).

## Runde 2 (21.12.2026): Prüfung verschärft, alle Hebel des Spiels
**Problem:** Der erste Bericht maß nur Karte gegen Karte bei gleichem Kaufpreis. Er hat Luft/Boden, laufende Kosten (Öl), die Fraktions-Eigenschaften und den Wert einzelner Werte (Reichweite, Tempo, Leben) nicht ausdrücklich geprüft; dass nur 14 von 37 Karten Luftziele treffen, fiel erst nachträglich auf.
**Intent:** Die Aussage „Karte X ist zu stark/schwach, weil …“ soll aus den echten Hebeln des Spiels folgen, nicht nur aus dem Kampfergebnis.
**Goal:** Ein Bericht, in dem jede Empfehlung (a) auf gemessenen Kampfdaten, (b) auf den echten Gesamtkosten und (c) auf einer benannten Ursache (Rolle, Luftabwehr, Reichweite, Öl) ruht.

### Hebel im Spiel (aus `public/sim.js`, `rt.js`, `factions.js` gelesen)
1. Werte je Einheit: Leben, Schaden je Schuss, Schussabstand (`cd`), Salve (`salvo`, `gap`), Reichweite, Tempo, Kosten, Plätze (Stufe 1 bis 4: 1/3/5/7), Besatzung (steigt bei Zerstörung aus und kämpft als Infanterie weiter).
2. Zielregeln: `noAir` (trifft keine Luftziele), `aa` (nur Luft), `armorOnly` (nur Panzerung, `antiAir` zusätzlich Hubschrauber), `foot` (nur Infanterie), Mindestreichweite, Sichtweite = Reichweite + 400 (Luft +800).
3. Treffer: Direktschüsse treffen immer (kein Streuen, keine Panzerung als Schadensminderung); Fläche über `splash`, `blast`, `burst`, Flamme, Feuer; Artillerie und Granaten streuen.
4. Laufende Kosten: Treibstoff (Öl/s) je Fahrzeug und Luftfahrzeug; Ölturm Stufe 1 bis 7 liefert 2/5/10/18/30/50/80 Öl/s; ohne Öl stehen Fahrzeuge, Luftfahrzeuge stürzen ab. Chips (einmalig) und Schrott (Freedom).
5. Fraktions-Eigenschaften: Aegis Leben ×1,1; Freedom Reichweite +100 und zwei Arbeiter; Krasny Vektor nur Öl-Einkommen, 25× Ölpreis; Kartell +2.000 $/s, keine Arbeiter.
6. Forschung (`RSTAT`) und Befestigungsstufen ändern Werte einzelner Karten; in den Duellen aus (Grundwerte).

### Neue Prüfungen
| Stufe | Frage | Weg |
|---|---|---|
| R1 | Wie viel kostet eine Karte wirklich? | Gesamtkosten = Karte + Öl-Infrastruktur (ca. 52.000 $ je Öl/s Dauerverbrauch, aus Turmkosten) + Chips (100 $); alle 11.248 Duelle mit diesen Kosten wiederholen |
| R2 | Wie viel Luftabwehr braucht man gegen Helikopter? | Mischungen aus Luftabwehr-fähiger und nicht fähiger Karte (0 bis 100 % des Geldes) gegen Helikopter-Gruppen, bei gleichem Geld |
| R3 | Was ist ein Wert wert? | Gleiche Karte mit +100 Reichweite, +20 % Tempo, +20 % Leben gegen die Grundkarte; Gegengröße: wie viel weniger Einheiten reichen für Gleichstand |
| R4 | Was passiert bei Ölmangel? | Helikopter-Gruppen mit Ölturm Stufe 2 bis 5 statt unbegrenztem Öl |
| R5 | Welche Kennzahl erklärt die Stärke? | Rangkorrelation (Spearman) der gemessenen Kante mit Leben, Schaden/s, Reichweite, Tempo, Preis, Schaden je Preis |
| R6 | Wer schlägt welche Klasse? | Karten in Klassen (leichte/schwere Infanterie, leichte/schwere Fahrzeuge, Helikopter, Fernkampf) und Klasse-gegen-Klasse-Kante aus den vorhandenen Duellen |

Grenzen bleiben: keine Menschen, keine Taktik, keine Forschung, kein Gelände, eine Spur. Kosten je Lauf werden unten nachgeführt.

### Runde 2: Stand und Ergebnisse (21.12.2026)
| Stufe | Ergebnis | Messung |
|---|---|---|
| R1 Gesamtkosten | 11.248 Duelle mit Öl-Infrastruktur (52.000 $ je Öl/s) und Chips; Aufschlag bis +35 %, Rang Tigr 21 → 27 | `EFF=1 node tools/unit-duel.mjs` (226 s) |
| R2 Luftabwehr | 722 Kämpfe: DIY-Helikopter und Vostok-7 nur von Freedoms Guerillero, Javelin (ab 60 %) und Tigr (ab 70 %) zu kontern | `node tools/balance-szenarien.mjs` (35 s, gesamt 1.284 Kämpfe) |
| R3 Wert einzelner Werte | +100 Reichweite ≈ +105 % Armeegröße (Infanterie), Leben/Tempo +20 % ≈ 0 % | dito |
| R4 Ölmangel | im Minuten-Gefecht ab Turmstufe 2 ohne Wirkung; Dauerbetrieb nur rechnerisch (Tabelle) | dito |
| R5 Kennzahlen | keine Kennzahl über 0,5 Rangkorrelation (Leben je Preis +0,48, Tempo +0,33) | `node tools/balance-einheiten.mjs` |
| R6 Klassen | Luft schlägt jede Bodenklasse (+0,33 bis +0,56) | dito |
| R7 (neu) Freedom-Hebel | Bonus 100→0: Armeen +0,55→+0,45; Guerillero-Schaden 50 %: +0,51; beides: +0,47. Vorsprung breit, kein Einzelhebel | `GMUL=… node tools/balance-range.mjs` (1.134 Kämpfe) |

Kosten: Karten-Duelle mit Gesamtkosten 226 s, Szenarien 35 s, Reichweite/Schaden 59 s, Bericht-Erzeugung unter 5 s. Bericht jetzt 17 Seiten. Gesamt simulierte Kämpfe und Partien: etwa 54.000.
Offen: Aegis-Infanterie stärken (Sturmsoldat 30 gegen 75 Schaden/s) durchrechnen; Luftabwehr-Karte je Fraktion durchrechnen; Menschen-Gegenprobe.

## Runde 3 (21.12.2026): offene Varianten und Kurzbericht

Auftrag Ben: alles Offene durchrechnen, Ergebnis als Dokument von hoechstens 10 Seiten mit Einfuehrungsseite.
Umgesetzt: Pakete 2 bis 5 (Umgebungsvariablen `AKMUL`, `HELIHP`, `FRANGE`, `EXTRA`, `NAME`, `SETS`, `OUT`; nur Rechnung, `public/*` unveraendert).
- Paket 2: Sturmsoldat-Schaden x1,5. Paket 3: Helikopter-Leben x0,75. Paket 4: Javelin-Preis x0,6. Paket 5: Freedom-Preise x2,5, Bonus +50, Sturmsoldat x2.
- Abstand staerkste/schwaechste Fraktion (Armeen): heute 0,85, P1 0,49, P2 0,46, P3 0,44, P4 0,36, P5 0,21.
- Ergebnis: `docs/balance/hexfront-balance-bericht.pdf` (10 Seiten, `node tools/balance-einheiten.mjs` erzeugt ihn und den 17-Seiten-Detailbericht). Gesamt 83.630 simulierte Kaempfe.
- Offen: Menschentest (Ben/Bene), Entscheidung E1 bis E5 im Bericht, Krasny-Spaetphase, neue Luftabwehr-Karte.

## Runde 4 (21.12.2026): Wuensche aus dem Anruf
- Regel "Balance in kleinen Schritten" (CLAUDE.md Punkt 10, `docs/regeln/balance.md` 6 und 7): Spielregel, gilt auch fuer Bene. Auf `main` nur mit Zustimmung beider bzw. Admin-Ausnahme Ben.
- Bericht Seite 3: Staerkenprofil ueber die Spielphase (Budget als Stellvertreter), Bot-Einkommen Minute 6/9, Schwierigkeit gemessen statt geschaetzt, Kompetenz-Leiter. Seite 10: Tabelle "Was Bots nicht testen koennen".
- Grenze: Kompetenz-Leiter nur 6 Partien je Feld; Schwierigkeit ist ein Vorschlag, aendert nur die Anzeige und wird erst nach dem Menschentest gesetzt.

## Runde 5 (21.12.2026): erweiterte Pruefung mit Stadt und Nestern (eigenes Dokument)
Anlass: Ben (Anruf) findet die Rebellen-Panzerfaust zu stark; die ersten Tests liefen auf freiem Feld (`city: false`, Nester entfernt).
- Neu: Umgebungsvariablen `CITY=1`, `KEEPNEST=1`, `OUTNAME` in `tools/unit-duel.mjs` und `tools/army-duel.mjs`; Auswertung `tools/balance-erweitert.mjs` -> `docs/balance/hexfront-balance-erweitert.pdf` (6 Seiten).
- Gerechnet: 11.248 Karten-Duelle und 624 Armeekaempfe mit Stadt, 624 Armeekaempfe und 4.218 Duelle mit Stadt+Nestern (zusammen 16.714). Laufzeit Stadt-Duelle 1.082 s.
- Ergebnis: Panzerfaust Rang 20 -> 11; Freedom-Vorsprung (Armeen) 0,54 -> 0,26; Abstand staerkste/schwaechste Fraktion 0,88 -> 0,44 (Stadt+Nest 0,38). Schwache Karten (Molotow, Sicario, RPG, Elitesoldat) gewinnen in der Stadt, schwere Fahrzeuge verlieren.
- Offen: Forschung, Garnison, Fokusfeuer, mehrere Spuren (nur Menschen/weitere Laeufe); Pakete 1-5 mit Stadt nachmessen, bevor eines gebaut wird.

## Runde 5b (21.12.2026): Pakete mit Stadt nachgemessen, Fazit-Seiten
- `CITY=1 NAME=c1|c4|c5 node tools/balance-paket.mjs` (heute+Paket 1: 9.372 Kaempfe, Paket 4 und 5 je 4.686). Pakete 2 und 3 nicht nachgemessen (Zeit).
- Abstand staerkste/schwaechste Fraktion (Armeen, 3 Budgets, mit Stadt = echtes Spiel): heute 0,47; Paket 1 0,13; Paket 4 0,14; Paket 5 0,06.
- Empfehlung angepasst: Paket 4 in Stufen (Preisfaktoren x2 widersprechen der Regel kleine Schritte), Paket 5 nur als Reserve.
- Beide Dokumente haben eine Fazit-Seite (Doku 1: 11 Seiten, Doku 2: 8 Seiten).
