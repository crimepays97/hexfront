# High-Quality-Modus und Texturen

**Problem:** Die Gebäude (Basis und Stadt) wirken flach, nicht wie echte Materialien. Befund beim Lesen des Codes (18.12.2026): Es gibt an den Gebäuden keine Canvas-Muster. Die Stadt besteht aus flach schattierten Dreiecken mit einer Farbe je Ecke, ohne Texturkoordinaten (`world-kit.js`). Die Basis besteht aus einfarbigen Teilen (`models3d.js` `mat()`) und Teilen mit Eckenfarben (`base-*.js`).
**Intent:** Im High-Quality-Modus (`HQ.on` in `public/perf.js`) zeigen alle Gebäude echte Oberflächen. Normalmodus und Performance-Modus bleiben Bild für Bild gleich.
**Goal:** Jedes Material an einem Gebäude hat im HQ-Modus eine echte Oberfläche (Farbdetail, Unebenheit, Glanz), nahtlos, ohne sichtbare Wiederholung auf Hausgröße, im gleichen Wüsten-Look. Beleg: Bilder normal gegen HQ je Gebäudegruppe, auch aus der Nähe (Zoom 14).

## Plan

1. **Material je Fläche.** Der Welt-Baukasten merkt sich je Dreieck, woraus es ist (`mt(M.wood)` in `world-kit.js`, Tabelle `public/world-mats.js`, Attribut `aMat`). Die Zeichenfunktionen der Stadt setzen das Material vor jeder Teilgruppe. Prüfung: `test/hq-geo.mjs` bildet eine Prüfsumme über alle Ecken, Normalen und Farben; sie muss vor und nach dem Markieren gleich sein.
2. **Oberfläche ohne Texturkoordinaten.** `public/hq-tex.js` legt die Bilder nach der Lage der Fläche auf (drei Blickachsen, gemischt nach der Flächenrichtung). Das Bild färbt nicht, es moduliert: Farbdetail ist ein Verhältnis um 1 und multipliziert die vorhandene Farbe. Palette, Teamfarbe, Auswahlmarkierung und das Abdunkeln plattgefahrener Dinge bleiben dadurch erhalten. Unebenheit kippt die Flächenrichtung, Glanz gibt ein Glanzlicht der Sonne (mit Schatten). Gegen sichtbare Wiederholung wird dasselbe Bild siebenmal größer schwach darübergelegt.
3. **Nur im HQ-Modus.** Der Shader wird erst verändert und die Bilder erst geladen, wenn `HQ.on` gilt (`hqSet` aus `R.setQuality`). Beim Ausschalten werden die Bilder freigegeben und die alten Shader gelten wieder. Wechsel ohne Neuladen.
4. **Basis.** Die Basis-Teile sagen nicht, woraus sie sind. `public/hq-base.js` liest das Material aus der Farbe: zuerst aus den Namen der Paletten in `base-*.js` (STEEL, CONC, GLASS …), sonst nach einer Faustregel. Im HQ-Modus bekommt jedes Teil eine Kopie seines Materials mit Oberfläche; beim Ausschalten kommt das Original zurück.
5. **Bilder.** 27 Oberflächen von Poly Haven (CC0), je 1024 × 1024. `tools/hq-textures.mjs` lädt sie und rechnet je Oberfläche zwei Dateien nach `public/textures/hq/`: Farbdetail (WebP) und Unebenheit + Rauheit (JPG). Lizenzen: `docs/lizenzen-texturen.md`. Download erst nach Bens Ja.
6. **Abnahme.** `test/world-shots.mjs` mit `HQ=1` (HQ-Modus) und `PERFMODE=1` (Performance-Modus); Bilder normal gegen HQ je Ansicht; Gegenprobe, dass Normal- und Performance-Modus pixelgleich zum Stand vorher sind; Bildrate und Texturspeicher messen.

## Bestand

