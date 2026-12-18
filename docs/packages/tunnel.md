# Paket: Tunnel der Rebellen (und Tunnelgräber)

**Problem:** Die Rebellen haben nur Pionier, Technical und Guerillero; sie haben keinen eigenen Kniff.
**Intent:** Ein Tunnel als Befestigung, mit dem Infanterie unsichtbar am Gegner vorbeikommt (Ben 17.12.2026).
**Goal:** Karte „Tunnel“ in der Befestigungsleiste der Rebellen (Eingang, dann Ausgang setzen), Tunnelgräber (Tier I) graben ihn, danach nutzt ihn nur eigene Infanterie in einer Richtung; `test/tunnel.test.ts` grün.

## Entscheidungen (Ben, 17.12.2026)
1. Preis 5.000 $ je angefangene 100 Länge, Länge 200 bis 2000 (Untergrenze 200 ist Annahme der KI).
2. Der Tunnel ist erst nutzbar, wenn er ganz gegraben ist; die Gräber graben zusammen 50 pro Sekunde und Gräber.
3. Alle eigene Infanterie in Eingangsnähe (150) geht hinein, wenn der Ausgang mindestens 120 weiter Richtung Gegner liegt und sie gerade kein Ziel hat; unter der Erde unsichtbar, nicht angreifbar, kein Schießen; am Ausgang taucht sie mit Tempo und Boni wieder auf.
4. Zählt zu den 10 Befestigungen und höchstens 3 Tunnel; Ein- und Ausgang zählen als eine. Unzerstörbar, nur abreißen (50 % zurück, auch über den Ausgang); wer drin ist, kommt am Eingang hoch.

## Annahmen der KI (zu bestätigen)
- Tunnelgräber: Hoodlum-Reichweite 500, 5 Schaden alle 0,3 s, Tempo 65, 100 Leben, **Preis 30.000 $** (nicht genannt). Er taucht sofort ab, wenn er einen unfertigen eigenen Eingang in Reichweite hat (kein Laufen zum Eingang) und kommt am Ausgang wieder hoch.
- Der Ausgang darf überall im Feld liegen (nicht im Haus, 200 Abstand zu den Enden), auch im gegnerischen Gebiet.

## Stand
Regeln (`tunnel.js`, `tunnelStep` in `sim.js`, `fortCheck` in `rt.js`), Modelle (`model-tunnel.js`, `grb`), Bedienung (zwei Klicks, Ring zeigt die Reichweite) gebaut und getestet. Offen: Spielgefühl auf dem Testsystem.
