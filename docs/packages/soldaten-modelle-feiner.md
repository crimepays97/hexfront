NACHTLAUF FERTIG 16.12.2026 07:25

## Für Ben am Morgen (Soldaten)

Was sich geändert hat:
1. Die Soldaten haben menschliche Proportionen und ein Skelett (Hüfte, Knie, Knöchel, Schulter, Ellbogen), sie sind kräftiger bei gleicher Höhe.
2. Kampfstiefel mit Schaft, Schnürung und Absatz; Gesicht mit Nase, Ohren, Kinn, Brille und Kinnriemen; Hände als Faust mit Daumen.
3. Ellbogen und Knie schließen beim Beugen; Rucksack mit Deckel, Taschen und Matte; der Hoodlum trägt eine Jacke mit Bund, Taschen und Reißverschluss und keine Knieschoner.
4. Gang, Fernstufe und Ruhelage nach dem Wegschleudern stammen von der Laufanimations-Sitzung, die Sterbeanimationen von der Welt-Sitzung; beides ist mit dem neuen Körper zusammen angesehen.

Die drei besten Vorher/Nachher-Bilder (alle in `docs/packages/soldaten-mappe.md`):
1. `img/soldaten-mappe/vorher-stehen-front.png` gegen `img/soldaten-mappe/nachher-stehen-front.png`
2. `img/soldaten-mappe/vorher-zielen-seite.png` gegen `img/soldaten-mappe/nachher-zielen-seite.png`
3. `img/soldaten-mappe/vorher-stehen-ruecken.png` gegen `img/soldaten-mappe/nachher-stehen-ruecken.png`

Messwerte: `npx vitest run` 252/252 (16.12., 07:20). Kopf 17,9 % der Höhe, Hüftgelenk 46,3 % (aufrecht), Schultern 1,58-mal Hüfte, längste Waffe 93 % der Höhe (`window.props()` in `/model-view.html`). Bildrate: von der Laufanimations-Sitzung gemessen (Fernstufe, Commit dfaee88: 400 Soldaten 3,9 ms statt 31 ms je Bild); von mir danach nicht neu gemessen.

Offene Entscheidungen mit Empfehlung:
1. Hoodlum-Schuhe: Kampfstiefel behalten (Empfehlung, so gebaut) oder Turnschuhe.
2. Beinanteil 46,3 % statt 47 %: so lassen (Empfehlung); der Unterschied ist im Bild nicht zu sehen, eine Änderung verschiebt Gang und sitzende Schützen.
3. Push: nur auf dein Wort.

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

## Nachtrag 6, 16.12. (Runde 2 nach `auftrag-runde-2.md`, Ben nicht am Rechner)

### Goal-Punkte gegen Beleg
| Goal-Punkt | Beleg | erfüllt |
|---|---|---|
| Kopf 1/6 bis 1/5 der Höhe (16,7 bis 20 %) | Messung `window.props()`: Soldaten 18,0 %, Hoodlum 19,9 % (Haare und Tuch zählen mit) | ja |
| Beine etwa 47 % | Messung: Hüftgelenk im Stand bei 45 % (Knie leicht gebeugt), aufrecht gebaut 46,3 % (8,4 von 18,15) | knapp, siehe Annahme |
| Schultern breiter als Hüfte | Messung: 7,05 zu 4,45, Faktor 1,58 (ohne Gürteltaschen 1,72) | ja |
| Waffe nicht länger als der Mann | Messung: Hoodlum 42 %, Sturmgewehr 73 %, Scharfschützengewehr 93 %, Granatwerfer 65 %, Flammenwerfer 79 %, Javelin 63 % | ja |
| Schützen an Technical, MG-Nest, Artillerie, Panzerabwehr | derselbe Körper aus `buildSoldier` (ohne Waffe gemessen: Kopf 17,7 %, Beine 45 %, Schultern 1,72-mal Hüfte) | ja |
| Gehen, Laufen, Stehen, Zielen, Umschauen, Rückstoß, Hocke glaubwürdig | Bilder aus Nachtrag 2 und 5, `soldaten-mappe.md`; der Gang selbst liegt jetzt bei der Laufanimations-Sitzung | ja, Gang dort |
| Wegschleudern | neuer Zustand `flail=12` in der Entwicklungsansicht, zwölf Bilder angesehen | Glieder ja, Ruhelage nein (Befund unten) |
| `npx vitest run` grün | 252/252 am 16.12. | ja |
| Vorher/Nachher-Bilder | `docs/packages/soldaten-mappe.md`, alle sechs Varianten von der Seite, von vorn, von hinten | ja |

Messwerte je Variante (Feldeinheiten, Höhe im Stand): Hoodlum 17,68 hoch; alle anderen 17,90; Kopf 3,21 (Hoodlum 3,52); Hüftgelenk 8,05; Schultern 7,05; Hüfte 4,45 (Hoodlum und Javelin 4,10).

### Annahme (16.12., ohne Rückfrage)
Der Beinanteil bleibt bei 46,3 % aufrecht. Für 47 % müsste das Hüftgelenk um 0,13 höher; das verschiebt Beinlängen und Schritt in `poseSoldier`, das der Laufanimations-Sitzung gehört, und passt die sitzenden Schützen neu ein. Der Unterschied ist im Bild nicht zu sehen.

### Drei schwächste Stellen, nachgebessert (nur Formen in `model-soldier.js`)
1. Gesicht: war ein glatter Block mit einem Balken als Brille. Jetzt Kinn und Kiefer, Nase, Ohren, Brille mit Rahmen und zwei Gläsern samt Band, Kinnriemen mit Kinnschale. Hoodlum: Nase unter dem Tuch, Ohren, Brillenbügel.
2. Hände: waren Keile. Jetzt Handrücken, gekrümmte Finger, Daumen, bei Soldaten eine Handschuh-Stulpe.
3. Übergänge der Glieder: Ellbogen und Knie hatten beim Beugen eine Lücke mit harten Enden. Jetzt je ein Gelenkstück, das mit Unterarm und Schienbein dreht; Ellbogenspitze und Kniescheibe treten beim Beugen hervor.

