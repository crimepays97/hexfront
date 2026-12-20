# Performance-Ausbau: Instanzierung und Vertex-Animation der Fahrzeuge

**Problem:** 400 Fahrzeuge kosten 39 ms Bildzeit (Szenengraph: Matrizen, Zeichenaufrufe, ~30 Knochen je Besatzung); die Fern-Stufe halbiert das (400 alle: 19,9 ms), aber das Spiel wird komplexer und das Einheitenlimit soll steigen.
**Intent (Ben 21.12.2026):** beste Performance, auch wenn es ein größerer Umbau ist; Limit hoch ohne Ruckeln.
**Goal:** 400 gemischte Fahrzeuge unter 12 ms Median und P95 unter 20 ms in `test/perf.mjs` (N=400, alle Typen); Aussehen und Spielregeln unverändert.

## Reihenfolge (Ben bestätigt)
1. Nebel-Shader und Hausfall-Staub auf real-fx — ICH
2. Messung im echten Spiel mit Anmeldung (viele Rauchquellen) — ICH
3. Instanzierung: gleiche Fahrzeugtypen in der Fern-Stufe als InstancedMesh (Teamfarbe per Instanzfarbe, Rückstoß/Turm per Instanzmatrix) — Pilot Kampfpanzer, dann Rest
4. Vertex-Animation: Raupen/Räder und Besatzung als gebackene Textur statt Knochen
5. Standard-Regel und Pruefliste fuer neue Fahrzeuge schreiben, Test dazu
6. Messung gegen die Messlatte, Vollsuite, Bilder gegen Ist-Stand

## Stand (21.12.2026)
- Schritt 1 (Nebel/Staub): Explosionen, Bombe, Atombombe umgestellt (rauch-und-feuer-real.md Runde 4); Kriegsnebel-Shader bleibt.
- Schritt 3 gebaut als **far-batch.js**: Fahrzeuge der Fern-Stufe (VFAR) werden je Typ, Team und Teil als InstancedMesh gezeichnet; eigene Meshes versteckt. Schalter `?nofarbatch` zum Vergleich. Teamfarbe ueber getrennte Batches je Team (Material gemeinsam, gecacht).
- Messung `test/perf.mjs` N=400 (Median / P95, ms): vorher feld 11,7/14,2 · zoom6 11,7/16,3 · zoom10 12,4/16,1; nachher feld 10,9/13,7 · zoom6 10,5/12,8 · zoom10 11,4/14,0. Messlatte (Median <12, P95 <20) erreicht.
- Profil vorher: ca. 40 % Zeichenaufruf-Overhead (getParameters, setProgram, renderBufferDirect). Gewinn bisher nur ca. 10 %: Rest sind updateMatrixWorld der versteckten Gruppen und Soldaten (naechster Hebel: Matrixpflege der Fern-Gruppen abschalten).
- Schritt 4 (Vertex-Animation): zurueckgestellt, bis Schritt 3 den Rest gezeigt hat; Soldaten sind nicht Teil dieses Pilots.
- Schritt 5 (Standardregel fuer neue Fahrzeuge): offen. Hinweis fuer die Regel: ein Teil mit `userData.noFar` oder mit Material-Array/SkinnedMesh bleibt ausserhalb des Batches.

### Runde 2 (21.12.2026): Vorlage statt Einzelteile
- far-batch.js backt je Fahrzeugart und Team EINE Vorlage: alle Teile gleichen Materials (auch Raeder und Kettenglieder) zu einer Geometrie; jedes Fern-Fahrzeug = eine Instanz je Material. Versteckte Fern-Gruppen aktualisieren ihre Matrizen nicht mehr (`matrixWorldAutoUpdate=false`); `shot-fx.js where()` weckt sie fuer den Moment eines Schusses, `render3d.js` rechnet die Weltmatrix fuer die Nah/Fern-Entscheidung aus der Position.
- Messung N=400 (Median/P95 ms): feld 9,7/12,0 · zoom6 10,6/13,3 · zoom10 11,3/13,8. Vollsuite 687/687.
- Zoom 6/10 zeigt kaum Gewinn: dort sind die Fahrzeuge nah (Besatzung, Knochen). Der naechste Hebel ist die Nah-Stufe = Vertex-Animation der Besatzung (grosser Umbau, Soldaten und Besatzung teilen das Rig).

