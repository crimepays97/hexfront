# Hologramm-Reste — Bestand (18.12.2026, Zweig aaa3/holo)

Stand: `public/skin.js` kennt seit 14.12.2026 nur noch `'desert'` (`const cur = 'desert'`, `SKINS = ['desert']`, `setSkin()` leer,
`onSkin()` ruft nie zurück), `index.html` setzt `data-skin="desert"` fest. Es gibt keinen Schalter mehr, der „Hologramm" einschaltet.
Gesucht mit: `grep -rniE "holo|hologr|oldworld|skin|theme"` über `public/ src/ test/ tools/` (ohne `public/hq-fx/`, `desert-barracks.js`).

Urteile: **tot** = tot, entfernbar · **bleibt** = wird benutzt · **unklar** = unklar, bleibt.

| Fundstelle | Was es ist | Wird es heute erreicht? | Urteil |
|---|---|---|---|
| `public/render3d.js:215` `holoFog` | Nebel-Objekt des Hologramm-Designs | Nein: nur gelesen in `scene.fog = d ? desertFog : holoFog` (Z. 221), `d` ist immer wahr | tot |
| `public/render3d.js:217–225` (Else-Zweige in `applySkin`) | Hologramm-Werte: Licht `0xcfe6ff/0x6b5a3c/1.55`, Sonne `0xfff0d6/2.5/(-9,16,-7)`, Bloom `0.55`, Nebelfarbe `0xcce0ee`, `DETAIL.on=0`, `scene.background=null` | Nein: `d = skin()==='desert'` ist immer wahr (skin.js `cur`), kein `setSkin` mit anderem Wert wirkt | tot |
| `public/render3d.js:229` `onSkin(applySkin)` | Rückruf bei Design-Wechsel | Wird registriert, `onSkin` ist ein leerer Stub, kommt nie; `applySkin()` selbst läuft über Z. 1383 und `finale()` Z. 1347 | bleibt (kleiner Stub-Vertrag, siehe skin.js) |
| `public/render3d.js:1200, 1262` `skin() === 'desert'` | Wüsten-Bedingung bei Detail-Textur, Wolken | Ja, immer wahr; die Bedingung hängt zusätzlich an `PERF`/`simReveal` | bleibt |
| `public/render3d.js:690–700` `holoModels`, `ascending` | „Hologramm" abgelaufener Einheiten (Himmelfahrt) | Ja, Spielmechanik (`ASCEND_MS`) | bleibt (Verwechslungsgefahr, kein Design) |
| `public/render3d.js:153, 162, 1377` Kommentare „hologram"/„table" | Kommentartexte | n/a | bleibt (nur Prosa, kein Code) |
| `public/start.js:62–63` `paintSkin` | Setzt `aria-pressed` an Elementen mit `[data-skin]` | Nein: kein Element im Menü trägt `data-skin` (`grep -rn "data-skin"` in public/ findet nur `<html>`, CSS-Selektoren, start.js) | tot |
| `public/start.js:121` Klick-Zweig `b.dataset.skin` | Design-Knopf im Startmenü → `setSkin` | Nein: es gibt keinen solchen Knopf; Klick-Ziel `b` mit `dataset.skin` entsteht nirgends | tot |
| `public/start.js:3` Import `skin, setSkin` | nur für die beiden Zeilen oben | Nein, danach unbenutzt | tot |
| `public/skin.js` `SKINS`, `KEY`, `setSkin`, `onSkin`, `loadSkin`, `skin` | Schalter-Stub (ein Wert) | `loadSkin` (game.js), `skin`/`onSkin` (colors, console, models3d, render3d) ja; `SKINS`/`setSkin` nur durch `test/skin.test.ts` | bleibt (Test deckt den Vertrag) |
| `public/colors.js:104, 194` `effUi`, `onSkin` | Wüsten-Goldton statt Nutzerfarbe | Ja, immer Wüste | bleibt |
| `public/console.js:54, 80` `skin()==='desert' && hasFaces()` | Wüsten-Ziffernblatt; `cleanFace` greift, wenn `hasFaces()` falsch ist | Ja (Else-Zweig über `hasFaces`, kein Design) | bleibt |
| `public/models3d.js:497, 525, 551, 566, 733` `skin()==='desert' ? … : SD/CON` | Farb-Else-Zweige (grau-blau) in den Gebäuden | Else nie, aber `SD`/`CON` hängen an vielen anderen Zeilen; Umbau über fünf Stellen in der Modelldatei | unklar |
| `public/flow.css`, `hotbar.css`, `skin-desert.css`, `gfx-menu.css` `[data-skin="desert"]`-Regeln | Wüsten-Oberfläche | Ja, aktiv | bleibt |
| Grundregeln ohne `data-skin` in `console.css`, `start.css`, `tablet-kit.css`, `card-tip.css`, `banner.css`, `hotbar.css` (cyan, `--ui-dh`) | Hologramm-Grundstil, den die Wüste überschreibt | Teilweise: Wüste überschreibt nur einen Teil der Eigenschaften; ohne Bildvergleich je Regel nicht trennbar | unklar |
| `public/card-tip.css/js`, `base.js` „hologram pop/button" | Namen für Hover-Karte und Einheiten-Info-Knöpfe | Ja, im Spiel sichtbar | bleibt |
| `public/desert3d.js:1` Kopfkommentar „second look … instead of the hologram table" | veralteter Satz | n/a | unklar (Prosa, keine Funktion) |
| `public/radar-fx.js:7` Kommentar „not the cyan of the hologram" | Kommentar | n/a | bleibt |
| `test/hq-fx.mjs:7, 13` `SKIN` (desert\|holo) → `localStorage wf_skin` | Test-Schalter für Hologramm | Nein: `skin.js` liest `wf_skin` nicht mehr; Zeile wirkt nicht. Datei wird aber von anderen Agenten bearbeitet (Merge-Konflikt) | unklar |
| `public/city3d.js:188–213` `?oldworld=1` / `OLDW` | Testschalter alte Stadt-Zeichnung | Ja (Messung) | bleibt (laut Auftrag kein Design-Rest) |
| `public/sim-view.js` Analyse-Ansicht, Kriegsnebel, `skinOf` in `rt-cards.js`, `flag-skin.js` | andere Dinge namens skin/holo | Ja | bleibt (kein Design-Rest) |
| `public/changes.json`, `docs/uebergabe-bene-2026-12-17.html` | Änderungsverlauf / Übergabetext, erwähnt Hologramm als Geschichte | n/a | bleibt (Verlauf) |

