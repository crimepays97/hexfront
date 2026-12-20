# Performance-Ausbau: Instanzierung und Vertex-Animation der Fahrzeuge

**Problem:** 400 Fahrzeuge kosten 39 ms Bildzeit (Szenengraph: Matrizen, Zeichenaufrufe, ~30 Knochen je Besatzung); die Fern-Stufe halbiert das (400 alle: 19,9 ms), aber das Spiel wird komplexer und das Einheitenlimit soll steigen.
**Intent (Ben 21.12.2026):** beste Performance, auch wenn es ein größerer Umbau ist; Limit hoch ohne Ruckeln.
**Goal:** 400 gemischte Fahrzeuge unter 12 ms Median und P95 unter 20 ms in `test/perf.mjs` (N=400, alle Typen); Aussehen und Spielregeln unverändert.

## Reihenfolge (Ben bestätigt)
1. Nebel-Shader und Hausfall-Staub auf real-fx — ICH
2. Messung im echten Spiel mit Anmeldung (viele Rauchquellen) — ICH
3. Instanzierung: gleiche Fahrzeugtypen in der Fern-Stufe als InstancedMesh (Teamfarbe per Instanzfarbe, Rückstoß/Turm per Instanzmatrix) — Pilot Kampfpanzer, dann Rest
4. Vertex-Animation: Raupen/Räder und Besatzung als gebackene Textur statt Knochen
5. Messung gegen die Messlatte, Vollsuite, Bilder gegen Ist-Stand

## Regeln
- Rundenlimit 3 je Schritt, billig zuerst (perf-view, dann Bilder, dann Spiel einmal).
- Keine Spielwerte ändern; Sim bleibt unberührt.
- Kosten je Schritt hier nachtragen.

## Stand
Schritt 1–5: offen (Plan angelegt 21.12.2026).
