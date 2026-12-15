# Stilsprache der Spielwelt

Gilt für alle Modelle außer den Soldaten selbst (die sind der Maßstab, `public/model-soldier.js`). Bausteine: `public/model-parts.js`. Auftrag und Plan: `welt-detailtiefe.md`.

## 1. Form
1. Körper sind facettierte, konvexe Hüllen mit harten Kanten (`parts().hull`, `bev`, `slab`, `tube`, `disc`, `profile`). Keine Kugeln, keine glatt schattierten Zylinder.
2. Runde Teile haben 6 oder 8 Seiten (Rohre, Räder 10 bis 12), nie mehr als 14.
3. Jeder Körper, der größer ist als eine Soldatenhand (etwa 1,5 Feldeinheiten), bekommt abgeschrägte Kanten: Kantenmaß 0,2 bis 0,35 Feldeinheiten (`bev`), bei Gebäuden 1 bis 2.
4. Große Flächen bleiben nie leer: eine abgesetzte Innenfläche, eine Fuge, Nieten oder eine Klappe je Fläche über etwa 6 × 6 Feldeinheiten (Gebäude: 40 × 40).
5. Schräge Platten statt Würfel, wo das Vorbild welche hat (Bug, Turmwangen, Dächer).

## 2. Farbe und Material
1. Palette `PAL` in `model-parts.js`: Erde, drei Sandsack-Töne, drei Oliv-Töne für lackierten Stahl, blanker Stahl, Geschützmetall, Schwarz, Messing, Holz, Segeltuch, Rost.
2. Mindestens drei Materialien je Modell sichtbar (zum Beispiel lackierter Stahl, blanker Stahl, Gummi oder Holz). Eine Fläche einer Farbe grenzt an eine dunklere oder hellere, nie an dieselbe.
3. Teamfarbe kommt immer aus `teamShades(current.own / current.enemy)` (`sh.C`, `sh.T`, `sh.D`), nie fest. Wie viel Teamfarbe ein Gerät trägt, ist Bens Entscheidung (Varianten Akzent, Teamfarbe, Tarnflecken, siehe Plan). Unabhängig davon muss jede Seite aus der Übersicht erkennbar bleiben: mindestens ein Teamfarb-Element zeigt nach oben.
4. Besatzung sind echte Soldatenmodelle (`buildSoldier` mit `grip`), keine Klötze.

## 3. Detailgröße je Entfernung
| Entfernung | Was erkennbar sein muss | Kleinstes Detail |
|---|---|---|
| Übersicht (Zoom 1) | Typ an der Silhouette, Seite an der Teamfarbe | 6 Feldeinheiten |
| Mittlere Ansicht (Zoom 6) | Hauptbaugruppen, Rohr, Räder, Besatzung | 1,5 Feldeinheiten |
| Nahansicht (Zoom 10 bis 14) | Nieten, Griffe, Kisten, Gurte, Schnürung | 0,3 Feldeinheiten |

Details unter 0,3 Feldeinheiten werden nicht gebaut.

## 4. Bewegung
1. Alles, was am Vorbild beweglich ist, bewegt sich: Rohr (Schwenk, Rückstoß, Vorlauf), Räder und Ketten (rollen mit der Strecke `m.dist`), Federung (taucht beim Bremsen, hebt beim Anfahren), Rotoren, Luken, Besatzung.
2. Jede Bewegung wird je Bild gesetzt, nie aufaddiert, und kommt nur aus dem, was die Simulation ohnehin liefert (`u.ang`, `u.ta`, `u.rc`, `u.cd`, `u.hp`, Strecke, Zeit). Zufall nur aus Einheiten-ID und Tick oder rein lokal in der Optik.
3. Rückstoß hat drei Phasen: Schlag zurück (unter 0,1 s), Halten, langsamer Vorlauf. Besatzung reagiert auf den Schuss.
4. Stellungen zeigen Nachladen (Munition wandert sichtbar), Fahrzeuge zeigen Abgas und Staub, Gebäude zeigen Betrieb.

## 5. Schaden und Zerstörung
1. Drei Stufen am lebenden Fahrzeug, nur Optik: unter 40 % Rauch, unter 20 % Feuer und Funken; dazu am Modell selbst verrußte Platten und hängende Teile.
2. Zerstörung läuft in Schritten ab: Treffer, kurze Verzögerung, Munitionsexplosion, Teile fliegen (Turm, Räder, Platten), Feuerball, Druckwelle, Rauchsäule, Wrack mit Nachbrand.
3. Partikel haben eine Obergrenze je Effekt und insgesamt; Trümmer sind wenige, wiederverwendete Formen.

## 6. Leistung
1. Je starrem Teil ein Zeichenaufruf (`parts().flush`), Farben als Vertexfarben.
2. Richtwerte je Modell: Fahrzeug bis 8.000 Dreiecke und 12 Aufrufe, Stellung bis 7.000 Dreiecke (mit Besatzung bis 32 Aufrufe, weil jeder Soldat 14 starre Teile hat), Gebäude bis 6.000 Dreiecke.
3. Gemessen wird mit `node test/perf.mjs` (150 Einheiten, ganzes Feld, Zoom 6, Zoom 10) vor und nach jeder Welle.
