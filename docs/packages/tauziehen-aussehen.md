# Tauziehen: Aussehen (Runde 3)

## PIG
- **Problem:** Das Feld soll deutlich länger werden; das Bild (Kamera, Hintergrund) ist auf die heutige Breite 2700 festgeschrieben und wirkt flach.
- **Intent:** Beim heutigen Stil bleiben und ihn vertiefen: Tiefe, Licht, Boden, Hintergrund, Treffer; dazu das Aussehen der ein bis zwei Elemente auf dem Feld.
- **Goal:** Bei längerem Feld liegt alles mit fester Kamera im Bild (1600 × 900), sichtbar mehr Tiefe als heute, belegt durch Bilder heute gegen neu.

## Wer welche Datei schreibt
| Aussehen (dieses Paket) | Regeln (`tauziehen-runde3.md`) |
|---|---|
| `public/tug-scene.js`, neue `public/tug-look*.js` | alle übrigen `public/tug*.js` (auch `tug-view.js` mit Kamera), Regeln, Werte, HUD, Bot, `test/tug*` |

`public/render3d.js` bleibt in diesem Paket unverändert.

## Schnittstelle zum Feld-Element (festgelegt in `tauziehen-runde3.md`)
Brandgraben: `TUG.w` 4000; `TUG.trench` mit `x[team]`, `half`, `y0`, `y1`, `tankY`; Zustand `b.tug.trench[team] = { ready, until }` (Ticks, 60 je s); `stage.frame(now, dt, fallen, b)`.

## Vorläufig entschieden (nach Ansehen des Zielbilds)
- Ja: längeres Feld, gestaffelter Hintergrund mit Fluss und Dunst, tiefere Sonne, Deko an den Rändern, Spuren nach Treffern.
- Anders als im Zielbild: Licht nur so tief, dass beide Teamfarben klar bleiben; Krater und Brandflecken weich und wenige, keine schwarzen Punkte.

## Grenzen
- Kein Belastungstest, keine Bildzeit-Messung.
- Höchstens 2 bis 3 Runden. Richtungsfragen nach Empfehlung entschieden und als „vorläufig“ markiert.
- Öffentliches Repo: keine internen Begriffe in Code, Kommentaren, Commits.
- Auslieferung nur nach Freigabe.

## Plan
1. Heutigen Stand fotografieren, Zielbild daneben legen.
2. Bauen (Feldbreite aus `TUG.w` ableiten, nie feste Zahlen).
3. Unabhängig prüfen.

## Stand
- [x] Zielbild
- [x] Gebaut (nicht committet; die Kamera kommt aus `tug-view.js` im Stand der Regeln)
- [x] Unabhängig geprüft (keine schweren Fehler; Nachprüfung bestanden)

## Zielbild (vorläufig)

Bild: `tauziehen-aussehen/zielbild.jpg` (oben heute, unten Ziel, 1600 × 900 je Ansicht). Das Ziel ist ein Wegwerf-Prototyp, kein Code im Spiel.
Echt gerendert: Modelle, Fluss, Licht, Kamera, Kampf. Angedeutet: Krater, Brandflecken, Rauch (stehende Bild-Flecken) und die Verteilung der Deko.

| Nr. | Verbesserung | Zahlen | Datei | Aufwand |
|---|---|---|---|---|
| 1 | Längeres Feld, ganz im Bild | `TUG.w` 2700 → **4300** (×1,59). Kamera: halbe Bildbreite `HALF = TUG.w / 2 + 170` (= 2320, heute 1550), Neigung 35°, Öffnung 28°, Schwenk ±100, Blickpunkt `ch / 2 + 40` wie heute | Breite: `tug-cards.js` (Regeln); Kamera: `tug-view.js` | klein |
| 2 | Hintergrund in Staffeln | nah y −130 bis −500 (wie heute, auf die Breite gestreckt); Dorf, Mauern, Haine y −560 bis −1300; Fluss aus der Karten-Wasserebene, 500 breit, um y −1900 bis −1400 geschwungen; fernes Ufer mit Wald und Felsen y −2200 bis −3300. Dunst `#d2bda0`, Beginn 1,12 × Kameraabstand, voll ab 2,4 × | `tug-scene.js`, neu `tug-look.js` | mittel |
| 3 | Tiefes Abendlicht | Sonne `#ffc078`, Stärke 3,6, Richtung (−0,82 / 0,4 / −0,28), etwa 25° hoch (Startwert im Spiel etwa 54°); Himmelslicht `#b4cdf5` / `#684a34`, Stärke 0,95 (Startwert 1,55) | neu `tug-look.js` (`scene.onBeforeRender`; beim Schließen zurücksetzen) | klein |
| 4 | Schlachtfeld-Boden | 46 Krater (120 bis 250, rgb 48/30/16, kein Rand, kein Ring), zwei Fahrspuren bei Mitte ±210; je etwa 22 Teile (Wracks, Sandsäcke, Reifen, Fässer, Trümmer) entlang beider Ränder, nur Trümmer und Steine in der Bahn, Haus-Enden (420) frei | `tug-scene.js`, `tug-look.js` | mittel |
| 5 | Treffer hinterlassen Spuren | Brandfleck 120 bis 190 am Ort jeder gefallenen Einheit, Rauchsäulen an drei Wracks. Für den Einbau: höchstens 60 Flecken, älteste zuerst weg (Vorschlag) | `tug-look.js`; braucht die Gefallenen aus dem Spielstand, also ein zusätzliches Argument an `stage.frame` in `tug-view.js` | mittel |

