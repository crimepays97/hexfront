# Strategie-Modi je Einheit: Neutral, Verteidigung, Angriff (Paketname taktik-modi; "Taktik" bleibt den Taktik-Schlaegen vorbehalten)

Stand: 21.12.2026. Grundlage: `origin/staging` 21278bb (V522). Nur Plan, nichts gebaut. Zeilenangaben stammen aus diesem Stand (der lokale Zweig `feature/stadt-und-effekte` liegt 340 Commits dahinter, Zeilen dort stimmen nicht).

- **Problem:** Einheiten laufen heute alle gleich: Haus suchen, sonst zum Gegner, stehen bleiben und schießen. Der Spieler kann ihr Verhalten auf dem Feld nicht lenken.
- **Intent:** Ben will pro Einheit wählen können, ob sie nimmt was kommt (Standard), durchbricht (Angriff) oder die Stadt hält (Verteidigung).
- **Goal (prüfbar):** (1) Jede Einheit hat `u.tac` 0/1/2, wird per Aktion `tac` geändert, ist Teil des Spielstands und deterministisch (Replay, `grid.test`). (2) Angriff und Verteidigung verhalten sich je Einheitenart wie unten beschrieben, gemessen im Bot-Spiel. (3) Auswahl per Klick und Strg+Rechteck, Leiste oben Mitte, Kopf-Symbol nur für den Besitzer, ab Fern-Stufe ausgeblendet.

## Entscheidungen von Ben (21.12.2026, keine offenen Fragen mehr)

1. **Angriff:** schießt im Laufen auf Gegner in Reichweite, bleibt nicht stehen, dreht nicht ab; Ziel ist die gegnerische Linie; keine Häuser.
2. **Verteidigung:** Linie = vordere Stadtkante (dem Gegner zugewandt); Einheiten halten die Stadt und stehen an diesem Rand, Panzer etwas davor.
3. **Symbole über den Köpfen** sieht nur der Besitzer, nicht der Gegner.
4. **Fluggeräte:** Verteidigung = kreisen über der eigenen Stadtfront; Angriff = direkt zur Linie; **Bomber behalten ihren Anflug-Ablauf**.

## Nachtrag Entscheidungen von Ben (21.12.2026, nach Planstand; **geht dem Text weiter unten vor**)

1. **Modus-Werte folgen den Tasten:** 0 = Standard (Taste 1), **1 = Verteidigung (Taste 2), 2 = Angriff (Taste 3)**. Überall im Plan unten, wo „1 Angriff / 2 Verteidigung" steht, gilt das Gegenteil: `TAC = { STD: 0, DEF: 1, ATT: 2 }` (P0 gebaut).
2. **Modus der nächsten Welle (P0 gebaut):** Spielstandfeld `b.tacNext[team]` (fehlend = 0, reine Zahl), Aktion `{ type: "tacnext", mode: 0|1|2 }` (gleiche Server-Spam-Grenze wie `tac`: 8/s je Sitz, 600/Spiel je Seite, beide Typen zusammen). Beim Spawnen (`spawnQueue`) bekommt jede neue, modusfähige Einheit (`tacOk`) `u.tac = b.tacNext[team]`; 0 wird nicht geschrieben (alte Replays gleich); ausgeschlossene Typen nie.
3. **Angriff im Feuer (Paket A):** nur Grundtempo, kein Marschbonus (`MARCH_ADD`), sobald ein Gegner in Reichweite ist. Das ersetzt Frage 1 aus Abschnitt 7.
4. **Verteidiger, Gegner in Sicht aber außer Reichweite (Paket A):** halten und warten. Ersetzt Frage 2 aus Abschnitt 7.
5. **Bedienung (Paket B):** Kauf-Hotkeys (1 = Hoodlum, 2 = Sturmsoldat, Shift-Varianten, HOTKEY-Ziffern auf den Karten) und Kamera-Modus-Hotkeys 1–4 entfallen. Tasten 1/2/3 setzen bei Auswahl den Modus der Auswahl, ohne Auswahl den Modus der nächsten Welle. Kleine Leiste unter der 20-s-Tick-Leiste zeigt/setzt den Modus der nächsten Welle (ohne Auswahl) bzw. der Auswahl (mit Auswahl).

## 1. Bestand (belegt in `origin/staging`)