Die vollständige Tabelle (Gebäudeteil, Datei, bisher, Material) steht in `docs/packages/hq-texturen-bestand.md`.

## Stand (18.12.2026, abends)

- Gebaut und auf `staging`: Material je Fläche in der ganzen Stadt, HQ-Shader, Basis-Zuordnung, 27 Oberflächen von Poly Haven (Ben: „Ja, laden“, 18.12.2026), Werkzeuge.
- Bilder im Repo: 54 Dateien, 18,8 MB (`node tools/hq-textures.mjs build <ordner>`, letzte Zeile). Die Quellbilder (52,2 MB) liegen nicht im Repo.
- Belegbilder: `docs/packages/hq-texturen/normal-gegen-hq.jpg` (neun Ansichten, links normal, rechts HQ) und `nah-normal-gegen-hq.jpg` (drei Nahaufnahmen).

### Messwerte

| Was | Wert | Befehl |
|---|---|---|
| Prüfsumme der Welt-Geometrie vor und nach dem Markieren | `1b726d69`, mit eingestürzten Häusern `e5e671e0` | `node test/hq-geo.mjs`, `node test/hq-geo.mjs fall` |
| Dreiecke ohne Material | 2,7 % (Lampen, dunkle Öffnungen, Wasser) | `node test/hq-geo.mjs` |
| Umschalten an, aus, an | 307 Stadt-Teile und 73 Basis-Teile wechseln, nach „aus“ 0 MB | `node test/hq-switch.mjs` |
| Texturspeicher im HQ-Modus | 288 MB (Grenze 400 MB) | `node test/hq-switch.mjs` |
| Bildzeit, 150 Einheiten in der Stadt, 1600 × 900, Platzhalter-Bilder | normal 4,3 bis 6,9 ms, HQ 4,3 bis 5,1 ms im Mittel (über 60 Bilder je Sekunde) | `node test/world-shots.mjs perf`, mit `HQ=1` |
| Tests | 545 von 545 | `npx vitest run` |

### Offen

- Gegenprobe „Normal- und Performance-Modus pixelgleich“ geht per Bildvergleich nicht: zwei gleiche Läufe weichen durch Wind und Rauch schon um 0,1 bis 3,3 % der Pixel ab (`node test/shot-diff.mjs`). Belegt ist: Geometrie unverändert, ohne HQ trägt kein Shader die Oberflächen (`hq-switch`: 0 Programme), Normalbild angesehen. Vom Performance-Modus gibt es kein Bild von vorher.
- Bildzeit ist bei 1600 × 900 gemessen, nicht bei 1080p, und nicht auf einem schwächeren Rechner.
- Bleiben flach: drehende Basis-Teile (Radar, Rotoren, Pumpe), halb durchsichtige Teile, fliegende Trümmer, Befestigungen, Zelte und Lager der Einheiten (MG-Nest, Sammellager; gehören zu den Einheiten-Modellen).
- Der Boden (Sand, Straßen) ist kein Gebäude und unverändert.
- Kein Vergleich gegen ein Referenzfoto eines Wüstenhauses (kein Foto geladen; Beurteilung nur am Bild selbst).
- Basis: Die Zuordnung Farbe → Material ist eine Faustregel; einzelne Teile können das falsche Korn tragen.
- Karte `hq-modus` steht nur auf `staging`, nicht auf `main` (Auftrag: nie auf `main` pushen).

## DoD

- Tests grün (`npx vitest run`).
- Prüfsumme der Welt-Geometrie unverändert (`node test/hq-geo.mjs`, auch mit `fall`).
- Normalmodus und Performance-Modus pixelgleich zu vorher.
- Bilder normal gegen HQ je Gebäudegruppe, nah und gesamt, Sonne und Schatten.
- Bildrate in der Stadtmitte bei 1080p und Texturspeicher gemessen und hier notiert.
- Lizenz je Bild in `docs/lizenzen-texturen.md`.
