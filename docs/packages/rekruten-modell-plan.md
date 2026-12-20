# Arbeitspaket: Rekruten-Modell (Plan, noch nicht gebaut)

> **Stand 20.12.2026 (gegen `origin/staging` geprüft):** gebaut, nicht mehr "noch nicht gebaut". Rekruten-Karte und Trupp: V469 (Commit 046e1eb "Rekruten-Trupp 2 Mann, mit Wehrpflicht-Dekret 3"), V479 Rekruten-Bild (c11300e), Kartenprüfung im echten Spiel ad70821. `crew:true` aus M16 steht nicht mehr im Code.

> Planer: Fable-Sitzung, 12.12.2026. Auftrag: `docs/packages/rekruten-modell-prompt.md`.
> Gebaut wird von einer anderen Sitzung, erst nachdem Ben die Entscheidungen in Abschnitt 6 beantwortet hat. Stand 12.12.2026: E1 bis E10 sind entschieden und eingearbeitet. Der Plan ist zum Bau freigegeben.
> Dieser Plan ersetzt aus `menue-plan-fable.md` die Regeln von M15 ("fehlende Rekruten mitkaufen") und M16 (`crew:true`). Alles andere dort bleibt gültig.

**Problem:** Rekruten haben eine eigene Kaufkarte und werden trotzdem von anderen Karten still mitgekauft ("Soldat+AK" über die Aktion `kit`, Fahrzeuge über `buy` mit `crew:true`). Bewaffnen gibt es auf vier Wegen (Karte, Lager-Chip, "Alle bewaffnen", Hologramm), Besetzen auf vier (Kauf, Kauf mit `crew:true`, Parkplatz-Chip, Hologramm).

**Intent:** Ein durchgängiges Modell: Ein Soldat entsteht nur als Rekrut. Waffen und Fahrzeuge werden einzeln gekauft und immer einem vorhandenen freien Rekruten zugewiesen. Es gibt genau einen Weg zu bewaffnen und genau einen Weg zu besetzen.

**Goal:**
1. Kein Kauf bucht Rekruten mit. Fehlen Rekruten, ist die Karte grau und sagt "n Rekruten fehlen (Preis)", ohne zu kaufen.
2. Ein Zuweisungsweg für Waffen (LAGER-Zeile "→ Rekrut") und einer für Besatzung (Fahrzeugkarte beim Kauf, Parkplatz-Chip bei vorhandenem Fahrzeug).
3. Preis auf der Karte = Abbuchung, ein Klick = ein Rückgängig-Schritt.
4. Bot spielt weiter, `npx vitest run` und der e2e-Schritt "Abnahme Menue" sind grün.

---

## 1. Ist-Stand (gelesen am 12.12.2026, Zweig `feature/three-engine`, Spitze `937b30d`, `origin/main` hat nichts Neueres)

### 1.1 Datenmodell heute (`src/game/rules.ts`)

Es gibt nur einen Datentyp `Unit`. Die Begriffe sind Zustände davon:

| Begriff | Im Code |
|---|---|
| Rekrut (frei) | `t:"sol"`, `at:"base"`, kein `w` |
| Soldat mit Waffe | `t:"sol"`, `at:"base"` oder `"field"`, `w:"ak"` (oder Variante wie `"m16+scope"`) |
| Besatzung | `t:"sol"`, `at:"crew"`, `veh:<Fahrzeug-Id>`, immer ohne Waffe |
| Waffe im Lager | Zähler `g.stock[seat][kit]`, kein eigenes Objekt |
| Fahrzeug | `t` ungleich `"sol"`, `at:"base"` (Parkplatz) oder `"field"`; `empty:true` = verlassen auf dem Feld |

Das Modell trägt die neue Regel bereits. **Es braucht keinen neuen Zustand und kein neues Feld.**

### 1.2 Was nach dem Kampf passiert (`settle`, rules.ts:736)

1. Zurückgezogener Soldat: steht wieder im Hof und **behält seine Waffe**.
2. Zurückgezogenes Fahrzeug: steht auf dem Parkplatz, Besatzung bleibt drin.
3. Ausgestiegene Besatzung (Befehl "evac" oder Fahrzeug verlassen): steht im Hof ohne Waffe, ist also wieder freier Rekrut. Das Fahrzeug bleibt `empty` auf dem Feld.
4. Verkaufter Soldat (`sell`, rules.ts:637): Waffe geht ins Lager.
5. "Waffe abgeben" (`disarm`, rules.ts:521, nur im Hologramm): Waffe ins Lager, Soldat wird Rekrut.

### 1.3 Wege heute (Live-Seite angesehen, 1600x900, Zwei-Spieler-Spiel)

