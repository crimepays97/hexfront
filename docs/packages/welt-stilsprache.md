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

## 7. Häuser, Deko, Pflanzen und Atmosphäre (Sitzung Häuser/Atmosphäre, Plan: `haeuser-atmosphaere.md`)
Baukasten: `public/world-kit.js` (`makeWorldKit`: `box`, `frustum`, `blob`, `tri`, `quad`, `fan`; flache Normalen, Farbe je Ecke). Maßstab wie in `city3d.js`: 1 Kit-Einheit = 1,15 Feldeinheiten, Soldat 35 hoch, Stockwerk 58, Tür 42.

1. Form: Auch Häuser und Deko sind facettiert. Runde Teile 6 bis 8 Seiten (Fässer, Krüge, Stämme), Kuppeln und Steine als verformte Zwanzigflächner. Keine glatten Kugeln.
2. Putz statt leerer Wand: Jede Wand über 40 × 40 bekommt mindestens zwei von: Farbverlauf zum Fuß (Sand weht an), Putzfleck in Nachbarton, freiliegende Lehmziegel, Riss, Fensterbank, Balkenkopf, Regenspur unter einem Speier.
3. Palette Häuser: neun Sandstein- und Lehmtöne (`DESERT.walls` in `city3d.js`), Dach drei Brauntöne, Holz dunkel, Fensterläden in vier gedeckten Farben (Grün, Rostrot, Blau, Ocker). Stoffe (Markisen, Teppiche, Wäsche) dürfen kräftiger sein, aber nie die Teamfarben Blau und Rot in voller Sättigung: die gehören den Einheiten.
4. Helligkeit: Boden und Wände bleiben im mittleren Sandton (Helligkeit etwa 55 bis 75 %), damit Einheiten (dunkle Uniformen, Teamfarbe) und Leuchtspuren davor stehen. Kein reines Weiß und kein Schwarz in großen Flächen.
5. Pflanzen: Wedel, Blätter und Halme sind einzelne Dreiecke mit Farbverlauf vom dunklen Ansatz zur hellen Spitze, keine Bildflächen. Grün gedeckt (Oliv bis Graugrün), trockene Teile strohfarben.
6. Detailgröße wie in Abschnitt 3; für Häuser heißt das: Übersicht = Umriss, Dachaufbau, Markise; Zoom 6 = Fenster, Läden, Türen, Treppen, Balkone; Zoom 10 bis 14 = Fenstergitter, Türbeschlag, Töpfe, Wäsche, Risse.
7. Zufall: jedes Haus, jede Pflanze und jedes Deko-Stück zieht genau eine Zahl aus dem Zufallsstrom der Stadt und rechnet damit einen eigenen Strom (`sub(r)`). So ändert ein Umbau an einem Stück nie die Nachbarn, und beide Browser sehen dieselbe Welt.
8. Bewegung: Wind bewegt Wedel, Halme, Wäsche, Markisen und Fahnen im Vertex-Shader (`windMaterial` in `world-plants.js`, Gewicht je Ecke). Rauch, Staub und Vögel sind Partikel mit fester Obergrenze. Nichts davon greift in die Simulation.
9. Leistung: jedes Haus ein Mesh (Richtwert bis 3.500 Dreiecke, große bis 5.000), Deko in Streifen-Meshes, keine zusätzlichen Zeichenaufrufe je Deko-Stück.
