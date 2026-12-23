# DARIA-2, Tomahawk-Werfer von Terra Firma (im Spiel seit V631, Testsystem)

Auftrag: Bene, 22.12.2026. Vorgabe: Tier III, Terra Firma, Tomahawk-System, Name DARIA-2 (erst „Daria II“). Alle Zahlen unten sind **von der KI gewählt**, bis Bene sie bestätigt. Modell `public/model-daria.js`, Ansicht `/daria-view.html`.

## Zweck
Terra Firma kann heute nichts angreifen, was weiter als 1375 entfernt steht (Scharfschütze). DARIA-2 schaltet einzelne wertvolle Ziele aus der Ferne aus: vier gelenkte Marschflugkörper nacheinander, jeder folgt seinem Ziel. Die K2-Volga verwüstet eine Fläche, DARIA-2 trifft einen Punkt.

Ablauf: Ziel in Reichweite, anhalten, vier Stützen ausfahren, Rohre in 2,5 s auf 45° stellen, vier Raketen im Abstand von 1,5 s, danach 14 s nachladen.

## Werte

| | DARIA-2 | Babushka (III) | Kampfpanzer (III) | K2-Volga (IV) | Artillerie |
|---|---|---|---|---|---|
| Preis | 650.000 $ + 60 Chips | 600.000 $ | 530.000 $ + 40 Chips | 1.200.000 $ + 100 Chips | 400.000 $ |
| Leben | 800 | 800 | 1200 | 900 | 750 |
| Reichweite | 750 bis 1700 | bis 1550 | bis 1000 | 750 bis 2100 | 750 bis 1750 |
| Schaden | 4 × 500 (V661) | 16 × 50, gestreut | 400 alle 3,5 s | 1000 alle 20 s | 120 alle 5,33 s |
| Umkreis | 50 (voll bis 20, Rand 40 %) | 100 | klein | 600 | 250 |
| Tempo | 50 | 70 | 70 | 40 | steht |

Stand V631: Öl **8/s** (seit V606 der doppelte Verbrauch der Fahrzeuge von Terra Firma; ersetzt die 4/s unten), eigene Sicht 1200.

Dazu: Panzerung 10 und Durchschlag 10 wie jede Tier-III-Einheit, Öl 4/s, Boden- und Luftziele (seit V604), Flug 2100/s (auf volle Reichweite 0,8 s), 5 Bestellplätze.

Die Chips wiegen schwerer als der Preis: Die Chipfabrik von Terra Firma liefert nur die Hälfte (`MODS.aegis.chipMul` 0,5 in `public/factions.js`).

### Probekämpfe
Gerechnet mit dem Duell-Simulator in einer Kopie des Spiels, freies Feld ohne Häuser. Das Spiel selbst ist unverändert. „Rest“ ist der überlebende Wert des Siegers.

| Terra Firma | Gegner | Abstand | Siege | Rest |
|---|---|---|---|---|
| 4 DARIA-2 | 4 Babushka | 2500 | 8 : 0 | 63 % |
| 4 DARIA-2 | 11 Tigr | 2500 | 8 : 0 | 96 % |
| 4 DARIA-2 | 4 Artillerie + 2 PaK | 2500 | 8 : 0 | 69 % |
| 2 DARIA-2 + 5 Kampfpanzer | 4 Lobster | 2500 | 8 : 0 | 56 % |
| 2 DARIA-2 + 5 Kampfpanzer | 8 Matador | 2500 | 4 : 2 | 21 % gegen 5 % im Mittel |
| 4 DARIA-2 | 5 Zar | 2500 | 1 : 5 | 6 % gegen 22 % im Mittel |
| 2 DARIA-2 + 5 Kampfpanzer | 8 Zar | 2500 | 0 : 6 | 24 % |
| 4 DARIA-2 | 5 Zar | 700 | 0 : 8 | 83 % |
| 4 DARIA-2 | 2 K2-Volga | 2800 | 0 : 8 | 100 % |
| 4 DARIA-2 | 3 Vostok-7 | 2500 | 0 : 8 | 100 % |
| 2 DARIA-2 + 24 Sturmsoldaten | 80 Hoodlums | 2500 | 0 : 5, 3 offen | 30 % gegen 3 % im Mittel |

Folgerung: Im offenen Panzerkampf ist dasselbe Geld in Kampfpanzern besser angelegt. DARIA-2 lohnt sich gegen Stellungen, Raketenwerfer und leichte Fahrzeuge. Nicht geprüft: Kämpfe zwischen Häusern, ganze Partien, echte Spieler.

## Spielertext
- **DE:** Mobiler Werfer für vier Tomahawk-Raketen. Hält an, richtet die Rohre auf und trifft einzelne Ziele am Boden und in der Luft auf große Entfernung. Wehrlos unter 750 und beim Nachladen.
- **EN:** Mobile launcher for four Tomahawk missiles. Stops, raises its tubes and hits single targets on the ground and in the air at long range. Defenceless below 750 and while reloading.

