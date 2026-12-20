# Stadt in der Mitte und Grafik-Effekte (Entwurf, lokal)

> **Stand 20.12.2026 (gegen `origin/staging` geprüft):** "Entwurf, lokal" ist überholt. Die Stadt in der Mitte steht auf `staging` (`public/city3d.js` seit Commit 8b8a567 vom 14.12.2026: Häuser, Wege, Zerstörung, Trümmer); Feinschliff in `welt-detailtiefe.md`, `haeuser-atmosphaere.md`, `aaa-grafik.md`.

**Problem:** Das Feld ist in der Mitte leer; Einheiten laufen geradeaus, Reichweite entscheidet, Effekte (Staub, Spuren, Licht) fehlen.
**Intent:** Eine Stadt in der Mitte erzwingt Häuserkampf am Anfang und macht Outranging schwer; die Effekte 1 bis 4 geben dem Feld Leben.
**Goal:** Lokal sichtbarer Entwurf (nicht gepusht): Stadt aus Sandsteinhäusern, die einstürzen; Wege, Sichtlinie, Verhalten; Tilt-Shift, Staub/Spuren, Kampfspuren, Licht.

## Stadt (`public/city.js`, `public/city3d.js`, Tests `test/city.test.ts`)
- Reicht je Seite halb so weit zur MG-Stellung (`RT.nestX`) wie die Mitte von ihr entfernt ist (`CITY_REACH` 0,5): etwa x 3954 bis 6414.
- Kein Raster: Gruppen aus Einzelhaus, L, U um einen Hinterhof, Paar mit Durchgang, zufällig gesetzt (fester Startwert, in jedem Spiel gleich, um 180° gedreht für die andere Seite). Mindestens 56 Abstand zwischen Gruppen (Gassen nur für Infanterie), Allee 170 breit (Panzer), Querstraße in der Mitte.
- Größen wie in der Basis: Stockwerk 58, Tür 42 x 24, Fenster 13 x 22 (Kit-Einheiten, 1 = Q = 1,15 Feldeinheiten); Soldat 35. Meist ein oder zwei Stockwerke, selten drei.
- Wege: Wegefeld je Richtung (Zellen 20), neu berechnet, wenn ein Haus fällt. In der Stadt kein MARCH-Sprint (Tempo `CITY_PACE` 1,0), Stop-and-Go je Soldat im eigenen Takt (`cityPace`).
- Direktes Feuer geht nicht durch Häuser (`shut` in `sim.js`); Granaten, Artillerie, Javelin, Luftfahrzeuge schießen darüber.
- Zerstörung: Artillerie, Granate, Luftschlag, Javelin, Panzergranate und überrollende Panzer (1200 Schaden/s) nehmen Haus-HP (500 + 300 je Stockwerk). Haus sinkt in 1,5 s ein, Staubwolke, Trümmer bleiben und blockieren nicht mehr.
- Panzer und MiG-Panzer fahren durch Häuser (überrollen), Infanterie nicht; Befestigungen nicht in Häusern.
- Alte Tests laufen ohne Stadt (`createRt(seed, { city: false })`).

## Effekte (render3d.js, game.js)
1. Staub hinter Einheiten, Reifenspuren hinter Panzern (verblassen in 26 s).
2. Kampfspuren: Ruß, Krater und Bruchstücke bleiben (bis 160), verbrannte Stelle unter Wracks.
3. Dynamisches Licht: Pool aus 5 Punktlichtern für Explosionen und Panzerschüsse.
4. Tilt-Shift: Schärfeband in der Mitte, weich zu Ober- und Unterkante.

