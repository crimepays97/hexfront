# Paket: Sound-Seite `/sound` (Mischpult, nur Testsystem)

**Problem:** Die Lautstärken der Geräusche sind quer durch `game.js` und zehn `*-sfx.js`-Module als feste Zahlen verstreut (`.85`, `.3`, `.28`, `1.75` …), nach Gehör geschätzt. Ob ein Panzerschuss gegen eine Uzi im richtigen Verhältnis steht, lässt sich nur durch Codeänderung und Neuladen prüfen. Wo noch ein 8-Bit-Ersatzton (synthetisch) steht statt einer echten Aufnahme, sieht man nirgends.
**Intent:** Ben und Bene sollen alle Geräusche an einem Ort anhören, im Verhältnis zueinander einpegeln und sehen, was noch ein Platzhalter ist.
**Goal (prüfbar):** `/sound` gibt es nur auf dem Testsystem; unten ein Mischpult mit einem Kanal je Geräusch; oben eine Bühne zum Abspielen mit Einheit, Umgebung (Freifläche/Stadt) und fünf Entfernungsstufen; Schieber speichern pro Kanal einen Pegel; „Übernehmen“ oben rechts lässt das Testsystem sofort mit den neuen Pegeln spielen; neue Sounddateien erscheinen ohne Handarbeit auf der Seite; Platzhalter sind markiert.

## Bestand (gelesen am 18.12.2026, `game.js`, `public/*-sfx.js`)
- `sfx(k, x, y, T)` (`game.js` Zeile 434): ~85 Schlüssel `k`, je ein Zweig mit fest eingebauter Lautstärke. Drossel je Schlüssel in `NT`. Vorfaktoren: auf dem Bildschirm 1, daneben 0,3; Zoom `min(1, zoom/1.6)^2`; Stereo-Position `pn`.
- `uiSnd(k)` (Zeile 190): `hover select open close lack alarm cash build bounty …`, rein synthetisch.
- Aufnahmen mit eigenem Modul und eigenem Pegel-Argument: `m16 eli fal rek tgr pis uzi(loop) fle och rpgf rpgx mor mfall mbang zar upgrade`. Alle anderen (`kol mas masx bomb boom jav javx snp gl flame stg heli dro sol step pick ham site shell nade empset emphit alarm jet …`) sind **synthetische Platzhalter**.
- Alle Effekte laufen über den Effekt-Regler `MG` (Optionen, `wf_vol_fx`), Musik getrennt (`music.js`, `wf_vol_music`).
- Der Entfernungs-Effekt ist **nur der Zoom-Faktor** und das Stereopanning; es gibt kein Tiefpassfilter und keinen Hall für Entfernung oder Stadt.
- Server: `src/index.ts` hat bereits die Muster „nur Admin-Konten“ (`isAdmin`, `ADMIN_UIDS`) und „nur `STAGING=1`“; Daten liegen im Durable Object `Stats` (`env.STATS`), wie `/api/admin`.

## Entwurf

### 1. Register der Geräusche (eine Quelle der Wahrheit)
Neue Datei `public/sound-registry.js`: ein Eintrag je Schlüssel `{ key, group, label_de, label_en, unit?, kind: 'sample'|'synth', file?, base }`.
- `group`: Schüsse, Explosionen, Fahrzeuge, Luft, Bau, Oberfläche, Ereignisse (Öl leer, Chips leer, Geld fehlt, Forschung fertig, Tick, Countdown, Alarme), Musik.
- `kind` wird **nicht von Hand gepflegt**, sondern gemessen: `sample`, wenn der Zweig in `sfx()` eine Aufnahme-Funktion ruft, sonst `synth`. Dafür eine kleine Maßnahme: jede Aufnahme-Funktion meldet beim Abspielen `played('m16', 'sample')`; der Synth-Zweig meldet `'synth'`. Ein Test (`test/sound-registry.test.ts`) prüft, dass **jeder** Schlüssel in `sfx()`/`uiSnd()` im Register steht (wie `admin-names.test.ts`), damit die Seite nichts vergisst.
- „Wächst von selbst“: `public/audio/` wird beim Build per Skript in `public/audio/index.json` aufgelistet (Dateiname, Größe, Dauer); die Sound-Seite zeigt Dateien, die kein Register-Eintrag benutzt, als **„Neue Datei, noch nicht zugeordnet“** mit Hör-Knopf und Zuordnung auf einen Schlüssel.

