# UI-Zuordnung: Tablet, Hologramm am Objekt, Tischtaste

Stand 12.12.2026, nur gelesen (index.html, game.js, base.js, tablet*.js/css, unit-holo.js, instruments*.js, render3d.js, yard.js, e2e nur Orientierung). Nichts gemessen oder im Browser gesehen; Aussagen zum Verhalten stammen aus dem Code.
Frage von Ben: Welche UIs aufs Tablet, welche als Hologramm ueber das Feld? Prinzip: Wer ins Feld schaut, soll fuer Objekt-Bedienung nicht aufs Tablet schauen muessen, besonders im Gefecht.

## Kurzfazit

Die Einheiten-Info als Hologramm ist richtig; es fehlt aber noch an drei Stellen: Fahrzeug-Besatzung (Besetzen/Aussteigen) gibt es nur im Fuhrpark-Reiter, Rueckmeldungen zum Platzieren landen als Toast im Tablet-Kopf statt am Cursor, und die Basis-HP steht nur klein im Tablet-Kopf. Strategie (Kaufen, Forschung, Fabrik-Planung, Lobby, Ergebnis) gehoert aufs Tablet; alles, was ein Objekt im Feld betrifft und im Gefecht Zeitdruck hat, gehoert ans Objekt oder an den Tischrand. Dazu kommen mehrere Doppelungen (Kaserne als Menue und Reiter, Einladungslink zweimal, Fahrzeug-Aktionen in Reiter und Hologramm), die zuerst aufgeraeumt werden sollten.

## Inventar mit Ist und Soll

Phasen: L Lobby, A Aufstellung, K Kampf, E Ergebnis. Ort: T Tablet, H Hologramm an Einheit, Tt Tischtaste, O Overlay im Bild, HUD Bildschirmrand (nicht Tablet).

| Element | Zweck | Phase | Ist | Bezug | Soll und Begruendung |
|---|---|---|---|---|---|
| Namensabfrage `#gate` | Name vor Verbindung | L | T | global | T. Einmalig, kein Feldbezug |
| Lobby `#scrLobby`: Plaetze, Link | Mitspieler einladen | L | T | global | T |
| Zuschauer `#scrSpect` | Status | alle | T | global | T |
| Reiter Rekrutieren (Soldaten, Arbeiter, Alle) | kaufen, Sammelbefehle | A | T | global | T. Planung, kein Zeitdruck. "Alle": Rueckzug-Schwelle, Alles reparieren |
| Reiter Waffen (Kaufen, Lager, Hof) | Waffen kaufen, ausgeben, Trupp platzieren | A | T | global, Hof teils Objekt | T. Trupp-Platzieren ok, Einzelne ueber H |
| Reiter Fuhrpark (Kaufen, je Fahrzeug) | Fahrzeug kaufen, besetzen, platzieren, Rueckzug, reparieren, verkaufen | A | T | Objekt (Fahrzeug im Parkplatz) | Kaufen: T. Je-Fahrzeug-Aktionen: nach H (siehe Doppelungen) |
| Reiter Gebaeude | Fabrik/Wirtschaft bauen | A | T | Gebaeude (nur Kauf) | T fuer Kauf; Betrieb am Gebaeude (s. u.) |
| Reiter Forschung | Stufen kaufen | A | T | global | T |
| Kaserne-Menue (`#mod`, Klick aufs Gebaeude) | Soldat, Arbeiter, Luftschlag | A | T (Kontext-Ansicht) | Gebaeude | Luftschlag: H an Kaserne; Rekrutieren entfaellt (Reiter reicht) |
| Fabrik-Menue (`#mod`) | Produktion, Upgrades, Ausbau | A | T | Gebaeude | T. Etwa 8 Zeilen Tabelle, zu viel Text fuer H |
| Wirtschafts-Menue (`#mod`) | 3x3 Platzhalter-Forschung | A | T | Gebaeude | T. Ohne Wirkung ("Platzhalter") |
| Einheiten-Info `#uholo` | Werte, Rueckzug, Evakuieren, Verkaufen, Reparieren, Umbenennen | A, K | H | Einheit | H (entschieden). Lueckenhaft, s. Maengel |
| Gekaufte Einheit "zum Platzieren" (Ghost, `S.sel`) | Einheit am Cursor, Klick setzt | A | O (3D-Ghost) | Position | O. Gut; Gueltigkeit nicht sichtbar |
| Platzierungshinweise `#msg` (Hälfte, zu nah, Feld) | Fehlermeldung | A | T (Toast im Kopf) | Position | O am Cursor/Ghost rot. Blick aufs Tablet ist falsch |
| Luftschlag-Ring und Zielwahl | Ziel setzen | A | O (Ring) + Hinweis `aim` im Toast | Position | O. Ring ok; Hinweis ans Ziel/Cursor |
| HP-Balken `ox`, Stufe I-III | Zustand je Einheit | A, K | O ueber Einheit | Einheit | O. Bleibt |
| Reichweiten-Ring (angeklickte Einheit) | Reichweite zeigen | A, K | O (3D-Ring) | Einheit | O. Bleibt |
| Basis-HP `#hMe`, `#hFoe` mit Namen, Arbeiter | Siegzustand | alle | T (Kopfzeile, 12 px) | Basen im Feld | Zahl bleibt T; zusaetzlich Balken/Marker an den Basen (O) |
| Rundennummer `#hRnd` | Orientierung | alle | T | global | T |
| Zeitlimit `#timer` | Aufstellungs-Countdown | A | T (Kopf) | global, Zeitdruck | Tt/Tischrand oder Feldrand; bei <=10 s gross. Nicht im Tablet |
| Gegner-Status `#opp` (Lampe, Text) | bereit, platziert, offline | alle | T | global | T. Lampe zusaetzlich am Gegner-Platz moeglich, niedrig |
| Banner `#bn` (Runde, Sieg, Kampf) | Einblendung | A, K | T (Streifen oben im Inhalt) | global, teils Basis | T. "Gegner-Basis verliert N" optional an Basis |
| Kampf-Bildschirm: Zeit, Balken, Zaehler | Status | K | T | global | T. Reicht; Zaehler optional im Feldrand |
| Tempo-Abstimmung (Text) + Taste `#spdKey` | doppelte Geschwindigkeit | K | Tt + T-Text | global | Tt. Text im Tablet doppelt die Taste |
| `#skip` (Ueberspringen) | Kampf lokal beenden | K | T | global | T |
| `#rep`, `#sp` (Wiederholen, Tempo x1/x2/x4) | Replay | A, E, Replay | T (`#dact`, Kampf-Bildschirm) | global | T |
| Ergebnis `#fin`, `#finClosed` | Sieg/Niederlage, Nochmal | E | T | global | T |
| Tasten Rueckgaengig, Neues Spiel, Bereit | Hauptaktionen | A, E | Tt (+ Zwilling im Tablet-Fuss in flat, Strg+Z) | global | Tt. Passt |
| Geld (7-Segment) | Kontostand | alle | Tischrand (Tablet nur flat) | global | Tischrand. Passt |
| Werkzeugleiste `#tools`: Sprache, Ton, Suchen, Link; `#helpBtn`, `#help` | Einstellungen | alle | HUD oben rechts | global | In der Aufgabe als "Tablet" gedacht, im Code HUD-Rand. Beibehalten oder bewusst ins Tablet legen (Entscheidung Ben) |

