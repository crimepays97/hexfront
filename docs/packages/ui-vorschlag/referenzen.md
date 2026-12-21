# UI-Referenzen RTS-HUD fuer "No Man's Table" (Stand 21.12.2026)

Methode: 11 von 12 Such-/Abrufrunden (Web, kein Browser-Pane). Die Suchwerkzeuge liefern nur Textausschnitte, keine
Screenshots. **Flaechenangaben in % sind NICHT belegt** (keine Quelle misst sie); wo "ca." steht, ist es meine
Schaetzung aus allgemeiner Kenntnis der Spiele und gehoert gegen echte Screenshots nachgemessen (z. B. game-ui-database.com).
Mehrere Spiele konnten nicht belegt werden (siehe Luecken).

## 1. Referenzen (Spiel | HUD-Aufbau | Quelle)

| Spiel | HUD-Aufbau (belegt = B, Schaetzung = S) | Quelle |
|---|---|---|
| Rise of Nations / Age of Empires 3 (als Muster) | B: Unten eine zentrale Zone fuer Kontext (Einheitenwerte, Gebaeudedetails, Aktionen); Hotkeys im UI sichtbar, jede Hotkey-Aktion auch per Klick; Informationen in Stufen (Details nur bei Bedarf); klare Icons plus Meldungen (untaetige Arbeiter, Angriff, Gebaeude fertig) | https://www.gamedeveloper.com/design/ui-strategy-game-design-dos-and-don-ts |
| Planetary Annihilation (Gegenbeispiel) | B: Baubefehle unten, Ressourcen oben, Einheitenbefehle rechts - Befehle und Infos ueber mehrere Raender verstreut, wird als aufmerksamkeitsteilend kritisiert | gleiche Quelle (Game Developer) |
| Age of Empires IV | B (Spieler-Kritik): Minimap, Ressourcenbank und Info liegen in derselben Ecke, globale Warteschlange darueber; Forderung "Ressourcenleiste oben links, Minimap/Gruppeninfo/Aktionen unten wie bei Company of Heroes". B: Symbole folgen durchgehend einem Gold-Motiv (Entwicklerantwort im Forum). Keine offizielle Layout-Doku gefunden | https://forums.ageofempires.com/t/ui-icons-traffic-signs/134362?page=8 ; https://forums.ageofempires.com/t/first-look-at-the-ui/249358 |
| Age of Empires II (Mod-Diskussion) | B: Ressourcenleiste gut sichtbar halten, damit nicht gehortet wird; Minimap unten, Kontrollgruppen daneben; obere/untere Leisten entfernen gibt freie Sicht; Gruppenanzeige ueber Garnison-Symbolen = Konflikt (Ueberlappung vermeiden) | https://forums.ageofempires.com/t/crystal-clear-layout-resources-map-control-groups-timer-etc/84638 |
| Company of Heroes 1/2/3 | B (Forum): CoH1/2 Ressourcen oben in den Ecken bzw. Leiste oben, Minimap + Auswahl + Befehle unten gebuendelt; CoH3-Alpha legte Ressourcen unten, Spieler beklagten das (gewohnt: oben). Relic-UX-Ziele: einfach, sauber, modular, vertraut. Endlayout von CoH3 nicht belegt | https://community.companyofheroes.com/coh-franchise-home/company-of-heroes-3/forums/1-general-discussion/threads/2524-coh-3-mission-alpha-user-interface-ui-user-experience-ux-feedback ; https://www.coh2.org/news/1319/title/post/17211 |
| Broken Arrow | B: Verstaerkungs-/Kaufmenue oben links; gelbe Zahl = verfuegbare Reserve, weisse Zahl = Einkommen pro Minute (Geld + Rate in einem Block); Battlegroup-Bau per Drag & Drop/Doppelklick in Slots | https://gameplay.tips/guides/broken-arrow-game-rules-guide.html ; https://www.matrixgames.com/amazon/BrokenArrow/BrokenArrow_Basics.pdf |
| WARNO | B (schwach): Einheitenkarten zeigen Truppenstaerke als Kaestchen am Kartenrand; Kartenform = einheitlich. Platzierung der Verstaerkungsleiste nicht belegt | https://steamcommunity.com/app/1611600/discussions/0/3882722163302116792 (nur Einzelquelle, Ausschnitt) |
| Total War (Rome II / Warhammer) | B: Einheitenkarten als Leiste unten, je Karte Truppenzahl (gruen), Erfahrung (Winkel), Munition (braun); ab Rome II groesser und kulturell gestaltet, bei grosser Armee schrumpfend/minimierbar; Fan-Kritik: Zierrat (Tinte) ging in Nebensaechliches statt in Nutzbares | https://academy.totalwar.com/battle-what-the-ui-is-and-does/ ; https://pcgamer.com/total-war-rome-2-preview-ambush-and-betrayal-in-the-ancient-world-rts ; https://steamcommunity.com/app/779340/discussions/0/1733216261947996227 |
| StarCraft II | B (Modder-Doku): Konsole unten; Befehlskarte unten rechts, Minimap- und Portrait-Panel in derselben Konsole. Ressourcen oben rechts ist aus meinem Wissen, hier NICHT belegt | https://wiki.hiveworkshop.com/index.php/UI_Frames |
| Allgemein (Ergaenzung) | B (Forum): "L-Form" (Minimap unten links, Baumenue unten) statt Wege von Rand zu Rand; Ressourcen oben von links nach rechts in fester Reihenfolge (0 A.D.: Nahrung, Holz, Stein, Metall) | https://springrts.com/phpbb/viewtopic.php?p=415754 ; https://trac.wildfiregames.com/wiki/Manual_GUI_Overview |

