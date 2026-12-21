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
