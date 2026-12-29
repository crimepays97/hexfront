# Spielmodus „Classic“: Versorgungsabwurf, steigender Einsatz, Lagekarten, Sofortbefehl, Veteranen, schnelleres Ende (Datei: docs/features/probe-abwurf-akte.md)

Stufe: Neu. Seit 24.12.2026 (Bene) der Spielmodus „Classic“: gilt für jede Partie 1 gegen 1 (Bot, Ranked, Unranked, Einladung). 2 gegen 2 und Tutorial laufen ohne; dort ist die Simulation bitgleich mit vorher (`node tools/tactics-measure.mjs hash`). Der frühere Schalter in den Optionen ist weg. Wo unten „Probe“ steht, ist dieser Modus gemeint.

## Zweck
Eine Partie soll im Verlauf spannender werden: Alle drei Minuten gibt es einen Ort, um den beide Seiten kämpfen, und die Punkte zählen gegen Ende mehr. Dreimal je Partie trifft jeder Spieler eine verdeckte Entscheidung, die das Spiel spürbar dreht; zwischen den Wellen kann er kurzfristig reagieren, und einzelne Soldaten bekommen eine Geschichte. Nach dem Ende steht schneller die nächste Partie bereit.

## Werte
Alle Zahlen stehen in `PROBE` in `public/probe.js`.

- **Akte:** Siegpunkte aus Häusern und Durchbrüchen × 0,5 bis Minute 8, × 1,5 bis Minute 14, danach × 3. Ziel (4.000) und Zeitlimit (30 min) bleiben.
- **Abwurf:** erste Kiste in Minute 4, danach alle 3 Minuten. 80 s vorher sehen beide Seiten Ort und Inhalt. Quer über das Feld ist der Ort zufällig. Längs liegt er in „Endless Spawn 20s“ auf der Mittellinie, im neuen Classic (V726, Bene 29.12.2026) genau in der Mitte zwischen der vordersten Bodeneinheit beider Seiten im Moment der Ankündigung. Wer keine hat, zählt ab seiner Basis; stehen beide daheim, ist es die Kartenmitte. Lufteinheiten und feste Stellungen zählen nicht (von der KI gewählt). Wer 5 s allein dort steht (Umkreis 130), bekommt sie. Nach 90 s ist sie weg.
- **Inhalt (je einer, nie zweimal derselbe hintereinander):** 300.000 $; 150 Siegpunkte mal Faktor des Akts; bis zu 500.000 $ Nachlass auf den nächsten Taktikschlag (Luftschlag 150.000 und EMP 100.000 sind damit gratis, die Atombombe kostet noch 500.000); 500 Öl und 150 Chips (Nunca Voltar 1.000 Schrott statt Chips); ein Panzer der eigenen Fraktion (Kampfpanzer, Zar, Matador oder Planierpanzer, 350.000 bis 530.000 $).
- **Zum Vergleich:** Das Grundeinkommen bringt in 3 Minuten 270.000 $.

**Lagekarten** (`SIT` in `public/situation.js`): bei 3:05, 8:05 und 14:05 liegen drei Karten offen, beide Seiten sehen dieselben. Jede Seite wählt 15 s lang verdeckt, dann werden beide Karten mit der Welle aufgedeckt. Wer nicht wählt, bekommt die mittlere. Wer nach Punkten hinten liegt, darf in den ersten 7 s einmal je Spiel neu ziehen. Keine Karte kommt zweimal in einer Partie.

| Karte | Wirkung |
|---|---|
| Umrüsten | die ganze Dauerbestellung kommt einmal zum vollen Preis zurück (sonst 30 %) |
| Doppelte Welle | die nächste Welle erscheint 10 s später ein zweites Mal |
| Vorposten | die nächsten 2 Wellen erscheinen am eigenen Stadtrand |
| Zwangsräumung | 60 s lang 10 Punkte (mal Akt) je neu eingenommenem Haus |
| Alles auf Rot | die nächsten 3 Häuser-Auszahlungen zählen doppelt, für beide Seiten |
| Kopfgeld | 25 Punkte (mal Akt) je zerstörtem Fahrzeug ab Tier III, bis zum Ende (kommt nur, wenn beide solche Fahrzeuge haben oder bestellen) |
| Schwarzmarkt | sofort 500.000 $, dafür sieht der Gegner 2 min die eigene Bestellung |
| Dritter Schlag | ein vor der Partie nicht gewählter Taktikschlag wird frei |
| Letzter Mann | Einheiten bleiben 14 statt 7 Wellen, dafür 5 Bestellplätze weniger |
| Dachkommando | alle eigenen Dachstellungen steigen eine Stufe auf (kommt nur, wenn beide welche haben) |
| Funkstille | 40 s lang sieht der Gegner höchstens 600 weit |
| Bergung | 2 min lang 30 % vom Preis jedes verlorenen Fahrzeugs zurück (kommt nur, wenn beide Fahrzeuge haben oder bestellen) |

