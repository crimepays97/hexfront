# Paket: Tablet-Oberflaeche D0 — Messung (12.12.2026)

## PIG
- **Problem:** Auf dem Tablet (`#tablet`) scrollt der Inhaltsbereich `#tbody` in 3 von 4 Reitern; Reiter, Liste und Fussleiste liegen ohne klare Gruppen uebereinander.
- **Intent:** Ben will: NICHTS scrollt, alles auf einem Bildschirm, sauber abgegrenzt, gut verstaendlich. Optik (Farben, Schrift) bleibt.
- **Goal:** In jedem Zustand und bei 1600x900 und 390x844 gilt `scrollHeight <= clientHeight` an `#tbody` und `#tablet`, kleinste Knopfhoehe >= 24 px (WCAG 2.5.8), Aktionen je Ansicht <= 7 (Grenze aus `machdesignbesser`), eine klare Gruppierung.

## Methode
- Skript: `C:\Users\benkn\AppData\Local\Temp\claude\s\764281872001\scratchpad\d0d.mjs` (Playwright, Edge, zwei Spieler gegen `http://localhost:8799`; liest `measure-ui.js` aus `.claude/skills/machdesignbesser/` und misst zusaetzlich nur den Teilbaum `#tablet`). Rohdaten: `...\scratchpad\d0.json` (Lobby, Reiter, Einheit) und `...\scratchpad\d0d.json` (Kampf, Ergebnis).
- Messbefehl: `node <scratchpad>\d0b.mjs` (Lobby, Reiter, Einheit; Rohdaten `d0.json`) bzw. `d0d.mjs` (Kampf, Ergebnis; Rohdaten `d0d.json`), Ausgabe als JSON. Je Zustand: `#tbody.scrollHeight/clientHeight`, `#tablet.scrollHeight/clientHeight`, Zahl sichtbarer Elemente/Aktionen/Woerter im Teilbaum, kleinste Knoepfe per `offsetWidth/offsetHeight` (Layout-Pixel), Schriftgroessen, Kontrast Textfarbe gegen effektiven Hintergrund (WCAG-Formel).
- Zustand "Ergebnis" = Ende von Runde 1 (Meldung im Tablet). `#fin` (Spielende-Dialog) erscheint erst am Spielende und wurde nicht gemessen.
- Bei 1600x900 steht das Tablet als CSS3D-Objekt, fest 520x300 Layout-Pixel (am Bildschirm projiziert ca. 480x242). Bei 390x844 ist es `.flat` (374 breit, Hoehe haengt vom Inhalt, `#tbody` hoechstens 32vh).

## Messwerte

| Zustand | 1600x900: `#tbody` sH/cH | 1600: Aktionen / Woerter / Elemente | 390x844: `#tbody` sH/cH | 390: Tablet-Hoehe | scrollt? |
|---|---|---|---|---|---|
| Lobby (1 Spieler) | 188/188 | 12 / 27 / 17 | 32/32 | 205 | nein |
| Aufstellung, Reiter Infanterie (`#bUni`) | **319/188** (+131 px) | 26 / 92 / 45 | **410/270** (+140) | 443 | **ja, beide** |
| Aufstellung, Reiter Gebaeude (`#bBld`) | **250/188** (+62) | 16 / 82 / 46 | **313/270** (+43) | 443 | **ja, beide** |
| Aufstellung, Reiter Fuhrpark (`#bFac`) | 188/188 | 12 / 49 / 23 | 118/118 | 291 | nein |
| Aufstellung, Reiter Forschung (`#bRes`) | **264/188** (+76) | 17 / 109 / 54 | **420/270** (+150) | 443 | **ja, beide** |
| Einheit angeklickt (`#info`) | 188/188 (Tablet unveraendert) | Tablet 11 / 28 / 16; `#info` 6 / 41 / 40 | 32/32 | 205 | nein, aber `#info` schwebt 278x233 ueber dem Feld |
| Kampf | 188/188 | 12 / 21 / 17 | 18/18 | 191 | nein |
| Ergebnis (Rundenende) | 188/188 | 12 / 28 / 17 | 32/32 | 205 | nein |