| Was | Wo |
|---|---|
| Aktion anwenden, Ablauf: Log-Eintrag bei Tick → `rtApply` → `applyOne` | `public/rt.js:333` (`rtApply`), `:341` (`applyOne`) |
| Aktion auf Form prüfen / bereinigen (Whitelist, Rundung) | `rt.js:1008` (`rtValid`), `:1030` (`rtEntry`) |
| Vorschau-Kopie des Spielstands teilt die Einheiten-Objekte (flache Kopie!) | `rt.js:973` (`rtPreview`), Kommentar „a NEW array" an mehreren Stellen |
| Einheit-Muster mit Zielen-Ids, geprüft auf Besitzer | `exitsel` `rt.js:577`, `demolish` `:584`, `bossmove` `:613` |
| Server nimmt jede gültige Aktion, stempelt Tick+`LEAD`, hängt sie ans Log, sendet sie an alle | `src/game-room.ts:317-336`; Grenze nur `MAX_LOG = 6000` (`:143`) |
| Zielwahl: `target(b,u)` (Sicht = Reichweite+400, Luft +800) | `sim.js:930` |
| Hauptschleife je Einheit; kein Ziel → Marsch (`houseGoal`, sonst `cityWay`/gerade zum Gegnerende); Ziel außer Reichweite → Anlaufen; in Reichweite → stehen und schießen | `sim.js` `stepBattle` ab `:1268` (Bewegung ca. `:1340-1410`) |
| „Läufer": Schmuggler/Boss schießen im Gehen (`run`) | `sim.js` Zeile mit `const run = d.smug \|\| d.pass \|\| …` in `stepBattle` |
| Haus als Ziel, `taker(u)` entscheidet, wer einnimmt und zählt | `public/houses.js:51` (`taker`), `:353` (`houseGoal`), Zonen-Zählung `:57-65`, `:336` |
| Stadt: `cityBox` (nur `x0`,`x1`, enthält auch zerstörte Häuser, gecacht), Wegefeld `cityWay`, `PADS` je Klasse | `public/city.js:92`, `:311`, `:~246` |
| Stadtgröße: `reach = (w/2 − nestX)·0,5 = 1410`, Stadt ca. x 4200…7200 bei `w = 11400` (spiegelsymmetrisch) | `city.js:27` |
| Luft/Biker: Linie `b.airLine`, `u.pat`, `bikePatrol` (Kreisbahn vor der Linie), `patrol` (Auf und Ab) | `sim.js:~1340-1350`, `:2170`, `:2186`; `rt.js:193` |
| Sonderläufer: `supportStep` (folgt dem Heer), `bikeCharge`, `narRun`, `bomberStep`, `campHold`, `scrapStep`, `tunnelPull`, Boss/Wache `bossGoal`/`escortGoal`, Erpresser `extortGoal` | `sim.js:2119`, `:1839`, `:1812`, `:1656`, `:2029`, `:1446`, `:689` |
| Auswahl: eine Einheit `SEL` (Id, auch Gegner, zeigt Reichweite/Statistik), Klick in `tap` | `public/game.js:787`, `:816` |
| Kamera: Linksklick-Ziehen verschiebt (`pd`, Schwelle 6 px, `NOCLICK`), Rechts-Ziehen dreht, Spawn-Pfeil `AD` hat Vorrang | `game.js:782-493`, `:490` |
| Aktion senden mit Vorschau-Puffer `PEND` | `game.js:253` (`order`), `:232` (`view`) |
| Überkopf-Anzeigen als 2D-Overlay (`ox`) mit `R.projC`, Zoom `R.cam.zs` (Lebensbalken, Nachladebalken, Ladebalken) | `game.js:~725-745` (`bars`) |
| Fern-Stufe: Soldat `e.lod` (`LOD_PX` 30 px), Fahrzeug `e.farOn` (`LOD_VEH_PX` 60 px) | `render3d.js:472-474`, `:1326`, `:1334`; Testhaken `__hf3d.lodPx` `:1501` |
| Symbole: 16×16-Linien-SVG, `statIcon(key,size)`, Pfade in `PATHS` | `public/stat-icons.js` |
| Punkteanzeige oben Mitte `#scorebox`, `top:8px`, Breite `clamp(220px,30vw,440px)` | `public/console.css:74` |
| Bot erzeugt Aktionen aus Typenliste, kennt keine Einheiten-Befehle | `public/rt-bot.js` |
| Testhaken `window.hexfront` (u.a. `selected: () => SEL`) | `game.js:~856` |

## 2. Entwurf

### 2.1 Datenmodell
- `u.tac`: 0 Standard, 1 Angriff, 2 Verteidigung. **Nicht** in `simUnit` vorbelegt: fehlt = 0. So bleiben alte Spielstände, Replays und Snapshots byte-gleich. Beim Setzen auf 0 wird 0 geschrieben (kein `delete`, sonst Formwechsel).
- Reine Zahl am Unit: `structuredClone`, IndexedDB-Snapshot, Highlight-Aufnahme und Replay (Log-Wiedergabe) brauchen nichts Neues.
- Neue Einheiten (Spawn, Tunnelausgang, Rekruten, Wache) tragen kein Feld, also Standard.
- Abgeleiteter Zustand (Verteidigungs-Plätze, Stadtlinie) wird **nicht** gespeichert, nur pro Tick aus Spielstand berechnet (`tacPlan`), damit Snapshots schlank bleiben. Ausnahme: kleiner Cache `u.tp = {x,y,until}` (Platz), wird wie `u.hg` beim Laden verworfen bzw. neu berechnet; er darf den Ablauf nicht verändern (nur Rechenzeit).