Bewaffnen:
1. Karte "Soldat+AK": Aktion `kit` (rules.ts:556). Nimmt freie Rekruten und Lagerwaffen, **kauft fehlende Rekruten und Waffen dazu**.
2. LAGER-Chip "AK 2 → Rekrut": Aktion `arm {w,n}` (oder `kit`, wenn Rekruten fehlen).
3. LAGER-Knopf "Alle bewaffnen": Aktion `armAll`.
4. Hologramm eines Hof-Soldaten: je Lagerwaffe ein Knopf, Aktion `arm {w,id}` (tauscht auch).

Besetzen:
1. Fahrzeugkarte mit genug Rekruten: `buy {t}` (rules.ts:573), Besatzung steigt sofort ein.
2. Fahrzeugkarte ohne genug Rekruten: `buy {t, crew:true}`, **kauft Rekruten dazu** (Karte zeigt "+3 Sold.", 530.000 statt 500.000).
3. Parkplatz-Chip "besetzen": `man {id}` (rules.ts:588).
4. Hologramm des Fahrzeugs: `man {id}`, auch für verlassene Fahrzeuge auf dem Feld.

Auffällig auf der Live-Seite: Mit 3 Rekruten und 2 AK im Lager zeigt die Karte "Soldat+AK" den Preis **0** mit dem Zusatz "Hof + Lager". Der Preis stimmt, aber die Karte heißt "Soldat+…", obwohl kein Soldat gekauft wird.

### 1.4 Bot (`src/bot.ts`)

Der Bot kauft heute schon nach dem neuen Modell: `recruit` → `weapons` → `armAll`, und für Fahrzeuge `recruit` (Besatzung) → `buy` ohne `crew`. Er benutzt weder `kit` noch `crew:true`.

---

## 2. Soll-Modell

Vier Sätze (nach Bens Entscheidungen E1 bis E4):
1. **Rekrut kaufen** ist die einzige Karte, die einen Menschen erzeugt (`recruit`, unverändert).
2. **Waffenkarte** = "n Waffen ins Lager kaufen" (Aktion `weapons {w,n}`, gibt es schon). Sie braucht keinen Rekruten, Waffen auf Vorrat sind erlaubt (E1).
3. **Ausgeben** = LAGER-Chip "AK 3 → Rekrut": n Waffen aus dem Lager an n freie Rekruten (Aktion `arm {w,n}`, gibt es schon). Das ist der einzige Weg zu bewaffnen, egal ob die Waffe gekauft, aus der Fabrik oder von einem zurückgezogenen Soldaten ist. Fehlen Rekruten für die gewählte Menge, ist der Chip gesperrt: "2 Rekruten fehlen" (E2).
4. **Fahrzeugkarte** = "Fahrzeug kaufen, Besatzung aus freien Rekruten". Aktion `buy {t}` ohne `crew`. Vorhandene Fahrzeuge ohne Besatzung besetzt der Parkplatz-Chip (`man`). Gebäude brauchen keine Rekruten (E4).

Nach dem Kampf (E3): Ein Soldat, der sich zurückgezogen hat, steht als freier Rekrut im Hof, seine Waffe liegt im Lager. Die Aktion `kit` wird von der Oberfläche nicht mehr benutzt.

### 2.1 Zustände

| Zustand | Wie man hinkommt | Wie man wegkommt |
|---|---|---|
| Rekrut frei | Rekrut kaufen; Waffe abgeben; Rückzug aus dem Kampf; Besatzung steigt aus | Ausgeben im LAGER; Fahrzeug kaufen oder besetzen; verkaufen |
| Soldat mit Waffe im Hof | Ausgeben im LAGER | aufs Feld; Waffe abgeben; verkaufen |
| Besatzung | Fahrzeug kaufen; besetzen | Fahrzeug verkaufen; aussteigen im Kampf |
| Einheit im Feld | aufs Feld stellen | Rückzug, Tod, zurückrufen |
| Waffe im Lager | Waffenkarte; Fabrik; Rückzug aus dem Kampf; Soldat verkauft; Waffe abgegeben | Ausgeben im LAGER |

### 2.2 Antworten auf die acht Fragen des Auftrags

