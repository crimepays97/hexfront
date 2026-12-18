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
| 1 | `sol` | Soldaten (20 Waffen, siehe Tabelle unten) | `model-soldier.js` | siehe unten | 20 Waffen gesichtet (Tabelle unten). Zwei Fehler: Boss, Schmuggler. | siehe Tabelle unten | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | Leichen entstehen im Renderer (`render3d.js`), nicht in der Galerie: im Spiel noch nicht belegt |
| 2 | `kol` | Kampfpanzer | `model-tank.js` (`buildTank`) | 8900 / 8 / 6 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | nichts |
| 3 | `zar` | Zarewitsch | `model-zar.js` | 5988 / 6 / 5 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | nichts |
| 4 | `btr` | BTR-97 | `model-btr.js` | 5916 / 6 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | nichts |
| 5 | `pkr` | Panzerkarre | `model-pkr.js` | 6264 / 7 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.jpg`, `p3-schwer-wrack.jpg` | nichts |
| 6 | `plz` | Planierpanzer | `model-plz.js` | 6380 / 6 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.jpg`, `p3-schwer-wrack.jpg` | nichts |
| 7 | `vol` | K2-Volga | `model-volga.js` | 5148 / 7 / 2 (vorher 3400) | Vor der Zugmaschine lag eine Raketenspitze am Boden (lebend und als Wrack): die beiden Gefechtsköpfe wurden doppelt zum Gelenk verschoben. Detail grob (3400). | Verschiebung entfernt, Kopf sitzt auf der Rakete, auch aufgerichtet (`er=1`). | `img/modell-ueberarbeitung/p3-volga.jpg` Dazu Türen, Griffe, Spiegel, Dachluken, Tanks, Achsen, Federn, Auspuff, Winde, Tarnnetz, Staub. Jetzt 5148 / 7 / 2. Belege `p3-volga-neu.jpg`, `p3-schwer-wrack.jpg` | Knapp unter dem Band (5900); Wrack behält die Rakete |
| 8 | `nar` | Narco-Pickup | `model-narco.js` | 9436 / 47 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 47 Zeichenaufrufe (drei volle Soldaten auf der Ladefläche). | keine | `alle-leicht-2.jpg` | Aufrufe senken (Besatzung zusammenfassen) wäre ein Umbau der Soldaten-Zeichnung: gemeldet, nicht gebaut |
| 9 | `bsv` | Boss-SUV | `model-suv.js` | 3776 / 9 / 4 (vorher 2622) | Glatte schwarze Blöcke, 2622 Dreiecke, kein Unterboden. Bene baut heute selbst an der Datei. | Nur ergänzt, nichts umgebaut: Nebelleuchten, Blinker, Wischer, Chromrahmen, Dachträger, Schiebedach, Haifischantenne, Auspuff, Kennzeichen, Unterfahrschutz, Anhängerkupplung, Achsen, Bremssättel. Jetzt 3776. | `p2-leicht-vorn.jpg`, `p2-leicht-hinten.jpg`, Wrack `p2-wracks.jpg` | Unter Referenzband (5900), Karosserie bleibt bewusst glatt (Luxuswagen); Rest mit Bene abstimmen |
| 10 | `apc` | Búfalo | `model-apc.js` | 5918 / 6 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-schwer.jpg`, `p3-schwer-wrack.jpg` | nichts |
| 11 | `shm` | Matador | `model-sherman.js` | 9748 / 9 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 9748 Dreiecke, über der Leitlinie 8000. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | nichts (Bildrate gemessen, siehe Stand) |
| 12 | `hal` | Halcón | `model-halcon.js` | 4800 / 5 / 3 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.jpg`, `p3-luft-wrack.jpg` | nichts |
| 13 | `tgr` | Tigr | `model-tigr.js` | 6060 / 5 / 3 (vorher 2752) | Schütze war eine beige Klotzfigur ohne Teamfarbe, blieb auf dem Wrack stehen. 2752 Dreiecke, kein Fahrwerk, kahles Heck. | Schütze ist jetzt die Figur des Panzerkommandanten in Teamfarbe mit Händen an den Griffen, fehlt im Wrack. Neu: Türgriffe, Scharniere, Nieten, Reserverad, Kanister, Seilwinde, Plane, Dachluke, Antenne, Schaufel, Achsen, Federn, Auspuff, Schutzschild, Munitionsgurt, Staub und Rost. Jetzt 6060 / 5 / 3. | `p2-leicht-vorn.jpg`, `p2-leicht-hinten.jpg`, Wrack `p2-wracks.jpg` | nichts |
| 14 | `bab` | Babushka | `model-babushka.js` | 6132 / 4 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. Fahrerhaus etwas glatter als die Referenz. | keine | `p3-schwer.jpg`, `p3-schwer-wrack.jpg` | Fahrerhaus feiner (klein) |
| 15 | `lob` | Lobster | `model-lobster.js` | 14252 / 7 / 5 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 14252 Dreiecke, über der Leitlinie 8000. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | Dreieckszahl nur senken, wenn die Bildrate leidet |
| 16 | `mas` | Mastodon | `model-mastodon.js` | 19388 / 8 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 19388 Dreiecke, mehr als das Doppelte der Leitlinie. | keine | `alle-panzer.jpg`, `alle-panzer-wrack.jpg` | wie Lobster |
| 17 | `tec` | Technical | `model-technical.js` | 5652 / 20 / 15 | Schütze blieb auf dem Wrack stehen (`userData.crew` fehlte). | Marke gesetzt, Wrack ohne Schütze. | `p2-wracks.jpg` | 20 Zeichenaufrufe prüfen (P2) |
| 18 | `bik` | Macheten-Biker | `model-biker.js` | 14150 / 18 / 12 | Fahrer blieb auf dem Wrack sitzen. 14150 Dreiecke, weit über der Leitlinie. | Marke gesetzt, Wrack ohne Fahrer. | `p2-wracks.jpg` | Dreieckszahl und Bildrate prüfen (P2) |
| 19 | `med` | Sanitäts-LKW | `model-medic.js` | 4252 / 5 / 6 (vorher 2940) | 2940 Dreiecke, glatte Flächen, kein Fahrwerk. | Neu: Nieten, Regenrinnen, Türgriffe, Tragen mit Gurten auf dem Dach, Blattfedern, Achsen, Kardanwelle, Kühlerdeckel, Trittstufe, Dachlaterne, Schild mit Kreuz, Kanister, Rost. Jetzt 4252 / 5 / 6. | `p2-leicht-vorn.jpg`, `p2-leicht-hinten.jpg`, Wrack `p2-wracks.jpg` | Unter Referenzband (5900), kleines Fahrzeug; Laterne und Schild sind von der KI gewählt |
| 20 | `rad` | Radar-LKW | `model-radar.js` | 4580 / 8 / 9 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. 4580 Dreiecke, knapp unter dem Band. | keine | `p2-leicht-vorn.jpg`, `p2-leicht-hinten.jpg` | nichts |
| 21 | `mor` | Artillerie | `model-artillery.js`, `model-fortlv.js` | 7916 / 30 / 16 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.jpg`, `alle-stellungen-wrack.jpg` | nichts |
| 22 | `dhe` | DIY-Helikopter | `model-diy-heli.js` | 3560 / 7 / 4 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.jpg`, `p3-luft-wrack.jpg` | nichts |
| 23 | `vos` | Vostok-7 | `model-vostok.js` | 2640 / 5 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.jpg`, `p3-luft-wrack.jpg` | nichts |
| 24 | `dro` | Cobra | `model-heli.js` | 3108 / 5 / 3 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.jpg`, `p3-luft-wrack.jpg` | nichts |
| 25 | `bmb` | Bomber | `model-bomber.js` | 2840 / 14 / 10 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `p3-luft.jpg`, `p3-luft-wrack.jpg` | nichts |
| 26 | `mini` | Mosquito | `model-tank.js` (`buildAmx`) | 5784 / 8 / 7 | Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. Älterer Bau (`buildAmx`), die Minigun ist sehr groß. | keine | `p3-schwer.jpg`, `p3-schwer-wrack.jpg` | Größe der Minigun ist eine Geschmacksfrage: Entscheidung Ben und Bene |
| 27 | `mg` | MG-Nest | `model-mg.js`, `model-fortlv.js` | 6012 / 17 / 10 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.jpg`, `alle-stellungen-wrack.jpg` | nichts |
| 28 | `mgx` | Befestigtes MG-Nest | `model-mgx.js` | 23726 / 55 / 21 | Lebend stimmig. 23726 Dreiecke, 55 Aufrufe. Kein eigenes Wrack (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Wrack und Aufrufe: offen, unklar ob Absicht |
| 29 | `wire` | Stacheldraht | `model-wire.js` | 716 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Zerstört-Zustand im Spiel noch nicht belegt |
| 30 | `tun` | Tunneleingang | `model-tunnel.js` | 1152 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Zerstört-Zustand im Spiel noch nicht belegt |
| 31 | `tex` | Großer Tunnelausgang | `model-tunnel.js` (`bigExit`) | 1844 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Zerstört-Zustand im Spiel noch nicht belegt |
| 32 | `tux` | Tunnelausgang | `model-tunnel.js` | 604 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Zerstört-Zustand im Spiel noch nicht belegt |
| 33 | `camp` | Sammellager | `model-camp.js` | 3660 / 1 / 0 | Lebend stimmig, kein Wrack vorgesehen (fehlt in `HAS_WRECK`). | keine | `alle-stellungen.jpg` | Zerstört-Zustand im Spiel noch nicht belegt |
| 34 | `pak` | Panzerabwehr | `model-pak.js`, `model-fortlv.js` | 5484 / 18 / 10 | Referenz. Gesichtet lebend, im Feuer und als Wrack: Stil, Detail und Logik passen. | keine | `alle-stellungen.jpg`, `alle-stellungen-wrack.jpg` | nichts |

Dazu ohne eigenen Typ: Pferd des Berittenen (`model-horse.js`, gehört zu `gur`), Luftschlag-Jet (`model-jet.js`, Taktik, keine Einheit).

### Soldaten-Waffen (alle in `model-soldier.js`)

| Waffe | Name | Dreiecke | Befund | Änderung | Belegbild | Rest |
|---|---|---|---|---|---|---|
| `ak` | Sturmsoldat | 4816 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `uzi` | Hoodlum | 3888 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `snp` | Scharfschütze | 5064 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `snk` | Ochotnik | 5392 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `gl` | Grenadier | 4856 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `flame` | Scorcher | 5504 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `jav` | Javelin | 4752 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `eli` | Elitesoldat | 4824 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `rpg` | RPG-Schütze | 4872 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `bos` | Kartellboss | 3904 | Glut der Zigarre schwebte vor der Zigarre. | Zigarre neu gesetzt: Tabak, Aschering, Glut direkt daran. | `p1-boss-schmuggler.jpg` | nichts |
| `smu` | Schmuggler | 4152 | Naht, Tasche und Geldbündel schwebten 0,5 hinter dem Rucksack. | An die Rückwand gesetzt (x = -4,05 bis -4,2). | `p1-boss-schmuggler.jpg` | nichts |
| `erp` | Schutzgelderpresser | 3720 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `gue` | Guerillero | 5400 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `gur` | Berittener Guerillero (mit Pferd) | 9332 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `grb` | Tunnelgräber | 4604 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `rkt` | Panzerfaust | 5736 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `mol` | Molotow-Werfer | 6064 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `rsn` | Heckenschütze | 5768 | Gesichtet stehend, im Marsch und im Feuer: Stil und Detail passen, nichts schwebt. | keine | `alle-soldaten-1.jpg`, `alle-soldaten-2.jpg` | nichts |
| `pzf` | Stinger (nur alter Rundenmodus) | 4848 | Gesichtet stehend: passt. | keine | `alle-soldaten-2.jpg` | nichts |
| `sg` | Schrot (nur alte Tests) | 4632 | Gesichtet stehend: passt. | keine | `alle-soldaten-2.jpg` | nichts |
| Karte `rek` | Rekruten-Trupp (vier Ausstattungen `REKS`) | wie `ak` | Das Korn des Sturmgewehrs schwebte 0,7 über dem Handschutz (betrifft alle Träger des Sturmgewehrs, auch den Sturmsoldaten). Beim Karabiner des Guerilleros 0,2. | Korn steht jetzt als Pfosten auf dem Handschutz bzw. auf dem Lauf. | `p1-rekruten.jpg`, `p1-gewehr.jpg` | nichts |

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
W0 (Bestand) fertig, W1 (gemeinsamer Wind) gebaut und auf `staging` (VERSION 370, Karte `ein-wind`), W4 (Einsturz) erster Schritt gebaut, 18.12.2026. W2 (Basisgebäude) gesichtet und nachgebessert, W3 und W5 gesichtet (18.12.2026). Alle Belegbilder liegen seit dem 18.12.2026 als JPEG vor (vorher 20 MB als PNG).

**Prüfung im echten Spiel (18.12.2026, `node test/game-check.mjs`, Bot „schwer“, zwei Spiele von je rund 2,5 Minuten):** keine Fehler in der Konsole, 52 bis 60 Bilder je Sekunde laut Anzeige im Spiel. Im Feld gesehen: `ak`, `gl`, `snp`, `jav`, `med`, `mini`, `kol`, `mas`, `mgx` (eigene) sowie `rsn`, `gue`, `snk` (Gegner). Belegt: Gesamtfeld mit Nebel (`spiel/2-field.jpg`), Auswahl mit Reichweitenkreis und Einheitenfenster (`spiel/3-pick-kol.jpg`), Folgen-Ansicht aus dem Koloss in der Stadt (`spiel/4-follow-kol-b.jpg`), Kampf in der Stadt mit Besitzerfarben der Häuser (`spiel/6-fight-close.jpg`). Befund, nicht behoben: In der Folgen-Ansicht des liegenden Scharfschützen füllt sein eigener, halb durchsichtiger Körper die Bildmitte (`spiel/4-follow-snp-a.jpg`); das liegt an der Folgen-Kamera, nicht am Modell. Nicht belegt: Leichen aus der Nähe (im zweiten Spiel lagen 11, die Nahaufnahme traf sie nicht), Wracks (es entstand keines), die übrigen 22 Einheitentypen, weil eine Fraktion nur einen Teil bestellen darf und die Obergrenze bei 30 Einheiten liegt.

**Prüfung im Spiel, zweite Runde (18.12.2026, je ein Bot-Spiel als Kartell, Krasny Vektor und Rebellen, `FACTION=cartel|krasny|freedom node test/game-check.mjs`):** alle drei ohne Fehler in der Konsole, 42 bis 60 Bilder je Sekunde laut Anzeige. Zusammen mit der ersten Runde standen 31 der 42 Einheitenkarten (`UNIT_CARDS`) lebend im Feld: `ak gl snp jav med mini kol mas` (Terra Firma), `uzi smu erp nar bos apc shm bik` (Kartell), `flame rpg snk tgr eli btr zar bab` (Krasny Vektor), `rsn gue gur grb mol rkt tec` (Rebellen). Nicht gesehen: `dro`, `bmb`, `hal`, `vos` (bestellt, zum Zeitpunkt der Aufnahme nicht im Feld), `rek` (bestellt, im Feld zählt der Trupp als `ak`), `pkr`, `dhe`, `plz`, `lob`, `vol`, `rad` (Bestellung abgelehnt, vermutlich Geld, Chips oder Obergrenze). Nahaufnahme mit dem nächsten Zoom des Spiels (`R.focus`, Zoom 14): Stadt mit wehenden Haus-Fahnen `spiel/stadt-nah-krasny.jpg`. Befunde, nicht behoben: (1) Ohne Öl bleiben die bestellten Fahrzeuge an der Kaserne stehen und stecken dabei ineinander (`spiel/basis-stau-krasny.jpg`); das ist Spielverhalten, keine Modellfrage. (2) Leichen liegen nur 30 s, die Nahaufnahme kam jeweils zu spät. (3) Wracks: Das Skript fand keinen sicheren Ort eines Wracks, kein Beleg.

**W2 Basisgebäude:** 14 Ansichten in der Galerie (`/gallery.html?k=world`, neu darin: Ölturm 7, Waffenfabrik, Flugfeld). Messung Dreiecke / Aufrufe / bewegliche Teile: Ölturm 1 bis 7: 1968/5/2, 3196/9/4, 4632/11/5, 6432/14/5, 9336/32/17, 10928/37/21, 12564/47/31; Chipfabrik 6804/32/16; Forschung 6272/24/9; Satellit 6140/41/3; Drogenlabor vorher 712/15/1, jetzt 3768/35/1. Das Drogenlabor war der einzige Ausreißer und hat jetzt Fahrwerk, Fensterrahmen, Dachträger mit Gasflaschen, Kochtisch mit Glasgeräten, Fässer mit Deckeln, Kanister, Säcke, Generator, Leiter (von der KI gewählt). Bewegung belegt als Bildfolge (0,5 s Abstand, veränderte Pixel gegen Bild 1): Öltürme 19971, Werke 14470, Waffenfabrik und Flugfeld 3649 (`w2-basis-oel-1/2.jpg`, `w2-basis-werke-1/2.jpg`, `w2-basis-militaer-1/2.jpg`). Montage: `montage-alle-basisgebaeude.jpg`.

**W3 und W5 Stadt und Deko:** sechs feste Ansichten gesichtet (`img/modell-ueberarbeitung/welt/house-a, market, yard, street, palms, ruins`): Häuser, Dachaufbauten, Markisen, Requisiten und Pflanzen sind in Stil und Detail einheitlich, kein schwebendes Teil gefunden. Nicht einzeln je Art abgenommen. Die gestreiften Dach-Markisen (Besitzzeichen) sind starre Platten und wehen nicht.

**Abstimmung mit den Nachbar-Sitzungen (Nachtrag der Hauptsitzung, 18.12.2026):**

Für die Texturen-Sitzung (Tabelle `CAMP` in `public/hq-base.js`, gehört ihr, von mir nicht angefasst). Neue Farben, die ich in `public/desert-barracks.js` eingeführt habe und die dort eine Zeile brauchen:

1. `#a8643c` (Konstante `CLAY`): Tontöpfe, gebrannter Ton.
2. `#e8d9a0` (Konstante `LAMP`): Lampenglas an Laternen, Scheinwerfern, Flutlichtern, Landelichtern.
3. `#7d6a48`: Ölflecken auf dem Boden des Fahrzeughofs (flache Platte, Erde).

