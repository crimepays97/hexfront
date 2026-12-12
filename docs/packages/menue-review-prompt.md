# Prompt für die Fable-Prüfsitzung: Tablet-Menü (nur prüfen und planen, nicht bauen)

Arbeitsordner der neuen Sitzung: `C:\Users\benkn\Claude\keel-harness\user-projects\hexfront`

```
Du bist Prüfer und Planer, NICHT Bauer. Ändere keinen Code, committe nichts, pushe nichts, starte keine Agenten, die Dateien ändern. Schreibe nur eine einzige neue Datei: docs/packages/menue-plan-fable.md. Antworte auf Deutsch, knapp, ohne Fachjargon. Die Sitzung soll in etwa 30 bis 45 Minuten fertig sein: lies gezielt, nicht alles.

PROBLEM
Hexfront (Zwei-Spieler-Browserspiel, Repo hexfront, Branch feature/three-engine, alles lokal) hat ein Tablet-Menü rechts unten mit vier Reitern: PERSONAL, TECHNIK, GEBÄUDE, FORSCHUNG. Ben (Owner) versteht die Logik an mehreren Stellen nicht: Welche Karte kauft was, warum kauft eine Waffenkarte einen Soldaten mit, was bewirkt die Fabrik für gekaufte Waffen, wo steht was doppelt, wo sind Klickwege zu lang. Beispiele, die Ben schon gemeldet hat: Im Lager gab es neben dem Bestand noch „+ kaufen" (doppelt, inzwischen entfernt); Waffen hatten Leben-Balken (sinnlos, inzwischen echte Zahlen statt Skala); Geld und Einnahmen standen im Tablet UND in der Konsole links (inzwischen nur Konsole).

INTENT
Ein Menü, das jemand ohne Erklärung versteht: jede Funktion ist genau einmal da, wo man sie erwartet, Preise sind überall sichtbar und stimmen mit der Abbuchung überein, so wenig Text wie möglich (Symbole statt Sätze), gut navigierbar auf großem Bildschirm und auf Tablet-Größe. Es darf KEINE heutige Funktion verloren gehen.

GOAL
Eine Datei docs/packages/menue-plan-fable.md mit (1) Befunden, (2) einem konkreten Soll-Aufbau des Menüs aus den vorhandenen Funktionen, (3) einem Bauplan in Arbeitspaketen, die ein anderer, weniger starker Bauer (Sonnet) ohne Rückfragen umsetzen kann, (4) einer kurzen Liste echter Entscheidungen, die Ben treffen muss (mit Empfehlung).

LIES ZUERST (in dieser Reihenfolge)
1. docs/packages/tablet-konzept.md (bisheriges Konzept, Funktions-Inventar mit 38 Zeilen = Verlust-Checkliste, Logikfehler-Katalog)
2. src/game/rules.ts und public/sim.js (die echten Spielregeln: Preise, Soldaten-Limit 60, Fahrzeug-Limit, Besatzung, Waffen, Fabrik, Forschung, Einkommen). Das Menü muss zu DIESEN Regeln passen; Regeln ändern ist nicht Teil der Aufgabe, aber du darfst Regeländerungen als Vorschlag mit Begründung in die Entscheidungsliste schreiben.
3. Die Reiter: public/tab-personal.js, tab-tech.js, tab-build.js, tab-research.js (Dateikopf jeweils = Kontext und Hooks), public/tablet-kit.js, public/price.js, public/console.js (Konsole links: Geld, Einnahmen, Runde, Leben, vier Tasten).
4. public/game.js: Funktion ctx() und der Klick-Handler für #shop (Verdrahtung der Reiter), nur lesen.

SO PRÜFST DU
- Spiele es wirklich: Dev-Server läuft auf http://localhost:8799 (nicht neu starten). Öffne die Adresse mit einem Hash (z. B. http://localhost:8799/#pruefung1) in ZWEI getrennten Browserfenstern/Kontexten (zweiter Spieler), Bildschirm 1600x900. Klicke jeden Reiter und jede Karte an. Nutze playwright-core aus dem Repo (node_modules) oder den Browser deines Werkzeugs; lege Skripte nur in dein Scratchpad. Mache Screenshots und sieh sie dir an.
- Prüfe aus Sicht eines neuen Spielers, der nur Deutsch liest: Was kauft die Karte? Was kostet es wirklich? Was passiert danach? Wo klicke ich als Nächstes? Was bedeutet jedes Symbol ohne Tooltip?
- Prüfe jede Funktion aus dem Inventar in tablet-konzept.md: ist sie noch erreichbar, wie viele Klicks, gibt es sie doppelt?
- Bekannte Unklarheiten, bitte konkret beantworten: (a) Soldat-Karte vs. Waffen-Karte (Waffenkarte = Soldat + Waffe als fertiger Kämpfer; Soldat-Karte = unbewaffneter Rekrut für Fahrzeug-Besatzungen): ist das so verständlich oder gehört es anders gelöst? (b) Lager und „Im Hof": was ist das für einen Spieler, braucht man beides? (c) Fabrik: stellt Waffen mit Aufsätzen (Visier, Schnellfeuer, panzerbrechend) her, die im Lager landen; gekaufte Waffen bleiben Standard. Ist das im Menü erkennbar? (d) Soldaten-Zähler n/60, Fahrzeug-Platz, Besatzung: wo und wie soll das stehen? (e) Forschung: Stufen, Wirkung in Zahlen sichtbar? (f) Wie kommt man vom Spielfeld (Klick auf eigene Einheit/Gebäude) ins richtige Menü, und zurück?
- Bildschirmgrößen: Tablet-Fenster ab etwa 440 px Breite, darunter Flat-Modus (Konsole über Tablet gestapelt); prüfe 1600x900 und 1100x900 und ein schmales Fenster.

REGELN FÜR DEN PLAN
- Nur die vorhandenen Funktionen. Nichts weglassen, nichts erfinden außer klar markierten Vorschlägen.
- Jede Zahl, die im Menü steht, muss aus den Regeln stammen (echte Werte, keine Skalen).
- Jede Information genau einmal. Geld, Einnahmen, Runde, Leben, Timer gehören in die Konsole links, nicht ins Tablet.
- Kein Chinesisch, nur Deutsch und Englisch.
- Der Bauplan nennt je Paket: Ziel in einem Satz, betroffene Dateien, was genau sich ändert, woran man es testet (messbar, z. B. „Preis auf Karte = Geld-Differenz"), und Reihenfolge/Abhängigkeiten. Kleine Pakete, jedes für sich lauffähig.

ABGABE
Schreibe docs/packages/menue-plan-fable.md (Format: Problem, Intent, Goal; Befunde nummeriert mit Schweregrad; Soll-Aufbau je Reiter als einfache Skizze mit Kästchen-Text; Bauplan; Entscheidungen für Ben). Am Ende nenne in drei Zeilen: wie viele Befunde, wie viele Pakete, welche zwei Entscheidungen am wichtigsten sind.
```
