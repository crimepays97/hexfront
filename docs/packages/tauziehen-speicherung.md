# Tauziehen: gespeicherte Partien, Monats-Saison, Langzeitwerte (Server)

Grundlage für eine Datenschutz-Prüfung. Code: `src/tug-store.ts`, `src/game-room.ts` (`archiveTug`), `src/index.ts` (`/api/tug/*`), Tests `test/tug-store.test.ts`.
Schalter und Hinweistext in der Oberfläche fehlen noch.

## Was wird gespeichert

| Tabelle | Inhalt | Wie lange | Wer sieht es |
|---|---|---|---|
| `tug_games` | Eine Partie zum Nachspielen: Zufalls-Kennung, Raum und Startwert (bzw. Konto, Startwert, Länge bei Partien gegen den Computer), Zeitpunkt, Konto-Kennung je angemeldetem Platz, Sieger, Dauer, VERSION, Regelstand, Startwert, Karten beider Seiten, Schläge, Befehls-Log beider Seiten; gegen den Computer dazu dessen Platz und Stufe. **Keine Namen, kein Avatar, keine IP.** | höchstens 90 Tage. Raum-Partien: 30 je Konto, 200 insgesamt. Hochgeladene gegen den Computer getrennt davon: 10 je Konto, 100 insgesamt | alle angemeldeten Spieler (Liste und Abruf) |
| `tug_season` | je Konto und Monat: Punkte, Spiele, Siege, Niederlagen, Zeit der letzten gewerteten Partie | ohne Frist | Rangliste: alle angemeldeten Spieler |
| `tug_totals` | je Konto: Spiele, Siege, Niederlagen, Spielzeit, längste Partie, laufende und längste Siegesserie, kills, score, bought, crates, rushes, holds, bestCombo | ohne Frist | nur das eigene Konto |
| `tug_counted` | Kennung gezählter Partien und das Konto-Paar (Schutz vor doppeltem Zählen und für die Tagesgrenze) | 2 Tage (Aufräumen beim nächsten Zählen) | niemand |
| `tug_hidden` | Konten, die ihre Partien nicht zeigen wollen, mit Zeitpunkt | bis zum Zurücknehmen | nur das eigene Konto (ja/nein) |

`tug_pairs` (Bilanz je Kontopaar) ist unverändert.

## Regeln

- Gespeichert wird eine Raum-Partie nur, wenn beide Browser dasselbe Ergebnis melden (auch Unentschieden). Aufgegeben, weggeblieben, jede Prüfsummen-Abweichung (auch eine einmalige; zeigt sie sich erst nach dem Speichern, wird die Partie wieder gelöscht), verschiedene Versionen: nicht gespeichert.
- Partien gegen den Computer schickt ein angemeldeter Browser selbst. Sie werden geprüft (Form, Größe 500 000 Zeichen, 6000 Befehle, ein Upload je 20 s und 20 je Stunde), aber **nicht** nachgerechnet; sie zählen weder für die Saison noch für die Langzeitwerte.
- Nicht angemeldete Plätze haben keinen Namen; Anzeige „Gast“. Namen Angemeldeter werden beim Anzeigen aus `users` geholt. Befehle mit freiem Text, der keine Karte und kein Schlag ist, werden nicht gespeichert.
- Antworten enthalten nie eine Konto-Kennung (Discord-ID) und keinen Avatar (dessen Adresse enthält die ID).
- Partien ohne jedes Konto teilen sich eine Grenze von 30.
- Abgelaufene Partien werden beim Speichern und Abrufen gelöscht (Abfragen liefern nie Abgelaufenes) und zusätzlich durch einen täglichen Alarm, solange Partien gespeichert sind: also spätestens etwa einen Tag nach Ablauf.
- **Meine Partien nicht zeigen:** nimmt alle Partien, in denen das Konto sitzt, aus Liste und Abruf aller anderen (auch des Gegners darin). Nichts wird gelöscht; zurücknehmbar.
- **Meine Partien löschen:** löscht die ganzen Partien dieses Kontos, also auch für den Gegner darin. Saison, Langzeitwerte, `tug_pairs`, `guest_matches` und alle anderen Tabellen bleiben.
- Ein Konto-Löschen gibt es in der Anwendung nicht; die neuen Tabellen wären dort mit zu berücksichtigen.

## Saison

- Kalendermonat in UTC. Gewertet: zwei verschiedene angemeldete Konten, Sieger, beide Browser einig **oder** vom Server entschieden (aufgegeben, weggeblieben; sonst könnte man Niederlagen durch Aufgeben vermeiden). Vom Server entschiedene Partien geben erst ab 2 Minuten Spielzeit Punkte.
- **Weggeblieben** (nur zwei verschiedene angemeldete Konten): wer nach der ersten Spielminute die Seite schließt und 60 s nicht zurückkommt, verliert. Eine Siegmeldung allein zählt nicht; sind beide weg oder fällt der Server aus, zählt nichts. `tug_pairs` zählt diese Partien nicht (wie bisher). Aufgeben zählt dort wie bisher.
- Dasselbe Paar höchstens 5-mal in 24 Stunden; Punkte mit `rankStep` (`public/rank.js`), also zählt jede Wiederholung halb so viel.
- Neuer Monat: 1000 + (alt − 1000) × 0,5, je vergangenem Monat einmal. Ausgeblendete (`rban`) Konten werden nicht gewertet und nicht gezeigt. Ab der ersten Partie in der Rangliste.

## Langzeitwerte

Zählen für angemeldete Plätze aus Raum-Partien (auch gegen Gäste), bei Einigkeit oder Server-Entscheidung (auch unter 2 Minuten); nach Aufgeben oder Wegbleiben fehlen die sieben Zusatzwerte (0), weil kein Browser sie schickt; dasselbe Konto auf beiden Plätzen zählt nicht. Die sieben Zusatzwerte kommen vom eigenen Browser, sind gedeckelt und nicht nachprüfbar.

## Offen für die Prüfung

- Anzeigenamen (Discord) sind für alle angemeldeten Spieler in Rangliste und Partien-Liste sichtbar.
- Saison und Langzeitwerte haben keine Frist und kein Löschen.
