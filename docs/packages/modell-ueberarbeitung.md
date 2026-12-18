# Paket: Modell-Überarbeitung (alle Einheiten aus einem Guss)

Auftrag: Ben, 18.12.2026. Zweig `modell-ueberarbeitung` (eigener Arbeitsbaum), Push nur auf `staging`.

## Problem
Es gibt 34 Typen in `UNITS` (`public/sim.js`) und dazu 20 Soldaten-Waffen. Einige Modelle sind nicht fertig: Detailgrad und Stil passen nicht zum Rest, Teile sitzen unlogisch oder schweben, Bewegungen fehlen.

## Intent
Alle Einheiten wirken wie aus einem Guss: gleicher Stil, gleicher Detailgrad, glaubwürdig gebaut und bewegt.

## Goal (prüfbar)
Jede Einheit besteht die Einzelabnahme (Checkliste a bis h unten), belegt durch Bilder lebend und als Wrack. Jede Einheit hat unten eine Zeile mit Befund, Änderung, Belegbild, Rest.

## Harte Grenzen
1. Nur Optik und Animation. Keine Werte, nichts in `sim.js`, was Zustand oder Zufall berührt.
2. Push nur auf `staging`, `VERSION` je Push +1, Karte in `public/changes.json`.
3. Neue Animationen beachten `PERF.on`.

## Messwerkzeug
- Galerie `/gallery.html` (seit diesem Paket mit allen 34 Typen und allen Soldaten-Waffen; zwei Fehler der Galerie behoben: Soldaten ab der zweiten Zelle wurden nicht gezeichnet).
- Befehl: `BASE_URL=http://localhost:8811 STATS=1 node test/gallery-shots.mjs <tag> "<name>=k=<liste>&state=idle|march|fire|dead"`; `STATS=1` gibt Dreiecke, Zeichenaufrufe und bewegliche Teile je Modell aus.
- Bilder liegen unter `docs/packages/img/modell-ueberarbeitung/`.

## Referenz (festgelegt in `CLAUDE.md`, Abschnitt „Neue 3D-Modelle“)
Gemessen am 18.12.2026 mit dem Befehl oben (`state=idle`):

| Gruppe | Referenz | Dreiecke | Aufrufe | bewegl. Teile |
|---|---|---|---|---|
| Kettenfahrzeug | `kol` Kampfpanzer | 8900 | 8 | 6 |
| Kettenfahrzeug | `zar` Zarewitsch | 5988 | 6 | 5 |
| Radfahrzeug | `btr` BTR-97 | 5916 | 6 | 3 |
| Hubschrauber | `vos` Vostok-7 | 2640 | 5 | 3 |
| Hubschrauber | `dro` Cobra | 3108 | 5 | 3 |
| Soldat | `ak` Sturmsoldat | 4816 | 15 | 17 |
| Stellung | `mg` MG-Nest | 6012 | 17 | 10 |
| Stellung | `pak` Panzerabwehr | 5484 | 18 | 10 |
| Stellung | `mor` Artillerie | 7916 | 30 | 16 |

Daraus das Band „Referenzniveau“: Fahrzeug 5900 bis 8900 Dreiecke, Hubschrauber 2600 bis 3100, Soldat 3700 bis 6100. Wer deutlich darunter liegt, ist zu grob. Wer darüber liegt, wird auf Leistung geprüft (Richtwert `welt-stilsprache.md`: Fahrzeug bis 8000, 12 Aufrufe).

## Checkliste je Einheit
a) Stil · b) Detailgrad · c) Logik (nichts schwebt, nichts durchdringt) · d) Realismus (Maße zum Vorbild) · e) Bewegung · f) Waffen · g) Zustände (lebend, Wrack, Leiche) · h) Verträglichkeit (Teamfarbe, Auswahl, Verblassen, Fernstufe, Folgen, Admin-Namen)

## Plan (Pakete)
1. P0 Bestandsaufnahme: Galerie erweitern, alle Einheiten messen und ansehen (lebend, Marsch, Feuer, Wrack). 
2. P1 Soldaten: schwebende Teile, Waffenvarianten.
3. P2 Leichte Radfahrzeuge: `bsv`, `tgr`, `med`, `rad`, `tec`, `nar`, `bik`.
4. P3 Schwere Fahrzeuge: `vol`, `bab`, `btr`, `apc`, `pkr`, `plz`, `kol`, `zar`, `shm`, `mini`, `mas`, `lob`.
5. P4 Luft: `dro`, `vos`, `hal`, `dhe`, `bmb`.
6. P5 Stellungen: `mor`, `mg`, `mgx`, `pak`, `camp`, `wire`, `tun`, `tux`, `tex`.
7. P6 Abschluss: Abdeckung zählen, Bildmontage aller Einheiten.

