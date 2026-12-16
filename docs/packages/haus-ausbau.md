# Haus-Ausbau: Dach-Stellungen, Besatzung, Bunker

**Problem** Häuser in der Stadt sind nur Ziele zum Einnehmen. Man kann sie nicht anklicken, nichts darauf bauen, und ihr Zustand (HP bis zum Einsturz) ist nicht sichtbar.
**Intent** Häuser sollen taktisch wichtig werden: Hochgelegene Stellungen geben Reichweite, Besatzung hält ein Haus, ein Bunker-Ausbau schützt es.
**Goal** Ein Klick auf ein Haus öffnet ein Fenster mit HP-Balken und Upgrades; die Upgrades arbeiten wie beschrieben in Regeln, Bild und Tests.

## Entscheidungen (Ben 17.12.2026, Fragenblock)

1. Preis der Dach-Upgrades = Kartenpreis wie als Befestigung auf dem Feld.
2. Nur Häuser, die die eigene Seite hält (Flagge in der eigenen Farbe), lassen sich ausbauen.
3. Bunker (Stahlplatten an der Fassade): doppelte HP, 150.000 $, einmalig, optisch eigene Kategorie.
4. Stürzt das Haus ein, sind Aufbauten und Besatzung weg (Soldaten sterben).

## Regeln aus Bens Beschreibung

- Dach-Upgrades: Artillerie, MG-Nest, Panzerabwehr (je Art einmal pro Haus) und Sammellager (Besatzung).
- Sammellager auf einem Haus: höchstens 5 Infanteristen ziehen ins Haus, stehen auf dem Dach und schießen weiter. Nur Infanterie.
- Alles auf dem Dach hat +100 Reichweite (Hochpunkt; seit 17.12.2026 100, vorher 200).
- Das Haus zeigt seine HP (Balken im Fenster und über dem Haus). Es nimmt nur Explosionsschaden (bestehende Regel `cityBlast`).
- Bodeneinheiten schießen nicht aufs Dach. Nur Lufteinheiten (Cobra, Mosquito) greifen Dachstellungen an.
- Bodeneinheiten des Gegners nehmen das Haus ein wie bisher (3 s allein im Bereich); mit dem Einnehmen geht die Dachstellung an den neuen Halter über. Besatzung verhindert das Einnehmen, solange sie lebt (sie steht im Bereich).
- Dach-Aufbauten zählen nicht zu den 5 Befestigungen des Feldes.

## Plan

1. Regeln: `c.up` je Haus (Flags), Aktion `houseup {i, key}`, Dach-Einheiten als `bld`-Einheiten mit `roof`, Reichweite +100, Zielregel (nur Luft), Übergang beim Einnehmen, Einsturz, Besatzung (`c.gar`), Bunker-HP. Tests.
2. Bedienung: Klick auf ein Haus (Picking in `game.js`), Fenster mit HP und Karten, Aktion senden.
3. Bild: Dach-Aufbauten und Besatzung auf Dachhöhe, Stahlplatten, HP-Balken.
4. Abnahme: Screenshot gegen `docs/ui-standard.md`-Stil des Spiels, Tests grün, VERSION anheben.

## Stand

17.12.2026: Plan und Entscheidungen angelegt, Bau beginnt mit Schritt 1.

## DoD

Tests grün; Screenshot der Fenster und des Dachs; `CLAUDE.md` vermerkt; VERSION angehoben; Push nur auf Bens Wort.