Alle anderen Teile der Feinschicht nutzen Farben, die es in der Datei schon gab (`#5d6046` Zeltnaht und Hangarrahmen, `#2a2620` Eisen und Öffnungen, `#d8d2c0` helle Geräte, `#26241f` Gummi, `#3a3a34` Stahlrahmen und Sicken, `#c0392b` Rot, `#c9a548` Messing, dazu die Sand-, Zelt- und Stahltöne der Palette). Achtung für die Zuordnung: Dieselbe Farbe trägt jetzt teils ein anderes Material als bisher, zum Beispiel sind die Sandsäcke (`#b9a679`, `#a8956a`) jetzt runde Körper statt Quader, die Farbe ist gleich geblieben. Im Drogenlabor (`public/models3d.js`, `site('meth')`) habe ich Teile ergänzt; dessen Farben stehen im Code des Blocks und sind nicht gegen `CAMP` geprüft.

Für die AAA-Grafik-Sitzung („lebendige Einheiten“ über `poseUnit` / `poseSoldier`): Ich habe KEINE Bewegung an Einheiten gebaut und fasse `poseUnit` und `poseSoldier` nicht an; an Einheiten habe ich nur feste Teile ergänzt (Tigr, Sanitäts-LKW, Boss-SUV, K2-Volga, Wracks ohne Besatzung, Korn an Gewehren). Diese Felder sind frei: Federung, Nicken, Wanken, Staub je Schritt, flatternde Stoffe an Einheiten. Gebaut habe ich nur Bewegung der Welt, in diesen Dateien: gemeinsamer Wind `tickWind()` in `public/world-plants.js` (Wert `WIND`, im Performance-Modus Böe 0), Stoffwelle der Haus-Fahnen in `public/city3d.js` (`batch(..., wave)`), Rauchdrift in `public/world-fx.js`, Fahnen der Basis in `public/base-anim.js`, Einsturz in `public/house-fall.js`. Wer flatternde Stoffe an Einheiten baut, sollte denselben Wind lesen (`WIND` aus `world-plants.js`), damit alles in eine Richtung weht.

