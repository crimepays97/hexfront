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

## Stand (17.12.2026): alle fünf Runden gebaut, lokal committet, nicht gepusht

| Runde | Inhalt | Beleg |
|---|---|---|
| 1 Regeln, Karten | Werte `UNITS.med/rad`, `REK`, Karten rek/med/rad in Tier I, Fraktionssperre, Preise, Namen, Karteninfo de/en, Symbole | `test/hotbar.test.ts`, `test/spezial-einheiten.test.ts` (Fraktionssperre, Preise, 5 Mann, 40 HP, +10 % Aegis = 44) |
| 2 Mechanik | `healStep` (40 HP/s, vorher 20, nie gestapelt, nicht Bau/leer/Basis/tot), `supportStep` (fährt in die Heeresmitte, 110 dahinter, Stadtweg, nie Angriff), Lager-Ausschluss, `radar.js` (Drehwinkel in ganzen Ticks, genau ein Ping je Umdrehung und Gegner, Reichweite, nur Lebende) | 15 Tests in `spezial-einheiten.test.ts`; Messwert: 2 Panzer + Sanitäter schlagen 2 Panzer (1 Überlebender, 18 s statt 14 s) |
| 3 Aussehen | `model-medic.js`, `model-radar.js` (Hilfsagenten, von mir verdrahtet), Rekruten in vier Ausstattungen (Stahlhelm, Strickmütze, Schirmmütze, Kopftuch; zu große Jacke, Zivilhose, ein Patronengurt, Armbinde in Teamfarbe), Trümmer, Lenkung, Schüssel dreht mit dem Strahl | Ansicht im Spiel (Bot-Partie) und `model-view.html?w=rek0,rek1,rek2,rek3,uzi` |
| 4 Anzeige | `radar-fx.js`: grüne Scheibe in Reichweite, Drehstrahl mit Schweif, Pings (Punkt plus sich weitender Ring, 3,5 s) über dem Nebel; grüne Plus-Zeichen beim Heilen | Bildschirmfoto: Scheibe, Schweif, Pings sichtbar; 13 Meshes gezählt |
| 5 Prüfung | Vollsuite 317/317; Live-Bestellung: 2 Karten ergaben 10 Mann mit 40 HP | `npx vitest run` |

### Messwerte der Balance (Sim, 650 Abstand, `stepBattle`)

1. 5 Rekruten (100k) gegen 3 Hoodlums (90k): Rekruten gewinnen mit 4 Überlebenden in 4 s.
2. 5 Rekruten gegen 5 Hoodlums (150k): verlieren (2 Hoodlums bleiben).
3. 5 Rekruten gegen 2 Sturmsoldaten (120k): verlieren (Reichweite 700 gegen 500).
4. 4 Sturmsoldaten + Sanitäter gegen 4 Sturmsoldaten: 4 Überlebende, 7 s.

### Offene Entscheidungen für Ben

1. **Wertung des Trupps:** jeder der 5 Männer zählt als 1 Punkt (Tier I) in Kampfkraft und Gebietswertung, also 5 Punkte für 100.000 gegenüber 3,3 beim Hoodlum. Alternative: der ganze Trupp zählt 2 bis 3 Punkte. Empfehlung: erst spielen, dann nachziehen.
2. **Bestellplatz:** ein Trupp belegt 1 von 30 Plätzen, bringt aber 5 Männer. Alternative: 2 Plätze.
3. **Heilung in großen Haufen:** 40 HP/s (seit 17.12.2026, vorher 20) gilt je Einheit, ein Sanitäter heilt einen Haufen von 10 also mit 200 HP/s. Wenn das zu stark ist: Obergrenze der Geheilten je Wagen.
4. **Radar-Umdrehung** (4 s) und **Ping-Dauer** (3,5 s) sind meine Annahmen.

### Nicht gemacht

- Der Bot kauft die Spezialkarten nicht (seine Gewichte kennen nur die alten Karten).
- Kein Mehrspieler-Test: die Radar-Pings rechnet jeder Browser aus der gemeinsamen Simulation, nur Darstellung.
