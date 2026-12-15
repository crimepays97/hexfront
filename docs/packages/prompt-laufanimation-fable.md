# Prompt für die Fable-Sitzung: Laufanimation lebendiger machen

Kopiere alles ab der Linie in die Fable-Sitzung, die die Soldatenmodelle gebaut hat (oder eine neue im Ordner `user-projects/hexfront`). Vorher dort `git fetch origin` und `git log HEAD..origin/main`: Der Stand `3a12ee9` ist auf `main`.

---

Du arbeitest an Hexfront ("No Man's Table", `user-projects/hexfront`, lies `CLAUDE.md`, Abschnitte "Fünf Gangarten" und "Kopf und Glieder"). Antworte auf Deutsch.

**Problem:** Die Laufanimation der Soldaten ist besser als vorher, wirkt aber noch zu mechanisch und gleichförmig. Bens Wort: noch ein bisschen besser, dynamischer, ein bisschen zufällig; die Hüfte soll beim Laufen leicht eindrehen, die Soldaten sollen ein bisschen in die Knie gehen, es soll echter wirken, mit ein paar Variationen, die immer wieder durchwechseln, auch bei den verschiedenen Animationen.

**Intent:** Soldatengruppen sollen beim Marschen lebendig und unterscheidbar aussehen, ohne dass es chaotisch oder albern wirkt, und ohne dass die Spielsimulation davon abhängt.

**Goal (prüfbar):**
1. Hüftdrehung: Becken und Oberkörper drehen gegenläufig zum Schritt (Becken dreht mit dem vorschwingenden Bein, Schultern gegen die Arme), sichtbar in der Draufsicht und von vorn.
2. Federn in den Knien: beim Auftreten leichte Absenkung (Kontaktpose, Absenkung, Passposition, Hochpunkt), Standbein nie ganz durchgestreckt beim schnellen Marsch, Landung gedämpft.
3. Variation: pro Einheit leicht zufällige, aber deterministische Werte (Schrittlänge, Takt, Hüftdrehung, Kniehub, Armschwung, Kopf- und Schulterwackeln), dazu wechselnde Gangvarianten über die Zeit (z. B. kurzer Wechsel in Trab, Schulterwechsel der Waffe, Blick über die Schulter, kurzer Stolperschritt, Anpassung des Schritts), die weich ineinander übergehen, nie ruckartig springen.
4. Gilt für alle Waffenvarianten (Hoodlum, Sturmsoldat, Scharfschütze, Grenadier, Scorcher, Javelin) und die Fahrzeugmänner, jeweils mit Waffenhaltung, die zur Variante passt (Hoodlum lässig, Javelin schwer).
5. `npx vitest run` grün (derzeit 250/250), Phasen-Screenshots vorher und nachher, plus Sicht im echten Spiel (Match starten, Einheiten bestellen, auf Zoom 6–10 heranfahren, Marschgruppe beobachten).

**Wichtig, damit es nicht die Simulation stört:** Zufall muss deterministisch aus der Einheiten-ID bzw. den schon vorhandenen Werten `s1`, `s2`, `gv` kommen (`poseSoldier`, `GAITS`, `m.gait`, `m.s1`, `m.s2`) und rein in der Darstellung stattfinden. Nichts davon darf in `sim.js` oder `rt.js` eine Auswirkung auf Positionen, Tempo oder Treffer haben. Fremde Zufallsquellen (`Math.random`) in der Darstellung nur, wenn sie nicht zwischen den beiden Browsern verglichen werden; sonst `dsin`-artig aus Tick und ID.

**Dateien:**
- `public/model-soldier.js`: `poseSoldier(d, mv, dist, rc, t, s1, s2, aim, gv, lk)` (Gang, Hocke, Kopf), `GAITS` (fünf Gangarten, `id % 5`), `STANCE`, `legRig`, `arm`, `buildSoldier`, `drop` (Standfuß am Boden).
- `public/models3d.js`: `poseUnit`, reicht `mv`, `dist`, `m.gait` durch; `public/render3d.js`: `gait` (Beinlauf bei Marschtempo).
- Entwicklungsansicht: `/model-view.html?cycle=6&walk=1&w=ak&yaw=0` (6 Schrittphasen, Zeit eingefroren), `?walk=1&w=uzi,ak,snp,gl,flame,jav` (alle nebeneinander, laufend), `yaw` 0 Seite / 1,57 Front / 3,14 Rücken, `pitch` 1,4 Draufsicht, `look`, `aim`. Dev-Server `npx wrangler dev --port 8801`.
- Die Zeitabhängigkeit der Ansicht: `?walk=1` läuft frei; für Phasen-Vergleich `cycle`. Wenn du Variantenwechsel über die Zeit prüfen willst, erweitere die Ansicht um einen Zeitregler oder ein Zeitraffer-Argument.

**Regeln:** Nur Deutsch und Englisch in Texten. Nichts löschen, was Bene gebaut hat, ohne Ben zu fragen. Windows: viele Dateien CRLF, Patches per Node-Skript mit Ersetzung "genau einmal". Commit mit `git add <Dateien>` und `git commit -m ... -m "Co-Authored-By: ..."`. **Nie pushen ohne ausdrückliches Wort von Ben** (vorher `git fetch`, bei neuen Commits mergen, Tests, nie force). Plan und Ergebnis in `docs/packages/soldaten-modelle-feiner.md` oder einem neuen Paket `docs/packages/laufanimation-lebendig.md` (Problem, Intent, Goal, Plan, Stand). Abschluss jeder Meldung: "Geprüft gegen: ..." und "Offen: ..." (mit Besitzer ICH / DEINE ENTSCHEIDUNG / DEINE HANDLUNG).

**Arbeite so:** Erst Befund (Phasen- und Draufsichtbilder, Kurzvideo-Ersatz: 8 Phasen in Folge), dann Plan, dann in kleinen Schritten (Hüfte, Knie, Variation je einzeln) bauen, nach jedem Schritt Screenshot gegen den Vorher-Stand. Zum Schluss Vorher/Nachher-Reihe und Sicht im echten Spiel.
