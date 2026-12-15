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

## Nachtrag 2, 15.12. (Neuaufbau als Skelett; Ben: "noch sehr off, vor allem die Animationen")

### Problem
Die Soldaten wirken wie Lego-Figuren und bewegen sich unnatürlich. Weiter an Zahlen drehen hilft nicht, der Aufbau selbst ist die Ursache.

### Intent
Aus der Spielansicht (Zoom bis 14×) überzeugend aussehen und sich glaubwürdig bewegen, ohne die Spiellogik zu ändern.

### Goal
1. Proportionen: Kopf 1/6 bis 1/5 der Höhe, Beine etwa 47 %, Schultern breiter als Hüfte, Waffe kürzer als der Mann.
2. Gehen, Laufen, Stehen, Zielen, Umschauen, Rückstoß, Hocke glaubwürdig in der Phasenansicht (Seite, Front, Rücken).
3. `npx vitest run` grün.
4. Vorher/Nachher-Bilder unter `docs/packages/img/soldaten-*.png`.

### Befund (gemessen am Stand `e29f9c1`, Maße aus `model-soldier.js`, Bilder `img/soldaten-vorher-*.png`)
| Nr. | Was | Ist | Mensch / Ziel |
|---|---|---|---|
| B1 | Kopf mit Helm | 4,0 von 17,9 = 22 % der Höhe | 17 bis 20 % |
| B2 | Schulterbreite über die Arme | 8,3 = 46 % der Höhe | etwa 27 %, Spielzeug bis 32 % |
| B3 | Hüftbreite über die Oberschenkel | 7,5 = 42 % | etwa 20 % |
| B4 | Oberschenkel-Dicke | 3,5 = 20 % | etwa 10 % |
| B5 | Arm (Schulter bis Hand) | 10,2 = 57 % | etwa 37 % |
| B6 | Sturmgewehr | 18,7 = 104 % der Mannhöhe | echt etwa 50 % |
| B7 | Scharfschützengewehr | 25,2 = 141 % | echt etwa 65 % |
| B8 | Schrittfrequenz Sturmgewehr (Tempo 65, Zyklus 28,56 Feldeinheiten) | 4,6 Schritte/s | Laufen etwa 3 |
| B9 | Bewegliche Armgelenke | 0 (Arme und Waffe sind ein starrer Block) | Schulter und Ellbogen je Arm |
| B10 | Fuß | immer flach, kein Abrollen; Gang ist ein tiefer Ausfallschritt mit dauernd gebeugten Knien | Ferse setzt auf, Fuß rollt ab, Standbein fast gestreckt |
| B11 | Becken | dreht und kippt nicht, Oberkörper dreht nicht gegen | Becken dreht mit dem Schwungbein, Schultern dagegen |

B1 bis B7 erklären den Lego-Eindruck (alles fast doppelt so breit wie ein Mensch, bei gleicher Höhe). B8 bis B11 erklären den steifen Gang.

### Entscheidung: Skelett mit Gelenkwinkeln, nicht nur bessere Geometrie
Bessere Formen allein beheben B1 bis B7, aber nicht B9 bis B11: Ohne Ellbogen können die Arme der Waffe nicht folgen, ohne Becken gibt es keine Gegenbewegung. Darum:
- Gelenke: Becken, Hüfte, Knie, Knöchel, Brust (dreht an der Taille), Hals, Schulter, Ellbogen. Die Formen bleiben facettierte Hüllen (keine Kugeln).
- Beine: Der Fuß folgt einer Bahn (Aufsetzen, Stand, Abrollen, Schwung); Hüfte und Knie ergeben sich daraus (Zwei-Knochen-Rechnung). Der Standfuß bewegt sich genau so schnell rückwärts, wie der Mann vorwärts läuft, also kein Rutschen.
- Schrittlänge und Takt hängen vom echten Tempo ab (Gehen, Laufen, Sprint mit Flugphase), statt eines festen Takts.
- Arme: Die Waffe hat eine Trage- und eine Zielhaltung; beide Hände greifen sie, die Ellbogen ergeben sich. Hoodlum: freie Arme schwingen gegen die Beine.
- Maße: Höhe bleibt 18, Beinlänge bleibt (Hüfte 8,4), damit sitzende Schützen (MG-Nest, Technical) weiter passen. Kopf 3,15, Schulter 5,7, Hüfte 3,85, Waffen auf 52 bis 72 % verkleinert.
- Schnittstelle bleibt: `buildSoldier`, `poseSoldier`, Felder `legs`, `up`, `hd`, `ag`, `la` (Sturz und Wegschleudern in `render3d.js` nutzen sie).

