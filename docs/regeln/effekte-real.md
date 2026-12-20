# Regel: Rauch, Staub, Nebel, Feuer und Funken laufen ueber `real-fx.js`

[Ben 21.12.2026] Jeder neue Effekt dieser Art wird in der Technik der Einschlaege gebaut: beleuchtete, wogende Puffs aus dem Atlas von `public/real-fx.js`, nicht als flache Sprites.

## Pflicht fuer neue Effekte
1. Rauch, Staub und Bodenringe: Partikel in `shot-fx.js` (`emit`) oder Feld-Partikel `PT` mit Rauch-/Staubfarbe nutzen; sie werden automatisch zu `realFx.legacy`. Eigene Sprites daneben bauen ist nicht erlaubt.
2. Dauerfeuer mit Rauchsaeule: `flameAt` (ruft `shot.burn`), nie eigener Zufalls-Rauch.
3. Muendungsfeuer: `realFx.muzzle` (Kanonen) oder `realFx.smallMuzzle` (Handwaffen); jedes Feuer bekommt Funken (heller Kern, Zacken, Funken, Rauchfaden).
4. Alles neue achtet `PERF.on` (Leistungsmodus: kein Rauch, kein Staub) und die Mengengrenze `budget()` in `real-fx.js`.
5. Pruefung vor dem Push: Szenenbild mit `test/fire-shots.mjs`, Labor `fx-lab.html`, Messung `test/perf.mjs` (400 Einheiten, Bildzeit nicht schlechter als vorher), Vollsuite.

## Noch nicht umgestellt (Stand 21.12.2026)
Nebel des Kriegsnebels (Shader) und Hausfall-Staub in `city3d.js`; Paket `docs/packages/rauch-und-feuer-real.md`.