## Stand 14.12.2026 abends
- Hologramm-Look entfernt: `skin.js` kennt nur noch die Wüste, Skin-Knöpfe im Startmenü weg, Stadt nur im Wüstenlook.
- Verhaltenstest `node test/city-behaviour.mjs [Partien] [Minuten]`: ganze Bot-Partien, misst Einheiten in Häusern, Stillstand über 20 s, Durchquerungszeit. Ergebnis 3 Partien à 6 Minuten: 0 Einheiten in Häusern, 0 Stillstände über 20 s. Gefundene Fehler und Behebung: Soldaten blieben an Hauskanten hängen, weil die Luftlinie zum Ziel eine Ecke streifte (jetzt folgen sie dann dem Wegefeld); Rückschub aus der Wand höchstens 14 (Wegefeld hält 16 Abstand).
- Bekannt: an Engstellen stauen sich Soldaten bis etwa 8 s (Abstand 22 zwischen Einheiten), das löst sich von selbst.
- Kampfpanzer (`kol`) schießt Häuser ab, wenn dahinter ein Gegner steht, den ein Verbündeter sieht (Verbündeter in 1,2-facher eigener Reichweite mit freier Sicht, oder Luftheld). Allein ist der Panzer hinter der Wand blind und fährt weiter (überrollt das Haus). `houseShot`/`spotted` in `sim.js`, `cityFirst` in `city.js`, Test in `city.test.ts`. Schuss ohne Flugbahn: Mündungsfeuer, sofortiger Einschlag an der Hauswand, Schaden wie normaler Panzerschuss.
- Boden der Stadt (15.12.): wird in die Feldtextur gemalt (`paintTown` in `city3d.js`), gleicher Sand wie das Feld, aber dunkler und rauer (Staubflecken, Kies), Wege am dunkelsten mit Radspuren, Gassen dunkel am Wandfuß, weiche Ränder zum Feld.
- Hitboxen: runde Körper (`PUSH` 11) statt eckiger Rückschub, Wegefeld 10er-Zellen mit 13 Wandabstand, Wegpunkt per Sichtlinie bis zu 7 Zellen voraus (glatte Wege statt Treppen). Häuser selbst waren schon bis auf 2 Einheiten genau der sichtbare Baukörper.
- Deko (kleine Dinge in Spielergröße): Laternen an den Alleen und Wänden, Fässer, Kisten, Krüge, Säcke, Marktstände mit Markise, Brunnen, Handkarren, Palmen, Büsche, Sandsäcke; nach beiden Enden der Stadt hin dünner als Übergang. Keine Kollision (rein optisch).
- Marktstände mit Kollision (15.12.): 22 Stände (je Seite 11) in `makeCity` (eigener Zufallsstrom, Häuserplan unverändert), an Hauswänden, mit freiem Weg davor. Wie ein kleines Haus: Soldaten laufen herum, Panzer überrollt (220 HP), Granaten zerstören sie, Wegefeld rechnet sie ein. Niedrig: sie halten Schüsse nicht auf (`low`). Test in `city.test.ts`.
- Bilder: `docs/packages/stadt-screens/`.

## Offen
- Leistung auf echter Grafikkarte messen (Browser-Fenster der Sitzung ist langsam; Lichter und 100 Häuser sind die Kandidaten).
- Lebensdauer 100 s (`RT.lifeCycles`): zu Fuß braucht man durch die Stadt etwa 60 s, Einheiten ohne Gegner kommen kaum noch bis zum Gegner. Balance liegt bei Bene.
- Bot und Server laufen mit der Stadt (gleicher Code), `test/bot-match.mjs` nicht erneut gemessen.

## Stand 15.12.2026 (Hitkoerper, Haeuser nicht plattfahrbar, Kulisse)
- **Trefferkoerper `HB` (sim.js)** = Radius des runden Koerpers, der mit Haeusern, Befestigungen und anderen Einheiten kollidiert und von Geschossen getroffen wird, gemessen an den gezeichneten Modellen: Soldat 16, Technical 30, MiG-Panzer 32, Kampfpanzer 44, MG-Nest 55, befestigtes MG-Nest 75, PaK 42, Artillerie 55. Vorher 2 x rad (Panzer 28, Nest 32): Modelle ragten in Haeuser und Nester.
- **Haeuser sind fest fuer alle**: kein Plattfahren mehr (`cityRoll` entfernt), auch Stände nicht. Haeuser fallen nur durch Raketen, Flaechenschaden, Luftschlag und den Kampfpanzer, der sie gezielt abschiesst (`houseShot`; die Granate schlaegt im Haus ein und fliegt nicht weiter).
- **Wegefeld je Klasse** (`PADS` in city.js): Infanterie haelt 18 zur Wand, Fahrzeuge 48. Fahrzeuge fahren daher die Alleen (170 breit), nicht die engen Gassen (56).
- Befestigungen: Platzierung haelt `HB + 10` zu Haeusern; Einheiten halten `HB`-Abstand zu ihnen; Geschosse treffen die Oberflaeche (`hitR`, 0,8 x HB) statt der Mitte.
- Kulisse: einzelne Palmen, Buesche, Kisten, Faesser, Sandsaecke und Grasbueschel verstreut auf dem ganzen Feld (`ground` in city3d.js, 330 Abstand, nicht in der Naehe von Nestern, Stadt, Endstreifen).
