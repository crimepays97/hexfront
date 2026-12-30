# Reichweiten dreifach (Ben 30.12.2026)

## PIG
- **Problem:** Im echten Maßstab (34 Einheiten = 1 m) schießt ein Sturmsoldat kaum über ein Gebäude.
- **Intent:** Schusswechsel über Straßen und Plätze, die Anzeigen bleiben ehrlich.
- **Goal:** Jede Waffenreichweite ist die Grundzahl mal 3, auf 5 m gerundet (Sturmsoldat 65 m, Kampfpanzer 90 m, Scharfschütze 120 m).

## Plan
1. Die Grundzahlen beim Laden strecken (`farReach` in `sim.js`), `r0` behält die Grundzahl.
2. Zuschläge, Seitenwaffen, Geschosstempo, Sicht-Deckel mitziehen.
3. Häuser als Laufziel und Tauziehen auf dem alten Stand halten.
4. Texte, Tests.

## Entscheidungen beim Bauen (KI)
- Der Zuschlag `RANGE_ALT` (neuer Classic, V749) zählt für Waffen nicht mehr: die Zielwerte gelten in allen Modi. Er bleibt für den Sanitäts-LKW und dafür, ab wann ein Haus eine Einheit anzieht.
- Geschosse: Tempo mal 3, auch Artillerie und Raketen, damit ein Flug nicht dreimal so lang dauert.
- Tauziehen behält seine Zahlen (kurzes Feld).
- Nicht gestreckt: Sprengradien, Luftschlag, EMP, Atombombe, Minen, Heilen, Radar, Lager, Spawn-Abstand.

## Stand
- Gebaut auf `spiel/reichweiten-x3`. Nicht im Spiel angesehen, nicht ausgeglichen, Rechenlast nicht gemessen.

## DoD
- [ ] Tests grün
- [ ] Auf staging (Releases)
- [ ] Ben und Bene haben es gespielt