**Sofortbefehl** (`NOW` in `public/probe-army.js`): eine Einheit für ein Viertel des Preises (Geld, Chips, Schrott), genau einmal mit der nächsten Welle, zusätzlich zur Dauerbestellung, höchstens 5 Bestellplätze je Welle. Tier IV passt nicht. Vor der Welle ohne Verlust zurücknehmbar.

**Veteranen** (`VET`): Wer 5 Gegner ausschaltet, wird Veteran mit Stern und Namen und läuft nicht mehr ab. Höchstens 5 je Seite. Wer einen Veteranen ausschaltet, bekommt 25 Punkte mal Akt.

Messung: siehe unten.

## Spielertext
Deutsch: „Alle 3 Minuten fällt eine Kiste auf die Mittellinie. Wer 5 Sekunden allein bei ihr steht, bekommt den Inhalt. Siegpunkte zählen erst halb, ab Minute 8 anderthalbfach, ab Minute 14 dreifach.“
Lagekarten, Sofortbefehl und Veteranen: „Dreimal je Partie wählst du verdeckt eine von drei Karten. Strg + Klick auf eine Einheit schickt sie genau einmal, für ein Viertel des Preises. Wer 5 Gegner ausschaltet, wird Veteran und bleibt.“ Je Karte steht ein Satz beim Darüberfahren (`SAY` in `public/situation-ui.js`, Zahlen aus den Spielwerten).
English: “Every 3 minutes a crate lands on the centre line. Whoever stands alone at it for 5 seconds gets what is inside. Victory points count half at first, one and a half times from minute 8 and three times from minute 14.”
“Three times a match you secretly pick one of three cards. Ctrl + click on a unit sends it exactly once, for a quarter of its price. Whoever takes out 5 enemies becomes a veteran and stays.”

## Stark und schwach gegen
Stark: für Fraktionen mit schneller, billiger Infanterie und für den, der den Spawn-Pfeil rechtzeitig umlegt. Schwach: gegen Artillerie, Luftschlag und Atombombe auf den angekündigten Ort; Einheiten im Modus Angriff und Lufteinheiten können die Kiste nicht holen.
Lagekarten: Letzter Mann und Doppelte Welle sind stark bei teurer Dauerbestellung und schwach, wenn der Gegner einen Taktikschlag übrig hat. Kopfgeld und Zwangsräumung verlieren gegen einen Gegner, der sich darauf einstellt, denn er sieht die Karte. Schwarzmarkt verrät die Bestellung. Sofortbefehl: stark als Antwort auf eine gesehene Welle, auf Dauer teurer als die Dauerbestellung (ab der fünften Welle). Veteranen: schwach gegen Artillerie, Scharfschützen und Taktikschläge, jeder verlorene bringt dem Gegner Punkte.

## Checkliste „neue Mechanik“
1. **Lebenszyklus:** Kiste angekündigt → gelandet → geholt oder nach 90 s weg. Verlässt die Seite den Ort oder stirbt, läuft der Fortschritt halb so schnell zurück. Endet das Spiel, bleibt sie ohne Wirkung liegen.
2. **Beteiligte:** genau die Einheiten, die auch Häuser einnehmen dürfen (`taker`). Kein Limit je Seite.
3. **Wechselwirkungen:** Kampf, Tunnel, Boss- und Erpresser-Wege gehen vor; die Kiste kommt vor dem nächsten Haus. Stehen beide dort, bewegt sich nichts. Replay und Rekonstruktion bekommen den Schalter mit (`createRt`).
4. **Stapelung der Punkte:** Häuser × `HOUSE.pts` × Häuser-Bonus × Akt. Durchbruch: Tier-Punkte × Akt. Der Gutschein wird vom fertigen Preis abgezogen, nie unter 0; ein zweiter ersetzt den ersten.
   Lagekarten: „Alles auf Rot“ beider Seiten zählt nur einmal doppelt. „Letzter Mann“ und Veteran: der Veteran bleibt ganz ohne Ablauf. „Bergung“ zahlt nicht für Wracks von vorher, „Kopfgeld“ zahlt je Fahrzeug einmal. „Funkstille“ macht Sicht nie weiter.