Kosten: etwa 2000 statt 1500 Dreiecke je Soldat, Zeichenaufrufe unverändert (2560 bei 200 Soldaten). Bildrate danach: 200 Soldaten 53 Bilder/s, 400 Soldaten 23; die Messung lief, während andere Sitzungen die Grafikkarte nutzten, und ist deshalb nur ein grober Wert.

### Entwicklungsansicht erweitert (`model-view.js`)
- `flail=12&step=0.08`: ein Soldat in zwölf Momenten des Wegschleuderns. Die Gliederwerte sind von Hand aus `flail()` in `render3d.js` übernommen; ändert sich dort etwas, muss die Kopie nachgezogen werden.
- `cx`, `cy`: Blickpunkt der Kamera für Nahaufnahmen (`cy=0.155` ist der Kopf).
- `window.props()`: misst jede Variante.

### Befunde für andere Sitzungen (nicht selbst umgebaut)
- Wegschleudern, Ruhelage (`flail()` in `render3d.js`): Arme und Waffe bleiben um 0,9 nach vorn gedreht, ein Oberschenkel um 0,75. Fällt der Mann nach vorn, stecken Arme, Waffe und ein Oberschenkel im Boden und ein Unterschenkel ragt hoch (`img/soldaten-mappe/wegschleudern-liegt.png`). Fällt er nach hinten, zeigen Arme und Waffe in die Luft. Vorschlag: die Ruhewerte mit `air` auf eine flache Lage auslaufen lassen (Arme seitlich, Beine leicht gespreizt), statt auf festen Winkeln zu enden.
- Sturmgewehr in Tragehaltung: der Kolben sticht seit der kräftigeren Brust leicht durch die rechte Schulterkappe (`img/soldaten-mappe/nah-gesicht.png`, links oben). Behebung liegt in der Tragehaltung (`MODE.rifle.c` in `poseSoldier`): Griffpunkt etwa 0,3 weiter nach außen.

### Offen
- Hoodlum: Kampfstiefel behalten oder andere Schuhe (Ben). Annahme: bleiben.
- Bildrate bei 400 Soldaten: liegt bei der Laufanimations-Sitzung (ein Fern-Modell je Soldat ist dort in Arbeit).

## Nachtrag 7, 16.12. (Nachtlauf, zweite kritische Runde)

### Ziel-Tabelle
| Goal-Punkt | Beleg | erfüllt |
|---|---|---|
| Kopf 1/6 bis 1/5 der Höhe | `window.props()`: Soldaten 17,9 %, Hoodlum 19,9 % | ja |
| Beine etwa 47 % | Hüftgelenk 46,3 % aufrecht (45 % im Stand mit gebeugten Knien); Annahme aus Nachtrag 6 | ja (etwa) |
| Schultern breiter als Hüfte | 7,05 zu 4,45 | ja |
| Waffe nicht länger als der Mann | längste 93 % | ja |
| Schützen an Fahrzeug und Stellungen | derselbe Körper; Bild Nest in Nachtrag 5 | ja |
| Gehen, Laufen, Stehen, Zielen, Umschauen, Rückstoß, Hocke | Mappe (Stehen und Zielen von der Seite, Laufen), Nachtrag 2 und 5 | ja |
| Wegschleudern samt Ruhelage | `img/soldaten-mappe/wegschleudern-12-bilder.png`, `sterben-ruhelagen.png` (unterste Reihe): liegt flach, nichts steckt im Boden | ja |
| Sterbeanimationen mit dem neuen Körper | `img/soldaten-mappe/sterben-12-bilder.png`, `sterben-ruhelagen.png` | ja |
| Fern- und Nahmodell passen zusammen | Fernnetz wird zur Laufzeit aus dem Körper gebacken; Spielbilder Zoom 3 und Zoom 10 in der Mappe | ja |
| `npx vitest run` grün | 252/252 | ja |
| Vorher/Nachher | `soldaten-mappe.md` | ja |

### Kritische Runden
- Runde 1 (Nachtrag 6): Gesicht, Hände, Gelenkübergänge.
- Runde 2 (dieser Nachtrag), die drei schwächsten Stellen der eigenen Bilder:
  1. Rucksack war ein glatter Würfel mit Balken. Jetzt ein Sack mit Deckel, Außentasche, zwei Seitentaschen, Riemen und gerollter Matte. Der Flammsoldat trägt nur seine Tanks.
  2. Hoodlum war ein glatter Block mit Soldatenbeinen. Jetzt Jackenbund, zwei Taschen, offener Reißverschluss, Hose ohne Knieschoner.
  3. Nase stand im Profil wie ein Schnabel vor. Um 0,16 gekürzt.
- Versucht und verworfen: Trageriemen über den Schultern ragten als Keil neben der Schulterkappe heraus; wieder entfernt.

### Bekannte Reste (kein Goal-Punkt)
- In Tragehaltung ist die Kolbenspitze des Sturmgewehrs zwischen Schulterkappe und Brust als kleiner dunkler Keil zu sehen (`img/soldaten-mappe/nah-gesicht.png`); der Kolben liegt dort an der Schulter an.
- Die Entwicklungsansicht `flail=12` in `model-view.js` zeigt noch die alten Gliederwerte; maßgeblich war `/death-view.html?by=kol` (entfernt am 23.12.2026).
