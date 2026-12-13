# Paket: Tablet-Menü verständlich machen (Prüfung und Bauplan, Stand 12.12.2026, kein Code geändert)

> **Überholt seit 13.12.2026 (Menü-Neuplanung U1–U12):** Maßgeblich ist `docs/packages/menue-neuplanung-plan.md`. Ersetzt sind hier: Tablet-Größe (jetzt 640 × 405 mit Befehlsleiste), Reiter PERSONAL/TECHNIK → SOLDATEN/FAHRZEUGE, Arbeiter-Karte → GEBÄUDE › Wirtschaft, Orte Hof / Waffenlager / Stellplätze, Befehle „Alle Einheiten“ unten im Tablet, Bestandsleiste `#army`, Konsole mit Beschriftungen und Schrittzeile. Der Rest bleibt als Begründung stehen.

## PIG
- **Problem:** Ben versteht das Tablet-Menü (PERSONAL, TECHNIK, GEBÄUDE, FORSCHUNG) an mehreren Stellen nicht: welche Karte was kauft, was die Fabrik für gekaufte Waffen bedeutet, wo etwas doppelt steht, wo Wege zu lang sind.
- **Intent:** Ein Menü, das ohne Erklärung verstanden wird: jede Funktion genau einmal, Preis auf der Karte = Abbuchung, Symbole statt Sätze, brauchbar auf großem Bildschirm und Tablet. Keine heutige Funktion geht verloren.
- **Goal:** Befunde, Soll-Aufbau, Bauplan in kleinen Paketen für einen Bauer ohne Rückfragen, Entscheidungsliste für Ben.

