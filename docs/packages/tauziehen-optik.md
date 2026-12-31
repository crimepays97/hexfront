# Paket: Tauziehen – die Optik der Schlacht

Stufe klein (reine Darstellung, nur Testsystem-Modus). Nur `public/tug-scene.js` und `public/tug-look-fx.js`.

## Problem, Absicht, Ziel
- **Problem:** Man sieht im Tauziehen nicht auf einen Blick, wer vorne liegt, wo getroffen wird, wie es dem Haus geht und was eine Ausbaustufe bringt.
- **Absicht:** Die Schlacht liest sich ohne Zahlen (Zielbild von Ben bestätigt, 31.12.2026).
- **Ziel:** Front, Teamfarbe, Treffer, Tode, Wracks, Hausschaden und vier Ausbaustufen in drei Richtungen sind im Bild, ohne den Spielstand anzufassen.

## Stand (31.12.2026)
Gebaut und im lokalen Spiel angesehen (1600 × 900; Leistungsmodus auf 420 × 860):
- Boden in der Farbe des Halters, warm glühende Front: fast gerade, in der Mitte zwischen den je drei Vordersten, folgt träge (höchstens 220 Einheiten je Sekunde; vorher zackig je Querstreifen, Ben 31.12.2026).
- Weiches Teamlicht unter jeder Einheit (folgt der Option für das Licht am Boden).
- Treffer-Funken, Staub bei Toten, Feuerball bei Fahrzeugen; Krater, brennende und rauchende Wracks.
- Das Haus raucht unter 70 %, brennt unter 45 %, stark unter 20 %.
- Festung je `b.tug.keep[team]` (Bollwerk, Geschützkrone, Funkenwerk, Gerüst beim Bau, Versiegeln). Geprüft mit von Hand gesetztem Zustand (auch Gerüst bei Stufe 1, Salve, Blitze). Eigenes Licht wird mit dem Tag abgedunkelt.

## Offen
- Mit den Regeln aus V780 gebaut und angesehen: Gerüst, Geschützkrone 3 und 4 samt Salve, Bollwerk 4 beim Gegner. Die Ziele der Blitze rechnet die Anzeige selbst nach (nächste Gegner).
- Der Mauerbrecher hat kein eigenes Modell.
- Lange Bahn: Front, Schlacht und Ausbaustufen angesehen; Funkenwerk dort nur mit von Hand gesetztem Zustand auf der kurzen Bahn.
- Bildzeit nicht gemessen (kein Belastungstest).

## Abnahme
- [x] 86 Tests der Tauziehen- und Zählerdateien grün (`npx vitest run test/tug*.test.ts test/spezialfall-budget.test.ts`, ohne `tug-room`). Nach den letzten Korrekturen 48 Tests in 4 Dateien (samt `tug-room`) erneut grün.
- [x] Zweiter Blick auf den Code durch einen Unbeteiligten: kein Absturz, kein Schreiben in den Spielstand; drei Funde behoben (Rest der alten Partie bei Revanche, neue Vektoren je Bild, zappelnde Blitze in der Pause).
- [ ] Ben sieht es auf dem Testsystem an.

## Kosten
Prüfdurchsicht: 140.596 Token, 55 s. Bau: nicht gemessen.

## Drei neue Figuren (31.12.2026, `public/model-tug-new.js`)

Sprengläufer (`spr`), Biker mit Uzi (`bku`) und Ninja (`nin`). Die Regeln binden sie ein: `TUG_FIGURES[schlüssel].build({ g, mat, S, sh, rank })`.

- Die zwei Männer stehen auf den Gelenken der Soldaten, der Biker auf dem Motorrad des Macheten-Bikers. Stufe II zeigt eine Stahlplatte je Schulter, Stufe III zwei goldene.
- **Ninja mit Klinge:** Kurzschwert in der Hand, leere Scheide auf dem Rücken. Getarnt (`u.cam`) läuft er vorgebeugt und wirft keinen Schatten, beim Verschwinden und Auftauchen ein Rauchstoß, beim Ausholen die Klinge über dem Kopf, beim Schlag ein heller Bogen. Durchsichtig macht ihn die vorhandene Tarnung in `render3d.js`; dort neu: ein getarnter Ninja hinterlässt keine Spuren und keinen Bodenschein. Kein Fern-Modell für ihn (ein später getauschtes Netz wäre nicht durchsichtig).
- Der Biker liest `u.tg`, `u.rc` und `u.ga`. Ohne Todesablauf.
- Angesehen nur in der Modellansicht (im Browser eingehängt). Die Durchsichtigkeit und eine Partie sind nicht angesehen; Leistung nicht gemessen.

