# Startseite: einfacher und übersichtlicher, ohne Funktion zu verlieren

**Problem:** Der Startbildschirm hat gewachsen: Konto, Namensfeld, drei Spielarten, sechs Nebenknöpfe, ein Hinweistext, ein Grafik-Test und fünf Schalter oben rechts stehen gleichwertig untereinander. Der Spielname ist zu klein, die Hauptaktion ist nicht auf einen Blick zu erkennen, und der Inhalt passt bei kleineren Fenstern nicht auf einen Bildschirm.
**Intent:** Ben will eine einfachere, übersichtlichere Startseite, an der man in einer Sekunde sieht, wo man spielt, ohne dass irgendeine Funktion verloren geht. Das Layout soll aus Vorbildern anderer Spiele und aus Spieler-Feedback hergeleitet sein, nicht aus Geschmack.
**Goal (prüfbar):** (1) Mindestens zehn Vorbilder bewertet, mit Quellen. (2) Eine Funktionsliste der heutigen Startseite, jede Funktion hat im neuen Layout einen Platz. (3) Der Spielname ist deutlich größer. (4) Bei 1280×720 und 1500×900 ist die Hauptaktion ohne Scrollen sichtbar. (5) Alle Tests grün, Screenshots gegen das Layout geprüft.

Auftrag von Ben, 19.12.2026 („Arbeite erstmal ein richtiges Arrangement für diesen Startscreen aus … mindestens 10 Stück, bewerte die und suche Player-Feedback und erstelle danach das Layout“; „Der Name des Spiels muss größer sein“).

## 1. Funktionen der heutigen Startseite (Bestand, aus `public/start.js`)

| Nr. | Funktion | Heute |
|---|---|---|
| F1 | Spielname und „Winning Son Studios presents“ | kleiner Titel oben |
| F2 | Konto: Discord anmelden, angemeldet als, Abmelden, Testkonto (nur lokal) | Karte unter dem Titel |
| F3 | Namensfeld (mit Discord-Namen vorbelegt, änderbar) | in der Konto-Karte |
| F4 | Statistik, Rangliste | Knöpfe in der Konto-Karte; Rangliste auch für Gäste |
| F5 | Gegner suchen (zufälliger Spieler, Ranked) | große Kachel |
| F6 | Einladungslink (Freunde, immer unranked) | große Kachel |
| F7 | Gegen Bot (vier Stufen: leicht, mittel, schwer, sehr schwer) | große Kachel mit Stufenknöpfen |
| F8 | Neuigkeiten (mit „Neu“-Marke und Versionszeile) | breiter Knopf |
| F9 | Einheiten (alle Einheiten mit Preisen und Werten) | breiter Knopf |
| F10 | Flaggen-Designer | breiter Knopf |
| F11 | Tutorial | breiter Knopf |
| F12 | Discord-Server beitreten | breiter Knopf |
| F13 | Hinweistext von Ben und Benedict mit Gruß | Textfeld unten |
| F14 | Grafik testen (Leistungsmessung) | Knopf unten rechts |
| F15 | Version unten links | kleiner Text |
| F16 | Grafik-Stufe, Sprache, Einstellungen, Ton, Hilfe | fünf Schalter oben rechts |

## 2. Plan

1. Drei Recherche-Agenten (Sonnet, ohne Browser) bewerten zwölf Startbildschirme: Strategie (Age of Empires IV, StarCraft II, Company of Heroes 3, Northgard), Wettbewerb (Dota 2, Valorant, Rocket League, Halo Infinite), schlicht (Among Us, Slay the Spire, Hades, Fall Guys). Je Spiel: Aufbau, Bewertung 1 bis 5 (Klarheit, Schlichtheit, Hierarchie, Weg zum ersten Spiel), Spieler-Feedback mit Quellen.
2. Aus den belegten Regeln ein Layout ableiten und im Abschnitt 4 festhalten, Funktion für Funktion zugeordnet.
3. Bauen in `public/start.js` und `public/start.css`, Titel größer.
4. Prüfen: Screenshots bei 1280×720, 1500×900 und schmal, Tests.
5. Karte und Changelog nachführen.

## 3. Recherche und Bewertung

Ehrlich vorweg: Die Web-Recherche belegt Layouts kaum (Screenshots fehlen, Reddit und Steam oft nicht abrufbar). Die Noten 1 bis 5 sind Einschätzungen der Agenten und NICHT belegt (N). Belegt (B) heißt: mindestens eine geöffnete Quelle.