**Prüfung im Spiel, dritte Runde (18.12.2026):** Vier Bot-Spiele mit gezielten Bestellungen (`KEYS=... node test/game-check.mjs`), alle „errors none“. Grund der abgelehnten Bestellungen aus Runde 2: Die Bestellung fasst 30 Plätze (Tier I 1, Tier II 3, Tier III 5, Tier IV 7); wer alle Karten nacheinander bestellt, bekommt die späten nicht mehr. Neu lebend gesehen: K2-Volga (`vol`, auch in der Folgen-Ansicht), Sanitäts-LKW (`med`). Leichen aus der Nähe belegt (Kartell-Spiel, vier Körper). Wracks belegt für Cobra (`dro`), Bomber (`bmb`) und Vostok-7 (`vos`), allerdings im Kriegsnebel, also blass. Befund: Die drei Flieger stürzten ab, weil das Öl bei 0 stand (Meldung im Spiel „Öl leer: Fahrzeuge stehen, Helikopter stürzen ab“); deshalb standen in Runde 2 keine Flieger im Feld. Weiter nicht lebend gesehen: `dro bmb hal vos` (brauchen Öl), `pkr dhe plz` (brauchen Schrott), `lob rad` (Bestellung abgelehnt, Grund nicht ausgelesen), `rek` zählt im Feld als `ak`. Das Prüfskript beobachtet jetzt bis zu 60 s und fährt sofort hin, wenn eine Leiche oder ein Wrack erscheint (Prüfhaken `window.__hf3d.decals`). Beleg: `img/modell-ueberarbeitung/spiel/runde-3-leichen-wracks.jpg`.