### 2. Pegel-Schicht (Trim je Schlüssel)
Neuer Pegelwert `trim[k]` in dB (Standard 0), im Spiel angewandt an **einer** Stelle: am Ausgangs-Gain `o` in `sfx()` und `uiSnd()` (`o.gain.value *= 10^(trim/20)`), nicht in den Modulen. Dadurch ändert sich kein bestehender Zahlenwert, und Stand 0 dB = Verhalten wie heute (Test: pixelgleich zu vorher, per Summe der Gain-Werte). Gruppenregler (Schüsse, Explosionen …) und „Master Effekte“ kommen als weitere Kanäle des Pults, rechnerisch ebenfalls dB-Summen.
Speicherung: Tabelle `sound_levels(key, trim_db, updated_at, who)` im Durable Object `Stats`, geliefert über `GET /api/sound-levels` (alle angemeldeten Spieler des Testsystems laden es beim Start; Zwischenspeicher 60 s) und geschrieben über `POST /api/sound/apply` (nur Admin). Zusätzlich `GET /api/sound/export` → `public/sound-levels.json`-Inhalt, den die KI beim Rüberziehen nach `main` einchecken kann (Live liest die Datei, nie die Datenbank). **Live-Übernahme ist ausdrücklich nicht Teil dieses Pakets** (Ben: erst Testsystem).

### 3. Seite `/sound` (nur `STAGING=1`, nur Admin-Konten)
`src/index.ts`: Pfad `/sound` liefert `public/sound-page.html`, auf Live 404. Layout 1600×900:
- **Kopfzeile:** Titel, Version, großer Knopf **„Übernehmen“** oben rechts (zeigt Zahl der geänderten Kanäle; speichert in die Datenbank, sofort für das Testsystem; ohne Änderung grau), daneben „Zurücksetzen“ und „Exportieren (JSON)“. Ungespeicherte Änderungen warnen beim Verlassen.
- **Obere Hälfte, Bühne:**
  - Links: Liste/Raster der Einheiten und Ereignisse mit Bild (`card-model.js` Porträts) und Namen; Klick = abspielen.
  - Mitte: kleine 3D-Ansicht (vorhandener Renderer/Modellansicht wie `model-view.html`), die gewählte Einheit steht da; darüber Anzeige **Einheit, Fraktion, Tier, Geräusch-Schlüssel, `sample`/`8-Bit`-Marke, Dateiname**; Entfernungsanzeige „Kamera 250 m / Zoom 1,6“.
  - Rechts: **Umgebung** (Freifläche · Stadt) und **Entfernung in fünf Stufen** (Nah = Zoom ≥ 1,6, Mittel, Weit, Sehr weit, Maximal = Zoom 0,5; Werte aus der echten Formel). Knöpfe **„Alle Stufen durchspielen“** (Preset: derselbe Schuss nacheinander in allen fünf Stufen, Pause 1,2 s, die aktive Stufe leuchtet) und „Gefecht-Loop“ (3 Einheiten feuern dauernd, für Verhältnis im Mix).
  - Der Entfernungs- und Umgebungseffekt wird im Seitenpfad so gerechnet wie im Spiel (gleiche Funktion `distanceGain(zoom)`, Stadt = zusätzlicher Tiefpass und kurzer Hall **nur auf der Bühne als Annahme markiert, solange das Spiel das nicht kennt**; sonst würde die Seite etwas vorspielen, das im Spiel anders klingt).
- **Untere Hälfte, Mischpult** (Höhe per Griff oben ziehbar, merkt sich die Größe): ein Kanal je Schlüssel in Gruppen, waagrecht scrollbar, Gruppenköpfe einklappbar; je Kanal: Name (gedreht), Pegelanzeige (Spitze, über `AnalyserNode` live beim Abspielen, Haltemarke), **Schieber −24 … +12 dB** (alle zu Beginn auf 0 dB, also auf einer Höhe), Zahl, Max-dB-Anzeige (höchster gemessener Spitzenwert seit Öffnen, rot ab −1 dBFS), Stumm (M) und Solo (S), Spielen-Knopf; Marke `8-BIT` (orange) bei Platzhaltern, `AUFNAHME` (grün) bei echten Dateien. Master-Kanal ganz links (wie im Referenzbild). Doppelklick auf Schieber = 0 dB.
- Filter: „nur Platzhalter“, „nur geändert“, Suche, Gruppen.
- **Einpegel-Hilfen:** Knopf „Auf gleiche Spitze normieren (−6 dBFS)“ je Gruppe (misst die Aufnahme offline per `OfflineAudioContext`, schlägt Trim vor, ändert nichts ohne Klick).

### 4. Ereignis-Töne
Mit ins Pult: Tick-Klang (`tickChime`), Countdown, Mangel-Signale (`lack`, `alarm`, Öl leer `dry`, Chips leer), Forschung fertig (`upgrade.wav`), Hover/Klick, Bau (`ham`, `site`, `pick`), Luftschlag-Alarm (`alarm`, `jet`), Satellit an/aus (`radarOff`), Schritte. Bene hat dort schon Dinge eingestellt; deren Werte werden **als 0 dB übernommen**, nichts wird verändert.

