# Menü-Kritik 2: Prüfung nach dem Umbau U1 bis U12 (nur Kritik und Plan, kein Code)

Stand: 13.12.2026, Zweig `feature/three-engine`, Spitze `94a9cf8` (`git fetch origin`; `git log --oneline HEAD..origin/main` leer). Auftrag: `docs/packages/menue-kritik-prompt.md`. Vorgänger: `docs/packages/menue-neuplanung-plan.md`.

## Problem

Der Umbau U1 bis U12 hat die Ordnung des Menüs verbessert (ein Ort je Schritt, Bestandsleiste, Schrittzeile). Er hat aber Dinge in zu wenig Platz gepresst und zwei Dinge versteckt. Im Reiter FAHRZEUGE liegen sieben Karten übereinander, im Reiter FORSCHUNG ist der untere Teil abgeschnitten, die Arbeiter liegen hinter zwei Klicks unter einem Namen, der nicht zu ihnen passt. Die Abnahme des Bauers hat „rollt nicht" geprüft, aber nicht „überlappt" und nicht „abgeschnitten".

## Intent

Jede Karte ist ganz lesbar und ganz anklickbar. Was Geld bringt (Arbeiter), findet ein neuer Spieler ohne Suchen. Das Menü verdeckt nicht mehr Feld, als sein Inhalt braucht.

## Goal

Die Pakete K1 bis K9 (Abschnitt 5) sind gebaut. Das Prüfskript aus Abschnitt 2 meldet bei 1600x900, 1366x768, 1024x768 und 760x900, Deutsch und Englisch, in jedem Reiter: 0 überlappende Knöpfe, 0 abgeschnittene Texte, 0 Texte außerhalb von `#shop`, kleinste Schrift ≥ 10 px, kleinster Knopf ≥ 22 px.

## 1. Was geprüft wurde

- 85 Zustände automatisch: 4 Fenstergrößen × 2 Sprachen × 5 Ansichten (SOLDATEN, FAHRZEUGE, GEBÄUDE › Fabrik, GEBÄUDE › Wirtschaft, FORSCHUNG) × 2 Füllstände (leer, voll), dazu Platzieren, Bereit, Kampf bei vier Größen. Befehl: `node kritik.mjs` (Skript im Scratchpad der Prüf-Sitzung; Inhalt siehe Abschnitt 2).
- Füllstand „voll": 10 Rekruten, 4 AK-47, 1 Panzerfaust, MG-Nest und PaK gekauft, 2 AK ausgegeben, Geld 150.000.
- 131 Screenshots erzeugt, 14 davon als Beleg behalten (`docs/packages/img/menue-kritik-*.jpg`), die übrigen gelöscht.
- Zweite Messung `node m2.mjs`: Feldanteil (Raster 61 × 43 Punkte über `window.hexfront.screen`), Kartenmaße, Überstand der Forschung, Knöpfe im Hof.
- Nicht geprüft: Touch-Gerät; Endbildschirm (liegt im Banner, nicht im Tablet); 760x900 mit zugeklapptem Tablet (mein Skript hat das Tablet nicht zugeklappt bekommen, Wert ungültig); Lobby (unverändert seit U9, nur gelesen).

## 2. Prüfskript (so misst auch der Bauer)

Je Zustand über alle sichtbaren Elemente in `#shop`, `#army`, `#cmd`, `#dock`, `#place`, `#console`:

1. **Knöpfe überlappen:** zwei `button`, die nicht ineinander liegen, schneiden sich um mehr als 2,5 px in Breite und Höhe.
2. **Abgeschnitten:** Element mit eigenem Text, `scrollWidth > clientWidth + 1` und `overflow` nicht `visible`.
3. **Ragt raus:** Text endet mehr als 3 px unter oder rechts von seinem Bereich (`#shop` usw.).
4. **Text überlappt:** zwei Textelemente im selben Knopf schneiden sich.
5. **Schrift:** `font-size` × Maßstab (Breite am Bildschirm / `offsetWidth` von `#tablet` bzw. `#console`).
6. **Knopf:** kleinere Seite der `getBoundingClientRect()`.

Das Skript `test/accept-menu.mjs` des Bauers prüft davon nur Punkt 5 und 6 und „liegt im Fenster". Paket K1 ergänzt die Punkte 1 bis 4.

## 3. Befunde

Schwere: **A** = etwas ist nicht lesbar oder nicht bedienbar. **B** = irreführend oder schwer zu finden. **C** = unschön, kostet Platz.