**Prüfung im Spiel, vierte Runde (18.12.2026, alle elf bisher ungesehenen Karten, `test/card-shots.mjs`, Bot „schwer“, Pause per Taste P, Kamera auf die Einheit gerichtet, Flieger mit Flughöhe eingerechnet; je Karte Bilder `spiel/<schlüssel>-feld|nah|nah-gewaehlt|folgen-a|b|c|schuss|wrack.jpg`):** Server lokal mit `--var DISCORD_FAKE:1` (mit `STAGING:1` verlangt der Worker eine Anmeldung). Alle Läufe „errors none“, 58 bis 60 Bilder je Sekunde laut Anzeige. Ergebnis je Karte (gesehen · bewegt · schießt · Wrack):

| Karte | Fraktion | gesehen | Befund |
|---|---|---|---|
| `dro` Cobra | Terra Firma | ja | Fliegt hoch über den Häusern, Schatten am Boden, Rotor und Waffen sichtbar, schießt (`dro-schuss.jpg`); Wrack schon in Runde 3 belegt. Kein Fehler. |
| `bmb` Bomber | Terra Firma | ja | Vierpropellermaschine im Flug, Schatten, bewegt sich (764 Einheiten in 2 s), Schuss gesehen; Wrack Runde 3. Kein Fehler. |
| `hal` Halcón | Kartell | ja | Hubschrauber olivgrün, Rotor und Heckrotor, schwebt über den Dächern, Schuss gesehen (`hal-schuss.jpg`). Kein Fehler. |
| `vos` Vostok-7 | Krasny Vektor | ja | Fünfblatt-Rotor, Kanzel-MG, Schuss gesehen; Wrack Runde 3. Kein Fehler. |
| `dhe` DIY-Helikopter | Rebellen | ja | Zwei Mann mit Minigun auf Kufengestell, feuert (Leuchtspur, `dhe-nah.jpg`). Kein Fehler. |
| `pkr` Panzerkarre | Rebellen | ja | Gepanzerter Sechsradwagen im Feld und neben dem Planierpanzer (`pkr-nah.jpg`), fährt, steht auf dem Boden. Schuss und Wrack in diesem Lauf nicht gesehen, Wrack Runde 1 in der Galerie. |
| `plz` Planierpanzer | Rebellen | ja | Panzer mit Räumschild, fährt, Wrack liegt dunkel und verkohlt zwischen den Häusern (`plz-wrack.jpg`). Schuss nicht gesehen. |
| `vol` K2-Volga | Krasny Vektor | ja | Rakete liegt auf der Zugmaschine (nicht am Boden davor), fährt, Wrack gesehen. Schuss nicht gesehen. |
| `lob` Lobster | Krasny Vektor | ja | Flammenpanzer mit Besatzung, fährt. Schuss und Wrack nicht gesehen. |
| `rek` Rekruten | Krasny Vektor | teilweise | Der Trupp (drei Soldaten, Sturmgewehr) war im Feld und bewegte sich, die Nahaufnahme traf ihn nicht sauber, weil er an der Kaserne zwischen den Fahrzeugen stand: Einzelbild nicht eindeutig. Schuss und Wrack (Soldaten: Leiche) nicht gesehen. |
| `rad` Radar-LKW | AURORA | ja | Radarschüssel dreht sich, grüner Strahl und Reichweitenring, steht auf dem Boden. Fahrt und Schuss nicht (die Karte hat keine Waffe, im Lauf kein Marschbefehl). Wrack nicht gesehen. |