Nicht belegt (Luecken): Command & Conquer Remastered, Iron Harvest, Supreme Commander, Stronghold, Northgard,
They Are Billions (Entwickler-Blog existiert: numantiangames.com/News/2017-06-09-..., Ausschnitt ohne Layoutangaben).
Keine Quelle nennt HUD-Flaechenanteile.

## 2. Kernprinzipien mit Belegstand

| Prinzip | Belege | Stand |
|---|---|---|
| Befehle + Auswahl-Infos an EINEM Ankerplatz unten, nicht ueber Raender verstreut | Game Developer (AoE3/RoN vs. Planetary Annihilation); Spring-Forum ("L-Form", Wege vermeiden) | 2 Quellen |
| Ressourcen als Leiste/Block oben, feste Reihenfolge | 0 A.D.-Handbuch; CoH-Forum (oben gewohnt, Alpha-Kritik an unten); AoE-Mod-Forum (Sichtbarkeit gegen Horten) | 2-3 Quellen |
| Hotkey-Beschriftung im UI, jede Taste auch per Klick | Game Developer; AoE-Forum (Spieler wollen Hotkeys) | 1 Hauptquelle + Forum, schwach |
| Einheitliche Karten mit Statusanzeige als Balken/Kaestchen | Total War Academy; WARNO-Steam-Thread | 2 Quellen |
| Details stufenweise (Tooltip/Auswahl), nicht Dauertext | Game Developer (Tiers) | Einzelquelle |
| Gold/einheitliches Icon-Motiv traegt den Stil, Zierrat nur wo genutzt | AoE-Forum (Gold-Motiv); Steam zu Three Kingdoms (Zierrat-Kritik) | 2 Quellen, schwach |
| Einkommen neben Kontostand zeigen | Broken Arrow Guide | Einzelquelle |

## 3. Abgeleitete Layout-Regeln fuer "No Man's Table" (kurz, pruefbar)

Die Zahlengrenzen sind Vorschlaege (Design-Entscheidung), nicht aus den Quellen gemessen.

1. **Drei Anker, sonst nichts:** oben (Leiste), unten (ein Band), Ecken fuer Menue/Kamera. Pruefung: Alle HUD-Elemente liegen in diesen drei Zonen; kein Element schwebt "rechts Mitte".
2. **Ressourcen = eine schlanke Leiste oben** (Geld | Oel | Chips, fest in dieser Reihenfolge, Icon + Zahl, daneben kleines Einkommen "+x/min"). Pruefung: Hoehe <= 5 % der Fensterhoehe; Quicksell-Knoepfe als Klick auf das Icon/Tooltip, nicht als eigene Knopfreihe.
3. **Punkte/Haeuser bleiben oben mittig, aber in dieselbe Leiste** (kein eigener Kasten darunter). Pruefung: Eine einzige Oberkante; kein zweiter Kasten unter der Leiste.
4. **Ein Ankerband unten fuer alles Kaufbare:** Einheiten, Gebaeude, Befestigungen, Taktik als Reiter/Kategorien im selben Band statt drei Boxen verteilt. Pruefung: Genau ein Kauf-Panel; Kategoriewechsel per Reiter oder Taste (1-4), max. 2 Klicks bis zu jeder Karte.
5. **HUD-Flaeche begrenzen:** Gesamtanteil <= 22 %, davon Dauerlesbares in den unteren 18 % und oberen 5 %; Mitte und beide Seiten frei (3D-Karte ist das Spiel). Pruefung: Pixelmaske der HUD-Elemente / Fensterflaeche per Screenshot-Skript.
6. **Einheitliche Kartengroesse und Raster:** alle Kaufkarten gleich gross, gleicher Abstand, Tier/Kosten an gleicher Stelle der Karte (Kosten unten, Hotkey oben links). Pruefung: eine Kartengroesse in CSS (eine Variable), keine Ausnahmen.
7. **Icons statt Text, Details per Tooltip:** auf der Karte nur Bild, Preis, Hotkey; Werte, Beschreibung, Konter nur im Tooltip/Auswahlfeld. Pruefung: kein Dauertext laenger als 2 Woerter auf Karten.
8. **Hotkey sichtbar, Klick gleichwertig:** jede Karte/Menuepunkt zeigt Taste. Pruefung: Alle Aktionen per Maus erreichbar und mit Taste beschriftet.
9. **Menue und Kamera in eine Ecke zusammenfassen:** 4 Menuebuttons + Kameramodi als kleine Icon-Gruppe (oben links oder in der Leiste), mit Tooltip. Pruefung: <= 1 Icon-Gruppe; je Knopf <= 32-40 px.
10. **Messing/Gold nur fuer Rahmen und aktiven Zustand:** einheitlicher Rahmen am Ankerband und an der Leiste, Zierrat nie in der Spielflaeche; Gold = aktiv/wichtig, Braun = Hintergrund. Pruefung: Kontrast Text/Hintergrund >= 4,5:1; Rahmenzierrat < 2 % der Flaeche.

Hinweise: Regel 4 folgt dem Befund "Befehle + Infos an einem Ort" (Game Developer, Spring-Forum). Regel 2/3 liegt
im Konflikt mit der CoH3-Alpha (Ressourcen unten), die Spieler ablehnten. Wegen der fehlenden Flaechenmessung vor Bau
eine Mock-Skizze zeigen und bestaetigen lassen (Regel "Zielbild vor Bau").
