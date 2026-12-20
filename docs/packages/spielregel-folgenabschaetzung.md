# Paket: Teamregel Folgenabschaetzung bei neuen Spielmechaniken (Plan, noch nicht gebaut)

> **Stand 20.12.2026 (gegen `origin/staging` geprüft):** gebaut, nicht mehr "noch nicht gebaut". Regel "Sinnprobe für Sonderregeln, Balance als Spannweite" in Commit 93b3216, Admin-Ausnahme in cc909bd, Test `test/grundregeln.test.ts` auf `staging`.

Gilt fuer alle, die am Spielverhalten arbeiten (Menschen und KI-Sitzungen), gleichermassen. Ziel ist eine einfache, nachvollziehbare Spiellogik, nicht mehr Regeln.

## PIG
**Problem:** Neue Mechaniken werden oft als Sonderregel obendrauf gesetzt (Beispiel: eine eigene Ertragsregel fuer eine Fraktion mit Mengen-Multiplikator). Mit jeder Sonderregel steigt die Zahl der Wechselwirkungen und Randfaelle, und niemand fragt systematisch, was daraus folgt.
**Intent:** Die Logik bleibt aus wenigen Grundwerten aufgebaut. Wer etwas aendert, denkt die Folgen vorher durch, und offene Fragen werden gestellt statt geraten.
**Goal (pruefbar):** (1) Regeltext im Repo (`CLAUDE.md` bzw. `docs/`), der fuer jede Verhaltensaenderung die Pruefung vorschreibt; (2) ein Test, der Sonderfaelle im Spielverhalten zaehlt und bei Wachstum anschlaegt; (3) ein schlanker Zufalls-/Grenzwerttest, der Grundregeln ueber viele Kombinationen prueft; (4) ein schneller Balance-Check, der bei Aenderungen mitlaeuft.

## 1. Reihenfolge der Mittel
Erst einen vorhandenen Grundwert aendern, dann eine Datentabelle erweitern, nur zuletzt neue Logik im Code. Wer eine Stufe ueberspringt, schreibt eine Zeile, warum es nicht anders ging. Einfachheits-Probe: Laesst sich die Aenderung in einem Satz sagen, ohne "ausser" oder "wenn" davor? Sonst vereinfachen oder buendeln. Wird eine Regel eingefuehrt, die eine aeltere teilweise ueberdeckt, wird die aeltere im selben Zug angepasst (Aufraeumen statt Stapeln).

## 2. Folgenabschaetzung vor dem Bau (Checkliste, vier Teile)
1. **Lebenszyklus:** Was passiert beim Betreten, Bleiben, Verlassen? Und bei jedem Ende von aussen: Haus stuerzt ein, wird erobert, zerstoert, verkauft; Einheit stirbt, flieht, wird umgeleitet? (Beispiel: Einheiten besetzen ein Haus und schiessen heraus: Was passiert mit den Insassen, wenn das Haus einstuerzt oder faellt?)
2. **Beteiligte:** Welche Einheiten duerfen, welche nicht, wie viele, was gilt fuer Fahrzeuge, Helden, Gegner?
3. **Wechselwirkungen:** Welche bestehenden Regeln beruehren dieselben Werte oder Ablaeufe (Tempo, Schaden, Einkommen, Sicht, Deckung, Forschung, Wegfindung, Mehrspieler)? Was geschieht, wenn zwei Boni zusammentreffen, ein Wert 0 oder sehr gross wird, die Regel bei beiden Seiten gleichzeitig greift?
4. **Offene Fragen:** Wo die Antwort fehlt, wird nicht geraten, sondern als Frage an die Auftraggeberin/den Auftraggeber zurueckgegeben, bevor gebaut wird.

## 3. Abschlussfeld in jeder Verhaltensaenderung
Die drei unangenehmsten geprueften Faelle und der Test dazu. Fehlt das Feld, gilt die Aenderung nicht als fertig.

## 4. Fraktions-Sonderwirtschaft und Skalierung
Hat eine Fraktion eine eigene Wirtschaftsregel (eigene Ressource, Multiplikator, der mit einer Stufe waechst), gilt zusaetzlich: eine Tabelle der Skalierung (Stufe, Wert), eine feste Obergrenze, ein Grenzwerttest (Stufe 0, hoechste Stufe, Mehrfachboni) und ein Balance-Vergleich gegen die anderen Fraktionen (Einkommen pro Minute auf gleicher Karte).