Hinweise: (1) AURORA ist im Spiel gesperrt (`FACTION_SOON`), Bots ziehen sie nie. Für `rad` wurde nur im lokalen Arbeitsbaum die Zeile `FACTION_SOON = []` kurz geändert und danach zurückgesetzt, nichts davon ist im Commit. (2) Schüsse und Wracks von Bodenfahrzeugen hängen davon ab, ob der Bot sie in die Reichweite einer Gegnerin schickt; wo nicht gesehen, ist das keine Aussage gegen das Modell. (3) Bei `bmb-schuss.jpg` zeigt die Info-Tafel noch die vorher gewählte Cobra, die Maschine im Bild ist der Bomber. (4) Das Skript `test/card-shots.mjs` bestellt die Karten gezielt (`FACTION=<fraktion> KEYS=a,b node test/card-shots.mjs <ordner>`, `AIR` = Flughöhe für Flieger). Keine Modelländerung nötig, keine Optikfehler gefunden.

**W2b Kasernenlinie (Auftrag Ben 18.12.2026: jedes Modul der Linie, aus der die Einheiten kommen, auf den Detailgrad der Stadthäuser):** Die Linie besteht aus 14 Modularten in `public/desert-barracks.js` (Rundturm, Zeltreihe, Lehmhaus, Fahrzeughof, Hangar, Kommandohaus, Tor, Langbaracke, Hofhaus, Containerblock, Lazarett, Funkposten, Landeplatz-Haus, Viereckturm), auf der breiten Karte stehen 21 Module je Seite. Vorher hatte die Sitzung „Welt-Detailtiefe“ Fenster, Türen, Sandsäcke, Fässer, Kisten und Putz verfeinert (Commit `085e1c6`); Zelte, Laster, Panzer, Container, Masten und die Dächer waren noch glatte Klötze. Jetzt: (1) Gemeinsame Bauteile feiner: Zelt (Nähte, Firststange, Vorbau mit Tür, Netzfenster, Heringe, Ofenrohr), Laster (Spriegel, Stoßstange, Scheinwerfer, Spiegel, Tank, Reserverad), Panzer (Laufrollen, Kotflügel, Blende, Mündungsbremse, Luken, Antenne), Kuppel (9 Scheiben statt 4, Spitze), Tarnnetz (hängende Ränder), Stahlcontainer (Sicken, Eckpfosten). (2) Je Modul eine eigene Feinschicht `DETAIL`: Dachbrüstungen mit Wasserspeiern, Klimageräte, Laternen, Antennen, Schüsseln, Wäscheleinen, Töpfe, Bänke, Tische, Feuerstellen, Kanister, Reifenstapel, Munitionskisten, Schilder in Teamfarbe; dazu Eigenes je Modul (Kragsteine und Scharten an den Türmen, Säulenvorbau am Kommandohaus, Schranke mit Gegengewicht und Betonsperren am Tor, Geländer und Landelichter am Landeplatz, Steigsprossen an den Masten, Motor am Kran im Fahrzeughof, Trage und Sauerstoffflaschen am Lazarett). (3) Drei Fehler behoben: Fenster am Kommandohaus hingen außerhalb der Wand in der Luft, Fenster im Hofhaus standen quer aus der Wand, Zelttüren ragten durch die Dachschräge. Messung beide Basen zusammen (`STATS=1 node test/gallery-shots.mjs`): 86408 Dreiecke / 199 Aufrufe vorher, 183696 / 203 nachher. Bildzeit (`node test/world-shots.mjs perf`, 150 Einheiten, ganzes Feld / Zoom 6 / Zoom 10): 5,0 / 4,4 / 4,5 ms; die Szene hat dabei 1,48 Mio. Dreiecke. Im echten Spiel 60 Bilder je Sekunde (`BASEROW=1 node test/game-check.mjs`, „errors none“). Belege: `img/modell-ueberarbeitung/kaserne/vorher-nachher.jpg`, `reihe-1.jpg` bis `reihe-3.jpg`, `im-spiel.jpg`. Nur Optik: keine Hindernisse, keine Trefferboxen, keine neue Bewegung. Rest: Hologramm-Kaserne (grauer Block) unverändert; die acht doppelt vorkommenden Modularten sehen bis auf Zufallsteile gleich aus.