### 2.2 Aktion
- `{ type: "tac", ids: [Id…], mode: 0|1|2 }`
- `rtValid`: `mode` ∈ {0,1,2}; `ids` Array, 1…300 ganze Zahlen ≥ 0.
- `rtEntry`: bereinigt auf `{type, ids (sortiert, ohne Doppelte), mode}`.
- `applyOne`: für jede Id: Einheit existiert, `team` stimmt, nicht tot, nicht `home`, `tacOk(u)` (Abschnitt 3). Unpassende Ids werden **übersprungen**, nicht abgelehnt (Einheit kann zwischen Klick und Tick gestorben sein). Fehler nur, wenn gar keine Id passt: `"bad"`. Ändert `u.tac`; bei Wechsel wird `u.tg`, `u.hg`, `u.hgx`, `u.pat`, `u.cp` (Lager) zurückgesetzt und `campLeave(u)` gerufen.
- **Vorschau-Falle:** `rtPreview` kopiert flach, die Einheiten-Objekte sind geteilt. Würde die Vorschau `u.tac` setzen, liefe die echte Simulation sofort mit. Lösung: `rtPreview` setzt `p.pv = true`, `applyOne` für `tac` macht dann nichts und gibt `null` zurück. Die Oberfläche zeigt den neuen Modus sofort über eine eigene Merkliste `TACPEND` (Id → Modus, wird gelöscht, wenn der echte Wert gleich ist oder nach 3 s).
- Ereignis-Liste `b.events`: keine Zeitleisten-Marke (nicht in `EVENT_KIND`).
- **Bündelung (`n`):** nicht nötig, eine Aktion trägt viele Ids. Der Client sendet pro Klick **eine** Aktion.
- **Server:** `game-room.ts` reicht `tac` über denselben Pfad durch (`rtEntry` ist die Whitelist, kein Server-Code für die Regel). Neu: Spam-Grenze nur für `tac`: höchstens 8 Aktionen je Sitz und Sekunde und höchstens 600 je Spiel (Zähler im Raum, Antwort `error bad`), damit `MAX_LOG 6000` nicht von Klickwut aufgefressen wird. Client drosselt zusätzlich auf eine Aktion je 150 ms.
- **Bot-Sitz:** `msg.as` (Mensch spielt den Bot-Sitz mit) funktioniert ohne Änderung, `team` kommt vom Server.

### 2.3 Verhalten je Modus × Einheitenart

