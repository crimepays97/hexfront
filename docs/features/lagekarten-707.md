# 14 neue Lagekarten mit Lageanalyse  (Datei: docs/features/lagekarten-707.md)

## Zweck
Die Karten zum Ziehen sollen in dem Moment kommen, in dem sie etwas nützen, und dem Zurückliegenden eine Chance zum Aufholen geben. Nur im neuen Classic.

## Werte
- Drei Ziehungen: 2:30–4:00, 6:40–8:40, 11:40–14:20 min (`SIT.window`), 15 s zum Wählen, 3 Karten, 1 wählen. Früher bei großem Rückstand, laufendem K.O. oder 75 s ohne Hauswechsel.
- Rückstand = 45 % Punkte, 35 % Häuser, 30 % Armeewert. Ab 0,35 ist die eigene Karte sicher eine Aufholkarte (Einberufung, Leihgabe, Blutrache, Sprengfalle).
- Zahlen je Karte in `SIT.cards` (`public/situation.js`): Chefsache, Sprengfalle, Einberufung, Panzerkeil, Wette, Stadtsteuer, Pipeline-Klau, Panzerknacker, Adlerauge, Katakomben, Leihgabe, Trommelfeuer, Platzkönig, Blutrache. Dazu fünf bekannte Karten: Zwangsräumung, Alles auf Rot, Kopfgeld, Dritter Schlag, Bergung.

## Spielertext
Je Karte ein Satz auf Deutsch und Englisch in `public/situation-ui.js` (`SAY`), aus Sicht des Gegners in `public/sit-info.js`, alle zusammen im Wiki unter „Lagekarten“ / „Situation cards“.

## Stark und schwach gegen
Panzerknacker hilft gegen Fahrzeuge, Adlerauge dem, der hält, Sprengfalle gegen schnelles Einnehmen, Trommelfeuer gegen ein festgefahrenes Zentrum (trifft beide Seiten). Leihgabe und Einberufung helfen dem, dem die Armee fehlt. Eine Karte ohne mögliche Wirkung wird nie gezogen.

## Entscheidungen
- Bene 27.12.2026: Karten kommen nach Lage; Austausch und Leuchtraketen sind entfernt, Dachkommando und Funkstille gibt es im neuen Classic nicht mehr.
- Von der KI gewählt: Ideen, Namen, alle Zahlen, Gewichte und Zeitfenster. Keine Balance-Messung; Bene spielt selbst.