1. **Datenmodell:** bleibt. Geändert werden in `rules.ts` der Block `buy` (kein `crew`), die Funktion `settle` (Waffe ins Lager nach Rückzug, E3) und eine Typzeile. `kit` wird nicht mehr benutzt.
2. **Zuweisung:** per Klick auf den LAGER-Chip der Waffe mit dem Mengenwähler x1/x5/x10. "5 AK an 5 Rekruten" = Menge x5, Klick auf "AK 5 → Rekrut". Verschiedene Waffen: nacheinander verschiedene Chips klicken, jeder nimmt die nächsten freien Rekruten. Mehr Waffen als Rekruten: Waffen warten im Lager. Mehr Rekruten als Waffen: sie bleiben Rekruten. Liegen weniger Waffen im Lager als die Menge, gibt der Chip so viele aus, wie da sind, und zeigt diese Zahl ("×3"). Kein Ziehen (auf dem Tablet zu fummelig, zweiter Weg).
3. **Zurückgezogene Einheiten:** Entschieden (E3): Die Waffe geht ins Lager, der Soldat ist wieder Rekrut und wird über denselben LAGER-Chip neu bewaffnet. Ein zurückgezogenes Fahrzeug behält seine Besatzung (E9). Wer in der Aufstellung vom Feld zurückgerufen wird, behält seine Waffe (E10); nur der Rückzug im Kampf legt sie ins Lager.
4. **Preise und Hinweise:** Kartenpreis = Menge × Waffenpreis bzw. Fahrzeugpreis, nie mehr. Ausgeben kostet nichts. Fehlen Rekruten (Fahrzeugkarte, LAGER-Chip): grau, Sperrtext "2 Rekruten fehlen", im Tooltip "2 × 10.000 = 20.000". Es wird nichts gebucht.
5. **Rückgängig:** Es entsteht keine neue Aktion. `recruit`, `weapons`, `arm`, `buy`, `man` sind je eine Aktion und damit je ein Rückgängig-Schritt (E3 aus dem Menü-Plan bleibt erfüllt).
6. **Oberfläche:** Abschnitt 3.
7. **Bot und Tests:** Abschnitt 4 (R1, R6).
8. **Bene:** Abschnitt 5.

---

## 3. Oberflächen-Entwurf

Regeln für alle Reiter: jede Information einmal je Reiter, nur Deutsch und Englisch, kleinste Schrift 10 px, kleinster Knopf 22 px (wie M12).

### 3.1 PERSONAL

```
MENGE [x1] [x5] [x10]                                   Soldaten 12/60

REKRUT        WAFFEN  → ins Lager                            ARBEITER
+-----------+ +-----------+ +-----------+ +-----------+ +-----------+
| Rekrut    | | AK-47     | | M-16      | | Schrot    | | Arbeiter  |
| 10.000    | | 50.000    | | 100.000   | | 60.000    | | 100.000   |
| frei 3    | | Schaden.. | | Schaden.. | | Schaden.. | | 4/50      |
| Leben 100 | | Reichw... | | Reichw... | | Reichw... | | +50.000/Rd|
+-----------+ +-----------+ +-----------+ +-----------+ +-----------+

LAGER   [AK 5 → Rekrut ×1] [M-16 2 → Rekrut ×1] [AK+Visier 2 → Rekrut ×1] [Alle bewaffnen 3]
BASIS   [AK 4  aufs Feld ×1] [+10.000]   [M-16 1 aufs Feld ×1] [+10.000]   [Rekrut 3] [+10.000]
```

Lesefluss von oben nach unten: kaufen (Karten) → ausgeben (LAGER) → aufstellen (BASIS).

1. Karte **Rekrut** steht links, weil sie die Voraussetzung ist. "frei 3" = freie Rekruten im Hof.
2. Waffenkarten heißen nach der Waffe ("AK-47"), nicht mehr "Soldat+AK". Die Gruppenüberschrift sagt, was der Klick tut: "WAFFEN → ins Lager". Preis = Menge × Waffenpreis, immer kaufbar, wenn das Geld reicht.
3. LAGER-Zeile steht jetzt über BASIS und zeigt je Waffe (auch Fabrik-Varianten) einen Chip: "AK 5 → Rekrut ×n". Die erste Zahl ist der Bestand, "×n" die Zahl, die der Klick ausgibt (Menge, höchstens Bestand). Aktion `arm {w,n}`.
4. Chip gesperrt bei zu wenig Rekruten: grau, Text "1 Rekrut fehlt" bzw. "2 Rekruten fehlen", Tooltip "2 × 10.000 = 20.000". Ist das Lager leer, steht in der Zeile klein "leer – Waffen oben kaufen oder in der Fabrik bauen".
5. "Alle bewaffnen n" bleibt als letzter Chip der LAGER-Zeile (E5): ein Klick verteilt alle Lagerwaffen an freie Rekruten, beste Waffe zuerst. Die Zahl der Träger steht nur noch in BASIS ("AK 4").

Englisch: `Recruit` · `free 3` · `WEAPONS → to stock` · `STOCK` · `→ recruit ×1` · `1 recruit missing` / `2 recruits missing` · `empty – buy weapons above or build them in the factory` · `deploy`.

### 3.2 TECHNIK

```
Schaden  Leben  Reichweite  Tempo                       FAHRZEUGE 3/20
+-------------+ +-------------+ +-------------+         PARKPLATZ
| Kampfpanzer | | Artillerie  | | Hubschr.    |         Rekruten frei 2
| ●●●         | | ●●○         | | ●●          |         [Panzer 1  ▮▮▮▮ ]
| 500.000     | | 400.000     | | 1 Mio       |         [MG-Nest 1 besetzen]
| 60 700 ...  | | GESPERRT    | | fehlt 290.. |
|             | | 1 Rekrut    | |             |
|             | |   fehlt     | |             |
+-------------+ +-------------+ +-------------+
```