5. **Einfachheit:** je ein Satz, siehe Spielertext.
6. **Sinnprobe:** gilt für alle Fraktionen gleich, keine Fraktions-Sonderregel; der Panzer kommt aus einer Tabelle.
7. **Spannweite:** eine Kiste ist etwa 3 Minuten Grundeinkommen wert, später im Spiel deutlich weniger. Die Punkte-Kiste ist nie mehr als 450 Punkte wert.

## Entscheidungen
- Bene (24.12.2026): „Probe bauen“ mit Abwurf, steigendem Einsatz und schnellerem Ende; damit darf die Tischszene in der Probe ab dem zweiten Mal übersprungen werden (sonst gilt weiter die Entscheidung vom 18.12.).
- Von der KI gewählt: 90 s Liegezeit, Umkreis 130, Anziehung aus 700, Gutschein statt eines eigenen Knopfes für den Schlag, 500 Öl / 150 Chips / 1.000 Schrott, welcher Panzer, Punkte-Kiste mal Akt, nur 1 gegen 1 und nicht im Tutorial (Ranked ist seit „Classic“ dabei), Bots legen den Spawn-Pfeil auf die Kiste.
- Von der KI gewählt (Anzeige): eine Zeile unten im Punktekasten, ein Schild über dem Ort, weißes Kreuz auf der Minikarte, orangefarbener Signalrauch, kein Ring am Boden. Der dritte Akt beginnt um 18 Uhr Spielzeit, Mitternacht ist in Minute 21; die Musik ist im ersten Akt etwas leiser, im dritten lauter.
- Von der KI gewählt (Ende): Wendepunkt-Satz erst ab 5 Häusern in 40 s, „Es fehlten …“ nur bei höchstens 400 Punkten Abstand, Tagesstand je Raum, „Nochmal spielen“ behält Fraktion und Schläge, daneben „Fraktion wechseln“.
- Überholt: „Partien mit Probe zählen in keiner Statistik.“ Als „Classic“ zählen sie in Statistik und Rangliste (von der KI gewählt, weil es der einzige Modus für 1 gegen 1 ist).

- Bene (24.12.2026): Lagekarten, Veteranen und Sofortbefehl dazu; „Action-Bilder in Spielgrafik, so wenig Text Narration wie möglich, saubere Übergänge“. Matchpunkt und „Einsatz verdoppeln“ sind nicht dabei.
- Von der KI gewählt: „Letzter Mann“ endet nach 14 Wellen statt nie (sonst wächst die Zahl der Einheiten ohne Grenze und das Spiel ruckelt); Sofortbefehl liegt auf Strg + Klick, weil Umschalt schon „fünf auf einmal“ bedeutet; alle Zahlen in `SIT`, `NOW` und `VET`; Zeitpunkte so, dass genau mit einer Welle aufgedeckt wird.
- Von der KI gewählt (Anzeige): Karten als Bilder mit Name, Symbol und Zahl unter dem Punktekasten, der Satz erst beim Darüberfahren; laufende Karten als kleine Bilder im Kasten, links meine, rechts die des Gegners; Akt und Kiste als kleine Einblendung statt eines Bandes über den ganzen Schirm; Ein- und Ausblenden 0,2 s; Szenen der Bilder und Namen der Veteranen.
- Bekannt: Die Wahl ist verdeckt, steht aber im Datenverkehr der Partie. Wer ihn mitliest, kann sie vor dem Aufdecken sehen. Das gilt seit „Classic“ auch in Ranked; dicht wird es erst, wenn der Server die Wahl bis zum Aufdecken zurückhält.