### Plan
1. Körper neu (Becken, Beine, Brust, Kopf, Arme) mit den Maßen oben. Bild: stehend, alle Varianten.
2. Gang über Fußbahn, Becken, Gegenbewegung. Bild: 8 Phasen von Seite, Front, Rücken, je Gehen, Laufen, Sprint.
3. Waffenhaltung Tragen und Zielen, Rückstoß, Umschauen, Hocke. Bild: alle Varianten.
4. Sitzende Schützen (MG-Nest, befestigtes Nest, Technical) und Gefallene prüfen.
5. Tests, Sicht im echten Spiel, Vorher/Nachher-Reihe.

### Stand
- Schritt 1 bis 5 gebaut, Commit `a502fc8` und Folge-Commit (lokal, nicht gepusht).

### Ergebnis (16.12., gemessen an `public/model-soldier.js`)
| Nr. | Was | Vorher | Nachher |
|---|---|---|---|
| B1 | Kopf mit Helm | 22 % | 3,15 von 18,15 = 17 % |
| B2 | Schulterbreite | 46 % | 5,7 = 31 % |
| B3 | Hüftbreite | 42 % | 3,85 = 21 % |
| B5 | Arm bis Handfläche | 57 % | 6,7 = 37 % |
| B6 | Sturmgewehr | 104 % | 13,1 = 72 % |
| B7 | Scharfschützengewehr | 141 % | 16,8 = 93 % |
| B8 | Schritte je Sekunde bei Tempo 65 | 4,6 | 2,9 (Schritt = 3,2 + 0,2 × Tempo, Tempo in Modelleinheiten) |
| B9 | Armgelenke | 0 | Schulter und Ellbogen je Arm |

- Beine 8,4 von 18,15 = 46 %. Javelin 11,3 = 62 %, Granatwerfer 10,8 = 60 %.
- Gang: Fußbahn mit Aufsetzen, Abrollen, Schwung; Becken dreht und kippt, Brust dreht dagegen; Gehen (Tempo 30), Laufen (65), Sprint mit Flugphase (180).
- Der Takt kommt jetzt aus dem echten Tempo in `poseSoldier`; die Begrenzung "Beine nur 20 % schneller" (`e.gait` in `render3d.js`) wirkt auf Soldaten nicht mehr, der Code dort ist unverändert.
- Zeichenaufrufe je Soldat: 14 starre Teile (vorher 11 bis 12), aus dem Code gezählt, nicht im Spiel gemessen.
- Bilder: `img/soldaten-vorher-*.png` gegen `img/soldaten-nachher-*.png` (Gehen, Laufen, Sprint von der Seite; Laufen von vorn und hinten; Zielen; Stehen; Umschauen mit Hocke; Spiel bei Zoom 6 und 10).
- Ansicht: `/model-view.html?cycle=6&walk=1&mv=65&w=ak&yaw=0` (`mv` = Tempo, `turn=-1.57` von vorn, `k=mg|mgx|tec` Schützen in Stellungen).

### Offen
- Ben schaut im Spiel an (bewegt, nicht nur Standbild).
- Rückstoß und Wegschleudern durch Panzertreffer nur im Code geprüft, nicht im Bild.
- Soldaten wirken aus der Ferne kleiner, weil sie schlanker sind; Entscheidung Ben, ob sie insgesamt größer gezeichnet werden.
- Bildrate mit mehreren hundert Soldaten nicht gemessen.

## Nachtrag 3, 16.12. (kräftiger, Bens Wunsch: "als wären sie muskulöser", nicht größer)
- Problem: Die schlanken Soldaten wirken aus der Ferne klein. Intent: mehr Körper ohne mehr Höhe. Goal: breitere Schultern, Brust, Arme und Beine bei gleicher Höhe 18,15 und gleichem Kopf.
- Geändert (nur Maße in `model-soldier.js`): Schulterbreite 5,7 auf 6,75 (37 % der Höhe), Hüfte 3,85 auf 4,45 (25 %), Brust 4,2 auf 5,1 breit und 2,5 auf 3,05 tief, Oberarm 1,4 auf 1,85, Unterarm 1,1 auf 1,45, Oberschenkel 1,95 auf 2,3, Wade 1,4 auf 1,75, Hals 1,15 auf 1,5, Stiefel 22 % breiter. Weste, Rucksack, Taschen und Tanks ziehen mit.
- Der Kopf bleibt 3,15 (17 %), dadurch wirkt der Körper kräftiger. Waffen, Gang und Gelenke unverändert.
- Bilder: `img/soldaten-kraeftig-*.png` (Stehen, Laufen, Zielen von der Seite und von vorn).

