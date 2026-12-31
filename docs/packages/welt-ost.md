# Paket: Neue Welt „Ost“ (post-sowjetische Geisterstadt)

**Stufe:** groß (anderes Spielfeld, neuer Stil für alles). Braucht das Ja von Bene **und** Ben vor dem Bau im Spiel; bis dahin nur die Stilprobe (`/ost-lab.html`, kein Teil des Spiels).

**Wunsch (Bene 30.12.2026):** Der Stil des Spiels wird von Grund auf neu: Osteuropa nach der Sowjetzeit, rau, angespannt, leicht unheimlich. Wohngebiete und öffentliche Gebäude, früher bewohnt, jetzt Geisterstadt. Maßstäblich, glaubwürdig, abwechslungsreich. Dazu Rauch, Dunst und Explosionen mit echtem Volumen.

## Entscheidungen von Bene
- **Jahreszeit:** Spätherbst. Nasser Asphalt, Schlamm, Pfützen, braunes Laub, kahle Bäume, Dunst.
- **Größe:** doppelt so lang wie „Außenposten“, etwa 1,9 km × 470 m (64.000 × 16.000 Einheiten bei 34 Einheiten je Meter). Tagebau, Felder und Fabriken sind Kampfgebiet.
- **Einheiten:** bleiben zunächst; verbessert wird später, was neben der Welt abfällt.

## Gestaltungsregeln
- **Palette:** Betongrau, schmutziges Ocker und Putzgelb, Rostrot, fahles Türkis und Blau als seltene Farbtupfer (Balkone, Kacheln, Kioske), dunkles Nassbraun am Boden. Nichts Gesättigtes außer wenigen Warnfarben.
- **Maßstab:** alles in Metern gebaut. Fünfgeschosser 12 × 70 m, Neungeschosser 12 × 110 m, Punkthochhaus 16 Etagen; Höfe 30 bis 45 m zwischen den Zeilen, Straßen 7 m mit Gehweg, Magistrale 14 m.
- **Funktion bestimmt Umfeld:** Kaufhalle mit Parkplatz und Laderampe, Krankenhaus mit Vorfahrt, Nebengebäuden und Zaun, Schule mit Sportplatz, Kino am Platz, Garagenhöfe, Heizwerk mit Schornstein, Fernwärmerohre, Trafohäuschen, Haltestellen, Betonzäune.
- **Abwechslung:** jede Bauserie hat eigene Längen, Höhen, Balkonarten, Farben, Schäden; kein Haus zweimal gleich nebeneinander.
- **Geisterstadt:** keine Menschen, verlassene Autos, vernagelte und dunkle Fenster, Ruß, Risse, Müll, verwilderte Höfe.

## Aufbau der Karte (von West nach Ost, punktsymmetrisch)
Basis im Industriegebiet → Garagen und Kleingärten → Plattenbauviertel (Mikrorajon) → Zentrum mit Platz, Kino, Kaufhaus, Krankenhaus → zweites Wohnviertel → Felder und Tagebaukante / Munitionsfabrik → Basis.

## Technik
- Neue Karte als Daten (`public/maps/…`, Format des Karten-Editors) und neuer Stil neben `outpost` (`map-theme.js`), wählbar in der Kartenwahl, zuerst nur auf dem Testsystem.
- Gebäude mit Fototexturen (Poly Haven, CC0) statt Flächenfarben; Boden wie der Texturpinsel (`ground-paint.js`), dazu Nässe und Spuren.
- **Boden reagiert:** Reifen-, Ketten- und Fußspuren, Einschlagkrater mit Ruß und Schlammspritzern, Pfützen.
- **Volumen-Effekte:** beleuchteter Rauch, Bodendunst, Explosionen aus Feuerball, Rauchpilz, Staubwalze und Trümmern. Aus im Performance-Modus.

## Folgen für die Regeln (offen, vor dem Bau zu klären)
1. **Spieldauer:** Im neuen Classic läuft keine Einheit ab (`sitLife` gibt dort unendlich), die Länge ist also spielbar. Ein Trupp braucht bei 180 Einheiten/s rund 3 Minuten bis zur Mitte.
2. **Grenzen:** erledigt für die Regeln (`otherMap` in `rt.js` und `MAP_LIMIT` in `game-room.ts` nehmen 64.000); der Bot kennt die Länge noch nicht.
3. **Maßstab der Anzeige:** erledigt. Seit V769 zeigt das Spiel 34 Einheiten als 1 m, genau der Maßstab dieser Karte; seit V770 reichen alle Waffen dreimal so weit (Sturmsoldat 65 m).
4. **Außenposten** (Ben) und die Wüste: ersetzen erst, wenn beide zustimmen.

