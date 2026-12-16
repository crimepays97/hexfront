# Häuser einnehmen statt Stadtband (Paket haeuser-flaggen)

## PIG

- **Problem:** Das Stadtband (Punkte für den, der allein in der Stadt steht) ist zu abstrakt; Einheiten marschieren daran vorbei, und ein Durchbruch beendet das Spiel sofort.
- **Intent:** Die Stadt soll aus einzelnen Zielen bestehen, die man sieht, ansteuert und halten muss (Ben 17.12.2026).
- **Goal:** Jedes Haus hat eine Flagge, ein Banner oder eine Markise; eine Seite, die 3 s allein im Bereich (90 vom Mauerrand) steht, nimmt es ein; Punkte pro Haus und Sekunde; Boni bei über 50 % / 80 %; Durchbruch gibt Punkte nach Tier; wer zuerst 1000 hat, gewinnt; Nebel verbirgt, wer ein Haus hält.

## Entscheidungen (Ben 17.12.2026)

- Durchbruch: Tier I 10, II 30, III 60 Punkte, die Einheit wird verbraucht, das Spiel endet nicht mehr.
- Geld-Bonus (+10 %) bekommt, wer mehr Häuser hält. Stadtband und Allein-Regel entfallen.
- Zerstörte Häuser bleiben Ziel; die Flagge steht auf dem Trümmerhaufen.
- **Gebäudekomplexe (Ben 17.12.2026):** Gebäude, zwischen denen Männer nicht durchlaufen können (Lücke unter 36 = 2 × `PADS[0]`), sind ein Komplex (`houseComplexes`, `JOIN_GAP`): einmal einnehmen, einmal Punkte, auch wenn einzelne Gebäude einstürzen; eine Flagge auf dem größten Gebäude. 134 Gebäude = 96 Komplexe.
- **Nicht eingenommen = grau** (Flagge, Banner, Markise), eingenommen = Teamfarbe.
- Streit (Einheiten beider Seiten im Bereich) stoppt den Zähler; ohne Einheit fällt er langsam zurück.

## Plan / Stand

- `public/houses.js` (rein): `HOUSE`-Zahlen, `makeHouses`, `houseStep`, `houseKnow` (Wissen je Seite, Nebel), `houseGoal` (Ziel der Einheiten), `houseCounts` (Anzeige).
- `rt.js`: `b.hz`, Durchbruch-Punkte, Sieg bei `HOUSE.target`, Zeitlimit-Entscheid nach Punkten; `createRt(seed, {houses:false})` nur für Tests anderer Regeln.
- `sim.js`: Einheiten ohne Gegner gehen zum nächsten Haus, das ihre Seite nicht als eigenes kennt, und bleiben im Bereich, bis es eingenommen ist.
- Anzeige: Zeile „Häuser mein · unbekannt · Gegner“, Punkte mit „/ 4000“ (Ben 17.12.2026: Ziel von 1000 über 5000 und 10000 auf 4000) (`console*.js`); Flaggen in `city3d.js` (`flags`), Ansicht `/world-view.html?flags=1&fall=1`.
- Tests: `test/houses.test.ts` (11), Anpassungen in rt/camp/city/bounty/fog/biker-Tests (`houses:false`). 351/351 grün.
- **Gemessen:** 134 Häuser. Wer 60 % hält, sammelt etwa 88 Punkte/s: 1000 Punkte nach rund 12 s. Das Ziel 1000 bei 1 Punkt/Haus/s ist damit viel zu schnell (Ben legt es fest, `HOUSE.pts`/`HOUSE.target`).

## DoD

- Tests grün, Screenshot Flaggen und Anzeige, VERSION 198, CLAUDE.md ersetzt die Stadt-Absätze.
