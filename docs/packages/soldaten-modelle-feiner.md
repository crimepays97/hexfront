# Soldatenmodelle feiner + Blick-Bonus im Nebel

## Problem
Die Soldaten bestanden aus Quadern (Lego-Look). Erster Versuch mit Kugeln und Zylindern wirkte aufgeblasen, Ben fand ihn hässlich ("nicht realistisch").
Beim Umschauen in der Stadt brachte der Blick keinen Sichtvorteil.

## Intent
Etwas realistischerer, griffigerer Körperbau im Stil von Plastik-Armeemännchen (Referenzbild von Ben), aber nur ein bisschen. Umschauen soll sich lohnen.

## Goal
1. Alle Soldaten-Varianten (Hoodlum, Sturmgewehr, Scharfschütze, Granatwerfer, Flammsoldat, Javelin) haben Torso, Becken, Schultern, Kopf, Helm, Arme, Beine, Stiefel als facettierte Körper (konvexe Hüllen aus Achtecken, `loft`/`limb2` in `model-soldier.js`, `hull()` in `model-tank.js`). Tests grün.
2. Dreht ein Soldat den Kopf zur Seite (`u.lk` ≥ 0,25 rad), deckt eine zweite Lichtung in Blickrichtung bis zu etwa 35 % weiter auf (`gazeEye` in `sim.js`); Bildschirm (`game.js`) und Regeln (`hideInFog`) nutzen dasselbe.

## Plan / Stand
- Entwicklungsansicht `public/model-view.html` (alle Waffen nebeneinander, `?walk=1&look=0.9&yaw=…&zoom=…&w=ak,uzi`). Fertig.
- Modelle: Kugeln/Zylinder verworfen, facettierte Hüllen. Fertig, per Screenshot gesehen (stehend und laufend).
- Blick-Bonus + 2 Tests in `test/fog.test.ts`. Fertig.
- Offen: Ben schaut an; weitere Feinarbeit nach seinem Urteil.