## Arbeitspakete (Reihenfolge, je Schritt Tests und Screenshot)
1. **Register + Test:** alle Schlüssel erfassen, `kind` messen, Test gegen `game.js`-Schlüssel. (ICH, ~1 Sitzung)
2. **Pegel-Schicht + Server:** `trim` im Ausgang, Tabelle, `/api/sound-levels`, `/api/sound/apply`, `/api/sound/export`; Test „0 dB = unverändert“. (ICH)
3. **Seite-Gerüst + Pult:** Route nur Staging, Pult mit Schiebern, Pegelanzeigen, Übernehmen. (ICH)
4. **Bühne:** Einheitenwahl, Modell, Entfernungsstufen, Durchspielen, Umgebung. (ICH, Hintergrund-Agent für Bühne parallel zu Pult)
5. **Selbst-Erweiterung:** `audio/index.json`-Skript im Build, „Neue Datei“-Zeile. (ICH)
6. **Abnahme:** echter Screenshot 1600×900, Test mit Bens Konto auf `nomanstable-test`, Zahl der Platzhalter auf der Seite gegen `grep`-Zählung. (ICH, dann DEINE HANDLUNG: ausprobieren)

## Annahmen (von der KI gewählt, bitte bestätigen)
- Pegel in **dB** statt 0–100 (besser für Verhältnisse); Bereich −24 … +12.
- Speicherung in der **Test-Datenbank**, Live bekommt die Werte später per Datei, nicht per Datenbank.
- „Übernehmen“ wirkt für **alle** Spieler des Testsystems (also Bene und Ben), nicht nur lokal.
- Kein Hall und keine Entfernungsfilterung im Spiel (gibt es heute nicht); die Seite zeigt nur, was das Spiel wirklich tut.
- Fünf Entfernungsstufen = Zoom 1,6 · 1,1 · 0,8 · 0,6 · 0,5.

## Risiken
- `game.js` ist eine Riesen-Zeile je Zweig; Eingriff nur am Ausgang, sonst kollidiert es mit Benes parallelen Sound-Änderungen (Merge-Konflikt-Gefahr hoch: Bene ändert dieselbe Zeile 434 ff.). Gegenmittel: erst `git fetch`, kleine Commits, Trim als eine eingefügte Zeile.
- Seite darf nie auf Live erreichbar sein: Test prüft 404 ohne `STAGING`.
- Uzi-Schleife und Pfeifen (`mfall`) haben Lebensdauer; die Bühne muss sie stoppen können.

## Stand 18.12.2026 abends (Bau, Zweig `sound-bau`, nicht gepusht)
- Schritt 1 Register: fertig (`public/sound-registry.js`, `tools/sound-scan.mjs`, Test misst `kind` gegen `game.js`); Ereignisse um Fanfare, Satellit an/aus, Trommelwirbel, Auswertung (5) und Countdown-Start ergänzt.
- Schritt 2 Pegel-Schicht: fertig. `public/sound-levels.js` (ein Bus je Kanal `fn:key`, Trim/Stumm/Solo/Pegelanzeige), in `game.js` nur Einzeilen-Anker (`kb(...)`), Hook `window.hexfront.sound`; Server `sound_levels` in `Stats`, `GET /api/sound-levels`, `POST /api/sound/apply`, `GET /api/sound/export`. Test „0 dB = unverändert“: `test/sound-levels.test.ts`. Gemessen im Browser: Zoom 0,5 ≈ −21 dB gegenüber 1,6; +6 dB und Stumm wirken.
- Schritt 3+4 Seite und Bühne: fertig (`public/sound-page.html`, `sound-page.js`, Route `/sound` nur `STAGING=1` + Admin; Live 404, gemessen mit `curl` auf `--var STAGING:0`).
- Schritt 5 Selbst-Erweiterung: `tools/audio-index.mjs` schreibt `public/audio/index.json`, `test/audio-index.test.ts` schlägt an, wenn sie veraltet ist; Zuordnung einer neuen Datei zu einem Schlüssel geschieht nicht auf der Seite (nur Anhören).
- Abweichung vom Entwurf: Stadt/Freifläche ändern den Klang nicht (das Spiel kennt keinen Hall); die Seite sagt das. Die 3D-Ansicht der Mitte ist ein Porträt (`card-model.js`), kein laufendes Modell.
- Offen: Abnahme auf `nomanstable-test` mit Bens Konto (braucht Push auf `staging`); Screenshot nur bei 1280×720 geprüft (Pane zeigt nur diesen Ausschnitt), Layout-Maße bei 1600×900 per Skript.
