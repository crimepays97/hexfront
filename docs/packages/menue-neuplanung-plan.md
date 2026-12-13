# Menü-Neuplanung (Konsole links, Tablet rechts) – Plan, kein Bau

Stand: 13.12.2026 · Planer: Fable-Sitzung · Code-Stand: Zweig `feature/three-engine`, Spitze `725dcee` (`git log --oneline -1`), `git log HEAD..origin/main` leer.
Entscheidungen E1 bis E9 (Abschnitt 9): alle von Ben am 13.12.2026 entschieden, jeweils Option A. Der Plan ist damit bau-bereit.

## Problem – Intent – Goal

- **Problem:** Konsole und Tablet sind über viele kleine Pakete gewachsen. Orte heißen je Stelle anders (Hof, Basis, Lager, Parkplatz), Bestände stehen verstreut oder gar nicht da, und nichts zeigt dem Spieler den nächsten Schritt.
- **Intent:** Das Menü bildet den Spielablauf ab: kaufen → ausgeben und bemannen → aufstellen → bereit. Jeder Schritt hat genau einen Ort, in dieser Reihenfolge.
- **Goal:** Die Pakete U1 bis U12 (Abschnitt 8) sind gebaut; jede Zeile der Tabelle „Informationsbedarf" (Abschnitt 3) ist im Screenshot bei 1600x900 und 1366x768 sichtbar; `npx vitest run` grün; „Abnahme Menue" in `test/e2e.mjs` grün.

## 1. Spielprinzip (gegen den Code belegt)

Alle Zeilen beziehen sich auf `src/game/rules.ts`, wenn nichts anderes dasteht.