### Runde 3 (21.12.2026): Soldaten der Fern-Stufe + Befund zur Vertex-Animation
- `far-batch.js runSoldiers`: jeder Fern-Soldat zeigt EIN gebackenes Mesh (`farPose`); Maenner mit gleicher gebackener Pose und gleichem Material werden als Instanzen einer Geometrie gezeichnet.
- Messung N=400 gemischt (Median/P95 ms): feld 9,5/11,4 · zoom6 9,7/11,5 · zoom10 11,6/14,1.
- **Soldaten allein, N=400: 2,7 ms Median** (feld) / 2,8 (zoom6) — Soldaten sind schon billig. Die Restzeit des gemischten Laufs liegt bei Fahrzeugen, Welt, Effekten. Vertex-Animation der Soldaten ersetzt nur das Skelett der nahen Maenner; Gewinn voraussichtlich unter 1 ms bei 400. Empfehlung: nicht bauen, bevor ein Lauf mit vielen NAHEN Soldaten zeigt, dass das Skelett wehtut. Entscheidung Ben offen.

### Befund Kaltstart im echten Spiel (21.12.2026, Ben: "am Anfang laggt das voll")
Messung: lokales Spiel (`npx wrangler dev`, Test-Login `DISCORD_FAKE=1` in `.dev.vars`, nicht im Repo), Kaltstart Edge, Bot-Spiel "mittel" sofort nach Klick, 16 s, GPU RX 9060 XT. Skript `botstart.mjs` (Scratchpad). Staging selbst ist hinter Discord-Login, dort nicht gemessen. (Korrektur: die zuerst genannten 8,5 MB waren die Discord-Anmeldeseite, nicht das Spiel.)
- Bildzeit im Lauf 17 ms (60 Hz) = GPU und Zeichnen sind NICHT der Engpass; die Ruckler sind Haupt-Thread-Blockaden: 4,5 s Langlaeufer in den ersten 10 s.
- 1,0 s `getProgramInfoLog` (Shader linken, synchron, beim ersten Zeichnen) · 1,0 s `EdgesGeometry` aus `sim-view.js warmEdges` (Vorwaermen der Modellansicht, laeuft 1,5 s nach Spielstart) · ca. 0,4 s Modellbau (`models3d.js bake`: Geometrien klonen) · Rest klein.
- Hebel: Shader asynchron vorkompilieren (`renderer.compileAsync`), Modellansicht-Vorwaermen (Shader + Kanten) nicht im Spielstart oder in kleinen Scheiben, Modellbau auf mehrere Frames verteilen.

### Ladegroesse des Spiels (gemessen lokal, 21.12.2026, `sz.mjs`)
- Menue (`/?start`): 25 Dateien, ca. 2,8 MB (three.js 1,3 MB komprimiert vom CDN, Spielcode, changelog.json 53 KB).
- Nach Start eines Bot-Spiels: 63 Dateien, ca. 19,3 MB gesamt, davon **Ton 16,5 MB** (m4a 6,6 MB mit Soundtrack 3,5 MB und diplomacy-fails 3,2 MB; wav 6,1 MB; mp3 3,8 MB mit nuke-blast 1,5 MB), JS ca. 2,8 MB (Messwert kann entpackte Groesse sein), Rest klein.
- Hebel: Ton erst bei Bedarf und nach dem Start laden, Soundtrack streamen statt komplett laden, wav -> m4a/ogg.

