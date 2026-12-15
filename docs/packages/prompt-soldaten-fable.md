# Prompt für die Fable-Sitzung: Soldatenmodelle und Animationen neu denken

Kopiere alles ab der Linie in eine neue Sitzung im Ordner `user-projects/hexfront`.

---

Du arbeitest an Hexfront ("No Man's Table"), einem Echtzeit-Browserspiel mit three.js (Repo-Ordner `user-projects/hexfront`, lies zuerst `CLAUDE.md` dort). Antworte auf Deutsch.

**Problem:** Die Soldaten (Hoodlum/uzi, Sturmgewehr/ak, Scharfschütze/snp, Granatwerfer/gl, Flammsoldat/flame, Javelin/jav, dazu die Schützen im Technical) sehen aus wie Lego-Figuren und bewegen sich unnatürlich: Proportionen wirken falsch, der Gang wirkt steif, Arme und Oberkörper folgen den Beinen nicht glaubwürdig. Bens Wort: "noch sehr off, vor allem die Animationen". Kugeln und Zylinder fand er hässlich; er wünscht etwas wie grüne Plastik-Armeemännchen, nur ein bisschen realistischer, nicht mehr.

**Intent:** Soldaten sollen aus der Spielansicht (Kamera bis 14× zoombar) überzeugend aussehen und sich glaubwürdig bewegen, ohne die Spiellogik zu ändern.

**Goal (prüfbar):** (1) Alle Waffenvarianten haben stimmige Proportionen (Kopf etwa 1/6 bis 1/5 der Höhe, Beine etwa 47 %, Schultern breiter als Hüfte, Waffe nicht länger als der Mann hoch). (2) Gehen, Stehen, Zielen, Umschauen (Kopf dreht sich getrennt, `u.lk`), Rückstoß und Hocke sehen in einer Phasenansicht (6 Schrittphasen, Seite, Front, Rückseite) glaubwürdig aus. (3) `npx vitest run` grün (derzeit 249/249). (4) Vorher/Nachher-Screenshots zu jedem Befund.

**Erst planen, dann bauen.** Lege vor dem Bauen den Plan in `docs/packages/soldaten-modelle-feiner.md` nach (Datei existiert, Abschnitt "Nachtrag"). Schau dir zuerst Referenzen an (Bild von Ben: grüne Plastiksoldaten in Kampfposen; reale Proportionen und Gangzyklus: Kontaktpose, Absenkung, Passposition, Hochpunkt). Entscheide selbst, ob die Körper aus besserer Geometrie (z. B. Profile aus wenigen Ringen, abgeschrägte Boxen, getrennte Hand-, Fuß- und Brustformen) oder aus einem Skelett mit Gelenkwinkeln aufgebaut werden sollen. Entscheide dich nach Messung, nicht nach Gefühl.

**Dateien und Stand (alles lokal, Branch `feature/stadt-und-effekte`):**
- `public/model-soldier.js`: Körper (`torso`, `legRig`, `loft`, `limb2`, `arm`), Waffen (`rifle`, `smg`, `sniper`, ...), `poseSoldier` (Gang, Zielen, Hocke, Kopf), Tabellen `STANCE`, `GAITS`, `POSE`, `LOWER`, `KICK`, `WSC`, Konstanten `HIP`, `RISE`, `YAW`, `LEAN`.
- `public/model-tank.js`: Sammler `collector` mit `box/prism/limb/rod/ball/hull` (`hull` = konvexe Hülle aus Punkten, Hüllen brauchen ein `uv`-Attribut zum Mergen).
- `public/models3d.js`: `buildUnit`, `poseUnit` (reicht `u.lk` und Rückstoß `u.rc` weiter). `public/card-model.js`: kleine Vorschau in der Karten-Info (nutzt dieselben Modelle).
- Entwicklungsansicht: `/model-view.html?cycle=6&walk=1&w=ak&yaw=0` (ein Soldat in 6 Schrittphasen, Zeit eingefroren); `?walk=1&look=0.9&w=uzi,ak,snp,gl,flame,jav` (alle nebeneinander); `aim=1` zielt; `yaw` 0 = Seite, 1,57 = Front, `zoom`, `pitch`. Dev-Server läuft auf Port 8801 (`wrangler dev`); falls nicht: `npx wrangler dev --port 8801`.
- Bisher gemacht (Commits `ead288b`, `676f101`, `e29f9c1`, lokal): Körper aus Achteck-Hüllen, Beine länger (`HIP` Bein 8,4, `RISE` 3,2), aufrechtere `STANCE`, Schritt größer, "drop" lässt den Standfuß am Boden, Gewehre 20 % kleiner. Das wirkt Ben immer noch nicht gut genug; prüfe selbst kritisch, was daran falsch ist, statt weiter an Zahlen zu drehen.

**Regeln:** Spiellogik nicht ändern (Schusspunkt, Reichweiten, Treffer hängen nicht am Modell, Schüsse kommen aus der Einheitenposition). Nur Deutsch und Englisch in der Oberfläche. Keine neuen Hex-Farben für Cyan. Nichts löschen, was Bene gebaut hat, ohne Ben zu fragen. Windows: viele Dateien CRLF, Patches per Node-Skript mit Ersetzung "genau einmal". Commit mit `git add <Dateien>` und `git commit -m ... -m "Co-Authored-By: ..."`. **Nie pushen ohne ausdrückliches Wort von Ben** (vorher `git fetch`, bei neuen Commits mergen, Tests, nie force). Abschluss jeder Meldung: "Geprüft gegen: ..." und "Offen: ..." (mit Besitzer ICH / DEINE ENTSCHEIDUNG / DEINE HANDLUNG).

**Arbeite so:** Zuerst Phasen-Screenshots (Seite, Front, Rücken) aller Varianten machen und die Fehler konkret benennen (Messwert oder Bildstelle). Dann Plan, dann bauen in kleinen Schritten, nach jedem Schritt wieder Screenshot. Zum Schluss zeigst du Ben eine Vorher/Nachher-Reihe und eine Sicht im echten Spiel (Match starten, Einheiten bestellen, auf Zoom 6–10 heranfahren).
