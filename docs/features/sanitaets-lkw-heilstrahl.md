# Sanitäts-LKW: gezielte Heilung  (Datei: docs/features/sanitaets-lkw-heilstrahl.md)

## Zweck
Der LKW heilte bisher alles in seinem Umkreis zugleich. Jetzt nimmt er sich bis zu zwei Verwundete vor, und man sieht, wen er heilt.

## Werte
- Bis zu 2 Einheiten gleichzeitig (`targets: 2` in `UNITS.med`, `public/sim.js`), je 20 Leben pro Sekunde, mit Feldlazarett je 30.
- Reichweite 40 m, mit Feldlazarett 42,9 m. Das stand schon auf der Karte, geheilt wurde aber nur bis 20,6 m (23,5 m). Jetzt gilt, was auf der Karte steht.
- Er bleibt an einer Einheit, bis sie gesund oder außer Reichweite ist. Danach kommt zuerst, wer vor ihm steht, dort der am schwersten Verwundete; steht vor ihm niemand, heilt er hinter sich.
- Alle Quellen der Heilung: LKW (20, Feldlazarett ×1,5), Kampfsanitäter 3, Krankenhaus 1. Zwei LKW heilen nie dieselbe Einheit, sie teilen sich auf (Obergrenze: ein LKW je Einheit).
- Preis, Leben, Tempo, Öl und Fahrverhalten unverändert. Gilt im neuen Classic; die älteren Modi heilen weiter im Umkreis.

## Spielertext
„Heilt bis zu 2 verwundete Einheiten oder Stellungen in Reichweite gleichzeitig um je 20 Leben pro Sekunde. Bleibt hinter deinen Leuten, greift nie an.“ / “Heals up to 2 wounded units or emplacements in range at once by 20 HP per second each. Stays behind your troops, never attacks.”

## Stark und schwach gegen
Stark bei wenigen teuren Fahrzeugen, die lange durchhalten. Schwach bei vielen leicht Verwundeten: Ein Trupp Infanterie wird nacheinander geheilt statt zugleich. Mehrere LKW lohnen sich jetzt, weil sie sich aufteilen.

## Entscheidungen
- Bene 01.01.2027: bis zu zwei Ziele, grüner Strahl mit Wellen und Geräusch, Reichweite und Verhalten wie bisher.
- Von der KI gewählt: 20 Leben/s je Ziel (nicht geteilt), Reihenfolge der Ziele, dranbleiben bis gesund, kein Doppelheilen, Strahl und Ton (`public/heal-fx.js`, `public/heal-sfx.js`, Ton berechnet, keine Aufnahme).
- Sinnprobe: anderes Spielgefühl (man sieht und wählt, wen er schützt), ein Satz ohne „außer“.
- Geprüfte unangenehme Fälle (`test/sanitaets-lkw.test.ts`): ein schwerer Verwundeter kommt dazu, während er zwei andere heilt; zwei LKW mit drei Verwundeten; ein Ziel stirbt oder verlässt die Reichweite mitten im Heilen.
- Nicht gemessen: wie viel die Truppe insgesamt an Heilung verliert.