Weitere Werte (alle Zustaende gleich, soweit nicht anders genannt):
- Kleinste Knopfgroesse im Tablet: `Rückgängig` 98 x **21** px, `Wiederherstellen` 137 x **21** px; Fussleiste insgesamt 6-7 Knoepfe mit 21 px Hoehe. Projiziert bei 1600 ca. 19 px. Seitenweit zaehlt `measure-ui.js` 12 (1600) bzw. 7 (390) Klickziele unter 24 px. `#info`: kleinster Knopf `Aus` 37 x 26 px (ok).
- Schriftgroessen im Tablet: 11 px (Fussleiste, 7 Stellen), 12 px, 13 px (Listenknoepfe, 24 Stellen im Reiter Infanterie), 15 px (Preise, Abschnittskoepfe). Das sind 4 Stufen im Tablet; seitenweit 9-10 Groessen, Grenze 4. Eine Schriftfamilie im Tablet (Courier New).
- Kontrast Text gegen Tablet-Hintergrund (Minimum): 6,36 : 1 (ok, Grenze 4,5). Nicht erfasst: deaktivierte Knoepfe (Opazitaet .38, in der Fussleiste sichtbar schwach) und die Schrift der Reiter im Ruhezustand; Sichtpruefung im Screenshot `d0-d1600-tab-bUni.png` zeigt Fussleiste und Listenknoepfe sehr klein.
- Seitenweit (nicht nur Tablet): Textfarben 7-10, Hintergrundfarben 4-8 (Grenzen 4 und 5); Hauptaktion je Ansicht: `BEREIT` (1), laut Screenshot eindeutig.
- Dokument scrollt nie (`scrollHeight == clientHeight` bei 900 bzw. 844).

## Befunde und Massnahmen

| Nr | Befund (Messwert) | Massnahme 1 | Massnahme 2 |
|---|---|---|---|
| B1 | `#tbody` scrollt in Infanterie (+131 px), Forschung (+76), Gebaeude (+62) bei 1600; Handy +140/+150/+43. Ursache: 520x300 feste Flaeche, Liste einspaltig/zweispaltig ohne Seitenaufteilung. | Zwei Spalten im Reiter: links Kategorie-Liste (Rekrutierung, Waffenkammer / Truppen, Fahrzeuge), rechts nur die Eintraege der gewaehlten Kategorie (Unteransicht statt alles untereinander). | Mengen-Varianten zusammenfassen: statt `1x / 5x / 10x Soldat` und `AK-47 x1 / x5` je EIN Eintrag mit Mengenwaehler `- 1 +` (Aktionen im Reiter Infanterie von 26 auf unter 12). |
| B2 | Reiter Infanterie hat 26 Aktionen, Forschung 17, Gebaeude 16 (Grenze 7 im sichtbaren Bereich). Woerter 82-109. | Je Reiter nur die 5-6 haeufigsten Aktionen zeigen, Rest in Unteransicht "Mehr" (Hick). | Preis und Name in einer Zeile ohne Nebentext; Hinweis `Runde 1: ...` (`#msg`) in die Kopfzeile des Tablets auf eine Zeile kuerzen oder nur bei Bedarf zeigen. |
| B3 | Fussleiste: 6-7 Knoepfe, 21 px hoch, 11 px Schrift (unter 24 px WCAG 2.5.8; Tablet projiziert nur 480 px breit). | Auf Dauer-Knoepfe reduzieren: Rueckgaengig, Wiederherstellen, Tempo; `Einladungslink`, `Neues Spiel`, `Ton` in den Reiter Einstellungen verschieben (gehoert dorthin, der Reiter existiert schon). | Knopfhoehe auf mindestens 28 px, Schrift 12-13 px, gleiche Stufe wie Listenknoepfe (Schriftstufen im Tablet von 4 auf 3). |
| B4 | Kampf und Ergebnis: Tablet zeigt alle 5 Reiter, Rueckgaengig, Wiederherstellen, Einladungslink usw. obwohl nichts davon wirkt (12 Aktionen, davon nur `Ueberspringen` bzw. `Kampf wiederholen` relevant). Leere Flaeche 188 px. | Zustandsabhaengige Ansicht: im Kampf nur Ueberspringen und Tempo gross, im Ergebnis nur Rundenergebnis (Text 1 Zeile + Zahlen) und `Kampf wiederholen`. | Reiterleiste im Kampf ausblenden oder auf nur lesbare Reiter beschraenken, damit der Spieler keine wirkungslosen Knoepfe sieht. |
| B5 | Lobby: 12 Aktionen sichtbar, obwohl nur Einladungslink und Warten gebraucht werden; 188 px Inhaltsflaeche fast leer. | Lobby-Ansicht: ein grosser Knopf `Einladungslink kopieren`, ein Satz Hinweis; Reiter und Aufstellungs-Knoepfe ausblenden. | Reiterleiste bis zum Start der Aufstellung deaktivieren und grau zeigen statt voll bedienbar. |
| B6 | Einheit angeklickt: `#info` (278x233 px, nowrap, 13 px, 6 Aktionen, 41 Woerter) liegt als eigener schwebender Kasten ueber dem Feld und ausserhalb des Tablets; im Tablet selbst aendert sich nichts. Auf dem Handy bleibt er gleich breit (278 von 390). | `#info` als Reiter/Unteransicht "Einheit" ins Tablet holen (rechte Spalte aus B1), Tabelle HP/Waffe/Angriff in zwei Spalten. | Wenn er schwebend bleibt: auf dem Handy Position festnageln und nicht ueber das Tablet legen; Zahl der Zeilen auf die 4 wichtigsten kuerzen, Rest hinter "Mehr". |
| B7 | Schriftgroessen: im Tablet 4 Stufen (11, 12, 13, 15 px), seitenweit 9-10 (Grenze 4); Farben seitenweit 7-10 Text, 4-8 Hintergrund (Grenzen 4/5). | Feste Stufenfolge im Tablet: 15 px (Ueberschrift/Preis), 13 px (Listen), 12 px (Nebentext) und keine 11 px mehr. | Farben auf benannte Rollen (Text, Text gedaempft, Linie/Akzent, Hintergrund) in CSS-Variablen zurueckfuehren; Cyan-Optik bleibt. |
| B8 | Handy 390: Tablet waechst von 191 auf 443 px (53 % der Bildschirmhoehe) je nach Reiter; Sprung bei Reiterwechsel, Tablet verdeckt das Feld. | Feste Hoehe wie bei 1600 (z. B. 300 px) fuer alle Zustaende, Inhalt in Spalten/Unteransichten statt hoeher werden. | Auf dem Handy Reiter als untere Leiste mit grossen Zielen (>= 44 px) und Unteransicht als Vollflaechen-Blatt, das die Liste einmal ersetzt. |
| B9 | Rest in Ordnung: kein Dokument-Scroll, Kontrast min. 6,36 : 1, eine Schriftfamilie, Hauptaktion `BEREIT` eindeutig. | Nichts aendern (Abnahme-Referenz). | Nach dem Umbau mit demselben Skript wiederholen; Kontrast deaktivierter Knoepfe (Opazitaet .38) dann ebenfalls messen. |

