# Arbeitspaket: Reiter KAUFEN und AUSRÜSTEN (Plan, kein Code)

> Planer: Fable-Sitzung, 13.12.2026. Auftrag: `docs/packages/menue-kaufen-ausruesten-prompt.md`.
> Stand des Zweigs beim Planen: `feature/three-engine`, Spitze `9622769`. `origin/main` ist 4 Commits voraus (siehe 1.3).
> Der Bauer bekommt nur diese Datei. Jedes Maß hier ist in Design-Pixeln des Tablets (640 × 405) angegeben
> und im Browser gemessen, außer es steht „Annahme“ daneben.

**Problem:** Der Reiter SOLDATEN mischt drei Tätigkeiten (kaufen, Waffen ausgeben, aufs Feld stellen). Rekruten und Waffen stehen
ohne Abstand nebeneinander. Gekaufte Waffen erscheinen als Knopf-Reihe nebeneinander. Fahrzeuge werden in einem zweiten Reiter
gekauft, bemannt und aufgestellt. Mit drei Waffensorten im Lager ist SOLDATEN heute schon 9 px zu hoch (Inhalt 284, Platz 275),
die Hof-Zeile ist unten abgeschnitten.

**Intent:** Zwei klar getrennte Tätigkeiten: KAUFEN (alles, was Geld kostet) und AUSRÜSTEN (alles Gekaufte verteilen und aufs Feld bringen).

**Goal:** Die Reiter KAUFEN und AUSRÜSTEN ersetzen SOLDATEN und FAHRZEUGE. Jede Funktion steht genau einmal (Tabelle in Abschnitt 3).
`node test/layout-check.mjs` meldet 0 Treffer bei 1600x900, 1366x768, 1024x768, 760x900, Deutsch und Englisch, einschließlich der
neuen künstlich vollen Zustände (Abschnitt 6). `npx vitest run` ist grün, „Abnahme Menue“ in `test/e2e.mjs` läuft auf einer Kopie grün.

---

## 1. Ist-Stand (gemessen 13.12.2026)

### 1.1 Rahmen, der bleibt

| Bereich | Lage x,y | Größe | Bemerkung |
|---|---|---|---|
| Tablet | – | 640 × 405 | beim Platzieren 440 hoch (`#tablet.placing`) |
| Reiterleiste `#dock` | 11,7 | 614 × 33 | |
| Bestandsleiste `#army` | 11,45 | 614 × 29 | sechs Zahlen |
| Platzier-Streifen `#place` | 11,79 | 614 × 30 | nur beim Platzieren, schiebt den Inhalt 35 px nach unten |
| Inhalt `#shop` | 15,81 | **606 × 275** | bei 760x900 (flaches Layout) **596 × 275** |
| Befehlsleiste `#cmd` | 11,363 | 614 × 30 | „Alle Einheiten: Reparieren, Rückzug“ |

Maßstab des Tablets (`--ts` = Breite zwischen 540 und 760 px, geteilt durch 640): 1,05 bei 1600x900; 0,90 bei 1366x768; 0,84 bei 1024x768; 1 bei 760x900.
Darum gilt: Schrift im Entwurf mindestens 12 px (ergibt 10,1 px bei 1024x768), Knopf mindestens 27 px (ergibt 22,8 px); der Entwurf nimmt 28 px (23,6 px).

Befehl: `node ist.mjs` (Wegwerf-Skript im Scratchpad, Playwright + Edge gegen `localhost:8799`).

### 1.2 Befunde am heutigen Stand

| Nr. | Befund | Beleg | Schwere |
|---|---|---|---|
| B1 | SOLDATEN ist mit drei Waffensorten im Lager 9 px zu hoch, die Hof-Zeile ist abgeschnitten | `shopClient 606x275 scroll 284`; Bild `img/menue-ka-ist-soldaten.png` | A |
| B2 | Rekruten-Karte und Waffenkarten stehen 5 px auseinander, nur die Überschrift trennt | Karten bei x=15 und x=112 (Breite 92) | B |
| B3 | Gekaufte Waffen als Knöpfe nebeneinander: „AK 2 → Rekrut ×1“, „PzF 1 → Rekrut ×1“ mit Kürzeln | Bild `img/menue-ka-ist-soldaten.png` | B |
| B4 | Stellplatz-Knopf sagt nicht, was der Klick tut („MG-Nest 1“ mit Balken) | Bild `img/menue-ka-ist-fahrzeuge.png` | B |
| B5 | Besitzt man einen Kampfpanzer, wird der Name auf der Kaufkarte abgeschnitten (Name 71 px, Platz 60 px), weil Besatzungspunkte und Bestandszahl in derselben Zeile stehen. Das Prüfskript sieht es nicht, weil sein Zustand „voll“ nur MG-Nest und PaK kauft | Prototyp-Messung `ABGESCHNITTEN .k-name:Kampfpanzer 71>60` | B |

### 1.3 Neu von Bene auf `origin/main` (noch nicht gemergt)

`git log --oneline HEAD..origin/main` zeigt 4 Commits (`b1dc4ba`, `e4a9b5f`, `a224ddb`, `1e711f6`). Für das Menü wichtig:

1. **Forschung ist entfernt** (Reiter FORSCHUNG, Aktion `upgrade`, `tab-research.js/.css`). Auf `main` gibt es drei Reiter. Das widerspricht dem Auftrag „FORSCHUNG bleibt“. Ben hat entschieden (E1): Die Forschung kommt wieder hinein → Pakete K10 und K10b.
2. **Höchstens 5 Gebäude** (Artillerie, MG-Nest, PaK) gleichzeitig im Feld, neuer Fehlertext `structures`.
3. Reparieren kostet 70 % des fehlenden Werts; Balance-Werte; `test/e2e.mjs`, `test/price.test.ts`, `test/menue-tabs.test.ts` geändert.
4. Level-up und Kopfgeld sind wieder entfernt.

Der Merge ist Paket K10 und geht allem anderen voraus; die Forschung kommt in K10b zurück. Benes Reiternamen auf `main` (GEBÄUDE) und unsere (WIRTSCHAFT) kollidieren in
`public/game.js` Zeile 60, 61, 64 und in `CLAUDE.md`: beide Seiten lesen, WIRTSCHAFT (K5 der Kritik 2) und Benes neue Texte behalten.

---

## 2. Soll-Bilder

Belegbilder des Prototyps (echte Seite, echte Karten, neue Anordnung eingespritzt): `docs/packages/img/menue-ka-*.png`.

### 2.1 Reiterleiste

```
[ KAUFEN ] [ AUSRÜSTEN ● ] [ WIRTSCHAFT ] [ FORSCHUNG* ]        * fehlt zwischen K10 und K10b
[ BUY ]    [ DEPLOY ● ]    [ ECONOMY ]    [ RESEARCH* ]
```

- Ids bleiben: `bUni` = KAUFEN (innerer Schlüssel `uni`), `bBld` = AUSRÜSTEN (`bld`), `bFac`, `bRes`. Keine Test-Zeile hängt am Namen einer Id.
- Symbole: KAUFEN `coin`, AUSRÜSTEN `soldier`, WIRTSCHAFT `factory` (wie heute).
- ● = Punkt 7 × 7 px, Farbe `#ffb347` (dieselbe wie „nächster Schritt“ in `#army`), mit `title` und `aria-label` „hier geht es weiter“ / "next step here".
  Er steht an AUSRÜSTEN, wenn `nextStep()` einen der Werte `issue`, `crew`, `deploy`, `aim` liefert, und an KAUFEN bei `buy`. Sonst nirgends.
- Gemessen: Die Leiste läuft in keiner Größe über (`dock 614/614`, bei 760x900 `604/604`).

### 2.2 KAUFEN (Inhalt 606 × 275, gemessen 273 hoch)

```
y=0   REKRUTEN            │ WAFFEN ins Waffenlager                 JE KLICK [x1][x5][x10]   Kopf 28
y=28  ┌─────────────┐     │ ┌──────────────┐┌──────────────┐┌──────────────┐
      │ Rekrut   x10│     │ │ AK-47     x10││ Panzerf.  x10││ Schrot    x10│               Karten 72
      │ 100.000 $   │     │ │ 500.000 $ [2]││ 1 Mio $   [1]││ 600.000 $ [2]│
      │ fehlt 70.000│     │ │ fehlt 470.000││ fehlt 970.000││ fehlt 570.000│
      │ ♥100    »55 │     │ │ ✹15     ↦255 ││ ✹100    ↦650 ││ ✹25 ♥65 ↦77  │
y=100 └─────────────┘     │ └──────────────┘└──────────────┘└──────────────┘
      140 breit        17 Lücke, Linie bei x=148        3 × 147 breit, Abstand 4
y=104 ───────────────────────────────────────────────────────────────────────   Linie 1 px, je 2 Rand
y=109 FAHRZEUGE · STELLUNGEN · LUFTSCHLAG  Besatzung kommt aus freien Rekruten     Kopf 16
y=125 ┌Kampfpanzer ●●●┐┌Artillerie ●●●┐┌Hubschr.    ●●┐┌Flugabwehr  ●●┐           Reihe 72
      │500.000 $   [1]││400.000 $     ││600.000 $     ││300.000 $     │
      │fehlt 470.000  ││fehlt 370.000 ││fehlt 570.000 ││fehlt 270.000 │
      │✹60 ♥700 ↦600  ││…             ││…             ││…             │
y=201 ┌Minigun     ●●┐┌MG-Nest     ●●┐┌PaK         ●●┐┌Luftschlag     ┐           Reihe 72
      │…             ││…          [1]││…          [1]││1,5 Mio $      │
      │              ││              ││              ││fehlt 1,47 Mio │
      │              ││              ││              ││✹12 × 300  ↦130│
y=273 └──────────────┘└──────────────┘└──────────────┘└───────────────┘
      4 Spalten je 148,5 breit, Abstand 4
```