## Stark und schwach gegen
- **Stark gegen:** Babushka, Artillerie und Panzerabwehr, Jeeps, einzelne schwere Fahrzeuge vor der eigenen Panzerlinie.
- **Schwach gegen:** K2-Volga (reicht 400 weiter), alles, was näher als 750 kommt, billige Massen (eine Rakete auf einen Hoodlum mit 80 Leben ist verschwendet).

## Entscheidungen
**V604, von Bene nach dem ersten Testen (ersetzt die Werte oben):** Raketentempo verdreifacht (2100), 250 Schaden je Rakete, weniger Streuung, auch gegen Luftziele. Als Streuung hat die KI den Einschlag-Umkreis gelesen: 50 statt 100 (voll bis 20). Die Probekämpfe unten gelten für die alten Werte.

**Von Bene:** Name, Tier III, Fraktion, Tomahawk. Stand V602: „erstmal so einbauen, wie sie ist“, nur Einheiten-Wiki und Duell-Simulator; Werte werden nach dem Testen abgestimmt. Die drei Fragen unten sind dafür vorläufig mit A umgesetzt (von der KI gewählt).

**V631, Bene: kaufbar („daria kaufbar machen und pushen“).** Das Spiel läuft weiter mit den Antworten A auf die drei Fragen; die hat die KI gewählt, Bene hat sie noch nicht beantwortet.

**Offen, drei Fragen.** Du kannst Vorschläge mischen oder etwas Eigenes schreiben, dann unter Sonstiges.

**1. Wie wird die große Reichweite bezahlt?** Mit 1700 schießt DARIA-2 weiter als jede andere Tier-III-Einheit (Babushka 1550). Ihre eigene Sicht reicht nach der heutigen Formel sogar 2400 weit (`revealRadius` in `public/sim.js`).
- **A, empfohlen: Sie braucht Aufklärer.** Eigene Sicht nur 1200 (Wert `look`). Weiter schießt sie nur, wenn eine andere eigene Einheit das Ziel sieht. Preis: ohne Begleitung schwächer. Risiko: mit GNSS-Lizenz fällt die Einschränkung weg.
- **B: Kürzer schießen.** Reichweite 1450, unter der Babushka. Preis: weniger Tomahawk-Gefühl. Risiko: kaum noch ein Unterschied zum Raketenwerfer von Krasny.
- **C: Höchstens zwei gleichzeitig.** Preis: eine neue Sonderregel. Risiko: im 2 gegen 2 stehen trotzdem vier auf dem Feld.

**2. Kann man die Rakete abwehren?** Heute lässt sich keine Rakete im Spiel abschießen.
- **A, empfohlen: Nein, aber man kann den Werfer stoppen.** Fällt er, bleiben die restlichen Raketen in den Rohren. Preis: keiner, das ist vorhandene Logik. Risiko: Wer keine Luft und keine Volga hat, muss durchbrechen.
- **B: Flugabwehr schießt sie ab.** Einheiten, die Luftziele treffen, holen Raketen herunter. Preis: neue Regel, die auch Volga und Babushka betreffen müsste. Risiko: großer Eingriff ins Gleichgewicht.
- **C: Ausweichen.** Die Rakete fliegt zu dem Ort, an dem das Ziel beim Abschuss stand. Preis: trifft fahrende Ziele kaum. Risiko: nur noch gegen Stellungen brauchbar.

**3. Worauf schießt sie zuerst?** Heute nimmt jede Einheit den nächsten Gegner; nur die Panzerabwehr zieht Fahrzeuge vor.
- **A, empfohlen: Fahrzeuge und Stellungen zuerst, Soldaten nur, wenn sonst nichts da ist.** Preis: eine weitere Ausnahme von der Zielregel. Risiko: Fußtruppen kommen leichter heran.
- **B: Nächster Gegner wie alle.** Preis: Raketen gehen an einzelne Soldaten verloren. Risiko: Mit 80 Hoodlums lässt sie sich leerschießen (Probekampf oben).
- **C: Nur Fahrzeuge und Stellungen, nie Soldaten** (wie der Javelin). Preis: gegen reine Infanterie nutzlos. Risiko: Fehlkauf gegen La Familia und Nunca Voltar.

## Abnahme des Modells
Angesehen in `/model-view.html?k=dar` neben K2-Volga und Mastodon, fahrend, aufgerichtet, mit 0 bis 4 Raketen und als Wrack: keine Fehler in der Konsole. Beweglich: Räder, Stützen, Rohrrahmen mit zwei Zylindern, vier Klappen. Die Probekämpfe liefen mit der Zielwahl „nächster Gegner“ (Frage 3, B) und voller Sicht.

**V653, Bene: Tier IV** („DARIA-2 in Tier IV verlegen“). 7 Bestellplätze, Panzerung 20, Durchschlag 20; ersetzt die Angaben zu Tier III oben.

**V661, von Bene (23.12.2026):** 500 Schaden je Rakete.