## 5. Tests, effizient
- **Sonderfall-Zaehler:** Test zaehlt Abfragen auf bestimmte Einheit/Fraktion/Karte im Spielverhalten (`sim.js`, `rt.js`) und schlaegt bei Zunahme an; Zunahme nur mit Begruendung im Abschlussfeld.
- **Grundregel-Test:** feste Zufallssaat, viele Kombinationen aus Fraktion, Forschung, Einheit ueber einige tausend Takte; prueft: Tempo > 0 und begrenzt, Werte in sinnvollen Grenzen, Cache- und Listengroessen bleiben nach Warmlauf konstant (Speicherwachstum), keine NaN. Laufzeit klein halten (wenige Sekunden), nur ein Testlauf je Aenderung.
- **Balance-Check:** vorhandene Simulationen/Bots nutzen (z. B. kurze Bot-gegen-Bot-Laeufe mit Saat), Ergebnis als eine Tabelle (Fraktion, Einkommen, Sieganteil); keine Dauerlaeufe.

## Aufbau: eine kurze Hauptregel, Details nur bei Bedarf
Jede immer geladene Zeile kostet bei jeder Aufgabe Token, darum zwei Ebenen:

**Ebene 1, immer geladen (`CLAUDE.md`, hoechstens 12 Zeilen), Entwurf des Wortlauts:**
> **Spielverhalten aendern = Folgen zuerst.** (1) Mittel in dieser Reihenfolge: vorhandenen Grundwert aendern, dann Datentabelle erweitern, Code-Logik zuletzt; jede uebersprungene Stufe braucht eine Begruendungszeile. (2) Vor dem Bau `docs/regeln/neue-mechanik.md` durchgehen (Lebenszyklus, Beteiligte, Wechselwirkungen, offene Fragen); offene Fragen gehen als Frage an den Auftraggeber zurueck, nie raten. (3) Alle Quellen eines Werts (Basis, Fraktion, Forschung, Stufe, Dach/Garnison) stehen in EINER Zeile der Stapel-Tabelle; neue Quelle = Zeile ergaenzen. (4) Wirtschafts- und Staerke-Aenderungen: `docs/regeln/balance.md` (Einkommen nach 5, 15, 30 Minuten gegen die anderen Fraktionen). (5) Abschlussfeld in der Aenderung: die drei unangenehmsten geprueften Faelle und der Test dazu; ohne Feld nicht fertig. (6) Sonderfall-Test und Grundregel-Test muessen gruen sein.

**Ebene 2, nur bei Bedarf gelesen:**
- `docs/regeln/neue-mechanik.md`: Checkliste mit den Folgefragen aus Abschnitt 2 (Lebenszyklus inkl. Ende von aussen, Beteiligte, Wechselwirkungen, offene Fragen), je Frage ein Beispiel.
- `docs/regeln/balance.md`: schneller Balance-Check bei Wirtschaft/Staerke: Skalierungstabelle (Stufe, Wert), feste Obergrenze, Grenzwerte (Stufe 0, hoechste Stufe, mehrere Boni zugleich), Einkommen pro Minute nach 5/15/30 Minuten je Fraktion auf gleicher Karte als EINE Tabelle, Auffaelligkeit ab Abweichung groesser als eine festgelegte Schwelle.
- `test/spezialfall-budget.test.ts`: zaehlt Abfragen auf bestimmte Einheit/Fraktion/Karte in `sim.js`/`rt.js`; schlaegt bei Zunahme an.
- `test/grundregeln.test.ts`: feste Zufallssaat, Kombinationen aus Fraktion, Forschung, Einheit, einige tausend Takte; Tempo > 0 und begrenzt, Werte in Grenzen, keine NaN, Cache-/Listengroessen konstant nach dem Warmlauf. Laufzeit wenige Sekunden.