## Verschieben aufs Feld (priorisiert)

| Prio | Aufwand | Was | Warum |
|---|---|---|---|
| hoch | klein | Besetzen, Aussteigen, Platzieren fuer Fahrzeuge im Parkplatz in `yardActions` (base.js:316) ergaenzen | Das Hologramm zeigt "Besatzung 1/3", bietet aber keinen Weg, sie zu fuellen; nur der Fuhrpark-Reiter kann das |
| hoch | klein | Platzier-Rueckmeldung am Cursor: Ghost rot bei `placeErr`, Kurztext am Cursor statt `#msg` | Meldung im Tablet liest niemand, der aufs Feld klickt |
| hoch | mittel | Basis-HP als Balken/Zahl an beiden Basen im 3D-Feld | Kampfziel ist die Basis; heute nur 12-px-Zahl im Tablet-Kopf |
| hoch | mittel | Gefecht: "Alle zurueckrufen/evakuieren" als Taste am Tischrand (neben Tempo) und Panel-Anker ruhig halten | Heute nur einzeln per Klick; `uholo` folgt jedem Bild der Einheit (`game.js:303`), ein bewegtes Ziel verschiebt die Knoepfe unter der Maus (nicht getestet) |
| mittel | klein | Zeitlimit an den Tischrand oder Feldrand, ab 10 s auffaellig | Countdown ist Zeitdruck, braucht Blick im Feld |
| mittel | mittel | Luftschlag: Kauf, Ziel setzen/aendern als kleines Hologramm an der Kaserne | Objekt und Ziel liegen im Feld; heute Umweg Kaserne-Klick, Kontext-Ansicht im Tablet, zurueck ins Feld |
| niedrig | klein | Rueckzug-Stufe als kleines Zeichen am HP-Balken | Eingestellte Stufe ist nirgends im Feld lesbar |
| niedrig | klein | "Gegner-Basis verliert N" kurz an der Basis statt nur im Band | Ergebnis gehoert zum Objekt |
| niedrig | mittel | Fabrik-Menue verkleinern (nur +1/+5 je Waffe) und als Hologramm | Nur sinnvoll, wenn Text deutlich schrumpft |

