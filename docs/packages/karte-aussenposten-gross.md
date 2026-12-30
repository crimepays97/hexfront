# Paket: Karte „Außenposten“ (groß)

**Problem:** Es gibt nur eine Karte, und ihre Häuser sind klein und dicht. **Absicht:** eine zweite, größere Karte mit anderem Spielverlauf. **Ziel:** Auf der Testseite wählbar und in Classic spielbar; punktsymmetrisch, vier Brücken, Ufer nur darüber verbunden, keine Häuser im Wasser; die heutige Karte bleibt unverändert.

## Plan
1. Regeln nehmen eine andere Karte an (`createRt(seed, { map })`), Feldgröße im Client folgt ihr.
2. Karte als Daten (`public/maps/aussenposten.js`, `MAP`), Test `test/map-outpost.test.ts`.
3. Optik und Kartenwahl (eigene Arbeitsschritte), dann Ansehen auf der Testseite.

## Schnittstelle
- `MAP` (`id: 'aussenposten'`, `w`, `h`, `style: 'outpost'`, `nestX`, `layers` wie im Karten-Editor, `town()` baut die Häuser).
- Weitere Exporte für die Darstellung: `ZONES` (`spawn`, `suburb`, `city`, `industry` als Rechtecke), `BRIDGES` (`id, arm, y0, y1, x, y, d`), `riverCourse(step)`, `SPECIALS`, `SQUARE`, `STREETS`, `CROSS`, `halfAt(x)`, `UPM`.
- Jedes Haus in `b.city`: `x, y, hw, hh, fl, roof, zone`, Spezialgebäude zusätzlich `model` (`hospital`, `bazaar`); Wasser hat `water: 1`.

## Stand
- [x] Regeln nehmen eine Karte an
- [x] Karte, Test
- [ ] Optik, Kartenwahl
- [ ] Karte in `public/changes.json`, Ansehen im Spiel

Offen: Bot greift nicht gezielt über bestimmte Brücken an; Balance nicht gemessen; der Rand außerhalb der Ausbeulungen ist als unbegehbare Fläche modelliert.