Englisch: `RECRUITS` · `WEAPONS to the armoury` · `PER CLICK` · `VEHICLES · EMPLACEMENTS · AIR STRIKE crew comes from free recruits`.

Höhenrechnung: 28 + 72 = 100 · Abstand 2 · Linie 5 · Abstand 2 · 16 + 72 + 4 + 72 = 164 · Summe **273 ≤ 275**.

Regeln:

1. Die Lücke zwischen Rekruten und Waffen ist 17 px breit mit einer senkrechten Linie (1 px) in der Mitte. Das ist Bens Wunsch 1.
2. Alle zwölf Karten haben dasselbe Querformat wie die Fahrzeugkarten aus K2 (Zeilen 20 / 17 / 13 / 14 px: Name · Preis · „fehlt …“ · Werte).
3. Auf jeder Karte: Zeile 1 rechts steht bei Rekrut und Waffen die Menge (`x5`, `x10`), bei Fahrzeugen stehen dort die Besatzungspunkte.
   Die Bestandszahl (`.k-own`, im Lager oder auf Stellplatz und Feld) steht in Zeile 2 rechts neben dem Preis. Das behebt B5.
4. Die Mengenwahl `x1 x5 x10` gilt wie heute nur für Rekruten und Waffen. Sie steht darum im Kopf der oberen Zeile, nicht über den Fahrzeugen.
5. Der Luftschlag ist die achte Karte im Fahrzeug-Raster. Werte-Zeile: „12 × 300“ und „130“; das Wort „Radius“ steht nur im Tooltip
   (mit Wort ragt die Zeile 17 px aus der Karte: gemessen).
   **Kauf und Ziel stehen beide in KAUFEN (E7), auf derselben Karte:** Vor dem Kauf ist sie die Kaufkarte (`data-a={"type":"strike"}`, `data-kit="strike"`).
   Nach dem Kauf ist dieselbe Karte der Ziel-Knopf (`data-t="1"`, `data-kit="aim"`, Klassen `kcard tt-aim`, mit Ziel zusätzlich `tt-done`):
   Zeile 2 „Ziel setzen“ / „Ziel ändern“ mit Symbol `pin`, Zeile 3 „kein Ziel“ (rot) / „✓ Ziel steht“, Zeile 4 die Werte.
   Englisch: "Set target" / "Move target", "no target" / "✓ target set". Der längere Text „gekauft · Ziel steht“ ist 3 px zu breit (gemessen 140 > 137).
   So bleibt es bei acht Karten; eine neunte ist nicht nötig. Bild `img/menue-ka-1600x900-de-kaufen-ziel.png`.
6. Sperren bleiben wie heute: Fahrzeug ohne freie Rekruten gesperrt mit „n Rekr. fehlen“, Limit `n/60`, `n/20`, außerhalb der Aufstellung „bereit“ / „wartet“.
7. Kommt ein achter Fahrzeugtyp von Bene dazu, ist das Raster voll. **Annahme, nicht gemessen:** dann fünf Spalten (Karten 118 breit, Abstand 4)
   mit den Kurznamen aus `SHORT`. Der Bauer misst das mit dem Prüfskript; passt es nicht, fragt er Ben.

### 2.3 AUSRÜSTEN (Inhalt 606 × 275, gemessen 173 bis 263 hoch)

```
y=0   1 · SOLDATEN               [x1][x5][x10] [♟ Alle bewaffnen 4] [Rekrut verk. +10.000]   Kopf 28
y=30  ⌐ AK-47          Lager 2 [ an Rekrut ×1 ]  Hof 2 [ aufs Feld ×1 ] [verk. +10.000]      Zeile 28
y=60  ⊸ Panzerfaust    Lager 1 [ an Rekrut ×1 ]  Hof 0                                       Zeile 28
y=90  ═ Schrotflinte   Lager 2 [ an Rekrut ×1 ]  Hof 0                                       Zeile 28
      20  Name (Rest)   58       118               46     110             104    Spalten, Abstand 4
y=120 ───────────────────────────────────────────────────────────────────────  Linie 1 px, je 2 Rand
y=127 2 · FAHRZEUGE  bemannen → Feld                                                          Kopf 16
y=145 ▣ MG-Nest  ×1 ▬ [aufs Feld][verk.]    │  ▣ PaK      ×1 ▬ [aufs Feld][verk.]            Zeile 28
      20 Name(Rest) 22 22   84      44      8 Abstand, zwei Spalten
```

Voll (alle sieben Fahrzeugtypen, zwei davon ohne Besatzung, drei Sorten; kein freier Rekrut): gemessen **263 ≤ 275**, Bild `img/menue-ka-1024x768-de-ausruesten-seiten.png`:

```
1 · SOLDATEN               [x1][x5][x10] [♟ Alle bewaffnen 0] [Rekrut verk. +10.000]
⌐ AK-47          Lager 12 [ 1 Rekrut fehlt ]  Hof 3 [ aufs Feld ×1 ] [verk. +10.000]
⊸ Panzerfaust    Lager 12 [ 1 Rekrut fehlt ]  Hof 3 [ aufs Feld ×1 ] [verk. +10.000]
═ Schrotflinte   Lager 12 [ 1 Rekrut fehlt ]  Hof 3 [ aufs Feld ×1 ] [verk. +10.000]
─────────────────────────────────────────────────────────────────────────
2 · FAHRZEUGE  bemannen → Feld
▣ Kampfpanzer ×1 ▬ [aufs Feld][verk.] │ ▣ Kampfpanzer ×1 ▬ [3 fehlen ][verk.]
▣ Artillerie  ×1 ▬ [aufs Feld][verk.] │ ▣ Hubschr.    ×1 ▬ [aufs Feld][verk.]
▣ Hubschr.    ×1 ▬ [2 fehlen ][verk.] │ ▣ Flugabwehr  ×1 ▬ [aufs Feld][verk.]
▣ Minigun     ×1 ▬ [aufs Feld][verk.] │   weitere               [ → 1/2 ]
```

Englisch: `1 · SOLDIERS` · `Arm everyone 4` · `sell recruit +10,000` · `Stock 2` · `to recruit ×1` · `Yard 2` · `deploy ×1` · `sell +10,000` ·
`2 · VEHICLES crew → field` · `deploy` · `crew` · `3 missing` · `sell` · `more` · `1 recruit missing` / `2 recr. missing`.

**Zeile je Waffensorte** (Bens Wunsch 2: untereinander; von links nach rechts gelesen ist die Zeile der Ablauf Lager → Rekrut → Feld):

| Spalte | Breite | Inhalt | Verhalten |
|---|---|---|---|
| 1 | 20 | Waffensymbol 16 px | |
| 2 | Rest (126 bei 606, 116 bei 596) | Name fett: „AK-47“, „Panzerfaust“, „Schrotflinte“ / "Shotgun"; Fabrik-Zusätze als Symbole 12 px dahinter | Ab zwei Zusätzen der Kurzname („AK“, „PzF“, „Schrot“ / "Shotgun"), voller Name im Tooltip |
| 3 | 58 | „Lager **n**“ / "Stock **n**", rechtsbündig | |
| 4 | 118 | Knopf „an Rekrut ×n“, n = `issuePlan(k, qty, st).n`, `data-a={"type":"arm","w":k,"n":n}` | Kein Rekrut frei: Knopf gesperrt, rot, Text „1 Rekrut fehlt“ / „n Rekr. fehlen“, Tooltip mit Preis wie heute. Lager 0: Feld leer |
| 5 | 46 | „Hof **n**“ / "Yard **n**" | n = bewaffnete Soldaten dieser Sorte in der Basis |
| 6 | 110 | Knopf „aufs Feld ×n“, n = min(Menge ≥ 5 ? 5 : 1, Hof), `data-s={"key":"<kit>x<n>","t":"sol","w":kit,"n":n}` | gewählt: Klasse `k-on`. Hof 0: Feld leer |
| 7 | 104 | Knopf „verk. +10.000“, `data-a={"type":"sell","id":<erster Soldat der Sorte>}` | Tooltip „Verkaufen +10.000 $ (Waffe geht ins Lager)“. Hof 0: Feld leer |

