# Paket: Tauziehen – das Wallwerk (Befestigungen am eigenen Haus aufrüsten)

## Problem, Absicht, Ziel
- **Problem:** Am Haus gibt es nur drei Dachwaffen zu je 60 $: früh fertig, danach keine Entscheidung mehr, und das Haus sieht immer gleich aus.
- **Absicht:** „Befestigungen auf dem Haus sollen richtig krass upgradebar sein“: sichtbar wachsende Festung, eine Richtungswahl, ein spektakuläres Ende, und ein Weg, sie zu knacken.
- **Ziel:** Auf dem Testsystem (`b.tug.v2`) vier Stufen in drei Richtungen mit Gegenmittel, deterministisch, innerhalb der Messlatte unten. Alle Zahlen sind Startwerte.

## Regeln
- Stufe 1 ist für alle gleich. **Mit Stufe 2 wählt man die Richtung**, fest für die Partie. Beide Seiten sehen Stufe und Richtung.
- Voraussetzung: vorige Stufe; Stufe 3 braucht Einheitenstufe 2, Stufe 4 Einheitenstufe 3. Bauzeit 8 s (Gerüst sichtbar), dann wirkt sie.
- „+Leben“ erhöht Höchstwert und Stand des Hauses um denselben Betrag (keine Vollheilung). Haus bisher 24.000.
- **Dachwaffen:** MG, PaK und Mörser bleiben (je 60 $, unverwundbar, vor oder nach dem Ausbau kaufbar). Das Wallwerk verstärkt, was steht, und auch später Gekauftes. Schaden × gilt je Waffe, nicht gestapelt.

| Stufe | Preis | Bollwerk (Panzerung) | Geschützkrone (Feuer) | Funkenwerk (Sonderbau) |
|---|---|---|---|---|
| 1 Sandsackkranz | 80 $ | +2.000 Leben; Dachwaffen Schaden ×1,2 | wie links | wie links |
| 2 | 200 $ | **Plattenmantel:** +4.000 Leben; repariert 20 Leben/s nach 5 s ohne Treffer | **Doppellafette:** fehlende Dachwaffen gratis; Schaden ×1,6 | **Störmast:** gegnerische Bodeneinheiten bis 900 vor dem Haus 25 % langsamer |
| 3 | 450 $ | **Turmschanze:** +6.000 Leben; Reparatur 50/s; 2 Schartentürme (je 40 Schaden/s, Reichweite 700) | **Feuerkanzel:** +1.500 Leben; Schaden ×2,2; Reichweite 1100 | **Lichtbogen:** +2.000 Leben; alle 6 s 100 Schaden an bis zu 5 Gegnern (auch Luft) bis 850; +1,5 $/s |
| 4 | 1.100 $ | **Eisenfeste:** +10.000 Leben; Knopf „Versiegeln“: 8 s nimmt das Haus keinen Schaden, alle 90 s | **Donnerkrone:** +2.000 Leben; alle 12 s Salve aus 3 Granaten auf den dichtesten Haufen bis 1400: je 250 Schaden, Radius 150 | **Gewitterspule:** +3.000 Leben; alle 8 s 220 Schaden an bis zu 12 Gegnern bis 1100, Fahrzeuge stehen 1,5 s |

Summe bis oben: 1.830 $ (teuerste Einzelkarte heute: 700 $). Ziele wählt `tug.js` nach Abstand, Gleichstand nach kleinster id; Haufen = Gegner mit den meisten Nachbarn im Radius 150. Kein Zufall.

## Gegenmittel: der Mauerbrecher
- Eigener Knopf außerhalb der 11 Karten; **frei, sobald das gegnerische Haus Stufe 2 hat** (kein allgemeiner Hausstürmer). 260 $, einmalig (keine Dauerbestellung), kommt mit der nächsten Lieferung, höchstens 2 lebend, Nachbestellung nach 30 s.
- Fahrzeug: 1.400 Leben, Tempo 45, **Reichweite 1200** (mehr als jede Dachwaffe, außer Salve 1400), schießt nur aufs Haus: 700 Schaden alle 5 s (140/s).
- Ein Treffer legt Dachwaffen, Türme und Sonderbau 2 s lahm (nicht verlängerbar, danach 3 s immun). Gegen „Versiegeln“ halber Schaden statt keiner.
- Schwäche: greift keine Einheiten an; jede Armee, Brandgraben und Sperrfeuer treffen ihn normal.
- Zwei Mauerbrecher brauchen gegen die volle Eisenfeste (46.000) rund 2:45 min ohne Reparatur: spürbar, aber nicht allein entscheidend.