**W2b Abschluss (18.12.2026, Sitzung barracks):** Neuer Prüfer `node test/barracks-openings.mjs` (ohne Browser): jede Tür und jedes Fenster der Linie liegt auf einer Wand, in deren Rändern und überlappt keinen Nachbarn samt Rahmen und Fensterläden. Vorher 37 Verstöße (Fenster in der Luft, Tür und Fenster übereinander am Kommandohaus, Lehmhaus, Langbaracke, Funkposten, Landeplatz-Haus, Wachhaus am Tor, Laternen frei hängend); jetzt 0 von 79 Öffnungen. Umbau nur von Öffnungen und ihrer Deko: Lehmhaus, Kommandohaus, Langbaracke (vier Fenster, zwei Türen, Arkadenpfeiler je auf einem Pfeiler zwischen den Öffnungen, Arkade höher, damit sie keine Türstürze durchstößt), Funkposten, Landeplatz-Haus (Mittelfeld für die Klimageräte), Wachhaus am Tor (Tür vorn, Fenster in den Seitenwänden). Platz, Größe, Hindernisse und Trefferboxen unverändert; keine neue Farbe, also keine neue `CAMP`-Zeile. Belege: `img/modell-ueberarbeitung/kaserne/abnahme-1.jpg` bis `abnahme-3.jpg`, `abnahme-hq.jpg`, `abnahme-im-spiel.jpg`.

**W2c Fensterläden und Sandsäcke (Auftrag Ben 18.12.2026):** Befund Läden: An den Stadthäusern war ein Laden immer 5 Einheiten breit, das Fenster 11 oder 13, ein Paar konnte das Fenster also nie schließen (`world-house.js`). An der Kaserne hing nur ein einzelner Laden auf einer Seite, und die drei Seitenfenster des Rundturms standen quer zur Wand (`desert-barracks.js` `win`). Jetzt: Ein Flügel ist halb so breit wie das Fenster, hat Lamellen und Scharniere; an der Kaserne immer als Paar (offen an der Wand oder ein Flügel zu), die Turmfenster drehen sich mit der runden Wand und haben keine Läden. Befund Sandsäcke: Die Haufen in und um die Stadt waren kantige Klumpen mit zufällig verschobenen Ecken (`world-props.js` `lump`), also Steine; die Wälle der Kaserne waren Quader. Jetzt: Stadt-Sack als Kissen mit 12 x 6 Feldern, flacher Unterseite, hängenden Enden, Knoten und Schattierung von unten nach oben (`sack`); Kaserne mit rundem Sack-Körper im Baukasten (`models3d.js` `kit.bag`, glatte Normalen) in drei Lagen im Verband; Säcke der Stellungen (MG-Nest, Panzerabwehr, Artillerie, Lager: `model-parts.js` `bag`) mit 12 statt 8 Seiten und 5 statt 3 Höhen. Die Säcke der zwei festen MG-Nester (`model-mgx.js`) waren schon rund. Messung: Basen 183696 auf 222136 Dreiecke; MG-Nest 7884, Panzerabwehr 7212, Artillerie 9788; Bildzeit 5,1 / 5,3 / 4,6 ms (`node test/world-shots.mjs perf`, vorher 5,0 / 4,4 / 4,5). Beleg: `img/modell-ueberarbeitung/kaserne/laeden-sandsaecke.jpg`. Rest: Die Säcke der Stellungen bleiben facettiert (ihr Baukasten kennt nur ebene Flächen), nur feiner.