Reihenfolge der Zeilen: erst `Object.keys(WEAPONS)`, dann Fabrik-Sorten. Eine Zeile gibt es für jede Sorte mit Lager > 0 oder Hof > 0.

**Kopf 1:** „1 · SOLDATEN“ · Mengenwahl ohne Wort (Tooltip „Menge für Ausgeben und Aufstellen (Aufstellen höchstens 5)“) ·
„Alle bewaffnen n“ (`armAll`, n = min(freie Rekruten, Waffen im Lager), gesperrt bei 0) · „Rekrut verk. +10.000“ (`sell` mit der Id eines freien Rekruten, gesperrt ohne freien Rekruten).

**Zelle je Fahrzeugtyp** (zwei Spalten, Abstand 8; Spalten 20 | Rest | 22 | 22 | 84 | 44, Abstand 4). Mit dem Verkaufen-Knopf (E3) bleiben für den Namen
81 px (bei 596 Breite 76 px), darum gelten die Kurznamen der Kaufkarten: „Hubschr.“, „Minigun“, „PaK“; englisch "Tank", "Minigun", "Anti-air", "Anti-tank". Der volle Name steht im Tooltip.

| Lage | Knopf (84 breit) | Nutzlast |
|---|---|---|
| Fahrzeuge dieses Typs mit voller Besatzung | „aufs Feld“ / "deploy" | `data-s={"key":"v<id>","t":t,"id":id}`, `data-kit="park"`, `data-veh=t`; gewählt `k-on` |
| Fahrzeuge ohne volle Besatzung, genug freie Rekruten | „bemannen“ / "crew" (Tooltip: „n Rekruten steigen ein“) | `data-a={"type":"man","id":id}`, `data-kit="man"`, `data-veh=t` |
| Fahrzeuge ohne volle Besatzung, zu wenig Rekruten | gesperrt, rot: „1 fehlt“, „n fehlen“ / "n missing" (Tooltip „n Rekruten fehlen“) | – |

- Hat ein Typ besetzte **und** unbesetzte Fahrzeuge, bekommt er **zwei Zellen** (eine „aufs Feld“, eine „bemannen“). Der frühere Symbol-Knopf ohne Wort entfällt.
- Jede Zelle: Symbol, Name, „×n“ (Fahrzeuge in dieser Zelle), Lebensbalken 22 × 6 des schwächsten (rot unter 50 %, Tooltip „Leben n %“), Hauptknopf, Knopf „verk.“ / "sell" 44 breit.
- „verk.“ verkauft das Fahrzeug, auf das der Hauptknopf wirkt: `data-a={"type":"sell","id":id}`, `data-kit="sell"`, `data-veh=t`. Tooltip mit dem Betrag wie im Fenster über der Einheit
  (`Math.round(hp * UNITS[t].c)`, Text „Verkaufen +250.000 $“). Der Knopf im Fenster über der Einheit bleibt (`base.js` `yardActions`).
- Mehr als acht Zellen: sieben Zellen und als achte „weitere“ mit dem Knopf „→ 1/2“ (`data-seg="park"`, blättert wie bei den Sorten). Gemessen mit zehn Zellen.

**Leere Zustände:** kein Lager und kein Hof: eine Textzeile 28 hoch „Nichts im Lager und im Hof – im Reiter KAUFEN kaufen“ /
"Nothing in stock or yard – buy in the BUY tab". Kein Fahrzeug: „kein Fahrzeug auf dem Stellplatz“ / "no vehicle in the motor pool".

**Viele Sorten (Fabrik):** Die Zahl der Zeilen richtet sich nach den Fahrzeug-Zeilen. L = max(1, aufgerundet(min(Zellen, 8) / 2)).

| Fahrzeug-Zeilen L | Zellen | Waffen-Zeilen R = abgerundet((222 − 30·L) / 30) | Höhe gesamt |
|---|---|---|---|
| 1 | 0 bis 2 | 6 | 263 |
| 2 | 3 bis 4 | 5 | 263 |
| 3 | 5 bis 6 | 4 | 263 |
| 4 | 7 und mehr | 3 | 263 |

Gibt es mehr Sorten als R, zeigt der Reiter R − 1 Sorten und als letzte Zeile „weitere Sorten“ mit dem Knopf „→ 1/3“ (`data-seg="lager"`, blättert wie heute).
Gemessen mit sechs Sorten und acht Zellen: 263 hoch, 0 Treffer (Bild `img/menue-ka-1600x900-en-ausruesten-sorten6.png`).
Theoretisch gibt es 24 Sorten (3 Waffen × 8 Kombinationen aus Zielfernrohr, Schnellfeuer, Panzerbrechend).

### 2.4 Gemessene Ergebnisse des Prototyps

Befehl: `node proto.mjs` (Scratchpad; baut beide Reiter in der laufenden Seite aus den echten Karten von `personalTab` und `techTab`
und misst mit den Regeln von `test/layout-check.mjs`). 4 Größen × 2 Sprachen × 11 Zustände = 88 Zustände: **0 Treffer** (letzter Lauf nach Bens Antworten E1 bis E8).

| Fenster | `#shop` | KAUFEN hoch | AUSRÜSTEN hoch (normal / voll) | kleinste Schrift | kleinster Knopf |
|---|---|---|---|---|---|
| 1600x900 | 606 × 275 | 273 | 173 / 263 | 12,6 px | 29,4 px |
| 1366x768 | 606 × 275 | 273 | 173 / 263 | 10,8 px | 25,1 px |
| 1024x768 | 606 × 275 | 273 | 173 / 263 | 10,1 px | 23,6 px |
| 760x900 | 596 × 275 | 273 | 173 / 263 | 12 px | 28 px |

Die elf Zustände: KAUFEN (normal, x10 mit zu wenig Geld, ohne freien Rekruten, alle Typen im Besitz, Luftschlag gekauft mit Ziel), AUSRÜSTEN (normal, x5, ohne freien Rekruten,
alle sieben Fahrzeugtypen + zweiter Kampfpanzer, sechs Sorten, zehn Zellen mit Blättern).
Die Reiterleiste läuft auch mit DEPLOY nicht über (`dock 614/614`).

### 2.5 CSS des Prototyps (gemessen, als Vorlage für `tab-buy.css` und `tab-equip.css`)

Die Karten-Regeln `.tt .tt-grid .kcard …` aus `public/tab-tech.css` (Abschnitt „menu repair K2“) gelten unverändert weiter; sie ziehen in `tab-buy.css` um.

```css
/* KAUFEN: Wurzel <div class="buy tt"> */
.buy{display:flex;flex-direction:column;gap:2px}
.buy .by-top{display:grid;grid-template-columns:140px minmax(0,1fr);column-gap:17px;position:relative}
.buy .by-top::before{content:'';position:absolute;left:148px;top:2px;bottom:0;width:1px;background:hsl(calc(190.6 + var(--ui-dh,0)) calc(62.83% * var(--ui-sat,1)) 44.31% / .55)}
.buy .by-h{display:flex;align-items:center;gap:8px;height:28px}
.buy .by-h .tt-sec{height:28px;line-height:28px}
.buy .by-h .k-qty{margin-left:auto}
.buy .by-g .tt-grid{grid-template-columns:repeat(var(--n,4),minmax(0,1fr))}   /* --n: 1 Rekrut, 3 Waffen, 4 Fahrzeuge */
.buy .by-line{height:1px;margin:2px 0;background:hsl(calc(190.6 + var(--ui-dh,0)) calc(62.83% * var(--ui-sat,1)) 44.31% / .55)}
.buy .tt-grid .kcard .k-q{grid-area:1/3/2/5;align-self:center;justify-self:end;margin:0}
.buy .tt-grid .kcard .k-own{grid-area:2/3/3/5;align-self:center;justify-self:end;margin:0}
.buy .tt-grid .kcard .k-stats.tt-strike{display:flex;flex-direction:row;justify-content:space-between}

/* AUSRUESTEN: Wurzel <div class="eq"> */
.eq{display:flex;flex-direction:column;gap:2px;font-family:'ShareTechMono','Courier New',ui-monospace,monospace;font-size:13px;color:var(--t-tx)}
.eq .eq-h{display:flex;align-items:center;gap:8px;height:28px}
.eq .eq-h.slim{height:16px}
.eq .eq-sec{font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--t-dim);white-space:nowrap}
.eq .eq-h small{font-size:12px;color:var(--t-dim);white-space:nowrap}   /* 12 px ist die Untergrenze: 10,1 px bei 1024x768 */
.eq .eq-h .k-qty{margin-left:auto}
.eq .eq-rows{display:flex;flex-direction:column;gap:2px}
.eq .eq-row{display:grid;grid-template-columns:20px minmax(0,1fr) 58px 118px 46px 110px 104px;column-gap:4px;align-items:center;height:28px;border-bottom:1px solid hsl(calc(190.6 + var(--ui-dh,0)) calc(62.83% * var(--ui-sat,1)) 44.31% / .25)}
.eq .eq-row svg,.eq .eq-cell svg{width:16px;height:16px}
.eq .eq-name{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:3px}
.eq .eq-n{white-space:nowrap;color:var(--t-dim);text-align:right}
.eq .eq-n b{color:var(--t-hi)}
.eq .eq-row .kchip,.eq .eq-cell .kchip{justify-content:center;min-width:0;width:100%;padding:0 4px}
.eq .kchip.eq-miss{color:#ff8f88;border-color:#ff8f88;opacity:1}
.eq .eq-line{height:1px;margin:2px 0;background:hsl(calc(190.6 + var(--ui-dh,0)) calc(62.83% * var(--ui-sat,1)) 44.31% / .55)}
.eq .eq-veh{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px}
.eq .eq-cell{display:grid;grid-template-columns:20px minmax(0,1fr) 22px 22px 84px 44px;column-gap:4px;align-items:center;height:28px;border-bottom:1px solid hsl(calc(190.6 + var(--ui-dh,0)) calc(62.83% * var(--ui-sat,1)) 44.31% / .25)}
.eq .eq-cell .kchip.wide{grid-column:5/7}   /* nur die Blätter-Zelle */
.eq .eq-cell .kchip.eq-sell{padding:0 2px}
.eq .eq-hp{display:inline-block;position:relative;width:22px;height:6px;box-sizing:border-box;border:1px solid var(--t-line-dim)}
.eq .eq-hp u{position:absolute;left:0;top:0;bottom:0;background:var(--t-tx)}
.eq .eq-empty{color:var(--t-dim);line-height:28px}
#dock button .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ffb347;margin-left:2px}
```