## Aussehen je Stufe (Vorlage für die Grafik)
- **1:** Ein Kranz aus Sandsäcken mit Stahlpfosten und zwei Lampen läuft um die Dachkante.
- **Bollwerk 2:** Genietete Stahlplatten verkleiden alle Wände bis zur Dachkante, Fenster werden zu Schlitzen.
- **Bollwerk 3:** An den vorderen Ecken wachsen zwei eckige Schartentürme mit Mündungsfeuer über das Dach hinaus.
- **Bollwerk 4:** Eine doppelt so breite Stahlfestung mit Zinnen und Rammschräge, beim Versiegeln knallen Schotten herunter.
- **Geschützkrone 2:** Die Dachwaffen stehen auf drehbaren Podesten und tragen doppelte Rohre.
- **Geschützkrone 3:** Ein zweites Geschossdeck mit langen Rohren, Munitionsaufzug und Suchscheinwerfer sitzt auf dem Haus.
- **Geschützkrone 4:** Ein riesiger Drillingsturm überragt das Haus, ruckt bei jeder Salve zurück und wirft Hülsen.
- **Funkenwerk 2:** Ein hoher Gittermast sendet sichtbare Ringe über die Bahn.
- **Funkenwerk 3:** Zwei Kupferspulen am Mast laden sich blau auf und schlagen Blitze in einzelne Gegner.
- **Funkenwerk 4:** Eine turmhohe Spule mit kreisenden Ringen zieht Gewitterwolken an und verästelt Blitze über das halbe Feld.

## Bedienung und Netz
- Neben den Dachwaffen ein Knopf „Wallwerk“ mit Stufe, Preis, Bauzeit; Taste **B**. Bei Stufe 2 öffnen sich drei Karten (Klick oder J/K/L, Escape schließt).
- „Mauerbrecher“: Taste **N**, ausgegraut mit Grund. „Versiegeln“ (nur Eisenfeste): Taste **V**, Restzeit am Knopf.
- Befehle: `{type:'keep', dir?}` (`dir` = `wall`/`guns`/`spark`, nur beim Sprung auf 2), `{type:'breaker'}`, `{type:'seal'}`. Ohne `b.tug.v2` lehnt `tugCheck` alle ab. In `rtValid` **und** `rtEntry` eintragen (`dir` mit durchreichen) und in `TUG_ORDERS`.
- Ansagen für beide: „Gegner baut: Eisenfeste“. Der Computer nutzt Wallwerk, Mauerbrecher und Versiegeln.

## Dateien und Tests
- `tug-cards.js` (Tabelle `TUG.keep`, `TUG.breaker`), `tug.js` (Zustand `b.tug.keep[team] = {level, dir, at, seal, next, stun}`, Objekte ersetzen statt ändern; Effekte als eigene Treffer über `hits`), `tug-stats.js`, `rt.js`, `src/game-room.ts`, `tug-hud.js`, `tug-bot.js`, `tug-labels.js`, `tug.css`.
- `balance-tug.js` und `src/balance-tug.ts`: neue Schlüssel in `TUG_BUILD_KEYS` bzw. Einheitenliste, sonst wird der ganze Bericht abgelehnt.
- Ohne Änderung an `sim.js`: Reichweite und Schaden der Dachwaffen je Stufe als feste Varianten (Cache je Objekt); Störmast rechnet den Schritt aus der vorigen Position (wie P7); der Mauerbrecher hält per Klemme und schießt aus `tug.js`.
- Achtung: Der Mauerbrecher steht nicht in `TUG_TIER`; Preis für `lost` und Aufholgeld (P6) eigens führen, sonst `NaN`.
- Passt zu P6 bis P9: Sperrfeuer trifft weiter nie Haus und Dachaufbauten; Pumpwerk und Sammellinie bleiben vor dem Haus. Reichweiten nach Änderungen an der Bahnlänge erneut prüfen.
- Neu `test/tug-keep.test.ts`: Kauf und Sperren, Richtungswahl fest, jede Wirkung gespiegelt, Mauerbrecher (frei erst ab Stufe 2, Ziel, Lahmlegen), Versiegeln, ohne Schalter alles wie bisher; `tug-sync.test.ts` mit den drei Befehlen (0 abweichende Summen), `rt-tug-room.mjs` (erlaubte Befehle).

## Gebraucht in `tug-scene.js` und `tug-look-fx.js` (getrennt)
- `tug-scene.js`: liest `b.tug.keep` in `frame` und baut je Stufe/Richtung das Modell um das Haus (Gerüst während der Bauzeit, Einsturz mit dem Haus); `roof[team]` nachführen, damit Lebensbalken und Dachwaffen (`u.rz`, Podeste) auf der neuen Höhe sitzen; Modell des Mauerbrechers.
- `tug-look-fx.js`: Störringe, Blitze, Salve mit 1 s Zielring, Schottenknall/Schimmer beim Versiegeln, Einschlag und Funken beim Lahmlegen. Ereignisse aus `tug.js`: `keep`, `arc`, `salvo`, `seal`, `breach` (mit Team und Zielpunkten). Leistungsmodus beachten.

