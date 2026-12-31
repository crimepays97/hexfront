# Werkstatt  (Datei: docs/features/werkstatt.md)

Stufe: neu. Bene 31.12.2026. Gilt für den neuen Classic (`b.alt`), 1 gegen 1.

## Zweck
In der Kommandozentrale rüstet der Spieler seine Einheitentypen um: Waffe, Aufsatz, Panzerung oder Bauart, Ausrüstung und ein Tech-Modul. Jedes Modul gibt etwas und kostet etwas (einen Wert oder Geld), sodass dieselbe Einheit als Fernkämpfer, Stürmer, Späher oder Panzerbrecher gespielt werden kann. Jeder Umbau ist am Modell zu sehen.

## Werte
**Ablauf.** Die Werkstatt ist ein eigener Reiter der Kommandozentrale (Bene 31.12.2026, vorher ein Knopf unten): je Fraktion die Einheiten als Karten mit Preis, Ausrüstung und den belegten Tech-Slots. Ein Klick auf eine Karte öffnet den Vorführraum. Am Modell sitzen Marken (Waffe, Aufsatz, Brust, Gürtel, Rücken; beim Fahrzeug Rohr, Wanne, Heck, Dach). Klick auf eine Marke oder auf die Stelle am Modell öffnet unter der Einheit die Auswahl dieses Platzes. Die Tafel links zeigt nur an (Bene: „das Menü ist nur zur Darstellung“), die Tafel rechts die Werte mit Ausrüstung (geändert gelb, Grundwert grau in Klammern) und den Preis im Match.

**Plätze.** Infanterie: Bewaffnung, Aufsatz, Panzerung, Ausrüstung, Tech. Fahrzeuge: Bewaffnung, Bauart, Ausrüstung, Tech. Helikopter: Bewaffnung, Bauart, Tech. Ohne Waffenplatz: Macheten-Biker, Babushka, K2-Volga, DARIA-2. Ohne Werkstatt: Nordstar, Kartellboss, Sanitäts-LKW, Radar-LKW, Spawn-LKW.

**Varianten.** Drei je Einheit, gespeichert im Browser (`wf_fits`). Die gewählte Variante geht ins Match und bleibt dort fest.

**Tech-Slots.** 6 je Fraktion (`TECH_SLOTS`): so viele Einheitentypen dürfen ein Tech-Modul tragen.

**Preis.** Der Geldpreis der Karte im Match = Grundpreis × (1 + Summe der Preisanteile), mindestens die Hälfte. Chips, Schrott und Bestellplätze bleiben.

| Platz | Modul | Wirkung | Preis |
|---|---|---|---|
| Inf. Bewaffnung | Langer Lauf | Reichweite +20 %, Feuerrate −15 % | +5 % |
| | Kurzer Lauf | Feuerrate +25 %, Reichweite −20 % | 0 |
| | Hartkern-Munition (nur Schusswaffen) | Durchschlag +5, Schaden −10 % | +5 % |
| Inf. Aufsatz | Zielfernrohr | Sicht +30 % | +5 % |
| | Trommelmagazin (nur Schusswaffen) | Feuerrate +15 %, Tempo −5 % | +5 % |
| Inf. Panzerung | Leichte Weste | Tempo +15 %, Leben −20 % | −10 % |
| | Schwere Panzerung | Leben +30 %, Panzerung +1, Tempo −15 % | +20 % |
| Inf. Ausrüstung | Verbandszeug | heilt 3 % des vollen Lebens je Sekunde, 5 s nach dem letzten Treffer | +10 % |
| | Tarnumhang | Gegner sehen die Einheit erst aus 65 % der Entfernung, Tempo −5 % | +10 % |
| Inf. Tech | Exoskelett | Tempo +20 %, Leben +20 % | +15 % |
| | Smart-Visier | Feuerrate +15 %, Reichweite +10 % | +15 % |
| | Aufklärungsdrohne | Sicht +60 % | +10 % |
| Fzg. Bewaffnung | Langrohr | Reichweite +15 %, Feuerrate −10 % | +5 % |
| | Schweres Kaliber | Schaden +25 %, Durchschlag +5, Feuerrate −20 % | +10 % |
| | Schnelllader | Feuerrate +20 %, Reichweite −10 % | +5 % |
| Fzg. Bauart | Leichtbau | Tempo +20 %, Ölverbrauch −20 %, Leben −20 % | −10 % |
| | Zusatzpanzerung | Leben +25 %, Panzerung +3, Tempo −15 %, Ölverbrauch +20 % | +20 % |
| Fzg. Ausrüstung | Bordwerkzeug | heilt 1,5 % je Sekunde, 5 s nach dem letzten Treffer | +10 % |
| | Tarnnetz | gesehen erst aus 65 % der Entfernung, Tempo −5 % | +10 % |
| Fzg. Tech | Aktivschutz | Panzerung +5, Leben +10 % | +20 % |
| | Feuerleitrechner | Feuerrate +15 %, Reichweite +10 % | +15 % |
| | Wärmebildgerät | Sicht +60 % | +10 % |
| | Turbolader | Tempo +25 %, Ölverbrauch +25 % | +10 % |