## Feld und drei Fallen (31.12.2026, Optik gebaut)

- **Problem:** Das Feld ist kahl, und es gibt nur eine Sache zum Auslösen (den Brandgraben).
- **Ziel:** je Seite drei Fallen, die zum Haus hin stärker werden: Minenfeld (löst selbst aus), Brandgraben (wie heute), Dammbruch (einmal je Partie, die Welle wirft zurück); dazu ein liebevolleres Feld. Das Zielbild ist freigegeben, mit zwei Wünschen: Wasser mit vorab berechneter Physik, mehr Liebe auf der ganzen Karte.
- **Gebaut:** `tug-field.js` (Verzierung, Minen, Staubecken, Wiedergabe der Welle auf der Grafikkarte), `tug-field-map.js` (Plätze, Zustände, zusätzliche Kartenteile und Böden), `tools/bake-flood.mjs` (Flachwasser-Simulation, 96 x 77 Zellen, 72 Bilder; schreibt `tug-flood.png` 165 KB und `tug-flood-data.js` 17 KB). Keine Downloads.
- **Schnittstelle zu den Regeln:** `b.tug.mines[team] = { ready: Tick }`, `b.tug.dam[team] = null | { at: Tick }`. Ohne diese Felder wird die Falle nicht gezeichnet. Die Welle läuft vom Damm zur Mitte, je Sekunde bis 510 / 850 / 1150 / 1390 / 1610 Einheiten (`FRONT`).
- **Stand:** lokal mit gesetztem Zustand angesehen. Offen: Regeln für Minen und Damm, Leistung nicht gemessen, auf dem Testsystem noch nicht angesehen.

### Runde 2 (31.12.2026, nach strengem Blick auf die Bilder: Zielbild noch nicht erreicht)

| Schwäche | Ziel | Dateien |
|---|---|---|
| Welle wirkt wie ein runder Fladen, am Ende wie eine Folie | gerichtete, breite Front quer über die Bahn mit Wucht, Trümmer, nasser Boden mit Schaumrand | `tools/bake-flood.mjs`, `tug-water.js`, `tug-flood.png`, `tug-flood-data.js` |
| Minenexplosion sieht aus wie Tintenklecks | Feuerball, fliegende Erde, Krater, dünner Rauch, ohne Bodenringe | `tug-field.js`, `tug-mine-fx.js` |
| Bahnboden wie liniertes Papier mit Flecken | ruhiger Sand, Laufspuren, wenige Steine, Verwehungen am Rand, Teamfarbe nur als Hauch | `tug-marks.js`, `tug-field-map.js`, Boden in `tug-scene.js` |

**Ergebnis Runde 2:** alle drei Schwächen bearbeitet und in Bildern angesehen. Ruhiger Sand mit Pflaster-Rund (die Spurrillen aus `createLane` sind entfernt), Minen mit Blitz, Feuerball, Erdbrocken, Rauch und Krater, Staudamm bricht sichtbar und läuft leer, die Welle steht als Front quer über die Bahn und lässt nasse Erde zurück. Film 145 KB, Daten 50 KB. Front je Sekunde: 510 / 930 / 1330 / 1610. Alle Tests grün (1677). Kosten: drei Bildbearbeiter je rund 230.000 bis 245.000 Token und 5 bis 6 Minuten, Kritik davor 115.000.

**Offen:** Feuerbälle wirken gleichförmig; die Welle verdeckt anfangs den Torbruch; Nacht, Performance-Modus der neuen Teile und Bildrate sind nicht geprüft.


## Größeres Feld und zwei leichte Linien zur Mitte (31.12.2026)