**Kamera aus `TUG.w`:** Abstand `d = (TUG.w / 2 + 170) / (tan(14°) × Seitenverhältnis)`. Keine feste Zahl für die Breite.

**Beim Bau beachten**
- `TUG.w` muss ein **Vielfaches von 100** sein. Bei 4320 fehlt der Boden in großen Teilen (die Karte zeichnet nur ganze Zellen).
- Der Hintergrund braucht eine größere, verschobene Karte als die Bahn (Wasser geht nur in Zellen ab 0).

**Offen**
- Einheiten erscheinen etwa ein Drittel kleiner als heute (1600 px: 0,34 statt 0,52 px je Feldeinheit).
- Die Flecken wirken im Prototyp eher wie schwarze Punkte als wie Krater; für den Einbau besser die Krater-Bilder des Hauptspiels nachbauen.
- Die Sandkörnung ist aus der größeren Entfernung schwächer.
- Hochkant (Handy) und andere Fenstergrößen nicht angesehen; der Hochkant-Versatz (−900) ist fest und müsste ebenfalls aus `TUG.w` folgen.
- Längere Laufwege ändern das Spieltempo (Sache der Regeln). Keine Bildzeit-Messung.

## Ergebnisse

Gebaut: `tug-look.js` (Anordnung, Zustände), `tug-look-fx.js` (Licht, Boden, Brandgraben), `tug-scene.js`; Test `test/tug-look.test.ts`. Licht: Sonne etwa 40° hoch mit dem warmen Himmelslicht von heute, schwächer als im Zielbild; höchstens 40 Brandflecken (statt 60).

Bilder (1600 × 900, verkleinert): `tauziehen-aussehen/` `kampf`, `graben-bereit`, `graben-brennt`, `brandflecken`, `menue-danach`, `heute-vorher`, `neu-heutige-regeln`, `perf-brennt`.

| Ein Standbild | draw calls | Dreiecke |
|---|---|---|
| Performance-Modus, leeres Feld: heutige Szene | 62 | 128.274 |
| Performance-Modus, leeres Feld: volle neue Kulisse | 142 | 326.242 |
| Performance-Modus, leeres Feld: gesparte Kulisse | 91 | 150.126 |
| Normal, Kampf, mit Brandgraben (4000) | 357 | 661.740 |

Kampfbilder schwanken mit der Zahl der Einheiten. Nachgebessert nach `pruefung.md`: Performance-Modus, Schein auf der Trefferfläche, Flammen in der Pause, Ausblenden nach Spielzeit, Tank nach hinten, Fahrspuren, warmer Sand. „Nochmal“ geklickt, ohne Seitenfehler.

Keine Bildzeit gemessen.

## Übergabe
- Ein Paket: Zweig `grafik/tauziehen-look` mit Regeln Runde 3 (`4268b3fa`), Aussehen und `staging` V755; nicht gepusht.
- Volle Testsperre auf `80c0b7db` grün: 1.588 von 1.588. `node tools/push-gate.mjs`: frei.
- Bei 1280×720 angesehen: Stufen-Banner unter den Grabenknöpfen, Graben und Flammen unverändert, Kartennamen ohne Auslassung; in der oberen Kartenreihe brechen „Kampfpanzer“ und „Panzerfaust“ mitten im Wort.
- `VERSION` und Patchnote sind für diese Runde noch nicht gesetzt.
- Die Prüf-Bilder und `pruefung.md` bleiben lokal.

## Mischstand (mit Regeln Runde 3 und `staging` V754)
- Behoben nach der Sichtprüfung: kein Rauch ohne Feuer beim Start, Füllanzeige oben auf dem Tank (der Knopf verdeckte sie), äußere Flammenreihen bis an den Rand der Trefferfläche. Angesehen bei 1600×900 und 1280×720, keine Seitenfehler.
- Offen (Bedienung, nicht in diesem Paket): das Tutorial erwähnt den Brandgraben nicht; bei 1280×720 verdeckt der Tutorial-Kasten in Schritt 2–9 das eigene Haus-Schild.
- Sichtprüfung des Mischstands: 1.010 s, 316.394 Token.

## Kosten der Läufe
- Bau (zwei Runden): 2.411 s, rund 548.000 Token (je Meldung 223.461 und 324.256).
- Prüfung und Nachprüfung: 1.069 s, rund 547.000 Token (331.539 und 215.216).
- Zielbild: 1.051 s, 309.197 Token, 54 Werkzeugaufrufe.