- Von der KI gewählt (nach der Messung): Funkstille 40 s und 600 Sicht statt 60 s und 450, Vorposten 2 statt 3 Wellen, Kopfgeld und Bergung liegen nur aus, wenn beide Seiten passende Fahrzeuge haben.
- Bene (24.12.2026): diese Regeln werden der Spielmodus „Classic“; vor „Gegner finden“ und „Gegen Bot“ kommt ein Fenster mit Classic und zwei Plätzen „COMING SOON“.
- Von der KI gewählt (Fenster): Bild mit der Kiste, der Satz „Häuser halten, Kisten holen, Karten ziehen“, zwei dunkle Bilder für die leeren Plätze, danach ein zweiter Schritt mit Gegner oder Bot-Stärke und „Zurück“; Ranked: nach „Nochmal“ entscheidet wieder der Draft, Fraktionen bleiben nicht.

## Messung (24.12.2026, Bot-Stufe „hard“ gegen sich selbst, je Fraktion dieselben drei Karten, 12 Partien je Zeile)

| Stand | Dauer | Punkte des Verlierers |
|---|---|---|
| heute, ohne Probe | rund 18 min | 1.329 |
| Kiste und steigender Einsatz | 14,8 min | 1.636 |
| dazu Lagekarten, Sofortbefehl, Veteranen | 12,9 min | 1.129 |
| alles, ohne Sofortbefehl | 12,7 min | 1.013 |
| alles, ohne Veteranen | 13,2 min | 1.062 |
| alles, ohne Lagekarten | 13,6 min | 1.361 |

- **Boden und Decke:** Verliererpunkte in der vollen Probe 336 bis 2.663, Dauer 9,7 bis 15,7 min. Akt 3 (ab Minute 14) erreichen nur 4 von 12 Partien, die dritte Kartenrunde ebenso.
- **Befund:** Die drei neuen Teile machen Bot-Partien kürzer und nicht knapper. Kein einzelner Teil allein ist der Grund. Bots antworten nicht auf Karten; ob das bei Menschen auch so ist, zeigt erst das Spielen. Diese Zeilen sind vor der Korrektur der beiden Karten gemessen.
- **Veteranen:** im Schnitt 13 je Partie, der erste um Minute 7; bei Krasny Vektor gegen sich selbst keiner. 12 von 13 fallen wieder.
- **Kisten:** 30 von 40 holt die Seite, die vorn liegt.
- **Größte Zahl beweglicher Einheiten:** 272, ohne die drei Teile 250. Rechenzeit je Tick in den ersten 7 min gleich.
- **Karten einzeln** (gespielt bei 7:00 gegen dieselbe Partie ohne Karte, Vorsprung nach 2 min, Schnitt aus 8 Fällen): Vorposten 288, Funkstille 206, Zwangsräumung 166, Doppelte Welle 51, Schwarzmarkt 45, Dritter Schlag 17, Kopfgeld und Bergung 5, Alles auf Rot 0 (hilft dem, der vorn liegt), Umrüsten −2, Letzter Mann −28. Letzter Mann, Kopfgeld, Bergung und Geld wirken länger als diese 2 min, ihr Wert ist hier zu niedrig. Dachkommando kam im Messstand nicht vor (keine Dachstellungen) und ist nicht gemessen.

## Abschlussfeld
Die drei unangenehmsten geprüften Fälle (`test/probe.test.ts`):
1. Beide Seiten stehen die ganze Zeit an der Kiste: niemand bekommt sie, nach 90 s ist sie weg.
2. Ohne Schalter: keine Zufallszahl wird gezogen, Prüfwerte der Simulation unverändert.
3. Gutschein: macht den nächsten Schlag einmal billiger, nie negativ, der Gegner zahlt voll.
4. Lagekarten (`test/lagekarten.test.ts`): Beide wählen „Alles auf Rot“, gezählt wird trotzdem nur doppelt.
5. Sofortbefehl zurückgenommen, nachdem eine Forschung den Preis geändert hat: es gibt genau das Gezahlte zurück.
6. Sechster Kandidat für einen Veteranen: rückt erst nach, wenn einer der fünf fällt; ein gefallener zahlt genau einmal.
