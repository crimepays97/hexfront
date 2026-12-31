# Tauziehen: Geldkiste, Aufsparen und Sturm  (Datei: docs/features/tauziehen-wiederspielwert.md)

## Zweck
Jede Partie soll mehr Entscheidungen bieten und nach dem Ende etwas hinterlassen: eine Kiste in der Mitte,
aufgesparte Lieferungen, ein Sturm, dazu gespeicherte Partien mit Geist-Gegner, Monatswertung und Langzeitwerte.
Nur Testsystem, nur die neuen Regeln (Arbeitspaket: docs/packages/tauziehen-wiederspielwert.md).

## Werte
Aus `TUG.v2` (public/tug-cards.js) und src/tug-store.ts; Sekunden bei 60 Takten je Sekunde.

- Kiste: erstmals nach 120 s, die nächste 90 s nachdem die vorige weg ist. Wer mit Bodentruppen allein im Radius 400
  steht, erobert sie in 6 s; sind beide Seiten oder keine dort, ruht der Zähler. Ohne Sieger verschwindet sie nach 30 s,
  nach einer Eroberung bleibt sie noch 3 s. Beute: eine Gratis-Lieferung der laufenden Bestellung; ohne Bestellung 150 $.
- Aufsparen: kostet nichts, höchstens 2 Lieferungen; die nächste schickt alles zusammen los. Ein Mauerbrecher wird nie aufgespart.
- Sturm: kostet nichts, 8 s lang laufen und schießen gekaufte Einheiten 1,5-mal so schnell. Die Leiste braucht 75 Punkte,
  nach jedem eigenen Sturm 75 mehr; je besiegter Karte nach Stufe 1 / 3 / 7 / 18 Punkte (Stufe 1 bis 4), anteilig je Mann.
  Während des Sturms füllt sie sich nicht.
- Gespeicherte Partien: höchstens 90 Tage, 30 je Konto und 200 insgesamt; gegen den Computer 10 je Konto und 100 insgesamt.
- Monatswertung: Kalendermonat (UTC); höchstens 5 gewertete Partien je Paarung und Tag; vom Server entschiedene Partien
  unter 120 s geben keine Punkte.
- Vergleich mit anderen Momenten des Modus (Ereignisse, Boni): nicht gemessen, offen.

## Spielertext
Deutsch:
- **Aufsparen:** Deine nächste Lieferung bleibt daheim und wartet, höchstens 2. Nochmal klicken: alle ziehen auf einmal los.
  Sind 2 gespart, geht mit der nächsten alles von selbst raus.
- **Sturm:** Die Leiste füllt sich, wenn deine Seite Gegner besiegt. Voll? Dann laufen und schießen deine Truppen 8 s lang
  1,5-mal so schnell. Jeder weitere Sturm braucht mehr Kämpfe.
- **Kiste:** Beute „Gratis-Lieferung“ bzw. „150 $“.

Englisch:
- **Save up:** Your next delivery stays home and waits, 2 at most. Click again and all set off at once. With 2 saved,
  the next delivery sends everything by itself.
- **Assault:** The bar fills as your side beats enemies. Full? Then your troops walk and shoot 1.5 times as fast for 8 s.
  Every further assault needs more fighting.
- **Crate:** prize "Free delivery" or "$150".

## Stark und schwach gegen
- Aufsparen: hilft für eine große gemeinsame Welle; in der Zeit kommt vorn kein Nachschub an.
- Sturm: hilft in einem laufenden Kampf; ohne besiegte Gegner gibt es ihn nicht.
- Kiste: belohnt, wer die Mitte mit Bodentruppen hält; Lufteinheiten zählen dafür nicht.
- Gegen den Computer: Er spart in ruhigen Phasen, schickt los, wenn er bedrängt wird, und ruft den Sturm im Kampf.
- Spielstärke im Vergleich (Siegquoten): nicht gemessen, offen.

## Entscheidungen
- Vom Menschen: Wunsch von Ben (31.12.2026), so auf der Karte in public/changes.json.
- Von der KI gewählt: Tasten Q (Aufsparen) und E (Sturm), umlegbar (laut Karte).
- Ob die Zahlen oben von Ben oder von der KI stammen: nicht festgehalten, offen.
- Offen: Am Handy nicht gestaltet. Im Datenschutztext (public/tug-privacy.js) stehen noch Platzhalter in eckigen Klammern
  (Verantwortliche, E-Mail, Grundlage je Anbieter, Datum).