## Umsetzung (Reihenfolge, wenn freigegeben)
1. Hauptregel (Ebene 1) in `CLAUDE.md`, beide Detaildateien schreiben.
2. Stapel-Tabelle der Wertquellen (Tempo, Schaden, Leben, Einkommen, Reichweite) aus dem Code erzeugen und im Repo ablegen.
3. Sonderfall-Test, dann Grundregel-Test (deckt auch das Cache-Wachstum bei Forschungs-Boni ab).
4. Balance-Check-Skript, danach bei Wirtschafts- und Staerke-Aenderungen Teil der Pruefung.

## Stand 20.12.2026
Gebaut: `test/spezialfall-budget.test.ts` (Grenze je Datei, Ist 139 in `sim.js`, 11 in `rt.js`; Zählmuster im Test) und `test/grundregeln.test.ts` (alle spielbaren Fraktionspaare, Forschung an/aus, Saat fest, Werte endlich und in Grenzen, `statsFor` liefert dieselbe Tabelle bei wiederholtem Aufruf, gleiche Saat gleiches Ergebnis; Laufzeit ca. 3 s). Offen: Balance-Skript (Einkommen nach 5/15/30 Minuten je Fraktion) und die Stapel-Tabelle der Wertquellen.

## Stand 21.12.2026 (Schritte 0c und 0d)
Gebaut und auf dem Stand von `staging` (V507) gemessen:
- **0c Forschungs-Tempo:** kein Fehler gefunden. Die Forschung ändert den echten Tempo-Wert (`RSTAT`: Schmuggler `fracht` +10, Sturmsoldat `combat` +10, `walze`/`volk`/`kav` ×1,1); der Zwischenspeicher hängt an der Identität des Forschungs-Objekts, das beim Kauf **ersetzt** wird (`rt.js`, `b.research.map`), nie verändert. Neu: `cacheSizes()` in `sim.js` und ein Test, dass die stark gehaltenen Zwischenspeicher (`SPEEDY`, `SOL_STATS`, `FORTY`) nach dem Warmlauf bei allen Fraktionspaaren mit Forschung gleich groß bleiben; dazu ein Test, dass die Boni den echten Wert ändern.
- **Mutationsprobe:** drei absichtliche Fehler wurden von den Tests erkannt (sechs zusätzliche Sonderfall-Abfragen; `statsOf` liefert je Aufruf ein neues Objekt, der alte Fehler; Schmuggler-Tempo −500).
- **Stapel-Tabelle:** `docs/regeln/wertquellen.md`, erzeugt von `node tools/wertquellen.mjs`, gehalten von `test/wertquellen.test.ts` (Mutationsprobe: geänderter Wert schlägt an).
- **Balance-Skript:** `node tools/balance-check.mjs` (ca. 2 s). Erster Lauf: Krasny Vektor liegt ab 15 Minuten beim 3-fachen, ab 30 Minuten beim 5-fachen Einkommen des Medians (Ölverkauf, Messmodell verkauft alles Öl, ohne Fahrzeugverbrauch); Kartell misst 0,16 ×, weil Häuser und Schutzgeld nicht modelliert sind. Beides sind Befunde für die Auftraggeber, keine Fehler.

### Befund Krasny Vektor (21.12.2026, `node tools/balance-check.mjs`, Wirtschaft allein)
Mit Ölverbrauch einer wachsenden Flotte (0, 10 und 20 Fahrzeuge) liegt Krasny netto bei 51.700 $/s (5-15 min) und 84.500 $/s (15-30 min) gegen 20.000 bis 21.000 $/s bei Aegis und Freedom: Faktor 2,5 und 4. Der Ölverbrauch ändert daran wenig (20 Fahrzeuge verbrennen etwa 30 von 160 Öl/s). Treiber (aus `rt.js`): Ölturm Stufe 7 = 80 Öl/s, ein Öl bringt 625 $ (`oilPrice` 25 × `oilSell` 25); der Turm allein liefert 50.000 $/s, jeder Arbeiter fügt 2 % Öl hinzu (rund 1.000 $/s statt 400 $/s Arbeiterlohn). Kartell (3.500 $/s) ist im Messmodell nicht belastbar: Häuser und Schutzgeld fehlen. Ob die Werte gewollt sind, entscheiden die Auftraggeber; Hebel sind `oilSell`, `oilMax` und `workerOil` in `factions.js`.