- **Problem:** Das Feld soll je 30 % länger und breiter werden; Deko und Fallen standen an festen Plätzen.
  Für Stacheldraht und MG-Stellungen gab es kein Bild.
- **Absicht:** Die Darstellung folgt den Maßen der Regeln von selbst.
- **Ziel:** Bei geänderten Maßen (`rules.w`, `rules.ch`, `mineField`, `damBreak`) wandert alles mit;
  Draht und Stellung erscheinen, sobald die Regeln sie melden.
- **Gebaut:** `tug-scene.js` (Breite aus `rules.ch`), `tug-field.js` und `tug-field-map.js` (Plätze aus den
  Regeln, Deko mit der Länge gestreckt), `tug-water.js` (Welle mit der Bahnbreite gestreckt), neu
  `tug-lines.js`.
- **Stand der Linien:** Der Draht liegt nach `rules.wire`; die MG-Stellungen sind Einheiten vom Typ `mg`
  und haben das Modell jedes MG-Nests (siehe Runde 2).

## Runde 2: Treffer, Tod, Draht als Figur (31.12.2026)

- **Problem:** Treffer und Tod gingen im Gefecht unter; vom Draht war nur die Beschriftung zu sehen.
- **Absicht:** Man sieht sofort, wer getroffen wird und wer fällt.
- **Ziel:** Zwei Trefferstufen, ein sichtbares Zeichen je Gefallenem, Draht und MG-Stellung als Figuren.
- **Gebaut:**
  - `tug-look-fx.js`: kleiner Treffer glimmt, schwerer (ab 40 Schaden oder einem Viertel des Lebens) blitzt
    weiß, mit Funken und Staub. Wer fällt, hinterlässt ein aufsteigendes Kreuz in Teamfarbe, ein Mann dazu
    einen dunkelroten Spritzer (nur bei eingeschaltetem Blut). Fällt eine Stellung: Blitz und Trümmer.
    Blitze werden nicht mehr vom Boden abgeschnitten (`depthTest` aus).
  - `tug-lines.js`: je Seite zwei Rollen Draht über die ganze Breite, Wimpel in Teamfarbe.
  - MG-Stellung: nichts gebaut, das vorhandene MG-Nest-Modell steht dort schon als Figur. Der eigene,
    nie sichtbare Sandsack-Entwurf ist wieder entfernt.
- **Angesehen:** Bilder aus dem echten Spiel mit eingesetzten Männern (Treffer, Kreuze, Draht, Stellungen,
  Fall einer Stellung), keine Seitenfehler. Leistung nicht gemessen.
- **Kosten:** kein Subagent.
- **Offen:** Das Stocken von 50 ms und die leisere Tonspur beim Fall der Dachstellung gehören nicht zur
  Optik und sind nicht gebaut.

## Runde 3: Ruckeln und Absturz im späten Spiel, Darstellung (31.12.2026)

**Gemessen** (lokales Spiel, je Welle 40 Mann und 8 Kampfpanzer, kein Lasttest; gezählt werden Teile im Grafikspeicher):
- Fahrzeuge, die klein im Bild sterben, ließen ihre Besatzung für immer im Grafikspeicher (48 Teile nach 48 Panzern), weil `poseUnit` die Besatzung aus dem Baum nimmt. Behoben in `freeUnit`.
- Wracks mit Todesanimation ließen ihre Einzelteile liegen (aus dem Code, `wreck-bake.js`; die Zählung oben trifft diesen Weg nicht). Behoben: `bakeWreck` und `freeOwned` geben alles frei.
- 14 Wellen: vorher 640 auf 957 Teile und weiter steigend, nachher 704 auf 821; in der Nachmessung steht der Stand ab Welle 9 bei 794 bis 795.
- Gilt in jedem Modus, nicht nur im Tauziehen.

**Aus dem Code, ohne Messung:** neu gebaute Figur bei Stufenwechsel gab die alte nicht frei (behoben); Instanz-Puffer (Kettenglieder) wurden nie freigegeben (behoben); im Tauziehen bleiben höchstens 30 Krater (vorher 160) und 600 Teilchen, im Performance-Modus 12 und 250 (`tug-limits.js`).