1. Die Punkte zeigen die Besatzung: gefüllt = freier Rekrut vorhanden, leer = fehlt (wie heute).
2. Preis = Fahrzeugpreis, nie mehr "+3 Sold.".
3. Fehlen Rekruten: graue Karte "n Rekruten fehlen", klein "n × 10.000". Reihenfolge der Sperrgründe: Fahrzeug-Limit, dann Rekruten, dann Geld.
4. "Rekruten frei n" steht wie heute in der Parkplatz-Spalte (gleiches Wort wie auf der Rekrut-Karte in PERSONAL).
5. Parkplatz-Chip "besetzen" bleibt der Weg für vorhandene Fahrzeuge ohne Besatzung.

Englisch: `1 recruit missing` · `Recruits free 2` · `crew` (Chip, wie heute).

### 3.3 GEBÄUDE und FORSCHUNG

1. GEBÄUDE: Fabrik-Waffen gehen wie heute ins Lager. Neu ist nur eine Zeile unter der Waffenliste: "Fertige Waffen liegen im Lager. Ausgeben: PERSONAL." (en: "Finished weapons go to stock. Issue them in PERSONNEL.")
2. Gebäude brauchen keine Rekruten (E4 entschieden).
3. FORSCHUNG: keine Änderung.

### 3.4 Hologramm (Klick auf Einheit im Hof oder Parkplatz)

1. Hof-Soldat: Name, "Waffe abgeben", reparieren, verkaufen. Die Tausch-Knöpfe je Lagerwaffe entfallen (E6); tauschen heißt dann "Waffe abgeben", danach LAGER-Chip.
2. Geparktes Fahrzeug: Besatzungs-Punkte, "aufstellen", Rückzug. Der "besetzen"-Knopf entfällt dort (E7), er steht im Parkplatz-Chip.
3. Verlassenes Fahrzeug auf dem Feld: "besetzen" bleibt im Hologramm. Es ist der einzige Ort dafür.

---

## 4. Plan (Pakete R1 bis R7)

Reihenfolge: **R1 → R2 → R3 → R4 → R5 → R6 → R7.** R2 und R3 dürfen parallel laufen (verschiedene Dateien). Nach jedem Paket: `npx vitest run`, `npx tsc --noEmit`, bei Oberflächen-Paketen Screenshot 1600x900 des Reiters ansehen. Vor jedem Paket `git fetch origin` und `git log --oneline HEAD..origin/main`.

| Paket | Ziel | Dateien | Hängt ab von |
|---|---|---|---|
| R1 | Regeln und Preislogik: kein Mitkaufen von Rekruten, Waffe nach Rückzug ins Lager | `src/game/rules.ts`, `public/price.js`, `test/rules.test.ts`, `test/price.test.ts` | – |
| R2 | PERSONAL nach Entwurf 3.1 | `public/tab-personal.js`, zugehöriges CSS, `public/game.js` (nur `kitBuy`), `test/price.test.ts` (Abschnitt "personal tab") | R1 |
| R3 | TECHNIK nach Entwurf 3.2 | `public/tab-tech.js`, `test/menue-tabs.test.ts` | R1 |
| R4 | Hologramm: doppelte Wege raus | `public/base.js` (`yardActions`), ggf. `public/unit-holo.js` | R2, R3 |
| R5 | GEBÄUDE-Hinweis, Texte de/en, Hilfe-Text | `public/tab-build.js`, `public/base.js` (Texte) | R2 |
| R6 | e2e-Abnahme und Bot-Absicherung | `test/e2e.mjs`, `test/bot.test.ts` | R1 bis R5 |
| R7 | Doku nachführen; Aktion `kit` bleibt liegen (E8) | `docs/packages/menue-plan-fable.md`, `docs/packages/tablet-konzept.md`, ggf. `rules.ts`, `src/bot.ts` | R6 |

### R1 Regeln und Preislogik

1. [x] `rules.ts` `case "buy"` (Zeile 573): `a.crew` und `missing` entfallen; `if (free < crewSize(a.t)) throw new RuleError("crew")`. Typ in Zeile 220: `{ type: "buy"; t: Kind }`. Kommentare in Zeile 219 bis 222 anpassen.
2. [x] `rules.ts` `settle` (Zeile 736) bekommt das Lager des Teams als dritten Parameter. Für jeden Soldaten (`t === "sol"`), der im Feld stand und zurück in die Basis kommt (`!s.field`): `stock[u.w] += 1; delete u.w` (E3). Soldaten, die nie im Feld standen, behalten ihre Waffe. Fahrzeuge und ihre Besatzung bleiben unberührt (E9). `case "recall"` bleibt unverändert (E10). Aufruf in `endBattle` anpassen. Der Siegbonus (`weaponPrice`, verlorene Einheiten) bleibt unberührt, weil Zurückgezogene nicht als verloren zählen; das prüft ein Test.
3. [x] `rules.ts` `case "kit"` (Zeile 556): bleibt vorerst liegen, bekommt den Kommentar "von der Oberfläche nicht mehr benutzt" (Entfernen nur nach E8).
4. [x] `price.js` `totalPrice`: `weapon` bleibt (`n × Preis`). `vehicle` → `total = UNITS[t].c`, neues Feld `recruitsMissing = max(0, crew − freeMen)`, `blocked`: `vehicleLimit` vor `noRecruit`. `cardState` behandelt `noRecruit` als `locked`. Neue Funktion `issuePlan(w, qty, state)` → `{ n: min(qty, Lager), recruitsMissing: max(0, n − freeMen), blocked: 'noStock' | 'noRecruit' | null }`. Kartenart `kit`, `kitPlan` und `vehiclePlan` entfallen aus `price.js`.
5. [x] Tests, siehe unten.