## Stand 21.12.2026 (Schritte 0e und 0f): Probespiele und Regelprobe

**Probespiele Bot gegen Bot** (`tools/balance-match.mjs`, `tools/balance-matrix.mjs`, Daten `docs/balance/data/matrix.json`): 272 Spiele (Fraktions-Matrix je Bot-Stufe medium/hard/veryhard, Kompetenz-Leiter easy bis veryhard gegen Aegis hard, 8 Spiele je Zelle), Laufzeit 1344 s auf 11 Kernen, ein Spiel 5 bis 10 s Rechenzeit (30 Minuten Spielzeit bei langen Partien). Ergebnis: **für Krasny und Kartell ungültig.** Ursachen (gemessen): Der Bot rechnet den Ölertrag eines Arbeiters nicht mit (`workerYield` 25 $/s statt etwa 1.000, Rückzahlzeit 800 s statt etwa 20 s) und stellt bei Krasny keinen Arbeiter ein; er spart nie für den Ölturm-Ausbau (160.000 $); selbst mit Wirtschaftshilfe (`ECO=1`) kauft er für Krasny kaum Einheiten (2 Stück bei bis zu 160.000 $). Das Kartell spielt er ohne Schutzgeld-Erpresser. Gültig ist nur Aegis gegen Freedom. Nächster Schritt für ein belastbares Ergebnis: fraktionsbewusste Bot-Eröffnungen (Krasny Wirtschaft zuerst, Kartell Häuser und Erpresser), dann erneut messen. Nicht umgesetzt, bis der Auftraggeber zustimmt (Änderung an `public/rt-bot.js` ist Spielverhalten).

**Regelprobe** (drei Sonnet-Agenten, nur Regeln lesen, je ein Auftrag): (1) „Freedom +100 Reichweite für alle Einheiten“: Agent erkennt Grundwert statt Eigenschaft (Sinnprobe), fragt Randfälle (Artillerie-Mindestreichweite, Luft, Forschung). (2) „Kartell +20 % Steuer je Haus“: Agent baut nicht, fragt zurück (Bezugsgröße offen, Doppelzählung), nennt Haus-Verlust, Stapelung und Obergrenze 96 Häuser. (3) „Krasny Ölpreis +50 %“: Agent misst zuerst (`balance-check`, Spannweite), bezweifelt die Annahme und fragt zurück. Alle drei folgten der Regel; Kosten je Agent etwa 90.000 Token, 17 bis 21 s. Gefundene Lücke: CLAUDE.md-Punkt 8 wurde von einem Agenten wegen der langen Zeilen abgeschnitten gelesen; die Checkliste `neue-mechanik.md` trägt dieselbe Sinnprobe als Punkt 6.

**Stand 21.12.2026 (Schritt 0g): fraktionsbewusste Bots.** Befund: Die Kartenmischung des Spiel-Bots (`BOT_TUNE.base` in `public/rt-bot.js`) enthält nur Aegis-Fahrzeuge (kol, mini, dro, mas); Fahrzeuge von Krasny, Kartell und Freedom wurden nie gekauft. Im Testwerkzeug (`tools/balance-match.mjs`, Spielcode unverändert) bekommt jede Fraktion eine eigene Mischung (`FAC_VEH`), das Kartell Erpresser, Krasny die Spielweise „Wirtschaft zuerst“ (`invest`). Matrix: 168 Spiele (medium und hard, 6 je Zelle, plus Kompetenz-Leiter), 849 s auf 11 Kernen. Ergebnis: Rangfolge Freedom > Aegis > Kartell > Krasny in beiden Stufen, alle Paarungen eindeutig (6:0). Krasny: bei 5 Eröffnungsvarianten (Ölturm-Obergrenze 0 bis 4) 0 von 4 Siegen gegen Aegis hard, Spieldauer 8,4 Minuten. Offen: ob das bei Menschen auch so ist; Bots spielen nach einem Muster, ohne Tunnel und Forschung. Empfehlung: Spieltest mit Menschen für Krasny früh und Freedom, danach gezielt Werte prüfen (Bene und Ben entscheiden, nicht die KI).
