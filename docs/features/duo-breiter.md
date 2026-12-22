# 2 gegen 2 größer, Menümusik, Action-Bilder in HQ  (Datei: docs/features/duo-breiter.md)

## Antworten
1. In welcher Partie hat dir das gefehlt? Bene (22.12.2026): „Das alte Feld hat die taktischen Möglichkeiten zu sehr eingeschränkt bzw. nicht so starke flankierungen zugelassen, wie das im 2 gegen 2 sein soll“
2. Welche Entscheidung trifft der Spieler dadurch anders? Bene (22.12.2026): „Er zieht es mehr in erwägung, einheiten an den äußeren flanken zu spawnen, um den gegner so zu einer reaktion zu forcieren“
3. Spawn-Pfeil und Tunnel gab es schon: warum nicht das (oder Nester, Spawn-Bereich) verbessern? Bene (22.12.2026): „Weil sich beim playtesten gezeigt hat, dass spielerische änderungen vor allem über die mapgröße geändert werden, da sie maßgeblich einfluss auf die gefechtsdistanzen und situationen nimmt, die durch positionierung am rand entstehen“
4. Wie kontert der Gegner das? (Einwand der KI: beide Gegner könnten dieselbe Außenseite angreifen.) Bene (22.12.2026): „Es können nicht beide dieselbe Außenseite angreifen, da jeder spieler nur jeweils von seiner außenseite bis zur mitte spawnen kann“ (stimmt laut `spawnRange` in `rt.js`; danach Nachfrage zum Konter)
   Nachfrage: Was tut der Spieler gegen einen Gegner, der ganz außen kommt? Bene (22.12.2026): „vor allem im early game ist ein rush über die äußeren flanken eher nutzlos, da die wellengröße zu klein ist, um am mg-nest vorbeizukommen. das kann man punishen indem man kontrolle über die mitte übernimmt“
5. Was wird unübersichtlicher oder überflüssig? (KI nannte Übersicht, Spieldauer, langsame Einheiten.) Bene (22.12.2026): „im gegenteil, es wird übersichtlicher, weil es eine weitere territoriale verteilung gibt. die vergrößerung der stadt war notwendig, um eine kooperation überhaupt sinnvoll zu machen, da zwei spieler auf einmal sonst bei der kleinen kartengröße alles viel zu schnell auf einmal einnehmen können“
6. Woran sehen wir im Test, dass es gut ist? Bene (22.12.2026): „Nachgebessert werden muss noch die Statistikansicht nach dem Spiel - hier werden spieler aktuell nur als Team zusammengefasst und nicht einzeln ihre besten einheiten usw. präsentiert. Spielerisch läuft es schon so, wie wir es erwarten“

## Urteil
Bauen (Urteil der KI nach dem Gespräch). Grund: Die Feldgröße ist ein Grundwert und keine Sonderregel, und Bene begründet sie aus dem Playtest: mehr Raum für Flanken, und zwei Spieler nehmen die kleine Stadt sonst zu schnell ein.
Einwände der KI: (1) Beide Gegner auf derselben Außenseite: widerlegt, jeder spawnt nur vom Außenrand bis zur Mitte. (2) Rechnerisch lassen die Start-Nester am Rand je rund 230 Einheiten frei: laut Bene kommen frühe, kleine Wellen trotzdem nicht vorbei; für spätere, große Wellen offen. (3) Spieldauer mit 5.000 Punkten und Nachteil langsamer Einheiten auf dem breiten Feld: nicht gemessen. Punkte 2 und 3 beim Playtest mit anderen Spielern beobachten, danach balancieren.

## Einpassung
2 gegen 2 nutzt dieselben Regeln, Einheiten und Töne wie 1 gegen 1; neu sind nur Ziel (`HOUSE.targetDuo` 5000), Feldbreite (`RT.hDuo`) und die Endseite je Spieler. 1 gegen 1 bleibt bitgleich. Die Action-Bilder sind reine Optik aus vorhandenen Modellen und Effekten (Hacienda, Atompilz, Wrack, Bomber); keine Werte geändert.

## Spieltest
- Bene nach dem lokalen Ansehen von V587 (22.12.2026): „sieht alles gut aus, kannst pushen“ und „Die Menübilder fügen sich sehr gut in die restliche Slideshow ein. 2 gegen 2 kann noch nachbalanciert werden aber erst nach playtest mit anderen spielern. framework stimmt.“
- Statistik nach dem Spiel: Die KI hat Bene Bilder der Endseite gezeigt (Reiter „Zahlen“ zeigt alle vier Spieler einzeln mit bester Einheit, „Verlauf“ und Lagebriefing nur Teams). Bene: „Passt so“. Nichts geändert.
- Offen: Balance des 2 gegen 2 nach einem Playtest mit anderen Spielern.

Zu früheren Zwischenständen:
- Menümusik: „nein, die musik geht erst los, wenn ich ins bild klicke nach öffnen oder aktualisieren der seite des hauptmenüs“, danach: „so lassen“.
- Atompilz: „bei dem rebellen bild mit dem atompilz muss die flagge weg, die versperrt komplett die sicht auf die atombombe“. Geändert: Flagge und Mast entfernt.
- Hoodlums: „die hoodlums vor dem pickup machen gang signs und heben nicht die hände in die luft“. Geändert.
- Karten: „die karten sehen besser aus aber nutze als hintergrund beim kartell nicht die wüste, das kannst du bei den rebellen machen. beim kartell die hacienda“. Geändert.