Tests R1 (vitest):
- `rules.test.ts` neu: Soldat mit `m16` zieht sich zurück (Rückzugsschwelle 75 %, Kampf bis zum Ende laufen lassen) → danach `at === "base"`, kein `w`, `stock.m16` um 1 höher; ein Soldat, der im Hof blieb, behält seine Waffe; der Siegbonus ist derselbe wie vor der Änderung (gleicher Seed). `buy kol` mit 2 Rekruten → `crew`; `buy` mit zusätzlichem Feld `crew:true` und 0 Rekruten → `crew` (Feld wird ignoriert).
- `rules.test.ts` Block "kit and buy with crew are one undo step (M16)" (Zeile 533 bis 625): die `crew:true`-Fälle (Zeile 603 bis 623) ersetzen wie oben; die `kit`-Fälle bleiben, solange die Aktion liegen bleibt.
- `price.test.ts` anpassen: Zeilen 76 bis 100 und 278 bis 311 (`kitPlan`, M15) entfallen; 112 bis 130 und 161 bis 185 (Fahrzeug mit fehlender Besatzung, Limits) neu; 327 bis 356 neu. Pflicht-Tests: (a) `weapon` × Menge 1/5/10 × jede Waffe: `total` = Abbuchung von `weapons`; (b) jedes Fahrzeug × Rekruten 0/1/3: entweder `blocked === 'noRecruit'` **und** der Server wirft `crew`, oder `total` = Abbuchung von `buy`; (c) `issuePlan` für Rekruten 0/2/10 × Lager 0/2/10 × Menge 1/5/10: `blocked` passt zum Server (`arm {w, n}` wirft `noRecruit`/`noStock` genau dann), sonst sind danach `n` Träger mehr und das Geld unverändert.
- Achtung Server: `arm {w,n}` bewaffnet heute stillschweigend weniger als n, wenn weniger Rekruten da sind. Die Oberfläche sperrt vorher (E2); die Regel selbst wird nicht geändert.
- R1 nicht ohne R2 und R3 pushen (die Reiter rufen bis dahin entfernte Funktionen aus `price.js`; R1 und R2 darum im selben Arbeitsgang bauen, vitest läuft nach R2).

### R2 PERSONAL

1. [x] Kartenreihenfolge: Rekrut, AK-47, M-16, Schrot, Arbeiter. Gruppenköpfe "REKRUT", "WAFFEN → ins Lager", "ARBEITER".
2. [x] Waffenkarte: Name = Waffe, Preis = Menge × Waffenpreis, `data-a='{"type":"weapons","w","n"}'`. Kein `data-kit` mehr auf Waffenkarten.
3. [x] Rekrut-Karte: `owned` zeigt "frei n" (heute nackte Zahl), `extra` "für Waffen und Besatzung".
4. [x] LAGER-Zeile über BASIS, immer sichtbar: je Kit ein Chip nach `issuePlan`, `data-a='{"type":"arm","w","n"}'`; gesperrt mit "n Rekruten fehlen"; leer-Hinweis. Kein Preis am Chip. "Alle bewaffnen n" bleibt (`armAll`), n = min(freie Rekruten, Waffen im Lager), gesperrt bei n = 0.
5. [x] `game.js`: `kitBuy` (Zeile 257) und der `data-kit`-Zweig für Waffen (Zeile 284) entfallen. Nach `arm` hängen die frisch Bewaffneten wie heute am Mauszeiger (`autoSelect`, Zeile 130 bis 137, bleibt).

Tests R2: `price.test.ts` Abschnitt "personal tab (M4, M5)" anpassen: (a) 0 Rekruten, leeres Lager → Waffenkarten klickbar mit `"type":"weapons"`, LAGER zeigt den Leer-Hinweis; (b) 3 Rekruten, Lager AK 5, Menge x1 → Chip "AK 5", klickbar, `"type":"arm","w":"ak","n":1`; (c) Menge x5, 3 Rekruten, Lager AK 5 → Chip `disabled`, Text "2 Rekruten fehlen"; (d) Menge x10, Lager AK 2, 10 Rekruten → `"n":2`; genau ein `"type":"armAll"` im HTML; (e) kein `data-kit` und kein "Soldat+" im HTML; (f) LAGER steht im HTML vor BASIS. Browser: Screenshot 1600x900 de und en, kein abgeschnittener Text, kleinste Schrift ≥ 10 px.

