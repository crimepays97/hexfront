# Rebellen: Schrott, Heckenschütze, Panzerkarre, Planierpanzer

**Problem:** Die Rebellen hatten einen Pionier, der Wracks reparierte; Ben will das anders: keine Reparatur, dafür eine eigene Ressource.
**Intent:** Die Rebellen leben von dem, was andere zurücklassen. Alle ihre Einheiten sammeln Schrott aus Fahrzeugwracks; damit bezahlen sie zwei selbstgebaute Fahrzeuge, die billiger sind als die Vorbilder.
**Goal:** Pionier ist weg (Karte, Waffe, Reparatur, Wiederaufstellen, `model-improv.js`). Schrott ersetzt die Mikrochips der Rebellen. Neu: Heckenschütze (Tier I), Panzerkarre (nach BTR-97) und Planierpanzer (nach Zarewitsch), beide 150.000 billiger als das Vorbild, mit eigenen, improvisierten Modellen.

## Plan und Stand (17.12.2026, V291)

1. Pionier raus (`sim.js`, `rt-cards.js`, Soldatenmodell, Renderer, Tests): erledigt.
2. Schrott: `b.scrap`, `SCRAP`/`scrapOf`/`scrapStep` in `sim.js`, `SCRAP_PRICE`/`unitScrap` in `rt-cards.js`, Fehler `scrap`, Rückgabe 70 %, keine Chipfabrik für Rebellen, Anzeige im Öl-Modul, Karten zeigen den Schrottpreis: erledigt.
3. Heckenschütze `rsn`: 40 Schaden alle 1,5 s (Schaden pro Sekunde wie `snp`), 110.000: erledigt.
4. Panzerkarre `pkr` (300.000, 25 Schrott) und Planierpanzer `plz` (380.000, 35 Schrott): Werte, Modelle (`model-pkr.js`, `model-plz.js`, Wracks, Mündungsfeuer): erledigt.

## Nachtrag Ben (17.12.2026)

Jeder Rebellen-Infanterist auf dem Feld macht 0,1 Schrott/s. Ein Wrack trägt 1 Schrott je 10 Leben des Fahrzeugs (BTR 150). Panzerkarre 300.000 + 1000 Schrott, Planierpanzer 350.000 + 1200 Schrott (verdoppelt, Ben 17.12.2026).

## KI-gewählt, nicht von Ben bestätigt

- Sammeltempo 2 Schrott/s je Einheit; Suchradius 1400.
- HP 1300 und 1100 (etwas weniger als die Vorbilder); Heckenschütze: 110.000, Reichweite 1100.

## DoD

`npx vitest run` grün (491), Modelle in `/model-view.html?k=pkr,plz` und im Spiel (Kartenleiste mit Schrottpreis, Schrottanzeige) angesehen.