Zahl je Urteil: **tot 5** (holoFog, Else-Zweige applySkin, paintSkin, Klick-Zweig, Import) · **bleibt 13** · **unklar 4** (models3d-Else-Farben, CSS-Grundregeln, desert3d-Kommentar, `test/hq-fx.mjs` SKIN).

Beleg für „kein Schalter erreicht es": `skin.js:5` `const cur = 'desert'` ist nie neu zugewiesen; `skin.js:12` `setSkin(){}` leer; `index.html:2` `data-skin="desert"`.

Offene Frage an einen Menschen: Sollen die grau-blauen Farb-Else-Zweige in `models3d.js` und die cyanfarbenen Grund-CSS-Regeln (ohne `data-skin`) weg? Das wäre ein Umbau mit Bildvergleich je Regel, kein reines Löschen.

## Entfernt (zweiter Commit)

Alle 5 Einträge mit Urteil „tot": `public/start.js` (−4 Zeilen: Import, `paintSkin`, Klick-Zweig) und `public/render3d.js` (`holoFog` und die Else-Werte in `applySkin`, 11 Zeilen ersetzt durch die Wüstenwerte; −5 netto). Zusammen 10 Einfügungen, 15 Löschungen.
Geprüft (Port 8933): `npx vitest run` 86 Dateien / 577 Tests grün · `test/hq-geo.mjs` Prüfsumme vorher und nachher `c5ccd199` · `test/hq-fx.mjs` 8/8 · Startmenü und Bot-Spiel 1600x900 vorher/nachher (`hologramm-reste/vorher-*.png`, `nachher-*.png`), gleiches Aussehen (Hintergrund und Spiel laufen weiter, daher keine pixelgleichen Bilder), keine Konsolenfehler.