## Hausmechaniken (Pflicht für jedes neue Gebäude, Bene 30.12.2026)
Die Karte funktioniert wie jede andere. Jedes neue Gebäude ist ein Haus der Partie und trägt alles, was Häuser heute tragen:
- **Einnehmen und Punkte:** Grundriss, Stockwerke und Zone kommen aus den Kartendaten; Bereich (`HOUSE.zone`), Wert (`houseValue`: klein 1, groß 2, Industrie 3) und Zielpunktzahl rechnen unverändert.
- **Schutzgeld:** Jede Hausart meldet ihre Haustür (`noteDoor`), damit der Erpresser anklopft; Vorbau und Treppe dürfen den Weg dorthin nicht versperren (`racket-way.js`).
- **Dach:** `topBox` liefert die nutzbare Dachfläche für Dachstellungen, Besatzung, Boss-Versteck, Flagge, Banner und Krone. Häuser mit Satteldach nennen eine eigene Fläche (`c.top`) oder bekommen einen flachen Aufbau.
- **Zustände:** Bunker-Ausbau, Einsturz mit Trümmerhaufen und Flagge, Umkippen in der Druckwelle, Einnahme-Rand und Ladekreis, Bonushäuser (Krankenhaus, Markthalle) mit Rädchen.
- **Sicht und Höhe:** gezeichnete Höhe und Sichtsperre (`houseTop`) passen zusammen; Fern-Modell und Sparmodus wie bei jedem Stil.
Geprüft wird das in Etappe 3 mit einem Test je Hausart (Tür gemeldet, Dachfläche innerhalb des Grundrisses) und im lokalen Spiel mit Erpresser, Dachstellung und Boss.

## Karte „Vostokgorod“, Basen und einnehmbare Gebäude (Bene 30.12.2026)

- **Name und Auswahl:** Ist alles fertig, wird die Karte als „Vostokgorod“ gespeichert und steht dem Spieler zur Auswahl. Offen: Bisher würfelt das Spiel das Karten-Thema aus allen verfügbaren (`map-theme.js`); eine wählbare Karte braucht eine Kartenwahl vor der Partie.
- **Basen:** Jede Seite hat wie bisher ihre Basis am eigenen Ende, mit Hinterhöfen, Flugplatz und Startstellungen. Die Stilprobe hat noch keine Basen und keine Regeln; sie zeigt nur das Aussehen.
- **Wohnhaus:** Einnehmen dauert 20 s (heute `HOUSE.secs` 3 s; 20 s gelten bisher nur für Krankenhaus und Basarhalle über `BOON.secs`).
- **Fabrik:** einnehmbar, Einnehmen dauert 60 s. Wer sie hält, zahlt für Fahrzeuge 10 % weniger. Bau wie die beiden Bonushäuser (`plaza.js`: `bonusHouses`, `boonStep`, Rädchen in `post-mark.js`).
- **Krankenhaus und Basarhalle** gibt es im Spiel schon (heilt 1 Leben je Sekunde, alle Einheiten 10 % billiger, je 20 s). In der neuen Welt werden sie eigene Anlagen mit Vorplatz, Zufahrt und Nebengebäuden.

Entschieden (Bene 30.12.2026):

- 20 s je Wohnhaus und die einnehmbare Fabrik gelten **nur auf Vostokgorod**. Die heutige Karte des neuen Classic bleibt, wie sie ist. Die Werte hängen also an der Karte (Tabelle je Karte), nicht an `HOUSE.secs`.

Von der KI gewählt, solange Bene nichts anderes sagt:

- Als Fahrzeug zählt bei der Fabrik jede Einheitenkarte, die am Boden fährt; Hubschrauber, Flugzeuge und Befestigungen nicht.
- Fabrik und Kaufhaus wirken nacheinander: ein Fahrzeug kostet dann 81 % (0,9 × 0,9), auf ganze Tausender gerundet.
## Stand im Spiel (lokal, 30.12.2026)