## Wie geprüft wurde
- Gelesen: `tablet-konzept.md`, `src/game/rules.ts`, `public/sim.js`, `tab-personal.js`, `tab-tech.js`, `tab-build.js`, `tab-research.js`, `tablet-kit.js`, `price.js`, `console.js`, `game.js` (`ctx()`, `#shop`-Klick, `gotoMod`, `chips`), `base.js` (`yardActions`, `unitInfo`).
- Gespielt: zwei Browser-Kontexte (Edge, playwright-core) auf `http://localhost:8799/#fable…`, 1600x900, 4 Runden. Skripte `p1.mjs`, `p2.mjs`, Protokolle `p1.log`, `p2.log` und 51 Screenshots in `C:\Users\benkn\AppData\Local\Temp\claude\s\440320546600\scratchpad\hx\`.
- Gemessen: 11 Käufe "Karte gegen Geld-Differenz", Schriftgrößen, kleinste Knopfgröße, Scrollen, abgeschnittene Texte bei 1600, 1100, 880, 700, 600 und 390 px Breite.
- **Achtung:** Während der Prüfung hat eine andere Sitzung Dateien im Repo geändert (`rules.ts`, `game.js`, `console.js`, 22:05 Uhr; die Konsole zeigte danach zwei zusätzliche Anzeigen). Der Befundstand ist der von 22:00 bis 22:20 Uhr. Der Bauer liest vor jedem Paket die Datei neu.

## Was gut ist und bleibt
- Preis auf der Karte = Abbuchung in allen 11 gemessenen Käufen (Soldat 10.000, AK-Kämpfer 60.000, M-16 x5 550.000, MG-Nest mit fehlender Besatzung 60.000 und 70.000, Fabrik 1.500.000, Fabrikwaffen 2 x 150.000, Forschung 500.000, Luftschlag 500.000, Wirtschaft 500.000, M-16-Kämpfer aus Lager 10.000).
- Fehlende Besatzung wird beim Fahrzeugkauf mitgekauft, der Preis steigt sichtbar.
- Bei 1600 px kein abgeschnittener Text, kleinste Schrift 12,6 px.
- Geld, Runde, Leben, Timer stehen nur in der Konsole.
- Kein Chinesisch in der Oberfläche (nur ein Kommentar in `tab-tech.js:8`).

---

## 1. Befunde

Schwere: **A** = Spieler kauft falsch, verliert Geld oder kommt nicht weiter · **B** = Verwirrung oder unnötige Klicks · **C** = Feinschliff.

| # | Sch. | Befund | Beleg |
|---|---|---|---|
| B1 | A | **Fahrzeug-Zähler falsch.** Anzeige "PARKPLATZ 1/20", der Server zählt 2 (1 im Parkplatz + 1 auf dem Feld). Das Limit 20 gilt für alle Fahrzeuge, die Karte sperrt aber erst bei 20 im Parkplatz; vorher lehnt der Server mit "Limit erreicht" ab. | `p2.log` "Fahrzeuge Server: basis 1 feld 1, Anzeige 1/20"; `price.js:32` zählt nur `base`; `rules.ts:551` zählt alle |
| B2 | A | **Preis ab 1 Mio wird gerundet, dann stimmt er nicht mehr.** `shortMoney` rundet auf eine Nachkommastelle: 30 x M-16 mit Visier kosten 1.050.000, die Zeile zeigt "1,1 Mio". Einnahmen 1.475.000 standen als "+1,5 Mio". | Rechnung mit der Formel aus `price.js:148-157`; `p2.log` "nextIncome 1475000" gegen Anzeige "+1,5 Mio/Rd." |
| B3 | A | **Wirtschaftsgebäude kostet 500.000 und bewirkt nichts.** Die Karte ist kaufbar, der Hinweis "noch ohne Wirkung" steht klein daneben. | `p2.log` "Wirtschaft bauen, abgebucht 500000"; `35-wirtschaft-gebaut.png` |
| B4 | A | **Eine Waffe für einen vorhandenen Soldaten ohne Waffe lässt sich nicht mehr kaufen.** Nach dem Entfernen von "+ kaufen" gibt es keinen Knopf für die Server-Aktion `weapons`. Wer 3 Soldaten ohne Waffe hat (zum Beispiel nach einem Fahrzeugverkauf), kann sie nur mit Fabrik- oder Lagerwaffen bewaffnen. Die Waffenkarte kauft immer einen neuen Soldaten dazu. Das ist Zeile 8 der Verlust-Liste. | `tab-personal.js:183`; `test/e2e.mjs:56-57` schickt `weapons` direkt |
| B5 | A | **Zwischen 700 und etwa 1290 px Fensterbreite ist das Tablet zu klein.** Bei 1100 px: Tablet 356 px breit, Schrift 8,6 px, kleinster Knopf 18 px. Bei 880 und 700 px: 344 px, Schrift 8,3 px, Knopf 17 px. Die Mindestbreite 440 px ist nicht eingebaut, der Flat-Modus beginnt erst unter 700 px. | `p2.log` GROESSE-Zeilen; `console.js:9,81` (`clamp(360, …)`, `FLAT_BELOW = 700`) |
| B6 | A | **Soldat-Karte und Waffenkarten sehen gleich aus und sagen nicht, was sie kaufen.** Die Waffenkarte heißt nur "AK-47" (kauft aber Soldat + Waffe). Die Soldat-Karte sagt "Waffe nötig" (klingt nach "als Nächstes Waffe kaufen"), ihr Zweck (Besatzung, Träger für Fabrikwaffen) steht nirgends. | `02-personal.png`, `tab-personal.js:137,143` |
| B7 | B | **Bewaffnen gibt es viermal.** Zeile "Im Hof": Chip "Alle bewaffnen mit AK-47 (2)". Zeile "Lager": Chip "Ausgeben 1x AK-47". Darunter "Alle bewaffnen 3". Dazu im Hologramm "AK-47 (2)". | `p2.log` Abschnitt "3 ohne Waffe, Lager ak2 m16 1"; `tab-personal.js:156-160,177-190`; `13-holo-hof-soldat.png` |
| B8 | B | **Chips in "Im Hof" und "Lager" bestehen nur aus Symbol und Zahl.** AK- und M-16-Symbol sind bei 16 px nicht zu unterscheiden. Ein Pfeil heißt "ausgeben", eine Nadel "aufs Feld", ein Minus "verkaufen"; der Erlös steht nur im Tooltip. | `24-personal-mit-fabrikwaffen.png` |
| B9 | B | **Die Zahl oben rechts auf der Karte bedeutet fünf verschiedene Dinge:** Soldaten ohne Waffe im Hof (Soldat), Waffen im Lager (Waffenkarte), 0/50 (Arbeiter), Fahrzeuge im Parkplatz ohne Feld (Technik), Stufe 1/3 (Forschung). Kein Symbol, kein Wort dazu. | `tab-personal.js:137,143,145`, `tab-tech.js:79`, `tab-research.js:39` |
| B10 | B | **Fabrik: nur zur Hälfte erkennbar.** Der Fabrik-Reiter zeigt Ladenpreis gegen Herstellpreis gut. Nicht erkennbar: Waffen mit Aufsatz werden nie von einer Karte benutzt, man muss erst einen Soldaten ohne Waffe kaufen und dann im Lager auf den Chip klicken. Die Wirkung der Aufsätze steht nur im Tooltip, und eine Zahl dort ist falsch ("50 % statt 10 %", die Regel sagt 20 %). | `tab-build.js:95`; `sim.js:66` `AP.sol = 0.2`; `24-personal-mit-fabrikwaffen.png` |
| B11 | B | **Der Mengen-Wähler gilt für drei Dinge und stimmt bei x10 nicht.** Er gilt für Kauf, für "ausgeben" und für "aufs Feld". Bei x10 stellt der Chip 5 Soldaten auf (Server-Grenze 5), ohne das zu sagen. | `p2.log` "personal x10: Aufs Feld: 5x M-16"; `tab-personal.js:155` |
| B12 | B | **Einnahmen stehen doppelt:** im Kopf von GEBÄUDE ("+1,5 Mio/Rd.") und in der Konsole. | `tab-build.js:64`, `22-fabrik-mods-x5.png` |
| B13 | B | **Ein Klick braucht 2 bis 3 Klicks auf "Rückgängig".** Nach einem AK-Kämpfer: 1x zurück = Soldat ohne Waffe + AK im Lager, 2x = Soldat ohne Waffe, 3x = alles zurück. Fahrzeug mit mitgekaufter Besatzung: 2 Schritte. | `p2.log` Zeilen "1x/2x/3x Rueckgaengig" |
| B14 | B | **TECHNIK: Ist eine Karte zu teuer, verschwindet die Zeile "+3 Sold."** Der Preis 530.000 statt 500.000 steht dann ohne Grund da. | `04-technik-nach-mg.png`; `tablet-kit.js:66` |
| B15 | B | **Meldungen liegen über dem Inhalt, Platzieren hat kein sichtbares Abbrechen.** "Falsche Hälfte." verdeckt die Knöpfe Fabrik/Wirtschaft. Wer eine Einheit am Mauszeiger hat, sieht im Tablet keinen Abbrechen-Knopf (nur Rechtsklick oder derselbe Chip noch einmal). | `35-wirtschaft-gebaut.png`; `tablet-head.css:3`; `p2.log` "personal waehrend Platzier-Auswahl" |
| B16 | B | **FORSCHUNG zeigt nur "+35 %".** Keine echten Werte (zum Beispiel Leben 700 → 945), kein Hinweis, dass die nächste Stufe danach 1 Mio kostet. Die Stufe steht dreimal: "1/3", Balken, Kopfzeile "Stufe 1-3". | `02-forschung.png`, `p2.log` "forschung nach Soldat II" |
| B17 | B | **Fabrik-Details.** Der Ausbau-Knopf "+ Stufe 2 750k" sagt nicht, was er bringt (60 statt 30 Waffen je Runde). Die Lager-Spalte ist ein Würfel-Symbol mit Zahl. "bis 2,1 Mio/Rd. gespart" gilt nur, wenn man 30 M-16 je Runde baut. | `22-fabrik-mods-x5.png`, `02-gebaeude.png` |
| B18 | B | **Schmales Fenster (390 px):** TECHNIK ist seitlich abgeschnitten (4. Spalte halb sichtbar, seitliches Scrollen), "Hubschrauber" in FORSCHUNG abgeschnitten. GEBÄUDE und FORSCHUNG scrollen ab 1100 px abwärts senkrecht. | `40-390-technik.png`, `p2.log` GROESSE 390 |
| B19 | C | Reiterleiste rechts: Schraubenschlüssel "0" und Flagge "AUS" ohne Wort. Tooltip-Fehler: "Rückzug für alle bei Aus Leben". | `p1.log` Zeilen 5-6 |
| B20 | C | TECHNIK rechts: Chip "Männchen 0" (freie Soldaten ohne Waffe) ohne Wort. Überschrift "Parkplatz" enthält auch MG-Nester. | `32-technik-parkplatz.png` |
| B21 | C | Luftschlag-Karte ohne Zahlen (Regel: Radius 200, 16 Bomben je 300 Schaden, 10 % gegen Panzerung). | `sim.js:63`, `tab-tech.js:94` |
| B22 | C | Drei Schreibweisen für Geld auf einer Seite: "60.000", "110k", "1,02 Mio". Vier Formatier-Funktionen im Code. | `price.js:148`, `tab-tech.js:46-47`, `tab-build.js:127-128`, `base.js money` |
| B23 | C | Im Bereit-Zustand steht auf jeder Karte "wartet", aber nicht, wie man weiterkommt (Bereit zurücknehmen). | `14-personal-bereit.png` |
| B24 | C | Verlust-Liste Zeile 15 "Aussteigen" gibt es in den Regeln nicht (keine Server-Aktion). Nichts zu bauen, nur aus der Liste streichen. | `base.js:116` Kommentar |

### Antworten auf die sechs Fragen
- **(a) Soldat-Karte gegen Waffenkarte:** So nicht verständlich (B6). Lösung: drei Karten "Soldat + AK", "Soldat + M-16", "Soldat + Schrot" unter der Überschrift KÄMPFER; die vierte Karte heißt "Rekrut" mit der Zeile "ohne Waffe · für Besatzung". Arbeiter steht abgesetzt.
- **(b) "Im Hof" und "Lager":** Hof = Soldaten in der Basis, die noch nicht auf dem Feld stehen. Lager = Waffen ohne Träger. Beides wird gebraucht, aber das Lager nur, wenn etwas drin liegt (Fabrik, zurückgegebene Waffen). Soll: Zeile BASIS immer, Zeile LAGER nur bei Bestand > 0, Bewaffnen nur noch an einer Stelle (Lager-Chip).
- **(c) Fabrik:** Im Reiter GEBÄUDE erkennbar, auf PERSONAL nicht (B10). Soll: Lager-Chip trägt Waffenname, Aufsatz-Symbole und den Preis des Klicks; die Fabrik-Zeile sagt "→ Lager".
- **(d) Zähler:** "Soldaten n/60" einmal im Kopf von PERSONAL mit Wort. "Fahrzeuge n/20" einmal im Kopf von TECHNIK, Feld mitgezählt. Besatzung als Punkte auf der Fahrzeugkarte plus Zeile "+n Soldaten", auch wenn die Karte zu teuer ist. Freie Soldaten ohne Waffe als Chip "Rekruten n".
- **(e) Forschung:** Stufe einmal (drei Punkte). Wirkung als echte Werte der nächsten Stufe. Beide Preise sichtbar: "II 500k · III 1 Mio".
- **(f) Vom Feld ins Menü:** Klick auf eigene Kaserne öffnet PERSONAL, Fabrik öffnet GEBÄUDE > Fabrik, Wirtschaft öffnet GEBÄUDE > Wirtschaft (aus dem Code gelesen, `game.js:248`; im Browser nicht geklickt). Klick auf eine Einheit öffnet das Hologramm, das Tablet bleibt, wie es ist; zurück mit "×" oder Klick daneben (gespielt). Es fehlt: Klick auf Soldat im Hof oder Fahrzeug im Parkplatz öffnet nicht den passenden Reiter (Vorschlag M14).

### Verlust-Liste (38 Zeilen aus `tablet-konzept.md`) gegen den heutigen Stand
- Erreichbar und gespielt: 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 16, 21, 23, 24, 25, 26, 27, 29, 30, 31, 33.
- Erreichbar laut Code, nicht geklickt: 17, 18, 19 (Hologramm Reparieren, Verkaufen, Rückzug), 22 (Fabrik ausbauen), 28 (Kaserne-Klick), 32 (Abbrechen per Rechtsklick).
- **Verloren: 8** (Waffe einzeln ins Lager kaufen), siehe B4 und Entscheidung E2.
- Gibt es in den Regeln nicht: 15 (Aussteigen). Bewusst entfallen: 20 (Seiten blättern).
- Nicht Teil dieser Prüfung: 34 bis 38 (Lobby, Kampf, Ergebnis, Konsole, Sprache/Ton/Hilfe).

---

## 2. Soll-Aufbau

> Hinweis 12.12.2026: Diese Regel gilt nicht mehr, siehe `rekruten-modell-plan.md` (kein Kauf bucht Rekruten mit). Ursprünglicher Text:

Eine Regel für alle Karten: **Vorhandenes wird benutzt, Fehlendes wird mitgekauft, der Preis auf der Karte ist die Summe.** Sie gilt heute schon für Besatzung und für Waffen aus dem Lager; mit E2 gilt sie auch für Soldaten ohne Waffe.

Zahl oben rechts auf einer Karte heißt überall dasselbe: "davon habe ich so viele" (Kämpfer mit dieser Waffe, Rekruten, Arbeiter, Fahrzeuge dieser Art inklusive Feld).

### Reiterleiste
```
[PERSONAL] [TECHNIK] [GEBÄUDE] [FORSCHUNG]        [Reparatur 0] [Rückzug aus]
```

### PERSONAL
```
MENGE [x1][x5][x10]                                   Soldaten 7/60
KÄMPFER                                    REKRUT        ARBEITER
+-----------+ +-----------+ +-----------+ +-----------+  +-----------+
| Soldat    | | Soldat    | | Soldat    | | Rekrut    |  | Arbeiter  |
| + AK    3 | | + M-16  5 | | + Schrot 0| | ohne W. 2 |  |      0/50 |
| 60.000    | | 110.000   | | 70.000    | | 10.000    |  | 100.000   |
| Schaden 15| | Schaden 11| | Schaden 25| | Besatzung |  | +30.000/Rd|
| Reichw 255| | Reichw 289| | Reichw 77 | | Leben 100 |  | nach 4 Rd.|
+-----------+ +-----------+ +-----------+ +-----------+  +-----------+
BASIS  [AK 3  aufs Feld | +10k] [M-16 5  aufs Feld | +10k] [Rekrut 2 | +10k]
LAGER  [AK 2 → Rekrut] [AK+Visier+Panzerbr. 5 → Rekrut] [Alle bewaffnen 2]
```
- Zeile LAGER erscheint nur, wenn Waffen im Lager liegen.
- "aufs Feld" stellt 1 Soldat auf, bei Menge x5 oder x10 einen Trupp von 5; der Chip zeigt die Zahl ("aufs Feld ×5").
- "+10k" ist der Verkaufs-Knopf mit Erlös.
- Unter jeder Waffenkarte steht in einer Zeile, was der Klick benutzt: "aus Lager", "Rekrut aus Hof" (mit E2) oder nichts.

### TECHNIK
```
Schaden · Leben · Reichweite · Tempo                    Fahrzeuge 2/20
+----------+ +----------+ +----------+ +----------+    Rekruten 0
| Panzer  0| | Artill. 0| | Hubschr.0| | Flugabw.0|    PARKPLATZ
| 530.000  | | 430.000  | | 1,02 Mio | | 320.000  |    [MG-Nest 1  aufs Feld]
| +3 Sold. | | +3 Sold. | | +2 Sold. | | +2 Sold. |
| 60 700   | | 90 450   | | 10 210   | | 22 120   |
| 600 30   | | 1000 fest| | 320 110  | | 400 30   |
+----------+ +----------+ +----------+ +----------+
| Minigun 0| | MG-Nest 2| | Luftschl.| | Ziel     |
| 420.000  | | 70.000   | | 500.000  | | setzen   |
| +2 Sold. | | +2 Sold. | | 16 × 300 | | (nach    |
|          | |          | | Radius200| |  Kauf)   |
+----------+ +----------+ +----------+ +----------+
```
- "+n Sold." steht in jedem Zustand, auch bei "fehlt 210k".
- Parkplatz-Chips tragen den Namen. Fehlt Besatzung: "Besatzung fehlt · besetzen".

### GEBÄUDE
```
[Fabrik ●○○] [Wirtschaft]
Kapazität [██████----] 20/30 diese Runde     Betrieb -25.000/Rd.   [Stufe 2: 60 Waffen/Rd.  750.000]
Aufsätze  [Visier  Reichweite +25 %  +5.000] [Schnellfeuer  +33 %  +5.000] [Panzerbr.  50 % statt 20 %  +10.000]
Menge [x1][x5][x10][x30]
AK-47          Laden 50.000   hier 15.000    im Lager 2    [150.000 → Lager]
M-16           Laden 100.000  hier 30.000    im Lager 6    [150.000 → Lager]
Schrotflinte   Laden 60.000   hier 18.000    im Lager 0    [ 90.000 → Lager]
```
- Keine Einnahmen-Anzeige im Kopf.
- Fabrik noch nicht gebaut: eine Karte "Fabrik bauen 1,5 Mio" mit drei Zeilen: "30 Waffen/Rd.", "Betrieb -25.000/Rd.", "AK 15.000 statt 50.000".
- Wirtschaft (E1 entschieden: bleibt kaufbar): Karte "Wirtschaft bauen 500.000" mit rotem Hinweis "ohne Wirkung" direkt unter dem Preis.

### FORSCHUNG
```
+-----------+ +-----------+ +-----------+ +-----------+
| Soldat    | | Panzer    | | Artillerie| | Hubschr.  |
| ●●○       | | ●○○       | | ●○○       | | ●○○       |
| Leben     | | Leben     | | Leben     | | Leben     |
| 135 → 170 | | 700 → 945 | | 450 → 608 | | 210 → 284 |
| Schaden   | | Schaden   | | Schaden   | | Schaden   |
| +35 %     | | 60 → 81   | | 90 → 122  | | 10 → 14   |
| 1 Mio     | | 500.000   | | 500.000   | | 500.000   |
+-----------+ +-----------+ +-----------+ +-----------+
(Flugabwehr) (Minigun) (MG-Nest)      Stufe II 500.000 · Stufe III 1 Mio · gilt für alle Einheiten der Art
```
- Werte = Grundwert x (1 + 0,35 x (Stufe - 1)), gerundet (`sim.js:122,160,244`). Beim Soldaten hängt der Schaden von der Waffe ab, darum dort "+35 %".

---

## 3. Bauplan

Regeln für jedes Paket:
- Vor dem Start die genannten Dateien neu lesen (andere Sitzungen ändern das Repo).
- Server-Nutzlasten (`data-a`-JSON) und die Ids `bUni`, `bBld`, `bFac`, `bRes`, `#shop`, `#msg` bleiben unverändert.
- Texte nur Deutsch und Englisch, in den Textblöcken der jeweiligen Datei.
- Nach jedem Paket: `npm test`, `npm run typecheck`, dann ein Screenshot des Reiters bei 1600x900 ansehen.
- Dateien, die zwei Pakete anfassen, werden nacheinander bearbeitet (Reihenfolge unten).

