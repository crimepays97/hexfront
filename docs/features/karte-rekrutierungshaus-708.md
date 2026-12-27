# Rekrutierungshaus (La Familia)

Stufe: neu. Nur im neuen Classic. Für live braucht es das Ja von Bene und Ben.

## Zweck
Der Spawnpunkt von La Familia weiter vorn. Er ersetzt den Spawn-LKW: Ein erobertes Haus wird umgebaut, ab dann kommen neue Einheiten dort heraus.

## Werte
500.000 $, 5 s Umbau, 2.000 Leben. Zum Vergleich: Spawn-LKW 100.000 $, 400 Leben, höchstens 10 Plätze in 20 s und nur Tier I und II; Großer Tunnelausgang von Nunca Voltar 1.000 Leben. Regeln in `public/recruit-house.js` (`REC`, `b.rec`), Haus-Fenster `house-win.js`, Modell `model-recruit.js`, Schlüssel `wrb`.

- Nur auf einem Haus, das man hält. Nicht auf Häusern mit Dachstellung, Lager, Boss oder Stadtbonus.
- Eins je Spieler. Ein neues ersetzt das alte, beliebig oft je Spiel.
- Alle Einheiten kommen an der Tür heraus, auch Fahrzeuge. Im Fenster des Hauses lässt sich auf „Aus der Basis spawnen“ umschalten.
- Der Gegner greift es an wie das Boss-Versteck. Solange es steht, kann er das Haus nicht einnehmen. Ist es zerstört, spawnt alles wieder in der Basis.

## Spielertext
DE: Rekrutierungshaus. Neue Einheiten kommen hier heraus statt in der Basis. Gegner greifen es an; ist es zerstört, ist der Spawn-Punkt weg.
EN: Recruiting house. New units come out here instead of at the base. Enemies attack it; once it is destroyed, the spawn point is gone.

## Stark und schwach gegen
Stark, wenn die Stadt gehalten wird und Nachschub schnell vorn sein soll. Schwach gegen Panzer, Raketenwerfer und Taktikschläge: 500.000 $ sind auf einen Schlag weg.

## Entscheidungen
Bene (27.12.2026): kein Spawn-LKW für La Familia, erobertes Haus für 500.000 $ umbauen, 2.000 Leben, Gegner greifen es an wie das Boss-Versteck, nach der Zerstörung verfällt der Spawnpunkt, beliebig oft wiederholbar.
Von der KI gewählt: 5 s Umbau, eins zur selben Zeit, nicht einnehmbar solange es steht, ausgeschlossene Häuser, alle Einheiten auch Fahrzeuge, Geld zurück, wenn das Haus im selben Moment verloren geht, das Aussehen (Leuchtschild „UNETE!“, schwarze Banner mit goldener Krone, Markise), der Bot baut es, wenn er genug Geld hat.