Hinweis zur Schrift: Die Hinweistexte im Kopf (`small`, 12 px) sind die kleinste Schrift; sie ergeben 10,1 px bei 1024x768. Kleiner darf nichts werden.

HTML-Gerüst KAUFEN:

```html
<div class="buy tt">
  <div class="by-top">
    <div class="by-g"><div class="by-h"><div class="tt-sec"><span>REKRUTEN</span></div></div><div class="tt-grid" style="--n:1">[Rekrut]</div></div>
    <div class="by-g"><div class="by-h"><div class="tt-sec"><span>WAFFEN</span><small>ins Waffenlager</small></div>[Mengenwahl]</div><div class="tt-grid" style="--n:3">[AK][PzF][Schrot]</div></div>
  </div>
  <div class="by-line"></div>
  <div class="by-g"><div class="tt-sec"><span>FAHRZEUGE · STELLUNGEN · LUFTSCHLAG</span><small>Besatzung kommt aus freien Rekruten</small></div>
    <div class="tt-grid" style="--n:4">[7 Fahrzeugkarten][Luftschlag: Kaufkarte oder Ziel-Knopf]</div></div>
</div>
```

HTML-Gerüst AUSRÜSTEN:

```html
<div class="eq">
  <div class="eq-h"><span class="eq-sec">1 · SOLDATEN</span>[Mengenwahl ohne Wort]<button class="kchip" data-a='{"type":"armAll"}'>…</button><button class="kchip" data-a='{"type":"sell","id":…}'>…</button></div>
  <div class="eq-rows"><div class="eq-row" data-kit-row="ak">[Symbol][Name][Lager n][Knopf][Hof n][Knopf][Knopf]</div>…</div>
  <div class="eq-line"></div>
  <div class="eq-h slim"><span class="eq-sec">2 · FAHRZEUGE</span><small>bemannen → Feld</small></div>
  <div class="eq-veh"><div class="eq-cell">[Symbol][Name][×n][Balken][Hauptknopf][verk.]</div>…</div>
</div>
```

---

## 3. Zuordnung: jede heutige Funktion → neuer Ort

| Nr. | Funktion | Server-Aktion / Haken | heute | neu |
|---|---|---|---|---|
| 1 | Rekrut kaufen | `recruit{n}` | SOLDATEN, 1 · Kaufen | **KAUFEN**, Gruppe Rekruten |
| 2 | Waffe ins Lager kaufen | `weapons{w,n}` | SOLDATEN, 1 · Kaufen | **KAUFEN**, Gruppe Waffen |
| 3 | Menge je Klick x1 / x5 / x10 | `data-qty` | SOLDATEN Kopf | **KAUFEN** Kopf (Rekruten, Waffen) und **AUSRÜSTEN** Kopf (Ausgeben, Aufstellen); je Reiter eigener Wert, Wechsel setzt auf x1 wie heute |
| 4 | Fahrzeug oder Stellung kaufen (auch PaK, MG-Nest) | `buy{t}`, `data-kit="vehicle"`, `data-veh` | FAHRZEUGE, 1 · Kaufen | **KAUFEN**, Gruppe Fahrzeuge |
| 5 | Luftschlag kaufen | `strike`, `data-kit="strike"` | FAHRZEUGE, 3 · Unterstützung | **KAUFEN**, achte Karte |
| 6 | Luftschlag: Ziel setzen / ändern | `data-t="1"`, `data-kit="aim"` | FAHRZEUGE, 3 · Unterstützung | **KAUFEN**, dieselbe achte Karte nach dem Kauf (E7) |
| 7 | Waffe an Rekruten ausgeben | `arm{w,n}` | SOLDATEN, 2 · Waffenlager | **AUSRÜSTEN**, Zeile der Sorte, Spalte 4 |
| 8 | Alle bewaffnen | `armAll` | SOLDATEN, 2 · Waffenlager | **AUSRÜSTEN**, Kopf 1 |
| 9 | Soldaten aufs Feld (1 oder bis 5) | `data-s{key,t:'sol',w,n}` | SOLDATEN, 3 · Hof | **AUSRÜSTEN**, Zeile der Sorte, Spalte 6 |
| 10 | Bewaffneten Soldaten verkaufen | `sell{id}` | SOLDATEN, 3 · Hof rechts | **AUSRÜSTEN**, Zeile der Sorte, Spalte 7 |
| 11 | Rekrut verkaufen | `sell{id}` | SOLDATEN, 3 · Hof rechts | **AUSRÜSTEN**, Kopf 1 |
| 12 | Weitere Sorten blättern | `data-seg` | SOLDATEN (Hof, Lager) | **AUSRÜSTEN**, letzte Waffen-Zeile (`data-seg="lager"`) und letzte Fahrzeug-Zelle (`data-seg="park"`, neu); `data-seg="hof"` entfällt, weil Hof und Lager eine Zeile sind |
| 13 | Fahrzeug bemannen | `man{id}`, `data-kit="man"` | FAHRZEUGE, 2 · Stellplätze | **AUSRÜSTEN**, Zelle des Typs |
| 14 | Fahrzeug aufs Feld | `data-s{key:'v<id>',t,id}`, `data-kit="park"` | FAHRZEUGE, 2 · Stellplätze | **AUSRÜSTEN**, Zelle des Typs |
| 15 | Fahrzeug verkaufen | `sell{id}` | nur im Fenster über der Einheit | **AUSRÜSTEN**, Knopf „verk.“ in jeder Fahrzeug-Zelle (E3, neu im Menü); der Knopf im Fenster über der Einheit bleibt |
| 15b | Soldat: Waffe abnehmen | `disarm` | Fenster über der Einheit | unverändert |
| 16 | Alles reparieren, Rückzug für alle | `cRepair`, `cRetreat` | Befehlsleiste `#cmd` | bleibt in `#cmd`, in jedem Reiter sichtbar |
| 17 | Rückzug / Aussteigen einzelner Einheiten im Kampf | Mehrfachbefehle (Bene) | Kampf-Streifen | unverändert |
| 18 | Platzier-Warteschlange, Abbrechen, „zurückholen“ (Bene) | `#place` | Streifen über dem Inhalt | unverändert |
| 19 | Arbeiter, Fabrik, Wirtschaftsgebäude | `hire`, Fabrik-Aktionen, `eco` | WIRTSCHAFT | unverändert (nur Text „Ausgeben: SOLDATEN“ wird „Ausgeben: AUSRÜSTEN“) |
| 20 | Forschung | `upgrade` | FORSCHUNG | bleibt (E1); nach Benes Merge erst mit K10b wieder da |

### 3.1 Bestandsleiste `#army` und Befehlsleiste `#cmd`

Beide bleiben, wo sie sind. Die sechs Zahlen ändern sich nicht. Neu ist nur, welchen Reiter ein Klick öffnet (`tab` in `armyStatus`):