| Nr. | Befund | Beleg (Messung, Bild) | Schwere |
|---|---|---|---|
| F1 | **Fahrzeugkarten überlappen.** Sieben Spalten je 83 px, die Karten sind aber 92 px breit. Jede Karte liegt 7 bis 9 px über der nächsten, die siebte (PaK) ragt 9 px aus dem Tablet. | `KARTEN`: `cols` 7 × 83,1 px, `cards` Breite 92, `gridScroll` 615 > `gridClient` 606. Skript: 6 × „KNOEPFE UEBERLAPPEN 7x101" je Zustand, in allen 16 Fahrzeug-Zuständen. Bild `…voll-1600x900-de-fahrzeuge-tablet.jpg` | A |
| F2 | **„fehlt 350.000" ist abgeschnitten** auf jeder Fahrzeugkarte (zu lesen ist „fehlt 350.00"). Der fehlende Betrag ist damit falsch lesbar. Englisch ebenso („short 350,00"). | „ABGESCHNITTEN shop fehlt 350.000 91>82", 56 Treffer. Bild wie F1 und `…voll-1366x768-en-fahrzeuge-tablet.jpg` | A |
| F3 | **FORSCHUNG ist unten abgeschnitten.** Acht Karten brauchen zwei Zeilen je 120 px; der Block „Stufe II 500.000 · III 1 Mio · gilt für alle Einheiten der Art" liegt 101 px unter dem sichtbaren Bereich und ist nicht erreichbar (`overflow: hidden`, darum meldet „rollt" 0). | `FORSCHUNG`: `inner` Höhe 275, Inhalt 372, Überstand 101. Bild `…voll-1600x900-de-forschung-tablet.jpg` (unten „Stufe" angeschnitten) | A |
| F4 | **Schmales Fenster (760x900): FAHRZEUGE rollt 185 px**, die siebte Karte ist halb sichtbar, STELLPLÄTZE und UNTERSTÜTZUNG liegen darunter. Die drei Spalten dort lassen zwei Drittel der Breite leer. | „rollt 185/0", Bild `…voll-760x900-de-fahrzeuge.jpg` | A |
| F5 | **Arbeiter sind schwer zu finden.** Weg: Reiter GEBÄUDE (öffnet auf „Fabrik") → Segment „Wirtschaft" → Abschnitt „1 · ARBEITER". Ein Arbeiter ist kein Gebäude; nichts auf der ersten Ansicht nennt ihn. Die Konsole zeigt EINNAHMEN/RD., führt aber nicht dorthin. Die Schrittzeile nennt Arbeiter nie. Sachlich gehören sie zur Wirtschaft: Sie kosten 100.000, bringen 50.000 je Runde und brauchen keine Rekruten (`rules.ts`, `WORKER`). | Bild `…voll-1600x900-de-gebaeude-factory.jpg` (erste Ansicht ohne Arbeiter), `…voll-1600x900-de-gebaeude-eco-tablet.jpg`; Code `tab-build.js` Z. 152, 170 | B |
| F6 | **„Kaserne →" sieht aus wie ein drittes Segment, ist aber ein Sprung** zum Reiter SOLDATEN, der 40 px darüber selbst steht. Eine Kaserne, die man bauen oder ausbauen kann, gibt es nicht. | Bild wie F5; `tab-build.js` Z. 63 (`data-goto="uni"`) | B |
| F7 | **Wirtschaftsgebäude für 500.000 „ohne Wirkung" ist kaufbar.** Wer klickt, verliert die Hälfte des Startgelds für nichts. | Bild `…gebaeude-eco-tablet.jpg`; `rules.ts` `eco` | B |
| F8 | **Knopf „+10.000" im Hof ohne Wort.** Er verkauft den Soldaten bzw. den Rekruten und steht direkt neben „aufs Feld". Die Bedeutung steht nur im Tooltip. | `HOF`: `title=Verkaufen +10.000 $`, `data-a={"type":"sell"}`. Bild `…voll-1600x900-de-soldaten-tablet.jpg` | B |
| F9 | **„Rekrut 4" im Hof doppelt** zur Bestandsleiste („Rekruten frei 4"), 60 px darüber. Der Chip trägt nur den Verkaufsknopf. | Bild wie F8 | C |
| F10 | **Im Kampf ist das Tablet fast leer**, bleibt aber 621 × 418 px groß: vier Textzeilen und ein Knopf. Zusammen mit der Konsole sind 30,9 % des Bildschirms verdeckt. | „kampf 1600x900 … verdeckt 30.9%", Bild `…kampf-1600x900-de.jpg` | B |
| F11 | **Konsole bei 1024x768: Schrift 8,1 px** (Beschriftungen GELD, KOSTEN/RD., EINNAHMEN/RD.), unter der Grenze 10 px. Knöpfe dort 23 bis 24 px (Grenze 22 eingehalten, Ziel 24 nicht). | „leer-1024x768-de-soldaten … Schrift min 8.1 (GELD)"; Bild `…voll-1024x768-de-fahrzeuge.jpg` | A |
| F12 | **Konsole ist 430 px hoch** (vorher 374). Die drei Beschriftungen haben je eine eigene Zeile. 28 px weniger brächten 1,2 Punkte mehr Feld (84,0 → 85,2 %) und 2,5 Punkte mehr eigene Hälfte (87,3 → 89,8 %). | `m2.mjs` Zeile 1600x900 | C |
| F13 | **KOSTEN/RD. ist bei 0 dunkel und leer.** Es sieht aus wie ein ausgefallenes Anzeigefeld. | Bild `…leer-1600x900-de-konsole.jpg` | C |
| F14 | **Gegner-Status abgeschnitten:** „Gegner platziert …" (1600x900) und „Gegner platzi…" (760x900). | „ABGESCHNITTEN console Gegner platziert … 131>108", 16 Treffer | C |
| F15 | **Unter 780 px fehlen** Lebensbalken, KOSTEN/RD., EINNAHMEN/RD. und die Schrittzeile ganz. Der Grund für ein gesperrtes „Bereit" ist dort nicht sichtbar. | Bild `…voll-760x900-de-fahrzeuge.jpg`, `console.css` (Regeln am Ende) | B |
| F16 | **Luftschlag als Streifen:** einzige kaufbare Sache, die nicht wie eine Karte aussieht; Preis und „fehlt" stehen in einer Zeile mit den Werten. Bedienbar, nichts überlappt. | Bild wie F1 | C |
| F17 | **Forschungskarten:** Name und Preisfeld schneiden sich um 3 px. | „TEXT UEBERLAPPT … Soldat / 500.000 56x3" | C |

Feldanteil heute (`node m2.mjs`, Reiter offen): 1600x900 Feld 84,0 % sichtbar, eigene Hälfte 87,3 %, Bildschirm verdeckt 31,6 %. 1366x768: 82,8 % / 86,9 % / 32,0 %. 1024x768: 90,5 % / 100 % / 32,1 %. 760x900: 74,4 % / 74,4 % / 43,2 %. Der Plan nannte für 640 × 372 als Ziel 86,1 %; das gebaute Tablet ist 640 × 405.

### Was in Ordnung ist (geprüft, kein Befund)

- SOLDATEN: nichts überlappt, nichts abgeschnitten, in allen 16 Zuständen. Die Reihenfolge 1 Kaufen → 2 Waffenlager → 3 Hof bildet das Spielprinzip richtig ab.
- Bestandsleiste: sechs Zahlen, der nächste Schritt ist bernstein markiert („Waffenlager 3" bei unbewaffneten Rekruten), Klickflächen 47 bis 119 × 29 bis 33 px.
- Schrittzeile der Konsole stimmt mit dem Zustand überein („Waffen ausgeben", beim Platzieren „Aufs eigene Feld klicken", danach „Du bist bereit").
- Kontrast: Abschnittsüberschriften `rgb(42,159,184)` auf `rgb(2,12,18)` rechnerisch etwa 6,3:1; das Skript des Bauers meldet als kleinsten Wert 5,4:1. Kein Befund.
- Kleinste Schrift bei 1366x768: 10,0 px („Besatzung kommt aus freien Rekruten") und 10,6 px (Konsole). Grenze eingehalten, ohne Reserve.
- Kein Seitenfehler (`pageerror`) in allen Läufen.

## 4. Soll-Entwürfe

Inhaltsfläche des Tablets: 606 × 275 px (`shopClient`, gemessen). Alle Maße sind Entwurfs-Pixel (vor `--ts`).

### 4.1 FAHRZEUGE (zu F1, F2, F4, F16)

Vier Spalten, zwei Zeilen, Karten quer statt hoch. Spaltenbreite (606 − 3 × 4) / 4 = 148 px, Kartenhöhe 58 px.

```
 1 · KAUFEN   Besatzung kommt aus freien Rekruten
 ┌───────────────────┐┌───────────────────┐┌───────────────────┐┌───────────────────┐
 │▣ Kampfpanzer   ●●●││▣ Artillerie    ●●●││▣ Hubschr.       ●●││▣ Flugabwehr     ●●│
 │ 500.000  fehlt 350.000│ 400.000  fehlt 250.000│ …               ││ …                 │
 │⌖60 ♥700 ↦600 »30  ││⌖90 ♥450 ↦1000 fest││                   ││                   │
 └───────────────────┘└───────────────────┘└───────────────────┘└───────────────────┘
 ┌───────────────────┐┌───────────────────┐┌───────────────────┐┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
 │▣ Minigun        ●●││▣ MG-Nest  [1]   ●●││▣ PaK      [1]   ●●│  (frei für die
 │ 400.000  fehlt …  ││ 200.000           ││ 250.000           ││   nächste Einheit) 
 │⌖5 ♥420 ↦320 »75   ││⌖14 ♥500 ↦570 fest ││⌖110 ♥450 ↦650 fest│└ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
 └───────────────────┘└───────────────────┘└───────────────────┘
 2 · STELLPLÄTZE → bemannen, aufs Feld
 [MG-Nest 1 ▬▬] [PaK 1 ▬▬]
 3 · UNTERSTÜTZUNG
 ┌──────────────────────────────────────────────────────────────────────────────────┐
 │◎ Luftschlag   1,5 Mio   fehlt 1,35 Mio      12 × 300 · Radius 130      [Ziel setzen]│
 └──────────────────────────────────────────────────────────────────────────────────┘
```

Höhenrechnung: 16 (Überschrift) + 120 (2 × 58 + 4) + 3 + 16 + 28 + 3 + 16 + 34 = 236 ≤ 275. Reserve 39 px.

- Zeile 1 der Karte: Symbol, Name, Besitz-Zahl, Besatzungspunkte. Zeile 2: Preis links, „fehlt n" rechts, beide ohne Abschneiden (zusammen etwa 60 + 82 = 142 ≤ 148 − 8 Innenabstand; passt es bei „fehlt 1,35 Mio" nicht, gilt die Kurzform aus `shortMoney`). Zeile 3: vier Werte in einer Reihe.
- Schmales Fenster: dasselbe Raster (Tablet ist dort 640 breit, unskaliert). Die Sonderregel „3 Spalten" in `tab-tech.css` entfällt.
- Kommen von Bene Einheit 9 bis 12 dazu: fünf Spalten (118 px) und dritte Zeile nur, wenn die Höhenrechnung aufgeht; sonst Entscheidung für Ben (Plan 7.3).
- Luftschlag bleibt ein Streifen, aber über die volle Breite, mit Kartenrahmen wie die anderen Karten und dem Knopf „Ziel setzen" rechts.

### 4.2 FORSCHUNG (zu F3, F17)

```
 ┌ Soldat ────────┐┌ Panzer ────────┐┌ Artillerie ────┐┌ Hubschr. ──────┐
 │ 500.000        ││ …              ││                ││                │   Zeilenhöhe 100 statt 120
 │ fehlt 350.000  ││                ││                ││                │
 │ ▮▯▯            ││                ││                ││                │
 │ ♥100→135 ⌖+35 %││                ││                ││                │
 └────────────────┘└────────────────┘└────────────────┘└────────────────┘
 (zweite Zeile: Flugabwehr, Minigun, MG-Nest, PaK)
 Stufe II 500.000 · Stufe III 1 Mio · gilt für alle Einheiten der Art        ← eine Zeile, 18 px
```

Höhenrechnung: 2 × 100 + 6 + 6 + 18 = 230 ≤ 275. Name steht in einer eigenen Zeile über dem Preis (kein Schnitt mehr). Die beiden Wertzeilen (Leben, Schaden) rücken in eine Zeile.

### 4.3 Reiter WIRTSCHAFT statt GEBÄUDE (zu F5, F6, F7) (E1 bis E3 entschieden: Reiter WIRTSCHAFT, Kaserne-Sprung entfällt, Wirtschaftsgebäude sichtbar und gesperrt)

```
 [SOLDATEN] [FAHRZEUGE] [WIRTSCHAFT] [FORSCHUNG]
 Rekruten frei 4 │ Waffenlager 3 │ Hof 2 │ Soldaten 10/60 │ Fahrzeuge 2/20 │ Feld 0

 1 · ARBEITER   +50.000 je Runde und Arbeiter            je Klick [x1][x5][x10]
 ┌──────────┐
 │ Arbeiter 0/50 │  100.000 · zahlt sich nach 2 Runden aus
 └──────────┘
 2 · FABRIK   baut Waffen billiger                        3 · WIRTSCHAFTSGEBÄUDE
 ┌──────────┐ 30 Waffen/Rd. · Betrieb −25.000/Rd.         ┌──────────┐
 │ Bauen 1,5 Mio │ AK-47 15.000 statt 50.000              │ noch ohne Wirkung │ (gesperrt)
 └──────────┘                                             └──────────┘
```

- Der Reiter öffnet auf einer Ansicht, die Arbeiter, Fabrik und Wirtschaftsgebäude zugleich zeigt. Das Segment „Kaserne →" entfällt (E2). Die Segmente „Fabrik | Wirtschaft" entfallen, solange alles in 275 px passt (heute: Arbeiter-Block etwa 110, Fabrik-Block etwa 90). Ist die Fabrik gebaut und braucht ihre Fertigungszeilen mehr Platz, bleiben zwei Segmente „Arbeiter und Gebäude | Fabrik".
- Id `bFac` und `data-cat="fac:eco"`/`fac:factory` bleiben erhalten, wo Segmente bleiben.
- Klick auf EINNAHMEN/RD. in der Konsole öffnet diesen Reiter.

### 4.4 Hof-Zeile in SOLDATEN (zu F8, F9)

```
 3 · HOF → aufs Feld
 [AK 2  aufs Feld ×1]   [PzF 1  aufs Feld ×1]                 verkaufen: [AK +10.000] [Rekrut +10.000]
```

Der Verkauf rückt nach rechts, bekommt das Wort „verkaufen:" davor und steht nicht mehr am Aufstellen-Knopf. Der Zähler „Rekrut 4" entfällt (steht in der Bestandsleiste). `data-a` (`sell`) bleibt.

### 4.5 Tablet im Kampf (zu F10) (E4 entschieden: schrumpft)

```
 KAMPF · RUNDE 1                                   Kampfzeit 0:05
 ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 Du 1 Einheiten   Gegner 1 Einheiten                [Überspringen]
 Einheit anklicken oder Rahmen aufziehen: Rückzug oder Aussteigen
```

Höhe 120 statt 405. Der Feldanteil danach ist nicht gemessen; der Bauer misst ihn mit `test/accept-menu.mjs`.

### 4.6 Konsole (zu F11 bis F15)

```
 RUNDE 1  ⏱ 132 s                    ● Gegner stellt auf
 Anna 100 ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 Bert 100 ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 ▶ Waffen ausgeben
 ┌ GELD ─────────────────────────────┐      Beschriftung sitzt im Rahmen der Anzeige,
 │ $        150.000                  │      keine eigene Zeile (−28 px gesamt)
 └───────────────────────────────────┘
 ┌ KOSTEN/RD. ───┐ ┌ EINNAHMEN/RD. ──┐
 │ $          0  │ │ $     750.000   │      Kosten 0 zeigt „0", nicht dunkel
 └───────────────┘ └─────────────────┘
 [RÜCKGÄNGIG] [NEUES SPIEL] [TEMPO] [BEREIT]

 Schmal (< 780 px), zwei Zeilen statt einer (64 + 22 px):
 RUNDE 1 ⏱127 s │ $ 150.000 │ [RÜCKG.] [NEU] [TEMPO] [BEREIT]
 ▶ Waffen ausgeben      Kosten 0 · Einnahmen 750.000      ● Gegner stellt auf
```

- Beschriftungen 15 statt 12 Entwurfs-Pixel: bei 1024x768 (Maßstab 0,67) ergibt das 10,1 px.
- Gegner-Status kürzer: „Gegner stellt auf" (17 Zeichen statt 19) oder die Spalte auf 131 px verbreitern; der Bauer nimmt, was ohne Abschneiden passt.

## 5. Pakete

Jedes Paket: `npx vitest run`, `npx tsc --noEmit`, Prüfskript aus K1, echter Screenshot 1600x900 de/en, angesehen. `rules.ts`, `sim.js`, Preise, Ids und `data-a` bleiben unverändert.

| Paket | Inhalt | Dateien | Abhängig von | Test |
|---|---|---|---|---|
| K1 | Prüfskript erweitern: Überlappung, abgeschnitten, ragt raus, Text überlappt (Abschnitt 2), über vier Größen, de/en, jeden Reiter, leer und voll. Muss heute rot sein (F1 bis F4). | `test/accept-menu.mjs` | – | Lauf zeigt die Treffer aus Abschnitt 3 |
| K2 | FAHRZEUGE: Raster 4 × 2, Karten quer, „fehlt" ganz lesbar, Luftschlag volle Breite, Sonderregel für schmal entfernen (4.1) | `public/tab-tech.css`, `public/tab-tech.js` (nur Aufbau der Karte), ggf. `public/tablet-kit.js` | K1 | K1 meldet 0 in allen Fahrzeug-Zuständen; `.tt-grid`, `.tt-pk-row`, `.tt-sup`, `data-veh`, `data-kit` bleiben (`accept-menu.mjs` Z. 30) |
| K3 | FORSCHUNG: Zeilenhöhe 100, Legende einzeilig, Name über dem Preis (4.2) | `public/tab-research.css`, `public/tab-research.js` | K1 | K1 meldet 0; Überstand 0 (`scrollHeight ≤ clientHeight` der `.tab-research`) |
| K4 | Hof-Zeile: Verkauf rechts mit Wort, Zähler „Rekrut n" entfällt (4.4) | `public/tab-personal.js`, `public/tab-personal.css` | – | `price.test.ts` Z. 254 („+10.000" bleibt als Text), `menue-tabs.test.ts` Z. 97 (`sell` bleibt); neue Erwartung: „verkaufen" steht im HTML |
| K5 | Reiter WIRTSCHAFT nach E1 bis E3 (4.3): Name, eine Ansicht, Kaserne-Segment, Wirtschaftsgebäude; Klick auf EINNAHMEN/RD. öffnet ihn | `public/game.js` (Z. 60, 61 `tBldg`; `openTab`), `public/tab-build.js`, `public/tab-build.css`, `public/console.js`, `public/base.js` (Hilfetext) | E1 bis E3 | `menue-tabs.test.ts` Z. 13 bis 24 und 99 (Texte, `data-goto`, „Kaserne →"), `e2e.mjs` Z. 55, 381, 403 (Klick auf `fac:eco`): anpassen (Reitername WIRTSCHAFT/ECONOMY, kein `data-goto`, kein „Kaserne →", Kauf-Knopf des Wirtschaftsgebäudes gesperrt) und im Stand begründen |
| K6 | Konsole: Beschriftung im Rahmen, 15 px, Kosten 0 sichtbar, Gegner-Status ohne Abschneiden (4.6 oben) | `public/console.js`, `public/console.css`, `public/tablet-head.js` (Text) | E5 | Schrift ≥ 10 px bei 1024x768; Konsolenhöhe ≤ 402 bei 1600x900; K1 meldet 0 für `console` |
| K7 | Schmale Konsole zweizeilig mit Schritt, Kosten, Einnahmen (4.6 unten) | `public/console.css`, `public/console.js` | K6, E6 | Bild 760x900 de/en; Schrittzeile und beide Zahlen sichtbar; Feld sichtbar gemessen |
| K8 | Tablet im Kampf 120 px hoch (4.5) | `public/tablet.css`, `public/tablet-battle.css` | E4 | Bild Kampf bei vier Größen; Feldanteil vorher/nachher; Ids `#skip #sp #rep` unverändert |
| K9 | Abnahme: K1 über alles grün, e2e auf Kopie, Feldanteil-Tabelle neu, `CLAUDE.md` (Zeile „Tablet rechts …") und Stand in `menue-neuplanung-plan.md` nachführen | Doku, Tests | K2 bis K8 | alle Zähler 0, vitest grün, e2e „Abnahme Menue" grün |

**Bau-Reihenfolge:** K1 → K2 → K3 → K4 (alle ohne Entscheidung baubar) → K6 → K5 → K7 → K8 → K9.

## 6. Entscheidungen (alle ENTSCHIEDEN, Ben 13.12.2026: „mach wieder deine Empfehlungen" = jeweils Option A)

### Block 1

| Nr. | Frage | Optionen mit Wirkung | Entschieden | Beispiel |
|---|---|---|---|---|
| E1 | Wo wohnen die Arbeiter? | **A** Reiter heißt WIRTSCHAFT statt GEBÄUDE, Arbeiter stehen oben und sind beim Öffnen sofort sichtbar. **B** Zurück in den Reiter SOLDATEN als Karte neben dem Rekruten (ein Klick, aber Wirtschaft und Armee wieder gemischt). **C** Bleibt wie heute, nur öffnet GEBÄUDE auf „Wirtschaft" statt auf „Fabrik". | **A – ENTSCHIEDEN** | Du willst in Runde 1 fünf Arbeiter kaufen. A: Klick auf WIRTSCHAFT, die Karte „Arbeiter" steht oben. Heute: Klick auf GEBÄUDE, du siehst nur die Fabrik und musst „Wirtschaft" finden. |
| E2 | Was soll „Kaserne" bei den Gebäuden sein? | **A** Der Sprung-Knopf „Kaserne →" entfällt (der Reiter SOLDATEN steht direkt darüber). **B** Er bleibt wie gebaut. **C** Du meinst etwas anderes: ein Gebäude „Kaserne" mit eigener Wirkung (das wäre eine neue Regel und Benes Seite). | **A – ENTSCHIEDEN** | Heute steht neben „Fabrik" und „Wirtschaft" ein dritter Knopf „Kaserne →". Wer ihn klickt, landet im Reiter SOLDATEN und wundert sich, wo die Gebäude hin sind. |
| E3 | Wirtschaftsgebäude für 500.000 „ohne Wirkung" | **A** Karte bleibt sichtbar, der Kauf-Knopf ist gesperrt mit Text „kommt später". **B** Bleibt kaufbar wie heute. **C** Karte ganz ausblenden. (Die Server-Regel bleibt in jedem Fall; Bene bekommt Bescheid.) | **A – ENTSCHIEDEN** | Ein neuer Spieler klickt in Runde 1 auf „Bauen 500.000" und hat danach die Hälfte seines Geldes für nichts ausgegeben. |
| E4 | Tablet im Kampf | **A** Schrumpft auf etwa 120 px Höhe (vier Zeilen passen), mehr Feld sichtbar. **B** Bleibt 405 px hoch und fast leer. | **A – ENTSCHIEDEN** | Im Kampf zeigt das Tablet heute nur „Du 1 Einheiten, Gegner 1 Einheiten" und „Überspringen", verdeckt aber dieselbe Fläche wie mit allen Kaufkarten. |

### Block 2

| Nr. | Frage | Optionen mit Wirkung | Entschieden | Beispiel |
|---|---|---|---|---|
| E5 | Konsole kompakter | **A** Beschriftungen GELD, KOSTEN/RD., EINNAHMEN/RD. sitzen im Rahmen der Anzeige; Konsole 28 px niedriger; eigene Hälfte 89,8 statt 87,3 % sichtbar. **B** Bleibt 430 px hoch, nur die Schrift wird auf 15 px vergrößert (Pflicht wegen 8,1 px bei 1024x768). | **A – ENTSCHIEDEN** | Heute steht „GELD" als eigene kleine Zeile über der grünen Zahl. Bei A steht das Wort oben links im Rahmen der Zahl, wie eine Beschriftung auf einem Messgerät. |
| E6 | Schmales Fenster (unter 780 px) | **A** Konsole bekommt eine zweite Zeile mit Schritt, Kosten und Einnahmen (22 px mehr). **B** Bleibt einzeilig; diese Angaben fehlen dort. | **A – ENTSCHIEDEN** | Du spielst im halben Browserfenster. „Bereit" ist grau. Bei B steht nirgends, warum; bei A steht darunter „Waffen ausgeben". |

## Stand

- 13.12.2026: E1 bis E6 entschieden (alle Option A): Reiter WIRTSCHAFT mit Arbeitern oben; Sprung-Knopf „Kaserne →" entfällt; Wirtschaftsgebäude sichtbar, Kauf gesperrt (Bene informieren); Tablet im Kampf etwa 120 px hoch; Konsolen-Beschriftung im Rahmen (−28 px); schmale Konsole zweizeilig. Der Plan ist bau-bereit.
- 13.12.2026: Kritik geschrieben. Kein Code geändert, nichts committet. Belege `docs/packages/img/menue-kritik-*.jpg` (14 Dateien).
- 13.12.2026 **K1 bestanden:** `test/layout-check.mjs` (neu; prüft Überlappung, abgeschnitten, ragt raus, Text über Text, Schrift, Knopfgröße über 4 Größen × de/en × 5 Reiter × leer/voll + Platzieren, Bereit, Kampf; Layout-Koordinaten statt Bildschirmrechtecke). Am heutigen Stand **rot: 1692 Treffer** — 1600x900: 26 Knopfüberlappungen, 21 abgeschnitten, 44 ragt raus, 238 Inhalt abgeschnitten; 1024x768 zusätzlich 78 × Schrift (GELD 8,4 px); 760x900: Fahrzeuge und Forschung rollen. Treffer F1 bis F4, F11, F14 bestätigt. Aufruf `node test/layout-check.mjs` (Umgebung SIZES, LANGS, FILLS, SHOTS=1). Hinweis: `accept-menu.mjs` bleibt für Informationsbedarf und Feldanteil, die vier Prüfungen stehen im neuen Skript.
- 13.12.2026 **K2 bestanden:** FAHRZEUGE in vier Spalten × zwei Zeilen, Karten quer (Zeile 1 Symbol, Name, Besatzung, Besitz; Zeile 2 Preis; Zeile 3 „fehlt n“ vollständig; Zeile 4 Werte), Luftschlag als Streifen über die volle Breite; Sonderregel für schmale Fenster entfernt (`tab-tech.css`, `tab-tech.js` unverändert). **Abweichung:** Kartenhöhe 72 px mit „fehlt“ in eigener Zeile statt 58 px mit Preis und „fehlt“ nebeneinander (zusammen 161 > 140 px Breite); Inhalt 275 von 279 px. Prüfskript FAHRZEUGE: 0 Treffer bei 1600x900, 1366x768, 1024x768, 760x900 (de/en, leer/voll); Rest-Treffer dort nur Konsole (K6, K7). Gesamtzähler jetzt 1420 (vorher 1692). vitest 143/143. Bilder `menue-k2-*.png`.
- 13.12.2026 **K3 bestanden:** FORSCHUNG zwei Zeilen à 100 px (vorher 120), Karte als Raster (Symbol+Name, Preis+Stufenbalken, „fehlt“, Leben, Schaden), Legende eine Zeile unter dem Raster statt neunter Karte (`tab-research.css`, `tab-research.js`); im schmalen Fenster Inhaltshöhe 279 statt 269 px (`tablet.css`), Fahrzeugnamen 12 px (`tab-tech.css`). Prüfskript FORSCHUNG und FAHRZEUGE: 0 Treffer bei allen vier Größen, de/en, leer/voll (Rest: Konsole). Gesamtzähler 398 (vorher 1420). vitest 143/143. Bild `menue-k3-*.png`.
- 13.12.2026 **K4 bestanden:** Hof-Zeile: Verkaufen steht rechts mit dem Wort „verkaufen:“ und je einem Knopf je Waffenart und für Rekruten („AK +10.000“, „Rekrut +10.000“), die Aufstellen-Knöpfe tragen keinen Verkauf mehr, der Zähler „Rekrut n“ entfällt (`tab-personal.js`, `tab-personal.css`). `data-a` `sell` unverändert. Neue Erwartung in `price.test.ts` (R1: „verkaufen:“, kein `p-static`). Prüfskript SOLDATEN: 0 Treffer bei allen Größen (Rest: Konsole). vitest 143/143. Bild `menue-k4-*.png`.
- 13.12.2026 **K6 bestanden:** Konsole: GELD, KOSTEN/RD., EINNAHMEN/RD. sitzen als Beschriftung im Rahmen ihrer Anzeige (15 px statt 12; bei 1024x768 10,2 px), Tasten 72 statt 80 px, Konsole 378 px hoch (vorher 430, Ziel ≤ 402), Kosten 0 zeigt eine rote Anzeige statt dunkel (`console.css`, `console.js`); Gegner-Status kürzer („Gegner stellt auf“, „Opponent deploys“, „Battle running“; `tablet-head.js`). **Abweichung:** Die Beschriftung überlappt den oberen Rahmenrand (Legende wie bei einem Fieldset) statt innen zu liegen, weil im Rahmen oben kein Platz ist; die Null der Kostenanzeige erscheint als „$00.000.000“ (die Anzeige leuchtet alle Stellen bei 0, wie bei Einnahmen 0) — Aussehen bitte ansehen. Prüfskript: keine Schrift-, Abschneide- und Überlappungstreffer mehr in Konsole und Reitern SOLDATEN, FAHRZEUGE, FORSCHUNG bei 1600x900, 1366x768, 1024x768. vitest 143/143. Bilder `menue-k6-*.png`.
- 13.12.2026 **K5 bestanden (Code, e2e läuft in K9):** Reiter heißt WIRTSCHAFT/ECONOMY (`tBldg` in `game.js`, Hilfetext in `base.js`), öffnet auf einer Ansicht mit „1 · ARBEITER“ oben und darunter nebeneinander „2 · FABRIK“ und „3 · WIRTSCHAFTSGEBÄUDE“; Sprung-Knopf „Kaserne →“ und die Segmente entfallen, solange die Fabrik nicht gebaut ist (danach zwei Segmente „Arbeiter und Gebäude | Fabrik“, Knopf „Waffen bauen →“); Wirtschaftsgebäude sichtbar, Kauf gesperrt mit „kommt später“ / „ohne Wirkung“ (Server-Aktion `eco` unverändert, nichts gelöscht — Bene bekommt Bescheid); Klick auf die Anzeige EINNAHMEN/RD. öffnet den Reiter (`console.js` Ereignis `hf:open-tab`, `game.js`). Id `bFac` und `data-cat` fac:factory/fac:eco bleiben. Geänderte Tests mit Begründung: `menue-tabs.test.ts` (Abschnittsnamen, kein `data-goto`/Kaserne, Wirtschaftskarte gesperrt), `e2e.mjs` (Wirtschaftsgebäude per direkter Server-Aktion, weil der Knopf gesperrt ist; kein Klick auf das Segment `fac:eco`). Prüfskript: 0 Treffer in allen Reitern bei 1600x900, 1366x768, 1024x768; 760x900 nur noch schmale Konsole. vitest 143/143. Bilder `menue-k5-*.png`. **Abweichung:** Der Arbeiter-Block ist eine einzelne Karte links, rechts daneben bleibt Leerraum.
- 13.12.2026 **K7 bestanden:** schmale Konsole (<780 px) in zwei Zeilen: Zeile 1 RUNDE+Zeit │ Geld │ vier Tasten, Zeile 2 Schritt │ Kosten │ Einnahmen │ Gegner-Status (`console.css`, `#cStat` per `display:contents`). Prüfskript 760x900 de+en leer+voll, alle Reiter: 0 Treffer. vitest 143/143. Bilder `menue-k7-*.png`. **Abweichung:** Tasten sind mit ca. 35 × 46 px schmal (Beschriftung klein, aber Knopfgröße ≥22 px); Geldanzeige 28 px hoch statt 34, sonst bekämen die Tasten noch weniger Platz. Feldanteil-Messung gesammelt in K9.
- 13.12.2026 **K8 bestanden:** Tablet im Kampf nur noch so hoch wie sein Inhalt (Streifen, vorher fest 405 px): Titel+Zeit, Balken, Zähler, Hinweis, Überspringen (`tablet.css`, `tablet-battle.css`; Ids `#skip #sp #rep` unverändert); Platzierphase bleibt 640 × 405. Prüfskript 4 Fenstergrößen × de/en × leer/voll inkl. Kampf: 0 Treffer. Feldanteil mit offenem Reiter (`accept-menu.mjs`, 1600x900): de 76 %, en 74 %; im Kampf liegt das Tablet nur noch unten rechts als Streifen (Bild `menue-k8-1600x900-de-kampf.png`, `menue-k8-760x900-de-kampf.png`). **Abweichung:** kein Vorher/Nachher-Rasterwert für den Kampf gemessen (Bild als Beleg). vitest 143/143.
- 13.12.2026 **K9 bestanden (Abnahme):** `node test/layout-check.mjs` bei 1600x900, 1366x768, 1024x768, 760x900, de+en, alle Reiter, leer+voll, Platzieren/Bereit/Kampf: LAYOUT GRÜN, 0 Treffer. `npx vitest run` 143/143. e2e auf Kopie (Port 8798): 23/23 grün inkl. „Abnahme Menue“. `npx tsc --noEmit`: nur der bekannte Fehler `test/instruments.test.ts(4,8) TS7016`. `CLAUDE.md`: Reiter heißt WIRTSCHAFT. Von Bene nichts Neues (origin/main ohne neue Commits).

## Definition of Done

- [x] E1 bis E6 von Ben beantwortet und hier eingetragen (13.12.2026, alle Option A).
- [x] K1 bis K9 gebaut, je Paket Test und Bild.
- [x] Prüfskript: 0 Überlappungen, 0 abgeschnittene Texte, 0 Texte außerhalb, bei vier Größen, de und en.
- [x] `npx vitest run` grün, e2e „Abnahme Menue" auf einer Kopie grün.
