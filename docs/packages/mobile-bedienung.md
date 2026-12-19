# Handy und Tablet: Menüs und Spiel bedienbar machen

**Problem:** Hexfront ist für Maus und Breitbild gebaut. Auf Handys und Tablets laufen Untermenüs über den Rand, und die Bedienung im Spiel (Auswählen, Befehle, Kamera, Forschung, Karten) ist auf Touch nicht ausgelegt.
**Intent:** Ben und Bene wollen, dass man No Man's Table auch auf Handys und Tablets spielen kann, ohne dass Desktop-Funktionen verloren gehen.
**Goal (prüfbar):** (1) Jede Menüseite (Einheiten, Fraktionsseiten, Flaggen-Designer, Neuigkeiten, Statistik, Rangliste, Tutorial, Forschung, Endbildschirm) passt bei 390×800 und 768×1024 ohne waagerechtes Scrollen und mit Tippflächen von mindestens 44 px. (2) Das Spiel ist mit Touch durchspielbar: auswählen, Befehle geben, Kamera bewegen und zoomen, Forschung öffnen. (3) Breitbild bleibt unverändert. (4) Je Seite ein Screenshot bei 390×800 als Beleg.

Auftrag von Ben, 19.12.2026: „Kannst du danach mal alle Menü-Unterpunkte und auch das In-Game-UI auf Mobile anpassen? Dass man das auf Handys und Tablets auch spielen könnte“. Voraus ging: Startseite schmal angepasst (V488, erledigt).

## 1. Erster Befund (19.12.2026, Browser bei 390×800)

| Seite | Befund |
|---|---|
| Startseite | angepasst: einspaltig, Goldknopf, 2×2-Leiste (V488) |
| Alle Einheiten (Übersicht, Fraktionsseiten) | war: Fraktionskarten über den Rand. Jetzt: 2 Spalten, kleinere Köpfe, Karten halbbreit, Tabs in eigener Zeile (gemacht, 19.12.) |
| Flaggen-Designer | war: Breitbild-Aufbau rechts abgeschnitten. Jetzt: einspaltig, Zeichenfläche oben festgehalten, Tippflächen 40 px (gemacht, 19.12.) |
| Neuigkeiten, Statistik, Rangliste | geprüft bei 390×800, passen ohne Änderung |
| Tutorial, Forschung, Endbildschirm, Spiel | folgt mit dem Spiel-Teil |

## 2. Plan

1. Audit: jede Seite bei 390×800 und 768×1024 aufrufen, Screenshot, Mängel notieren (Tabelle hier ergänzen).
2. Menüseiten nacheinander anpassen (eine CSS-Regel je Mangel unter `@media (max-width:760px)`, Breitbild nicht anfassen).
3. Spiel-UI: Leiste, Kartenhand, Befehle, Forschung auf Touch; Kamera mit Ein-Finger-Ziehen und Zwei-Finger-Zoom; Doppeltippen als Doppelklick.
4. Test: Browser-Screenshots je Seite, Volltests, Breitbild-Gegenprobe.

## 3. Stand

- 19.12.2026: Paket angelegt, Erstbefund (Einheiten, Flaggen-Designer laufen über).
- 19.12.2026: Menüseiten (Einheiten, Flaggen-Designer) angepasst, Neuigkeiten/Statistik/Rangliste geprüft. Offen: Spiel-UI, Forschung, Endbildschirm, Touch-Bedienung.