## Nachtrag 4, 16.12. (Kampfstiefel, Bens Wunsch: "mehr Soldatenstiefel-Optik")
- Problem: Die Schuhe waren flache Keile. Goal: als Kampfstiefel erkennbar.
- Geändert in `legRig` (`model-soldier.js`): Schaft bis zur Wade (hängt am Schienbein, knickt also nicht mit dem Fuß weg), Hose über dem Schaft gebauscht, vier Schnürungen vorn, runde Zehenkappe, überstehender Sohlenrand, Profil unter dem Ballen und abgesetzter Absatz.
- Bilder: `img/soldaten-stiefel-nah.png`, `img/soldaten-stiefel-laufen.png`.

## Nachtrag 5, 16.12. (Selbstprüfung nach Auftrag "durcharbeiten", Ben nicht am Rechner)
Geprüft wurde der Arbeitsstand im Ordner, also samt der laufenden, noch nicht committeten Änderungen der Laufanimations-Sitzung an `poseSoldier`. Nach `auftrag-durcharbeiten.md` prüft die Soldaten-Sitzung dort nur und baut nicht um.

| Punkt | Ergebnis | Beleg |
|---|---|---|
| Laufen von hinten | in Ordnung: Rucksack, Arme und Stiefel sitzen, Füße auf einer Spur | `img/soldaten-pruefung-ruecken.png` |
| Zielen von der Seite, kräftige Fassung | in Ordnung: Kolben an der Schulter, beide Hände an der Waffe | `img/soldaten-kraeftig-zielen.png` |
| Rückstoß (`rc=1`) | in Ordnung: Mündung steigt, Oberkörper geht zurück, Hoodlum-Arm springt hoch, Hände bleiben an der Waffe | `img/soldaten-pruefung-rueckstoss.png` |
| Schützen im befestigten Nest | in Ordnung: Hände am MG, Oberkörper beugt sich zum Griff | `img/soldaten-pruefung-nest.png` |
| Wegschleudern durch Panzertreffer (`flail` in `render3d.js`) | nur im Code geprüft: alle genutzten Felder (`legs`, `up`, `ag`, `la`) sind vorhanden, `la` fehlt bei beidhändigen Waffen und ist dort abgefragt | kein Bild, braucht einen Panzertreffer im Match |
| Bildrate (Entwicklungsansicht 1600×900, Edge mit Grafikkarte, ohne Bildratengrenze, mit Schatten) | 100 Soldaten 86 Bilder/s, 200 Soldaten 82, 400 Soldaten 16 | Scratchpad-Skript `fps.mjs` |
| Zeichenaufrufe | 1401 bei 100 Soldaten, 2560 bei 200, 5103 bei 400, also etwa 13 je Soldat; etwa 1500 Dreiecke je Soldat | Titelzeile mit `calls=1` |

### Befund Bildrate
Bis 200 Soldaten im Bild ist die Bildrate unkritisch, bei 400 bricht sie ein (16 Bilder/s). Die Bestellung fasst 50 Einheiten je Tick und eine Einheit lebt 8 Ticks, rechnerisch sind also bis zu 400 Soldaten je Seite möglich. Der alte Aufbau hatte 11 bis 12 Teile je Soldat, der Einbruch läge dort in derselben Größenordnung; gemessen ist der alte Stand nicht.

### Annahme (16.12., ohne Rückfrage nach Bens Auftrag)
Die Bildrate wird jetzt nicht umgebaut. Ein Umbau (ein Netz je Soldat mit Gelenken im Shader, oder entfernte Soldaten ohne Schatten und mit weniger Teilen) greift in `poseSoldier` und `render3d.js`, die der Laufanimations- und der Welt-Sitzung gehören. Empfehlung: als eigenes Paket, sobald die Laufanimation steht.

### Offen
- Wegschleudern im Bild ansehen (Panzertreffer im Match).
- Bildrate im echten Match mit vielen Soldaten messen; Umbau als eigenes Paket entscheiden (Ben).
- Hoodlum: Kampfstiefel behalten oder andere Schuhe (Ben).
