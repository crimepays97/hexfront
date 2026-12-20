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
