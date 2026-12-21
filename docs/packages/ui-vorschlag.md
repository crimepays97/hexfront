# Paket: Ingame-UI neu ordnen (Vorschlag, Mock)

Stand 21.12.2026: Mock fertig, nichts im Spiel gebaut. Auftrag von Ben (Sprachanruf 21.12.2026).

## PIG
**Problem:** Das Ingame-UI wirkt kleinteilig und „nach Browser-Game": 8 Einzelelemente, verstreut über alle Ränder (oben links 4+4 Knöpfe, oben mittig Score, rechts Mitte Ressourcen, links unten Einheiten, rechts unten drei Kaufboxen, daneben Strategie-Kasten und Werkzeugleiste).
**Intent:** Look (dunkles Braun, Messing/Gold, Kartenbilder) bleibt; Platzierung und Gruppierung folgen bewährten Strategiespiel-Mustern, damit man schneller erfasst, was wo ist.
**Goal (prüfbar):** HUD-Fläche deutlich unter dem Ist-Wert; ein Kaufband statt drei Boxen; Ressourcen in einer Leiste; Minimap als Überblick; alle Elemente in drei Zonen (oben, unten, Ecke unten links).

## Messung Ist (1600x900, Terra Firma, Bot-Partie)
HUD-Boxen zusammen ca. 46 % der Fläche (Summe der Boxgrößen aus dem Screenshot, 1280x720-Maße): Einheiten 16,3 · Gebäude 6,7 · Befestigungen 5,9 · Taktik 2,3 · Ressourcen 6,3 · Score 5,4 · Strategie 0,9 · Menü, Kamera, Werkzeuge ca. 2,2. Rest siehe `ist.jpg`.
Mock: Leiste oben 6,1 % + Minimap-Block 3,5 % + Kaufband ca. 14,6 % = ca. 24 %. Regel aus der Recherche war ≤ 22 %; Abweichung ehrlich: 2 Punkte drüber (Befehl zur Messung: Boxgrößen im `mock.html`, `#top`, `#mini`, `#band`).

## Was zusammengehört (Gruppierung)
1. **Geld:** Konto, Öl, Chips, Einkommen je Sekunde: eine Leiste oben links. Quicksell wird zum Klick auf Öl/Chips (heute zwei Extra-Knöpfe).
2. **Spielstand:** Zeit, Spieler, Häuserbalken, Punkte: oben mittig, in derselben Leiste.
3. **System:** Grafik, Sprache, Ton, Hilfe, Tempo: oben rechts; die Testknöpfe (+1/−1 Mio) in ein gestricheltes „TEST"-Menü.
4. **Kaufen:** Einheiten, Gebäude, Befestigungen, Taktik: ein Band unten mit vier Reitern (Tasten 1–4), alle Karten gleich groß (84 px), Tierfarbe als Unterkante, Taste links oben, Chips/Limit rechts oben, Details nur im Tooltip.
5. **Überblick:** Minimap (neu, Wunsch Ben 21.12.) in der Ecke unten links; darunter Ansicht (N/A/Action/Kino) und Strategie als kleine Icon-Gruppen.

## Minimap (Wunsch Ben)
Top-down, nur Umrisse (Feld, Häuser), eigene Einheiten als leuchtende Punkte in der eigenen Farbe, Punktgröße = Gewicht der Einheit, aufgedeckte Gegner poppen rot auf, Nebel (dunkel) mit weichen Sichtkreisen, weißer Kamera-Ausschnitt; leichter 3D-Eindruck durch Neigung und Schatten, gezeichnet bleibt es 2D. Im Mock mit erfundenen Beispielpunkten (nicht aus dem Spiel). Offen: Klick-zum-Springen, Größe des Feldes im Spiel (Seitenverhältnis), Ping-Meldungen.

## Referenzen
`ui-vorschlag/referenzen.md` (11 Such-/Abrufrunden, Zahlen in % sind Schätzungen, nur drei Prinzipien mit zwei Quellen). Kerngedanken: ein Ankerplatz für Befehle unten, Ressourcen oben in fester Reihenfolge, einheitliche Karten, Details per Tooltip, Hotkeys sichtbar.

## Dateien
`ui-vorschlag/mock.html` (Vorschlag/Ist-Stand/Zonen umschaltbar, Reiter 1–4, Tooltip), `ist.jpg`, `szene.jpg`, `referenzen.md`. Ansehen: `python -m http.server 8890` im Repo-Wurzelordner, dann `http://127.0.0.1:8890/docs/packages/ui-vorschlag/mock.html`.

## Offen / Grenzen
Kartenbilder sind Ausschnitte aus dem Ist-Screenshot; Hotkeys Q-W-E… sind ein Vorschlag, nicht die heutigen; Einheitenübersicht, Forschung, Hausfenster und Endscreen sind nicht Teil dieses Mocks. Tablet/Touch (`touch.css`) und kleine Fenster nicht geprüft.

