# Paket: UI-Symbole (Geld und Ressourcen)

**PIG** · Problem: Geld und Ressourcen haben im UI Pixelbilder, Textzeichen ($, N, A, 1×) und drei verschiedene Linienstile (16 px / 24 px). Intent: Ben will sie "richtig schön" als eine Familie für das neue HUD (mock3). Goal: 22 Symbole, 24×24, Strich 1,6, `currentColor` + eine Tönung, lesbar bei 16/20/32 px, dunkel und hell.

## Inventur (Symbol · wo · Größe · Datei)
| Symbol | Wo benutzt | Größe | Datei |
|---|---|---|---|
| Geld | LED-/Klartext-Ziffer mit „$“, Kartenpreise | Text | console.js:27 `cleanFace`, hotbar.js:46 |
| Öl | Öl-Modul (Pixelbild), Stat-Symbol, Tablet | 11×13 Pixel, 16, 24 | console.js:70 `PIX.oil`, stat-icons.js `oil`, tablet-icons.js `oil` |
| Chips | Chip-Modul, Chip-Preis auf Karten | Pixel, 11 px | console.js `PIX.chip`, hotbar.js:49 |
| Schrott (Rebellen) | Modul statt Chips, Preis auf Karten | Pixel, 11 px | console.js `PIX.scrap`, hotbar.js:50 |
| Scherben (Kartell) | Kartell-Modul | Pixel | console.js `PIX.shard` |
| Einkommen/s | Zeile unter dem Geld | nur Text | console.js `#cInc` |
| Schnellverkauf | Knopf `.rqs` | nur Text | console.js:231 |
| Häuser, Punkte | Punkte-Anzeige oben | nur Text/Balken | console.js `#scHouses` |
| Strategie ×3 | Strategie-Leiste | 16 | tactic-icons.js |
| Ansicht ×4 | Knöpfe oben links | Buchstaben N A ⚡ ▭ | game.js:177 |
| Wellen | Wellen-Leiste | 18 | wave-bar.js:38 `GLYPH` |
| Zahnrad, Ton, Tempo, Pause, Hilfe | Werkzeugleiste | 16/Text | tablet-system.js:30, game.js |
| Tier | Einheitenkarten nutzen Einheitenbilder (`CARD_ICON`), kein eigenes Symbol | 24 | hotbar.js:27 |
| Stat-Symbole (21), Einheiten-/Tablet-Symbole (~100) | Kartenfenster, Einheitenfenster | 13–30 | stat-icons.js, tablet-icons.js: **nicht angefasst** (am 21.12. von Ben abgenommen bzw. Einheitenbilder) |

**Pflicht** (Geld und Ressourcen, stehen als Zahl im Kopf des UI): Geld, Öl, Chips, Schrott, Scherben, Einkommen/s, Schnellverkauf, Häuser, Punkte. **Zusatz** (gleicher Stil, kein Umweg): Strategie ×3, Ansicht ×4, Wellen, System ×5.

## Plan / Stand
- Werkzeug: Das SVG-Studio (`unlimited-svg-playground`) ist ein 6,3-GB-Bild-zu-SVG-Modell (Python, Foto → Vektor), ohne README; für scharfe 24-px-Symbole ungeeignet und nicht gestartet. Symbole sind per Skript von Hand gezeichnet (`docs/packages/ui-symbole/icons-src.mjs`).
- Runde 1: Kontaktblatt `docs/packages/ui-symbole/kontaktblatt-1.html` (+ `.png`), Bau mit `node docs/packages/ui-symbole/build-sheet.mjs 1`, PNG mit `node docs/packages/ui-symbole/shot.mjs 1`. **Wartet auf Bens Richtung.**
- Bekannte Schwächen: Schrott (Platte) ist bei 16 px unruhig, Schwert (Angriff) dünn, Öl-Tropfen wirkt kleiner als Chip.

## Einbindung ins HUD (für `hexfront-ui-umbau`, nach Freigabe)
`public/ui-icons.js` exportiert `uiIcon(name, size)` (SVG-String, `currentColor`) und `UI_ICON_NAMES`. `console.js`: `PIX`-Bilder und `drawRes`-Pixelzeichnung ersetzen durch `uiIcon('oil'|'chip'|'scrap'|'shard', 20)` im `.rbox`; Geld-„$“ vor die Ziffer als `uiIcon('money', 22)`; `#cInc` mit `uiIcon('income', 12)`; `.rqs` mit `uiIcon('quicksell', 14)`; Häuser/Punkte im Scoreboard mit `houses`/`points`; `hotbar.js:49-50` `icon('chip'|'scrap')` → `uiIcon`; `wave-bar.js` GLYPH → `uiIcon('wave', 18)`; `game.js:177` Ansicht-Knöpfe → `view_*`; `tactic-icons.js` → `stance_*`. Danach `node tools/gen-preload.mjs`.

## DoD
Richtung von Ben · `ui-icons.js` + Test (Namen, SVG parsebar) · Umstellung nur in freien Dateien · Preload neu.

## Kosten Lauf 1
Etwa 25 Minuten, ca. 10 Werkzeugaufrufe, kein API-Lauf, keine Kosten.

## Stand V557: eingebaut (21.12.2026)
Feinschliff vor dem Einbau: Schrott ist jetzt ein Zahnrad (acht Zähne, Loch; bei 16 px ruhig), Angriff ein breiteres Schwert, der Öl-Tropfen größer (gleich hoch wie der Chip). Quelle bleibt `icons-src.mjs`, `node tools/gen-ui-icons.mjs` baut `public/ui-icons.js` (Test `test/ui-icons.test.ts` prüft auch den Gleichstand).
**Umgestellt:** Geld-Münze statt „$“ in der Geldanzeige, Öl / Chips / Schrott / Scherben in den Ressourcen-Feldern (Leinwand, mit Pixelbild als Ersatz bis das Bild geladen ist), Einkommen/s, Schnellverkauf, Häuser und Punkte in der Punkteanzeige, Strategie ×3 (Strategieleiste, Wellen-Menü, Wellen-Symbol), Ansicht ×4 (Knöpfe unter der Minimap, mit Beschriftung), Wellen-Symbol, Zahnrad (jetzt Regler-Symbol), Ton (mit Strich bei Stumm), Hilfe, Chip- und Schrott-Preis auf den Einheitenkarten.
**Bewusst nicht umgestellt:** Tempo-Knopf `#spd` (zeigt den Wert „2×“ als Text, Tutorial greift darauf zu), Pause (hat keinen Knopf), die 21 Stat-Symbole und die Einheiten-Symbole, `tacIcon` selbst (ein alter Test hält seine 16er-Form; nur die Aufrufer nutzen jetzt `uiStance`), das grüne Dollar-Zeichen der Geld-Karten (`usdMark`, Regel V542). Die Symbole `speed` und `pause` liegen bereit.
