# Gelände mit Höhen (Datei: docs/features/gelaende-hoehen.md)

Auftrag von Bene, 31.12.2026. Stufe **Groß** (anderes Spielfeld): Konzept, Ja von beiden vor dem Bau der Regeln, Bau in Etappen hinter dem Schalter `RT.relief`.
Dieses Blatt ist zugleich das Konzept. Der große Funkturm hat ein eigenes Blatt: `grosser-funkturm.md`.

## Zweck

Karten des Map-Editors bekommen Hügel, Täler, Hänge und Klippen. Höhe ändert Sicht, Beschuss, Reichweite und Wege, damit ein Hügel ein Ort ist, um den man kämpft, und eine Karte nicht nur aus Häusern und Wasser besteht. Karten ohne Höhen spielen sich exakt wie bisher.

## Werte

Alle Zahlen dieses Abschnitts sind von der KI gewählt, soweit nicht „Bene“ dabeisteht. Meter nach dem Maßstab 34 Einheiten = 1 m.

**Form (Bene: frei formbar)**

| Was | Wert |
|---|---|
| Raster | ein Höhenpunkt alle 50 Einheiten (1,5 m), dazwischen über zwei Dreiecke je Feld gemischt (`heightAt`), so wie das Bild den Boden zeichnet |
| Stufen | 4 Einheiten (12 cm) |
| Tiefster und höchster Punkt | -272 bis +1360 Einheiten (-8 m bis +40 m) |
| Karte ohne Höhen | kein Feld `height`, alles wie bisher |

**Steilheit** (Höhenunterschied zum Nachbarpunkt durch den Abstand)

| Klasse | Steigung | Wer darf hinein (Bene) | Tempo (Bene: nur am Steilhang) |
|---|---|---|---|
| Sanft | bis 40 % (22°) | alle | unverändert |
| Steil | über 40 % bis 100 % (45°) | alles, was nicht auf Rädern oder Ketten fährt | zu Fuß -30 % |
| Klippe | über 100 % | niemand | – |

**Bodenwellen (Bene, 01.01.2027):** Steigt der Boden im Umkreis von 3 m um weniger als 2 m, bremst auch eine steile Stelle niemanden zu Fuß. Für Fahrzeuge ändert sich nichts. Auf Editor-Karten bleiben Soldaten nur noch nahe an Häusern (5 m) zum Umsehen stehen, nicht mehr im freien Gelände zwischen den Ortsteilen. Umkreis, 2 m und 5 m von der KI gewählt. Test `test/bodenwellen.test.ts`.

Am Steilhang darf, was nicht `wheeled` ist (`sim.js`): Infanterie, der Berittene Guerillero und der Macheten-Biker. Gesperrt ist er für jedes gepanzerte Fahrzeug und jede riesige Einheit; das sind dieselben, die heute nicht durch schmale Gassen passen. Von der KI gewählt: Reiter und Biker zählen wie Infanterie.

**Aufstiege (Bene: Bauteile im Editor, in der Partie baut niemand)**

| Bauteil | Breite | Wirkung |
|---|---|---|
| Treppe | 100 x 200 | wer zu Fuß geht, überquert darunter Steilhang und Klippe mit normalem Tempo |
| Leiter | 100 x 100 | wer zu Fuß geht, überquert darunter eine Klippe mit 35 % Tempo (nur langsamer, kein Gänsemarsch) |
| Rampe | Werkzeug, kein Bauteil | zieht zwischen zwei Punkten eine gerade, sanfte Steigung in gewählter Breite, für Fahrzeuge und Straßen |

**Sicht (Bene: Hügel verdecken wie Häuser)**

- Auge und Ziel liegen beide auf Boden + 60 Einheiten (1,8 m, `EYE`): gleich an beiden Enden, damit sich zwei Einheiten immer gegenseitig sehen oder gar nicht.
- Das Gelände verdeckt ein Ziel, wenn es zwischen Auge und Ziel über die Sichtlinie ragt (geprüft alle 50 Einheiten, `ridge`).
- Stellungen und Besatzungen auf einem Dach und alle Lufteinheiten sehen und schießen über das Gelände hinweg.
- Häuser verdecken wie bisher; ein Haus, dessen Dach unter der Sichtlinie liegt, verdeckt nicht (vorhandene Regel `cityBlockedHigh`). Wer hoch genug steht, sieht also über niedrige Häuser.
- Helikopter, Funkmasten, GNSS-Lizenz: wie bisher, das Gelände verdeckt vor ihnen nichts.

**Höhenvorteil (Bene: Sicht und Reichweite, kein Schadensbonus, bergauf kein Abzug)**

| Was | Wert |
|---|---|
| Reichweite | +1 % je Meter, den der Schütze höher steht als sein Ziel, höchstens +15 % (ab 15 m) |
| Sichtweite | +2 % je Meter über dem betrachteten Punkt, höchstens +30 % (ab 15 m) |
| Bergauf | kein Abzug |
| Wo der Reichweiten-Bonus gilt | bei der normalen Zielwahl und beim Schuss; nicht bei Wachbereich, Salven (Babushka, DARIA-2) und Seiten-MGs |
| Schaden, Feuerrate, Leben | unverändert |

Beispiel: Scharfschütze (Reichweite 1375) auf einem 10 m hohen Hügel trifft bis 1512.

**Beschuss (Bene: blockiert wie Häuser)**