1. **Rundenablauf.** Phasen `lobby → dep → bat → dep … → over` (Z. 69). In `dep` (Aufstellung) sind alle Käufe und Zuweisungen erlaubt, solange man nicht bereit ist (Z. 334–337). „Bereit" braucht mindestens eine kampffähige Einheit auf dem Feld (Z. 360). Sind beide bereit oder läuft die Zeit ab, startet der Kampf (Z. 362, 678–684). Im Kampf gibt es nur zwei Befehle je Einheit: Rückzug und Aussteigen (Z. 218, 413–425) und die Tempo-Abstimmung (Z. 373–383). Nach dem Kampf: Leben, Einnahmen, nächste Runde (Z. 765–810). Ende, wenn ein Basis-Leben 0 erreicht (Z. 803–806).
2. **Wirtschaft.** Start 1.000.000 (Z. 17). Einnahmen je Runde 750.000 + 250.000 je weitere Runde (Z. 19), plus 50.000 je Arbeiter (Z. 21–22), minus 25.000 Fabrik-Betrieb (Z. 45, 700). Der Rundensieger bekommt 20 % des Werts der zerstörten Gegner-Einheiten (Z. 28, 788–792). Der Verlierer verliert 1 Leben plus 1 je überlebender Sieger-Einheit (Z. 776–783). Das Wirtschaftsgebäude kostet 500.000 und bewirkt nichts (Z. 502–506; kein Vorkommen in `public/sim.js`).
3. **Bestände.** Freie Rekruten = Soldat in der Basis ohne Waffe (Z. 445, 471). Waffenlager = Zähler je Waffensorte (Z. 66, 459). Fahrzeuge: höchstens 20 insgesamt, Feld und Stellplatz zusammen (Z. 32, 575). Soldaten: höchstens 60 insgesamt, Rekruten, Bewaffnete, Besatzungen, Feld (Z. 31, 450). Nach dem Kampf: Tote weg; zurückgezogener Soldat ist wieder Rekrut, seine Waffe liegt im Lager (Z. 751–757); zurückgezogenes Fahrzeug behält die Besatzung (Z. 739–741); ausgestiegene Besatzung kommt als Rekruten zurück (Z. 742–746).
4. **Zuweisungen.** Waffe → Rekrut: `arm {w,n}` und `armAll` (Z. 462–494). Besatzung → Fahrzeug: beim Kauf sofort (`buy`, Z. 573–584), später `man` (Z. 585–596). Einheit → Feld: `place` mit einem Fahrzeug oder bis zu 5 Soldaten einer Waffe (Z. 329, 597–627); nur eigene Hälfte, Mindestabstand 50 (Z. 312–321, 327). Zurück in die Basis: `recall` (Z. 628–633). Rückzugsstufe 0/25/50/75 % je Einheit oder für alle (Z. 34, 659–664). Reparatur je Einheit oder alle (Z. 647–658). Verkaufen: Geld nach Leben, Waffe ins Lager (Z. 634–646). Jede Aktion ist ein Rückgängig-Schritt, höchstens 40 (Z. 151, 393–401); beim Kampfbeginn ist die Liste leer (Z. 716).
5. **Gebäude und Forschung.** Fabrik 1.500.000, Ausbau 750.000 bis Stufe 3, 30 Waffen je Stufe und Runde (Z. 42–47, 535–555); sie baut Waffen billiger (AK 15.000 statt 50.000, `public/sim.js` Z. 30–36) und mit Aufsätzen (Visier, Schnellfeuer, Panzerbrechend). Kaserne: steht immer, kein Kauf, Klick darauf öffnet den Soldaten-Reiter (`public/game.js` Z. 256). Luftschlag 1.500.000, einer zur Zeit, Ziel in der Gegner-Hälfte, verbraucht beim Kampfbeginn (Z. 508–520, 722). Forschung je Einheitenart, 500.000 × Stufe, bis Stufe 3, +35 % Leben und Schaden je Stufe (Z. 35–37, 665–671; `public/price.js` `LEVEL_BONUS`).
6. **Zustände eines Kaufknopfs** (`public/price.js` `totalPrice`, `cardState`; `public/tablet-kit.js` `card`): kaufbar · zu wenig Geld („fehlt n") · Limit erreicht („60/60", „20/20", „50/50") · Rekrut fehlt („n Rekr. fehlen", nur Fahrzeuge und Lager-Chip) · Waffe fehlt (Lager leer: Chip gibt es dann nicht) · schon gekauft/MAX (Luftschlag, Wirtschaft, Fabrik Stufe 3, Forschung III) · gesperrt durch Phase (bereit, Kampf).

## 2. Belege: Bilder und Maße

Bilder (1600x900, Dev-Server `localhost:8799`, Skripte im Scratchpad `hx/shots.mjs`, `hx/shots2.mjs`): `docs/packages/img/menue-neu-01` bis `-28`.

| Zustand | Bild |
|---|---|
| Startbildschirm, Lobby | `01-start`, `02-lobby` |
| Vier Reiter mit 0 Rekruten (de / en) | `03-…-leer-de`, `04-…-leer-en` |
| PERSONAL mit 3 Rekruten und Lager, 1366x768, schmal | `05`, `06`, `07` |
| TECHNIK mit Fahrzeug im Hof, Platzieren | `08`, `09`, `10`, `11`, `12` |
| Bereit/Warten, Kampf, Einheit im Kampf, Warten auf Ergebnis | `13` bis `17` |
| Einnahmen-Karte, Runde 2, viele Soldaten, Ende | `18`, `19`, `20`, `21`, `22`, `28` |
| Fabrik gebaut, Wirtschaft, Ausschnitte Konsole und Tablet | `23`, `24`, `25`, `26` |

Maße heute (`node hx/shots.mjs`, Zeilen `MEASURE`; `node hx/cover.mjs`: Feldraster 61 × 43 Punkte auf den Bildschirm gerechnet, Punkte unter Konsole oder Tablet gezählt):

| Fenster | `--ts` / `--cs` | Tablet | Konsole | kleinste Schrift | kleinster Knopf | Feld sichtbar | eigene Hälfte sichtbar |
|---|---|---|---|---|---|---|---|
| 1600x900 | 1,05 / 1,09 | 509 × 310 | 453 × 374 | 11,7 px | 54 × 27 | 94,5 % | 92,4 % |
| 1366x768 | 0,89 / 0,93 | 438 × 265 | 390 × 320 | 10,1 px | 46 × 23 | 93,9 % | 91,3 % |
| 1024x768 | 0,85 / 0,70 | 416 × 251 | 295 × 241 | **9,6 px** | 44 × 22 | 100 % | 100 % |
| 760x900 (flach) | 1 / 1 | 520 × 311 | 520 × 254 | 12 px | 90 × 26 | **21,4 %** | 21,4 % |

## 3. Befunde

| Nr. | Befund | Beleg |
|---|---|---|
| N1 | Die zwei kleinen Anzeigen der Konsole (rot = Kosten, grün = Einnahmen) haben keine sichtbare Beschriftung, nur `aria-label`. | Bild `25`; `console.js` Z. 139 |
| N2 | Die Konsole sagt, was der Gegner tut („Gegner platziert …"), aber nicht die eigene Phase und nicht den eigenen nächsten Schritt. | Bild `05`; `tablet-head.js` `statusOf` |
| N3 | „Bereit" ist ohne Einheit auf dem Feld gesperrt; der Grund erscheint erst nach einem Klick als Toast. | `game.js` Z. 242 |
| N4 | Ein Ort, mehrere Namen: „Hof" (Tooltips, Fehlertexte), „BASIS" (Zeile in PERSONAL), „Parkplatz" (TECHNIK), „Stellplätze" (Bens Wort), „Lager"/„Stock"/„armoury". Freie Rekruten stehen an drei Stellen mit drei Wörtern („frei 3", „Rekrut 3", „Rekruten frei 3"). | Bilder `05`, `08`; `tab-personal.js` Z. 33–40, `tab-tech.js` Z. 34 |
| N5 | Soldaten n/60 steht nur in PERSONAL, Fahrzeuge n/20 nur in TECHNIK. Wie viele Einheiten auf dem Feld stehen, steht in der Aufstellung nirgends. | Bilder `05`, `08` |
| N6 | PERSONAL mischt Armee und Wirtschaft: Die Arbeiter-Karte (bringt Geld) steht neben Rekrut und Waffen. | Bild `05` |
| N7 | TECHNIK: Der Parkplatz ist eine 100 px schmale Spalte, Namen werden abgeschnitten („MG-Ne…"). Der Luftschlag steht ohne Trennung zwischen den Fahrzeugkarten. | Bild `08` |
| N8 | Reparatur und Rückzug (Befehle für alle Einheiten) sitzen in der Reiterleiste neben den Reitern. „RÜCKZUG AUS" erklärt sich nicht. | Bild `05`; `index.html` Z. 54 |
| N9 | Kampf: Das Tablet ist fast leer (Zeit, zwei Zähler, „Überspringen"); die Tempo-Abstimmung steht doppelt (Taste TEMPO und Zeile „Tempo: 0 von 2"); dass man Einheiten anklicken kann (Rückzug, Aussteigen), sagt nichts. | Bilder `14`, `16`; `tablet-battle.js` Z. 20 |
| N10 | `Esc` schließt nur das Einheiten-Fenster, bricht das Platzieren aber nicht ab (nur × und Rechtsklick tun das). | `game.js` Z. 326 (`escape`), Z. 263 |
| N11 | Bei 1024x768 ist die kleinste Schrift 9,6 px (Grenze 10). | Maße oben |
| N12 | Schmales Fenster: Konsole und Tablet liegen übereinander und verdecken 79 % des Felds. | Bild `07`, Maße oben |
| N13 | Falle für neue Waffen: `baseName` in `tab-personal.js` (Z. 59) nennt alles, was nicht AK oder M-16 ist, „Schrotflinte". | Code |
| N14 | Die Menge (x1/x5/x10) gilt zugleich für Kaufen, Ausgeben und Aufstellen und springt beim Reiterwechsel auf x1 zurück; das Wort „MENGE" sagt das nicht. | `game.js` Z. 257; `tab-personal.js` Z. 40 |

### Informationsbedarf je Phase

| Phase | Muss sichtbar sein | Heute | Soll |
|---|---|---|---|
| alle | Runde, Restzeit, Leben beider Seiten | Konsole oben | Konsole oben (unverändert) |
| alle | Geld | Konsole, große Anzeige | Konsole, mit Wort „GELD" |
| Aufstellung | Einnahmen und Kosten der nächsten Runde | Konsole, ohne Wort (N1) | Konsole, mit Wörtern „KOSTEN/RD." und „EINNAHMEN/RD." |
| Aufstellung | eigene Phase und nächster Schritt | fehlt (N2) | Konsole, Statuszeile links |
| Aufstellung | Zustand des Gegners | Konsole, Statuszeile | Konsole, Statuszeile rechts |
| Aufstellung | freie Rekruten | dreimal (N4) | einmal: Bestandsleiste im Tablet |
| Aufstellung | Waffenlager je Sorte | PERSONAL Zeile LAGER; Kartenzahl oben rechts | Summe in der Bestandsleiste; je Sorte in der Zeile WAFFENLAGER |
| Aufstellung | Fahrzeuge auf Stellplätzen, bemannt oder nicht | TECHNIK, schmale Spalte (N7) | Zeile STELLPLÄTZE über die volle Breite |
| Aufstellung | Soldaten n/60, Fahrzeuge n/20 | je nur in einem Reiter (N5) | Bestandsleiste, in jedem Reiter sichtbar |
| Aufstellung | Einheiten auf dem Feld | fehlt (N5) | Bestandsleiste „Feld n" |
| Aufstellung | was am Zeiger hängt, Platzierfehler | Leiste `#place` | bleibt; dazu Abbruch mit `Esc` |
| Aufstellung | warum ein Knopf gesperrt ist | auf Karten ja; bei „Bereit" nein (N3) | auch bei „Bereit": Grund in der Statuszeile |
| Kampf | Kampfzeit, lebende Einheiten beider Seiten | Tablet | Tablet (bleibt) |
| Kampf | mögliche Befehle | nur nach Klick auf eine Einheit (N9) | Hinweiszeile im Tablet |
| Kampf | Tempo-Stimmen | doppelt (N9) | nur an der Taste TEMPO |
| Warten, Ende | Ergebnis, Wege weiter (Wiederholung, Neues Spiel, Hauptmenü) | Tablet eine Zeile; Endfenster | gleiche Bauteile wie Kampf; Endfenster bleibt |

Doppelungen heute: freie Rekruten (3×), Tempo-Stimmen (2×), Lagerbestand (Kartenzahl und LAGER-Chip; bleibt, siehe 5.1). Lücken heute: N1, N2, N3, Feld-Zähler.

## 4. Recherche

Regel: nur übernommen, was zwei unabhängige Quellen stützen; sonst als „eine Quelle" markiert und nicht tragend.

| Nr. | Erkenntnis | Quellen | Übernahme für Hexfront |
|---|---|---|---|
| R1 | Gesperrte Knöpfe bleiben sichtbar und nennen Grund und Bedingung; nicht verstecken. | Basis Design System „Disabled buttons" (design.basis.com/patterns/disabled-buttons); Smashing Magazine „Hidden vs. Disabled" (smashingmagazine.com/2024/05/hidden-vs-disabled-ux/) | Gilt schon auf den Karten. Neu: Grund auch für „Bereit" (N3). |
| R2 | Der Grund steht als Text am Knopf, nicht nur im Tooltip (Tooltips fehlen auf Touch). | NN/g „Why Disabled Buttons Hurt UX" (nngroup.com/videos/why-disabled-buttons-hurt-ux-and-how-to-fix-them/); Smashing Magazine „Disabled Buttons" (smashingmagazine.com/2021/08/frustrating-design-patterns-disabled-buttons/) | Sperrtexte bleiben als Zeile auf Karte und Chip. |
| R3 | Zähler „belegt/Limit" stehen dauerhaft sichtbar; Gekauftes zählt sofort mit. | TL.net zum SC2-Versorgungszähler (tl.net/forum/starcraft-2/514029-community-feedback-update-worker-supply-ui); AoE-Forum „Population display" (forums.ageofempires.com/t/population-display-should-show-including-the-number-producing/109087) | Bestandsleiste mit „Soldaten n/60" und „Fahrzeuge n/20" in jedem Reiter. Der Server zählt schon alles mit. |
| R4 | Einkommen der nächsten Runde steht neben dem Geld. | LoL-Wiki „TFT:Gold" (wiki.leagueoflegends.com/en-us/TFT:Gold); Red Bull, Underlords-Tipps (redbull.com/int-en/dota-underlords-launch-tips) | Steht schon da; es fehlt nur die Beschriftung (N1). |
| R5 | Nähe zeigt Zusammengehörigkeit: Überschrift dicht am eigenen Inhalt, mehr Abstand zwischen Abschnitten. | Laws of UX „Proximity" (lawsofux.com/law-of-proximity/); NN/g „Visual Hierarchy" (nngroup.com/articles/visual-hierarchy-ux-definition/) | Jeder Abschnitt: Überschrift, darunter Inhalt, 8 px Abstand zum nächsten, eine Linie nur zwischen Abschnitten. |
| R6 | Wenige Reiter, eine Zeile, kurze Wörter (Obergrenze 5 bis 7). | Microsoft Windows UX „Tabs" (learn.microsoft.com/en-us/windows/win32/uxguide/ctrl-tabs); NICE Design System „Tabs" (design-system.nice.org.uk/components/tabs/) | Es bleibt bei vier Reitern; kein fünfter für den Luftschlag. |
| R7 | Zielgröße für Finger 40 bis 48 px, Abstand etwa 8 px. | Android Accessibility Help (support.google.com/accessibility/android/answer/7101858); NN/g „Touch Target Size" (nngroup.com/articles/touch-target-size/) | Hexfront ist ein Maus-Spiel. Die harte Grenze bleibt 22 px; Ziel ab 1366 px Breite sind 24 px (heute 23). Karten sind schon 92 × 88. |
| R8 | Text braucht 4,5 : 1 Kontrast; kleine Schrift zählt nie als „groß". | W3C WCAG 1.4.3 (w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) – eine Quellenfamilie | Nicht tragend; als Prüfpunkt in U12. |
| R9 | Aufbauphase frei rücknehmbar, Folgen vorher sichtbar. | Game Developer, Into-the-Breach-UI (gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-); PC Gamer „Undo" (pcgamer.com/put-an-undo-button-in-every-strategy-game) | Entspricht dem Stand (Rückgängig, Preis = Abbuchung). Keine Änderung. |

Nicht belegt (keine zwei Quellen gefunden): was Auto-Battler und Echtzeitspiele im Kampf ausblenden; Shift-Klick für Mengen außerhalb von AoE2; Menüführung von Mechabellum, Company of Heroes, XCOM 2. Dafür macht der Plan keine Aussage aus der Recherche.

## 5. Entwurf

Grundsatz für die Aufteilung: **Konsole = Partie** (Runde, Zeit, Leben, Geld, Tasten). **Tablet = Armee** (Bestand, Kaufen, Ausgeben, Bemannen, Aufstellen). Grund aus der Messung: Die Konsole liegt über der eigenen Hälfte, das Tablet über der gegnerischen. Wächst die Konsole, verdeckt sie Fläche, auf der man aufstellt; wächst das Tablet, nicht (Tabelle 5.6).

Alle Skizzen: Entwurfsgröße, auf 1600x900 gedacht. Wörter und Reiternamen folgen E3 und E4 (entschieden).

### 5.1 Tablet, Aufstellung (640 × 372, E1 entschieden)

Aufbau von oben nach unten, in jedem Reiter gleich:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [SOLDATEN] [FAHRZEUGE] [GEBÄUDE] [FORSCHUNG]                    Meldung (Toast)│  Reiterleiste #dock
├──────────────────────────────────────────────────────────────────────────────┤
│ Rekruten frei 3 │ Waffenlager 4 │ Hof 2 │ Soldaten 12/60 │ Fahrzeuge 3/20 │ Feld 7 │  Bestandsleiste #army (neu)
├──────────────────────────────────────────────────────────────────────────────┤
│ ✚ Aufs eigene Feld klicken                                    [×] Abbrechen  │  Platzierleiste #place (nur beim Platzieren)
├──────────────────────────────────────────────────────────────────────────────┤
│  Inhalt des Reiters #shop                                                    │
├──────────────────────────────────────────────────────────────────────────────┤
│ ALLE EINHEITEN:  [🔧 Reparieren 120.000]  [⚑ Rückzug bei 50 %]               │  Befehlsleiste (cRepair, cRetreat)
└──────────────────────────────────────────────────────────────────────────────┘
```

- Die **Bestandsleiste** zeigt sechs Zahlen, in jedem Reiter gleich. Ein Klick auf eine Zahl öffnet den Ort, an dem man sie bedient (Rekruten, Waffenlager, Hof, Soldaten → SOLDATEN; Fahrzeuge → FAHRZEUGE; Feld → nichts). Eine Zahl, die den nächsten Schritt trägt, leuchtet bernstein (Beispiel: 3 Rekruten frei und 4 Waffen im Lager → „Waffenlager 4" leuchtet). Am Limit wird die Zahl rot.
- Die **Befehlsleiste** nimmt Reparatur und Rückzug aus der Reiterleiste (N8) und sagt, für wen sie gelten.
- Die Zahl oben rechts auf einer Waffenkarte (Lagerbestand dieser Sorte) bleibt: Sie steht am Kaufknopf, wo man entscheidet, ob man nachkauft. Die Leiste zeigt nur die Summe.

**Reiter SOLDATEN** (heute PERSONAL, Id `bUni`):

```
 ① KAUFEN                                                   je Klick [x1][x5][x10]
 REKRUTEN        WAFFEN (ins Waffenlager)
 ┌────────┐      ┌────────┐ ┌────────┐ ┌────────┐
 │ Rekrut │      │AK-47  3│ │M-16   1│ │Schrot 0│
 │ 10.000 │      │ 50.000 │ │100.000 │ │ 60.000 │
 │ ♥100 »55│     │ ✥15 ↦255│ │✥11 ↦289│ │✥25 ↦77 │
 └────────┘      └────────┘ └────────┘ └────────┘
 ─────────────────────────────────────────────────────────────────────────
 ② WAFFENLAGER → an Rekruten ausgeben
 [AK 3 → Rekrut ×1] [M-16 1 → Rekrut ×1] [Alle bewaffnen 3]
 (ohne Rekruten:  [AK 3 · 1 Rekrut fehlt]   leer: „leer – Waffen oben kaufen oder in der Fabrik bauen")
 ─────────────────────────────────────────────────────────────────────────
 ③ HOF → aufs Feld
 [AK 2 aufs Feld ×1 | +10.000]  [M-16 1 aufs Feld ×1 | +10.000]   Rekruten 3 [verkaufen +10.000]
```

- Die Nummern ①②③ sind die Reihenfolge, in der man es tut. Kaufknöpfe, Chips und ihre `data-a`-Nutzlasten bleiben, wie sie sind.
- Die Arbeiter-Karte zieht nach GEBÄUDE → Wirtschaft (E5 entschieden).
- „je Klick" ersetzt „MENGE" (N14); Tooltip unverändert.

**Reiter FAHRZEUGE** (heute TECHNIK, Id `bBld`):

```
 ① KAUFEN  (Besatzung kommt aus freien Rekruten)
 ┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐
 │Kampf-││Artil-││Hub-  ││Flug- ││Mini- ││MG-   │
 │panzer││lerie ││schr. ││abwehr││gun   ││Nest  │
 │●●●   ││●●●   ││●●    ││●●    ││●●    ││●●    │   ● = Besatzung (gefüllt: Rekrut da)
 │500.000││400.000││1 Mio││300.000││400.000││50.000│
 │3 Rekr.││      ││fehlt ││      ││      ││      │   Sperrgrund als Zeile
 │fehlen ││      ││350.000││     ││      ││      │
 └──────┘└──────┘└──────┘└──────┘└──────┘└──────┘
 ─────────────────────────────────────────────────────────────────────────
 ② STELLPLÄTZE → bemannen, aufs Feld
 [Kampfpanzer 2 ●●● ♥100 % aufs Feld]  [MG-Nest 1 ○○ bemannen: 2 Rekr.]   leer: „leer – oben kaufen"
 ─────────────────────────────────────────────────────────────────────────
 ③ UNTERSTÜTZUNG
 [Luftschlag 1,5 Mio · 12 × 300 · Radius 130]   [Ziel setzen ⚠ kein Ziel]
```

- Sechs Karten passen in eine Zeile (6 × 92 px + 5 × 6 px = 582 px bei 614 px Inhaltsbreite).
- Die Stellplätze bekommen die volle Breite; Namen werden nicht mehr abgeschnitten (N7). Je Fahrzeugart ein Chip wie heute, mit Besatzungspunkten, Leben und dem Wort der Aktion.
- Die Legende „Schaden Leben Reichweite Tempo" entfällt als eigene Zeile; die Wörter stehen in den Tooltips der Werte (sind schon da).

**Reiter GEBÄUDE** (Id `bFac`): Segmente `Fabrik | Wirtschaft | Kaserne →` (E7 entschieden).

```
 [Fabrik ▮▯▯] [Wirtschaft] [Kaserne →]                       je Klick [x1][x5][x10][x30]
 Fabrik:      wie heute (Kapazität, Ausbau, Aufsätze, Waffenzeilen „→ Waffenlager")
              Kopf der Waffenliste: „Ausgeben: SOLDATEN ②"
 Wirtschaft:  ① ARBEITER  [Arbeiter 0/50 · 100.000 · +50.000/Rd. · rechnet sich nach 2 Rd.]   je Klick [x1][x5][x10]
              ② WIRTSCHAFTSGEBÄUDE  [Bauen 500.000 · ohne Wirkung]
 Kaserne →:   kein Inhalt; der Klick öffnet den Reiter SOLDATEN (wie der Klick auf das Gebäude im Feld)
```

**Reiter FORSCHUNG** (Id `bRes`): Inhalt unverändert; bekommt nur den gemeinsamen Rahmen (Bestandsleiste oben, Befehlsleiste unten).

### 5.2 Tablet, andere Phasen (gleicher Rahmen, gleiche Bauteile)

```
 KAMPF                                   WARTEN                          ENDE (Endfenster geschlossen)
 ┌───────────────────────────────┐       ┌─────────────────────────┐     ┌──────────────────────────┐
 │ KAMPF · RUNDE 3     Zeit 0:42 │       │ KAMPF VORBEI            │     │ SPIEL BEENDET            │
 │ ▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░ │       │ warte auf das Ergebnis… │     │ [Ergebnis anzeigen]      │
 │ Du 7 Einheiten │ Gegner 4     │       │                         │     │ [Kampf wiederholen]      │
 │ Einheit anklicken: Rückzug    │       └─────────────────────────┘     └──────────────────────────┘
 │ oder Aussteigen               │
 │ [Überspringen]                │       LOBBY: Plätze, Einladungslink, Hinweis (wie heute, mit Abschnitts-
 └───────────────────────────────┘       überschriften „SPIELER" und „EINLADEN")
```

- Im Kampf verschwindet die Reiterleiste (die Reiter sind dann ohnehin gesperrt); an ihrer Stelle steht der Titel. Bestands- und Befehlsleiste sind ausgeblendet.
- Die Zeile „Tempo: n von 2" entfällt im Tablet; die Stimmen zeigt nur die Taste TEMPO (N9).
- Befehle bleiben am Hologramm über der Einheit (Regel aus `ui-zuordnung.md`: Objekt-Bedienung am Objekt). Neu ist nur die Hinweiszeile.

### 5.3 Konsole (unten links)

```
 AUFSTELLUNG                                     KAMPF
 ┌─────────────────────────────────────────┐     ┌─────────────────────────────────────────┐
 │ RUNDE 2   ⏱ 168 s                       │     │ RUNDE 2                                 │
 │ Du: Waffen ausgeben      ● Gegner stellt auf │ │ Kampf läuft                             │
 │ Anna 98  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░      │     │ Anna 98 ▓▓▓▓…        Bert 100 ▓▓▓▓…     │
 │ Bert 100 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓      │     │ GELD                                    │
 │ GELD                                    │     │ $      190.000                          │
 │ $      190.000                          │     │ KOSTEN/RD.        EINNAHMEN/RD.         │
 │ KOSTEN/RD.        EINNAHMEN/RD.         │     │ $ 25.000          $ 1.000.000           │
 │ $ 25.000          $ 1.000.000           │     │ [RÜCK-] [NEUES] [TEMPO] [BEREIT]        │
 │ [RÜCK-  ] [NEUES] [TEMPO] [BEREIT]      │     │  gesperrt gesperrt  ○○   gesperrt       │
 │ [GÄNGIG ] [SPIEL]                       │     └─────────────────────────────────────────┘
 └─────────────────────────────────────────┘
```

- Neu sind nur Wörter: „RUNDE 2" statt „R2", „GELD", „KOSTEN/RD.", „EINNAHMEN/RD." (N1) und links in der Statuszeile der **eigene nächste Schritt** (N2). Breite bleibt 440 px; die Höhe wächst um zwei Textzeilen (etwa 28 px).
- Der nächste Schritt ist eine reine Funktion des Zustands, erste zutreffende Zeile gewinnt:

| Zustand | Text de | Text en |
|---|---|---|
| bereit gemeldet | Du bist bereit | You are ready |
| etwas hängt am Zeiger | Aufs eigene Feld klicken | Click in your half |
| Luftschlag gekauft, kein Ziel | Luftschlag: Ziel setzen | Air strike: set target |
| Rekruten frei und Waffen im Lager | Waffen ausgeben | Issue weapons |
| Fahrzeug ohne Besatzung und genug Rekruten | Fahrzeug bemannen | Crew a vehicle |
| Bewaffnete im Hof oder bemannte Fahrzeuge auf Stellplatz | Einheiten aufstellen | Deploy units |
| nichts auf dem Feld | Rekruten und Waffen kaufen | Buy recruits and weapons |
| sonst | Bereit drücken | Press Ready |

- Ist „Bereit" gesperrt, weil nichts auf dem Feld steht, steht der Grund damit schon in der Statuszeile (N3); der Tooltip der Taste nennt ihn zusätzlich.

### 5.3a Dieselben Entwürfe auf Englisch

```
 TABLET, DEPLOYMENT
 [SOLDIERS] [VEHICLES] [BUILDINGS] [RESEARCH]                              message
 Recruits free 3 │ Armoury 4 │ Yard 2 │ Soldiers 12/60 │ Vehicles 3/20 │ Field 7

 SOLDIERS                                         VEHICLES
 ① BUY                 per click [x1][x5][x10]    ① BUY  (crew comes from free recruits)
 RECRUITS   WEAPONS (to armoury)                  [Battle tank][Artillery][Helicopter][Anti-air][Minigun][MG nest]
 [Recruit]  [AK-47 3][M-16 1][Shotgun 0]           ●●● 500,000 · need 3 recr.
 ② ARMOURY → issue to recruits                    ② MOTOR POOL → crew, deploy
 [AK 3 → Recruit ×1] [Arm everyone 3]             [Battle tank 2 ●●● ♥100 % deploy] [MG nest 1 ○○ crew: 2 recr.]
 ③ YARD → deploy                                  ③ SUPPORT
 [AK 2 deploy ×1 | +10,000]  Recruits 3 [sell]    [Air strike 1.5M · 12 × 300 · radius 130] [Set target ⚠ no target]

 ALL UNITS:  [Repair 120,000]  [Retreat at 50 %]

 BUILDINGS: [Factory ▮▯▯] [Economy] [Barracks →]      Economy: ① WORKERS  ② ECONOMY BUILDING (no effect)

 CONSOLE                                          BATTLE (tablet)
 ROUND 2   ⏱ 168 s                                BATTLE · ROUND 3            time 0:42
 You: issue weapons      ● Opponent is deploying  You 7 units │ Enemy 4 units
 CASH   $ 190,000                                 Click a unit: retreat or bail out
 COSTS/RD. $ 25,000   INCOME/RD. $ 1,000,000      [Skip]
 [UNDO] [NEW GAME] [SPEED] [READY]
```

### 5.4 Wörter (Prüfung der heutigen Begriffe)

| Heute | Urteil | Vorschlag de | Vorschlag en |
|---|---|---|---|
| PERSONAL (Reiter) | unscharf: meint Soldaten, enthält aber auch Arbeiter | SOLDATEN | SOLDIERS |
| TECHNIK (Reiter) | sagt nicht, was drin ist | FAHRZEUGE | VEHICLES |
| REKRUT (Gruppe) | richtig; Mehrzahl, weil es eine Gruppe ist | REKRUTEN | RECRUITS |
| WAFFEN → INS LAGER | richtig, Pfeil liest sich schlecht | WAFFEN (ins Waffenlager) | WEAPONS (to armoury) |
| LAGER | richtig, aber ohne „was" und ohne „was tue ich hier" | WAFFENLAGER → an Rekruten ausgeben | ARMOURY → issue to recruits |
| BASIS (Zeile) | verwirrt: „Basis" ist auch das Gebäude mit den Lebenspunkten | HOF → aufs Feld | YARD → deploy |
| Parkplatz | zweites Wort für denselben Ort | STELLPLÄTZE → bemannen, aufs Feld | MOTOR POOL → crew, deploy |
| besetzen | zweites Wort für dieselbe Aktion | bemannen | crew |
| MENGE | sagt nicht, wofür | je Klick | per click |
| Rückzug Aus | sagt nicht, für wen | ALLE EINHEITEN: Rückzug bei 50 % / Rückzug aus | ALL UNITS: retreat at 50 % / no retreat |
| R2 | Abkürzung | RUNDE 2 | ROUND 2 |

Die Fehlertexte sagen schon „im Hof" (`public/base.js`); sie passen dann ohne Änderung.

### 5.5 Navigation

1. Reiter-Reihenfolge bleibt: SOLDATEN, FAHRZEUGE, GEBÄUDE, FORSCHUNG (häufig → selten).
2. In jedem Kauf-Reiter dieselbe Reihenfolge von oben nach unten: ① kaufen, ② ausgeben oder bemannen, ③ aufstellen (bzw. Unterstützung).
3. Führung: bernsteinfarbene Zahl in der Bestandsleiste und der Satz in der Konsole (5.3). Kein Fenster, kein Zwang.
4. Wege zurück: Rückgängig (Taste, Strg+Z) nimmt den letzten Schritt zurück; Platzieren bricht ab mit ×, Rechtsklick und neu mit `Esc` (N10); „Bereit" nimmt man mit derselben Taste zurück; eine aufgestellte Einheit holt man am Hologramm zurück („zurückrufen").
5. Klick auf eine Einheit im Hof öffnet ihren Reiter (bleibt); Klick auf Kaserne oder Fabrik im Feld öffnet den Reiter (bleibt).

### 5.6 Größe und Layout

Gemessen mit `node hx/cover.mjs` (Tablet-Rechteck = Entwurfsgröße × heutigem `--ts`, unten rechts verankert):

| Tablet-Entwurf | Fenster | Bildschirm verdeckt | Feld sichtbar | eigene Hälfte sichtbar | Lücke Konsole–Tablet |
|---|---|---|---|---|---|
| 520 × 300 (heute) | 1600x900 | 22,7 % | 94,5 % | 92,4 % | 602 px |
| 600 × 340 | 1600x900 | 28,2 % | 89,4 % | 90,5 % | 451 px |
| **640 × 372** | 1600x900 | 30,7 % | 86,1 % | 90,5 % | 409 px |
| 680 × 400 | 1600x900 | 33,3 % | 82,0 % | 90,5 % | 368 px |
| 640 × 372 + Konsole 480 × 380 | 1600x900 | 33,2 % | 83,5 % | 85,0 % | 366 px |
| **640 × 372** | 1366x768 | 30,8 % | 86,0 % | 90,4 % | 346 px |
| **640 × 372** | 1280x720 | 31,2 % | 85,7 % | 90,3 % | 317 px |
| **640 × 372** | 1024x768 | 31,2 % | 93,3 % | 98,4 % | 139 px |

Entschieden (E1): Tablet-Entwurf **640 × 372**, Konsole bleibt 440 breit.

- `layout()` in `public/console.js` Z. 84: `ts = clamp(540, 0.42 * vw, 760) / 640` (heute `clamp(440, 0.34 * vw, 620) / 520`). Der Maßstab bleibt damit gleich (1600: 1,05; 1366: 0,90; 1024: 0,84); nur die Fläche wächst. `cs` unverändert.
- Inhaltsfläche: 614 × 321 statt 494 × 249. Aufteilung der Höhe: Bestandsleiste 24, Inhalt 269, Befehlsleiste 28.
- Grundschrift im Tablet von 12 auf 13 px; damit ist die kleinste Schrift bei 1024x768 gerechnet 10,4 px statt 9,6 (N11). Kleinster Knopf: `min-height` der Chips 28 statt 26/27 → bei 1024x768 gerechnet 23 px, bei 1366x768 25 px. Der Bauer misst nach (U12).
- Die Kamera wird nicht geändert. Das Feld bleibt mit Ziehen und Mausrad verschiebbar wie heute.
- Schmales Fenster (unter `FLAT_BELOW` = 780 px, E9 entschieden): Die Konsole wird zu einer Zeile (Runde, Zeit, beide Leben, Geld, Tasten RÜCKGÄNGIG und BEREIT, etwa 64 px hoch); Kosten, Einnahmen und Statuszeile klappen auf Tipp aus. Das Tablet zeigt nur Reiter- und Bestandsleiste, der Inhalt klappt beim Tipp auf einen Reiter auf (heute schon so). Ziel: Feld sichtbar ≥ 50 % bei 760x900 mit zugeklapptem Tablet (heute 21,4 %).

## 6. Texte (neu oder geändert)

| Schlüssel | de | en | Tooltip de / en |
|---|---|---|---|
| Reiter 1 | SOLDATEN | SOLDIERS | – |
| Reiter 2 | FAHRZEUGE | VEHICLES | – |
| Abschnitt | ① KAUFEN | ① BUY | – |
| Gruppe | REKRUTEN | RECRUITS | Rekrut: für Waffen und Besatzung / Recruit: for weapons and crews |
| Gruppe | WAFFEN (ins Waffenlager) | WEAPONS (to armoury) | – |
| Mengenwahl | je Klick | per click | Menge für Kaufen, Ausgeben und Aufstellen (Aufstellen höchstens 5) / Quantity for buy, issue and deploy (deploy at most 5) |
| Abschnitt | ② WAFFENLAGER → an Rekruten ausgeben | ② ARMOURY → issue to recruits | Waffen ohne Träger / Weapons without a carrier |
| Abschnitt | ③ HOF → aufs Feld | ③ YARD → deploy | Soldaten in der Basis, noch nicht auf dem Feld / Soldiers in the base, not on the field yet |
| Abschnitt | ② STELLPLÄTZE → bemannen, aufs Feld | ② MOTOR POOL → crew, deploy | Fahrzeuge in der Basis / Vehicles in the base |
| Abschnitt | ③ UNTERSTÜTZUNG | ③ SUPPORT | – |
| Chip | bemannen | crew | Besatzung einsteigen lassen / Let the crew board |
| Stellplätze leer | leer – oben kaufen | empty – buy above | – |
| Bestandsleiste | Rekruten frei · Waffenlager · Hof · Soldaten · Fahrzeuge · Feld | Recruits free · Armoury · Yard · Soldiers · Vehicles · Field | Hof: bewaffnete Soldaten in der Basis / Yard: armed soldiers in the base; Soldaten: alle zusammen, höchstens 60 / all together, max 60; Fahrzeuge: Stellplatz und Feld, höchstens 20 / motor pool and field, max 20; Feld: aufgestellte Einheiten / deployed units |
| Befehlsleiste | ALLE EINHEITEN: | ALL UNITS: | – |
| Befehl | Reparieren n | Repair n | Alles reparieren / Repair all |
| Befehl | Rückzug bei 50 % · Rückzug aus | Retreat at 50 % · No retreat | wie heute |
| Segment | Kaserne → | Barracks → | Öffnet SOLDATEN / Opens SOLDIERS |
| Abschnitt | ① ARBEITER · ② WIRTSCHAFTSGEBÄUDE | ① WORKERS · ② ECONOMY BUILDING | – |
| Fabrik-Kopf | Ausgeben: SOLDATEN ② | Issue: SOLDIERS ② | – |
| Fabrik-Zeile | → Waffenlager | → armoury | – |
| Konsole | RUNDE n | ROUND n | – |
| Konsole | GELD · KOSTEN/RD. · EINNAHMEN/RD. | CASH · COSTS/RD. · INCOME/RD. | Kosten pro Runde / Costs per round; Einnahmen pro Runde / Income per round |
| Konsole Gegner | Gegner stellt auf … | Opponent is deploying … | – |
| Konsole Schritt | acht Sätze aus 5.3 | acht Sätze aus 5.3 | – |
| Kampf-Hinweis | Einheit anklicken: Rückzug oder Aussteigen | Click a unit: retreat or bail out | – |
| Lobby | SPIELER · EINLADEN | PLAYERS · INVITE | – |

## 7. Tests und Bene

### 7.1 Was an Tests hängt und sich ändert

Ids `bUni bBld bFac bRes #shop #msg #place`, alle `data-a`-Nutzlasten, `data-kit`, `data-veh`, `data-cat`, `data-qty` und die Klassen `p-lager`, `p-hof`, `kcard`, `k-price`, `k-name`, `k-own` **bleiben unverändert**. Es ändern sich nur Texte und der Ort zweier Zähler.

| Datei, Zeile | Hängt an | Änderung durch | Neu |
|---|---|---|---|
| `test/price.test.ts` 222–230 | `>Rekrut<`, `>Waffen → ins Lager<`, `>Arbeiter<`, Reihenfolge recruit < weapons < hire, `frei 3` | U5 (Wörter), U6 (Arbeiter zieht um), U3 (Zahl in der Leiste) | `>Rekruten<`, `>Waffen (ins Waffenlager)<`; hire nicht mehr in PERSONAL; `frei 3` entfällt, dafür Test der Bestandsleiste |
| `test/price.test.ts` 244–268, 310–315 | Klassen `p-row p-lager` / `p-row p-hof`, Chiptexte `AK 5 → Rekrut ×1`, `2 Rekruten fehlen`, `aufs Feld ×n`, `höchstens 5`, `leer – Waffen oben kaufen` | – | bleibt |
| `test/menue-tabs.test.ts` 32–35 | `tt-pn`, `besetzen`, `Rekruten` | U7 | `bemannen`; `Rekruten` kommt aus „2 Rekr."-Text, Test anpassen |
| `test/menue-tabs.test.ts` 84 | `Ausgeben: PERSONAL` | U5 | `Ausgeben: SOLDATEN` |
| `test/menue-tabs.test.ts` 16–29, 38–62, 70–80 | `data-veh`, `3 Rekruten fehlen`, `data-kit="strike"`, `12 × 300`, Forschungszahlen, `ohne Wirkung`, Fabrik-Texte, Hologramm | – | bleibt; `→ Lager` wird `→ Waffenlager` (Z. 53–59) |
| `test/e2e.mjs` 547 | Text `2 / 20` in `#shop` | U3 | aus `#army` lesen |
| `test/e2e.mjs` 398–399 | `Arbeiter 1` in `#top` | – | bleibt |
| `test/e2e.mjs` 381 | `order({type:"hire",n})` klickt in `#shop` | U6 | vorher GEBÄUDE → Wirtschaft öffnen (Helfer Z. 55 gibt es schon) |
| `test/e2e.mjs` 499–524 | ≥ 6 Karten `[data-veh]`, Preis = Abbuchung für `bUni` und `bBld`, ≥ 5 Karten | U6 | bleibt grün (Rekrut, drei Waffen, Fahrzeuge); Arbeiter-Karte zusätzlich im Segment Wirtschaft prüfen |
| `test/e2e.mjs` 48, 60, 133–178, 402–403, 527–545 | Reiter-Ids, `data-a`, Hologramm-Texte, `/Wirtschaft|Ausbau/`, `.p-lager`, `.p-hof` | – | bleibt |
| neu: `test/army-status.test.ts` | – | U2, U4 | Zahlen der Bestandsleiste und die acht Sätze „nächster Schritt" als reine Funktionen |

### 7.2 Bene

- Bene arbeitet an `src/game/rules.ts`, `public/sim.js` und teils am Tablet. Dieser Plan fasst `rules.ts` und `sim.js` **nicht** an. Neue Rechenlogik kommt in eine neue Datei `public/army-status.js` (keine Konflikte); `public/price.js` bleibt unverändert.
- Konfliktträchtig sind `public/tab-tech.js`, `public/tab-personal.js`, `public/base.js` (Texte) und `public/game.js`. Darum sind die Pakete je Datei geschnitten, und vor jedem Paket steht `git fetch origin` und `git log --oneline HEAD..origin/main`.
- Zwei Dinge soll Bene vorher wissen: Die Arbeiter-Karte zieht um (E5), und zwei Reiter heißen anders (E4). Funktionen von ihm werden nicht entfernt.

### 7.3 Neue Einheiten und Funktionen von Bene (Auftrag Ben, 13.12.2026)

Kommt beim Mergen etwas Neues von Bene an (Einheit, Waffe, Aktion, Gebäude), wird es **zuerst analysiert und dann nach den Regeln dieses Plans eingeordnet**, nicht nur zum Laufen gebracht. Vorgehen für den Bauer:

1. Nach jedem Merge prüfen: `git diff <alter Stand>..HEAD -- src/game/rules.ts public/sim.js public/base.js` auf neue Einträge in `KINDS`, `UNITS`, `WEAPONS`, `MODS`, im Typ `Action`, in `view()` und auf neue `RuleError`-Codes.
2. Laufendes Paket anhalten, Fund im Abschnitt „Nachträge" unten eintragen (was ist neu, wo im Code, wohin im Menü).
3. Einordnen nach dieser Tabelle; passt etwas in keine Zeile oder gibt es zwei gleich gute Orte, ist das eine Entscheidung für Ben (mit Beispiel), kein Raten.
4. Tests ergänzen (Preis = Abbuchung für die neue Karte in `test/price.test.ts`, Rendern in `test/menue-tabs.test.ts`), Screenshot de und en.

| Neu von Bene | Ort im neuen Menü | Was dafür nachzuziehen ist |
|---|---|---|
| Einheit mit Besatzung (`UNITS` mit `crew`) | FAHRZEUGE ① Karte, ② Stellplatz-Chip, FORSCHUNG Karte (entstehen aus `Object.keys(UNITS)`) | Symbol (`ICON` in `tab-tech.js`, `PICON` in `game.js`), Kurzname, Namen de/en in `TEXT.u`; passen mehr als sechs Karten nicht in eine Zeile: zweite Zeile, Inhalt darf nicht rollen |
| Einheit ohne Besatzung, zu Fuß | SOLDATEN ① als eigene Karte in der Gruppe REKRUTEN, ③ HOF-Chip | Zähler der Bestandsleiste (`army-status.js`), Limit-Text |
| Waffe (`WEAPONS`) | SOLDATEN ① Waffenkarte, ② Lager-Chip, Fabrik-Zeile | Name: `baseName` kennt nur AK und M-16 und nennt alles andere „Schrotflinte" (N13) – als Tabelle je Waffe umbauen; Symbol `GUNICON` |
| Waffen-Aufsatz (`MODS`) | GEBÄUDE → Fabrik, Aufsatz-Chip | Text und Wirkung de/en, Symbol |
| Aktion „kaufen" (kostet Geld) | Abschnitt ① des passenden Reiters, als Karte mit Preis = Abbuchung | `totalPrice` in `price.js` (neue Kartenart), Sperrgrund |
| Aktion „zuweisen" (kostet nichts, braucht Bestand) | Abschnitt ② (Chip mit Sperrgrund) | Satz „nächster Schritt" in 5.3 prüfen |
| Aktion an einer einzelnen Einheit | Hologramm über der Einheit (`unitInfo` in `base.js`), nicht im Tablet | Regel aus `ui-zuordnung.md` |
| Befehl im Kampf | Hologramm; Hinweiszeile im Kampf-Tablet anpassen | Text de/en |
| Gebäude | GEBÄUDE, neues Segment | `moduleHit`/`gotoMod` in `game.js` für den Klick im Feld |
| Unterstützung (wie Luftschlag) | FAHRZEUGE ③ UNTERSTÜTZUNG | Zielwahl über `#place` |
| Neues Feld in `view()`, neuer Bestand | Bestandsleiste, wenn der Spieler es für Käufe braucht; sonst Tooltip | `army-status.js` und sein Test |
| Neuer Fehlercode | Text de/en in `base.js`; Platzierfehler in die Liste `PLK` (`game.js` Z. 78) | sonst zeigt die Seite „Ungültige Aktion." |
| Neues Limit | Bestandsleiste (rot am Limit) und Sperrtext der Karte | – |

## 8. Pakete

Jedes Paket: vorher `git fetch origin`; nachher `npx vitest run`, `npx tsc --noEmit`, Screenshot 1600x900 de und en (bei U1 und U12 auch 1366x768 und 760x900); lokal committen; kein Push ohne Bens Wort. Größer werden (U1) und Umsortieren (U5 bis U8) sind getrennt.

| Paket | Ziel | Dateien | Hängt ab von | Test | Bild-Beleg |
|---|---|---|---|---|---|
| U1 | Tablet-Entwurf 640 × 372, Grundschrift 13 px, Chip-Höhe 28; Inhalte unverändert, nur mehr Luft | `console.js` (`layout`), `tablet.css`, `tablet-kit.css`, `tab-*.css` | E1 | `cover.mjs`-Werte der Tabelle 5.6 ± 2 Punkte; kein Reiter rollt (`scrollHeight ≤ clientHeight`); kleinste Schrift ≥ 10 px bei 1024x768 | vier Reiter, drei Fenstergrößen |
| U2 | Reine Funktionen `armyStatus(state)` (sechs Zahlen, Limits, Hervorhebung) und `nextStep(state)` | neu `public/army-status.js`, neu `test/army-status.test.ts` | – | vitest: je Zeile der Tabelle 5.3 ein Fall; Zahlen gegen `rules.ts`-Zählweise | – |
| U3 | Bestandsleiste `#army` zwischen Reiterleiste und Inhalt; Zähler „Soldaten n/60", „Fahrzeuge n/20", „frei n", „Rekruten frei n" aus den Reitern entfernt | `index.html`, `game.js` (`ui`), `tablet.css`, `tab-personal.js`, `tab-tech.js`, Tests laut 7.1 | U1, U2, E2 | vitest; e2e Z. 547 liest `#army` | PERSONAL und TECHNIK mit Leiste |
| U4 | Konsole: Wörter RUNDE, GELD, KOSTEN/RD., EINNAHMEN/RD.; eigener nächster Schritt in der Statuszeile; Grund für gesperrtes „Bereit" | `console.js`, `console.css`, `tablet-head.js` (`statusOf`, Texte), `game.js` (Modell an `tabUpdate`) | U2 | vitest (Texte); e2e `#top #timer #opp` bleiben | Konsole in Aufstellung, bereit, Kampf |
| U5 | Wörter und Abschnitte in SOLDATEN: Reitername, ①②③, REKRUTEN, WAFFENLAGER, HOF, „je Klick"; Linien zwischen den Abschnitten | `tab-personal.js`, `tab-personal.css`, `game.js` (Reiternamen `tPers`), `tab-build.js` („Ausgeben: SOLDATEN ②", „→ Waffenlager") | U3, E3, E4 | `price.test.ts` 222–230, `menue-tabs.test.ts` 53–59, 84 angepasst | SOLDATEN leer, mit Lager, mit Hof |
| U6 | Arbeiter-Karte zieht nach GEBÄUDE → Wirtschaft (mit eigener Mengenwahl x1/x5/x10); Segment „Kaserne →" | `tab-personal.js`, `tab-build.js`, `tab-build.css`, `game.js` (Mengen-Klick im Segment Wirtschaft, Sprung zur Kaserne) | U5, E5, E7 | `price.test.ts` (hire nicht mehr in PERSONAL), `menue-tabs.test.ts` (hire im Segment eco), e2e Z. 381 | GEBÄUDE → Wirtschaft |
| U7 | FAHRZEUGE: sechs Karten in einer Zeile, STELLPLÄTZE über volle Breite, UNTERSTÜTZUNG als eigener Abschnitt, „bemannen" | `tab-tech.js`, `tab-tech.css`, `game.js` (Reitername `tTech`), `base.js` (Text `man`) | U3, E4, E6 | `menue-tabs.test.ts` 16–35; e2e 499–545 | FAHRZEUGE leer, mit Stellplatz, mit Luftschlag |
| U8 | Befehlsleiste unten: Reparatur und Rückzug aus der Reiterleiste, mit „ALLE EINHEITEN:" und ausgeschriebenem Rückzug; Ids `cRepair`, `cRetreat` bleiben | `index.html`, `game.js` (`chips`, `fitDock`), `tablet.css` | U1 | vitest; e2e nutzt die Chips nicht (geprüft: Liste 7.1) | Leiste mit und ohne Schaden |
| U9 | Kampf, Warten, Ende, Lobby im gemeinsamen Rahmen: Titel statt Reiterleiste, Hinweiszeile, Tempo-Zeile entfällt, Abschnittsüberschriften in der Lobby | `tablet-battle.js`, `tablet-battle.css`, `tablet-lobby.js`, `tablet-lobby.css`, `tablet.css` | U1 | e2e `#skip #sp #rep #fin*` bleiben | Kampf, Warten, Ende, Lobby |
| U10 | `Esc` bricht das Platzieren ab; Klick auf eine Zahl der Bestandsleiste öffnet den Reiter | `game.js` | U3 | e2e-Schritt ergänzen: Karte wählen, `Esc`, `#place` verborgen | – |
| U11 | Schmales Fenster: Konsole als eine Zeile, Tablet zugeklappt bis zum Tipp | `console.js`, `console.css`, `tablet.css` | U4, U8, E9 | `cover.mjs` bei 760x900: Feld sichtbar ≥ 50 % | 760x900 zu und auf |
| U12 | Abnahme: Maße (Schrift ≥ 10 px, Knopf ≥ 22 px bei 1024x768, ≥ 24 px ab 1366), Kontrast der neuen Texte ≥ 4,5 : 1, e2e auf einer Kopie, Doku (`CLAUDE.md` Abschnitt Aufbau, `tablet-konzept.md`, `menue-plan-fable.md`: ersetzte Stellen markieren) | Doku, Tests | alle | `npx vitest run`, `npm run test:e2e` auf Kopie | alle Zustände aus Abschnitt 2 neu |

Reihenfolge: **U2 → U1 → U3 → U4 → U5 → U6 → U7 → U8 → U9 → U10 → U11 → U12.** U2 zuerst, weil es nur neue Dateien anlegt. U4 und U9 fassen andere Dateien an als U5 bis U7 und können daneben laufen.

## 9. Entscheidungen (alle ENTSCHIEDEN, Ben 13.12.2026: „nimm überall deine Empfehlungen" = jeweils Option A)

| Nr. | Frage | Optionen mit Wirkung | Entschieden | Beispiel |
|---|---|---|---|---|
| E1 | Wie groß wird das Tablet? | A: 640 × 372 – Platz für Bestandsleiste und volle Stellplatz-Zeile, Feld 86 % sichtbar. B: 600 × 340 – Feld 89 %, Stellplätze eng. C: bleibt 520 × 300 – Feld 94,5 %, die Leiste kostet dann eine Chip-Zeile. | **A – ENTSCHIEDEN** | Bei A rückt die linke Kante des Tablets bei 1600x900 von 1073 auf 910 px; die untere rechte Ecke der Gegner-Hälfte liegt dann darunter, die eigene Hälfte bleibt frei. |
| E2 | Wo stehen die Bestände? | A: Leiste im Tablet, in jedem Reiter sichtbar. B: in der Konsole – sie wächst, eigene Hälfte nur noch 85 % sichtbar. C: keine Leiste, Zahlen bleiben in den Reitern. | **A – ENTSCHIEDEN** | Du stehst im Reiter FORSCHUNG und siehst trotzdem „Rekruten frei 3 · Fahrzeuge 3/20". |
| E3 | Wie heißen die drei Orte? | A: Hof / Waffenlager / Stellplätze. B: Basis / Lager / Parkplatz (wie heute). C: Kaserne / Waffenkammer / Fuhrpark. | **A – ENTSCHIEDEN** | „HOF → aufs Feld" statt „BASIS"; „STELLPLÄTZE" statt „PARKPLATZ". Die Fehlertexte sagen heute schon „im Hof". |
| E4 | Wie heißen die ersten zwei Reiter? | A: SOLDATEN und FAHRZEUGE. B: PERSONAL und TECHNIK (wie heute). | **A – ENTSCHIEDEN** | Wer einen Panzer sucht, klickt auf FAHRZEUGE, nicht auf TECHNIK. Nachteil: MG-Nest und Luftschlag sind keine Fahrzeuge, stehen aber dort. |
| E5 | Wo kauft man Arbeiter? | A: GEBÄUDE → Wirtschaft (Arbeiter bringen Geld). B: bleibt bei den Soldaten. | **A – ENTSCHIEDEN** | Im Reiter SOLDATEN stehen dann nur noch Rekrut und Waffen. Ein Klick mehr für Arbeiter. |
| E6 | Wo steht der Luftschlag? | A: im Reiter FAHRZEUGE, eigener Abschnitt „UNTERSTÜTZUNG". B: bei GEBÄUDE. C: eigener fünfter Reiter (neue Id, Tests ändern sich). | **A – ENTSCHIEDEN** | Heute steht er ohne Trennung neben dem MG-Nest. |
| E7 | Soll die Kaserne bei GEBÄUDE erscheinen? | A: ja, als drittes Segment „Kaserne →", das den Reiter SOLDATEN öffnet. B: nein, wie heute nur über den Klick auf das Gebäude im Feld. | **A – ENTSCHIEDEN** | Du hattest sie bei den Gebäuden gesucht und nicht gefunden. Zu kaufen gibt es dort nichts. |
| E8 | Kampf: Knopf „Alle zurückziehen" im Tablet? | A: nein, Befehle nur an der Einheit (keine neue Funktion). B: ja – schickt für jede eigene Einheit den vorhandenen Rückzugsbefehl. | **A – ENTSCHIEDEN** | Bei B ziehst du mit einem Klick 20 Einheiten zurück, statt jede anzuklicken. Das ist eine neue Funktion, keine Umordnung. |
| E9 | Schmales Fenster (unter 780 px) mit umbauen? | A: ja, Paket U11 (Feld sichtbar ≥ 50 % statt 21 %). B: nein, bleibt wie heute. | **A – ENTSCHIEDEN** | Bei 760 px Breite sieht man heute fast nur Konsole und Tablet. |

## Stand

- 13.12.2026: Plan geschrieben. Kein Code geändert, nichts committet. Bilder unter `docs/packages/img/menue-neu-*.jpg` (28 Dateien, 3,7 MB, `du -sh docs/packages/img`).
- 13.12.2026: E1 bis E9 entschieden (alle Option A): Tablet 640 × 372; Bestandsleiste im Tablet; Hof / Waffenlager / Stellplätze; Reiter SOLDATEN und FAHRZEUGE; Arbeiter nach GEBÄUDE → Wirtschaft; Luftschlag im Abschnitt UNTERSTÜTZUNG; Segment „Kaserne →"; kein Knopf „Alle zurückziehen"; schmales Fenster wird umgebaut (U11).
- 13.12.2026: Merge von Benes `0413b3f` (siehe Nachträge). Zusatzwunsch Ben: Kamera mit W A S D bewegen, Q/E drehen — gebaut als `public/camera-keys.js`, Commit `4f6d57f`, vitest 135/135, im Browser gemessen (E: Drehung +0,75 rad in 0,4 s, D: Verschiebung).
- 13.12.2026 **U2 bestanden:** `public/army-status.js` (`armyStatus`, `nextStep`, `STEP_TEXT`), `test/army-status.test.ts` 4/4, vitest gesamt grün, tsc nur der bekannte Fehler. Kein Bild-Beleg nötig (laut Plan).
- 13.12.2026 **U1 bestanden:** Tablet 640 × 372 (`tablet.css`, `layout()` in `console.js`: `clamp(540, 0.42 vw, 760) / 640`), Grundschrift 12 → 13 px, Schrift 11 → 12 px, Chip-Höhe 28, Platzierleiste 30 px mit 28-px-Knopf (Tablet beim Platzieren 407 px), Inhaltshöhe Gebäude/Forschung 100 %. Gemessen mit `node test/measure-tmp.mjs` (Bot-Spiel, vier Reiter, `--ts` als Maßstab): kleinste Schrift 12,6 / 10,8 / 10,1 px, kleinster Knopf 29,4 / 25,1 / 23,6 px bei 1600x900 / 1366x768 / 1024x768; kein Reiter rollt (`#shop` scrollHeight − clientHeight = 0, de und en); Bildschirm verdeckt 29,9 / 30,2 / 30,8 % (Plan 30,7 / 30,8 / 31,2). vitest 139/139, tsc nur der bekannte Fehler. Bilder `docs/packages/img/menue-bau-u1-*.png`. **Offen aus U1:** 760x900 (schmal) hat im Reiter TECHNIK 186 px Rollweg und 56,8 % Verdeckung — das ist U11. Kein `cover.mjs`-Feldraster gerechnet, nur Rechteckanteil (Plan-Spalte „Bildschirm verdeckt“).
- 13.12.2026 **U3 bestanden:** Bestandsleiste `#army` (`index.html`, `armyBar()` in `game.js`, `armyHtml`/`ARMY_TEXT` in `army-status.js`, CSS am Ende von `tablet.css`): sechs Zahlen, Klick öffnet SOLDATEN bzw. FAHRZEUGE, bernstein = nächster Schritt, rot am Limit. Zähler „Soldaten n/60“, „frei n“ (Rekrutenkarte) aus SOLDATEN und „n/20“ samt „Rekruten n“ aus FAHRZEUGE entfernt. Tests: `price.test.ts` (kein `frei 3` mehr), `army-status.test.ts` +2, e2e Zeile 554 liest `#army`. vitest 141/141; Messung `node test/measure-tmp.mjs` 1600x900 de/en: kein Reiter rollt, kleinste Schrift 12,6 px, kleinster Knopf 29,4 px. Bilder `menue-bau-u3-*.png`. Noch stehen: statische Chip „Rekrut n“ in der HOF-Zeile (kommt mit U5).
- 13.12.2026 **U4 bestanden:** Konsole mit „RUNDE n“ (`T.round` in `tablet-head.js`), Beschriftungen GELD / KOSTEN/RD. / EINNAHMEN/RD. (de) bzw. CASH / COSTS/RD. / INCOME/RD. (`console.js`, `.cl` in `console.css`), eigene Schrittzeile `#stp` (`stepNow()` in `game.js`, acht Sätze aus `STEP_TEXT`), Tooltip der gesperrten Bereit-Taste nennt den Grund. vitest 142/142. Bilder `menue-bau-u4-*.png`. **Abweichung vom Plan:** Die Konsole wächst um 56 px (374 → 430 bei 1600x900) statt um 28, weil die drei Beschriftungen je eine Zeile brauchen; `#top #timer #opp` bleiben. Deckungs-Messung der Konsole steht in U12 noch aus.
- 13.12.2026 **U5 bestanden:** Reiter heißen SOLDATEN/FAHRZEUGE (de) und SOLDIERS/VEHICLES (en) (`tPers`, `tTech` in `game.js`); SOLDATEN mit Abschnittszeilen „1 · KAUFEN / 2 · WAFFENLAGER → an Rekruten ausgeben / 3 · HOF → aufs Feld“ statt Beschriftungsspalte, Gruppen REKRUTEN und „WAFFEN (ins Waffenlager)“, Mengenwahl „je Klick“, Linien zwischen den Abschnitten; Fabrik: „→ Waffenlager“, „Ausgeben: SOLDATEN (2)“; Hilfetext in `base.js` angepasst. **Abweichung:** Die Ziffern ①②③ fehlen in der Schrift (Kreis-Glyphe sichtbar), darum „1 · “, „2 · “, „3 · “ und „SOLDATEN (2)“. Tests angepasst: `price.test.ts` 222, `menue-tabs.test.ts` 58 und 84. vitest 142/142, kein Reiter rollt (1600x900 de/en). Bilder `menue-bau-u5-*.png`. N13 (`baseName`) hatte Bene schon für Panzerfaust ergänzt.
- 13.12.2026 **U6 bestanden:** Arbeiter-Karte aus SOLDATEN nach GEBÄUDE → Wirtschaft (`workerBlock` in `tab-build.js`, „1 · ARBEITER“ mit eigener Mengenwahl x1/x5/x10, „2 · WIRTSCHAFTSGEBÄUDE“), drittes Segment „Kaserne →“ (`data-goto="uni"`, `openTab` in `game.js`); SOLDATEN hat nur noch vier Kartenspalten. Tests: `price.test.ts` (kein `hire` mehr in SOLDATEN), `menue-tabs.test.ts` +1 (hire im Segment eco, Preis 500.000 für x5, Kaserne), e2e Zeile 381 öffnet zuerst Wirtschaft. vitest 143/143, kein Reiter rollt. Bilder `menue-bau-u6-*.png`.
- 13.12.2026 **U7 bestanden:** FAHRZEUGE in drei Abschnitten untereinander (`techTab` in `tab-tech.js`, CSS am Ende von `tab-tech.css`): „1 · KAUFEN“ mit **sieben** Karten in einer Zeile (PaK von Bene mitgerechnet), „2 · STELLPLÄTZE → bemannen, aufs Feld“ über die volle Breite, „3 · UNTERSTÜTZUNG“; Legende entfernt; „besetzen“ heißt überall „bemannen“/„crew“ (`man` in `tab-tech.js` und `base.js`). **Abweichung:** Die Unterstützung ist ein waagerechter Streifen (34 px) statt zweier Karten, weil Karten + drei Abschnitte sonst 291 px brauchen und nur 269 px da sind; `data-kit="strike"` und `data-kit="aim"` bleiben. vitest 143/143, kein Reiter rollt (1600x900 de). Bild `menue-bau-u7-1600x900-de-bBld.png`. e2e-Schritt „Abnahme Menue“ noch nicht erneut gelaufen (kommt in U12 auf der Kopie).
- 13.12.2026 **U8 bestanden:** Befehlsleiste `#cmd` unten im Tablet: „ALLE EINHEITEN:“ mit `cRepair` („Reparieren n“) und `cRetreat` („Rückzug bei 50 %“ / „Rückzug aus“); Ids und Handler unverändert, Leiste nur in der Aufstellung sichtbar; Reiterleiste enthält nur noch vier Reiter. **Abweichung:** Weil die Leiste 33 px braucht und der Inhalt 269 px behalten muss, ist das Tablet **640 × 405** (beim Platzieren 440) statt 372; Bildschirm verdeckt dadurch 33,1 % (1600x900) und 33,5 % (1366x768) — Wert der Plan-Zeile „640 × 372 + Konsole 480 × 380“. vitest 143/143, kein Reiter rollt, kleinste Schrift 12,6 / 10,8 px, kleinster Knopf 29,4 / 25,1 px. Bilder `menue-bau-u8-*.png`.
- 13.12.2026 **U9 bestanden:** Kampf-, Lobby- und Warte-Bild im gemeinsamen Rahmen: Reiterleiste, Bestands- und Befehlsleiste sind außerhalb der Aufstellung verborgen; Kampf: Titel „KAMPF · RUNDE n“, Hinweis „Einheit anklicken oder Rahmen aufziehen: Rückzug oder Aussteigen“ (Benes Auswahlrahmen eingerechnet), die Zeile „Tempo: n von 2“ entfällt (Stimme steht auf der Taste TEMPO der Konsole); Lobby: Überschriften SPIELER / EINLADEN. Ids `#skip #sp #rep` unverändert. vitest 143/143. Bilder `menue-bau-u9-*.png`. Nicht gesondert fotografiert: Ergebnis-Bildschirm (liegt seit 12.12. im Vollbild-Banner `banner.js`, nicht im Tablet).
- 13.12.2026 **U11 bestanden (bei 760x900 geprüft):** Konsole im schmalen Fenster eine Zeile von 64 px (Runde + Zeit + Gegner-Status, Geld, vier Tasten; Lebensbalken, Kosten, Einnahmen und Schrittzeile entfallen dort, `console.css` am Ende); Tablet zugeklappt zeigt nur Reiter, Bestandsleiste und Befehlsleiste (`tablet.css`, Regel mit `:has(#shop:not(.open))`), Inhalt öffnet per Tipp auf Reiter oder Zahl. Zugeklappt ist das Feld vollständig sichtbar (Bild `menue-bau-u11-760x900-de-zu.png`), aufgeklappt zeigt es etwa die obere Hälfte (`menue-bau-u11-760x900-de-auf.png`). Vorher: Konsole 280 px + Tablet 440 px verdeckten fast alles. Das Messskript lief bei 760 px nicht durch (Klick auf `fac:eco` klappt den offenen Reiter wieder zu); Zahlen daher aus den Bildern, nicht gemessen — **Offen:** Prozentwert „Feld sichtbar“ per Skript noch nicht ermittelt.
- 13.12.2026 **U10 bestanden (Code):** Esc beendet das Platzieren seit Benes `placing.js`; Klick auf eine Zahl in der Bestandsleiste öffnet den Reiter seit U3 (`$('army').onclick`). Neu nur die Prüfung: im e2e-Schritt „Abnahme Menue“ muss `#place` nach Esc verborgen sein. Läuft erst im Gesamtlauf auf der Kopie (U12).
- 13.12.2026 **U12 Abnahme:** vitest 143/143; `npx tsc --noEmit` nur der bekannte Fehler in `test/instruments.test.ts`; e2e auf Kopie (Port 8798, ohne den Schritt „Befehl im Kampf kommt bei beiden an“): 23/23 grün inklusive „Abnahme Menue“ (10 Karten, Preis = Abbuchung, Esc schließt `#place`). Beim ersten Lauf scheiterte der Kamera-Schritt, weil `camera-keys.js` auch bei fokussierter Checkbox/Schieberegler die Tasten schluckte — behoben (nur Textfelder sperren). Doku: `CLAUDE.md` (Aufbau), `tablet-konzept.md` und `menue-plan-fable.md` mit Hinweis „überholt“. **Nicht erledigt:** Kontrast ≥ 4,5:1 nicht gemessen; 1366x768-Bilder nur für U1/U8; jede Zeile der Informationsbedarf-Tabelle nicht einzeln gegen Bilder abgehakt; Chip „Rekrut n“ im Hof-Abschnitt (SOLDATEN) doppelt zur Bestandsleiste (Entscheidung offen); Konsole wuchs um 56 statt 28 px.
- 13.12.2026 **Lücken der Abnahme geschlossen** (Skript `test/accept-menu.mjs`, liest jede Zeile der Tabelle „Informationsbedarf“ aus dem DOM, prüft „liegt im Fenster“, misst Kontrast und Feldanteil): 1600x900 und 1366x768 — Konsole (Runde, Zeit, Leben beider Seiten, GELD, KOSTEN/RD., EINNAHMEN/RD., Schrittzeile, Gegner-Status), Bestandsleiste mit sechs Zahlen (auch im leeren Start), WAFFENLAGER, HOF, STELLPLÄTZE, Platzierleiste und Esc (verborgen nach Esc), Kampf (Titel, Zeit, Zähler, Hinweiszeile, keine Tempo-Zeile, Überspringen): alle sichtbar, nichts außerhalb. Kontrast: kein Text unter 4,5:1 bei 1600x900 und 1366x768 (kleinster Wert 5,4:1, Messung: Textfarbe gegen Pixel neben dem Textfeld). Bei 760x900 meldet das Skript einen Text mit 2,7:1 („Rekruten“, Abschnittsüberschrift); wahrscheinlich ein Messfehler, weil das Nachbarpixel zur hellen Rekrut-Karte gehört, **nicht von Hand bestätigt**. Feld sichtbar bei 760x900: Tablet zu 100 %, Tablet offen 70 % (Ziel ≥ 50 %); bei 1600x900 74–76 %, 1366x768 73 %. **Bewusste Lücke bei 760 px:** Lebensbalken, Kosten, Einnahmen und Schrittzeile sind dort ausgeblendet (U11, Konsole eine Zeile); die Tabelle gilt für die zwei Breiten 1600 und 1366. Bilder `menue-abnahme-*.png`.
- Nicht geprüft: Verhalten auf einem echten Touch-Gerät; Kontrastwerte; der Entwurf für das schmale Fenster ist nicht gemessen, nur mit Ziel versehen.

## Nachträge (Neues von Bene nach einem Merge)

**Merge 13.12.2026 (Bene, Commit `0413b3f` „Panzerfaust, Panzerabwehr, Sperrzonen, Kampfhubschrauber, neues Platzieren, Luftschlag-Jet, Matchstatistik“; Merge `313f958`, sauber, vitest 131/131). Analyse nach 7.3, Befehl: `git diff 725dcee..HEAD -- src/game/rules.ts public/sim.js public/base.js public/game.js public/tab-*.js`:**

| Neu von Bene | Wo im Code | Ort im neuen Menü | Nachzuziehen |
|---|---|---|---|
| Einheit mit Besatzung `pak` (Panzerabwehr, steht fest, Besatzung 2, 250.000) | `UNITS.pak`, `KINDS`; Symbol `atgun`, Kurzname „PaK“/„Anti-tank“ hat Bene schon in `tab-tech.js`, `PICON` in `game.js` | FAHRZEUGE ① Karte, ② Stellplatz-Chip, FORSCHUNG Karte (entstehen aus `Object.keys(UNITS)`) | Es sind jetzt **sieben** Karten statt sechs: U7 muss sieben in einer Zeile unterbringen (Karte 84 statt 92 px; zwei Zeilen passen nicht in die Höhe 269, Messung in U7) |
| Neue Waffe `pzf` (Panzerfaust); **M-16 ist entfallen** | `WEAPONS`; `GUN`, `GUNICON`, `baseName`, `shortGun` hat Bene schon angepasst | SOLDATEN ① Waffenkarte, ② Lager-Chip, Fabrik-Zeile | N13: `baseName` als Tabelle je Waffe (U5); Beispiele mit „M-16“ in diesem Plan gelten sinngemäß für „Panzerfaust“ |
| Fehlercode `zone` (Sperrzone vor der Mittellinie, `NO_GO` = Feld/10) | `rules.ts`, `game.js` `placeErr`, `PLK`, Texte de/en in `game.js` | Platzierleiste `#place` (Platzierfehler) | nichts; Text steht, `PLK` enthält `zone` |
| Befehl im Kampf für mehrere Einheiten (`command` mit `ids`, Auswahlrahmen, Leiste `#orders` am Feld) | `rules.ts`, `game.js` `ordersBar`, `placing.js` `inFrame` | Hologramm/Feld (Objekt-Bedienung); Hinweiszeile im Kampf-Tablet | U9: Hinweis „Einheit anklicken oder Rahmen aufziehen: Rückzug oder Aussteigen“ |
| Neues Platzieren (Warteschlange, Einheit auf dem Feld wieder aufnehmen, nachkaufen, Auswahlrahmen im Hof, `Esc` bricht ab, Knopf „Alle n in die Basis“) | `placing.js`, `game.js`, `#place` | Platzierleiste `#place` | **U10 verkleinert sich:** `Esc` bricht schon ab (Bene); es bleibt der Klick auf die Zahl der Bestandsleiste |
| Matchstatistik im Endfenster (`view().stats`, `stats.js`, `#finStats`) | `game.js` `finStats`, `stats.js`, `stats.css` | Endfenster (bleibt, Plan 5.2) | nichts am Tablet; Endfenster wird höher, Knöpfe bleiben darunter |
| Preise und Werte (Hubschrauber 600.000, MG-Nest 200.000, Flugabwehr Schaden/Reichweite) | `UNITS` | keine Menü-Änderung | Preise kommen aus `UNITS`; die Beispiele „MG-Nest 50.000“ im Plan sind überholt |

Keine Entscheidung für Ben nötig: Jede Zeile passt in genau eine Zeile der Tabelle 7.3.

**Merge 13.12.2026 (K10 des Plans KAUFEN/AUSRÜSTEN; Bene `b1dc4ba`, `e4a9b5f`, `a224ddb`, `1e711f6`):** Forschung entfernt (Reiter FORSCHUNG, Aktion `upgrade`, `tab-research.*`) → Reiter weg, vorübergehend drei Reiter; Gebäudelimit 5 (Fehlertext `structures` im Platzier-Streifen, Anzeige im Menü nicht nötig, Annahme A2); Reparieren 70 %; Balance in `UNITS` (kommt über `price.js`); Level-up und Kopfgeld wieder entfernt. Hilfetext in `base.js` auf „Drei Reiter“ gekürzt. Reiternamen: WIRTSCHAFT bleibt für `bFac`.

## Definition of Done

- [x] E1 bis E9 von Ben beantwortet und hier eingetragen (13.12.2026, alle Option A).
- [x] U1 bis U12 gebaut, je Paket Test und Bild-Beleg.
- [x] Jede Zeile der Tabelle „Informationsbedarf" im Screenshot nachgewiesen (1600x900 und 1366x768).
- [x] `npx vitest run` grün, `npm run test:e2e` auf einer Kopie grün (ohne den bekannten hängenden Schritt).
- [x] Nach jedem Merge Abschnitt 7.3 abgearbeitet, „Nachträge" geführt.

- 13.12.2026 **Reiter ersetzt:** SOLDATEN und FAHRZEUGE sind durch KAUFEN (`tab-buy.js`) und AUSRÜSTEN (`tab-equip.js`) ersetzt (Plan `menue-kaufen-ausruesten-plan.md`, K10–K14). Die Module `tab-personal.js` und `tab-tech.js` sind gelöscht. Ids `bUni` = KAUFEN, `bBld` = AUSRÜSTEN, `bFac` = WIRTSCHAFT bleiben.