## Runde 4: Ton laden nach Bedarf, kleiner, gecacht (21.12.2026, Ben per Anruf)
- **Problem:** Nach Spielstart 63 Dateien, 19,3 MB, davon 16,5 MB Ton; alle Soundeffekte auf einmal, zwei Musikstuecke in den ersten 14 s.
- **Umsetzung:** `game.js dripSfx` holt die Effekte einzeln im 400-ms-Takt in Bedarfsreihenfolge (Atombombe erst beim Sirenen-Ereignis `nuke`); `music.js` laedt das naechste Stueck erst 20 s vor Ende des laufenden, das Schlussstueck (Frenemies) nach 100 s; ein Wechsel per Knopf laedt wie bisher sofort.
- **Komprimiert (ffmpeg aus reel-cutter/tools/bin):** Musik AAC/MP3 128 kbit/s, wav-Effekte AAC 96 kbit/s, mp3-Effekte 96 kbit/s; 22,4 MB -> 9,7 MB auf der Platte. Alle wav sind weg (`sound-registry.js` und Tests auf .m4a umgestellt).
- **Ausrichtung geprueft:** Alle 34 Dateien im Browser dekodiert und gegen das Original verglichen: Dauer identisch, Einsatz max. 2 ms Abweichung, Kreuzkorrelations-Versatz 0 ms. Klang nicht abgehoert.
- **`public/_headers`:** `/audio/*` mit `max-age=86400, stale-while-revalidate` statt Rueckfrage bei jedem Aufruf (lokal bestaetigt, auf Staging nicht pruefbar).
- **Gemessen (`sz.mjs`, lokal, Bot-Spiel):** 19,3 MB -> 5,6 MB uebertragen (Ton 16,5 -> 4,0 MB). Vollsuite 687/687.
- **Leuchteffekt Beide-bereit:** `flow.css` animiert nur noch transform und opacity (Glow der Karten als eigene Ebene statt box-shadow-/text-shadow-Animation, Blitz waechst per scale); Labor (`flashm.mjs`) zeigt im Leerlauf keinen Unterschied (17 ms), der Gewinn liegt bei blockiertem Hauptthread; die Hauptursache dort ist der Kaltstart (naechster Schritt).

## Runde 5: Kaltstart (21.12.2026)
- **Gemacht:** (1) `render3d.js`: erstes Bild wartet auf `renderer.compileAsync` (Shader parallel gelinkt, max. 2,5 s), (2) Modell-Vorwaermen (`simView.draw(0)`, `warmEdges`) erst nach 1500 Bildern (ca. 25 s) statt 1,5 s nach Start, (3) `models3d.js bake`: `new BufferGeometry().copy()` statt `geometry.clone()` (bei Box/Sphere/... wurde erst eine Standardform gebaut, ca. 0,5 s im ersten Match).
- **Gemessen (`botstart.mjs`, Bot-Spiel, lokal, 16 s; Vorher in Klammern):** Summe der langen Aufgaben 1,8–3,2 s (4,0 s); laengste Einzelaufgabe 1,3–1,4 s (1,8 s); `getProgramInfoLog` 0,24–0,63 s (0,94 s); EdgesGeometry im Startfenster 0 (1,07 s).
- **Rest:** Nach dem Vorlinken entstehen noch ca. 50 weitere Programme erst beim ersten Zeichnen (Einheiten-/Effekt-/Schatten-Varianten): `compileAsync` sieht sie nicht. Naechster Hebel: Ladephase mit Bereit-Meldung beider Spieler (Spielstart-Ablauf, braucht Server/Protokoll), in der Bild und Modelle schon einmal gezeichnet werden, hinter dem Ladescreen.

## Runde 6: Spielstart ohne Ruckler (21.12.2026, Ben: "bau das so, Bot- und Spielerspiele")
- **Befund:** Der Ladescreen mit gemeinsamer Bereit-Meldung (`loaded`, Server startet den Countdown) gibt es seit 19.12.; die Ruckler lagen davor/daneben: (a) beim Klick auf Bereit (waehrend des Leuchteffekts) baute das erste Match-Bild ca. 50 Shader auf einmal, (b) `cardArt` rendert alle Kartenbilder in einem Zug (1,4 s, `onState`).
- **Umsetzung:** `render3d.js`: bei Erscheinen der Match-Szene werden die Shader scheibchenweise (`renderer.compile` je Teilbaum, 7 ms je Bild, **mit dem Render-Ziel des Composers**, sonst passen die Programmschluessel nicht) und danach parallel (`compileAsync`) gebaut, das erste Bild wartet (max. 3 s). `game.js artPump`: ein Kartenbild je 80 ms, bis dahin zeigt die Karte ihr Symbol.
- **Gemessen (`botstart.mjs`, 16 s, lokal):** Summe lange Aufgaben 4,0 s -> 2,9 s; laengste Einzelaufgabe 1,8 s -> 1,0–1,1 s; die 1,4-s-Blockade beim Klick ist weg.
- **Rest:** `buildCity` (ca. 0,6–1,0 s in einer Aufgabe, `world-kit.js tri/quad`), Kartenbilder je ca. 150 ms waehrend Ladescreen/Countdown, erstes Rendern ca. 0,3 s Shader-Link (versteckte Objekte werden von `compile` nicht erfasst). Der Leuchteffekt laeuft ohne Hauptfaden (nur transform/opacity).