## Abnahme (400 Spiele Computer gegen Computer, `tools/tug-measure.mjs`, neuer Modus `keep`)
- Dauer im Median **6:00 bis 8:00**; wer bei 4:00 führt, gewinnt **höchstens 75 %**.
- Feste Strategien „Bollwerk/Geschützkrone/Funkenwerk so früh wie möglich“, „nie ausbauen“, „Mauerbrecher immer“: **keine über 55 %** gegen den Computer mittel.
- Jede Richtung wird in 25 bis 45 % der Ausbauten gewählt (Test mit zufälliger Wahl: Siegquote je 45 bis 55 %); Stufe 4 erreicht in 10 bis 35 % der Partien.
- Gleichlauf: 0 abweichende Summen. Im Browser: alle 10 Ansichten bei 1600×900, 1280×720 und hochkant unterscheidbar.
- Reißt eine Grenze: höchstens 3 Werte-Runden, zuerst Preise, dann Leben; offene Lücke mit Zahl hier festhalten.

## Annahmen (gelten bis Widerspruch)
- Richtungswechsel, Abriss und Rückgabe gibt es nicht. Verlängerung zieht prozentual ab und wirkt deshalb auch auf die Festung; Reparatur ist dann aus.
- Versiegeln ist der einzige neue aktive Knopf der Festung; alles andere wirkt von selbst.
- Ob die Zahlen die Messlatte halten, ist nicht gemessen. Größtes Risiko: längere Partien durch Leben und Reparatur.
- Alle Namen sind eigene und vorläufig.

## Stand 31.12.2026 (gebaut, nur `b.tug.v2`; Zahlen in `tug-cards.js` `TUG.keep`, `TUG.breaker`)
Angepasst an die lange Bahn (8000) und das Haus mit 100.000 Leben (bis 01.01.2027: 36.000):

| Wert | Entwurf | gebaut |
|---|---|---|
| Leben Stufe 1 | +2.000 | +8.300 |
| Bollwerk 2/3/4 | +4.000 / +6.000 / +10.000 | +16.700 / +25.000 / +41.700 |
| Reparatur 2 / ab 3 | 20 / 50 je s | 83 / 208 je s |
| Geschützkrone 3/4, Funkenwerk 3/4 | +1.500 / +2.000, +2.000 / +3.000 | +6.100 / +8.300, +8.300 / +12.500 |
| Funkenwerk ab 3: Geld | +1,5 $/s | +1,5 $/s vor dem Zahlfaktor (= 2 $/s) |
| Mauerbrecher Tempo / Schaden | 45 / 700 je 5 s | 110 / 2.800 je 5 s |
| Versiegeln, Taste | V | **M** (V ist belegt) |

Preise, Reichweiten (Türme 700, Bogen 850, Mast 900, Spule 1100, Salve 1400, Mauerbrecher 1200) und Zeiten wie im Entwurf.
Tasten: B Wallwerk, J/K/L Richtung, Esc schließt, N Mauerbrecher, M Versiegeln.
Code: Regeln in `public/tug-keep.js`; Zustand `b.tug.keep[team]` (in der Prüfsumme, `tools/tug-replay.mjs` rechnet ihn mit). Mauerbrecher nutzt Modell/Werte-Basis `plz`, Karte `brk`.

**Für die Grafik** (`tug-scene.js`, `tug-look-fx.js`): `b.tug.keep[team] {level, dir, done, seal, stun, aim}`; Ereignisse `keepdone {team, level, dir}`, `keeptower {team, tower, x, y}`, `keeparc {team, level, pts}`, `keepaim`/`keepsalvo {team, pts}` (1 s Abstand), `keepseal {team}`, `keepshot {team, id, x, y}`, `breach {team, x, y}`. Modelle je Stufe/Richtung, Gerüst, eigener Mauerbrecher, `roof[team]`/`u.rz`.

**Geprüft:** `test/tug-keep.test.ts` (13), Gesamtlauf (rot nur `changes-coverage`; `preload` nach `gen-preload` grün), Start bei 1600×900 ohne Konsolenfehler. **Offen:** Messlatte (keine Bot-Messungen, auf Wunsch), 1 gegen 1 mit zwei Browsern und Raum-Server, 1280×720 und hochkant.

01.01.2027: Haupthaus 100.000 statt 36.000 Leben (Inhaber: Spiel ging zu schnell), `TUG.v2.rules` 2; Festungs-Zuschläge, Reparatur und Mauerbrecher oben mit 100/36 hochgerechnet; Taktikschläge, Türme, Multiplikatoren und Preise unverändert.
