# High-Quality-Modus und Texturen

**Problem:** Es gibt nur einen Performance-Modus. Texturen der Gebäude (Basis und Stadt) sind aus Canvas-Mustern gezeichnet und wirken nicht wie echte Materialien.
**Intent:** Wer einen starken Rechner hat, bekommt ein deutlich schärferes, realistischeres Bild; der Performance-Modus bleibt der Gegenpol.
**Goal:** Option „High-Quality-Modus“ in den Optionen (schließt den Performance-Modus aus). Mit `HQ.on` bringen Gebäude realistische Materialien (Sandstein, Holz, Stoff, Metall, Putz …).

## Stand (18.12.2026)
- Gebaut: Option und Schalter (`HQ` in `public/perf.js`, `gfxHq` in `tablet-system.js`, `OPT.hq` in `game.js`), Wirkung im Renderer: Pixelverhältnis bis 2,5 (Grenze 6,5 Mio. Pixel statt 2,4), 4-fache Kantenglättung, volle anisotrope Filterung für alle Texturen (`setQuality` in `render3d.js`).
- Offen: realistische Texturen selbst (Auftrag an die Fable-Sitzung, Prompt in der Antwort an Ben).
- Nicht im Browser gesehen: das Optionsfeld im Menü (nur Syntaxprüfung und Tests).

## DoD
- Tests grün, Option sichtbar und exklusiv zum Performance-Modus, Screenshots der Gebäude mit und ohne HQ.
