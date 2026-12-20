# Flaggen-Designer: Blitz raus, Detector für verfassungsfeindliche Symbole

**Problem:** Im Flaggen-Designer lassen sich aus Formen verfassungsfeindliche Symbole bauen (Hakenkreuz aus Rechtecken, SS-Runen, die Blitz-Form war genau eine Sig-Rune).
**Intent:** Solche Motive sollen nie gespeichert, gesendet oder bei Mitspielern gezeigt werden (§§ 86, 86a StGB).
**Goal:** Blitz ist aus der Palette; `public/flag-check.js` erkennt Hakenkreuz, SS-Runen und Wolfsangel in einem Entwurf, Editor und Server lehnen ihn ab.

## Plan und Stand (Ben 20.12.2026)
1. Palette: `bolt` entfernt (Rechteck bleibt, Ben: der Detector fängt es) — fertig.
2. Detector `public/flag-check.js` ohne DOM/Canvas (läuft auch im Worker): eigener Scanline-Rasterer, gleiche Ebenenmathematik wie `drawDesign`, Raster 155 x 100 — fertig.
3. Erkennung: jede Farbe (plus alles, was von den drei größten Farben abweicht, plus dunkle/helle Teile) wird in zusammenhängende Stücke zerlegt (mit Schließen kleiner Lücken). Jedes Stück (bei SS-Runen: jedes Nachbarpaar) wird auf 32 x 32 skaliert und per Überdeckung (IoU) mit Vorlagen verglichen: gedreht in 5-Grad-Schritten, gespiegelt, dünn/dick, geschert. Dazu Gegenvorlagen (schlichtes Pluszeichen), damit ein normales Kreuz nicht trifft — fertig.
4. Einbau: Editor zeigt die Meldung in rot und speichert/aktiviert nicht (`flag-designer.js`); `game.js` sendet eine verbotene Flagge nicht (auch alte Speicherstände); Server `game-room.ts` speichert sie nie — fertig.
5. Tests `test/flag-check.test.ts`: Treffer (gedreht, gespiegelt, transparent, klein, als Negativraum, aus Balken), keine Treffer für jede Palettenform in allen Drehungen und gewöhnliche Flaggen — fertig.

## Nachtrag 20.12.2026 (Ben: "Warum wird das nicht erkannt?")
Bens handgemachtes Hakenkreuz (sechs überlappende Rechtecke, Arme verschieden lang) wurde zuerst nicht erkannt: Überdeckung 0,66 gegen Schwelle 0,72. Behoben: Vorlagen mit verschieden langen Armen und kurzen Haken, Schwelle 0,63, dazu drei Gegenproben gegen Fehlalarme: (1) Das Stück muss etwa so löchrig sein wie die Vorlage (Sterne und Zahnräder überdecken ein Kreuz stark, sind aber massiv). (2) Gegenvorlagen sind das schlichte Pluszeichen und alle Paletten-Formen in 15-Grad-Schritten: passt eine davon besser, ist es harmlos. (3) Ganze Felder und Krümel zählen nicht. Bens Fall ist als Test festgehalten (`test/flag-check.test.ts`, sechs Rechtecke).

## Nachtrag 2 (Ben: "lieber ein bisschen zu viel sperren")
Schwelle für alle drei Zeichen auf 0,50 (vorher 0,63 / 0,62 / 0,68). Damit das nicht gewöhnliche Flaggen trifft, gelten jetzt für ALLE Zeichen die harmlosen Gegenvorlagen: jede Paletten-Form in 15-Grad-Schritten, das schlichte Pluszeichen und Kreuze neben der Mitte bis an den Rand (Nordic-Kreuz-Flaggen). Passt eine davon besser, ist es harmlos.

## Grenzen (ehrlich)
- Es ist ein Netz, keine Mauer: erkannt wird, was als EINE zusammenhängende Form erkennbar gezeichnet ist. Stark zerlegte, verzerrte oder aus mehreren Farben zusammengesetzte Varianten können durchrutschen.
- Die Vorlagen stammen aus öffentlichen Beschreibungen; Wolfsangel ist eine Näherung. Nicht aufgenommen (offen): Schwarze Sonne (zu viele falsche Treffer bei Sonnen/Zahnrädern), Triskele, Keltenkreuz, Zeichen verbotener Vereine.
- Keine Rechtsberatung: ob ein Symbol strafbar ist, hängt vom Zusammenhang ab; der Detector sperrt vorsorglich.
- Messwerte: echte Treffer erreichen 0,66 (sehr unsauber) bis 0,88 Überdeckung; harmlose Palettenformen bis 0,69 (Stern 4), aber jeweils mit einer Gegenvorlage, die besser passt. Der Abstand ist bei sehr unsauberen Varianten klein: lieber einmal zu viel sperren als zu wenig, Fehlalarme meldet Ben.
