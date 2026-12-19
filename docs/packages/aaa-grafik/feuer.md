# Paket: Feuer und Flammen (aaa-grafik)

**Problem** Feuer sah in allen Szenarien haesslich aus: formloser Klecks (HQ), spitze flache Dreiecke (Molotow), Pappkarton (Lagerfeuer), im Normalmodus beim Wrack fast unsichtbar.
**Intent** Ein einheitlich glaubwuerdiges Feuer in allen Szenarien.
**Goal** Weiche, ueberlappende, aufsteigende Teilchen; Farbverlauf gelb-weiss, orange, dunkelrot, Rauch; erkennbare Zungen; Groesse passt zum Objekt. Performance-Modus (`PERF.on`) bleibt unveraendert, kein Kit-Feuer.

## Baustein
`public/flame-kit.js`: ein instanziertes Mesh (`flame-kit`, in `dyn`), fester Pool (1100 Teilchen normal, 1800 HQ, Typed Arrays, keine Zuweisung pro Frame), Fragment-Shader mit zerrissener Tropfen-Zunge und Ball, Hitzerampe, vormultipliziertes Blending. API: `flameFire`, `flameFireW`, `flamePuff`, `flameAnchor`. Im Performance-Modus zeichnet es nichts (`skip`).

## Bestandsaufnahme und Stand

| Szenario | Datei / Funktion | Modi | Stand | Vorher | Nachher |
|---|---|---|---|---|---|
| Brennendes Wrack | `render3d.js` (WR-Schleife), HQ: `hq-fx/smoke.js` | Normal + HQ | umgestellt | wreck-*-before | wreck-*-after |
| Fahrzeug unter 20 % | `game.js damaged()` -> `R.flameAt`, HQ: `smoke.js` | Normal + HQ | umgestellt | vehicle-*-before | vehicle-*-after |
| Molotow | `molotov-fx.js place()` | Normal + HQ | umgestellt | molotov-*-before | molotov-*-after |
| Bodenfeuer nach Bombe / Luftschlag | `molotov-fx.js` (`st.fires`) | Normal + HQ | umgestellt | ground-*-before | ground-*-after |
| Flammenstrahl Scorcher / Lobster | `render3d.js syncFlames` | Normal + HQ | umgestellt | jet-*, jetlob-*-before | jet-*, jetlob-*-after |
| Feuerball Granate (Teilchen) | `render3d.js` PT-Schleife (`p.burn`) | Normal + HQ | umgestellt | ball-*-before | ball-*-after |
| Feuerball Bombe | `bomb-fx.js stepHit` | Normal + HQ | umgestellt | bomb-*-before | bomb-*-after |
| Lagerfeuer Rebellen-HQ | `base-hq.js freedom()` (Anker) | Normal + HQ | umgestellt | camp-*-before | camp-*-after |
| Feuerstellen, Lehmoefen Stadt | `city3d.js` (Anker je `FIRES`-Eintrag) | Normal + HQ | umgestellt | town-*-before | town-*-after |
| Feuerball HQ-Einschlag | `hq-fx/blast.js` (Emitter `flameFire`, Brocken/Staubring bleiben) | nur HQ | umgestellt | blast-hq-before | blast-hq-after |
| Atombombe | `nuke-fx.js` (Ball, Zungen, Bodensaum; Szene `nukefire`) | Normal + HQ | umgestellt | nukefire-*-before | nukefire-*-after |
| yard-life.js | kein Feuer vorhanden (nur Schornstein-Rauch) | – | entfaellt | – | – |

Bilder: `docs/packages/aaa-grafik/feuer/<szene>-<normal|hq>-<before|after>.jpg`, erzeugt mit `node test/fire-shots.mjs <before|after|perf> [szenen]`.

## Hinweise
- Zusaetzlich zur Liste geaendert: `public/molotov-fx.js` (noetig fuer Molotow und Bodenfeuer).
- Die alten PT-Objekte (Granaten-Teilchen) werden weiter pro Ausstoss angelegt; der Pool des Kits selbst ist fest.
- Nur Darstellung, kein Spielzustand; Zufall nur in der Anzeige.

## Offen
Wrack-Feuer koennte noch etwas groesser sein; die abkuehlenden roten Zungen des Bomben-Feuerballs wirken leicht glasig.

- Kasten am Ziel des Flammenstrahls (HQ): Teilchen-Vierecke wurden vom Boden-Tiefentest hart abgeschnitten und liefen bis an den Rand des Vierecks aus; `flame-kit.js` schiebt jetzt jedes Teilchen um seine Groesse zur Kamera und blendet am Rand weich aus.
- Rauch ueber Feuerquellen (`hq-fx/smoke.js`): hoehere, dichtere, dunklere Saeule, setzt an der Flammenspitze an; Szene `wreckwide` (ganzes Bild, 9 s).