| Spiel | Aufbau (Kern) | Note K/S/H/W | Spieler-Feedback |
|---|---|---|---|
| Valorant | Play-Knopf als klare Hauptaktion, Navigation daneben | 4/4/5/4 (N) | B: Umstellung auf senkrechte Liste (Patch 5.08) kostete Klicks, Spieler forderten Rücknahme, Riot besserte in 5.10 nach; Riot-Ziel: weniger Deko, klarerer Aufruf zur Hauptaktion |
| Rocket League | Spielwahl als Karten (Wettbewerb, Gelegentlich, Offline, Privat, Training) | 4/3/4/4 (N) | B: Veteranen fanden die Umstellung 2020 unnötig, Menü habe mit neuen Inhalten nicht Schritt gehalten |
| Halo Infinite | vier Reiter Play, Anpassen, Community, Shop; Play vorgewählt | 4/4/3/3 (N) | B: Kritik an der Tiefe der Untermenüs, nicht an der Startseite |
| Dota 2 | Play-Knopf prominent, Banner und Update-Portal | 3/3/4/4 (N) | nichts Belastbares zum Hauptmenü |
| Age of Empires IV | Porträt unten links, Menü „blockig“ | 3/3/3/4 (N) | eine Quelle: blockig, saisonales Bild verdeckt; AoE II: versteckte Funktionen (Replays, Mods) stören |
| StarCraft II | Widgets, „What's New“-Panel das nach Schließen zubleibt | 3/2/3/3 (N) | eine Quelle (alt): Oberfläche unterdurchschnittlich |
| Company of Heroes 3 | nicht belegt | 3/4/3/3 (N) | zwei Quellen: Menü kahl, wirkt provisorisch |
| Northgard | nicht belegt | nicht bewertbar | nichts Belastbares |
| Among Us | wenige große Knöpfe, Version unten links | 4/4/4/4 (N) | eine Quelle: neues Menü 2023, Version unten links; sonst nichts |
| Slay the Spire | senkrechte Textliste, „Weiter“ zuerst, Patch Notes als Eintrag | 5/5/4/4 (N) | nichts gefunden |
| Hades | Titelbild, wenige Texteinträge, dann direkt ins Spiel | 5/5/5/5 (N) | nur Lob für Menü-Animationen (eine Quelle) |
| Fall Guys | Lobby voller Shop, Pass, Events | 3/2/3/4 (N) | eine Quelle: UI von 2021 „unfertig“, Rückkehr zur alten gefordert |

Allgemeine Regeln (belegt, Kotaku und Xsolla je mit zwei Quellen für Punkt 2; die anderen eine Quelle): 1. Hauptaktion dominant, wenige Einträge. 2. „Weiter/Spielen“ an erster Stelle. 3. Keine Zwangs-Intros. 4. Kurze Animationen (200 bis 400 ms). 5. Menü passt zum Ton des Spiels.

Daraus abgeleitete Regeln für uns:
1. Eine Hauptaktion deutlich größer als der Rest (Valorant, Halo, Riot-Aussage).
2. Bekannte Wege nicht länger machen: „Gegner suchen“ bleibt ein Klick (Valorant-Rückschlag).
3. Nichts verstecken: alle Nebenfunktionen bleiben sichtbar in einer Leiste (AoE-II-Kritik).
4. Keine Shop- und Eventflächen, wenig Beschreibungstext (Fall Guys).
5. Spielname groß, Studio-Zeile klein.

## 4. Layout (gebaut)

Von oben nach unten:
1. Spielname sehr groß (bis 112 px, vorher 58 px), darüber „Winning Son Studios presents“ klein. [F1]
2. Konto-Karte mittig, schmal: Bild, „Angemeldet als“, Namensfeld, Statistik, Rangliste, Abmelden. [F2 bis F4]
3. Spielwahl in einer Reihe: Gegner suchen (breiteste Kachel, Akzentrand, größere Schrift) · Einladungslink · Gegen Bot mit vier Stufen. [F5 bis F7]
4. Nebenfunktionen als eine schmale Leiste ohne Beschreibungstext: Neuigkeiten (mit „Neu“) · Einheiten · Flaggen-Designer · Tutorial · Discord. [F8 bis F12]
5. Hinweistext klein und ruhig unten, kein schwebendes Feld mehr. [F13]
6. Ecken wie bisher: Schalter oben rechts [F16], Grafik testen unten rechts [F14], Version unten links [F15].
Schmale Fenster (unter 760 px): alles einspaltig wie vorher.

Alle 16 Funktionen sind vorhanden; verändert sind nur Größen, Spannweiten und das Ausblenden der Beschreibungszeilen der Nebenknöpfe.

## 5. Stand

- 19.12.2026: Paket angelegt, drei Agenten (zwölf Spiele) ausgewertet, Layout gebaut in public/start.css (Abschnitt am Dateiende). Geprüft im Browser bei 1280×720 und 390×800; Tests siehe Commit.
- Offen: Ben schaut an; Entscheidung, ob die Beschreibungszeilen der Nebenknöpfe wieder erscheinen sollen.
