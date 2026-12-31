# Tauziehen (Modus)

## Zweck
Ein einfacher Modus neben Classic und Endless Spawn: eine Bahn, zwei Häuser, keine Häuser-Punkte, kein Öl, keine Chips, keine Forschung. Man bestellt Einheiten, sie kommen alle 20 Sekunden wieder und laufen von selbst zum Gegner. Vorerst nur gegen den Computer und nur auf dem Testsystem.

## Werte
| | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 4 |
|---|---|---|---|---|
| Preis je Einheit | 24 | 80 | 220 | 700 |
| Freischalten | frei | 120 | 350 | 900 |
| Plätze im Loadout | 5 | 3 | 2 | 1 |

- Bahn 4000 lang und 1400 breit, ganz im Bild.
- Start 72, Einkommen 2 je Sekunde, durchgehend.
- Arbeiter: höchstens 6, je 36, bringt 0,5 je Sekunde. Level 2 / 3 / 4 kostet 70 / 180 / 420 und verdoppelt jeweils.
- MG-Nest, Panzerabwehr, Mörser auf dem eigenen Haus: je 60, nicht zerstörbar.
- Haupthaus 36.000 Lebenspunkte. Abbestellen gibt 30 % zurück.
- Keine Grenze für Bestellungen und Einheiten; nur die Preise begrenzen.
- Vergleich: In Endless Spawn begrenzt eine Zahl von Bestellplätzen die Armee und eine Einheit läuft nach 160 Sekunden ab.

## Neue Regeln (nur Testsystem, gegen Computer und zu zweit)
- Bahn 8000 statt 4000.
- Lieferung alle 15 Sekunden statt 20, die erste bei 0:15.
- Ein Drittel mehr Geld je Sekunde (Grundeinkommen und Arbeiter).
- Die Kamera folgt der Front. Ziehen, A/D oder die Pfeiltasten schieben, Mausrad oder zwei Finger zoomen, F folgt wieder, V zeigt die ganze Bahn. Die Leiste oben zeigt beide Häuser, alle Einheiten und den Bildausschnitt; ein Klick dorthin springt.

## Brandgraben
Je Seite ein Tank mit Graben quer über die Bahn, in der eigenen Hälfte (Seite gegen Seite gespiegelt). Die Seite zündet ihn mit dem Knopf über dem Tank oder der Taste G. Er brennt 4 s und trifft alle halbe Sekunde jede gegnerische Bodeneinheit im Streifen mit 45 Schaden; Luft, Häuser und Dachwaffen bleiben unberührt, eigene Einheiten auch. Das erste Mal ab 1:00, danach ist er 75 s nach dem Zünden wieder bereit.

## Computerstärke
In der Kartenwahl: leicht (Computer verdient 30 % weniger und zündet seinen Graben nicht), mittel (gleich), schwer (verdient 30 % mehr).

## Spielertext
- Deutsch: Eine Bahn, zwei Häuser: bestelle Einheiten und reiße das gegnerische Haus ab.
- Englisch: One lane, two houses: order units and tear the other one down.

## Ablauf
1. Karten wählen (5 / 3 / 2 / 1 Einheiten je Stufe, Stufen als Reiter, Gewählte oben) und Computerstärke.
2. Die Bestellung geht alle 20 Sekunden los, die erste bei 0:20, verteilt über neun Spuren.
3. Geld ausgeben für Einheiten, Arbeiter, Arbeiter-Level, Dachwaffen oder die nächste Stufe.
4. Ein Arbeiter-Level ist höchstens so hoch wie die freigeschaltete Stufe.
5. Bedienung: Klick bestellt eine, „−“ oder Rechtsklick nimmt eine zurück (30 % zurück). Umschalt nimmt oder bestellt 5 (so viele, wie das Geld reicht). Die Tasten 1–9, 0 und ß (englisch -) bestellen die Karten der Reihe nach, mit Alt nehmen sie zurück. Gedrückt gehaltene Maustaste oder Taste wiederholt. „?“ zeigt die Regeln.
6. Oben zeigt ein Balken, wo die Front steht; über den Häusern steht „Du“ und „Computer“.

## Sieg
Wer das gegnerische Haupthaus zerstört, gewinnt. Ab 12:00 verlieren beide Häuser 1 % Lebenspunkte je Sekunde, spätestens gegen 13:40 ist das Spiel vorbei. Fallen beide im selben Augenblick und steht keines besser da, ist es unentschieden. Am Ende: Nochmal, Karten ändern, Hauptmenü.

## Gehört nicht dazu
Gegnersuche und Rangliste (geplant), 2 gegen 2, Loadout-Vorlagen außer „Standard“. Gegen Menschen geht es per Einladungslink, ungewertet, nur auf dem Testsystem (Plan: docs/packages/tauziehen-pvp.md).

## Entscheidungen
- Vom Menschen: eigener vierter Modus, Takt von 20 Sekunden, Stufen selbst freikaufen, Loadout 5 / 3 / 2 / 1, Geld durchgehend, keine Grenze, Steuerung nur über Preise, Stufe 4 sehr teuer, Arbeiter einzeln hochlevelbar, 30 % beim Abbestellen, längeres Feld, höhere Stufen teurer, etwas auf dem Feld zum Bedienen.
- Von der KI gewählt (vorläufig): alle Zahlen oben, die neun Spuren, das Ende durch Lebensverlust ab 12:00, höchstes Arbeiter-Level gleich freigeschaltete Stufe, der Brandgraben, die Computerstärken.
- Offen: Große Armeen sind auf Rechenzeit und Bildrate nicht gemessen.
