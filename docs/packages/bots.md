# Paket: Startbildschirm und Bot (leicht)

## PIG
- **Problem:** Ben kann Funktionen nur testen, wenn ein zweiter Mensch da ist; die Seite legt ohne Auswahl sofort ein Spiel an.
- **Intent:** Allein testen koennen; spaeter schwerere Gegner.
- **Goal:** Startbildschirm (Gegner suchen / Einladungslink / Gegen Bot leicht-mittel-schwer); nur "leicht" spielbar, mittel und schwer ausgegraut ("bald"). Einladungs-Hash umgeht den Startbildschirm.

## Plan / Bau
| Teil | Datei |
|---|---|
| Startbildschirm (Holo-Look, Tastatur: Pfeile, Tab, Enter, 1-3) | `public/start.js`, `public/start.css`, Einbindung `public/index.html` |
| Anbindung | `public/game.js` `boot()` (ruft `window.HFStart()`), `joined`-Handler sendet `{type:'bot',level:'easy',lang}` |
| Bot-Entscheidung (reine Funktion) | `src/bot.ts` `nextBotAction(view, seat, rng, memo)`, `mulberry32` |
| Ausfuehrung | `src/bot-run.ts` `runBots(game, rng)`: jede Aktion ueber `applyAction`, `RuleError` wird verworfen |
| Einbau | `src/game-room.ts`: WebSocket-Nachricht `bot`, `save()` ruft `runBots`, Bot zaehlt als online |
| Datenfeld | `src/game/rules.ts` `Player.bot?: "easy"` (optional, kein Versions-Bump) |
| Datensammlung | `src/bot-log.ts` (BOTLOG) |
| Tests | `test/bot.test.ts` |

Reihenfolge beim Oeffnen ohne Hash: Startauswahl, Namens-Abfrage (falls `wf_name` fehlt), Spiel. Automatisierte Browser (`navigator.webdriver`) ueberspringen den Startbildschirm wie bisher, ausser die URL enthaelt `?start` (haelt `test/e2e.mjs` lauffaehig; entfernbar, sobald die Skripte `wf_start`/`?start` setzen).

## Bot-Regeln (verbindlich)
1. **Sieht nur, was ein Mensch sieht:** Eingabe ist ausschliesslich `view(game, seat)`; der Bot importiert aus `rules.ts` nur Typen und Konstanten (Preise, Limits), nie `applyAction`/`view`/`createGame`. Test: Gegnereinheiten fehlen in seiner View, und `bot.ts`-Importe werden geprueft.
2. **Kann nur, was ein Mensch kann:** Ausgabe sind normale `Action`s, gleiche Pruefung wie bei Menschen. Abgelehnte Aktion = verworfen, der Bot sperrt diese Art fuer die Runde (kein Absturz, keine Endlosschleife; max. 8 Fehler in Folge, max. 300 Schritte je Runde).
3. **Fertig vor dem Menschen:** Er spielt die ganze Aufstellung synchron beim Eintritt in `dep` und klickt `ready`; im Kampf meldet er einmal `done` (kein Befehl, kein Luftschlag, keine Fabrik/Eco). Revanche (`restart`) spielt er automatisch mit.
4. **Leicht:** gibt je Runde 65 bis 90 % des Geldes aus (Soldat + AK/M16/Schrot, ab Runde 2 oft Fahrzeug mit Besatzung, ab und zu 1 bis 3 Arbeiter, selten 1 Stufe Forschung Soldat), platziert zufaellig verstreut in der eigenen Haelfte, haelt 60/20/50-Limits ein.

## BOTLOG (Daten fuer schwerere Bots)
Nach jeder beendeten Kampfrunde eines Spiels mit Bot schreibt der Server eine Zeile `BOTLOG {json}` per `console.log` (Cloudflare Workers Logs / `wrangler tail`; kein eigener Speicher). Felder:
`v` Format (1), `date`, `bot` Stufe, `botSeat`, `rnd`, `win` (0/1/null), `over` (Spielende), `sides[0|1]`: `money` (Geld bei Kampfbeginn, nach den Kaeufen), `income` (Einkommen dieser Runde), `workers`, `lv` (nur Stufen > 1), `factory` (Stufe), `eco`, `strike`, `ros` (`[Art, Waffe, x, y, hp, Besatzung]`, x/y auf 10 gerundet), `n` Einheiten am Start, `alive` Ueberlebende im Feld. Keine Namen, keine Token.
Auswerten: `npx wrangler tail --format json | node -e "..."` bzw. Logs exportieren, Zeilen mit Praefix `BOTLOG ` ausschneiden, `JSON.parse(zeile.slice(7))`; je Runde Sieger gegen Roster-Zusammensetzung und Geldverwendung aufrechnen.

## Ausblick: mittel und schwer
Stufenplan: mittel = Gegnerprofile (Verluste/Mix aus BOTLOG), kauft passend zum sichtbaren Gegner-Roster vergangener Runden, Fabrik/Eco; schwer = Aufstellung nach Daten (Kampfsimulation gegen den sichtbaren Bestand), Luftschlag, Befehle im Kampf. Gleiche Regeln 1 und 2 gelten. Erst wenn BOTLOG genug Runden enthaelt.

## Stand
Gebaut und geprueft: siehe DoD. Offen: mittel/schwer; e2e-Pruefung des Startbildschirms ist nicht in `test/e2e.mjs` (eigenes Playwright-Skript).

## DoD
- [x] `npx vitest run` gruen (Bot-vs-Bot ganze Matches, Information-Hiding, Determinismus, Geldanteil, Import-Pruefung, BOTLOG ohne Namen)
- [x] `npx tsc` ohne neue Fehler
- [x] Browser-Test: Startbildschirm ohne Hash, Bot-Spiel bis Runde 2, mittel/schwer disabled, Hash umgeht, Matchmaking ruft `/api/match`
- [x] Screenshots 1600x900 (de/en) und 390x844