| Paket | Ziel in einem Satz | Dateien | Hängt ab von |
|---|---|---|---|
| M1 | Geld wird überall mit derselben Funktion und ohne Rundungsfehler geschrieben. | `price.js`, `tab-tech.js`, `tab-build.js`, `test/price.test.ts` | - |
| M2 | Der Fahrzeug-Zähler zählt Feld und Parkplatz. | `price.js`, `tab-tech.js`, `test/price.test.ts` | M1 |
| M3 | Einnahmen stehen nicht mehr im Reiter GEBÄUDE. | `tab-build.js`, `tab-build.css` | M1 |
| M4 | PERSONAL-Karten sagen, was sie kaufen. | `tab-personal.js`, `tab-personal.css` | M1 |
| M5 | BASIS und LAGER: lesbare Chips, Bewaffnen an einer Stelle. | `tab-personal.js`, `tab-personal.css` | M4 |
| M6 | Menge und "aufs Feld" sagen dieselbe Zahl. | `tab-personal.js` | M5 |
| M7 | TECHNIK zeigt Besatzung, Namen und Luftschlag-Zahlen immer. | `tab-tech.js`, `tab-tech.css`, `tablet-kit.js` | M2 |
| M8 | FORSCHUNG zeigt echte Werte und beide Preise. | `tab-research.js`, `tab-research.css`, `price.js` | M1 |
| M9 | Fabrik-Zeilen und Aufsätze sind beschriftet, Zahlen stimmen. | `tab-build.js`, `tab-build.css`, `base.js` (nur Text `mod.ap`) | M3 |
| M10 | Platzieren hat einen Streifen mit Abbrechen, Meldungen verdecken nichts. | `game.js`, `index.html`, `tablet-head.css` | - |
| M11 | Reiterleisten-Chips tragen ein Wort. | `game.js`, `tablet.css` | M10 |
| M12 | Das Tablet ist nie kleiner als lesbar. | `console.js`, `game.js` (nur `isFlat`), `tab-tech.css`, `tab-research.js` | M11 (E4 entschieden: Ja) |
| M13 | Abnahme-Test: Preis = Abbuchung für jede Karte, Verlust-Liste. | `test/e2e.mjs` | M1 bis M11 |
| M14 | (freigegeben, Ben 12.12.2026) Klick auf Hof-Soldat oder Parkplatz-Fahrzeug öffnet den passenden Reiter. | `game.js` | M10 |
| M15 | **ersetzt durch rekruten-modell-plan.md (12.12.2026: kein Mitkaufen mehr)** (E2 entschieden: Ja, freigegeben) Rekruten zuerst benutzen, fehlende Soldaten am Lager-Chip mitkaufen. | `price.js`, `tab-personal.js`, `game.js`, `test/price.test.ts` | M5 |
| M16 | **`crew:true` ersetzt durch rekruten-modell-plan.md, `kit` bleibt liegen, `buy` ohne Mitkaufen** (E3 entschieden: Ja, freigegeben) Ein Klick = ein Rückgängig-Schritt. | `src/game/rules.ts`, `test/rules.test.ts`, `price.js`, `game.js` | M15 |