## Runde 7: alles hinter dem Ladescreen (21.12.2026, Ben: "bau alles hinter diesen Ladescreen")
- **Messung (`ldv.mjs`: Ladescreen an/aus und Langaufgaben mit Zeitstempel):** Der Ladescreen lief 0,37–2,4 s; der Stadtaufbau (1,0 s) lag schon dahinter, aber 24 Kartenbilder wurden erst nach dem Ladescreen (Countdown, Spiel) abgearbeitet (6 Aufgaben je 150 ms bei 4,2–5,6 s).
- **Umsetzung:** `loaded` wird erst gesendet, wenn `R.warm()` (Szene gebaut, Shader gelinkt) und alle Kartenbilder fertig sind (spaetestens nach 8 s); waehrend des Ladescreens laeuft die Bildschlange im 4-ms-Takt; `card-model.js` skaliert die Leinwand nicht mehr je Bild hin und her (60–130 ms je Bild). Gilt fuer Bot- und Spielerspiele (derselbe Pfad; gegen Menschen wartet der Server ohnehin auf beide `loaded`).
- **Gemessen (`botstart.mjs` + `ldv.mjs`, lokal):** alle Langaufgaben (1,0 s Stadt, Kartenbilder, Shader) enden vor dem Ende des Ladescreens (ca. 3,8 s nach Klick); danach keine Aufgabe ueber 50 ms bis 16 s. Ladescreen-Dauer ca. 3,4 s (vorher ca. 2,1 s). Vollsuite 687/687.

## Runde 8 — Ladescreen VOR der Fraktionswahl (Ben 21.12.2026, V516)

**Problem:** Ladescreen kam erst nach der Taktikwahl; Stadtbau, Shader, Kartenbilder konnten Fraktions- und Taktikwahl nicht entlasten, und der Match-Start wartete.
**Intent:** Die Auswahl soll ruckelfrei laufen, das Match ohne Last starten.
**Ziel:** Nach „Bereit“ gemeinsamer Ladescreen; Fraktionswahl (30 s) startet erst, wenn beide fertig sind (spaetestens nach 15 s); Match-Start ohne zweiten Ladescreen.

Umsetzung:
- Server (`src/game-room.ts`): Seed wird beim Bereitklicken gezogen (nicht erst im Match-Start), Phase `pick` hat zuerst `loading` (`loaded[]`, `loadEnd`), `pickEnd` startet in `endLoading`; Fraktionswahl waehrend `loaded` gesperrt; Alarm beendet das Warten nach `LOAD_MAX_MS`; `begin()` wartet nicht mehr.
- Client: `rt-session.js` merkt `pickSeed`; `game.js loadUi` zeigt den Ladescreen in `pick`, startet `DEMO.start(seed)` (Demo-Feld mit dem Seed des Matches: Stadt wird gebaut, Modelle/Shader waermen), sendet `loaded` bei `R.warm()` und leerer Kartenbild-Warteschlange; gemeinsame Kartenbilder davor, die der gewaehlten Fraktion waehrend der Taktikwahl (`artWarm`).
- `menu-demo.js`: `start(seed)` pinnt den Seed.
Messung (Bot-Spiel, `ldv2.mjs`): Ladescreen ab 0,34 s nach Klick; Stadtbau 0,86–1,0 s und Shader liegen im Ladescreen (bis ca. 2,6 s); danach nur noch die Kartenbilder der Fraktion (8 x ca. 150 ms, im Automaten-Lauf ohne Taktikwahl direkt am Match-Start, bei Menschen waehrend der 15 s Taktikwahl). PvP (zwei Menschen) nicht gemessen.