| Zahl | öffnet | Grund |
|---|---|---|
| Rekruten frei | KAUFEN (`uni`) | die Zahl sagt, ob man nachkaufen muss |
| Waffenlager | AUSRÜSTEN (`bld`) | dort wird ausgegeben |
| Hof | AUSRÜSTEN (`bld`) | dort wird aufgestellt |
| Soldaten n/60 | KAUFEN (`uni`) | Limit betrifft den Kauf |
| Fahrzeuge n/20 | KAUFEN (`uni`) | Limit betrifft den Kauf |
| Feld | nichts | wie heute |

`test/army-status.test.ts` Zeile 53 und 54 erwarten `data-tab="uni"` und `data-tab="bld"`: bleibt wahr.
Tooltips in `ARMY_TEXT`: „im Reiter SOLDATEN an Rekruten ausgeben“ → „im Reiter AUSRÜSTEN …“ / "… in the DEPLOY tab".

### 3.2 Sprünge

| Auslöser | heute | neu |
|---|---|---|
| Klick auf die eigene Kaserne im Feld (`gotoMod('barracks')`) | SOLDATEN | AUSRÜSTEN (`bld`) (E5) |
| Klick auf Fabrik / Wirtschaftsgebäude | WIRTSCHAFT | unverändert |
| Klick auf eine Einheit im Hof oder auf dem Stellplatz (`game.js`, Zeile mit `u.yard&&S.ph==='dep'`) | Soldat → SOLDATEN, Fahrzeug → FAHRZEUGE | immer AUSRÜSTEN (`bld`) |
| Klick auf die Einnahmen in der Konsole (`hf:open-tab`, `fac`) | WIRTSCHAFT | unverändert |
| Kauf einer Fahrzeugkarte | Fahrzeug hängt am Zeiger, `#place` erscheint, Reiter bleibt | unverändert, Reiter bleibt KAUFEN |
| „an Rekrut“ in AUSRÜSTEN | Soldat hängt am Zeiger, `#place` erscheint | unverändert, Reiter bleibt AUSRÜSTEN |
| Tastenkürzel für Reiter | gibt es nicht (keine Zifferntaste ist belegt) | keine neuen (E6) |
| Kauf des Luftschlags | Ziel hängt am Zeiger, `#place` erscheint | unverändert, Reiter bleibt KAUFEN |
| Kein automatischer Reiterwechsel nach einem Kauf | – | der Punkt ● an AUSRÜSTEN zeigt, dass dort etwas wartet (E4) |

### 3.3 Platzieren und schmales Fenster

- Platzieren: Tablet 440 hoch, `#place` 30 hoch über dem Inhalt, `#shop` bleibt 606 × 275. Beide Reiter brauchen dafür keine eigene Regel.
- Schmales Fenster (< 780 px): Tablet flach, `#shop` 596 × 275. Gemessen: beide Reiter 0 Treffer. Ein Klick auf „aufs Feld“ klappt das Tablet zu wie heute (`if(S.sel&&isFlat())PN=null`).
- Zugeklappt (< 780 px) bleiben Reiterleiste, `#army`, `#cmd` sichtbar; ein Tipp auf KAUFEN oder AUSRÜSTEN öffnet den Inhalt.

---

## 4. Pakete K10 bis K14

Reihenfolge: **K10 → K11 → K12 → K13 → K14**; **K10b** (Forschung zurück) ist davon unabhängig und läuft, sobald Bene zugestimmt hat. Nach jedem Paket: `npx vitest run`, `npx tsc --noEmit` (ein alter Fehler in `test/instruments.test.ts` ist bekannt),
`node test/layout-check.mjs`, echter Screenshot bei 1600x900 auf Deutsch und Englisch ansehen. Vor jedem Paket `git fetch origin` und `git log --oneline HEAD..origin/main`.
e2e nur gegen eine Kopie des Repos. Dev-Server auf Port 8799 nicht neu starten. Kein Push ohne Bens Wort.

Zeilennummern beziehen sich auf den Stand `9622769`. Nach K10 verschieben sie sich; darum steht je Zeile das Suchmuster dabei.

### K10 – Benes Stand einarbeiten (Merge `origin/main`)

- **Dateien:** Merge; Konflikte in `public/game.js` (Zeilen 60, 61, 64, 241, 244, 486), `CLAUDE.md`, `test/menue-tabs.test.ts`, `test/price.test.ts`, `test/e2e.mjs`, `public/index.html` (Zeile 55, Knopf `bRes`), `test/layout-check.mjs` Zeile 77, `test/measure-menu.mjs` Zeile 24.
- **Regel:** beide Seiten lesen und behalten (CLAUDE.md Regel 3). WIRTSCHAFT / ECONOMY bleibt der Name von `bFac`. Abschnitt 7.3 von `menue-neuplanung-plan.md` abarbeiten (Neues einordnen, „Nachträge“ führen).
- **Abhängigkeit:** keine. Der Merge übernimmt Benes Stand vollständig, auch das Entfernen der Forschung; danach gibt es vorübergehend drei Reiter.
- **Test:** `npx vitest run` grün; `node test/layout-check.mjs` 0 Treffer mit den Reitern, die es nach dem Merge gibt (Ansicht „forschung“ nur, wenn `#bRes` existiert).

### K10b – Forschung wieder hinein (E1: „nimm die Seite wieder mit rein“)

- **Achtung:** Das macht eine Löschung von Bene rückgängig und ändert `src/game/rules.ts` und `public/sim.js`. Laut `CLAUDE.md` Regel 5 erst bauen, wenn Ben mit Bene gesprochen hat. Bis dahin ist K10b gesperrt; K11 bis K14 hängen nicht daran.
- **Dateien:** alles, was Commit `e4a9b5f` zur Forschung entfernt hat: `git show e4a9b5f --stat` und `git diff e4a9b5f^ e4a9b5f -- src/game/rules.ts public/sim.js public/sim.d.ts public/price.js src/bot.ts src/game/stats.ts public/game.js public/index.html public/base.js test/` lesen und **nur die Forschungs-Teile** zurückholen (Aktion `upgrade`, `upgradeCost`, `MAX_LEVEL`, Stufen `lv` im Spielstand, `tab-research.js/.css`, Knopf `bRes`, Reiter `tRes`, Tests in `test/price.test.ts`, `test/rules.test.ts`, `test/menue-tabs.test.ts`). Benes übrige Änderungen aus demselben Commit bleiben (Punkte nach Manpower, Gebäudelimit, Studio-Titel).
- **Prüfen:** Commit `1e711f6` hat Level-up und Kopfgeld wieder entfernt. Vor dem Bau klären, ob dabei Felder verschwunden sind, die die Forschung braucht (`lv`, Stufenanzeige im Infofeld).
- **Test:** `npx vitest run` grün inklusive der zurückgeholten Forschungs-Tests; `node test/layout-check.mjs` mit Ansicht „forschung“ 0 Treffer; e2e auf einer Kopie.
- **Messkriterium:** Reiter FORSCHUNG zeigt dieselben Karten wie am Stand `9622769` (Vergleich mit `docs/packages/img/menue-kritik-voll-1600x900-de-forschung-tablet.jpg`).

### K11 – Modul KAUFEN (`public/tab-buy.js`, `public/tab-buy.css`), noch nicht verdrahtet

- **Dateien:** neu `public/tab-buy.js` (Export `buyTab(c)`, `buyDefaults()`, `buyClick(c, el)`), neu `public/tab-buy.css`, neu `test/tab-buy.test.ts`, `test/layout-check.mjs`.
- **Inhalt:** Abschnitt 2.2 und 2.5. Karten bauen wie heute: Rekrut und Waffen aus `tab-personal.js` Zeile 125 bis 146 (`make`, `gunCards`), Fahrzeuge und Luftschlag aus `tab-tech.js` Zeile 62 bis 96. Nutzlasten und `data-kit`, `data-veh` unverändert.
- **Kontext:** `c` wie `pctx(dep)` (enthält `L`, `lang`, `base`, `field`, `sup`, `dep`, `stock`, `strike`, `qty`).
- **Vitest (neu, übernimmt die Erwartungen aus `test/menue-tabs.test.ts` Zeile 32 bis 48 und `test/price.test.ts` Zeile 220 bis 240):**
  `"type":"recruit","n":10` bei Menge 10; `"type":"weapons","w":"ak","n":10`; Kampfpanzer ohne Rekruten `disabled` und „3 Rekruten fehlen“ im Tooltip, kein `crew":true`; mit drei Rekruten nicht gesperrt, „500.000“, `"type":"buy","t":"kol"`; Luftschlag-Karte enthält „12 × 300“ und „Radius 130“ (im `title`); mit `strike: {}` trägt die achte Karte `data-t="1"` und `data-kit="aim"` und den Text „Ziel setzen“, mit `strike: {x:1,y:1}` „Ziel ändern“ und `tt-done`; kein `"type":"arm"`, kein `data-s`, kein `"type":"man"`, kein `"type":"sell"` im ganzen Reiter.