Gemeinsame Hilfen (neue Datei `public/tactics.js`, Schnittstelle in Abschnitt 6):
- `tacOk(u)`: darf einen Modus haben (siehe Tabelle „Ausgenommen").
- `defenseLine(b, team)`: x-Wert der Verteidigungslinie. Mit Stadt: Team 0 `cityBox.x1 − 60`, Team 1 `cityBox.x0 + 60` (Rand der Stadt, 60 nach innen, damit niemand in der Hauswand steht; zerstörte Häuser ändern die Linie nicht, `cityBox` ist gecacht und zählt sie mit). **Ohne Stadt** (`createRt(..., {houses:false})` oder leere `b.city`): Mittellinie des Feldes, Team 0 `w/2 − 150`, Team 1 `w/2 + 150`.
- `tacDepth(u)`: Versatz nach vorn (Richtung Gegner) von der Linie: Infanterie und Reiter 0; leichte Fahrzeuge (`light`, Tigr, Technical, Narco, Panzerkarre) +150; Kampfpanzer (`kol`, `zar`, `shm`, `plz`, `lob`, `btr`, `pkr`, `apc`, `mini`) +350 („etwas davor", sie nehmen den Beschuss, schießen hinaus); Mastodon +300; Raketen-/Scud-Fahrzeuge (`bab`, `vol`, Mindestreichweite) **−300** (hinter der Linie).
- `tacPlan(b)`: alle 30 Ticks, je Team, je Tiefenklasse: Verteidiger nach (y, id) sortiert, Plätze entlang der Linie mit Abstand `clamp(0,9·H/n, 40, 140)` um den Mittelwert ihres y, bei Überlauf zweite Reihe 60 weiter hinten. Jeder Platz wird auf den nächsten begehbaren Punkt des Wegefelds der passenden Klasse gerückt (`cityFreeNear(b, cls, x, y)`, neu in `city.js`). Alles ohne `Math.random`, nur Id-Reihenfolge, damit beide Browser gleich rechnen.

**Standard (0):** nichts ändert sich. Jede neue Verzweigung beginnt mit `if (u.tac)`.

**Angriff (1)** (Ben-Entscheidung 1):
- `taker(u)` in `houses.js:51` liefert `false` für `u.tac === 1`: kein Einnehmen, kein Haus-Ziel, kein Zählen in der Zone. `houseGoal` und `circleGoal` laufen damit nicht.
- In `stepBattle` gilt `run = true` für Angriffs-Einheiten (wie Schmuggler/Boss): Ziel in Reichweite → `fire(...)` im Gehen, **dann weiter** in den Marschzweig. Nie stehen bleiben, nie dem Ziel nachlaufen: Marschrichtung ist das Gegnerende (`cityWay` in der Stadt, sonst gerade), `fast` (Marschtempo) bleibt auch nahe am Gegner.
- Rohrausrichtung: Waffen mit `u.al` (Panzer, Fahrzeuge) werden im Laufen mit `aim(u,e,dt)` auf das Ziel gedreht, Rumpf behält die Marschrichtung; Soldaten setzen `u.ga` wie `d.pass`.
- Keine Stadt-Blicke (`cityPace`, `lookRound`): Infanterie läuft ohne Umsehpausen durch die Stadt.
- `scrapStep` (Rebellen holen Schrott) aus, `campHold` aus.
- Ziel „Linie überqueren": die vorhandene Regel (`rtStep` ~`:944`, Zielstreifen `RT.zone`, verbraucht, Punkte nach Tier) zählt unverändert.

**Verteidigung (2)** (Ben-Entscheidung 2):
- Kein `houseGoal`. Die Einheit geht zu ihrem Platz (`u.tp`) an der Stadtlinie: erst wie Standard-Marsch (`fast`, in der Stadt `townFast`, Wege `cityWay`), die letzten ~200 mit `steer`/`detour` zum Platz. Dort steht sie, dreht sich zum Gegner (`turn` wie `supportStep`/`park`).
- Gegner in Reichweite: schießen und stehen (Standard-Code). Gegner nur in Sicht, nicht in Reichweite: **halten**, nicht anlaufen. Weiter als 250 vom Platz abgedrängt und nichts in Reichweite: zurück zum Platz.
- `tacPlan` läuft nur über Verteidiger, die nach Gegnerlage nichts ändern; **kein Zurückweichen** hinter die Linie, auch nicht wenn der Gegner schon in der Stadt steht (dann kämpfen sie in der Stadt weiter).
- Da Verteidiger keine Häuser suchen, nehmen sie keins ein, außer sie stehen dort 3 s allein (`taker` bleibt wahr).
- `scrapStep`: nur wenn das Wrack ≤ 300 vom Platz liegt.
- `campHold`: Verteidiger verlassen Lager (`campLeave`), `campMember` schließt `tac ≠ 0` aus.

**Einheitenarten (Zusammenfassung)**

| Art | Angriff | Verteidigung |
|---|---|---|
| Infanterie (alle Waffen, Reiter-Guerillero `gur`, Rekruten) | Läufer, schießt im Gehen, `u.ga` | Platz an der Linie, Tiefe 0; Scharfschütze/Heckenschütze ebenso (Tarnung `camoOf` bleibt) |
| Leichte Fahrzeuge (Technical, Tigr, Panzerkarre, BTR, APC) | Läufer; Technical `drive`/Drift bleibt; BTR-Seiten-MGs (`sideGuns`) feuern weiter | Tiefe +150; Technical ohne Drift-Ausfälle (steht) |
| Kampfpanzer, Zar, Planierpanzer, Lobster, Mastodon | Läufer mit `aim`; `houseShot` (Haus beschießen) nur ohne Ziel und nur Standard | Tiefe +350 / +300, „tanken", schießen hinaus; `houseShot` bleibt (nur bei Gegner hinter Haus) |
| Mosquito-Minigun (`mini`), Mastodon | Rumpf dreht langsam (`lay`): schießt nur, wenn ausgerichtet; kein Anhalten | +350, Anlauf `miniWarm` wie Standard |
| Raketen-/Scud-Wagen (`bab`, `vol`) | laufen zur Linie; `salvoStep`/`scudStep` halten sie beim Abfeuern ohnehin an (Regel der Waffe, nicht des Modus) | −300 hinter der Linie (Mindestreichweite 750) |
| Mobile Artillerie ohne Fahrwerk, Befestigungen (`mor`, `mg`, `mgx`, `pak`, Lager, Draht, Tunnel) | **kein Modus** | **kein Modus** |
| Hubschrauber (`hal`, `dro`, `vos`, `dhe`, Cobra) | `run` direkt zur gegnerischen Linie, schießt im Flug, überfliegt (wie Standard heute, aber kein Anhalten für Ziele) | kreisen über der Stadtfront: `bikePatrol` mit Linie `defenseLine` (Parameter statt `b.airLine`), greift Ziele in Reichweite an (Luftziele zuerst wie heute), bleibt auf der Bahn |
| Bomber (`bmb`) | **keine Wirkung**, Ablauf bleibt (`bomberStep`, `bomberHome`) | **keine Wirkung** (Ben 4) |
| Macheten-Biker (`bik`) | wie Standard (greift Infanterie an, überquert die Linie); nur Häuser entfallen (hat ohnehin keine) | Standard-Angriff nur auf Ziele ≤ 700 vor der Linie, sonst `bikePatrol` an der Stadtlinie |
| Narco-Pickup (`nar`) | `narRun` bleibt (Angriffsfahrt an Zielen vorbei, Besatzung schießt) | kein `narRun`, steht als leichtes Fahrzeug, Besatzung (`narGuns`) schießt |
| Sanitäts-/Radar-LKW (`support`) | **kein Modus**: `supportStep` folgt dem Heer, Heer sammelt sich an der Linie bzw. rennt vor | dito |
| Schmuggler, Erpresser | **kein Modus** (Auftrag: Durchbruch bzw. Haus) | **kein Modus** |
| Kartellboss, Wache, SUV (`bsv`), Versteck (`bun`) | **kein Modus** | **kein Modus** |
| Tunnelgräber (`grb`) | **kein Modus** (`tunnelPull`) | **kein Modus** |
| In Haus-Besatzung (`u.gar`), Dachstellung (`u.roof`), Anwesen (`u.est`) | **kein Modus** | **kein Modus** |
| Wrack, tot, `home`, `empty` (leeres Fahrzeug), `cons > 0` (im Bau) | übersprungen | übersprungen |
| Fliehende (`u.flee`) | Flucht geht vor, Modus bleibt gesetzt | dito |

„Kein Modus" = `tacOk` liefert falsch; die Aktion überspringt sie, die Leiste blendet sie aus der Zählung aus, kein Kopf-Symbol.

### 2.4 Bedienung
- **Klick** auf eine eigene Einheit: wählt sie (setzt `SEL` wie heute **und** `TSEL = {id}`); Klick auf Leeres oder Esc: `TSEL` leer. Klick auf Gegner: nur `SEL` (Statistik), keine Leiste.
- **Strg gedrückt + Linksziehen:** Auswahlrechteck (2D-Overlay auf `ov`-Canvas, dünner Rahmen in Spielerfarbe). Beim Loslassen: alle eigenen, ausgewählten-fähigen Einheiten, deren projizierter Mittelpunkt im Rechteck liegt (`R.projC`, Fog egal weil eigene). Mit Strg+Umschalt wird hinzugefügt. Kürzer als 6 px = normaler Klick.
- **Konflikte geprüft:** (a) Kamera-Ziehen: der `mousedown` (`game.js:782`) legt `pd` nur an, wenn Strg **nicht** gedrückt ist; sonst startet das Rechteck. (b) Spawn-Pfeil `AD`: `arrowHit` hat Vorrang, wie heute. (c) Platzieren (`PLACING`): Rechteck gesperrt. (d) Die bestehenden Tastatur-Handler brechen bei `ctrlKey` ab (`game.js:205`, `:494`), Strg allein stört nicht; Strg+A/C/F und `p` bleiben unberührt. (e) Rechtsklick/Drehen unverändert. (f) macOS: `metaKey` zählt wie Strg.
- **Leiste oben Mitte:** neue Zeile **unter** `#scorebox` (`top` = Unterkante der Punkteanzeige + 8 px, gleiche Breite, mittig), erscheint nur bei nicht leerer `TSEL` mit mindestens einer gültigen Einheit. Drei Knöpfe mit Symbol und Name: Standard · Angriff · Verteidigung; Zahl der gewählten Einheiten links („12").
- **Markierung:** Alle gewählten gleich → dieser Knopf voll hervorgehoben. **Gemischt:** kein Knopf voll hervorgehoben, jeder Knopf zeigt die Anzahl in seinem Modus (z. B. „Angriff 5", „Standard 7"), die größte Gruppe bekommt einen dünnen Rahmen. Klick setzt alle gültigen gewählten Einheiten auf diesen Modus, die Leiste bleibt offen.
- **Tasten:** `1` Standard, `2` Angriff, `3` Verteidigung, **nur** wenn Auswahl da und kein Eingabefeld (heute belegen `1`–`4` die Kameramodi, `game.js:205`; Konflikt: mit Auswahl haben die Ziffern Vorrang; sonst Kamera wie bisher). Vorschlag, in der Leiste als kleine Zahl sichtbar.
- **Abwahl:** gewählte Einheiten, die sterben, `home` werden oder den Modus verlieren (`tacOk`) fallen automatisch aus `TSEL`.
- **Touch:** Antippen wählt eine Einheit (`tap`). Mehrfachauswahl per Rechteck gibt es auf Touch nicht; stattdessen Knopf „Auswahl-Rahmen" in der Leiste bei Touch-Geräten (Ziehen mit einem Finger zieht dann ein Rechteck, Kamera mit zwei Fingern wie heute). Als **zweiter Schritt**, nicht im ersten Bau.
- **Zuschauer / Replay / Highlight:** keine Leiste (`SEAT === null`).

### 2.5 Symbole
- Neue Datei `public/tactic-icons.js` im Stil von `stat-icons.js` (16×16, eckige Verbindungen, Strich `currentColor`), nicht in `PATHS` eingemischt (Bens freigegebener Satz bleibt unangetastet), Funktion `tacIcon(mode, size)`:
  - Standard: Kreis mit Punkt (Fadenkreuz-Ruhe) `M8 14.5a6.5 6.5 0 1 0 0-13 …M8 9.2a1.2 1.2 0 1 0 0-2.4`.
  - Angriff: nach vorn gerichteter Doppelpfeil/Spitze `M3 12l5-9 5 9 M5.5 12.5L8 8l2.5 4.5` (zur Entwurfszeit mit Ben-Blatt prüfen).
  - Verteidigung: Schild (Form wie `armor`, kräftiger, mit Mittelstrich).
- **Kopf-Symbol:** im 2D-Overlay von `bars(L)` (`game.js:~735`), gezeichnet bei `R.projC(u.x,u.y, höhe)` etwas **über** dem Lebensbalken (Höhe `91`+, Luft `138`+; die Lebensbalken-Höhe als Konstante teilen), als Pfad (`Path2D` aus den SVG-Strings), hinterlegt mit dunklem Kreis (`rgba(6,12,18,.85)`), Ring in Teamfarbe, Größe `clamp(10, 5,5·z, 20)` px. Nur Modus ≠ 0, nur `u.team === ME` (Ben 3), Zuschauer/Replay: beide Seiten.
- **Zoom-Grenze:** an die vorhandene Fern-Stufe gekoppelt, damit es genau dann verschwindet, wenn die Grafik umschaltet. `render3d.js` bekommt einen kleinen Zugriff `R.isFar(id)` (liest `e.lod`/`e.farOn` der Einheit, die schon pro Bild berechnet werden). Symbol nur, wenn `!R.isFar(id)`. Fallback bei fehlender Einheits-Hülle: `R.cam.zs < 0,6` (Wert beim Bau am Bild ablesen).
- Ausgewählte Einheiten zeigen das Symbol auch in der Fern-Stufe (Einheit in der Auswahl wird ohnehin nie Fern-Stufe, siehe `st.sel` `:1326`).

### 2.6 Bot
Zunächst **nein**: `rt-bot.js` bleibt unverändert, alle Bot-Einheiten sind Standard. Folge: Messskripte setzen den Modus über `rtSchedule(b, team, {type:"tac",…})`. Spätere Stufe (nicht in diesem Plan): Bot setzt Verteidigung, wenn er bei Punkten vorn liegt.

## 3. Ausgenommen (`tacOk` falsch)
`UNITS[u.t].bld`, `immobile`, `camp`, `wire`, `tunnel`, `shelter`, `support`, `bomber`; `u.t === "bsv"`; Waffen `smug`, `extort`; Boss (`d.boss`), Wache (`u.esc !== undefined`); `u.t === "sol"` mit Waffe `grb` (Tunnelgräber, bei Bau gegenprüfen: Waffenschlüssel in `WEAPONS`); `u.gar`, `u.roof`, `u.est`; `u.cons > 0`; `u.empty`. Eine einzige Funktion, Tests prüfen sie je Typ aus `UNITS` und `WEAPONS`.

## 4. Bau-Pakete (Schnittstelle vorab festgelegt, keine gemeinsamen Dateien)

**Schnittstelle (gilt für alle):**
- Feld `u.tac` (0/1/2), fehlend = 0.
- Aktion `{ type: "tac", ids: number[], mode: 0|1|2 }`.
- `public/tactics.js` (neu, Besitzer P0): `export const TAC = { STD: 0, ATT: 1, DEF: 2 }`, `tacOk(u)`, `tacOf(u)` (= `u.tac|0`), `defenseLine(b, team)`, `tacDepth(u)`.
- Testhaken: `window.hexfront.tac(ids, mode)` (sendet die Aktion), `window.hexfront.tacSel()` (Liste der Ids in `TSEL`), `window.hexfront.tacOf(id)` (Modus der Einheit). Rein Sim-seitig: `rtSchedule(b, team, {type:"tac",ids,mode})`.

| Paket | Inhalt | Dateien (nur diese) | Wer |
|---|---|---|---|
| **P0 Vorarbeit** (Hauptlinie, ca. 15 min, zuerst) | `tactics.js`, Aktion in `rtValid`/`rtEntry`/`applyOne`, `rtPreview`-Schutz `pv`, Server-Spam-Grenze, Test der Aktion | `public/tactics.js`, `public/rt.js`, `src/game-room.ts`, `test/tactics-action.test.ts` | Hauptlinie |
| **A Regeln** | Angriff/Verteidigung in `stepBattle`, `taker`, `tacPlan`, `cityFreeNear`, Luft-Patrouille mit Linie als Parameter, Lager/Schrott-Ausnahmen, Tests, Messskript | `public/sim.js`, `public/houses.js`, `public/city.js`, `test/tactics-sim.test.ts`, `tools/tactics-measure.mjs` | Sonnet/medium |
| **B Bedienung** | `TSEL`, Klick-Auswahl, Strg-Rechteck, Leiste, Ziffern-Tasten, `TACPEND`, Kopf-Symbole, Icons, `R.isFar` | `public/game.js`, `public/render3d.js` (nur `isFar`), `public/tactic-bar.js` (neu), `public/tactic-bar.css` (neu), `public/tactic-icons.js` (neu), `public/index.html` (nur ein `<link>`), `test/tactics-ui.test.ts` | Sonnet/medium |

Danach (Hauptlinie): `changes.json`/Changelog (`CLAUDE.md`-Regeln), VERSION, `CLAUDE.md`-Abschnitt „Taktik-Modi", Gesamttests, eine Abnahme im echten Spiel. A und B lesen sich nur über die Schnittstelle; A baut ohne Oberfläche, B ohne Regeln (B testet mit Testhaken und den Regeln aus P0, die `u.tac` setzen).

## 5. Prüfung

1. **Zahlen/Tests (billig, zuerst):** `npx vitest run test/tactics-action.test.ts test/tactics-sim.test.ts test/tactics-ui.test.ts`, danach Vollsuite einmal je Meilenstein (668 Tests, ca. 31 s).
   - Aktion: fremde/tote Einheiten übersprungen, ungültiger Modus abgelehnt, Vorschau ändert `u.tac` nicht, `structuredClone` erhält `tac`, Replay zweimal gleich.
   - Sim je Modus (`createRt(seed, { houses: false })` und mit Stadt): Standard unverändert (Spielstand-Hash identisch zu vorher, wenn nie `tac` gesetzt); Angriff: Soldat läuft an Haus vorbei ohne Einnahme (`b.hz.own`), schießt im Laufen (Schusszähler bei Bewegung > 0), überquert die Linie (Punkte `b.town` steigen); Verteidigung: erreicht Platz ± 60 und bleibt, Panzer steht 350 weiter vorn als Infanterie, verteilt sich (paarweise Abstände ≥ 40), bleibt bei Gegner außer Reichweite stehen; Stadt ohne Häuser/ohne Stadt: Rückfalllinie; Hubschrauber kreist (x bleibt in Bahn), Bomber unverändert, Sanitäts-LKW/Schmuggler/Boss ignorieren den Modus.
   - Determinismus: `test/grid.test.ts` (Raster an/aus gleich) mit einem Spiel, in dem Einheiten Modi wechseln; zwei Läufe gleicher Seed + Log gleicher Hash.
2. **Messskript** `tools/tactics-measure.mjs` (Bot gegen Bot, kopflos, 20 Seeds, 6 Minuten Spielzeit je Lauf, über `rtSchedule` setzt eine Seite alle Einheiten auf Verteidigung bzw. Angriff): (a) Verteidigung: Anteil der Zeit, in der Verteidiger (Infanterie) ≤ 120 von ihrem Platz stehen, Soll ≥ 70 %; Panzer-Abstand zur Linie; (b) Angriff: Anzahl Durchbrüche und Verluste gegen Standard; (c) Stillstände (> 10 s ohne Bewegung weit vom Platz = Hängenbleiber), Soll 0; (d) Laufzeit je Tick nicht schlechter als +5 % (`city-cpu.mjs` als Vorbild). Befehl und Zahlen in dieses Paket schreiben.
3. **Isolierte Ansicht / Bilder (sparsam, fest 1600×900):** 3 Standbilder: Auswahlrechteck mit Leiste (gemischte Auswahl), Kopf-Symbole bei Nähe, dieselbe Szene weit herausgezoomt (Symbole weg). Ein Blatt, Referenz = Entwurf der Leiste/Symbole. Ein Lauf im echten Spiel am Ende.
4. Rundenlimit nach `pruefung-effizient.md`: höchstens 3 Runden je Paket.

## 6. Risiken
- Verteidigungsplätze in der Stadt: Plätze müssen im Wegefeld liegen, sonst Hängenbleiber. Absicherung `cityFreeNear` plus Messung (c).
- Schießen im Laufen: Fahrzeuge feuern nur bei `u.al`; `aim` im Laufweg gehört in Paket A und wird mit Schusszähler getestet. Modellseitig kann der Turm nicht passen (nur Optik).
- `rtPreview` (flache Kopie) ist die einzige Stelle, an der ein direktes Setzen von `u.tac` den Spielstand verfälscht: durch `pv` ausgeschlossen, Test vorhanden.
- Ziffern `1`–`4` sind Kameramodi: Vorrang nur bei Auswahl.
- Fremdes Verhalten (Sicht, Lager, `campPlan`, `garrisonPlan`) liest `tac` nicht außer `campMember`/`taker`; Änderung dort klein halten.

## 7. Offene Fragen an Ben (höchstens 2)

1. **Tempo im Angriff.** Heute laufen Einheiten fern vom Feind schneller (`MARCH_ADD`, +115) und bremsen kurz vor Reichweite. Beispiel: Ein Sturmsoldat im Angriff läuft mit dem schnellen Marschtempo auch mitten durchs MG-Feuer. **Empfehlung:** ja, schnelles Tempo bleibt (das ist der Reiz des Durchbruchs); wir messen im Bot-Spiel, ob Angriff dadurch zu stark wird, und nehmen den Zuschlag sonst auf halb zurück.
2. **Verteidiger und Gegner in Sicht, aber außer Reichweite.** Beispiel: Ein Hoodlum (Reichweite 500) an der Linie sieht einen Gegner bei 700. **Empfehlung:** halten und warten (kein Herausrücken), so bleibt die Linie geschlossen; die Gegenseite muss herankommen. Alternative wäre bis 150 vor die Linie vorzurücken.

## 8. Kosten (Schätzung, keine Messung; Vergleich aus `pruefung-effizient.md`: 690–1033 s und 149–238 k Token je Agentenlauf)

- P0: Hauptlinie ca. 15 min.
- A: ca. 1000–1300 s, 200–260 k Token (größtes Paket, Sim + Messskript).
- B: ca. 700–900 s, 150–200 k Token.
- A und B laufen parallel; Abnahme und Changelog durch die Hauptlinie danach. Tatsächliche Laufzeiten und Token je Lauf hier eintragen, wenn gebaut.

## Stand
Plan geschrieben 21.12.2026. Nichts gebaut, nichts committet.

Geprüft gegen: Code in `origin/staging` 21278bb (rt.js, sim.js, houses.js, city.js, game.js, render3d.js, stat-icons.js, rt-bot.js, game-room.ts, console.css, CLAUDE.md) · Offen: 2 Fragen aus Abschnitt 7; Zeilennummern der Bewegungsschleife in `sim.js` ungefähr (beim Bau nachmessen); Waffenschlüssel des Tunnelgräbers; Symbolform Angriff mit Ben abstimmen.

## Paket A: gebaut (Branch `orch/tactics-a`, 21.12.2026)

**Stand:** Regeln in `sim.js` (Funktionen `tacSlot`, `tacDefend`, `tacAirDef`, `tacRunFire`, `tacShoot`, Konstanten `TACT`, `TAC_*`; Einsprung in `stepBattle` über `const tm`), `houses.js` (`taker` ist für Angriff falsch), `city.js` (`cityFreeNear`), Tests `test/tactics-sim.test.ts` (16 Tests), Messskript `tools/tactics-measure.mjs`. Standard unverändert (siehe Messung). Nicht angefasst: `game.js`, `render3d.js`, `rt.js`, UI, VERSION, changelog.

**Verhalten (wie gebaut):**
- Angriff: `taker` falsch (kein Haus-Ziel, kein Einnehmen); `run` wie beim Schmuggler: Ziel in Reichweite → Schuss im Gehen (`tacRunFire`), dann weiter in den Marschzweig; kein Stehen, kein Nachlaufen. Mit Gegner in Reichweite nur Grundtempo (`fs`/`tf`), sonst Marschtempo. Keine `cityPace`/`lookRound`. Fahrzeuge richten das Rohr per `aim`, Mastodon/Mosquito schwenken das Geschütz im Bogen (`lay` ohne Rumpfdrehung) und feuern, wenn es passt. Luft: gerade zur Linie, schießt im Flug. Kein Schrottsammeln, kein Lager (`campMember` falsch bei `u.tac`), `houseShot` nur ohne Modus.
- Verteidigung: Platz `u.tp` (Gitter 80 entlang der Linie, nächster freier Platz, zweite Reihe 60 weiter hinten, Tiefe `tacDepth`, `cityFreeNear` rückt auf begehbaren Punkt); Anmarsch wie Standard über `cityWay`, die letzten 120 gerade. Gegner in Reichweite: Standard-Kampf (stehen, schießen). Gegner in Sicht, außer Reichweite: am Platz halten (kein Vorrücken). Luft und Biker: `bikePatrol` mit Linie `defenseLine` (neuer Parameter `lx`); Biker greift nur Ziele ≤ 700 vor der Linie an (`bikeCharge`), schießende Luft bleibt auf der Bahn. Narco: kein `narRun` (steht, Besatzung schießt). Technical: kein Drift, hält `u.v` aktuell.
- Unverändert: Bomber, Support, Schmuggler, Erpresser, Boss, Wache, Artillerie/Befestigungen, Tunnelgräber (`tacOk` falsch → `tm` = 0).

**Abweichungen/Lücken (ehrlich):** (1) Verteidiger sammeln keinen Schrott (Plan: nur wenn Wrack ≤ 300 vom Platz). (2) Technical im Angriff driftet nicht (Plan: Drift bleibt; doppelte Bewegung vermieden). (3) Garnison: `house-up.js` (`canJoin`) gehört nicht zu Paket A; ein Modus-Soldat könnte in eine Besatzung gehen, dann ignoriert `tacOk` den Modus. (4) Soldaten setzen im Angriff kein `u.ga` (Wirkung im Modell unbekannt). (5) Sonderfall-Budget `spezialfall-budget` bleibt bei 139 (Einheitentabellen `TAC_TURRET/LAY/WARM` statt `u.t ===`).

**Messung** (Befehle; Ausgabe auf Seed 1, 10 800–12 000 Ticks):
- Standard gleich: `node tools/tactics-measure.mjs hash` auf Branch und `node tools/tactics-measure.mjs hash --root <Worktree von orch/tactics-p0>`: beide `b7343944668551b0 / ea589fd7cdcfefca / 450773e9e4821009` (drei Partien à 7200 Ticks, Einheiten, Treffer, Punkte). Dazu `test/tactics-sim.test.ts` (fester Hash `dcb0d1b44345c901`, am p0-Stand gemessen).
- (a) `node tools/tactics-measure.mjs defend --seeds 1 --ticks 12000` (Team 1 hält die Stadt allein, Gegner kommt ab Tick 7200): Infanterie innerhalb ±150 der Linie, ruhige Phase 100 % (Standard 9 %), im Kampf 89 % (Standard 0 %); Panzer vor der Linie im Mittel +260 / +326 (Standard −828), 98 % davor; Hänger 0 (Standard 0).
- (b) `node tools/tactics-measure.mjs attack --seeds 1 --ticks 10800`: gleich starke Heere: Angriff 0 Durchbrüche, Standard 1, Angriff 14 Verluste mehr; 3:1 Überlegenheit: erster Durchbruch nach 106 s statt 152 s, aber 27 statt 51 Durchbrüche und 17 statt 3 Verluste, 0 statt 96 Häuser (Punkte 970 statt 1821). Der Angriff ist schneller an der Linie, aber nicht stärker; ob das gewollt ist, entscheidet Ben beim Spielen.
- Tests: `npx vitest run` 725 grün + 1 Lastausfall (`vehicle-lookahead`, einzeln grün).
- Kosten: Hauptlauf ca. 1 h; Kosten Tokens nicht gemessen. Gemessen nur Seed 1 (Seeds ändern die Heere hier kaum).

## Paket B gebaut (Bedienung, 21.12.2026, Branch `orch/tactics-b`)

- Neu: `public/tactic-bar.js` (Tastenlogik, Leistenzustände, Rechteck-Auswahl, Kopf-Symbole als Sprite-Kopien auf dem 2D-Overlay), `tactic-bar.css`, `tactic-icons.js`; Einbindung in `game.js` (`TSEL`, `TACPEND`, `TNP`, Strg+Ziehen, Tasten 1/2/3), `render3d.js` (`R.isFar(u)`), `index.html`; Test `test/tactics-ui.test.ts`.
- Entfallen: die Kamera-Modus-Hotkeys 1–4 samt Ziffern in den Knopf-Beschriftungen. Die Kauf-Hotkeys (`HOTKEY`) waren im Basisstand schon seit 19.12.2026 weg.
- Die Leiste heißt `#tmbar` (nicht `#tacbar`: das ist schon das Taktik-Menü der Schläge in `fortbar.js`).
- Kopf-Symbole (Korrektur 21.12.): nicht an die Fern-Stufe gekoppelt, sondern an den Kamera-Zoom (`ZHEAD` 0,9 in `game.js`; Startansicht = 1): sichtbar ab der Startansicht, weg beim Herauszoomen darunter. `R.isFar` entfällt.
- Messung Kopf-Symbole: 150 Symbole, 0,15–0,16 ms je Bild einschließlich Auslesen (Skript im Session-Scratchpad), Spiel-FPS mit und ohne Symbole beide 60 (Bildschirmgrenze).
- Laufzeit Paket B: siehe Abgabebericht der Sitzung.
- Strg+A (Ben 21.12.2026): wählt alle eigenen lebenden Einheiten auf dem Feld (`selectAll`, dieselbe Menge wie Strg+Rechteck über das ganze Feld); Leiste zeigt "Auswahl: n" mit Anzahlen je Modus. Browser-Standard unterdrückt, nur bei laufendem Match und ohne Eingabefeld-Fokus. Test in `test/tactics-ui.test.ts`.