## Stand
P0 fertig. Erstes Paket (18.12.2026): Boss, Schmuggler, Volga-Raketenspitze, Wracks ohne Besatzung (Technical, Tigr, Biker), Detail Tigr, Sanitäts-LKW, Boss-SUV. Tests: `npx vitest run` 543 von 543. Auf `staging` als VERSION 365 (Commit 2d6a7ae), Karte `modelle-aus-einem-guss`.

Zweites Paket: K2-Volga feiner, alle 34 Typen gesichtet und eingetragen. Bildrate mit 150 Einheiten (`BASE_URL=http://127.0.0.1:8811 SECS=5 node test/perf.mjs`): ganzes Feld 5,5 ms je Bild (Median), Zoom 6 5,5 ms, Zoom 10 8,4 ms. Vergleich alter Stand (fremder Server, anderes Verzeichnis, daher nur grob): 5,6 / 5,3 / 7,3 ms.

Messfalle: Auf Port 8811 lauschte zeitweise ein zweiter Server (`0.0.0.0:8811`, fremde Sitzung). Deshalb immer `BASE_URL=http://127.0.0.1:8811` verwenden, nie `localhost`.

## Einheiten (34 Typen aus `UNITS`, Stand Erstmessung 18.12.2026)

| Nr. | Typ | Name | Modelldatei | Dreiecke / Aufrufe / bewegl. | Befund | Änderung | Belegbild | Rest |
|---|---|---|---|---|---|---|---|---|
| 1 | `sol` | Soldaten (20 Waffen, siehe Tabelle unten) | `model-soldier.js` | siehe unten | 20 Waffen gesichtet (Tabelle unten). Zwei Fehler: Boss, Schmuggler. | siehe Tabelle unten | `alle-soldaten-1.png`, `alle-soldaten-2.png` | Leichen entstehen im Renderer (`render3d.js`), nicht in der Galerie: im Spiel noch nicht belegt |
| 2 | `kol` | Kampfpanzer | `model-tank.js` (`buildTank`) | 8900 / 8 / 6 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | nichts |
| 3 | `zar` | Zarewitsch | `model-zar.js` | 5988 / 6 / 5 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | nichts |
| 4 | `btr` | BTR-97 | `model-btr.js` | 5916 / 6 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | nichts |
| 5 | `pkr` | Panzerkarre | `model-pkr.js` | 6264 / 7 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.png`, `p3-schwer-wrack.png` | nichts |
| 6 | `plz` | Planierpanzer | `model-plz.js` | 6380 / 6 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.png`, `p3-schwer-wrack.png` | nichts |
| 7 | `vol` | K2-Volga | `model-volga.js` | 5148 / 7 / 2 (vorher 3400) | Vor der Zugmaschine lag eine Raketenspitze am Boden (lebend und als Wrack): die beiden Gefechtsköpfe wurden doppelt zum Gelenk verschoben. Detail grob (3400). | Verschiebung entfernt, Kopf sitzt auf der Rakete, auch aufgerichtet (`er=1`). | `img/modell-ueberarbeitung/p3-volga.png` Dazu Türen, Griffe, Spiegel, Dachluken, Tanks, Achsen, Federn, Auspuff, Winde, Tarnnetz, Staub. Jetzt 5148 / 7 / 2. Belege `p3-volga-neu.png`, `p3-schwer-wrack.png` | Knapp unter dem Band (5900); Wrack behält die Rakete |
| 8 | `nar` | Narco-Pickup | `model-narco.js` | 9436 / 47 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 47 Zeichenaufrufe (drei volle Soldaten auf der Ladefläche). | keine | `alle-leicht-2.png` | Aufrufe senken (Besatzung zusammenfassen) wäre ein Umbau der Soldaten-Zeichnung: gemeldet, nicht gebaut |
| 9 | `bsv` | Boss-SUV | `model-suv.js` | 3776 / 9 / 4 (vorher 2622) | Glatte schwarze Blöcke, 2622 Dreiecke, kein Unterboden. Bene baut heute selbst an der Datei. | Nur ergänzt, nichts umgebaut: Nebelleuchten, Blinker, Wischer, Chromrahmen, Dachträger, Schiebedach, Haifischantenne, Auspuff, Kennzeichen, Unterfahrschutz, Anhängerkupplung, Achsen, Bremssättel. Jetzt 3776. | `p2-leicht-vorn.png`, `p2-leicht-hinten.png`, Wrack `p2-wracks.png` | Unter Referenzband (5900), Karosserie bleibt bewusst glatt (Luxuswagen); Rest mit Bene abstimmen |
| 10 | `apc` | Búfalo | `model-apc.js` | 5918 / 6 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.png`, `p3-schwer-wrack.png` | nichts |
| 11 | `shm` | Matador | `model-sherman.js` | 9748 / 9 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 9748 Dreiecke, über der Leitlinie 8000. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | nichts (Bildrate gemessen, siehe Stand) |
| 12 | `hal` | Halcón | `model-halcon.js` | 4800 / 5 / 3 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.png`, `p3-luft-wrack.png` | nichts |
| 13 | `tgr` | Tigr | `model-tigr.js` | 6060 / 5 / 3 (vorher 2752) | Schütze war eine beige Klotzfigur ohne Teamfarbe, blieb auf dem Wrack stehen. 2752 Dreiecke, kein Fahrwerk, kahles Heck. | Schütze ist jetzt die Figur des Panzerkommandanten in Teamfarbe mit Händen an den Griffen, fehlt im Wrack. Neu: Türgriffe, Scharniere, Nieten, Reserverad, Kanister, Seilwinde, Plane, Dachluke, Antenne, Schaufel, Achsen, Federn, Auspuff, Schutzschild, Munitionsgurt, Staub und Rost. Jetzt 6060 / 5 / 3. | `p2-leicht-vorn.png`, `p2-leicht-hinten.png`, Wrack `p2-wracks.png` | nichts |
| 14 | `bab` | Babushka | `model-babushka.js` | 6132 / 4 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. Fahrerhaus etwas glatter als die Referenz. | keine | `p3-schwer.png`, `p3-schwer-wrack.png` | Fahrerhaus feiner (klein) |
| 15 | `lob` | Lobster | `model-lobster.js` | 14252 / 7 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 14252 Dreiecke, über der Leitlinie 8000. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | Dreieckszahl nur senken, wenn die Bildrate leidet |
| 16 | `mas` | Mastodon | `model-mastodon.js` | 19388 / 8 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 19388 Dreiecke, mehr als das Doppelte der Leitlinie. | keine | `alle-panzer.png`, `alle-panzer-wrack.png` | wie Lobster |
| 17 | `tec` | Technical | `model-technical.js` | 5652 / 20 / 15 | Schütze blieb auf dem Wrack stehen (`userData.crew` fehlte). | Marke gesetzt, Wrack ohne Schütze. | `p2-wracks.png` | 20 Zeichenaufrufe prüfen (P2) |
| 18 | `bik` | Macheten-Biker | `model-biker.js` | 14150 / 18 / 12 | Fahrer blieb auf dem Wrack sitzen. 14150 Dreiecke, weit über der Leitlinie. | Marke gesetzt, Wrack ohne Fahrer. | `p2-wracks.png` | Dreieckszahl und Bildrate prüfen (P2) |
| 19 | `med` | Sanitäts-LKW | `model-medic.js` | 4252 / 5 / 6 (vorher 2940) | 2940 Dreiecke, glatte Flächen, kein Fahrwerk. | Neu: Nieten, Regenrinnen, Türgriffe, Tragen mit Gurten auf dem Dach, Blattfedern, Achsen, Kardanwelle, Kühlerdeckel, Trittstufe, Dachlaterne, Schild mit Kreuz, Kanister, Rost. Jetzt 4252 / 5 / 6. | `p2-leicht-vorn.png`, `p2-leicht-hinten.png`, Wrack `p2-wracks.png` | Unter Referenzband (5900), kleines Fahrzeug; Laterne und Schild sind von der KI gewählt |
| 20 | `rad` | Radar-LKW | `model-radar.js` | 4580 / 8 / 9 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 4580 Dreiecke, knapp unter dem Band. | keine | `p2-leicht-vorn.png`, `p2-leicht-hinten.png` | nichts |
| 21 | `mor` | Artillerie | `model-artillery.js`, `model-fortlv.js` | 7916 / 30 / 16 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.png`, `alle-stellungen-wrack.png` | nichts |
| 22 | `dhe` | DIY-Helikopter | `model-diy-heli.js` | 3560 / 7 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.png`, `p3-luft-wrack.png` | nichts |
| 23 | `vos` | Vostok-7 | `model-vostok.js` | 2640 / 5 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.png`, `p3-luft-wrack.png` | nichts |
| 24 | `dro` | Cobra | `model-heli.js` | 3108 / 5 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.png`, `p3-luft-wrack.png` | nichts |
| 25 | `bmb` | Bomber | `model-bomber.js` | 2840 / 14 / 10 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.png`, `p3-luft-wrack.png` | nichts |
| 26 | `mini` | Mosquito | `model-tank.js` (`buildAmx`) | 5784 / 8 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. Älterer Bau (`buildAmx`), die Minigun ist sehr groß. | keine | `p3-schwer.png`, `p3-schwer-wrack.png` | Größe der Minigun ist eine Geschmacksfrage: Entscheidung Ben und Bene |
| 27 | `mg` | MG-Nest | `model-mg.js`, `model-fortlv.js` | 6012 / 17 / 10 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.png`, `alle-stellungen-wrack.png` | nichts |
| 28 | `mgx` | Befestigtes MG-Nest | `model-mgx.js` | 23726 / 55 / 21 | Lebend stimmig. 23726 Dreiecke, 55 Aufrufe. Kein eigenes Wrack (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Wrack und Aufrufe: offen, unklar ob Absicht |
| 29 | `wire` | Stacheldraht | `model-wire.js` | 716 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Zerstört-Zustand im Spiel noch nicht belegt |
| 30 | `tun` | Tunneleingang | `model-tunnel.js` | 1152 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Zerstört-Zustand im Spiel noch nicht belegt |
| 31 | `tex` | Großer Tunnelausgang | `model-tunnel.js` (`bigExit`) | 1844 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Zerstört-Zustand im Spiel noch nicht belegt |
| 32 | `tux` | Tunnelausgang | `model-tunnel.js` | 604 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Zerstört-Zustand im Spiel noch nicht belegt |
| 33 | `camp` | Sammellager | `model-camp.js` | 3660 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.png` | Zerstört-Zustand im Spiel noch nicht belegt |
| 34 | `pak` | Panzerabwehr | `model-pak.js`, `model-fortlv.js` | 5484 / 18 / 10 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.png`, `alle-stellungen-wrack.png` | nichts |

Dazu ohne eigenen Typ: Pferd des Berittenen (`model-horse.js`, gehört zu `gur`), Luftschlag-Jet (`model-jet.js`, Taktik, keine Einheit).

### Soldaten-Waffen (alle in `model-soldier.js`)

| Waffe | Name | Dreiecke | Befund | Änderung | Belegbild | Rest |
|---|---|---|---|---|---|---|
| `ak` | Sturmsoldat | 4816 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `uzi` | Hoodlum | 3888 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `snp` | Scharfschütze | 5064 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `snk` | Ochotnik | 5392 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `gl` | Grenadier | 4856 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `flame` | Scorcher | 5504 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `jav` | Javelin | 4752 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `eli` | Elitesoldat | 4824 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `rpg` | RPG-Schütze | 4872 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `bos` | Kartellboss | 3904 | Glut der Zigarre schwebte vor der Zigarre. | Zigarre neu gesetzt: Tabak, Aschering, Glut direkt daran. | `p1-boss-schmuggler.png` | nichts |
| `smu` | Schmuggler | 4152 | Naht, Tasche und Geldbündel schwebten 0,5 hinter dem Rucksack. | An die Rückwand gesetzt (x = -4,05 bis -4,2). | `p1-boss-schmuggler.png` | nichts |
| `erp` | Schutzgelderpresser | 3720 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `gue` | Guerillero | 5400 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `gur` | Berittener Guerillero (mit Pferd) | 9332 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `grb` | Tunnelgräber | 4604 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `rkt` | Panzerfaust | 5736 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `mol` | Molotow-Werfer | 6064 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `rsn` | Heckenschütze | 5768 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.png`, `alle-soldaten-2.png` | nichts |
| `pzf` | Stinger (nur alter Rundenmodus) | 4848 | Gesichtet stehend: passt. | keine | `alle-soldaten-2.png` | nichts |
| `sg` | Schrot (nur alte Tests) | 4632 | Gesichtet stehend: passt. | keine | `alle-soldaten-2.png` | nichts |
| Karte `rek` | Rekruten-Trupp (vier Ausstattungen `REKS`) | wie `ak` | Das Korn des Sturmgewehrs schwebte 0,7 über dem Handschutz (betrifft alle Träger des Sturmgewehrs, auch den Sturmsoldaten). Beim Karabiner des Guerilleros 0,2. | Korn steht jetzt als Pfosten auf dem Handschutz bzw. auf dem Lauf. | `p1-rekruten.png`, `p1-gewehr.png` | nichts |

## Teil 2: Welt (Erweiterung von Ben, 18.12.2026)

### Problem, Intent, Goal
Problem: Gebäude, Stadt, Befestigungen, Deko und Zerstörung sind nicht nach demselben Maßstab geprüft wie die Einheiten, und vieles steht still, was sich bewegen könnte. Intent: Die Welt wirkt wie die Einheiten aus einem Guss und lebt. Goal: Tabelle „Welt" deckt alle Gebäude, Stadtteile, Befestigungen und Deko-Objekte ab (gezählt gegen den Code); jede animierbare Sache hat ihre Animation oder eine begründete Ausnahme; Belege als Bildfolgen (drei Bilder im Abstand 0,5 s), Bildmontage „alle Gebäude nebeneinander", Einsturz für drei Haustypen als Bildfolge.

### Umfang
1. Basis: Kaserne (`desert-barracks.js`), Ölturm Stufe 1 bis 7 (`base-oil.js`), Chipfabrik (`base-chip.js`), Labor (`base-lab.js`), Satellitenstation (`base-sat.js`), Drogenlabor, Flugplatz und Waffenfabrik (`base-military.js`), Arbeiter und Baustellen, Hof.
2. Stadt: Haustypen, Dächer und Aufbauten, Markisen, Stände, Türen, Fenster, Balkone, Treppen, Mauern, Brunnen, Straßenmöbel; Haus-Ausbauten (`house-up.js`).
3. Befestigungen und Feldobjekte (Überschneidung mit Teil 1, Nr. 21, 27 bis 34).
4. Gelände und Deko: Pflanzen (`world-plants.js`), Felsen, Wracks, Fässer, Kisten, Zelte, Wäsche, Fahnen.
5. Zerstörung: `house-fall.js`, Trümmer, Ruinen, Wracks der Basisgebäude.

### Checkliste je Objekt
a) Stil und Detailgrad · b) Logik · c) Realismus · d) Bewegung · e) Zustände (intakt, beschädigt, zerstört, im Bau, Besitzerfarbe) · f) Verträglichkeit (Hindernisse und Trefferboxen unverändert, Nebel, `PERF.on`, `HQ.on`; Materialien so lassen, dass die Sitzung „HQ-Texturen" sie überschreiben kann)

### Harte Ergänzungen
1. Animation nur im Renderer (Zeit aus `performance.now()`), nie im Spielzustand. Wind ist reine Optik.
2. Bildrate in der Stadtmitte vor und nach jeder Gruppe messen und hier notieren.
3. Fahnen und Stoffe per Instanzen oder Vertex-Shader, nicht je Objekt auf der CPU. Im Performance-Modus statisch oder weg.
4. Neues Leben in der Stadt (Hunde, Zivilisten) nur als Vorschlag melden, nicht bauen.

### Plan Welt
1. W0 Bestandsaufnahme: alle Bauwerke und Deko-Arten aus dem Code zählen, Tabelle anlegen, was sich heute schon bewegt.
2. W1 Gemeinsamer Wind (ein Wert: Richtung, Stärke, Böen) für Fahnen, Stoffe, Pflanzen, Rauch.
3. W2 Basisgebäude: Bewegung und Zustände.
4. W3 Stadt: Häuser, Dachaufbauten, Treffer-Reaktion.
5. W4 Einsturz mehrstufig.
6. W5 Deko und Befestigungen.

### Stand Welt
Noch nicht begonnen (Erweiterung kam am 18.12.2026 während Paket P1).

### Tabelle Welt
Wird in W0 angelegt.

## DoD
1. Jede der 34 Zeilen und jede Waffen-Zeile hat Befund, Änderung, Belegbild, Rest.
2. `npx vitest run` grün, Konsole der Galerie ohne Fehler.
3. Abdeckung: Zahl der Zeilen gleich Zahl der Schlüssel in `UNITS` (Befehl steht beim Ergebnis).
4. Zielerfüllung: Bildmontage aller Einheiten nebeneinander.
5. Jeder Push auf `staging` mit `VERSION` +1 und Karte.
6. Teil Welt: Tabelle gezählt gegen den Code, Bildfolgen je Animation, Montage aller Gebäude, Einsturz für drei Haustypen, Bildrate Stadtmitte vorher und nachher.
