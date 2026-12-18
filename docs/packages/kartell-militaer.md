# Paket: Kartell Tier III, bestochenes Militär (18.12.2026)

**Problem:** Das Kartell hat keine Tier-III-Fahrzeuge als Gegenstück zu Mosquito, Kampfpanzer und Cobra. Der große Tunnelausgang der Rebellen sah wie ein vergrößerter Eingang aus, nicht wie etwas, woraus Fahrzeuge kommen.
**Intent:** Das Kartell bekommt drei eigene Fahrzeuge (Story: bestochenes Militär); der Ausgang soll als Rampe erkennbar sein.
**Goal:** Búfalo (M113), Matador (Sherman), Halcón (H145M) bestellbar, mit Modell, Wrack, Texten, Test; Ausgang als Rampe; alles auf `staging`.

## Plan / Stand
1. Regeln und Registrierung in `sim.js`, `rt-cards.js`, Texte, Admin, Galerie, Statistik: erledigt.
2. Modelle `model-apc.js`, `model-sherman.js`, `model-halcon.js` mit Wrack über `HAS_WRECK`: erledigt, nach Bens Hinweis (kein Cartoon-Stil) mit Detailpass.
3. Rampe `bigExit` in `model-tunnel.js`: erledigt.
4. Regel „Neue 3D-Modelle“ in CLAUDE.md: erledigt.
5. Test `test/cartel-military.test.ts`: erledigt.

## DoD
- `npx vitest run` grün; Modelle lebend und Wrack in `/model-view.html` ohne Konsolenfehler angesehen.
- Offen: Halcón-Werte und die drei Namen sind KI-gewählt (Ben prüft); Spiel mit den Fahrzeugen auf dem Testsystem durchspielen.