**W4 Einsturz, erster Schritt:** `house-fall.js` hatte schon Ruck, Sacken der Geschosse von oben, seitliches Rutschen, Staub und Trümmerhaufen. Neu: Vor dem Fall sackt die Dachkante ungleichmäßig (Risse), und jedes Geschoss kippt beim Sacken zur schwachen Seite, alles darüber kippt mit. Dauer und Zeitpunkte unverändert, weiter eine reine Funktion von (Alter, Haus-Nummer): beide Spieler sehen denselben Fall. Beleg: `img/modell-ueberarbeitung/w4-einsturz-folge.jpg` (Zeilen: Haus mit 1, 2, 3 Geschossen; Spalten: 0,05 s, 0,3 s, 0,6 s, 0,9 s, 1,3 s, 2,5 s nach dem Fall; aufgenommen mit `/world-view.html?fall=1&fallat=<s>`). Schwäche des Belegs: In Zeile 1 und 2 steht das Haus am linken Bildrand, Spalte 1 ist vor dem Kameraschwenk aufgenommen. Offen: lose Teile, die einzeln fallen, rollender Schutt, Einschusslöcher, Schadensstufen nach Lebenspunkten.

Bildrate in der Stadt mit 150 Einheiten (`BASE_URL=http://127.0.0.1:8811 SECS=5 node test/world-shots.mjs perf`, Median je Bild):

| Ansicht | vor W1 | nach W1 |
|---|---|---|
| ganzes Feld | 5,2 ms | 5,4 ms |
| Stadt Zoom 6 | 4,6 ms | 4,8 ms |
| Stadt Zoom 10 | 4,6 ms | 4,4 ms |

Die Unterschiede liegen in der Streuung der Messung (0,2 ms).

### W1: ein Wind für alles (gebaut)
- `tickWind()` in `public/world-plants.js` setzt einmal je Bild `WIND.t` (Uhr des Browsers), `WIND.gust` (Stärke 0,1 bis 1,5, langsame Böen mit 20 s bis 2 min Periode) und `WIND.dir` (Richtung pendelt um ±0,3 rad). Kein Spielzustand, kein Zufall der Simulation.
- Davon lesen: Palmen, Gras, Büsche, Wäsche, Markisen, Pergola, Balkontücher (Vertex-Shader `windMaterial`, schon vorhanden), neu die Haus-Fahnen und Banner (Stoffwelle im Vertex-Shader der einen Instanz-Zeichnung, `city3d.js` `batch(..., wave)`), die Fahnen und der Windsack der Basis (`base-anim.js`, Böe hebt und senkt das Tuch, das freie Ende flattert schneller), der Schornsteinrauch (`world-fx.js`, Richtung und Weite).
- Performance-Modus: `WIND.gust = 0`. Pflanzen, Tücher und Fahnen stehen still, die Basis-Fahnen rechnen nichts mehr je Bild. Beleg: Bildfolge mit `PERF.on`, 0 veränderte Pixel in 0,6 s.
- Belege: `img/modell-ueberarbeitung/w1-stadt-wind-1..3.jpg` (drei Bilder im Abstand 0,5 s, 34998 und 31472 veränderte Pixel gegen Bild 1), `w1-basis-fahnen-1..3.jpg` (10438 und 10559). Werkzeug: `node test/seq-shots.mjs`.
- Von der KI gewählt: Böen-Perioden, Stärke-Bereich, Wellenform der Fahnen.
- Noch nicht am Wind: Staubteilchen und Staubwirbel der Wüste (`desert3d.js`, `world-fx.js`), Zelte der Kaserne (verschmolzenes Mesh ohne Windwert).

### Tabelle Welt (Bestand aus dem Code, 164 Arten: Basis 40, Stadt 37, Befestigungen 13, Gelände und Deko 64, Zerstörung 10)

Gezählt sind Arten (Bau-Funktionen), nicht Stückzahlen. Untervarianten (19 Dachaufbauten, 7 Fensterarten, 4 Palmen) stehen in einer Zeile. Spalte „Stand“: geprüft = im Bild gegen die Checkliste gesehen; offen = noch nicht einzeln abgenommen.

