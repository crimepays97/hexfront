# Paket: Wüsten-Szene (Kaserne, Hof-Gebäude, Umgebung)

## Problem
Im Wüsten-Theme wirkt die Basis wie ein blaugrauer Hologramm-Block im Sand; Hof-Gebäude sind schlicht und still, die Umgebung leer.

## Intent
Die Szene soll lebendig und stimmig sein: Die Basis erzählt, was aus ihr kommt (Infanterie, Fahrzeuge, Hubschrauber), und es bewegt sich etwas.

## Goal
1. Kaserne als **Mischung**: Mitte Infanterie-Kaserne (Lehmziegel, Tore, Zinnen), daneben Fahrzeughallen mit Tarnnetz und geparkten Panzern, an den Enden Landeplätze auf dem Dach mit Hubschraubern (drehender Rotor). Wehende Flaggen in der Spielerfarbe an Dach, Türmen und Mast.
2. Hof-Gebäude (Ölbohrturm, Chipfabrik, Forschungszentrum, Satellitenstation) detaillierter und mit kleinen Animationen (Ventilator, Radar, Dampf, Blinklicht, Flackerflamme).
3. Spielfeld und Umgebung schöner (Mesas am Horizont, Büsche, tote Bäume, treibender Staub, Requisiten).
4. Wüsten-Palette für alle Gebäude; Hologramm-Theme bleibt unverändert. Nur Optik, keine Regeln.

## Plan
1. `public/models3d.js`: Warm-Palette im Wüsten-Skin (`TINT`), Effekt-Register `fx` (flag, rotor, blink, pulse, steam), Hof-Gebäude ausbauen.
2. `public/desert-barracks.js`: eine gemischte Kaserne statt drei Varianten (Taste B entfällt).
3. `public/render3d.js`: `animateBases` kennt die neuen Arten.
4. `public/desert3d.js`: Umgebung.
5. Prüfung: echte Screenshots (Wüste, gegen Bot), Konsole, `npx vitest run`.

## Stand
Zweig `feature/desert-kaserne` (lokal, nicht gepusht). Vorstufe: drei Varianten (Commit 92f919c), Ben wollte stattdessen die Mischung.

## DoD
- [ ] Kaserne gemischt, Flaggen wehen
- [ ] Hof-Gebäude detailliert, je mindestens eine Animation
- [ ] Umgebung bereichert
- [ ] Screenshots geprüft, Tests grün
- [ ] Ben hat gesehen (nicht gepusht)

## Stand 14.12.2026 (abends)
- Kaserne als Mischung: Mitte Lehm-Kaserne (Infanterie), daneben Fahrzeughallen mit Tarnnetz und Panzer, an beiden Enden Hubschrauber-Landeplaetze auf dem Dach mit drehendem Rotor, Tuerme mit Blinklicht; die drei Varianten und die B-Taste sind entfernt.
- Wehende Flaggen in Spielerfarbe (Dachkanten, Tuerme, Mast in der Mitte).
- Hofgebaeude: Wuestenpalette; Bohrturm (Huette, Fass, Fackel, Blinklicht), Chipfabrik (Saegedach, Luefter, Schornsteine mit Dampf), Forschungszentrum (Radar dreht, Kuppel, Tank), Satellitenstation (Blinklichter, Mast).
- Umgebung: Mesas, Buesche, tote Baeume, Fass/Kisten/Reifen/Sandsack/Wracks am Zaun, Staub.
- Belegt: Screenshots im Spiel, vitest 217/217.

## Stand 14.12.2026 (spaet): Korrektur nach Bens Sicht
- Felsen am Horizont: keine gestapelten Quader mehr, sondern verwitterte Formationen (Gesteinsschichten, Taille, Felsbrocken, Nadel) in `crag()` in `desert3d.js`.
- Steine, Buesche, tote Baeume und Zaun-Requisiten im Massstab zu den Einheiten verkleinert (etwa Faktor 2 bis 4).
- Keine Hubschrauber mehr auf den Landeplaetzen (Pad bleibt leer, ein Dach-Landeplatz im Padhaus).
- Kaserne: 14 verschiedene Abschnitte (Rundturm, Zeltreihe, Sandsteinhaus, Fahrzeughof, Hangar, Kommando, Tor, Langbau, Kuechenzelt, Munitionslager, Lazarett, Funkposten, Padhaus, Eckturm), je mit eigener Vor-/Rueckversetzung und Bodenfarbe; neue Kit-Formen `prism`/`pyr` fuer Zeltdaecher.