Reihenfolge: **M1 → M2, M3, M4, M8 (verschiedene Dateien, parallel möglich) → M5 → M6 · M7 · M9 → M10 → M11 → M12 → M13.** M15 ist freigegeben (E2: Ja) und folgt direkt auf M5, vor M6. M16 ist freigegeben (E3: Ja) und folgt auf M15; M14 ist freigegeben und folgt auf M11 (gleiche Datei `game.js`, darum nacheinander). M13 (Abnahme) läuft als letztes, nach M12, M14 und M16.

### M1 Geld-Schreibweise
- Ändern: `shortMoney(v, lang)` in `price.js` schreibt unter 1 Mio immer die volle Zahl mit Tausenderpunkt ("110.000", nicht "110k"), ab 1 Mio "x,xx Mio" mit so vielen Nachkommastellen wie nötig, höchstens drei ("1,05 Mio", "1,475 Mio", "1 Mio"). Die Funktionen `kfmt`, `fmt` in `tab-tech.js` und `kk` in `tab-build.js` entfallen und werden durch `shortMoney` ersetzt. Passt "110.000" nicht auf die Karte, Schrift der Preiszeile um eine Stufe kleiner, nicht kürzen.
- Test (vitest): für 1.050.000, 1.475.000, 1.020.000, 110.000, 60.000, 1.500.000 ergibt Zurücklesen der Anzeige (Punkte weg, "Mio" x 1.000.000) genau den Betrag.
- Test (Browser): kein Element in `#shop` mit abgeschnittenem Text bei 1600x900.