| Gruppe | Art (Anzahl) | Datei | Bewegt sich | Stand |
|---|---|---|---|---|
| Basis | Kaserne Wüste, 14 Bauten (14) | `desert-barracks.js:238` | 5 Fahnen (jetzt im Wind), Blinklichter, Radar | alle 14 Modularten verfeinert und im Spiel angesehen (`kaserne/reihe-1.jpg` bis `reihe-3.jpg`, `kaserne/im-spiel.jpg`) |
| Basis | Kaserne Hologramm (1), Sockelplatten (1), leere Bauplatte (1), Bodenzaun (1) | `models3d.js:503-545, 696` | nein | offen |
| Basis | Ölturm Stufe 1 bis 7 (7) | `base-oil.js:50` | Pumpen, Block im Bohrturm, Tankwagen, Fahne, Flamme, Dampf, Lüfter | Fahne geprüft, Rest offen |
| Basis | Chipfabrik (1) | `base-chip.js:28` | Rolltor, Gabelstapler, Leuchte, Lüfter, Dampf, Fahne | Fahne geprüft, Rest offen; Förderband und Roboterarm fehlen |
| Basis | Labor (1) | `base-lab.js:20` | Scanner, Instrument, Portalwagen, Fahne, Lüfter | offen |
| Basis | Satellitenstation (1) | `models3d.js:651`, `base-sat.js:10` | Schüssel schwenkt bei Lizenz, Blinklichter | offen |
| Basis | Drogenlabor (1) | `models3d.js:634` | Blinklicht, Rauch | offen |
| Basis | Waffenfabrik (1), Flugfeld (1), Bomber-Landeplätze (1) | `base-military.js:34, 70, 102` | Dampf, Blinker, Fahne, Pistenfeuer, Radar, Windsack (im Wind) | offen |
| Basis | Hof: Signalmast, Tankwagen, Gabelstapler, Arbeitsplätze, Schubkarre, Arbeiter, Gerüst der Befestigungen, Hof-Deko (8) | `yard-life.js`, `yard-crew.js`, `render3d.js:770`, `world-desert.js:181` | Lampe, Fahrt, Gabel, Posen, Gerüst wächst, Deko im Wind | offen; Gerüste für Basisgebäude gibt es nicht |
| Stadt | Hausblock mit 1 bis 3 Geschossen, Sockel und Putz, Dach in 4 Stilen, Wasserspeier, Tür, Fenster (7 Arten), Balkon, Markise, Außentreppe, Sandwehe (10) | `world-house.js:124-294` | Markise und Balkontuch im Wind | offen |
| Stadt | Dachaufbauten (19): Tank, Antenne, Klimagerät, Schüssel, Solar, Lüfter, Teppich, Topf, Verschlag, Brennholz, Krüge, Tisch, Plane, Luke, Wäsche, Pergola, Hütte, Schornstein, Kisten | `world-house.js:28-121, 303` | Wäsche und Pergola im Wind, Schornstein raucht | offen |
| Stadt | Marktstand (1) | `world-props.js:286` | Markisenrand im Wind | offen |
| Stadt | Haus-Fahne, Banner, Dach-Markise (3) | `city3d.js:535` | jetzt Stoffwelle im Wind, Hissen | geprüft (`w1-stadt-wind`) |
| Stadt | Bunker-Stahlplatten, Krone, Einnahme-Ring, Einnahme-Zone (4) | `city3d.js:31, 576-594` | Ring tickt, Zone atmet | offen |
| Befestigungen | Stacheldraht, 3 Tunnel, Sammellager, MG-Nest, Raketen-Nest, Artillerie, Befestigtes Nest, Stufe 2/3, Dachvarianten, Tunnel-Ansicht (13) | `model-*.js`, `models3d.js:203` | Waffen drehen und feuern | Modelle im Einheiten-Teil geprüft; Draht schwingt nicht, Tunnelklappe bewegt sich nicht: offen |
| Gelände | Pflanzen (12): 4 Palmen, Gras, Busch, Dornbusch, Agave, Opuntie, Akazie, Felsen, Hain | `world-plants.js` | alle im Wind | geprüft (`w1-stadt-wind`) |
| Gelände | Requisiten (31): Fass, Kiste, Krüge, Säcke, Laterne, Feuerstelle, Trog, Körbe, Stand, Brunnen, Karren, Sandsäcke, Lehmmauer, Lager, Teppichständer, Wäscheleine, Lehmofen, Hühnerstall, Planendach, Schild, Heu, Reifen, Autowrack, Ölfässer, Paletten, Munitionskisten, Kanister, Hesco, Flutlicht, Panzersperre, Tisch | `world-props.js:154-657` | Teppich, Wäsche, Plane im Wind; Feuer und Ofen rauchen | offen |
| Gelände | Wüste (21): Wall, Drahtzaun, Felsbrocken, Felsmassive, Dornsträucher, tote Bäume, 4 Zaun-Requisiten, Wrackhüllen, Staub, Ebene, Dünen, Himmel, Wolkenschatten, Vögel, Staubwirbel, Sandtreiben, Rauch, Mauerrest | `desert3d.js`, `world-desert.js`, `world-fx.js` | Staub, Vögel, Wolken, Rauch (im Wind) | offen; Staub folgt dem Wind noch nicht |
| Zerstörung | Hauseinsturz, Trümmerhaufen, Einsturz-Staub, plattgefahrene Deko, Fahrzeugwrack, Bomber-Wrack, Heli-Absturz, Krater, Brandfleck, fliegender Schutt (10) | `house-fall.js`, `city3d.js:103`, `models3d.js:307` | Einsturz in 1,55 s (Geschosse sacken von oben), Staub | offen; Risse, lose Teile, rollender Schutt fehlen; Basisgebäude haben kein Wrack |

Nicht im Code vorhanden (Wunschliste der Erweiterung, wäre Neues, nur gemeldet): Stadttore, Zäune, Hofmauern als eigenes Objekt, Windmühlen, Hunde, Zivilisten, Förderband und Roboterarm der Chipfabrik, Gerüste und Kräne für Basisgebäude, Start und Landung am Flugfeld als Bildfolge, HP-abhängige Schadensstufen an Häusern, Einschusslöcher.

Nicht anfassen (Hindernisse und Treffer): `city.js` (`cityHit`, `cityBlocked`, `cityPush`, `cityBlast`), `house-up.js`, `deco.js`, die Zufallsfolge in `world-house.js:292-294`, `decoLayout` in `city3d.js:452`.

## DoD
1. Jede der 34 Zeilen und jede Waffen-Zeile hat Befund, Änderung, Belegbild, Rest.
2. `npx vitest run` grün, Konsole der Galerie ohne Fehler.
3. Abdeckung: Zahl der Zeilen gleich Zahl der Schlüssel in `UNITS` (Befehl steht beim Ergebnis).
4. Zielerfüllung: Bildmontage aller Einheiten nebeneinander.
5. Jeder Push auf `staging` mit `VERSION` +1 und Karte.
6. Teil Welt: Tabelle gezählt gegen den Code, Bildfolgen je Animation, Montage aller Gebäude, Einsturz für drei Haustypen, Bildrate Stadtmitte vorher und nachher.
