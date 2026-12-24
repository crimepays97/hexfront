# Finale: die Tischszene (17.12.2026)

## PIG
- **Problem:** Nach dem Lagebriefing springt das Spiel hart zur Statistik. Der Name „No Man's Table" wird nirgends erklärt.
- **Intent:** Ein kurzes, episches Ende, das den Namen erklärt: Das Schlachtfeld ist ein Tabletop-Spiel, zwei Generäle spielen es.
- **Goal:** Nach Briefing und Schlüsselmoment läuft eine Cutscene von rund 9 s (Esc oder Klick überspringt sie), danach die Statistik wie bisher. Kein Einfluss auf Regeln und Spielstand.

## Drehbuch (Zeiten in Sekunden)
| Zeit | Bild | Ton |
|---|---|---|
| 0,0–2,0 | Die blaue Analyse-Ansicht von oben. Die Kamera hebt sich und fährt zurück, kippt flacher. | tiefes Anschwellen |
| 1,5–4,0 | Die Simulation löst sich auf: ein Ring mit körnigem cyanem Rand läuft vom Feld nach außen und deckt einen Holztisch in einem dunklen Raum auf. Die Analyse-Ansicht weicht nach links zurück, das Feld wird wieder normal. | Knistern, Reveal |
| 3,5–7,0 | Zwei Generäle stehen an den langen Tischkanten (Mütze, Orden, Armbinde in der Teamfarbe), Würfel auf dem Tisch. Sie lachen: Schultern zucken, Kopf zurück, Faust auf den Tisch. Die Kamera schiebt langsam vor. | Lachen (zwei Stimmen) |
| 7,0–8,4 | Abblenden zu Schwarz. | Ausklang |
| 8,4–9,2 | Auf Schwarz: „NO MAN'S TABLE". | |
| 9,2 | Statistik. | |

## Plan
1. `public/finale3d.js`: Tisch, Lampe, Würfel, zwei Generäle (Low-Poly), Auflösung per Shader-Einschub, Kamerapfad, Lachanimation, alles aus einer Zeit `t`.
2. `render3d.js`: `R.finale(t)` (null = aus), stellt Hintergrund, Nebel, Licht beim Start um und mit `applySkin()` zurück.
3. `public/finale.js`: Ablauf, Abblenden, Titel, Überspringen, Lachton; `game.js`: nach Schlüsselmoment statt direkt `showEnd`.
4. Test: Zeitlinie rein (Kamerapfad stetig, Ende erreicht); Browser-Bildfolge bei t = 0, 2, 3, 5, 7, 8,6.

## Stand / DoD
Siehe Commit. Fertig, wenn die Bildfolge stimmt, Esc überspringt, die Statistik danach unverändert erscheint, 334+ Tests grün.

## Nachtrag 17.12.2026
Die Generäle sind keine Eigenbau-Klötze mehr, sondern die Soldatenfiguren des Spiels (`buildSoldier` mit Parameter `general` in `model-soldier.js`: Schirmmütze, Schulterstücke, Orden, Schärpe, Gürtel, Armbinde in Teamfarbe, lachender Mund, Schnurrbart bzw. weiße Koteletten). Die Hände liegen per Greif-Ziel auf dem Tisch; Kamera und Auflösung unverändert (von Ben abgenommen).

## Nachtrag 18.12.2026
Der Titel „No Man's Table“ steht auf Schwarz rund 3 s (Gesamtdauer der Szene 11,9 s statt 9,2 s, `FINALE.total`), blendet am Ende weich aus, dann folgt die Statistik. Die Szene ist nicht überspringbar.

- **17.12.2026 (Ben):** Die Tischszene bleibt hinter der Statistik stehen, abgedunkelt (`keep` in `finale.js`, Klasse `body.endscene`, `#svEnd` 62 % dunkel in `stats-view.css`); sie wird beim Schließen der Statistik wieder abgeräumt (Prüfung im Frame in `game.js`). Gemessen im Browser: Szene sichtbar hinter den Karten, „Spielfeld ansehen“ räumt sie ab.
- **Rekonstruktion (Schlüsselmoment) schneller:** Die Sitzung notiert Abschüsse und alle 900 Ticks eine Spielstand-Kopie schon im laufenden Spiel (`play`/`record` in `rt-session.js`); `prepareHighlight` (`highlight.js`) braucht danach keinen Lauf über das ganze Match mehr, sondern höchstens 900 Ticks je Ausgangsbild. Vorher: drei Läufe, gemessen in node 12 s je 36.000 Ticks (`node` mit `rtAdvance`, 100 Einheiten), also bei 20 Minuten über 30 s. Ohne Notizen (Zuschauer, die mittendrin einsteigen) bleibt der alte Weg. Test: `test/highlight-rec.test.ts` (gleicher Moment, gleiche Ausgangsbilder wie der volle Neuaufbau).

## Nachtrag 24.12.2026: Probe
Nur in Partien mit dem Schalter der Probe (`docs/features/probe-abwurf-akte.md`) lässt sich die Tischszene ab dem zweiten Mal überspringen. Ohne den Schalter gilt weiter die Entscheidung vom 18.12.2026.