### M2 Fahrzeug-Zähler
- Ändern: `vehicleCount(state)` zählt `[...state.base, ...state.field]` ohne Soldaten (wie `soldierCount`). `tab-tech.js` gibt `field` schon in `st` mit. Kopf rechts: "Fahrzeuge n/20" statt "Parkplatz n/20"; die Überschrift "Parkplatz" bleibt über den Chips, ohne Zahl. Die Zahl oben rechts auf der Fahrzeugkarte zählt ebenfalls Feld + Parkplatz dieser Art.
- Test (vitest): 1 Fahrzeug in `base` + 1 in `field` → 2; 20 gesamt → `blocked === 'vehicleLimit'`.
- Test (Browser): MG-Nest kaufen, aufs Feld stellen, zweites kaufen → Anzeige "2/20".

### M3 Einnahmen raus aus GEBÄUDE
- Ändern: in `tab-build.js head()` den Block `inc` entfernen, Texte `income`, `incomeT` und die Klasse `.b-inc` löschen.
- Test: `#shop .b-inc` existiert nicht; die Konsole zeigt die Einnahmen weiter.

### M4 PERSONAL-Karten
- Ändern: Kartennamen "Soldat + AK", "Soldat + M-16", "Soldat + Schrot" (en: "Soldier + AK" …). Soldat-Karte heißt "Rekrut" (en "Recruit"), Zusatzzeile "für Besatzung" statt "Waffe nötig". Über den Karten drei kleine Überschriften: KÄMPFER (über den drei Waffenkarten), REKRUT, ARBEITER; zwischen Rekrut und Arbeiter 10 px Abstand.
- Zahl oben rechts: Waffenkarte = Soldaten mit dieser Grundwaffe in Basis und Feld (alle Aufsatz-Varianten zusammen); Rekrut = Soldaten ohne Waffe im Hof; Arbeiter = "n/50". Der Lagerbestand wandert in die Zusatzzeile: "aus Lager" (wenn das Lager für die ganze Menge reicht) oder "n aus Lager" (wenn nur für einen Teil).
- Test: Lager 2 AK, Menge x10 → Zusatzzeile "2 aus Lager", Preis 500.000, Abbuchung 500.000. Die Zahl auf der AK-Karte steigt nach einem Kauf um 1.

### M5 BASIS und LAGER
- Ändern Zeile BASIS (heute "Im Hof"): Reihenfolge der Chips: je Waffe ein Paar [Symbol + Kurzname + Zahl + "aufs Feld"] [+10.000], zuletzt [Rekrut n] [+10.000]. Kurznamen: "AK", "M-16", "Schrot", Aufsätze als Symbole dahinter. Der Verkaufs-Knopf zeigt den Erlös als Text ("+10.000") statt eines Minus. **Die Bewaffnen-Chips in dieser Zeile entfallen** (`tab-personal.js:156-160`).
- Ändern Zeile LAGER: nur rendern, wenn die Summe im Lager > 0. Chip je Waffe mit Bestand > 0: Symbol + Kurzname + Zahl + "→ Rekrut". Chips mit Bestand 0 entfallen. "Alle bewaffnen n" bleibt, nur aktiv wenn Rekruten und Lager > 0. Gesperrte Chips (keine Rekruten) tragen den Tooltip "Erst Rekrut kaufen".
- Test: Zustand 3 Rekruten, Lager AK 2 + M-16 1 → genau zwei Knöpfe mit `data-a` vom Typ `arm` plus ein `armAll`; kein `arm`-Knopf in der Zeile BASIS. Lager leer → `.p-lager` existiert nicht. Klick auf "+10.000" erhöht das Geld um 10.000.

### M6 Menge und "aufs Feld"
- Ändern: Der "aufs Feld"-Chip zeigt die Zahl, die er aufstellt: "×1" bei Menge x1, "×5" bei x5 und x10 (höchstens so viele, wie da sind). Der Mengen-Wähler bekommt den Tooltip "Menge für Kaufen, Ausgeben und Aufstellen (Aufstellen höchstens 5)".
- Test: Menge x10, 7 AK-Kämpfer im Hof → Chip-Text enthält "×5"; nach Klick und Feldklick stehen 5 auf dem Feld.

### M7 TECHNIK
- Ändern in `tablet-kit.js card()`: Im Zustand `short` werden `extra` und der Fehlbetrag beide gezeigt (zwei Zeilen: "+3 Sold." und "fehlt 210.000").
- Ändern in `tab-tech.js`: Parkplatz-Chip mit Kurzname ("MG-Nest 1"); bei fehlender Besatzung Text "besetzen". Chip für freie Soldaten: "Rekruten n" statt Symbol + Zahl. Luftschlag-Karte bekommt zwei Wertezeilen aus `STRIKE` in `sim.js`: "16 × 300" (Bomben × Schaden) und "Radius 200".
- Test: mit 0 Geld zeigt die Panzer-Karte sowohl "+3 Sold." als auch "fehlt …". Die Luftschlag-Karte enthält "16" und "300". Kein seitliches Scrollen bei 1600x900.