**Verworfen, weil ohne Wirkung in der Messung:** gemeinsame Bauteile beim Tod behalten; ab 130 Einheiten gröber zeichnen.

**Offen:** Ob Laptops damit nicht mehr abstürzen, ist unbelegt (Browser-Lasttest braucht Bens Ja). Die Kosten je lebender Einheit sind unverändert. Leichen und Wracks verschwinden im Tauziehen ab der ersten Minute sofort (Zeitstempel 0, `wreck0` in `game.js`); nicht geändert, weil mehr davon Leistung kostet.

**Kosten:** keine Subagenten.

## Runde 4: Marker für Massentreffer und Kombos (31.12.2026)

`tug-combo.js`: „×N“ in der Farbe der Seite, die getroffen hat, am letzten Abschussort; ab 2 sichtbar, größer ab 5 / 10 / 20 mit kurzem Aufspringen, eine neue Kombo beginnt, während die alte ausblendet. Vier feste Sprites, Zeichnen nur bei neuer Zahl (höchstens 10-mal je Sekunde). `b.tug.combo[team] = { n, level, until }` gilt, sobald das Spiel es liefert; bis dahin zählt der Marker selbst (abgelaufene Einheiten zählen nicht).

**Geprüft:** Standbild im echten Spiel (×4 und ×22), keine Konsolenfehler, kein Wachstum im Grafikspeicher über die Kombo-Runden, 13 Tests grün. **Ungeprüft:** echtes `b.tug.combo`, Nacht, Hochformat, Sitz 2. **Annahme:** `level` 0 bis 3 ist die Stufe, ein Wert über 3 die Abschusszahl.

**Kosten:** ein Experte, 197 s, 215k Token.

## Runde 4, Nachtrag Wucht (31.12.2026)

Kombo-Marker mit Einschlag, Nachfedern, Ruck, Aufblitzen, Schablonenschnitt, Rangstreifen, Funken und Staub; Schadenszahlen gebündelt ab 200, höchstens 8; Performance-Modus schlichter; je Stufe ein selbst erzeugter Ton (`tug-combo-sfx.js`, Lautstärke = Effektregler).

**Geprüft:** Standbilder aus dem echten Spiel; Töne offline gerendert (Spitzen 0,30 bis 0,62, Regler 0 = still), keine Konsolenfehler, 13 Tests grün. **Offen:** Töne nicht nach Gehör abgenommen; die hohe Kombo-Zahl verdeckt Einheiten und kann eine Schadenszahl überlagern. **Ungeprüft:** Performance-Modus, Nacht, Hochformat, Sitz 2, echtes `b.tug.combo`.

**Kosten:** derselbe Experte, 348 s, 268k Token.

## Runde 6, Draht aufziehen und wegnehmen (31.12.2026)

Die Rollen ziehen sich in etwa 1 s quer über die Bahn aus, Pfosten und Wimpel springen nacheinander auf, dazu Staub (nicht im Performance-Modus); Abbauen läuft rückwärts, danach ist nichts mehr zu sehen. Die Optik liest `b.tug.wire[team] = { up, until }`; fehlt der Eintrag, steht der Draht. Keine neue Geometrie je Schaltvorgang.

**Geprüft:** Standbilder aus dem echten Spiel (Stand von Hand gesetzt), 6-mal Umschalten ohne Zuwachs bei den Geometrien (426 → 419), keine Konsolenfehler, 17 Tests grün. **Ungeprüft:** echter Spielstand, Performance-Modus, Nacht.

**Kosten:** ein Experte, 206 s, 191k Token.

## Runde 7, Kombo-Zähler am Bildschirm (31.12.2026)

Fester Zähler ab 2 Abschüssen in Folge (`tug-combo-hud.js`): eigene Serie links groß, Gegner rechts, Stufenton mit dem Einschlag, dazu ein gedrosselter Zähl-Klick. Darunter die Punktzahl je Seite, die nur wächst. Der Feldmarker erscheint jetzt erst ab 5. Die Anzeige liest `b.tug.score[team]`; fehlt der Wert, zählt sie selbst (100 × (Stufe + 1) je Abschuss).