- **Prüfskript:** Zustände „kaufen“, „kaufen-x10“, „kaufen-ohne-rekrut“, „kaufen-voll“, „kaufen-ziel“ über das Einspritzen aus Abschnitt 6.
- **Messkriterium:** Inhalt ≤ 275 hoch in allen vier Größen (Soll 273), 0 Treffer.

### K12 – Modul AUSRÜSTEN (`public/tab-equip.js`, `public/tab-equip.css`), noch nicht verdrahtet

- **Dateien:** neu `public/tab-equip.js` (Export `equipTab(c)`, `equipDefaults()`, `equipClick(c, el)`, `equipRows(sorts, cells)`), neu `public/tab-equip.css`, neu `test/tab-equip.test.ts`, `test/layout-check.mjs`.
- **Inhalt:** Abschnitt 2.3 und 2.5. Logik aus `tab-personal.js` Zeile 150 bis 198 (Hof, Lager, `issuePlan`, Blättern) und `tab-tech.js` Zeile 104 bis 126 (Stellplätze). Das Ziel des Luftschlags gehört zu K11.
- **`equipRows(sorts, cells)`** liefert `{ rows, pages }` nach der Tabelle in 2.3: `L = max(1, ceil(cells/2))`, `R = floor((222 − 30·L) / 30)`, `rows = sorts ≤ R ? sorts : R − 1`, `pages = sorts ≤ R ? 1 : ceil(sorts / (R − 1))`.
- **Vitest (neu, übernimmt `test/price.test.ts` Zeile 242 bis 270 und 309 bis 317, `test/menue-tabs.test.ts` Zeile 49 bis 54):**
  Lager 2 AK und drei Rekruten: Knopf `"type":"arm","w":"ak","n":1`; Menge 5 mit drei Rekruten und fünf Waffen: n = 3; Menge 10, zwei Waffen, zehn Rekruten: n = 2; kein Rekrut: Knopf `disabled` und „Rekrut fehlt“; Aufstellen bei Menge 10 und sieben Soldaten: `"n":5`, Tooltip „höchstens 5“; MG-Nest ohne Besatzung mit freiem Rekruten: „bemannen“ und `"type":"man"`; ohne freien Rekruten gesperrt mit „1 fehlt“ (Mehrzahl „2 fehlen“); jede Fahrzeug-Zelle hat einen Knopf `data-kit="sell"` mit `"type":"sell"` und der Id des Fahrzeugs; ein Typ mit besetztem und unbesetztem Fahrzeug ergibt zwei Zellen; zehn Zellen ergeben sieben und den Blätter-Knopf `data-seg="park"`; kein `.kcard`, kein `data-t` und kein `"type":"recruit"`, `"weapons"`, `"buy"`, `"strike"` im ganzen Reiter; `equipRows(3, 8)` = 3 Zeilen, 1 Seite; `equipRows(6, 8)` = 2 Zeilen, 3 Seiten; `equipRows(6, 2)` = 6 Zeilen, 1 Seite; `equipRows(3, 12)` = 3 Zeilen.
- **Prüfskript:** Zustände „ausruesten“, „ausruesten-x5“, „ausruesten-ohne-rekrut“, „ausruesten-voll“, „ausruesten-sorten6“, „ausruesten-seiten“ (Abschnitt 6).
- **Messkriterium:** Inhalt ≤ 275 in allen vier Größen (Soll 173 normal, 263 voll), 0 Treffer; kein Name abgeschnitten bei 596 Breite.

### K13 – Verdrahten, alte Reiter entfernen, Tests umziehen

- **Dateien:** `public/game.js`, `public/index.html`, `public/army-status.js`, `public/tab-build.js`, `public/tablet.css` (Punkt `.dot`), `public/base.js` (Hilfetexte, falls sie SOLDATEN / FAHRZEUGE nennen: `grep -n "SOLDATEN\|FAHRZEUGE\|SOLDIERS\|VEHICLES" public/`), löschen `public/tab-personal.js`, `tab-personal.css`, `tab-tech.js`, `tab-tech.css` (eigene Bauten von Ben, keine Funktion von Bene geht verloren; ihre Stylesheet-Verweise in `index.html` ersetzen).
- **`game.js`:**
  - Zeile 60 / 61 (`tPers`, `tTech`): `KAUFEN` / `AUSRÜSTEN`, `BUY` / `DEPLOY`. Zeile 64 `TABS`: `['bUni','coin','tPers'],['bBld','soldier','tTech']`.
  - Zeile 65 `tabLabels`: Punkt ● anhängen, wenn `stepNow()` zum Reiter gehört (2.1); das `dataset.l` um den Schritt erweitern, damit neu gezeichnet wird.
  - Zeile 241: `PN==='uni'?buyTab(pctx(dep)):PN==='bld'?equipTab(ectx(dep)):…`; zwei Zustände `PC` (KAUFEN: `qty`) und `EC` (AUSRÜSTEN: `qty`, `page`).
  - Zeile 274 `openTab`: beide Mengen auf 1.
  - Zeile 310 / 311 (`d.qty`, `d.seg`): nach Reiter an `buyClick` oder `equipClick`.
  - Zeile mit `u.yard&&S.ph==='dep'`: `const p='bld'`.
  - Zeile 273 `gotoMod`: `openTab(name==='barracks'?'bld':'fac')` (E5).
  - Zeile 312 (`d.t` → `aim()`): unverändert, der Ziel-Knopf sitzt jetzt in KAUFEN.
- **`army-status.js`:** `tab` je Zahl nach 3.1; Tooltip-Texte.
- **`tab-build.js`:** Text „Ausgeben: SOLDATEN (2)“ → „Ausgeben: AUSRÜSTEN“ / "Issue: DEPLOY"; `test/menue-tabs.test.ts` Zeile 102 anpassen.
- **Tests, die sich ändern:**

| Datei | Zeile (Stand `9622769`) | Suchmuster | Änderung |
|---|---|---|---|
| `test/e2e.mjs` | 89, 164, 268 | `order(…, "bUni", { type: "arm"` | `"bBld"` |
| `test/e2e.mjs` | 395 | `{ type: "armAll" }` | `"bBld"` |
| `test/e2e.mjs` | 95 | `order(page, "bBld", { type: "buy", t })` | `"bUni"` |
| `test/e2e.mjs` | 416 bis 418 | `clickAt(sa, -260, 454); // the own barracks` und `tab(sa, "bBld"); // the air strike` | `tab(sa, "bUni")`; der Klick auf die Kaserne öffnet jetzt `bBld` |
| `test/e2e.mjs` | 506 | `tab(ma, "bBld");` vor `veh0` | `"bUni"` |
| `test/e2e.mjs` | 512 | `for (const tabId of ["bUni", "bBld"])` | nur `["bUni"]`; die Schranke „mindestens fünf Karten“ bleibt (zwölf Karten) |
| `test/e2e.mjs` | 535, 536 | `.p-hof [data-a*='\"arm\"']` | neu: in `bUni` gibt es kein `[data-a*='"arm"']`, in `bBld` kein `.kcard` |
| `test/e2e.mjs` | 542 bis 546 | `.p-lager [data-a*='\"type\":\"arm\"']` | Waffenkarte in `bUni` klicken, dann `tab(ma, "bBld")`, `#shop .eq-row [data-a*='"type":"arm"']` |
| `test/e2e.mjs` | 553 | `tab(ma, "bBld");` vor den zwei MG-Nestern | `"bUni"` |
| `test/accept-menu.mjs` | 26 bis 33 | `.p-lager`, `.p-hof`, `.tt-pk-row`, `.tt-grid`, `.tt-sup` | `bUni`: `.by-top`, `.tt-grid`; `bBld`: `.eq-rows`, `.eq-veh` |
| `test/measure-menu.mjs` | 24 | Liste der Reiter | unverändert (Ids bleiben) |
| `test/price.test.ts` | 220 bis 270, 309 bis 317 | `personalTab` | ziehen nach `test/tab-buy.test.ts` und `test/tab-equip.test.ts` (K11, K12), hier löschen |
| `test/menue-tabs.test.ts` | 3, 32 bis 54 | `techTab` | ziehen nach K11 / K12, hier löschen |
| `test/menue-tabs.test.ts` | 102 | `Ausgeben: SOLDATEN (2)` | neuer Text |
| `test/layout-check.mjs` | 77, 88 | `views`, Platzieren | Abschnitt 6 |

- **Messkriterium:** `npx vitest run` grün; `node test/layout-check.mjs` 0 Treffer; in KAUFEN kommt keine der Aktionen `arm`, `armAll`, `man`, `sell` und kein `data-s` vor, in AUSRÜSTEN keine der Aktionen `recruit`, `weapons`, `buy`, `strike` und kein `data-t`
  (Prüfung im Browser: `document.querySelectorAll('#shop [data-a]')` je Reiter).

### K14 – Abnahme und Doku