## Wichtigste Befunde (Kurzfassung)
1. Scrollen in Infanterie, Forschung und Gebaeude (bis +131 px bei 1600, +150 px auf dem Handy): Flaeche zu klein fuer die Inhalte, 17-26 Aktionen statt hoechstens 7.
2. Fussleiste: 21 px hohe Knoepfe mit 11 px Schrift, 7 dauerhaft sichtbare Aktionen, davon die Haelfte (Link, Neues Spiel, Ton) in den Einstellungen besser aufgehoben.
3. Kampf, Ergebnis, Lobby und Einheiten-Info nutzen die Tablet-Flaeche nicht zustandsgerecht: wirkungslose Reiter bleiben sichtbar, `#info` schwebt ausserhalb.

## Stand
- 12.12.2026: Messung D0 abgeschlossen, nichts am Code geaendert. Offen: Wahl der Massnahmen durch Ben, danach Umbau und Wiederholung derselben Messung.

## DoD
- [x] Zustaende gemessen: Lobby, vier Reiter, Einheit, Kampf, Ergebnis, je 1600x900 und 390x844
- [x] Befunde mit je 1-2 Massnahmen
- [ ] Massnahmen von Ben gewaehlt
- [ ] Umbau, Wiederholungsmessung unter den Grenzen, Screenshots in zwei Breiten

Geprueft gegen: `measure-ui.js`, eigenes Teilbaum-Skript `d0d.mjs`, Screenshots `d0-*.png` im Scratchpad · Offen: `#fin` (Spielende) nicht gemessen; Kontrast deaktivierter Knoepfe nicht erfasst; Bens Wahl der Massnahmen.
