# Fallschirmabwurf  (Datei: docs/features/taktik-fallschirmabwurf.md)

## Zweck
Terra Magnum bringt einen kleinen Trupp an eine Stelle, die zu Fuß nicht rechtzeitig erreichbar ist.

## Werte
- 50.000 $, Abklingzeit 90 s, nur Terra Magnum, einer der zwei gewählten Schläge (`PARA`, `TAC_NEW.para` in `public/tac-new.js`). Zum Vergleich: Luftschlag 150.000 $, EMP 100.000 $.
- 10 s nach dem Befehl springen 5 Sturmsoldaten und 1 Scharfschütze in drei Paaren ab, rund 7 s später landen sie.
- Fall nach Schwerkraft und Luftwiderstand (`JUMP`): 53 m/s freier Fall als Grenze, 5,2 m/s am offenen Schirm; 34 Einheiten = 1 m.

## Spielertext
Name, Beschreibung und Zahlen Deutsch und Englisch in `public/tac-new-text.js`, erzeugt aus den Spielwerten (Auswahl vor dem Match, Kartenfenster, Vorführraum, Kommandozentrale).

## Stark und schwach gegen
Stark gegen unbewachte Gebäude und Artillerie hinter der Front. Schwach gegen MG-Nester und Fahrzeuge am Landeplatz: Der Gegner hört den Alarm 17 s vor der Landung.

## Entscheidungen
- Bene 01.01.2027: nur Terra Magnum, 50.000 $, 10 s, 5 Sturmsoldaten und 1 Scharfschütze, Flugzeug, Fallschirme mit richtiger Fallphysik.
- Von der KI gewählt: Abklingzeit, Zielkreis 320, Abstand 3000 zum gegnerischen Ende (sonst sofort Durchbruch-Punkte), Warnung des Gegners; die Männer zählen nicht gegen das Feld-Limit beim Landen und leben die normalen 140 s; in der Luft sind sie nicht zu treffen; nicht im Duell-Simulator.
- Von der KI gewählt: Bots und das Los bei fehlender Bestätigung nehmen nur die vier alten Schläge; die Lagekarte „Drittes“ kann auch die neuen geben.
- Geprüfte unangenehme Fälle (`test/tac-new.test.ts`): Ziel vor der gegnerischen Basis, Landung auf Häusern, Befehl einer fremden Fraktion.
