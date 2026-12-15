# Paket: Drei neue Spezialeinheiten (Krasny Vektor, Aegis, AURORA)

**Problem:** Drei der vier Fraktionen haben noch keine eigene Einheit (nur das Kartell hat den Guerilla-Biker).
**Intent:** Jede Fraktion bekommt eine Spezialeinheit, die sich anders spielt als alles andere und die Fraktion trägt: Krasny Vektor Masse, Aegis Unterhalt, AURORA Aufklärung.
**Goal:** Wer die Fraktion wählt, sieht rechts in Tier I eine goldene Karte; die Einheit tut, was unten steht, ist auf dem Bildschirm in gleicher Detailtiefe wie der Biker ausgearbeitet (Modell, Pose, Effekte, Tod, Karteninfo), und alles ist gemessen und getestet.

## Aufträge von Ben (17.12.2026, wörtlich zusammengefasst)

1. **Krasny Vektor (private Militärfirma, osteuropäisch): Kanonenfutter.** Ein Kauf = ein Trupp aus 5 Soldaten, amateurhaft ausgerüstet und angezogen („möchte gern militärisch“). Je 40 Leben, gleiche Waffe wie der Hoodlum (gleicher Schaden, gleiche Reichweite). Kostet 100.000. Karte rechts bei Tier I.
2. **Aegis (westliches Militär): Heilungsfahrzeug.** Kleiner Sanitäts-LKW wie ein Rotkreuz-Wagen aus dem Zweiten Weltkrieg. Tempo 80, Reichweite 400. Alle Einheiten innerhalb der Reichweite (auch Fahrzeuge und Befestigungen) bekommen, solange sie drin sind, 20 Leben pro Sekunde zurück. Kostet 100.000.
3. **AURORA (Geheimdienst): Radar-LKW.** Kleiner LKW mit großer Satellitenschüssel auf der Ladefläche. Reichweite 1400, um sich herum ein Radar in Größe der Reichweite: eine Linie dreht sich wie im Film im Kreis. Erfasst sie eine gegnerische Einheit, sieht der Spieler deren Position als kleinen Ping, auch im Nebel. Kostet 180.000.

## Annahmen von mir (Balance, jederzeit änderbar, stehen an einer Stelle)

- Alle drei Tier I (1 Platz in der Bestellung), Karte golden mit Stern, nur für die eigene Fraktion sichtbar und bestellbar (`UNIT_FACTION`, Fehler `faction`).
- **Trupp:** 5 einzelne Soldaten (`t: sol`, Waffe `uzi`, `hpMax` 40), die zusammen in einer kleinen Keilformation am Kasernenplatz erscheinen; jeder zählt als 1 Punkt (Tier I) in Kampfkraft und Wertung (5 Punkte je 100.000; Hoodlum: 1 Punkt je 30.000). Tempo wie Hoodlum (75). Kartenstatistik unter `rek`.
- **Sanitäts-LKW:** 450 Leben, kein Schaden, Öl 0,2/s, leicht gepanzert (`armor`, die Javelin erfasst ihn), fährt nicht über Häuser. Heilung stapelt sich nicht: eine Einheit bekommt höchstens 20/s, egal wie viele Wagen in Reichweite sind. Er heilt nicht sich selbst. Gebäude im Bau und Einheiten in der Basis werden nicht geheilt.
- **Radar-LKW:** 350 Leben, kein Schaden, Tempo 80 (wie der Sanitäter), Öl 0,2/s. Eine Umdrehung 4 s. Ein Ping bleibt 3,5 s sichtbar und zeigt die Stelle, an der die Einheit erfasst wurde. Nur der Besitzer sieht Radarring und Pings.
- **Verhalten beider LKW:** Sie greifen nicht an. Sie fahren mit dem eigenen Heer (zum Schwerpunkt der eigenen Bodeneinheiten in der Nähe, etwas hinter der Front) und bleiben dort stehen. Sie überqueren die letzte Linie nicht und zählen nicht für den Durchbruch (`noEnd`). Sie treten keinem Sammellager bei (wie der Biker).

## Plan in Runden (jede Runde: bauen, Tests, im Spiel ansehen, committen)

1. **Runde 1, Regeln und Karten:** Werte in `sim.js`/`rt-cards.js`, Fraktionssperre, Trupp-Erscheinen, Preise, Namen, Tests.
2. **Runde 2, Mechanik:** Heilfeld, Begleit-Verhalten, Radar-Logik (`radar.js`: Drehwinkel, Erfassung, Pings), Tests.
3. **Runde 3, Aussehen:** Modelle `model-medic.js`, `model-radar.js` (Hilfsagenten), Soldaten-Look des Trupps (vier zusammengewürfelte Ausstattungen), Karten-Vorschau, Symbole, Infotexte.
4. **Runde 4, Anzeige im Spiel:** Radarring und Drehstrahl am Boden, Pings über dem Nebel, Heil-Effekt, Staubspur, Tod und Wrack.
5. **Runde 5, Prüfung:** Live im Spiel gemessen und angesehen, Balance-Messung (Bot gegen Bot), Doku, Abschluss mit Vollständigkeits-Audit.

## Stand

Runde 0 (dieses Dokument). Details und Messwerte folgen je Runde unten.