Beispiel Sturmsoldat (10.000 $, 100 Leben, 22,1 m): mit Langem Lauf, Schwerer Panzerung, Verbandszeug und Exoskelett 15.000 $, 156 Leben, Panzerung 1, 26,5 m, ein Schuss alle 0,59 s statt 0,5 s. Kampfpanzer (120.000 $) mit Schwerem Kaliber, Zusatzpanzerung und Aktivschutz: 180.000 $, 500 Schaden, 1.719 Leben, Panzerung 18, Durchschlag 15, ein Schuss alle 4,38 s, 6,3 statt 7,4 km/h.

Daten: `MODULES`, `TECH_SLOTS`, `FIT` in `public/fits.js`; Speicher `public/fit-store.js`.

## Spielertext
Reiter „Werkstatt“ / „Workshop“. Plätze: Bewaffnung / Weapon, Aufsatz / Attachment, Panzerung / Armor, Bauart / Build, Ausrüstung / Equipment, Tech / Tech, leer „Standard“.
Module (de / en): Langer Lauf / Long barrel (Werfer: Weitschuss-Treibsatz / Long-range charge, Flamme: Druckdüse / Pressure nozzle), Kurzer Lauf / Short barrel (Schnelllader / Quick loader, Breitdüse / Wide nozzle), Hartkern-Munition / Hard-core rounds, Zielfernrohr / Scope, Trommelmagazin / Drum magazine, Leichte Weste / Light vest, Schwere Panzerung / Heavy armor, Verbandszeug / First-aid kit, Tarnumhang / Ghillie cloak, Exoskelett / Exoskeleton, Smart-Visier / Smart sight, Aufklärungsdrohne / Scout drone, Langrohr / Long gun, Schweres Kaliber / Heavy caliber, Schnelllader / Autoloader, Leichtbau / Light build, Zusatzpanzerung / Add-on armor, Bordwerkzeug / Tool kit, Tarnnetz / Camouflage net, Aktivschutz / Active protection, Feuerleitrechner / Fire control, Wärmebildgerät / Thermal sight, Turbolader / Turbocharger.
Jede Kachel zeigt die Wirkung als Symbol mit Zahl: grün Vorteil, rot Nachteil, gold Preis. Die Zahlen kommen aus `MODULES` (`modRows`). Im Match stehen die Module im Kartenfenster (Zeile „Werkstatt“, geänderte Werte gelb mit Grundwert) und im Einheitenfenster je Modul eine Zeile.

## Stark und schwach gegen
- **Reichweite** (Langer Lauf, Langrohr, Smart-Visier): schießt zuerst, verliert im Nahkampf gegen dieselbe Einheit mit Kurzem Lauf.
- **Panzerung** (Schwere Panzerung, Zusatzpanzerung, Aktivschutz): stark gegen viele schwache Treffer (Uzi, MG), schwach gegen Durchschlag (Hartkern-Munition, Schweres Kaliber, Tier III und IV) und gegen alles, was sie umläuft: sie ist langsamer und teurer.
- **Leichtbau, Leichte Weste, Turbolader:** schneller am Haus und billiger, fällt aber schneller.
- **Tarnung:** hilft gegen Einheiten mit kurzer Sicht; Zielfernrohr, Drohne und Wärmebild gleichen sie aus, gegen eine Seite mit GNSS wirkt sie nicht.
- **Heilung:** lohnt für Einheiten, die Gefechte überleben und sich zurückziehen; im Dauerfeuer wirkungslos.