## Kosten
Referenz-Agent: 104.000 Token, 71 s. Mock und Messung in der Hauptsitzung (nicht einzeln gemessen).

## DoD
Ben bestätigt die Richtung (Mock) → Umsetzung in `game.js`/CSS in Schritten (zuerst Leiste oben, dann Kaufband, dann Minimap) mit Standbildern gegen den Mock, Tests, Push erst nach Rückfrage.

## Entscheidung Ben 21.12.2026 und Einbauplan (Runde 3)

Freigabe: `docs/packages/ui-vorschlag/mock3.html` (Commit e5b5dfa9) wird ins Spiel eingebaut. Verbindlich sind:
1. Look der ersten Fassung (Blockpanels, Farben, Schrift wie `mock.html`), nicht die Glas-Varianten aus `mock2.html`.
2. Kaufband mit vier Reitern im Kopf (Einheiten, Gebäude, Befestigungen, Taktik), Hinweistext "Karte anklicken oder Taste drücken" entfällt.
3. Minimap unten links, darunter die Ansichten (Normal, Analyse, Action, Kino). Strategie (3 Knöpfe, größer) in einer eigenen Leiste ÜBER der Minimap.
4. Über dem Kaufband eine Wellen-Leiste: die Wellen nacheinander, neueste links, mit Gesundheits- und Lebensdauer-Balken. Das Verhalten bleibt wie in `public/wave-bar.js` (Bene, V533-V536: Klick wählt, Rechtsklick Strategie-Menü, Doppelklick Kamera).
5. Obere Leiste leerer: Grafik, Sprache, UI zurücksetzen, Testknöpfe hinter das Zahnrad. Spielstand oben Mitte im Aufbau des Ist-Standes (Namen, Uhr, Häuser-Balken, Punkte-Balken, Welle-Balken).
6. Offen, später: Minimap anklickbar (Kamera springt). Nicht Teil von Schritt 1 bis 3.

Schritte (nacheinander, ein Schreiber, nach jedem Schritt Standbild gegen den Mock, Tests, lokaler Commit):
- S1: obere Leiste (Geld/Öl/Chips, Spielstand, Zahnrad-Menü mit den verschobenen Einstellungen).
- S2: Kaufband (Reiter im Kopf, einheitliche Karten) plus Wellen-Leiste darüber (vorhandene `wave-bar.js` umhängen, nicht neu schreiben).
- S3: Minimap (Draufsicht, Umrisse, eigene Einheiten als Leuchtpunkte nach Gewicht, aufgedeckte Gegner, Nebel/Sicht), Ansicht darunter, Strategie-Leiste darüber.
Grenzen: bestehende Funktionen (Tasten, Tutorial, Tablet-Ansicht, Fenster verschieben `winmgr.js`) dürfen nicht kaputtgehen; Push nur nach der Zwei-Knöpfe-Frage an Ben.

## Bestandsaufnahme Einbau (21.12.2026, vor S1)

**Entscheidung zum Look:** Das Spiel hat schon den Look der ersten Fassung (braune Panels mit Messing-Linie fuer Ressourcen, Score, Werkzeuge; Schieferplatten mit Goldtitel fuer Kaufmenues seit V536). Gebaut wird deshalb mit den bestehenden Bausteinen und ihren Farben, nicht mit neuen Glas-Stilen. Eine neue Datei `public/ui2.css` (letzte im `<head>`) legt die neue Anordnung nur ueber `body.ui2` darueber; `ui2.js` setzt die Klasse (Bildschirm `play`/`spect`, Fensterbreite ab 821 px). Darunter (Tablet-Ansicht, `FLAT_BELOW` 780, Lobby, Wahl, Tutorial-Start) bleibt alles wie heute. Ein Schalter `?ui1` schaltet die neue Anordnung ab.