### R3 TECHNIK

1. [x] `vehicleCard`: `data-a` immer `{ type:'buy', t }`; `extra` "+n Sold." entfällt; bei `noRecruit` Zustand `locked`, Sperrtext "n Rekrut(en) fehlen", Tooltip "n × 10.000". Tooltip-Zeile "mitgekauft" entfällt.
2. [x] Spaltentext "Rekruten n" → "Rekruten frei n".

Tests R3: `menue-tabs.test.ts` Zeile 14 anpassen: Karte ohne Rekruten ist `disabled`, enthält "Rekruten fehlen", enthält nicht `"crew":true` und nicht "+3 Sold."; mit 3 Rekruten Preis "500.000" und klickbar.

### R4 Hologramm

1. [x] `base.js` `yardActions` (Zeile 109 ff.): Zeile mit `arm {w,id}`-Knöpfen entfernen (E6); "Waffe abgeben" bleibt.
2. [x] Gleiche Funktion: `man`-Knopf für geparkte Fahrzeuge entfernen (E7). Der Zweig für verlassene Fahrzeuge auf dem Feld (Zeile 166 ff.) bleibt.

Tests R4: e2e-Zeile 160 (klickt `#uholo [data-a=…arm…id]`) umstellen auf "Waffe abgeben, dann LAGER-Chip M-16". vitest: `yardActions` für Soldat enthält kein `"type":"arm"`.

### R5 Texte und Hinweis

1. [x] `tab-build.js`: Hinweiszeile unter der Waffenliste (Text in 3.3).
2. [x] Fehlertexte `noRecruit`, `crew` in `base.js`/`game.js` de und en auf das Wort "Rekrut" bringen.
3. [x] Prüfen: kein Text mehr mit "mitgekauft", "Soldat+", "+n Sold.".

Test R5: `grep -n "mitgekauft\|Soldat+\|Sold\\." public/*.js` liefert nichts.

### R6 e2e und Bot

1. [x] `test/e2e.mjs` "Abnahme Menue" (Zeile ca. 470 bis 510): neuer Assert: ohne Rekruten sind alle Fahrzeugkarten `disabled`; danach `recruit n:10` senden, damit die Preisschleife auch Fahrzeuge prüft. Zeile 494 (kein Bewaffnen in BASIS) bleibt. Zeile 500 (erste `[data-kit]`-Karte klicken, dann Platzier-Streifen) umstellen: Rekrut kaufen, AK kaufen, LAGER-Chip klicken, dann Streifen prüfen. Neuer Schritt: nach einem Kampf mit Rückzug liegt die Waffe im Lager.
2. [x] `test/bot.test.ts`: neuer Test "Bot schickt nie `buy` ohne volle Besatzung und bewaffnet nach jedem Kampf die Zurückgezogenen neu" (der Bot tut das schon: freie Rekruten + Lager → `armAll`) (über die Liste abgelehnter Aktionen: keine Ablehnung mit `noRecruit` oder `crew`). Bestehende Tests bleiben unverändert grün; der Bot-Code wird in R6 nicht angefasst.
3. [x] e2e gegen eine Kopie des Repos fahren (Regel aus `CLAUDE.md`).

### R7 Doku und Aufräumen

1. [x] `menue-plan-fable.md`: bei M15, M16 und E2 vermerken "ersetzt durch rekruten-modell-plan.md".
2. [x] `tablet-konzept.md`: Kartenbeschreibung PERSONAL und TECHNIK anpassen.
3. [x] Aktion `kit` bleibt in `rules.ts` liegen (E8). Entfernen ist ein späteres Paket mit Benes Ja. Der Bot bleibt unverändert.

---

## 5. Zusammenarbeit mit Bene

1. `rules.ts`: Block `buy`, Funktion `settle` mit Aufruf, eine Typzeile; zusammen unter 25 Zeilen. E3 ändert das Spielgefühl nach jedem Kampf (Bene informieren). R1 als eigener kleiner Commit, direkt nach `git fetch`.
2. `sim.js`: keine Änderung.
3. Tablet: `tab-personal.js` wird stark umgebaut, `tab-tech.js` wenig. Vor R2 Bene fragen, ob er dort gerade arbeitet.
4. Entfernt werden zwei doppelte Knöpfe im Hologramm (E6 Waffentausch, E7 besetzen bei geparkten Fahrzeugen). Nach Regel 5 der `CLAUDE.md` vorher Bene Bescheid geben.
5. Balance-Werte (Preise, Limits) werden nicht angefasst.

---

## 6. Entscheidungen (alle entschieden, Ben 12.12.2026)

