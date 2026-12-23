# Paket: Guerilla-Biker (Spezialeinheit des Drogenkartells)

**Problem:** Das Drogenkartell hat in der Fraktionswahl nur Platzhalter, keine eigene Einheit.
**Intent:** Eine Spezialeinheit, die den Stil des Kartells trägt und sich anders spielt als alles andere: schnell, billig, nur gegen Infanterie stark.
**Goal:** Wer das Kartell wählt, sieht rechts in Tier I eine goldene Karte „Guerilla-Biker“; die Einheit fährt auf Infanterie zu, gibt Gas, schlägt im Vorbeifahren mit der Machete einen Kopf ab (Ein-Treffer-Tod), schwenkt im Bogen aus und greift neu an. Alle anderen Fraktionen können sie nicht bestellen.

## Werte (Ben, 17.12.2026) und meine Annahmen
- Tempo 130, HP 250, Preis 50.000, Tier I (1 Platz), nur Kartell (`UNIT_FACTION` in `rt-cards.js`, geprüft in `rtApply`, Fehler `faction`).
- Schaden 115: tötet jeden Soldaten mit einem Schlag, auch Aegis (HP 110,0000001), aber nur knapp. Keine Waffe, nur Infanterie als Ziel (`foot`).
- Annahmen von mir (Balance): Sicht 300, Reichweite des Schlags 44 (`BIKE.reach`), Vorbeifahrt-Abstand 24, Vollgas ab 520 Entfernung mit Faktor 1,7, Auslauf 1,2 s im Bogen, Öl 0,15/s. `armor: 1` damit die Javelin sie anvisieren kann; sie schiebt keine Gegner (`spread` überspringt Feindpaare mit Biker).
- Schwäche gewollt: gegen viele Gewehre stirbt sie auf dem Anlauf, in Mengen und gegen wenige Schützen ist sie stark.

## Umsetzung
- Simulation: `bikeCharge` und `BIKE` in `sim.js` (Phasen `in` / `out`, Ereignis `chop`), Formation `ROLE.bik = 'flank'`.
- Modell: `model-biker.js` (Rahmen, Boxermotor mit Rippen, Tank, Ledersattel, Federgabel mit Federn, Rundlampe, Speichenräder, Satteltaschen, Rolle, Fahrer mit Machete); Fahrer, Lenkung, Neigung und Schlag in `poseBiker`.
- Karte: Gold (`hb-gold`), ganz rechts in Tier I, nur sichtbar mit `ctx.faction === 'cartel'`; Icon `motorbike`; Info-Text; Fraktionsauswahl nennt die Einheit.
- Tod des Opfers: `BEHEAD` in `soldier-death.js` — Körper steht kurz, Arme hoch, sackt zusammen und fällt; der Kopf (samt Helm) löst sich bei 0,03 s, fliegt einen Bogen, prallt auf und bleibt vor dem Körper liegen; roter Halsstumpf. Nur Darstellung.
- Tests: `test/guerilla-biker.test.ts` (Werte, Fraktionssperre, Ein-Treffer-Kopfschlag, erneuter Angriff, ignoriert Fahrzeuge, deterministisch), `test/hotbar.test.ts` (Karte nur für Kartell, Gold, Reihenfolge).

## Schlag-Geometrie (Runde 2, 17.12.2026)
- Der Biker zielt auf einen Punkt 30 links vom Ziel (`BIKE.pass`): das Ziel läuft rechts an der Klingenhand vorbei. Ein Modellmaß des Bikers = 3,3 Feldeinheiten; die Klinge reicht seitlich von etwa 19 bis 40.
- Der Schwung läuft auf der Uhr der Simulation (`u.bk` Phase `swing`, `k.t`): Ausholen 0 bis 0,07 s, Treffer bei `tHit` 0,18 s (Klinge zeigt waagerecht nach rechts, Schneide nach vorn, Halshöhe), Nachschwung bis 0,4 s, dann Auslauf im Bogen (`out`). Die Simulation beurteilt den Schlag erst im Treffermoment aus den echten Positionen: Ziel höchstens 26 vor/hinter und 14 neben der Klingenlinie, sonst Fehlschlag und neuer Anlauf.
- Modell: `SWING`-Schlüssel in `model-biker.js`, Klingenlage mit Schneide nach vorn; Ansicht `model-view.html?k=bik&sw=0.18&speed=0.00001` (sw = Zeit im Schwung).