- **Dateien:** `CLAUDE.md` (Zeile „Aufbau“: Reiter KAUFEN/AUSRÜSTEN/WIRTSCHAFT, Module `tab-buy.js`, `tab-equip.js`; Rekruten-Modell: „im LAGER“ → „im Reiter AUSRÜSTEN“), diese Datei (Stand, Definition of Done), `docs/packages/menue-neuplanung-plan.md` (Nachtrag: Reiter ersetzt).
- **Test:** `node test/layout-check.mjs` mit `SHOTS=1`, alle Bilder ansehen (4 Größen × 2 Sprachen × beide Reiter, voll und leer, Platzieren); e2e „Abnahme Menue“ auf einer Kopie; Feldanteil mit `node test/accept-menu.mjs` vorher und nachher (darf nicht sinken: das Tablet ändert seine Größe nicht).
- **Probe für das Ziel „unter drei Sekunden“** (nicht per Skript messbar, Ben prüft von Hand): sechs Aufgaben, je ein Blick: Rekruten kaufen · Waffe an Rekruten geben · Soldaten aufs Feld · Fahrzeug bemannen · Fahrzeug verkaufen · Luftschlag-Ziel setzen.

---

## 5. Risiken und Annahmen

| Nr. | Annahme | Rückfall |
|---|---|---|
| A1 | Achter Fahrzeugtyp von Bene: fünf Spalten mit 118 px (nicht gemessen) | Kurznamen; reicht das nicht, Ben fragen |
| A2 | Benes Gebäudelimit (5) braucht im Menü keine eigene Anzeige; der Fehlertext `structures` erscheint im Platzier-Streifen | Nach K10 prüfen; fehlt die Rückmeldung, Zähler „Stellungen n/5“ im Kopf 2 von AUSRÜSTEN (Platz ist da: Kopf 16 hoch, Text 13 px) |
| A5 | Die Forschung lässt sich nach Benes zwei Commits (`e4a9b5f`, `1e711f6`) sauber zurückholen (nicht geprüft, ich habe nur die Dateiliste gelesen) | Geht es nicht ohne Eingriff in Benes neue Regeln: Ben und Bene entscheiden gemeinsam |
| A6 | Englische Kurznamen „Tank“ und „Anti-air“ in den Fahrzeug-Zellen sind verständlich | volle Namen und Verkaufen nur über ein Symbol mit Tooltip: Ben fragen |
| A3 | Der Punkt ● an der Reiterleiste passt in jeder Sprache (gemessen mit vier Reitern: 614 von 614 px, kein Überlauf) | ohne Symbol im Reiter (die Leiste blendet Symbole heute schon aus, wenn es eng wird) |
| A4 | Symbol `coin` für KAUFEN ist in `tablet-icons.js` vorhanden (wird auf Karten benutzt) | `soldier` für KAUFEN, `crew` für AUSRÜSTEN |

---

## 6. Erweiterung des Prüfskripts `test/layout-check.mjs`

1. **Ansichten (Zeile 77):** `[["kaufen","bUni",null],["ausruesten","bBld",null],["fabrik","bFac",'[data-cat="fac:factory"]'],["wirtschaft","bFac",'[data-cat="fac:eco"]']]`, dazu `["forschung","bRes",null]` nur, wenn `#bRes` existiert.
2. **Füllstand „voll“ (Zeile 73 bis 75):** zusätzlich `{ type: "weapons", w: "sg", n: 2 }` (drei Sorten im Lager) und nach jedem `buy` ein `Escape`, damit nichts am Zeiger hängt.
3. **Platzieren (Zeile 88):** heute klickt das Skript die erste Karte (Rekrut), dabei entsteht kein Platzier-Streifen. Neu: Reiter `bBld` öffnen, ersten Knopf `#shop [data-s]` klicken, prüfen, dass `#place` sichtbar ist, dann messen.
4. **Künstlich volle Zustände (neu):** Nach den echten Ansichten lädt das Skript die Module in der Seite und zeichnet sie mit einem erfundenen Bestand in `#shop`:

```js
// in page.evaluate: mod = '/tab-equip.js' | '/tab-buy.js', fn = 'equipTab' | 'buyTab', c = erfundener Kontext
const m = await import(mod), base = await import('/base.js');
const html = m[fn]({ L: base.TEXT[lang], lang, dep: true, sel: null, field: [], ...c });
const sh = document.getElementById('shop'); sh.className = 'open'; sh.innerHTML = html; sh.dataset.html = html;
```

| Zustand | Reiter | Bestand |
|---|---|---|
| kaufen-x10 | KAUFEN | `qty: 10`, `sup: 30000` (alle Karten „fehlt …“, auch „fehlt 1,47 Mio“) |
| kaufen-ohne-rekrut | KAUFEN | kein freier Rekrut (alle Fahrzeugkarten gesperrt) |
| kaufen-voll | KAUFEN | jeder Fahrzeugtyp einmal im Besitz, je 12 Waffen im Lager, Luftschlag gekauft ohne Ziel (`strike: {}`) |
| kaufen-ziel | KAUFEN | `strike: { x: 1500, y: 500 }` |
| ausruesten-x5 | AUSRÜSTEN | `qty: 5` |
| ausruesten-ohne-rekrut | AUSRÜSTEN | Waffen im Lager, kein freier Rekrut |
| ausruesten-voll | AUSRÜSTEN | sechs freie Rekruten, je drei Soldaten mit AK, Panzerfaust, Schrotflinte, je 12 im Lager, alle sieben Fahrzeugtypen (Kampfpanzer und Hubschrauber ohne Besatzung), ein zweiter Kampfpanzer mit Besatzung |
| ausruesten-seiten | AUSRÜSTEN | wie voll, dazu ein zweiter Hubschrauber mit Besatzung, ein zweites MG-Nest und eine zweite PaK ohne Besatzung, kein freier Rekrut (zehn Zellen) |
| ausruesten-sorten6 | AUSRÜSTEN | wie voll, Lager `ak, pzf, sg, ak+scope, sg+scope+rapid+ap, sg+ap` |

5. **Zusätzliche Prüfung „Inhalt zu hoch“:** `#shop.scrollHeight > #shop.clientHeight + 1` zählt als Treffer `INHALT ZU HOCH` (heute findet das Skript B1 nur, wenn ein Text herausragt).
6. Das Skript muss am Stand nach K10 mit Punkt 2 und 5 **rot** sein (B1: SOLDATEN 284 > 275). Ist es grün, prüft es falsch.

---

## 7. Entscheidungen (alle von Ben getroffen, 13.12.2026)

| Nr. | Frage | Bens Antwort | Folge im Plan |
|---|---|---|---|
| E1 | Bene hat die Forschung auf `main` entfernt. Übernehmen? | „nimm die Seite wieder mit rein“ (meine Lesart: der Reiter FORSCHUNG bleibt) | K10 mergt Benes Stand, K10b holt die Forschung zurück; K10b erst nach Absprache mit Bene |
| E2 | Reihenfolge der Reiter | KAUFEN · AUSRÜSTEN · WIRTSCHAFT · FORSCHUNG (Empfehlung) | 2.1 |
| E3 | Fahrzeug verkaufen im Menü? | Knopf im Menü | Knopf „verk.“ in jeder Fahrzeug-Zelle, Kurznamen (2.3) |
| E4 | Nach einem Kauf automatisch springen? | Punkt am Reiter, kein Sprung (Empfehlung) | 2.1 |
| E5 | Klick auf die eigene Kaserne im Feld öffnet … | AUSRÜSTEN | 3.2, K13 |
| E6 | Tastenkürzel für die Reiter | jetzt keine (Empfehlung) | – |
| E7 | Luftschlag: Kauf und Ziel | alles in KAUFEN | Eine Karte, die nach dem Kauf zum Ziel-Knopf wird (2.2 Regel 5); keine neunte Karte nötig |
| E8 | Englischer Name von AUSRÜSTEN | DEPLOY | 2.1, K13 |

---

## Plan

1. [x] Bestand lesen, Ist-Stand messen (`ist.mjs`), Benes neue Commits sichten
2. [x] Prototyp bauen und in vier Größen, zwei Sprachen, elf Zuständen messen (`proto.mjs`, 88 Zustände, 0 Treffer)
3. [x] Plan-Datei mit Soll-Bildern, Zuordnung, Paketen, Prüfskript-Erweiterung, Entscheidungen
4. [x] Entscheidungen E1 bis E8 von Ben (13.12.2026), Prototyp und Plan nachgezogen
5. [ ] K10 Merge `origin/main`
5b. [ ] K10b Forschung zurück (gesperrt bis zur Absprache mit Bene)
6. [ ] K11 Modul KAUFEN
7. [ ] K12 Modul AUSRÜSTEN
8. [ ] K13 Verdrahten, alte Reiter entfernen, Tests umziehen
9. [ ] K14 Abnahme und Doku

## Stand

