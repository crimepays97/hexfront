# Operation  (Datei: docs/features/operation.md)

**Verworfen (Bene, 30.12.2026):** Der Modus ist aus dem Spiel entfernt. Dieses Blatt bleibt nur als Notiz, der letzte Stand mit dem Modus ist V775.

Stufe: Groß. Seit 25.12.2026 (Bene), Testfassung gegen den Bot. Hinter einem Schalter: Die Karte im Fenster „Spielmodus wählen“ erscheint nur, wenn `/api/me` `cheats` meldet, also nie auf live.

## Zweck
Ein Modus mit Runden auf einer großen Karte: planen, zusehen, einmal eingreifen. Alles läuft auf eine große Schlacht am Ende zu.

## Ablauf
1. Fraktion für sich und den Bot wählen. Der Spieler steht im Westen.
2. **Planung** (90 s, danach 45 s, vor dem Finale 60 s; „Bereit“ startet früher): Einheiten für die Trupps A, B und C kaufen, je Trupp ein Ziel und einen Startplatz wählen. Die Welt steht still.
3. **Runde** (150 s, Finale 240 s): Die Trupps gehen von selbst zu ihrem Ziel und kämpfen unterwegs. Eingreifen: jeden Trupp beliebig oft halten und weitergehen lassen, einmal je Runde einen Trupp umlenken, ein Taktikschlag.
4. **Abrechnung:** wer das Rundenziel länger gehalten hat, Verluste, Reserven. Danach die nächste Planung.
5. Rundenziele: Basarinsel, Werftinsel, Nordbrücke, Südbrücke, dann das Primärziel: die Zitadelle auf der Insel in der Mitte.

Überlebende bleiben stehen, wo sie sind. **Einheiten haben hier kein Ablaufdatum** (in den anderen Modi 140 s).

Kriegsnebel: Gegner sieht man nur, wo eigene Einheiten sie sehen. Käufe, Truppverteilung und Ziele sind geheim. Für beide sichtbar: Rundenziel, Besitzer der Gebäude, Reserven, Lieblingsziele beider Fraktionen. Im Finale fällt der Nebel. Der Bot hat dieselben Grenzen und plant, bevor der Spieler etwas getan hat.

**Wege:** Die Trupps nehmen die Straßen, nicht die Luftlinie (`COST` in `op-path.js`: Straße 10, Straßenrand 13, Feldweg und Pflaster 18, offenes Land 36). Gemessen brauchen Fußtruppen 34 bis 49 s zu einem Rundenziel.

## Anzeige
Bilder statt Sätze: Jedes Schlüsselgebäude hat ein Action-Bild seines Nutzens (`public/img/op/<key>.webp`, gerendert mit `show-new.mjs … public/img/op opHospital,…`, Szenen in `hero-defs10.js`). Wem ein Gebäude gehört, zeigen Färbung des Hauses, Wimpel an der Marke und die Leiste im Kopf (meine, frei, Gegner; Klick fliegt hin). Rechts stehen die Boni dieser bzw. der nächsten Runde als Bildkarten, in der Abrechnung die eigenen groß, die des Gegners klein. Daraufzeigen zeigt Name, Halter, Einnahmezeit und Bonus. Trupp A, B oder C wählen (Taste 1 bis 3, Kasten, Marke) zentriert die Kamera. Klick auf eine Einheit zeigt dasselbe Fenster wie im Classic-Modus mit Reichweite und „Folgen“.

## Sieg
Wer die Zitadelle im Finale zuerst insgesamt 90 s hält, gewinnt. Es sammelt die Seite Zeit, deren Einheiten im Bereich mehr Tier-Punkte haben. Läuft die Zeit ab, gewinnt die längere Haltezeit, bei Gleichstand die stärkere Armee. Hat eine Seite keine Einheiten und keine Reserven mehr, gewinnt die andere. Damit sich die Armeen nicht rechts und links des Gebäudes gegenüberstehen: Sind beide Seiten im Zielbereich, geht die schwächere von selbst vor dem Gebäude herum (im Süden, für die Kamera sichtbar) auf den Gegner zu; ist eine dreifach überlegen, geht sie. Trupps auf „Halten“ oder mit anderem Ziel bleiben, wo sie sind. Jede gewonnene Runde 1 bis 4 bringt eine Reserve, die im Finale alle 30 s von selbst eintrifft.

## Werte
| Runde | Budget | Einheiten bis |
|---|---|---|
| 1 | 2.000.000 $ | Tier II |
| 2 | 2.400.000 $ | Tier III |
| 3 | 2.800.000 $ | Tier III |
| 4 | 3.200.000 $ | Tier IV |
| Finale | 6.000.000 $ | Tier IV |

Rest bleibt erhalten. Eine Reserve ist 1.200.000 $ wert. Höchstens 80 Einheiten je Seite. Preise wie überall, ohne Öl, Chips, Schrott und Forschung. Nicht im Angebot: Schmuggler, Erpresser, Boss, Tunnelgräber, Nordstar, Radar-LKW. Schläge: Luftschlag, EMP, Gunship.

Gebäude, die eine Seite am Ende einer Runde hält, helfen ihr in der nächsten:

| Gebäude | Bonus |
|---|---|
| Supermarkt | +200.000 $ |
| Fabrik | ein leichtes Fahrzeug gratis |
| Krankenhaus | Überlebende +50 % Leben |
| Polizeiwache | zeigt in der Planung die Ziele der gegnerischen Trupps |
| Logistikzentrum | neue Einheiten dürfen hier starten |
| Gießerei (einmal, weit im Südwesten, 20 s allein) | ein Panzer gratis |
| Karawanserei (einmal, weit im Nordosten, 20 s allein) | ein Infanterietrupp gratis |

