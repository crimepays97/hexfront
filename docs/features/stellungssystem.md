# Stellungssystem: Sandsäcke und HESCO im 100er-Raster (Datei: docs/features/stellungssystem.md)

Stufe: Neu (Probe). Nur in „Classic Alternativ“ und damit nur im Testsystem. Für live braucht es das Ja von Bene und Ben.

## Zweck
Der Spieler baut eigene Stellungssysteme: Mauern aus Sandsäcken und HESCO, die fließend ineinander und in MG, Panzerabwehr und Haubitze übergehen, mit einzelnen Soldaten dahinter.

## Werte
Regeln in `public/wall.js`, Modelle in `public/model-wall.js`.

- **Blöcke:** Sandsäcke und HESCO-Bastion, je 5.000 $, ein Block je Rasterfeld, Bauzeit 5 s. HP 500 und 1.000. Höchstens 60 Blöcke je Seite; sie zählen nicht zur Grenze der Befestigungen.
- **Raster:** 100 Einheiten wie im Map-Editor, für alle Befestigungen außer dem Tunnel. Sichtbar nur, solange eine platzierbare Stellung gewählt ist. Gebaut wird wie bisher nur bis zur eigenen Front.
- **Setzen:** Klick setzt einen Block, Ziehen eine Reihe; Rechtsklick beendet.
- **Verbinden:** mit allen Nachbarn, gerade, um die Ecke und schräg, sowie mit MG, Panzerabwehr und Haubitze.
- **Besetzen:** Soldat anklicken, dann einen freien Block. Ein Mann je Block. Er kniet, legt die Waffe auf und schaut zur gegnerischen Basis. +200 Reichweite, Schussfeld 180°. Der Block ist sein Schild (Bene 26.12.2026): Feuer von vorn geht in den Block, bis er zerstört ist; von hinten, Luftschläge und Brand treffen den Mann. Blöcke geben keine XP, dreht sich flüssig. Er bewegt sich nicht, bis er abkommandiert wird oder der Block fällt.
- **Als Ziel (28.12.2026):** Gegner zielen nur auf einen Block, hinter dem jemand in Stellung ist (`bareWall` in `sim.js`). Wen ein leerer Block `WALL.stop` (3) Sekunden aufhält, der schießt ihn weg, aber nur, wenn es kein anderes Ziel gibt (`breachStep`). Flächenschaden trifft leere Blöcke weiter.
- **Geprüfte unangenehme Fälle** (`test/block-ziele.test.ts`): Mauer quer über das ganze Feld, der Mann fällt mitten im Beschuss, ein echter Gegner ist da, während ein Block im Weg steht.
- **Verlassen:** „Stellung verlassen“ im Fenster der Einheit oder das Symbol „Evakuieren“ neben dem Block. Danach gilt wieder die festgelegte Strategie.
- **Durchgang:** eigene Einheiten steigen über eigene Blöcke, Gegner werden aufgehalten.

## Ablauf
1. Einheiten spawnen; bis zur eigenen Front darf gebaut werden.
2. Unter „Befestigungen“ Sandsäcke oder HESCO wählen: das Raster erscheint. Klicken oder eine Reihe ziehen.
3. Nach 5 s Bauzeit einen Soldaten anklicken, dann einen freien Block. Er geht dorthin und kniet dahinter.
4. Er schießt nach vorn, bis er abkommandiert wird, fällt oder der Block zerstört ist. Dann folgt er wieder der Strategie.

## Sieg
Unverändert wie in Classic Alternativ (Punkte aus Häusern und Durchbrüchen). Blöcke und Soldaten in Stellung bringen selbst keine Punkte.

## Spielertext
Karten „Sandsäcke“ / „Sandbags“ und „HESCO-Bastion“ / „HESCO bastion“, Hinweise beim Überfahren in `public/card-tip.js`.

## Gehört nicht dazu
Classic, 1 gegen 1, 2 gegen 2, Operation und Map-Editor. Schützengräben, Stufen für Blöcke, Fahrzeuge in Stellung.

## Gebäude der eigenen Basis (alle Modi)
Jedes eigene Gebäude mit Menü hat eine weiß gestrichelte Umrandung (`public/base-plot.js`, `public/plot-lines.js`). Wer ausbaubar ist, trägt an einer Ecke einen kleinen Ausbau-Knopf; Preis beim Überfahren, matt bei zu wenig Geld.

## Entscheidungen
- Bene (25.12.2026): beide Blöcke für 5.000 $, Raster 100, Verbinder, ein Mann je Block, +200 Reichweite, 25 % weniger Schaden, 180°, einzeln abkommandieren, Evakuieren-Symbol, Umrandung und Ausbau-Knopf.
- Von der KI gewählt: HP 500 und 1.000, Bauzeit 5 s, höchstens 60 Blöcke, Ziehen einer Reihe, eigene Einheiten steigen darüber, Gegner nehmen besetzte Blöcke als Ziel nur nachrangig (zählen doppelt so weit entfernt), Reiter, Boss, Schmuggler und Gräber besetzen keine Blöcke, keine Flucht aus der Stellung, der Bot baut keine Blöcke, Raster nur in Classic Alternativ, Umrandung in allen Modi.
