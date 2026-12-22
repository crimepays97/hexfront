# Balance-Prüfung bei Wirtschafts- und Stärkeänderungen

Fraktionen dürfen sich im Spielstil grundlegend unterscheiden; das ist gewollt, auch für künftige. Diese Prüfung fragt nie „sind sie ähnlich?“, sondern „sind sie nach 5, 15 und 30 Minuten ähnlich stark?“.

Kurz und messbar, keine Dauerläufe. Ergebnis als EINE Tabelle (Fraktion, Wert) ins Paket.

1. **Skalierung festhalten.** Tabelle Stufe → Wert (Einkommen, Menge, Multiplikator), feste Obergrenze, Wirkung jeder Stufe.
2. **Grenzwerte.** Stufe 0, höchste Stufe, mehrere Boni zugleich, Forschung an/aus: Werte bleiben in sinnvollen Grenzen, nie negativ, nie NaN.
3. **Einkommen im Zeitverlauf.** Mit den vorhandenen Simulationen/Bots (feste Zufallssaat) auf gleicher Karte: Einkommen pro Minute nach 5, 15 und 30 Minuten je Fraktion.
4. **Vergleich.** Weicht eine Fraktion um mehr als die im Paket festgelegte Schwelle von den anderen ab, ist das ein Befund und geht als Frage an den Auftraggeber, nicht als stille Nachbesserung.
5. **Sonderwirtschaft einer Fraktion** (eigene Ressource, Multiplikator mit Stufen): zusätzlich prüfen, ob sich der Effekt mit allgemeinen Quellen desselben Werts addiert oder multipliziert und ob die Obergrenze trotzdem hält.

## Werkzeuge (schnell, ohne Grafik)
- `node tools/balance-check.mjs` (ca. 2 Sekunden): Einkommen je Fraktion in `$/s` nach 0-5, 5-15 und 15-30 Minuten als Tabelle, feste Saat, Schwelle 1,5 gegen den Median. Es misst die **Wirtschaft allein** (Arbeiter, Ölturm, Ölverkauf), nicht das Gefecht. Nicht erfasst: Häuser und Schutzgeld (Kartell), Forschung, Einheitenkauf, Ölverbrauch. Eine Auffälligkeit ist ein Befund für den Auftraggeber, kein Fehler; vor einer Aussage prüfen, ob das Messmodell die Mechanik der Fraktion überhaupt abbildet.
- `docs/regeln/wertquellen.md`: erzeugte Stapel-Tabelle aller Quellen eines Werts; `test/wertquellen.test.ts` hält sie aktuell.

## Spannweite statt Punktwert (21.12.2026)

`tools/balance-check.mjs` misst je Fraktion drei Spielweisen (`POLICIES`: niedrig = 20 Arbeiter und Ölturm bis Stufe 3, mittel = 35 und Stufe 5, hoch = 50 und Stufe 7 mit OPEC-Forschung). Das Kartell wird in `tools/balance-report.mjs` aus den Konstanten gerechnet (ohne Haus nur Grundeinkommen, mit Boss und Erpressern bis zur Obergrenze von 96 Häusern). Gewollt: Boden und Decke jeder Fraktion liegen in derselben Größenordnung. Die Spielweisen sind Annahmen, keine Messung echter Partien.
6. **Kleine Schritte.** Pro Runde möglichst höchstens etwa 10 bis 20 % je Wert und höchstens drei Werte; danach neu messen. Größer oder mehr ist Stufe mittel (CLAUDE.md, „Neues und Änderungen im Spiel“): Folgen in drei Sätzen und Messung, keine Zustimmung vor dem Bau.
7. **Stärkenprofil mitliefern.** Jede Balance-Auswertung zeigt je Fraktion die Stärke über die Spielphase (wenig bis viel Geld), je Bot-Stufe, und nennt, was Bots nicht prüfen können (Probespiele für Ben und Bene). Schwierigkeitsgrade der Fraktionen werden aus Wirtschaftsspannweite und Bot-Kompetenz-Leiter abgeleitet, nicht geschätzt.

## Kleine Schritte und Stärkenprofil (21.12.2026)

1. **Kleine Schritte.** Pro Runde möglichst höchstens etwa 10 bis 20 % je Wert und höchstens drei Werte; danach neu messen. Größer oder mehr ist Stufe mittel (CLAUDE.md, „Neues und Änderungen im Spiel“): Folgen in drei Sätzen und Messung, keine Zustimmung vor dem Bau.
2. **Stärkenprofil mitliefern.** Jede Balance-Auswertung zeigt je Fraktion die Stärke über die Spielphase (wenig bis viel Geld), je Bot-Stufe, und nennt, was Bots nicht prüfen können (Probespiele für Ben und Bene). Schwierigkeitsgrade der Fraktionen werden aus Wirtschaftsspannweite und Bot-Kompetenz-Leiter abgeleitet, nicht geschätzt.
