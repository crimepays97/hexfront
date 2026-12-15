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

## Nachtrag 15.12. (Proportionen und Animation, Bens Rückmeldung "noch sehr off")
- Befund per Phasenansicht (`/model-view.html?cycle=6&walk=1&w=ak&yaw=0`, ein Soldat in 6 Schrittphasen, Zeit eingefroren): Beine nur 37 % der Höhe, dauerhaft geduckt (Ruhestellung mit tief gebeugtem Knie), kleine Schritte, Füße schweben bei gebeugten Beinen.
- Geändert: Beine länger (Hüfte 8,4 statt 6,9, `RISE` 3,2), aufrechtere Ruhestellung (`STANCE`), größerer Schritt (`amp` 0,78), der ganze Mann wird um das gesenkt, was den Beinen fehlt, damit der Standfuß am Boden bleibt (`drop` in `poseSoldier`), weniger Vorlage.
- Weiter gefeinert: Gewehr und Scharfschützengewehr 20 % kleiner (`WSC`, um den Griff, zweite Hand zieht mit; Schüsse kommen nicht aus einer Modell-Mündung, daher ohne Folgen). Offen: Arme und Schwingen im Spiel prüfen.