### M8 FORSCHUNG
- Ändern: neue reine Funktion `levelFacts(t, lv)` in `price.js`: `{ hp: [jetzt, nächste], dmg: [jetzt, nächste] }` mit `Math.round(grundwert * (1 + 0.35 * (lv - 1)))`; für `sol` nur `hp`, Schaden als "+35 %". Karte zeigt: Name, drei Stufen-Punkte, "Leben a → b", "Schaden a → b", Preis der nächsten Stufe. Die Pille "1/3" und die Kopfzeile "FORSCHUNG / Stufe 1-3" entfallen. Legende unten: "Stufe II 500.000 · Stufe III 1 Mio · gilt für alle Einheiten der Art" (Zahlen aus `upgradeCost`).
- Test (vitest): `levelFacts('kol', 1)` = hp [700, 945], dmg [60, 81]. Browser: Stufe kaufen → Abbuchung 500.000, Karte zeigt danach "1 Mio" und die Werte der Stufe III.

### M9 Fabrik
- Ändern: Ausbau-Knopf "Stufe 2: 60 Waffen/Rd. · 750.000" (Zahl aus `FACTORY.capacity(level + 1)`). Aufsatz-Chips mit Wirkung: "Visier · Reichweite +25 %", "Schnellfeuer · +33 %", "Panzerbr. · 50 % statt 20 %" (Zahlen aus `sim.js weaponStats` und `AP.sol`, nicht fest eintippen). Tooltip-Text `mod.ap` in `base.js` von "10 %" auf den Wert aus `AP.sol` korrigieren. Waffenzeile: Spalten beschriftet "Laden", "hier", "im Lager"; der Kauf-Knopf am Zeilenende zeigt den Gesamtbetrag und "→ Lager". Die Zeile "bis 2,1 Mio/Rd. gespart" auf der Bau-Karte wird ersetzt durch "AK 15.000 statt 50.000".
- Wirtschaft (E1: bleibt kaufbar): Die Bau-Karte zeigt unter dem Preis in der Farbe für "fehlt" (`#ff8f88`) mit Warn-Symbol den Text "ohne Wirkung" (en "no effect yet") als Zusatzzeile der Karte, nicht nur daneben; der Tooltip sagt "Kostet 500.000 und bewirkt noch nichts". Der Kauf bleibt möglich.
- Test Wirtschaft: Die Karte mit `data-a='{"type":"eco"}'` enthält den Text "ohne Wirkung" und ist bei genug Geld nicht gesperrt; Klick bucht 500.000 ab.
- Test: Visier + Panzerbr. an, Menge x5, AK → Knopf zeigt "150.000", Abbuchung 150.000, Lager "AK + Visier + Panzerbr." steigt um 5. Der Text "10 %" kommt im Aufsatz-Tooltip nicht mehr vor.

### M10 Platzier-Streifen und Meldungen
- Ändern: Solange `S.sel` gesetzt ist, zeigt das Tablet über dem Reiter-Inhalt einen 24 px hohen Streifen `#place`: Symbol der Einheit, Text "Ins eigene Feld klicken" (Luftschlag: "In die gegnerische Hälfte klicken"), Knopf [×] (setzt `S.sel = null`, ruft `ui()`). Der Reiter-Inhalt rückt darunter, wird nicht verdeckt. Platzierfehler ("Falsche Hälfte." …) erscheinen in diesem Streifen statt in `#msg`. `#msg` bleibt für alle anderen Meldungen, wird aber an den unteren Rand des Tablet-Inhalts gesetzt (`top` → `bottom: 4px` in `tablet-head.css`).
- Test: AK-Kämpfer kaufen → `#place` sichtbar, Klick auf [×] → `hexfront.state.sel === null`. Mit sichtbarer Meldung liefert `document.elementFromPoint` auf dem Knopf "Fabrik" den Knopf selbst.

### M11 Reiterleisten-Chips
- Ändern in `game.js chips()`: Chip-Texte "Reparatur 0" / "Reparatur 120.000" und "Rückzug aus" / "Rückzug 25 %". Tooltip bei "aus": "Rückzug für alle: aus (Klick schaltet weiter)". Passen die Wörter bei kleiner Skala nicht, bleiben Symbol + Zahl und das Wort steht nur im Tooltip (CSS-Regel ab `--ts` < 0,85).
- Test: Text von `#cRetreat` enthält "Rückzug"; Titel enthält nicht "bei Aus Leben".

### M12 Größen (E4 entschieden: Ja, freigegeben)
- Ändern in `console.js layout()`: `ts = clamp(440, 0.34 * vw, 620) / 520`, `FLAT_BELOW = 780` (auch `isFlat` in `game.js:56`, heute fest 700: auf die exportierte Konstante umstellen). Flat-Modus: Raster in `tab-tech.css` auf 3 Spalten mit Umbruch statt 4 Spalten mit seitlichem Scrollen. Kurzname "Hubschr." auch in `tab-research.js SHORT.de`.
- Test (Messskript wie `p2.mjs`, Abschnitt "Bildschirmgroessen"): bei 1100, 880, 780 px kleinste Schrift ≥ 10 px und kleinster Knopf ≥ 22 px; bei 600 und 390 px kein seitliches Scrollen, kein abgeschnittener Text. Screenshot je Größe ansehen: Tablet und Konsole überdecken sich nicht.

### M13 Abnahme-Test
- Ändern in `test/e2e.mjs`: eine Schleife über alle kaufbaren Karten und Fabrik-Zeilen: Preistext lesen, klicken, Geld-Differenz vergleichen (gleich oder Test rot). Dazu je eine Prüfung für B1 (Zähler 2/20), B7 (genau eine Bewaffnen-Stelle), B12 (keine Einnahmen im Tablet), M10 (Streifen und Abbrechen).
- Test: `npm run test:e2e` grün gegen den laufenden Server.

### M14 bis M16 (nur nach Entscheidung)
- **M14 (freigegeben):** In `game.js` beim Öffnen des Hologramms einer eigenen Einheit mit `u.yard === true`: Soldat → Reiter PERSONAL (`PN = 'uni'`), Fahrzeug → Reiter TECHNIK (`PN = 'bld'`). Nur in der Aufstellung (`S.ph === 'dep'`), nur im Eck-Layout (nicht im Flat-Modus, dort bleibt das Feld frei), und ohne `S.info` zu löschen (`openTab` nicht direkt benutzen, wenn es das Hologramm schließt; Menge nicht zurücksetzen, wenn der Reiter schon offen ist). Einheiten auf dem Feld und gegnerische Einheiten ändern den Reiter nicht.
  - Test (Browser): Reiter FORSCHUNG offen, Klick auf Fahrzeug im Parkplatz → `#bBld.on` und Hologramm sichtbar; Klick auf Soldat im Hof → `#bUni.on`; Klick auf eigene Einheit im Feld → Reiter bleibt.
