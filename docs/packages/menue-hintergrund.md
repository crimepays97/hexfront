# Menü-Hintergrund, Anzeigen und Aufräumen (17.12.2026)

## PIG
- **Problem:** Hinter Menü und Lobby war ein leerer, dunkelblauer Schirm mit Holo-Resten; die Karte lud erst beim Countdown (Ruckler, die 3 fehlte); Knöpfe oben rechts waren im Menü und in der Lobby verdeckt; Öl und Chips erschienen erst spät und im Stil der alten Anzeige.
- **Intent:** Das Menü zeigt, was im Spiel wartet, und der Rundenstart läuft ohne Ruckeln. Ein einheitliches Wüstendesign vom ersten Pixel an.
- **Goal:** Hinter Menü und Lobby läuft endlos eine stumme Vorführung auf dem echten Feld; die Stadt ist beim Rundenstart schon gebaut; alle vier Knöpfe oben rechts sind in Menü und Lobby klickbar; kein blauer Blitz beim Laden.

## Plan und Stand
1. Vorführung `public/menu-demo.js`: fester Ablauf, kein Bot. Alle Einheitenarten, Stellungen (Artillerie, MG-Nest, Panzerabwehr), Spezialeinheit der Fraktion; vier Fraktionspaare im Wechsel; endlos (Bestellungen laufen weiter). Stumm (`MG.gain` 0 in `frameStep`). Erledigt, `test/menu-demo.test.ts`.
2. Stadt wird beim Rundenbeginn nicht neu gebaut (`rebind` in `city3d.js`, `sameTown` in `render3d.js`). Erledigt; Rest-Ausreißer beim Übergang 141 ms.
3. Knöpfe oben rechts (`start.css`: `#hud`-Ebene, `#helpBtn{pointer-events:auto}`). Gemessen mit `elementFromPoint`: Menü und Lobby je 4 von 4. Erledigt.
4. Öl und Chips: immer sichtbar, Ziffern wie das Geld, Pixel-Icons, Pfeil und Rate je Sekunde (`console.js` `resLed`/`resFace`). Menü-Icons im Pixelstil (`start.js`). Erledigt.
5. Einheitenkarten ohne Namen, Chip-Preis in eigener Zeile (`hotbar.js`, `hotbar.css`). Erledigt; Befestigungen, Taktik, Gebäude unverändert (Frage an Ben).
6. Krankenwagen und Radar-LKW: ruhiges Ziel, Halt mit Abstand, Warten in der Stadt wenn das Heer hinter ihnen ist (`supportStep`); Radar schwächer, Pings klein in Gegnerfarbe mit Kegel (`radar-fx.js`). Gemessen: Richtungswechsel 9–12 auf 0.
7. Straßen der Stadt: jede Stelle einmal gemalt (Kreuzungen nicht dunkler), Enden laufen in den Sand aus (`paintTown`). Erledigt, nur im Screenshot geprüft.
8. Kein blauer Blitz beim Laden: `data-skin="desert"` schon im HTML, warme Grundfarbe (`index.html`, `render3d.js`, `start.css`).

## DoD
- `npx vitest run` grün (334). Screenshots: Menü, Lobby, Karten, Anzeigen, Straßen. Offen: Kegel der Radar-Pings nur in der Ferne gesehen; alte Holo-Reste im Code (z. B. `HOLO`-Uniform, `holoOnly` in `render3d.js`) nicht gelöscht, Bene entscheidet.