**Geprüft:** Bilder aus dem echten Spiel am PC und am Handy hoch, keine Konsolenfehler, nach Verlassen der Partie ist die Anzeige weg, 13 Tests grün. **Offen:** Ton nicht angehört; Schilder im Feld (Haus, Brandgraben) können den Zähler kurz überlappen. **Ungeprüft:** echte Punktzahl und Serie vom Spiel.

**Kosten:** ein Experte, 454 s, 226k Token.

## Runde 10, eigene Wahlbilder (31.12.2026)

Je Einheit der Wahl ein eigenes Bild (43 Stück, `public/img/tug/unit/<key>.webp`) und je taktischem Schlag ein gezeichnetes Bildchen ohne Einheit (`public/img/tug/strike/<name>.webp`), je 400 × 320, zusammen 336 KB. Neu rendern: `node tools/tug-cards-render.mjs <adresse> [keys]` bei laufendem Dev-Server.

**Geprüft:** Übersichtsbogen angesehen, nichts angeschnitten oder leer, Ausschnitt für die Bildfelder 462 × 243 / 313 / 543 nachgestellt. **Offen:** Einbau in die Kartenwahl; in sehr hohen Fenstern (Bildfeld etwa 462 × 893) würde `cover` die Seiten abschneiden, dort `background-size: contain` nehmen.

**Kosten:** ein Experte, 254 s, 255k Token.

## Runde 11, eigene Seite, Zählwerk, Lebensleiste (31.12.2026)

Die eigene Punktzahl und Serie stehen auf der Seite des eigenen Hauses. Die Punkte rollen wie an einem Zählwerk und rasten Stelle für Stelle ein, mit Rattern und Schlussschlag. Beim Überfahren einer Einheit erscheint ihre Lebensleiste (`tug-unit-hover.js`, `game.js` unverändert).

**Geprüft:** beide Sitze im echten Spiel, Bilder, keine Konsolenfehler, nach Verlassen der Partie alles weg, 13 Tests grün; Tonspitze höchstens 0,77. **Offen:** Ton nicht angehört; beim Einschlag überdeckt „×N“ kurz die Nachbarschaft, Zähler und Feld-Schilder können sich überlappen.

**Kosten:** ein Experte, 977 s, 284k Token.

## Runde 12, randfüllende und scharfe Wahlbilder (31.12.2026)

Einheiten und Schläge freigestellt (längere Seite über 900 px) unter `public/img/tug/cut/`, dazu ein Hintergrund `public/img/tug/bg.webp` (1600 × 1200); zusammen 2,85 MB, je höchstens 80 KB. Die Bilder aus Runde 10 bleiben, bis die Kartenwahl auf die neuen umgestellt ist.

**Geprüft:** Kartenwahl mit probeweise eingesetztem CSS (1920 und 1600 breit angesehen, 1366 nur gemessen), Übersichtsbogen angesehen, 3 Testdateien grün. **Offen:** Einbau in Kartenwahl und Infofenster.

**Kosten:** Bild-Experte etwa 317k Token / 814 s (Fortsetzung von Runde 10), Ablage 95k / 31 s.

## Runde 15, Kiste, Sturmangriff, Trommeln (31.12.2026)

`tug-event.js` und `tug-event-sfx.js`, eingehängt in `tug-look-fx.js`. Kiste: Abwurf am Fallschirm, Fortschritt je Seite als Balken und Fahnen, Deckel springt auf, Belohnung als Text (beim Gegner klar benannt). Sturmangriff: Horn, Signalrakete, Banner, Fahnen, Staub. Trommeln setzen ein und werden dichter, je näher die Front an ein Haus rückt (Musik-Regler).

Gelesen wird tolerant: `b.tug.crate = null | { x, y, at, hold, by, takenAt, prize: {de,en} }` und `b.tug.rush = [bisTick0, bisTick1]`. Ohne diese Werte erscheinen Kiste und Sturm nicht. Die Öffnung braucht `takenAt`, `by` und `prize` noch kurz nach dem Holen.

**Geprüft:** Standbilder mit von Hand gesetztem Stand, keine Konsolenfehler, Geometrien wachsen nicht, nach Verlassen und bei Pause kein Ton, Trommelspitze 0,41, 13 Tests grün. **Offen:** Klang und Bewegung nicht angehört oder angesehen.