- **M15 (E2):** `totalPrice({kind:'kit'})` zieht freie Rekruten ab (`soldiers = max(0, n - freeMen)`), `kitPlan` schickt `recruit` nur für die fehlenden. Lager-Chip: fehlen Rekruten, schickt er `recruit` + `arm` und zeigt den Preis ("10.000"). Zusatzzeile der Karte: "Rekrut aus Hof". Test (vitest): 2 Rekruten, Lager leer, AK x1 → 50.000, Aktionen `weapons`, `arm`.
- **M16 (E3, freigegeben):** Neue Server-Aktionen in `rules.ts`, je genau ein Eintrag im Rückgängig-Stapel:
  - `{type:'kit', w, n}` (w = Grundwaffe oder Lager-Variante wie `ak+scope`, n 1 bis 10): nimmt zuerst Soldaten ohne Waffe aus dem Hof, kauft fehlende Soldaten (Limit 60 prüfen), nimmt Waffen aus dem Lager, kauft fehlende nur bei Grundwaffen (bei Varianten ohne Bestand: Fehler `noStock`), bewaffnet. Preis = fehlende Soldaten x 10.000 + fehlende Waffen x Ladenpreis. Reicht das Geld nicht, passiert nichts (Fehler `money`).
  - `{type:'buy', t, crew:true}`: kauft fehlende Besatzung mit (Limit 60 prüfen), dann das Fahrzeug. Ohne `crew` bleibt das heutige Verhalten.
  - Die Preisrechnung in `price.js` (`totalPrice` für `kit` und `vehicle`) bleibt die Anzeige-Quelle; ein vitest vergleicht sie für mindestens 8 Zustände mit der Abbuchung von `applyAction`.
  - Client: `kitBuy` in `game.js` und die `data-plan`-Auswertung schicken eine Aktion statt zwei bis drei; `data-plan` in `tab-tech.js` entfällt zugunsten von `data-a` mit `crew:true`. `VERSION` in `rules.ts` nur erhöhen, wenn sich das gespeicherte Spielformat ändert (hier nicht).
  - Test (vitest, `test/rules.test.ts`): nach `kit` und nach `buy` mit `crew:true` stellt ein einziges `undo` Geld, Armee und Lager genau wieder her. Test (Browser): AK-Kämpfer kaufen, 1x Rückgängig → Geld wie vorher, Hof leer, Lager leer.

---

## 4. Entscheidungen für Ben

| # | Frage | Empfehlung | Was sich für dich ändert |
|---|---|---|---|
| E1 | Das Wirtschaftsgebäude kostet 500.000 und hat keine Wirkung. Soll die Karte gesperrt sein ("bald"), bis es eine Wirkung gibt? | Ja, sperren. **ENTSCHIEDEN: Nein, bleibt kaufbar (Ben, 12.12.2026).** Die Karte bekommt den roten Hinweis "ohne Wirkung" (Paket M9). | Niemand verbrennt 500.000. Das Gebäude ist bis dahin nicht kaufbar. Nein = alles bleibt, mit rotem Hinweis "ohne Wirkung" auf der Karte. |
| E2 | Soll überall gelten "Vorhandenes zuerst, Fehlendes wird mitgekauft"? Beispiel: Du hast 2 Rekruten im Hof und klickst "Soldat + AK": Die Karte nimmt einen Rekruten und kostet 50.000 statt 60.000. Beispiel Lager: Du klickst eine Fabrikwaffe ohne Rekrut im Hof: Der Soldat wird für 10.000 mitgekauft. | **Ja.** **ENTSCHIEDEN: Ja (Ben, 12.12.2026).** Paket M15 ist damit freigegeben und wird direkt nach M5 gebaut. | Eine Regel für Waffen, Soldaten und Besatzung. Der verlorene Weg "Waffe für vorhandenen Soldaten kaufen" ist wieder da. Nein = die Karte kauft immer einen neuen Soldaten, und es kommt ein kleiner Knopf "Waffe kaufen" am Rekruten-Chip zurück. |
| E3 | Ein Klick auf eine Karte soll ein Klick auf "Rückgängig" sein (heute 2 bis 3). Das braucht eine Änderung der Spielregeln im Server. | **Ja**, nach E2. **ENTSCHIEDEN: Ja (Ben, 12.12.2026).** Paket M16 ist damit freigegeben (Regeländerung im Server). | Rückgängig nimmt den ganzen Kauf zurück. Kostet ein eigenes Paket mit Regeltests. |
| E4 | Tablet nie schmaler als 440 px, darunter (Fenster unter 780 px) Konsole und Tablet untereinander. Heute schrumpft es bis 344 px mit 8-px-Schrift. | **Ja.** **ENTSCHIEDEN: Ja (Ben, 12.12.2026).** Paket M12 ist damit freigegeben. | Auf einem Tablet-Gerät (um 1100 px) ist das Menü lesbar, verdeckt aber etwa ein Viertel mehr vom unteren Feldrand. |
| E5 | Die Karte für den Soldaten ohne Waffe heißt "Rekrut". | **Ja.** **ENTSCHIEDEN: Ja (Ben, 12.12.2026).** Gilt für die Karte (M4), die Chips (M5, M7) und das Hologramm (Zeile "Waffe: Unbewaffnet" bleibt). | "Soldat" heißt dann immer: mit Waffe. "Rekrut" heißt: ohne Waffe, für Besatzung oder Fabrikwaffen. |

---

Geprüft gegen:
1. Quelltext der oben genannten Dateien, Stand 12.12.2026 etwa 22:00 Uhr
2. Zwei-Spieler-Läufe `p1.mjs` und `p2.mjs` (Edge, 1600x900, 4 Runden), Protokolle und Screenshots im Scratchpad-Ordner
3. Messung bei 1100, 880, 700, 600 und 390 px Breite

Offen:
1. Klick auf Kaserne, Fabrik und Wirtschaft im Feld nur im Code gelesen, nicht geklickt — Bauer prüft es in M13.
2. Sperre bei 20 Fahrzeugen und 60 Soldaten nur gerechnet, nicht bis zum Limit gespielt — Bauer prüft es in M2 und M13.
3. Englische Oberfläche, Kampf-Ansicht, Lobby und Hologramm im Gefecht nicht geprüft (nicht Teil des Auftrags).
4. Befund B2 (Rundung) ist aus der Formel gerechnet, der Kauf von 30 Waffen mit Aufsatz wurde nicht geklickt.
5. Alle fünf Entscheidungen sind getroffen (E1: bleibt kaufbar mit Hinweis; E2, E3, E4, E5: Ja). M14 ist freigegeben. Damit sind alle 16 Pakete zum Bau frei.

