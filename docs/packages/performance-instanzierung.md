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

## Standard fuer neue Fahrzeuge und Umbauten (Ben 21.12.2026)
- Nach der Messung von Schritt 3 wird die gewaehlte Technik ein **Standard**: eine Regel in `docs/regeln/` plus eine Pruefliste, die jede Sitzung beim Hinzufuegen eines Fahrzeugs (oder anderer Mechanik-Umbauten dieser Art) abarbeitet.
- Wenn Bene ein neues Fahrzeug will, fragt die Sitzung automatisch alles ab, was es braucht (Teamfarbe, Turm, Rueckstoss, Fern-Stufe, gebackene Animation) und baut es passend zu Instanzierung und Vertex-Animation; ein Test schlaegt fehl, wenn ein Fahrzeug die Pruefliste nicht erfuellt.
- Allgemeiner: jeder Umbau von Backend oder Mechanik, den Ben als Standard entscheidet, bekommt dieselbe Form (Regel, Pruefliste, Test).

## Regeln
- Rundenlimit 3 je Schritt, billig zuerst (perf-view, dann Bilder, dann Spiel einmal).
- Keine Spielwerte ändern; Sim bleibt unberührt.
- Kosten je Schritt hier nachtragen.

## Stand
Schritt 1–5: offen (Plan angelegt 21.12.2026).