## Stand 14.12.2026 (Massstab)
- Massstab: die Einheiten sind Massgeber. Soldat = 35 Bauteil-Einheiten hoch (ca. 1,8 m, 19 je Meter), Panzer 115 x 50 x 38 (gemessen an `model-soldier.js` mal `USC` 2,88 und `model-tank.js`). Tueren 42, Geschoss 58, Sandsackwand 23, Kiste 14, Fass 17, Lkw 95 lang; steht als Kopfkommentar in `desert-barracks.js`.
- Kaserne darauf neu gebaut; Chipfabrik und Forschungszentrum auf Geschosshoehe gebracht. Draussen: Steine, Buesche, Baeume, Zaun (36 hoch) und Zaun-Requisiten relativ zum Soldaten (0,40 Welteinheiten) verkleinert.
- Zwei Module ersetzt: Munitionslager durch Container-Unterkunft (zweistoeckig, Laufsteg, Treppe), Kuechenzelt (Pyramide) durch Sandstein-Innenhofhaus mit Brunnen und Schattendach.

## Stand 14.12.2026 (Bodentexturen)
- Problem: Das grosse gemalte Bodenbild (max. 8192 px fuer das ganze Feld) und die weit gestreckte Sandkachel der Ebene (eine Kachel = ca. 30 Welteinheiten) wirkten aus der Naehe weich und flach.
- Loesung: `detailize()` in `desert3d.js` legt im Shader eine feine, kachelnde Detail-Textur (Koernung, Weichwellen, Kiesel, Haarrisse) in Weltkoordinaten auf Feld, Ebene, Wall und Duenen, in zwei Massstaeben, mit Abklingen ueber die Entfernung. Nur im Wuesten-Look (`DETAIL.on`); das Hologramm bleibt unveraendert.

## Stand 14.12.2026 (Boden, Korrektur nach Bens Bild)
- Befund: Die Detail-Textur hatte grosse Wolken (Periode 4 bis 16), die sichtbar kachelten und ein Muster ergaben; die gemalten Riffel- und Risslinien (Breite 12 bis 20 px, Laenge 500 bis 1500) passten nicht zum Detailgrad.
- Aenderung: Detail-Textur nur noch mit feinen Oktaven (24 bis 192), weniger und kleinere Kiesel, keine Risse. Sandkachel der Ebene ohne Riffellinien, kleine Flecken statt grosser, feines Korn. Gemalte Riffel auf dem Feld kurz (90 bis 320), duenn (3 bis 6 px) und blass; Risse duenn und blass.
- Neu: etwa 110 kleine Duenen und Windruecken rund ums Feld (instanziert, windgerichtet, jede mit eigener Groesse und Toenung).

## Stand 14.12.2026 (Dünen raus, Außenboden ruhiger)
- Kleine Duenen wieder entfernt (Ben: haesslich). Feldboden und Hinterhof bleiben unveraendert.
- Aussen weniger kritzelig: Rand der gemalten Bodentextur (ausserhalb des Zauns) mit ruhigem Sand ueberdeckt (Tuffs, Risse, Riffel, Kiesel dort weg); Detail auf der Ebene von 0,9 auf 0,35, auf Wall 0,5, auf grossen Duenen 0,3; Korn der Sandkachel weniger und blasser.
- Hinweis: ein einzelner Bot-Test (R6) schlug einmal im Gesamtlauf fehl und lief danach einzeln 9/9 und zweimal im Gesamtlauf 217/217 (zufaellig, Simulation unberuehrt).

## Stand 14.12.2026 (Feld ohne Linien)
- Aus dem gemalten Feldboden entfernt: trockene Buescheln (die handfoermigen Striche), Risse, Riffellinien, Reifenspuren. Bleiben: weiche Flecken und Kiesel.
- Detail-Schicht auf dem Feld von 0,7 auf 0,5 (ein wenig glatter, deutlich weniger als aussen).