| Nr. | Frage mit Beispiel | Optionen und Wirkung | Vorschlag |
|---|---|---|---|
| E1 | Du hast 3 Rekruten und klickst die AK-Karte. Was passiert? | A: Die AK wird gekauft und sofort einem Rekruten gegeben (ein Klick). Ohne Rekrut ist die Karte gesperrt. B: Die AK landet immer erst im Lager, ein zweiter Klick gibt sie aus (zwei Klicks je Soldat, dafür Waffen auf Vorrat kaufbar). | **ENTSCHIEDEN: B (Ben, 12.12.2026).** Waffen gehen ins Lager, ausgegeben wird im LAGER. |
| E2 | Menge steht auf x5, du hast 3 Rekruten. | A: Karte gesperrt, "2 Rekruten fehlen". B: Die Karte bewaffnet 3 und zeigt den Preis für 3. | **ENTSCHIEDEN: A (Ben, 12.12.2026).** Gilt für den LAGER-Chip. |
| E3 | Ein Soldat mit M-16 zieht sich zurück und steht wieder im Hof. | A: Er behält die M-16 und kann sofort wieder aufs Feld (wie heute). B: Die M-16 geht ins Lager, er ist wieder Rekrut, du weist neu zu. | **ENTSCHIEDEN: B (Ben, 12.12.2026).** Waffe ins Lager, Soldat wird Rekrut. |
| E4 | Brauchen Fabrik und Wirtschaftsgebäude Rekruten? Beispiel: Fabrik bauen geht nur mit 5 freien Rekruten. | A: Nein, Gebäude kosten nur Geld (wie heute). B: Ja, mit einer Zahl je Gebäude (neue Regel, ändert die Balance, braucht Bene). | **ENTSCHIEDEN: A (Ben, 12.12.2026).** Gebäude kosten nur Geld. |
| E5 | Knopf "Alle bewaffnen" im Lager. Nach E3 stehen nach jedem Kampf Rekruten und Waffen getrennt da. | A: Behalten: ein Klick verteilt alle Lagerwaffen an freie Rekruten, beste Waffe zuerst. B: Entfernen, ausgegeben wird nur je Waffe über die Chips (du bestimmst jede Verteilung selbst, mehr Klicks). | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |
| E6 | Klick auf einen Soldaten im Hof zeigt heute je Lagerwaffe einen Tausch-Knopf ("M-16 (2)"). | A: Tausch-Knöpfe entfernen. Tauschen heißt dann: "Waffe abgeben", danach LAGER-Chip. B: Behalten (zweiter Weg, aber gezielt für einen bestimmten Soldaten). | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |
| E7 | Klick auf ein geparktes Fahrzeug ohne Besatzung zeigt heute "besetzen", der Parkplatz-Chip auch. | A: Nur der Parkplatz-Chip. B: Beide behalten. | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |
| E8 | Nach dem Umbau benutzt niemand mehr die Server-Aktion `kit` ("Soldat+Waffe in einem"). | A: Liegen lassen (kein Risiko, toter Code bleibt). B: Entfernen samt Tests (sauberer, greift in die Regeln ein, braucht Benes Ja). | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |
| E9 | Folge aus E3: Ein Panzer zieht sich zurück und steht wieder auf dem Parkplatz. Was ist mit seinen 3 Mann? | A: Sie bleiben im Panzer, er kann sofort wieder aufs Feld (wie heute). B: Sie steigen aus und sind freie Rekruten, du besetzt neu (gleiche Logik wie bei der Waffe, ein Klick mehr je Fahrzeug und Runde). | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |
| E10 | Du stellst in der Aufstellung einen AK-Soldaten aufs Feld und holst ihn vor dem Kampf zurück ("zurückrufen"). | A: Er behält die AK (er hat nicht gekämpft, es ist nur ein verschobener Stein). B: Auch hier geht die AK ins Lager. | **ENTSCHIEDEN: A (Ben, 12.12.2026: "nimm überall deine Empfehlung").** |

Nicht in diesem Paket (nur vermerkt): "Besatzung aussteigen lassen" im Hof gibt es nicht; wer Rekruten aus einem Fahrzeug zurück will, muss es heute verkaufen.

---

## Stand

12.12.2026 (abends) — Ben: "nimm überall erstmal deine Empfehlung". E5 bis E10 damit entschieden: "Alle bewaffnen" bleibt; Tausch-Knöpfe und doppelter Besetzen-Knopf im Hologramm entfallen; `kit` bleibt liegen; Fahrzeug behält Besatzung nach Rückzug; Zurückrufen behält die Waffe. Plan freigegeben zum Bau.

12.12.2026 (später) — Ben hat E1 bis E4 entschieden (E1: erst ins Lager; E2: sperren; E3: Waffe ins Lager nach Rückzug; E4: Gebäude nur Geld). Abschnitte 2, 3.1, R1, R2, R6, R7 und die Tabelle sind darauf umgeschrieben. Neu dazu: E9 (Besatzung nach Rückzug), E10 (Zurückrufen).