**Kosten:** ein Experte in zwei Läufen, 508 s / 260k und 629 s / 282k Token.

## Runde 18, Stacheldraht weg, weniger Rauch (31.12.2026)

Der aufgerollte Draht verschwindet: `tug-lines.js` las `b.tug.wire`, das Spiel führt den Stand in `b.tug.fence`. Rauch im Tauziehen lebt halb so lang und ist dünner (`SMOKE_CUT` in `real-fx.js`, nur solange die Tauziehen-Szene hängt): Explosion 4,2–7,6 auf 2,1–3,8 s, Wracksäule 7–10,5 auf 3,5–5,25 s, Grabenwolken 26 auf 13. Der klassische Modus bleibt gleich.

**Geprüft:** Draht weg und wieder da (Bilder), keine Konsolenfehler, 13 Tests grün. **Offen:** Rauchwirkung nicht im Bildvergleich, Bildzeit nicht gemessen. Punkte-Boni: erst Zielbild, Bau nach Zustimmung.

**Kosten:** ein Experte (Bau und Zielbild), 602 s, 204k Token.

## Runde 19, Punkte-Boni: Ablauf (31.12.2026)

Zahl am Abschussort, ×-Stempel, Flug in die eigene Ecke, Serienbanner ab 5, eigener Ton; die Rollräder und der große Rand-Zähler sind weg. Das Aussehen ist vorläufig und steht allein in `tug-pop-look.js`; es wird nach dem neuen Zielbild (Spieloptik, bunt) gebaut. Gelesen wird `b.tug.pops = [{ team, x, y, points, mult, at }]`; fehlt es, zählt der echte Zuwachs aus `b.tug.score`, ohne Faktor.

**Geprüft:** im Spiel ohne Konsolenfehler, nach Verlassen nichts übrig, Tonspitze 0,56, 13 Tests grün; Faktor nur mit von Hand gesetzten Werten. **Offen:** Aussehen, kleine „×N“-Marken im Feld, Ton nicht angehört.

**Kosten:** ein Experte, 439 s, 175k Token.

## Runde 19, Boni an die neuen Punktwerte (31.12.2026)

Die Zahlen kommen aus `kill = { team, pts, mult, x, y }` am Todes-Ereignis (Spielstand 3a1c1002), zugeführt über `ostEvents` in `render3d.js`. Groß (Münzregen) erst ab 400 Punkten; der ×-Stempel steht bei Faktor über 1. Punktplatten fassen 6 Stellen. Angezeigt wird nie mehr, als in `b.tug.score` ankommt; Serienpunkte zählen mit, sobald das Spiel sie dort verbucht.

**Geprüft:** im Spiel kommen die Tode im Zufluss an, Stempel mit von Hand gesetzten Werten gesehen, 13 Tests grün. **Offen:** echte Faktoren erst nach dem Zusammenführen mit dem Spiel-Stand; die Punktplatte wird von den Schildern „Brandgraben“ und „Minen“ überdeckt (wird mit der neuen Optik versetzt).

**Kosten:** ein Experte in zwei Läufen, etwa 244k Token, 358 s.

## Runde 19, Boni-Optik im Zwischenstil (31.12.2026)

Dunkle Stahlplatten mit Nieten, Splitter und Funken, Leuchtspur, roter ×-Stempel, Serienbanner mit Warnstreifen (`tug-pop-look.js`); die kleinen „×N“-Marken im Feld sind weg. Die Punktplatten sind flach, damit der Knopf „Damm brechen“ und die Zahl sich in der Startansicht nicht überlappen.

**Geprüft:** Bilder bei 1600 × 900 und 1366 × 768, keine Konsolenfehler, nach Verlassen nichts übrig, 13 Tests grün. **Offen:** Faktoren nur mit von Hand gesetzten Werten; Bewegung und Ton nicht angesehen oder angehört; beim Verschieben der Kamera kann ein Knopf über die Platte wandern.

**Kosten:** ein Experte in drei Läufen, etwa 174k Token, 361 / 442 / 634 s.