Bene 30.12.2026: Die erste Fassung (162 Kästen im Wüstenstil) war falsch. **Die Karte ist exakt die Stilprobe**: Stil, Zahl der Gebäude, alles. Sie ist die neue Standarderfahrung auf Vostokgorod, ein Port in eine neue Ära des Spiels; bei Fragen zu einer Mechanik Bene fragen.

- **Eine Quelle:** `public/ost/plan.js` (37 Gebäude, 3 Brücken und der Fluss als reine Daten). Daraus baut die Stilprobe (`ost/district.js`) und die Karte (`public/maps/vostokgorod.js`: je Gebäude ein einnehmbares Haus, die Schule aus fünf Rechtecken).
- **Maßstab:** 34 Feldeinheiten je Meter (eine Figur 2 m). Feld 40.800 × 22.100 = 1.200 m × 650 m: das Viertel (860 m) und je 170 m Anmarsch (bis 30.12. mittags 1.000 × 500 m). In der Kartenwahl nur auf dem Testsystem (`test: true`).
- **Bild:** `public/ost-world.js` zeichnet Boden, Straßen, Bäume, Autos und jedes Haus mit dem Code der Stilprobe; `render3d.js` (`LOOKS.ost`, `drawOst`) nimmt Licht, Himmel, Dunst, Kontaktschatten, Filmkurve und Korn aus `ost/post.js`. Aus großer Höhe wird der Dunst dünner (`OST.clear`). Um das Viertel liegt 260 m Brachland (`OST.apron`), erst dahinter die Äcker. Im Performance-Modus läuft das alte Bild ohne diese Luft.
- **Regeln:** Wohnhaus 1 Punkt je 20 s, alle Gebäude 20 s Einnahmezeit, nur die Fabrik 60 s, Punktelimit 1.000. Die Gebäude ohne Bewohner bringen keine Punkte, sondern einen Bonus (siehe unten).
- **Basen (Bene: weiter raus, wesentlich größer, an der Zufahrtsstraße):** `MAP.base = { s: 5, out: 500, dy, end }`. Die Basen werden wie bisher gebaut, aber fünffach vergrößert, 15 m hinter das Feldende und auf die Allee gerückt (`FBASE`, `baseField` in `field-view.js`, `rebuildBases` in `render3d.js`); Klicks treffen sie dort (`setSiteFit`, `behind` in `rt.js`). Geparkte Fahrzeuge und Figuren behalten ihre Größe. Neue Einheiten erscheinen auf der Allee (`MAP.spawnY`) und laufen in das Viertel.
- **Wind:** Stämme, Zweige und Laub bewegen sich leicht (`sway`, `windTick` in `ost/trees.js`), in der Stilprobe und in der Partie.
- **Zoom:** Auf einem längeren Feld darf die Kamera entsprechend näher heran (`zMax` in `render3d.js`).
- **Hausmechaniken am neuen Haus:** Tür für das Klopfen der Schutzgelderpresser am Hauseingang jedes Wohnhauses und der Schule (`C.doors` in `ost/build.js`, `doorOf`/`setDoor` in `ost-world.js`; Laden, Kesselhaus, Garagen und Trafohäuser haben keine, dort bleibt der Mann stehen). Flagge auf dem echten Dach, dreifach so groß (`ROOF` in `ost/plan.js`, `roofZ`, `big` in `city3d.js`), Einnahme-Ring und Krone darüber. Einsturz Geschoss für Geschoss auch für Häuser aus mehreren Netzen (`beginAll` in `house-fall.js`, `userData.fallAll`).
- **Wolken mit Volumen in der Partie:** `ost/volume.js` rechnet in Metern, `uOrg`/`uUnit` sagen, wo und wie groß die Meter im gezeichneten Bild sind; der Dunst davor ist dieselbe Formel wie in `ost/post.js`. `createOstFx` in `ost-world.js` hängt sie an die Ereignisse der Partie (`R.ostEvents`): Explosionen nach der Tabelle `BLAST` (Granate 0,3 bis K2-Volga 1,6), Brandfleck und aufgewühlte Erde im Boden, Rauchsäule über einem zerstörten Fahrzeug, Staubwolke eines einstürzenden Hauses, dazu der stehende Dunst und das brennende Wrack der Stilprobe. Höchstens 8 Explosionen, 4 Rauchsäulen und 6 Staubwolken zugleich (`CLOUDS`). Nicht im Performance-Modus. Größen von der KI gewählt.
- **Noch nicht gebaut oder nicht geprüft:** das Klopfen selbst im Bild (nur die Türen sind geprüft), Dachstellungen auf den neuen Dächern, der Schutthaufen im Stil der Stilprobe (noch der sandfarbene der Wüste), Fahr- und Fußspuren der Einheiten im Boden, die alten gemalten Explosionsteilchen laufen noch mit, Minikarte, Bot.