12.12.2026 — Plan geschrieben. Gelesen: `CLAUDE.md`, `rules.ts` (Aktionen, `settle`, `view`), `sim.js` (Werte), `price.js`, `tab-personal.js`, `tab-tech.js`, `tab-build.js` (Aktionen), `game.js` (`kitBuy`, `autoSelect`), `base.js` (`yardActions`), `bot.ts`, Test-Stellen per Suche, `menue-plan-fable.md` (Gliederung, M15, M16, E1 bis E5). Live-Seite `hexfront.benedict-moebius.workers.dev` am 12.12.2026 in eigenem Edge-Fenster angesehen (Zwei-Spieler-Spiel, 1600x900, alle vier Reiter, Knopftexte ausgelesen). Nichts gebaut, nichts committet.

Nicht geprüft: `tablet-konzept.md` nur am Rande; `unit-holo.js` nicht gelesen (R4 prüft, ob dort eigene Knöpfe liegen); englische Oberfläche nicht angesehen; Zeilennummern gelten für Spitze `937b30d`.

## Definition of Done

Geprueft gegen (wenn gebaut):
1. `npx vitest run` grün, mit den neuen Tests aus R1 bis R4 und R6
2. `npx tsc --noEmit` ohne neue Fehler
3. `npm run test:e2e` Schritt "Abnahme Menue" grün (auf einer Kopie)
4. Screenshots 1600x900 PERSONAL und TECHNIK, de und en, je mit 0 und mit 3 Rekruten
5. `grep -rn "crew: *true\|crew:true" public src test` liefert nichts

Offen:
1. Bau R1 bis R7 — Bau-Sitzung
2. Bene informieren: Waffe geht nach Rückzug ins Lager (E3), zwei Hologramm-Knöpfe entfallen (E6, E7) — DEINE HANDLUNG (Ben), vor R1

## Stand (Bauer)

R1 | 12.12.2026 | rules.ts: `buy` ohne `crew`, `settle` legt Waffe nach Rückzug ins Lager (nur Soldaten, die im Feld standen); price.js: Fahrzeug `noRecruit`/`recruitsMissing`, `issuePlan`, `kit`/`kitPlan`/`vehiclePlan` entfernt; Tests rules/price angepasst, neu: Rückzug-Test, `issuePlan` über Rekruten 0/2/10 x Lager 0/2/10 x Menge 1/5/10, Fahrzeug x Rekruten 0/1/3; vitest 117/117 (Commit 20db82a)
R2 | 12.12.2026 | PERSONAL: Rekrut zuerst, Waffenkarten nach der Waffe ("AK-47") kaufen ins Lager, LAGER-Zeile über BASIS mit Chip "AK 5 → Rekrut ×n", gesperrt "n Rekruten fehlen", Leer-Hinweis, "Alle bewaffnen" bleibt; `kitBuy`/`data-kit` aus game.js entfernt; Screenshots 1600x900 de und en (0 und 3 Rekruten, Menge x5) geprüft, kleinste Schrift 12 px
R3 | 12.12.2026 | TECHNIK: Fahrzeugkarte ohne freie Rekruten gesperrt, Preis plus "3 Rekr. fehlen" (neues `lockSub` in `tablet-kit.js`), Tooltip "n × 10.000", Spalte "Rekruten frei n"; Screenshots de und en geprüft
R4 | 12.12.2026 | Hologramm: Waffentausch-Knöpfe und "besetzen" bei geparktem Fahrzeug entfernt (E6, E7); vitest `unitInfo`
R5 | 12.12.2026 | GEBÄUDE: Hinweis "Ausgeben: PERSONAL" in der Kopfzeile der Waffenliste (Volltext als Tooltip); Hilfe-Text und Fehlertexte `crew`/`noRecruit` auf "freie Rekruten"; `grep mitgekauft|Soldat+|Sold.|crew:true` in public/src leer
R6 | 12.12.2026 | e2e auf Kopie 23/23 Schritte grün (148 s), vitest 118/118; e2e "Abnahme Menue": ohne Rekruten alle Fahrzeugkarten gesperrt, danach 10 Rekruten, Preisschleife, Platzier-Streifen über Waffenkarte + LAGER-Chip; Hologramm ohne Waffentausch; bot.test.ts: keine Ablehnung `crew`/`noRecruit` über sechs Matches. Der e2e-Schritt "Rückzug legt Waffe ins Lager" ist nur in vitest (rules.test.ts) abgedeckt, weil der Kampfbefehl-Schritt in e2e auf Kopien hängt.
R7 | 12.12.2026 | menue-plan-fable.md (M15, M16, Regel-Absatz) und tablet-konzept.md (Zeile 2) mit Verweis auf diesen Plan; `kit` bleibt in rules.ts liegen (E8)