- Direkter Beschuss (Kugeln, Panzergranaten, Flammen, flache Raketen wie RPG und Panzerfaust) braucht freie Sichtlinie über das Gelände, so wie heute um Häuser.
- Im Bogen und von oben geht es darüber hinweg: Artillerie, Mörser, Granaten, Molotow, Babushka, K2-Volga, DARIA-2, Javelin, Bomben, Taktikschläge. Sie brauchen wie heute, dass die eigene Seite das Ziel sieht.
- Lufteinheiten schießen und werden beschossen ohne Geländeprüfung.

**Bauen am Hang (Bene: von selbst einebnen)**

- Ein Gebäude ebnet den Boden unter seiner Grundfläche auf die Höhe seiner Mitte, mit 100 Einheiten weichem Rand.
- Straßen legen sich aufs Gelände. Stücke über Steilhang oder Klippe färbt der Editor rot.
- Wasser liegt je Gewässer auf einer Höhe und ebnet sein Bett.

**Editor-Werkzeuge**

Heben, Senken, Glätten, Ebnen (auf die Höhe unter dem ersten Klick), Rampe, Pinselgröße 100 bis 1000, Stärke in drei Stufen (ein Strich hebt höchstens 4 m), Schalter „Steilheit zeigen“ (sanft ohne Farbe, steil gelb, Klippe rot), Höhe unter dem Mauszeiger in Metern, Rückgängig.

## Spielertext

Im Editor, Gruppe „Gelände“ (Deutsch / Englisch): Heben / Raise, Senken / Lower, Glätten / Smooth, Ebnen / Level, Rampe / Ramp, Stärke / Strength, Steilheit zeigen / Show slopes, Höhe / Height.
Bauteile: Treppe / Stairs, Leiter / Ladder.
Im Einheitenfenster, wenn der Höhenvorteil wirkt: „Höhenvorteil: Reichweite +n %“ / "High ground: range +n%". Zahl aus den Spielwerten.

## Ablauf

Etappen, jede für sich fertig und geprüft:

1. Format, Editor-Werkzeuge, Bild im Editor. Nur Darstellung, keine Regel liest die Höhen.
2. Bild in der Partie: Boden, Einheiten, Häuser, Geschosse und Effekte stehen auf Geländehöhe, der Mauszeiger trifft das Gelände.
3. Wege: Steilhang, Klippe, Treppe, Leiter, Rampe (Schalter `RT.relief`).
4. Sicht, Beschuss, Höhenvorteil, Nebel.
5. Großer Funkturm.
6. Community-Karten, Bots, Messung der Rechenzeit.

## Sieg

Unverändert. Höhen bringen keine Punkte.

## Gehört nicht dazu

- Die offiziellen Karten (Classic, Außenposten, Vostokgorod) bleiben flach.
- Kein Schadensbonus, kein Abzug bergauf, kein Verfehlen.
- In der Partie verändert niemand das Gelände (keine Krater, kein Graben, keine kaufbaren Leitern).
- Tunnel, Brücken und Überhänge über anderem Gelände.
- „Tauziehen“ und der alte Classic.

## Entscheidungen

Von Bene (31.12.2026): frei formbares Gelände; Höhenvorteil als Sicht und Reichweite; Hügel blockieren Sicht und direkten Beschuss wie Häuser; Tempo nur am Steilhang; sanft alle, steil nur Infanterie, Klippe niemand; Treppen, Leitern und Rampen nur als Mittel des Kartenbauers; Gebäude ebnen von selbst, Straßen legen sich aufs Gelände.

Von der KI gewählt: alle Zahlen oben (Raster, Grenzen der Steilheit, -30 %, Leiter 35 %, +1 % und +2 % je Meter mit Deckel, Augenhöhe), die Liste der Bogenwaffen, dass Lufteinheiten das Gelände nicht kennen, dass Wasser je Gewässer auf einer Höhe liegt, der Schalter `RT.relief`.

Offen:
- Stufe Groß verlangt das Ja von Ben, bevor die Regeln (Etappen 3 und 4) live gehen. Gebaut sind die Etappen 1 bis 5 hinter `RT.relief` (steht auf an; offizielle Karten haben keine Höhen und spielen sich unverändert).
- Bots kennen den Höhenvorteil nicht.
- Die Zeile „Höhenvorteil“ im Einheitenfenster ist noch nicht gebaut.
- Flache Auswahlringe und das Leuchten der Bereiche können hinter einem Hügel verschwinden.
- Das Vorschaubild einer Community-Karte zeigt die Höhen nicht.
- Rechenzeit auf sehr hügeligen Karten ist nicht gemessen.

## Abschlussfeld

Die drei unangenehmsten geprüften Fälle (Test `test/gelaende-regeln.test.ts`, Höhenfeld `test/map-height.test.ts`):

1. **Festgefahrene Einheit an der Klippe:** Die Hilfe für festsitzende Einheiten (`freeSpot`) versetzte einen Mann auf den nächsten freien Platz, auch quer über eine Klippe. Sie fragt jetzt `slopeBetween`: kein Sprung über eine Klippe, für Fahrzeuge auch nicht über einen Steilhang.
2. **Panzer am Steilhang mit „schmalen Wegen“:** Die Wegsuche kannte zwei Klassen (zu Fuß, Fahrzeug); der Steilhang hängt an derselben Klasse (`wheeled`, `cityAsk`), damit ein Panzer nie ein Wegfeld der Infanterie über den Hang bekommt.
3. **Mann in gesperrter Zelle oberhalb einer Treppe:** Steht ein Mann im Editor-Gefecht in einer Zelle, die als Klippe gilt, fand er keinen Weg; die Suche nach der nächsten freien Zelle (`cityWay`) gilt jetzt auch für Karten mit Höhen.

Flache Karten: `node tools/tactics-measure.mjs hash` gibt dieselben Prüfsummen wie vor dem Bau.