---

## Stand (Bauer, je Paket: Datum, Testergebnis)

M1 | 12.12.2026 | vitest 88/88, tsc ok (nur alter Fehler instruments), Screenshot geprueft (mn-m1-tech2.png); shortMoney ungerundet, kfmt/fmt/kk entfernt, Test ergaenzt
M2 | 12.12.2026 | vitest 88/88, tsc ok, Screenshot geprueft (mn-m2-tech2.png): Zaehler 1/20 nach MG-Nest aufs Feld; Kopf 'Fahrzeuge n/20', Ueberschrift Parkplatz ohne Zahl, Kartenzahl zaehlt Feld mit
M3 | 12.12.2026 | vitest 88/88, tsc ok, Screenshot geprueft (mn-m3-bld0.png): Einnahmen-Block und .b-inc entfernt, Konsole zeigt sie weiter
M10 | 12.12.2026 | vitest 88/88, tsc ok (nur alter Fehler instruments.test.ts), Screenshot geprueft (m10-place.png, m10-err.png): Streifen #place mit Abbrechen, Fehler im Streifen, Tablet waechst beim Platzieren um 29 px nach oben, #msg unten
M11 | 12.12.2026 | vitest 89/89, tsc ok, Screenshot geprueft (m11-dock.png): Chips 'Reparatur 0' / 'Rückzug aus'; passt es nicht, fallen erst Symbole, dann Chip-Woerter weg (fitDock)
M14 | 12.12.2026 | vitest 89/89, tsc ok, Browser geprueft (Klick Hof-Panzer -> TECHNIK + Hologramm, Hof-Soldat -> PERSONAL, Feld-Einheit -> Reiter bleibt; m14-veh.png)
M4 | 12.12.2026 | vitest 92/92, tsc ok, Screenshot geprueft (pers-a-stock.png): Karten Soldat+AK/M-16/Schrot, Rekrut (fuer Besatzung), Arbeiter unter KAEMPFER/REKRUT/ARBEITER, Zahl oben rechts = Traeger bzw. Rekruten, Zusatzzeile "aus Lager"
M5 | 12.12.2026 | vitest 92/92, tsc ok, Screenshot geprueft (pers-b-yard.png): BASIS mit "AK 1 aufs Feld"+"+10.000", Rekrut-Paar zuletzt, LAGER nur bei Bestand, "-> Rekrut"-Chips, Bewaffnen nur im Lager, kein Ueberlauf
M8 | 12.12.2026 | vitest 96/96, tsc ok, Screenshot geprueft (mn-m8b-res2.png): levelFacts in price.js (+d.ts), echte Werte + beide Preise, Kopfzeile/Pille entfallen
M7 | 12.12.2026 | vitest 96/96, tsc ok, Screenshot geprueft (mn-m7c-tech2.png): card() Option both (nur TECHNIK), Parkplatz-Chips mit Namen/'besetzen', 'Rekruten n', Luftschlag 16 × 300 + Radius 200; neue test/menue-tabs.test.ts
M12 | 12.12.2026 | vitest 101/101, tsc ok (nur alter Fehler), Messung 1100/880/780: kleinste Schrift 10,2 px, kleinster Knopf 22,4 px, kein Ueberdecken Tablet/Konsole; 600/390 flat: kein seitliches Scrollen, kein abgeschnittener Text; Screenshots m12-*.png geprueft
M15 | 12.12.2026 | vitest 99/99, tsc ok, Screenshot geprueft (pers-m15-b.png) + Browserlauf: Lager-Chip ohne Rekruten bucht 10.000 (AK 2 -> Rekrut 10.000), M-16-Chip x5 mit 2 Rekruten bucht 10.000 und stellt 3 auf; Karte "Hof + Lager"; price.js totalPrice/kitPlan: freie Rekruten zuerst, Varianten ohne Bestand = noStock; alter Test "60 Rekruten -> soldierLimit" angepasst
M9 | 12.12.2026 | vitest 101/101, tsc ok, Screenshots geprueft (mn-m9c-fac2.png, mn-m9c-eco0.png, mn-m9-fac0/eco0): Aufsatz-Wirkungen aus den Regeln, mod.ap 20 % aus AP.sol, Stufe-Text, Spaltenkopf Laden/hier/im Lager, '→ Lager', Menge in den Kopf, Bau-Karte 'AK-47 15.000 statt 50.000', Wirtschaft roter Hinweis und kaufbar
M6 | 12.12.2026 | vitest 102/102, tsc ok, Screenshot geprueft (pers-m6-a.png) + Browserlauf: x10 mit 7 AK im Hof -> Chip "AK 7 aufs Feld x5" (hervorgehoben), Feldklick stellt 5 auf; Mengen-Waehler mit Tooltip; data-s traegt n = min(5, vorhanden)
M16 | 12.12.2026 | vitest 113/113, tsc ok (nur alter Fehler instruments), Browserlauf (Playwright, Port 8799): AK-Kaempfer kaufen, 1x Rueckgaengig = Geld 1.000.000 wie vorher, Hof und Lager leer; Panzer mit fehlender Besatzung, 1x Rueckgaengig = alles zurueck. rules.ts: neue Aktion kit{w,n}, buy mit crew:true (je ein Undo-Eintrag, atomar); game.js kitBuy sendet eine Aktion (price.js kitPlan prueft nur noch Limit/Geld, unveraendert), data-plan entfaellt (tab-tech.js: data-a mit crew:true). Tests: rules.test.ts (Undo, Hof/Lager/nichts, money, Limit 60, noStock), price.test.ts (8 Zustaende). Nach Push braucht Bene wegen rules.ts ein git pull.
M13 | 12.12.2026 | e2e auf isolierter Kopie 22/22 gruen (163 s, nach Merge mit Benes Commits), vitest 116/116: Abnahme-Block "Abnahme Menue" (10 Karten Preis = Abbuchung und Rueckgaengig, BASIS ohne Waffen-Chip, kein .b-inc, #place Abbrechen, Zaehler 2/20, keine Konsolenfehler)
Nachtrag | 12.12.2026 | Merge origin/main (Benes Balance): Arbeiter 50.000, Luftschlag 1,5 Mio, 12 Bomben x 300, Radius 130 (M7-Angabe "16 x 300 / 200" oben ueberholt); Siegbonus als Band + im Server-View `last.bonus`. Gepusht als main f7b3410, CLAUDE.md fuer Bene 1df654f. GEBAEUDE mit gebauter Fabrik fotografiert und geprueft; Reparatur-Chip mit Kosten > 0 noch nicht gesehen.