13.12.2026 — Plan geschrieben, Entscheidungen E1 bis E8 eingearbeitet, kein Code geändert. Prototyp nur im Scratchpad (`proto.mjs`), 14 Belegbilder unter `docs/packages/img/menue-ka-*.png` (2,8 MB).
Messung: 88 Zustände, 0 Treffer; kleinste Schrift 10,1 px und kleinster Knopf 23,6 px bei 1024x768.
Nicht gemessen: achter Fahrzeugtyp (A1), Anzeige des Gebäudelimits (A2), Rückholen der Forschung (A5), echtes Klicken im Prototyp (er ist nur gezeichnet, nicht verdrahtet), Tastatur-Bedienung, Touch.

13.12.2026 — **K10 bestanden:** `origin/main` (4 Commits von Bene) gemergt, Konflikte in `CLAUDE.md`, `game.js`, `menue-tabs.test.ts` beidseitig gelöst (WIRTSCHAFT, `hf:open-tab` und Benes Texte/Gebäudelimit behalten; Forschung entfernt wie Bene, Hilfetext in `base.js` auf drei Reiter). vitest 146/146. Prüfskript erweitert (drei Waffensorten, Escape nach Kauf, Platzieren über `bBld [data-s]`, neue Prüfung `INHALT ZU HOCH`); am Stand nach K10 **ROT wie gefordert**: 352 Treffer, darunter `INHALT ZU HOCH #shop 284>275` (B1) bei allen vier Fenstergrößen (je 2). Nachträge in `menue-neuplanung-plan.md` geführt (Abschnitt 7.3). K10b nicht gebaut (gesperrt bis Ben mit Bene gesprochen hat).

13.12.2026 — **K11 bestanden (Modul, noch nicht verdrahtet):** neu `public/tab-buy.js` (`buyTab`, `buyDefaults`, `buyClick`), `public/tab-buy.css` (in `index.html` verlinkt), `test/tab-buy.test.ts` (7 Tests, übernimmt die Erwartungen aus `menue-tabs.test.ts` und `price.test.ts`; die alten Tests bleiben bis K13). Prüfskript: Einspritzen per `INJECT=kaufen` (Zustände kaufen, kaufen-x10, kaufen-ohne-rekrut, kaufen-voll, kaufen-ziel) bei 1600x900, 1366x768, 1024x768, 760x900, de+en: **0 Treffer in allen KAUFEN-Zuständen**; die übrigen Treffer (je Größe INHALT ZU HOCH 2, INHALT ABGESCHNITTEN 82, ABGESCHNITTEN 4) gehören zum alten SOLDATEN und verschwinden mit K13. vitest 153 Tests, 152 grün; `test/bot.test.ts` „never buys a vehicle without its full crew …“ schlägt unregelmäßig fehl (`expected 'dep' to be 'over'`, 2 von 8 Läufen, im Einzellauf 1 von 6) — Server-Code, den ich nicht angefasst habe (Benes Balance/Zeitentscheid aus dem Merge, gemeldet, nicht behoben). Bilder `menue-ka-k11-*.png`. Abweichung: CSS der Karten in `tab-buy.css` enthält die K2-Regeln selbst (damit `tab-tech.css` in K13 wegfallen kann); die Besatzungspunkte stehen als 1/3/2/5 (rechtsbündig), Bestandszahl in Zeile 2 rechts wie im Plan.

13.12.2026 — **K12 bestanden (Modul, noch nicht verdrahtet):** neu `public/tab-equip.js` (`equipTab`, `equipDefaults`, `equipClick`, `equipRows`), `public/tab-equip.css` (in `index.html` verlinkt), `test/tab-equip.test.ts` (9 Tests). Prüfskript `INJECT=kaufen,ausruesten`: sechs AUSRÜSTEN-Zustände (ausruesten, -x5, -ohne-rekrut, -voll, -seiten, -sorten6) plus die fünf KAUFEN-Zustände bei 1600x900, 1366x768, 1024x768, 760x900, de+en: **0 Treffer**. Die übrigen Treffer gehören zum alten SOLDATEN/FAHRZEUGE (K13). **Abweichungen vom Plan:** (1) Englisch „1 recruit missing“ war im 118-px-Knopf 119 > 108 px breit (der Prototyp hatte es nicht gemessen); jetzt „n recr. missing“. (2) Plan-Satz „Menge 5, drei Rekruten, fünf Waffen: n = 3“ widerspricht der bestehenden Regel (`issuePlan`, Test R2): n = 5, Knopf gesperrt „2 Rekr. fehlen“; ich habe die bestehende Regel behalten. vitest alle grün (bot-Test siehe K11). Bilder `menue-ka-k12-*.png`.

13.12.2026 — **K13 bestanden (verdrahtet):** `game.js` zeigt KAUFEN (`bUni`, Icon coin) und AUSRÜSTEN (`bBld`, Icon soldier), je eigener Zustand (`BC` Menge, `EC` Menge+Seite), Punkt ● auf dem Reiter mit dem nächsten Schritt (buy/aim → KAUFEN, issue/crew/deploy → AUSRÜSTEN; im echten Spiel gesehen), Kaserne-Klick und Hof-Einheit → AUSRÜSTEN, `army-status.js` Reiter je Zahl, Hilfetexte (`base.js`), WIRTSCHAFT-Text „Ausgeben: AUSRÜSTEN“/„Issue: DEPLOY“. Gelöscht: `tab-personal.js/.css/.d.ts`, `tab-tech.js/.css`; alte Tests dazu entfernt (abgedeckt durch tab-buy/tab-equip-Tests). `test/e2e.mjs`, `accept-menu.mjs`, `layout-check.mjs` auf die neuen Reiter umgestellt. Layout-Prüfung (mit INJECT=kaufen,ausruesten) **0 Treffer** bei allen 4 Größen, de+en; B1 behoben. **Abweichung:** Arbeiterkarte in WIRTSCHAFT 92→104 px breit („fehlt 70.000“ war 84 > 82 px). vitest 155/155. Bilder `menue-ka-k13-*.png`. e2e folgt in K14.

13.12.2026 — **K14 bestanden (Abnahme):** Layout-Prüfung `INJECT=kaufen,ausruesten SHOTS=1`: **0 Treffer** bei 1600x900, 1366x768, 1024x768, 760x900, de+en (alle Zähler leer). Bilder 1600x900 de+en angesehen: KAUFEN (leer, voll, Platzieren-Streifen), AUSRÜSTEN (leer, voll, Punkt ●), Übereinstimmung mit Skizzen 2.2/2.3. vitest 155/155, tsc nur der bekannte Fehler. e2e auf Kopie **23/23 grün** inkl. „Abnahme Menue“ (10 Karten Preis = Abbuchung). **Test-Erwartung geändert:** `e2e.mjs` Flak-Reichweite 450 → 540, weil Benes Balance-Commit `b1dc4ba` sie auf 540 gesetzt hat (der Test auf `origin/main` war damit schon rot; nicht von den Reitern verursacht). Feldanteil `accept-menu.mjs` mit Reiter offen: 76 / 75 / 88 % (1600 / 1366 / 1024), K9-Stand gleich gemessen 76 / 74 / 88 % — nicht gesunken. **Annahmen:** A1 acht Fahrzeug-Karten in vier Spalten, 0 Treffer, Kurznamen reichen; A3 Punkt ● auf dem Reiter: 0 Treffer in allen Größen/Sprachen; A4 `coin` vorhanden; A6 „Tank“/„Anti-air“ ohne Treffer, Verständlichkeit entscheidet Ben; A2 Gebäudelimit: Text `structures` existiert und läuft über dieselbe Meldung wie andere Platzierfehler, **nicht einzeln im Spiel ausgelöst**; A5 entfällt (K10b nicht gebaut). `CLAUDE.md`, DoD abgehakt.

## Definition of Done

Geprüft gegen (wird beim Bau erfüllt):

- [x] `npx vitest run` grün, darin `test/tab-buy.test.ts` und `test/tab-equip.test.ts`
- [x] `node test/layout-check.mjs`: 0 Treffer bei 1600x900, 1366x768, 1024x768, 760x900, Deutsch und Englisch, mit den Zuständen aus Abschnitt 6
- [x] e2e „Abnahme Menue“ auf einer Kopie grün (Preis = Abbuchung für alle Karten in KAUFEN)
- [x] Jede Funktion aus Abschnitt 3 steht genau einmal; KAUFEN enthält kein Verteilen, AUSRÜSTEN keinen Kauf
- [x] Screenshots 1600x900 Deutsch und Englisch angesehen und gegen 2.2 und 2.3 gehalten
- [x] `CLAUDE.md` nachgeführt

Offen:

1. Mit Bene klären: Die Forschung soll wieder hinein (K10b macht seine Löschung rückgängig). Außerdem: SOLDATEN und FAHRZEUGE werden zu KAUFEN und AUSRÜSTEN — Ben
2. Bau K10 bis K14 — Bau-Sitzung
3. Bau K10b nach Punkt 1 — Bau-Sitzung