## Sammellager (17.12.2026)
- Der Biker tritt keinem Sammellager bei (`campMember` in `sim.js`). Vorher hielt ihn ein Lager in Reichweite fest, solange keine Infanterie zu sehen war: er patrouillierte dort wie ein Hubschrauber und beendete das Spiel nicht. Jetzt marschiert er ohne Infanterie-Ziel weiter und gewinnt durch Überqueren. Öl: 0,15/s, bei leerem Lager steht er (wie alle Fahrzeuge, gewollt). Test „does not join a rally camp and still wins by crossing".

## Letzte Linie (17.12.2026)
- Der Biker überquert den Zielstreifen nie: er patrouilliert wie der Hubschrauber vor der Linie (`noEnd`, `airLine`), zählt nicht für den Durchbruchsieg und nicht für `front()`/Durchbruch-Wertung. Der frühere Ausschluss aus dem Sammellager ist zurückgenommen. Test „never crosses the last line".
- Reifenspur: ein Motorrad zieht eine Spur in der Mitte, nicht zwei (`dustOf` in `game.js`).

## Fehler 17.12.2026 (Live)
- Kopf fiel nicht ab: der Client erriet den Schützen als nächsten Gegner um den Schlagpunkt (`killerOf`, 90 Einheiten); ein eigener Soldat daneben oder der schon weitergefahrene Biker gab "ak" statt "bik". Jetzt trägt der Schlag den Schützen selbst (`lh.by = "bik"`, `sim.js`).
- Karten-Vorschau drehte sich wild: das Vorschau-Modell bekam kein `t` (Einheitentyp), die Motorrad-Pose addierte ihre Neigung jedes Bild. `card-model.js` übergibt jetzt den Typ und misst das Modell in der echten Sitzhaltung.

## Stand
Gebaut, getestet (289/289), in Modell-, Todes- und Spielansicht gesehen. Nicht gepusht.
Offen: Blut-Spritzer und Ton beim Kopfschlag; Balance im echten Spiel; Karteninfo zeigt „Reichweite 300 / Feuerrate 0,1 s“, was für den Biker nur Sicht und Schlagtakt ist.

## Kopf fällt wirklich ab (17.12.2026, zweiter Anlauf)

Ursache im Spiel, drei Fehler in `soldier-death.js` (`calcHead`/`headStep`): (1) Die Männer sind ein einziges Skinning-Netz, dessen Knochen die Teile-Netze auf der unsichtbaren Ebene 31 sind; der Kopf-Klon lag deshalb auch auf Ebene 31 und war unsichtbar, und `hd.visible = false` versteckte nur den unsichtbaren Knochen, der Kopf blieb am Körper. Jetzt: Klon auf Ebene 0, Kopf im Körper wird auf Größe 0 geschrumpft. (2) (war eine Fehlannahme: `refresh()` rechnet im Rahmen der Leichengruppe, die Positionen waren dort schon richtig.) (3) Der Kopf drehte sich um den Ursprung der Gruppe, eine Kopfhöhe unter dem Hals, und landete deshalb am Körper; jetzt dreht er sich um seine Mitte und landet 14–20 Einheiten vor und 13–19 neben dem Becken, gut sichtbar neben dem Körper. Gesehen im Betrachter (`death-view.html?by=bik&seed=0.5&t=2`, Filmstreifen `strip=8`); ein echter Kopfabwurf im laufenden Spiel ist noch nicht beobachtet.

Live geprüft (Bot-Match, `?pick&debug`): Biker tötet einen Soldaten (`lh.by === 'bik'`), im Renderer hat die Leiche den Kopf-Klon sichtbar (Ebene 0, `hc.visible`), der Kopf im Körper ist auf 0 geschrumpft, die Halswunde sichtbar; neben dem Körper liegt ein kleines braunes Objekt (der Kopf). Messhaken: `window.__hf` (nur mit `?debug`, `game.js`) und `corpses`/`scene` in `window.__hf3d` (`render3d.js`).

## Kurven und Bauzone (17.12.2026)

- **Wendekreis wächst mit dem Tempo:** Drehrate `bikeRate` = Basistempo² / (`BIKE.r0` 60 · Tempo), höchstens `BIKE.turn` 3,4: bei Tempo 130 etwa 2,2 rad/s (Radius 60), bei Vollgas 221 etwa 1,3 (Radius 170), im Marsch 245 etwa 1,15 (Radius 210). Gilt im Angriff, beim Ausschwenken und im normalen Marsch (`turn` in `sim.js`).
- **Patrouille ohne Kanten (`bikePatrol`):** Er biegt eine Kurvenlänge vor der Linie ein, kommt längs der Linie an, fährt auf einer Bahn 20 vor der Linie auf und ab und wendet am Feldende im Halbkreis über die eigene Seite (Rand `2R + 100`); danach schwenkt er auf die Bahn zurück. Gemessen (200 s, Messskript in der Sitzung): größte Drehrate 2,17 rad/s, Bahn x 11100 bei Linie 11120, y 304 bis 4762 im Feld 5064, nie über die Linie.
- **Bauzone:** Der Biker zählt für `fortZone` (rt.js) wie jede Bodeneinheit, die Zone reicht bis zu ihm, auch wenn er vor den anderen steht; Lufteinheiten zählen weiter nicht.

