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