## Fluss, Krankenhaus, Fabrik, Boni (Bene 30.12.2026, lokal gebaut)

- **Fluss** (`ost/river.js`, `RIVER`/`BRIDGES` in `ost/plan.js`): fließt in der Mitte von Nord nach Süd, gepflasterte Böschungen, Uferwege. Drei Übergänge: Steinbrücke der Allee, Fachwerkbrücke, Balkenbrücke im Norden. Für die Regeln ist Wasser ein flaches Hindernis (`riverRects` in `maps/vostokgorod.js`, Einträge mit `water`): Bodeneinheiten gehen nur über die Brücken, Schüsse, Sicht und Lufteinheiten gehen darüber.
- **Krankenhaus** mit Zaun, Tor und Pförtnerhaus, Vorfahrt, Notaufnahme, Zelten, Sauerstofftanks und Hubschrauberlandeplatz; **Fabrik** mit Werkhof, Kränen, Silos, Wasserturm und Gleis.
- **Boden** mit leichten Unebenheiten, nur im Bild: Die Regeln rechnen weiter flach.
- **Boni** stehen in einer Tabelle (`public/boons.js`), die Karte nennt am Gebäude nur den Schlüssel (`boon`). Von Bene: Fabrik 60 s, Fahrzeuge −10 %. Wie auf der alten Karte: Krankenhaus +1 HP/s, Kaufhaus alle Einheiten −10 %. **Von der KI vorgeschlagen, von Bene bestätigt (30.12.2026):** Kesselhaus +2 Öl/s, Schule +10 % Commander-XP, jede Garagenreihe +50 $/s (4), jedes Trafohaus +100 $/s (2).

Folgen (Checkliste `docs/regeln/neue-mechanik.md`):
1. **Lebenszyklus:** Der Bonus gilt, solange die Seite das Haus hält, und endet im selben Zehntel einer Sekunde mit dem Verlust. Ein eingestürztes Haus bleibt Ziel und behält seinen Bonus, wie bisher Krankenhaus und Basarhalle.
2. **Beteiligte:** Einnehmen darf, wer Häuser einnehmen darf. Heilung für alle eigenen Einheiten auf dem Feld, nicht für Befestigungen.
3. **Wechselwirkungen:** Rabatte liegen an derselben Stelle wie der Modus-Rabatt, also stimmen Karte, Rückgabe und Bot. Geld und Öl laufen durch die Einnahmen-Anzeige und ruhen, solange eine Lagekarte sie sperrt.
4. **Stapelung:** Gleiche Gebäude addieren sich (höchstens 400 $/s). Fabrik × Kaufhaus = 19 % auf Fahrzeuge, danach Forschung und Fraktion wie bisher.
5. **Einfachheit:** „Wer das Gebäude hält, bekommt seinen Bonus.“
6. **Sinnprobe:** keine Fraktionsregel, jede Seite kann jedes Gebäude halten.
7. **Spannweite:** nicht gemessen (Bene spielt selbst); Boden 0, Decke alle Boni zusammen.
8. **Abschlussfeld:** Einheiten im Wasser oder ohne Weg über den Fluss, Bonus bleibt nach dem Verlust, Bonus beim Gegner: alle drei in `test/map-vostokgorod.test.ts`.

## Etappen
1. Stilprobe: ein Wohnviertel, Boden, Effekte (diese Etappe).
2. Bausatz aller Gebäudearten und Kleinteile, Karte als Daten, Test.
3. Stil im Spiel hinter Schalter (Testsystem), Bodenreaktion und Effekte an die echten Ereignisse.
4. Regelfragen 1 bis 3, Bot, Messung; danach Abnahme durch beide.

- 31.12.2026: Abstand Basis zu ersten Häusern halbiert (APPROACH 20); Look (ost/look.js), Laub, Graffiti und Pfeil über eigenen Einheiten lokal gebaut, noch nicht gepusht.
- 31.12.2026: je Seite ein Funkmast an der Hauptstraße (Einnehmen 60 s, deckt die eigene Stadthälfte auf).