## Absetzen und wiederkommen (Bene 23.12.2026, V663)

Wunsch: doppelte Beschleunigung beim Anfahren; nach dem Kill in hohem Tempo weiter aus der Kampfreichweite, dann Bogen und nächstes Ziel.

**Mittel:** Die Beschleunigung ist ein Grundwert (`BIKE.accel`). Das Absetzen braucht Logik: kein Wert beschreibt „erst weg, dann zurück“. Keine neue Sonderabfrage nach Einheit oder Fraktion; alles steckt in `bikeCharge`.

- **Lebenszyklus:** Hieb tötet → `flee` (0,6 bis 3 s) → `out` (1 s Bogen) → `back` (höchstens 8 s) → Anfahrt. Stirbt das gemerkte Ziel, verschwindet es oder geht es im Nebel verloren, endet `back`. Stirbt der Biker, endet alles mit ihm.
- **Beteiligte:** nur `bik`; Ziele nur Infanterie. Weggefahren wird vor allem, was schießen kann und ihn erreicht (keine Klingen, keine reinen Flugabwehrraketen).
- **Wechselwirkungen:** Verteidigung: keine Jagd, zurück auf den Posten. Letzte Linie: nahe davor bricht das Wegfahren ab, damit er nicht versehentlich verbraucht wird. Häuser: beim Zurückfahren kein Stadtweg, der nach vorn führt. Ohne Modus bleiben Spiele ohne Biker bitgleich (`tactics-measure.mjs hash`: cartel-krasny und plain-city-b unverändert).
- **Sinnprobe:** (a) anderes Spielgefühl: ja, Schlag-und-weg statt Dauerkreisen; (b) ohne die Regel bliebe er im Getümmel; (c) eine Einheit; (d) „Nach jedem Kill fährt er weg und kommt dann wieder.“

**Messung** (fünf Saaten, 90 s): Abstand 2 s nach dem Kill 101 → 354 (ein Biker), 153 → 367 (drei). Kills 1 / 3 / 3 / 9 → 1 / 3 / 3 / 5 (1, 3, 5, 8 Biker gegen 4, 8, 20, 16 Sturmsoldaten): in Gruppen wird er schwächer, weil der zweite Anlauf wieder durchs Feuer führt.

**Abschlussfeld** (Test `test/guerilla-biker.test.ts`):
1. Häuser zwischen ihm und dem nächsten Ziel: er verliert es nicht („comes back for the next man … round the houses“).
2. Kill kurz vor der gegnerischen Linie: er fährt nicht hinüber („does not flee over the enemy’s last line“).
3. Verteidigung: er jagt nicht über das Feld („returns to its post in defence mode“).

## Längere, weichere Anfahrt (V664, Bene 23.12.2026)

Wunsch: 25 % früher Gas, weichere Kurve, 30 % höhere Spitze, Motor heult beim Beschleunigen auf.

- Grundwerte: `see` 875 (vorher Sicht 700), `look` 656 (vorher 525), `BIKE.gas` 3,9 (vorher 3). Neu in der Logik: `BIKE.jerk` 1600, weil eine konstante Beschleunigung keine Kurve ergeben kann; `sightOf` liest `see` (eine Tabellen-Stelle statt einer Sonderabfrage).
- Sinnprobe: gilt nur für den Biker, ändert das Spielgefühl (sichtbarer Anlauf), ein Satz ohne „außer“: „Der Biker sieht seine Beute 875 weit und zieht weich auf 507 hoch.“
- Gemessen (5 Seeds): Gas ab 869 statt 693, steilste Zunahme 642 statt 840 je s; Kills 1/4/3/6 statt 1/3/3/5 (1v4, 3v8, 5v20, 8v16), Verluste gleich.
- Abschlussfeld: (1) Ziel taucht erst nahe auf: die Kurve beginnt bei 0 Beschleunigung und ist nach 0,8 s oben, der Schlag bleibt an `BIKE.tHit` und dem Tempo ausgerichtet; (2) nach dem Ausrollen wieder Gas: `u.bac` wird in der Kehre auf 0 gesetzt, kein Ruck; (3) zwei gleiche Partien bleiben bitgleich (`Math.sqrt` ist exakt). Test `test/guerilla-biker.test.ts` („on the run-up“).