## Bleibt aufs Tablet

- Lobby, Name, Einladung, Zuschauer, Ergebnis, Wiederholen, Ueberspringen, Banner.
- Reiter Rekrutieren (Soldaten, Arbeiter, Alle), Waffen, Fuhrpark-Kaufen, Gebaeude-Kauf, Forschung: Planung ohne Zeitdruck, viel Text.
- Fabrik-Menue und Wirtschafts-Menue (Kontext-Ansicht): Tabellen, nur in der Aufstellung.
- Rundennummer, Gegner-Status, Kampf-Zeit und -Zaehler.

## Doppelungen und Maengel

1. **Kaserne doppelt:** Soldat und Arbeiter stehen im Reiter Rekrutieren und im Kaserne-Menue (`barracksMenu`, `recruitTab`). Einzig der Luftschlag ist nur im Menue, im Reiter nirgends auffindbar.
2. **Fahrzeug-Aktionen doppelt:** Deploy, Reparieren, Verkaufen, Rueckzug stehen im Fuhrpark-Reiter und im Hologramm (`yardActions`); Besetzen/Aussteigen nur im Reiter (tote Ende im Hologramm).
3. **Soldaten-Hof doppelt:** Waffe geben/abgeben/Verkaufen im Hologramm einzelner Soldaten und im Reiter Waffen (Hof, Lager); sinnvoll nur, wenn klar ist: Hologramm einzeln, Tablet Menge.
4. **Einladungslink doppelt:** `#invCopy` in der Lobby und `#inv` im HUD.
5. **Gebaeude zweigeteilt:** Kauf im Reiter Gebaeude, Betrieb per Klick aufs Gebaeude; der Reiter sagt nur "Klick auf die Fabrik". Das Wirtschafts-Menue ist ein Platzhalter ohne Wirkung.
6. **Hinweis im Tablet:** "Eigene Einheit anklicken: Rueckzug oder Evakuieren" steht im Kampf-Bildschirm, den man im Kampf nicht ansieht.
7. **Tempo doppelt:** Taste am Tisch und Zaehler/Hinweis im Kampf-Bildschirm.
8. **Hologramm beim Platzieren:** Klick auf eine Hof-Einheit setzt `S.sel` (Ghost) und oeffnet `#uholo` zugleich; der erste Feldklick schliesst die Info. Funktioniert, ist aber doppelte Rueckmeldung.
9. **Zu weit weg im Gefecht:** Tablet (Rueckzug-Hinweis, Zeit, Zaehler, Skip, Tempo-Text), Basis-HP, Gegnerlampe.
10. **Hilfe/Einstellungen** liegen im HUD, nicht im Tablet; Aufgabentext und Code weichen ab.
11. `#center` aus der Aufgabenliste gibt es im Code nicht mehr.

## Regeln fuer kuenftige UI

1. Objektbezogene Bedienung schwebt am Objekt; globale Strategie liegt auf dem Tablet.
2. Was im Gefecht Zeitdruck hat, darf nie ein Tablet-Wechsel sein (Objekt-Hologramm oder Tischtaste).
3. Jede Funktion hat genau einen Ort; Tablet-Reiter und Hologramm duplizieren keine Knoepfe, sondern teilen sich Menge (Tablet) und Einzelstueck (Hologramm).
4. Hologramm-Panels bleiben klein: hoechstens etwa 6 Wertzeilen und 2 Knopfreihen, Tabellen gehoeren aufs Tablet.
5. Rueckmeldung erscheint dort, wo der Blick ist (Cursor, Ghost, Objekt), nicht im Tablet-Kopf.
6. Kaufen und Planen ist Tablet, Setzen und Befehlen ist Feld.
7. Sammelbefehle fuer alle Einheiten gehoeren an den Tischrand, nicht in eine Liste.
8. Ein Hologramm-Panel steht still, solange es bedient wird, auch wenn das Objekt sich bewegt.
9. Anzeigen, die nur Zustand melden (Zeit, HP, Zaehler), sitzen am Objekt oder Tischrand, das Tablet zeigt sie hoechstens zusaetzlich.
10. Jede Aenderung der Zuordnung wird mit Screenshot im Browser abgenommen (docs/ui-standard.md).

Geprueft gegen: Quelltext public/ (Stand der Sitzung) · Offen: Verhalten im Browser nicht gemessen (Panel-Folgen im Gefecht, Lesbarkeit der Basis-HP), Entscheidung Ben zu Einstellungen im HUD oder Tablet.