Lieblingsziele, eins je Fraktion, abgelegen. Jede Seite kann beide nehmen, den vollen Bonus bekommt nur die passende Fraktion:

| Fraktion | Gebäude | Voll | Andere |
|---|---|---|---|
| Krasny Vektor | Tankstelle | Fahrzeuge 30 % billiger | 10 % |
| Terra Magnum | Funkstation | ein Taktikschlag mehr | Schläge 30 % billiger |
| Pax Mafiosa | Rathaus | +500.000 $ | +150.000 $ |
| Nunca Voltar | Schrottplatz | ein Panzer gratis | +100.000 $ |

Karte „Stadt am Fluss“: 18.000 x 9.000, rund 2.600 Teile, davon gut 500 Häuser, bis auf die Einzelgebäude und Lieblingsziele punktsymmetrisch. Gewachsene Viertel mit Häuserzeilen an der Straße und Höfen, Alleen mit Knicken, Feldwege, Einzelhöfe und Felder dazwischen, breite Freiflächen für die volle Gefechtsdistanz. Rundenziele, Schlüsselgebäude und Zitadelle können nicht einstürzen, alle anderen Häuser schon.

Zitadelle (`citadel`, 1.200 x 1.000, sechsmal die Fläche der alten Kasbah): Stufenfestung mit blauen Toren, acht Türmen und goldener Spitze auf einem Paradeplatz von 3.400 x 2.000. Ringsum bleiben 500 frei. Zwölf Kolossalstatuen (je 2.400 Leben, die Reiter 3.000) dienen als Deckung und können fallen, zwei Säbeltore stehen an den Brücken. Alle neuen Teile gibt es auch im Map-Editor (`monument-models.js`).

## Spielertext
Alle Texte zweisprachig in `T` und `PLACES` (`op-view.js`) und `GOALS` (`op-map.js`). Karte im Menü: „Operation“, „Runden planen, drei Trupps lenken, die Zitadelle erobern“ / „Plan rounds, lead three squads, take the citadel“.

## Gehört nicht dazu
Zwei Menschen gegeneinander, 2 gegen 2, Statistik und Rangliste, Basisbau, Arbeiter, Forschung, einzelne Einheiten steuern, Karten aus dem Map-Editor laden.

## Entscheidungen
- **Bene (25.12.2026, nach dem ersten Spielen):** Besitz klar erkennbar, Kamera auf die gewählte Gruppe, Vorteile und Boni der nächsten Runde als Bilder mit wenig Text, Trupps nutzen das Straßennetz, Einheiteninfo wie im Classic-Modus, größere und realistischere Karte.
- **Bene (25.12.2026):** Budget je Runde, drei Trupps mit einmal Umlenken und Taktikschlägen, Überlebende bleiben stehen, Stadt am Fluss, ein Primärziel für einen epischen Kampf am Ende, teilweise asymmetrisch mit starken Boni an abgelegenen Zielen, Lieblingsziele (Tankstelle für Krasny Vektor), Logistikzentren mit Platz im Spielablauf; Zitadelle als riesiges Monument auf einem großen Paradeplatz mit Statuen bewaffneter Nahost-Politiker.
- **Von der KI gewählt:** alle Zahlen, die Tiers je Runde, Halten kostenlos und beliebig oft, Rundenziele und Reserven, Boni und Lieblingsziele außer der Tankstelle, Kriegsnebel und sein Ende im Finale, das Umgehen des Gebäudes im Zielbereich (`hunt` in `op.js`), Aussehen, Karte, babylonischer Stil der Zitadelle. Die Statuen zeigen erfundene Herrscher (Marschall, Revolutionär, Emir, Präsident, Reiter), keine echten Personen, wie bei den Menüszenen (V590).
- **Zug beenden (Bene, 25.12.2026):** Im Kampf rechnet der Knopf den Rest der Runde sofort aus (dieselben Ticks, also dasselbe Ergebnis wie beim Zusehen). Umlenken und Schläge gehen danach in dieser Runde nicht mehr.
- **Forschung (Bene, 25.12.2026):** In der Planung am eigenen Hauptgebäude (Marke „Forschung“ über dem Gebäude, Klick aufs Gebäude oder Knopf unten beim Budget) derselbe Forschungsbaum wie in Classic. Bezahlt aus dem Rundenbudget zu den üblichen Preisen, wirkt sofort bis zum Ende der Operation; keine Forschungszeit, keine Gebäude-Voraussetzung. Forschungen ohne Wirkung im Modus (Chips, Öl, Häuser, Schrott, Tunnel, Junta) sind grau, als Voraussetzung gelten sie als erfüllt. Von der KI gewählt: die Liste, der Knopf unten, der Bot kauft ab Runde 2 höchstens eine je Runde bis zu einem Drittel seines Geldes.
- **Offen:** genauere Fragen zu Siegbedingungen, Boni und Ablauf stellt die KI, wenn Bene gespielt hat. Vor live braucht es das Ja von Bene und Ben.

## Abschlussfeld: die drei unangenehmsten Fälle
1. Beide Seiten stehen gleich stark im Ziel oder kommen gar nicht hin: Die Runde endet mit der Zeit, niemand bekommt eine Reserve, das Finale entscheidet zuletzt über die Truppenstärke.
2. Ein Trupp ohne Einheiten, ein verlorenes Logistikzentrum als Startplatz, ein Ziel im Fluss: Der Trupp bleibt leer, der Start fällt auf die Basis zurück, das Ziel wird abgelehnt.
3. Die anderen Modi: Die neuen Abfragen in `sim.js` greifen nur bei Einheiten mit `u.sq` auf einem Feld mit `b.op`. Prüfsummen von 1 gegen 1 unverändert (`node tools/tactics-measure.mjs hash`).

Tests: `test/operation.test.ts`.
