# Stadt-Wertung statt Mitte-Bonus

**Problem:** Der +10-%-Einkommensbonus hängt an der Mitte des Felds (mehr Einheiten auf der Gegnerhälfte). Wer keine Einheiten mehr hat, kann nichts mehr punkten; die Stadt spielt für die Wertung keine Rolle.
**Intent (Ben, 17.12.2026):** Die Stadt wird zum Ziel. Kontrolle über die Stadt gibt Einkommen und sammelt Punkte, die am Ende gezählt werden und auch ohne eigene Einheiten bestehen bleiben.
**Goal:** (1) Halter der Stadt = Team mit größerem Tier-Wert in der Stadt (alle beweglichen Einheiten inkl. Luft, `tierPoints`); Gleichstand = niemand. (2) Der Halter bekommt +10 % Einkommen. (3) Der Halter sammelt feste 1 Punkt/s (`RT.townRate`), Stand `b.town`. (4) Bei Zeitablauf gewinnt, wer mehr Stadt-Punkte hat; bei Gleichstand wie bisher vorderste Bodeneinheit, dann Kampfkraft. Durchbruch beendet weiter sofort. (5) Die Stadt-Punkte stehen in der Auswertung als eigene Zeile und in der Summe.

## Plan
1. `rt.js`: `townValue`, `townHolder` (ersetzt `middleHolder`), `b.town`, Zählung je Tick, `bonusOf` aus dem Halter, Zeitablauf-Entscheid, `strength().town`.
2. `tally.js`: Zeile „Stadt“ (Schlüssel `c`).
3. Anzeige: Tooltip des Bonus („hält die Stadt“), Stadt-Punkte im Punktebalken, wenn sich das ohne neues Element lösen lässt.
4. Tests (`rt.test.ts`), CLAUDE.md nachziehen.

## Stand 17.12.2026
Gebaut: Schritte 1, 2, 3 (nur Tooltip „hält die Stadt“), 4. Entscheidungen Bens: feste Rate fürs Führen (1 Punkt/s), Zeitablauf entscheidet nach Stadt-Punkten, Bonus bleibt an Stadt-Führung, alle beweglichen Einheiten zählen inklusive Luft.
Belegt: `npx vitest run` 282/282 (`test/rt.test.ts`: Halter/Bonus/Punkte, Zeitablauf ohne Einheiten).
Offen: Auswertungs-Zeile im echten Browser ansehen; Stadt-Punkte während des Spiels anzeigen (Wunsch offen).
