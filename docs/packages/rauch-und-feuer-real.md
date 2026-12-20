# Rauch, Staub und Feuer wie in den Vorlagen (Technik von `real-fx.js`)

**Problem:** Brandrauch (Wracks, brennende Fahrzeuge) war im Normalmodus kaum sichtbar, Mündungsfeuer der Handwaffen wirkte flach, und aller alter Rauch und Staub wurde als flache Sprites gezeichnet; nur die Einschläge (seit V507) nutzen die neue Technik (lit, wogende Puffs aus Atlas mit Höhenfeld).
**Intent (Ben 21.12.2026):** jeder Rauch, Nebel und Staub so wie in den Vorlagebildern (dunkle Rauchsäule über brennendem Panzer, weiße Wolken, Staub), mit derselben Technik wie die Einschläge; Feuer realistischer, auch aus schießenden Einheiten.
**Goal:** alle Rauch-/Staubquellen laufen über `real-fx.js`; Brandsäule dunkel, dicht, vom Wind geneigt; Handwaffen-Mündungsfeuer mit weißem Kern, Zacken, Funken und Rauchfaden.

## Stand 21.12.2026 (Zweig `experiment/fahrzeuge`, nicht gepusht)
| Gruppe | Quelle | Stand |
|---|---|---|
| G1 | Brandsäule über Wrack und Fahrzeug unter 20 % (`render3d.js flameAt`, ruft `shot.burn` -> `realFx.burn`) | umgestellt, 2 Runden; alter Zufalls-Rauch (`PT`) bei `REAL` aus |
| G2 | aller Rauch, Staub und alle Bodenringe in `shot-fx.js` (Mündungsrauch, Raketenspuren, Rohrstaub, Fahrzeugstaub über `kit.puffs`) | zentral umgeleitet: `emit()` reicht Rauch-, Puff-, Staub- und Wellenzellen an `realFx.legacy()` |
| G3 | Mündungsfeuer Handwaffen und MGs (`realFx.smallMuzzle`) | weißer Kern, Zackenstern, Funken, Rauchfaden; Kanonen nutzten `realFx.muzzle` schon |
| G4 | Feld-Partikel `PT` (Rauch, Staub; render3d.js) werden zu real-fx-Puffs | umgestellt (Granaten-/Treffer-Rauch, Reifenstaub); Feuer-Partikel (`k`,`burn`) bleiben |
| G5 | Nebel (Kriegsnebel-Bänke), Wolken, Hausfall-Staub (`house-fall.js`), Hof-Rauch (`yard-life.js` nutzt `kit.puffs`, damit schon G2) | **offen** |
| G6 | HQ-Modus (`hq-fx/smoke.js`) behält seine eigene Säule | bewusst nicht angefasst |

## Messung / Prüfung
- Bilder: `node test/fire-shots.mjs <phase> wreckwide,wreck,vehicle <ordner>`, `fx-lab.html?w=kol|ak` mit `window.lab.fire()`.
- Tests: Vollsuite 687 von 687 (`npx vitest run --exclude ".claude/**" --exclude "node_modules/**"`).

## Offen
- G4, G5 (siehe Tabelle). Kosten im Gefecht (viele Puffs) noch nicht gemessen; `budget()` in `real-fx.js` begrenzt die Menge.
- Echtes Spiel mit Anmeldung nicht geprüft (nur Labor- und Szenenbilder).

## Standard
Regel `docs/regeln/effekte-real.md` (Ben 21.12.2026): alle kuenftigen Effekte dieser Art in dieser Technik.

## Runde 4 (Ben 21.12.2026: "uebereinander gestapelt, bei der Atombombe noch das alte")
Befund: Einschlaege zeigten die echte Explosion UND die alten Feuerkugeln und Glow-Scheiben aus `game.js`/`render3d.js`; Bombe (`bomb-fx.js`) und Atombombe (`nuke-fx.js`) hatten komplett eigene Sprite-Systeme.
- `shot-fx.js ev()`: impact, airhit, ground, rkthit (nicht nuke), gunhit, death (Fahrzeug) loesen `burst` (= `realFx.blast`) aus.
- `render3d.js`: alte Feuer-/Blitz-Partikel (`k:1`, nicht `burn`) und die orange Glow-Scheibe (`f.sp`) entfallen bei `REAL`.
- `bomb-fx.js`: Bombeneinschlag = `realFx.blast`; alte Sprites aus.
- `nuke-fx.js`: Feuerball, Stiel, Kappe und Staubwand ueber `realFx.nukeCloud`; alte Sprites und `flamePuff`-Kugeln aus.
- Bleibt bewusst: Kriegsnebel-Schleier (Shader, Sichtgrenze = Spielmechanik), HQ-Modus-Saeule, Schadensflaechen-Markierungen (`wave`-Ringe).
- Hausfall-Staub laeuft ueber die `PT`-Umleitung (Runde 3).
