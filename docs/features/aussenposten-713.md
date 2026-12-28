# Außenposten und Straße (neuer Classic, V713)

## Zweck
Die Fläche zwischen Basis und Stadt war leer. Jetzt gibt es dort etwas zu holen und zu verteidigen: je Seite eine Tankstelle und einen Funkmast, dazu zwei Straßen, die schneller in die Stadt führen.

## Werte
Alle Zahlen stehen in `POST` und `ROAD` (`public/outpost.js`), die Orte in `public/maps/classic-front.js`.

| | Wert | Zum Vergleich |
|---|---|---|
| Tankstelle | 2 Öl/s für den Halter | Bohrturm Stufe 1: 2 Öl/s |
| Funkmast | deckt Gegner im Umkreis 1.800 auf, über Häuser hinweg | Artillerie-Reichweite 1.750 |
| Einnehmen | allein im Umkreis 260: 20 s mit einer Einheit, 5 s mit fünf oder mehr | Marktplatz: dieselbe Art |
| Straße | 25 % schneller, zwei je Seite, nur außerhalb der Stadt, nur Bodeneinheiten | |

Kein Preis, keine Siegpunkte. Alle vier Posten sind zu Beginn neutral (seit V714, vorher gehörten sie der eigenen Seite).

## Spielertext
Abzeichen über jedem Posten in der Farbe des Halters, ein Ring zeigt das Einnehmen. Beim Darüberfahren im Info-Fenster:
- „Die Tankstelle liefert dir Öl, solange du sie hältst. Steht der Gegner allein dort, verlierst du sie an ihn.“ / “The filling station gives you oil as long as you hold it. If the enemy stands there alone, you lose it.”
- „Du siehst Gegner in seiner Nähe, auch hinter Häusern.“ / “You see enemies near it, behind houses too.”

Warnungen: „Wird eingenommen: Tankstelle“, „Tankstelle verloren“, „Tankstelle eingenommen“, „Gegner hält die Tankstelle“ (ebenso für den Funkmast). Das Öl-Fenster hat eine eigene Zeile „Tankstellen“.

## Stark und schwach gegen
- Stark: schnelle Gruppen, die an der Front vorbei kommen, und Fraktionen mit hohem Ölverbrauch.
- Schwach: ein Verteidiger im Kreis hält das Einnehmen an; die Start-Nester stehen in der Nähe. Wer Einheiten zum Posten schickt, hat sie nicht in der Stadt.

## Entscheidungen
Bene (27.12.2026, „Passt so“): Tankstelle und Funkmast je Seite, gespiegelt; beide gehören anfangs der eigenen Seite (überholt, siehe unten); Vorteil für den, der sie hält; keine Siegpunkte; Straße 25 % schneller, Einheiten nehmen sie von selbst; Felder, Mauerreste und Wracks als Kulisse.

Bene (28.12.2026, V714): Tankstelle und Funkmast sind zu Spielbeginn neutral, der Spieler muss sie erst einnehmen. Von der KI gewählt: graues Abzeichen ohne Fahne; Warnung „Gegner hält die Tankstelle“ nur für die Posten vor der eigenen Basis.

Von der KI gewählt: 2 Öl/s, Sichtweite, Zeiten, Umkreis, Orte, zwei Straßen je Seite, Abzeichen und Warnungen; die Karte des Editors bleibt ohne diese Zugaben.

Prüfung nach `docs/regeln/neue-mechanik.md`:
- **Lebenszyklus:** Posten sind nicht zerstörbar; ein begonnenes Einnehmen verfällt, sobald der Halter allein dort steht oder der Angreifer weg ist. Der Stand liegt in `b.posts` und geht mit jeder Kopie des Kampfs mit.
- **Beteiligte:** alle Bodeneinheiten außer Lufteinheiten und Einheiten mit dem Modus Angriff; diese laufen weiter.
- **Wechselwirkungen:** „Pipeline-Klau“ nimmt auch das Öl der Tankstellen mit; die Wege in der Stadt werden wie bisher gesucht; an Posten kann man nicht in die Mauern bauen.
- **Stapelung:** Beide Tankstellen zusammen geben 4 Öl/s, mehr geht nicht. Der Straßenbonus multipliziert nur das Marschtempo.
- **Einfachheit und Sinnprobe:** „Wer dort allein steht, bekommt den Posten“ gilt für alle Fraktionen gleich, keine Fraktionsausnahme.
- **Spannweite:** Eine Bot-Messung wurde nicht gemacht, Bene spielt selbst.

**Abschlussfeld**, die drei unangenehmsten geprüften Fälle (`test/outpost.test.ts`):
1. Beide Seiten stehen am Posten: nichts bewegt sich, das Begonnene bleibt stehen; kommt nur der Halter zurück, ist es verloren.
2. Soldaten laufen geradewegs auf Tankstelle oder Mast zu: niemand geht durch die Wand, niemand bleibt hängen.
3. Eine Einheit weit weg vom verlorenen Posten lässt sich nicht von der Front abziehen (Reichweite 800).

Dazu seit V714: Hat der Gegner einen neutralen Posten begonnen und kommt die andere Seite dazu, bleibt es stehen; ist er weg, beginnt sie von vorn. Neutral gibt es weder Öl noch Sicht.
