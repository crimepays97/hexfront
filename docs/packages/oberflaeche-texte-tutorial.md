# Paket: Spieltexte und Classic-Tutorial

**Problem:** Hilfe, Kartentexte und Meldungen widersprechen den Regeln; das Tutorial lehrt Endless Spawn mit alten Zahlen.
**Intent:** Neue Spieler lernen Classic richtig, und kein Text im Spiel sagt etwas Falsches.
**Goal:** Jeder Text stimmt mit dem Code auf `origin/staging` überein; das Tutorial führt im Browser ohne Hänger durch ein Classic-Match; andere Modi zeigen „Coming Soon“.

Auftrag: Ben, 29.12.2026. Ausgangsstand: `origin/staging` (V739), auf `staging` als V740.

## Begriffe
- **Classic** = intern `alt` (`B().alt`).
- **Endless Spawn 20s** = intern `classic`.

## Abgrenzung zum Classic-Rundgang (Zweig `classic-rundgang`, noch nicht auf staging)
- Rundgang: wo was auf dem Bildschirm ist (Fenster, Menüs, Größe ziehen).
- Tutorial: Regeln und Handgriffe (Ziel, Geld, Kaufen, Setzen, Befehle, Gewinnen), durch Selbertun.
- Nach dem Zusammenführen: Rundgang darf im Tutorial-Match nicht zusätzlich aufgehen.

## Plan und Schreibrechte (je Datei ein Schreiber)
| Rolle | Schreibt | Prüfer |
|---|---|---|
| Texte Karten | `public/card-tip.js`, `research-tree.js`, `units-menu.js`, `admin-page.html`, weitere Kartentext-Dateien | Text-Prüfer |
| Texte Hilfe und Meldungen | `public/game.js`, `public/regelwerk-befunde.js` | Text-Prüfer |
| Tutorial Drehbuch | `docs/packages/tutorial-classic.md`, danach `tutorial-tauziehen.md` | Browser-Prüfer |
| Tutorial Bau | `public/tutorial.js`, `tutorial.css`, `start.js`, `src/game-room.ts`, Tutorial-Tests | Browser-Prüfer |

Karten in `public/changes.json`: `tutorial-classic`, `spieltexte-classic`.

## Stand (29.12.2026, abends)
- [x] Spieltexte Karten, Forschung, Wiki, Regelwerk
- [x] Spieltexte Hilfe und Meldungen (Hilfe-Fenster liegt jetzt ueber dem Strategie-Kasten)
- [x] Drehbuch Classic-Tutorial (20 Schritte)
- [x] Tutorial gebaut, Coming Soon fuer Endless Spawn und Operation
- [x] Text-Pruefung gegen Code (nicht vom Bauer)
- [x] Browser-Pruefung: 20 Schritte ohne Ueberspringen, Bilder im Sitzungs-Scratchpad
- [x] Sicherheitspruefung Geld-Geschenk (Loch in 2 gegen 2 gefunden, behoben, nachgeprueft)
- [x] Drehbuch Tauziehen als Entwurf
- [ ] Tauziehen-Tutorial einbauen (sobald Tauziehen auf staging)
- [ ] Rundgang einmischen (sobald auf staging)
- [x] Auf staging als V740

## DoD
Vollsuite grün · Screenshots jedes Tutorial-Schritts · Befundliste nur noch mit offenen Punkten · nichts gepusht.

## Kosten (Agentenläufe)
| Agent | Dauer | Token |
|---|---|---|
| Drehbuch | 3 min | 335k |
| Kartentexte | 17 min | 226k |
| Hilfe und Meldungen | 17 min | 250k |
| Tutorial-Bau (mit Nachbesserungen) | 35 min | 350k |
| Text-Pruefer | 5 min | 280k |
| Browser-Pruefer | 20 min | 204k |
| Sicherheits-Pruefer | 6 min | 271k |

## Ergebnis
- Volllauf `npx vitest run --testTimeout=60000 --maxWorkers=4`: 1384/1384 (218 Dateien). Ohne laengeres Zeitlimit laufen unter Last Tests in die 5-s-Grenze.
- Server `src/game-room.ts`: Tutorial-Bot in 4er-Raeumen abgelehnt; `give` live nur als `tutorialGift` (1 gegen 1 gegen den Tutorial-Bot, nur Geld, nur an sich); Classic-Tutorial mit Terra Magnum, Luftschlag+EMP und Classic-Regeln.
- Restrisiko: allein gegen den Tutorial-Bot beliebig Geld; zaehlt in keiner Statistik.
- Rundgang: Tutorial lehrt Regeln, Rundgang die Oberflaeche. Beim Einmischen `tutorial:isTut` bei `createClassicTour` mitgeben und in `classic-tour.js` `!ctx.tutorial?.()` ergaenzen.
- Offen, klein: Tutorial-Fenster verdeckt in Schritt 5, 13, 14, 16 Teile der Reiterzeile, in 7, 8 Teile der Geldanzeige. Nicht geprueft: Niederlage-Ende, echtes Browserfenster.
- Offen in der Spiellogik: Befund audit-v717-10 (zweiter Klick auf Erobern braucht Verhaltensaenderung).