| Teil | gebaut in | heute | neu |
|---|---|---|---|
| Menue-Knopf `#menubtn`, Ansicht `#viewbtn`+`.cambtn` | `game.js` (Z. 177-179, `document.body`) | fixed oben links, Ansicht als Spalte darunter | Menue bleibt; Ansicht wandert in S3 unter die Minimap |
| Geld/Oel/Chips/Splitter `#console` (Canvas-Zahlen, `#oilbox`, `#cMoney`, Quicksell `.rqs`) | `console.js` + `console.css` (Stapel von Ueberschreibungen, 245 Zeilen) | Platte rechts mitte, 340 px, ziehbar | eine Zeile oben links neben dem Menue-Knopf; Platten-Kopf und Ziehen entfallen; Quicksell = Klick auf die Zahl (Knopf bleibt im DOM, nur versteckt) |
| Spielstand `#scorebox` (Namen, Uhr, Haeuser-Balken, Punkte-Balken, 20-s-Leiste) | `console.js` | oben Mitte, 580 breit | bleibt im Aufbau, oben buendig an der Leiste, schmaler |
| Werkzeuge `#tools` (Grafik `#gfxBox`, `#uiResetBtn`, `#langBox`, `#optBox`, `#cheat`/`#cheatm`, `#spd`, `#sn`) | `tablet-system.js`, `gfx-menu.js`; Handler per Id in `game.js` | zehn Knoepfe oben rechts | Tempo, Ton, Zahnrad bleiben; Grafik, Sprache, UI-zurueck und Testknoepfe wandern per `appendChild` (Handler hangen an den Knoten, bleiben erhalten) in das Zahnrad-Fenster `#optMenu` |
| Kaufmenues `#hotbar`, `#fortbar`, `#tacbar`, `#yardbar`, Wellen `#wavebar` | `game.js` Z. 281 (`mkBar`), `hotbar.js`, `fortbar.js`, `yard.js`, `wave-bar.js`; Fenster ziehbar ueber `winmgr.js` | vier getrennte Platten, Wellen rechts neben Einheiten | S2: ein Band mit vier Reitern; Wellen als Leiste darueber |
| Strategie `#tmbar` | `tactic-bar.js` (Lage per Skript unter dem Score) | unter dem Score | S3: eigene Leiste ueber der Minimap |
| Minimap | gibt es nicht | - | S3 neu (`minimap.js`, 2D-Canvas) |

**Wo nichts im Mock steht:** FPS-Anzeige `#fps` bleibt oben links unter dem Menue-Knopf; Lautstaerke/Farben bleiben im Zahnrad; `#help` (Hilfetext) und `#radio` (Musik) bleiben wie heute; `#studydone`, `#msg`, Hausfenster und Forschung sind nicht betroffen.

**Risiken:** (1) Tutorial (`tutorial.js`) hebt `#hotbar`, `#fortbar`, `#yardbar`, `#tacbar`, `#oilbox`, `#console`, `#scorebox` per Id hervor: Ids und Elemente bleiben, aber ein Reiter, der gerade nicht offen ist, hat keine Flaeche. In S2 pruefen. (2) `winmgr.js` merkt Verschiebungen je Id in localStorage (`hf-ui-layout-v1`); alte Verschiebungen der Konsole wuerden die neue Lage verrutschen: die Konsole wird nicht mehr ziehbar und ihr Eintrag vergessen (`forget`). (3) `console.js` hebt die Konsole ueber die untere Leiste (`--hb-h`): in der neuen Anordnung abgeschaltet. (4) Die Canvas-Zahlen malen nach `offsetWidth`: kleinere Flaeche ist ok, aber die Schrift muss lesbar bleiben (Standbild pruefen). (5) Tests, die DOM-Ids der Konsole oder der Leisten lesen (`console-rt`, `hotbar`, `quicksell`, `wave-bar`, `tactics-ui`): Ids bleiben unveraendert.

## Umsetzung S1 bis S3 (21.12.2026, lokal, nicht gepusht)

- **Weg:** Überlagerung statt Umbau: `public/ui2.css` (zuletzt geladen, alles `html:root body.ui2 … !important`) und `public/ui2.js` (schaltet `body.ui2` bei Spiel und Breite >= 821 px; `?ui1` schaltet die neue Ordnung ab). Knoten werden nur verschoben, alle ids und Handler bleiben (Tutorial, Tasten, `winmgr`, Wellen, Schnellverkauf).
- **S1** obere Leiste: Geld/Öl/Chips links, Spielstand Mitte, Zahnrad rechts (Grafik, Sprache, UI-Reset, Test-Knöpfe). Klick auf Öl/Chips verkauft.
- **S2** Kaufband mit Reitern Einheiten / Gebäude / Befestigungen / Taktik (ohne Hinweistext), Wellenleiste darüber (`wave-bar.js` unverändert). Tutorial öffnet bei Hervorhebung den passenden Reiter (`ui2Reveal`).
- **S3** Minikarte (`public/minimap.js`, 2D-Canvas, nur Umrisse, eigene Einheiten leuchtend nach Gewicht, aufgedeckte Gegner rot, Nebel gedämpft, leicht gekippt), Ansichten (Normal/Analyse/Action/Kino) darunter, Strategieleiste (3 größere Knöpfe) als eigene Leiste darüber.
- **Tests:** vollständige Suite 769 grün; einziger Fehler `changes-coverage` wegen zweier fremder Staging-Commits (Dünenwellen) ohne Karte, nicht von dieser Arbeit. `camp`/`perf-path` sind unter Last flaky und liefen einzeln grün.
- **Lücken:** Minikarte ohne Kamerarahmen und ohne Klick-Sprung (so beschlossen); Wellenleiste nur sichtbar, solange Wellen existieren; unter 1280 px Breite scrollen die Menüs im Band waagerecht; Minikarte bei viel Stadt-Nebel gerastert und eher dunkel; Einheiten-Gewicht nur an Max-Leben, nicht am Tier.