## Entscheidungen
**Bene:** Module ändern den Preis im Match. Tech-Slots als Armee-Budget. Bis zu drei gespeicherte Varianten, eine geht ins Match und bleibt fest. Die Auswahl geschieht am Modell (Waffe oder Bereich anklicken), die Tafel zeigt nur an.

**Von der KI gewählt:** alle Zahlen und Preisanteile der Tabelle; 6 Tech-Slots; die aktive Variante ist der gewählte Reiter; Speicher im Browser, kein Abgleich mit dem Konto; die Ausrüstung geht beim Betreten des Raums und bei jeder Änderung an den Server und gilt, bis das Match beginnt; Bots und Tutorial ohne Ausrüstung; Nebenwaffen (Seiten-MGs, Raketenbehälter) bleiben unberührt; nur der Geldpreis ändert sich; Tarnung wirkt nur, wo der Nebel verbergen kann; die Ausrüstung des Gegners ist an seinen Modellen zu sehen; Aussehen aller Anbauten; die Auswahl steht unter dem Modell, damit sie es nie verdeckt.

**Offen, für Bene:** Braucht ein Modul Mikrochips (laut Merkzettel je Einheit zu erfragen)? Bisher keins.

## Checkliste neue Mechanik
1. **Lebenszyklus.** Die Ausrüstung wird beim Kauf der Karte in die Einheit geschrieben (`u.ft`, `putCard`) und bleibt bis zu ihrem Ende. Beim Ablauf (Hologramm) und als Gefallener behält ein Soldat sein Aussehen; Fahrzeugwracks sind die gewohnten Wracks ohne Anbauten. Nach Matchbeginn nimmt der Server keine Änderung mehr an.
2. **Beteiligte.** Alle Karten mit Werkstatt, je Fraktion; Stellungen, Gebäude, Schläge und die fünf Karten oben nicht.
3. **Wechselwirkungen.** Forschung, Fraktion, Stufe und Dach wirken wie bisher, die Module kommen als letzter Faktor dazu (`fitStats` in `sim.js`). Panzerung und Durchschlag der Module zählen in derselben Rechnung wie die Grundwerte (fester Abzug, kein Faktor). Replay, Neuladen und Schlüsselszene bekommen die Ausrüstung aus dem Zustand des Raums.
4. **Stapelung.** Schaden, Feuerrate, Reichweite, Tempo, Leben: Basis × Fraktion × Forschung × Stufe × Modul. Je Platz ein Modul, also höchstens drei Module auf demselben Wert (Kurzer Lauf + Trommelmagazin: Feuerrate ×1,44; mit Smart-Visier ×1,65, bei Reichweite ×0,88).
5. **Einfachheit.** „Jeder Platz trägt ein Modul, das etwas gibt und etwas kostet.“ Alles steht in einer Tabelle, kein Sonderfall je Einheit.
6. **Sinnprobe.** (a) Anderes Spielgefühl: dieselbe Einheit in anderer Rolle. (b) Ohne die Werkstatt spielt sich jede Fraktion wie bisher. (c) Gilt je Einheitentyp nach Wahl des Spielers. (d) Ein Satz, siehe 5.
7. **Spannweite.** Boden: keine Ausrüstung, das Spiel ist Bit für Bit wie vorher. Decke: eine Einheit mit allen Plätzen kostet bis +55 % (Soldat) bzw. +60 % (Panzer). Nicht mit Bots gemessen (Bene spielt selbst).
8. **Abschlussfeld.** Die drei unangenehmsten Fälle:
   - Zwei Browser mit derselben Ausrüstung rechnen dieselbe Partie, und ohne Ausrüstung ändert sich nichts: `test/fits.test.ts` („two browsers …“, „without fits nothing …“), `node tools/tactics-measure.mjs hash` und `node tools/perf/sim.mjs echt classic 20 5400` (Prüfsumme `8fdb84887e021421`, wie V789).
   - Ein gefälschter Auftrag (unbekanntes Modul, zwei Module in einem Platz, mehr als 6 Tech-Slots, fremde Fraktion): der Server und `cleanFits` behalten nur Gültiges („the server keeps only known shapes“, „an army has TECH_SLOTS …“).
   - Kein Modul ist umsonst, und Panzerung bleibt ein fester Abzug („no module is free …“, „armour of a module is taken off every hit …“).
