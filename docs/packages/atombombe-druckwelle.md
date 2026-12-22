# Druckwelle der Atombombe (Bene, 22.12.2026, V582)

Auftrag: eine Druckwelle, die über 4500 schnell durch alles läuft, Häuser einstürzen lässt und Einheiten unter 1000 HP tötet.

Mittel: neue Zeile `wave` in der Tabelle `NUKE` (`sim.js`) und eine Funktion `nukeWave`. Ein vorhandener Grundwert reicht nicht, weil sich der Wirkbereich mit der Zeit ausbreitet.

## Von der KI gewählt
- Tempo 2250 je Sekunde, also 1,6 s vom Rand des Feuers (900) bis 4500.
- Es zählt das aktuelle Leben, nicht das volle. Wer 1000 oder mehr hat, übersteht die Welle ohne Schaden.
- Sie trifft beide Seiten, auch Lufteinheiten und Stellungen. Barrikaden und Männer unter der Erde bleiben unberührt.

## Abschlussfeld: die drei unangenehmsten geprüften Fälle
1. Eigene Truppen im Umkreis sterben mit. Gewollt (wie beim Einschlag), steht im Text der Taktik.
2. Genau 1000 HP: überlebt.
3. Die ganze Stadt fällt fast gleichzeitig. Häuser fallen nur jeden 6. Tick, damit die Wege nicht in jedem Tick neu berechnet werden; gemessen 52 bis 60 Bilder pro Sekunde.

Test: `test/nuke.test.ts`. Die Wirkung auf die Balance (eine Bombe für 1.000.000 $ räumt fast das halbe Feld) ist nicht gemessen.
