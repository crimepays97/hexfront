# Befunde für das Regelwerk, Stand V717 (staging `65599613`, 28.12.2026)

**Problem:** Die Auffälligkeiten-Seite meldet nur, was jemand vorher eingebaut hat. **Intent:** Alles sehen, worauf sie heute hinweisen müsste.
**Goal:** Eine Liste, seit V718 oben auf der Regelwerk-Seite (`public/regelwerk-befunde.js`).

31 neue Befunde. Aus dem Code gelesen, nichts im Spiel angesehen. „✔“ = zusätzlich selbst nachgeprüft.

## Preise, Anzeigen, Meldungen
1. ✔ Fehler: Die Taktikwahl zeigt im neuen Classic die alten Preise (Luftschlag 150.000 statt 100.000, EMP 100.000 statt 50.000, Gunship 1,5 Mio. statt 500.000). `tac-pick.js:37`, `rt-cards.js:83`
2. ✔ Fehler: Nur Panzer gewählt und „Defensivposition besetzen“: Meldung „Keine freie Stellung“, obwohl eine frei ist und die Einheitenart das Problem ist. `rt.js:831`, `wall.js:66`
3. ✔ Fehler: „Stacheldraht zu nah“ und „Schlag nicht gewählt“ haben keinen Text, es kommt nur „Das geht nicht.“ `rt.js:383`, `rt.js:584`
4. Widerspruch: Bei zu wenig Geld fehlt der fehlende Betrag bei Tier-Aufstieg, Einheitenstufe, Hausausbau und Befestigungsausbau. `game.js:280`
5. Prüfen: Geht das Haus beim Bestellen des Rekrutierungshauses verloren, kommt das Geld ohne Meldung zurück. `house-up.js:116`

## Bedienung und Verhalten
6. Widerspruch: Die Hilfe beschreibt noch Dauerbestellung und 20-Sekunden-Wellen und nennt den K.O.-Sieg nicht. `game.js:87`, `rt.js:524`
7. Widerspruch: „Angriff“ nimmt auch Tankstellen, Funkmasten, Stadtplatz und Abwurf nicht ein, der Text sagt nur „keine Häuser“. `houses.js:65`, `outpost.js:86`
8. Prüfen: Neue Einheiten mit Vorgabe „Haltebefehl“ oder „Defensivhaltung“ bleiben an der Basis stehen. `rt.js:858`, `sim.js:1457`
9. Prüfen: Mit Rekrutierungshaus als Spawn-Punkt wirkt die Spawn-Linie nicht mehr, ist aber noch da. `game.js:928`, `rt.js:481`
10. Prüfen: Zweiter Klick auf „Erobern“ bricht die Zielwahl in Leiste und Taste 5 ab, im Wellenfenster nicht. `game.js:305`, `game.js:997`

## Tutorial (veraltet)
11. ✔ Fehler: „Wer zuerst 5.000 Punkte hat“; es sind 4.000 (neues Classic 10.000, 2 gegen 2 5.000). `tutorial.js:41`, `houses.js:25`
12. ✔ Fehler: Stufe IV „10 Plätze“; es sind 7. `tutorial.js:48`, `rt-cards.js:16`
13. ✔ Fehler: „Höchstens fünf Befestigungen, je Art zwei“; es sind 10 und 3. `tutorial.js:54`, `rt.js:58`
14. Fehler: Lufteinheiten dürften nicht in den feindlichen Endstreifen; sie fliegen hinein und bringen Punkte. `tutorial.js:42`
15. Fehler: Fraktionserklärung nennt AURORA, alte Boni und einen „Pionier“. `tutorial.js:43`
16. Fehler: Englisch nennt Luftschlag und EMP mit je 250.000. `tutorial.js:60`

## Karten- und Forschungstexte
17. Fehler: Kartellboss „von 5 Hoodlums umgeben“; es sind Sicarios. `card-tip.js:113`
18. ✔ Fehler: Artillerie „Größte Reichweite im Spiel“ (1750); die K2-Volga hat 2500. `card-tip.js:146`
19. Fehler: Panzerkarre und Planierpanzer „150.000 billiger“; im Classic sind es 30.000 und 36.000. `card-tip.js:132`
20. Fehler: Berittener Guerillero Tempo 110; es sind 121. `card-tip.js:103`, `sim.js:222`
21. Widerspruch: Unterschlupf werde nur angegriffen, wenn sonst nichts da ist; keine solche Regel gefunden. `units-menu.js:37`, `sim.js:100`
22. Widerspruch: „Pax Mafiosa“ verspricht +5 Plätze, im Classic ohne Wirkung. `research-tree.js:38`, `rt.js:453`
23. Widerspruch: „Erpresserring“ 350 statt 250 $/s; im Classic sind es 140 statt 100. `research-tree.js:35`
24. Prüfen: Rekrut „zäh und weitreichend“, hat aber weniger Leben und Reichweite als der Sturmsoldat. `card-tip.js:94`

## Einheiten, Ton, Balance
25. Prüfen: **HUM-R gegen Tigr** (beide Tier II): 350.000 zu 220.000, Schaden/s 171 zu 86, gegen Panzerung 10 sind es 91 zu 8,6. `sim.js:107`, `sim.js:112`
26. Prüfen: DARIA-2 verlangt die meisten Chips (200); die Volga reicht weiter bei etwa gleichem Schaden. `rt-cards.js:89`
27. Fehler: Molotow-Werfer klingt beim Werfen wie eine Gewehrsalve. `sound-keys.js:6`
28. Prüfen: Cobra hat nur einen künstlichen Schusston. `sound-keys.js:6`
29. Widerspruch: Admin „Schutzgelderpresser“, im Spiel „Erpresser“. `admin-page.html:144`

## Nur im Code (Kommentare)
30. HUM-R-Kommentar nennt alte Werte. `sim.js:111`
31. DARIA-2-Kommentar sagt „Entwurf, nicht kaufbar“. `sim.js:108`

## Aus dem Spiel gemeldet (Ben, 28.12.)
Zwei große Flammen schwebten über dem Feld (beide Krasny Vektor, Zeit 29:39, also 21 s nach Start). **Nicht nachgestellt, Ursache offen.** Geprüft: Die zwei Flammen am Krasny-Hauptgebäude (`base-hq.js:245`) sitzen normal klein auf ihren Sockeln. Ihr Abstand im Verhältnis zur Flammenbreite passt zu Bens Bild, ihre Größe nicht. Beim nächsten Mal festhalten: Grafikmodus, Spielmodus, Kameraposition, ob die Flammen beim Drehen mitwandern.

## Tests
1291 von 1293 grün; zwei Zeitüberschreitungen unter Last, einzeln wiederholt grün.

## Nicht geprüft
Nichts im Browser angesehen oder angehört; 2 gegen 2, Bot, Modus Operation, Wirkung einzelner Lagekarten, Balance der Befestigungsstufen.
