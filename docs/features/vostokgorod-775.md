# Karte Vostokgorod (Datei: docs/features/vostokgorod-775.md)

Konzept und Technik: `docs/packages/welt-ost.md`.

**Seit dem 31.12.2026 (Bene) keine Hauptkarte mehr, sondern Community-Karte und Vorlage im Editor** (`kartenwahl.md`, `map-editor.md`).

## Zweck
Eine neue Welt für Classic: verlassene osteuropäische Stadt im Spätherbst, im echten Maßstab. Die Gebäude ohne Bewohner geben einen Bonus statt Punkte, der Fluss teilt die Stadt.

## Werte
Feld 40.800 × 22.100 (1.200 × 650 m, 34 Einheiten je Meter; heutige Karte 20.400 × 6.100). 37 Gebäude, davon 26 Wohnhäuser. Einnehmen 20 s, Fabrik 60 s (sonst 3 s, Bonushäuser 20 s). Wohnhaus 1 Punkt alle 20 s, Ziel 1.000 Punkte. Boni (`public/boons.js`): Krankenhaus +1 HP/s, Kaufhaus alle Einheiten −10 %, Fabrik Bodenfahrzeuge −10 %, Kesselhaus +2 Öl/s, Schule +10 % Commander-XP, 4 Garagenreihen je +50 $/s, 2 Trafohäuser je +100 $/s. Drei Brücken, Wasser ist für Bodeneinheiten gesperrt.

## Spielertext
Deutsch: „Vostokgorod“; je Gebäude Name und Bonus, z. B. „Fabrik: Bodenfahrzeuge kosten −10 %“, „Einnehmen 60 s“, „solange gehalten“.
English: “Vostokgorod”; per building its name and bonus, e.g. “Factory: Ground vehicles cost −10 %”, “Taking it 60 s”, “while held”.

## Stark und schwach gegen
Die Brücken sind Engpässe: Verteidiger und Flächenwaffen gewinnen dort. Weite Wege treffen langsame Einheiten, Hubschrauber umgehen den Fluss. Wer nur Bonusgebäude hält, bekommt keine Punkte und verliert gegen Wohnhäuser.

## Entscheidungen
Von Bene (30.12.2026): Stil und Gebäude der Stilprobe, Spätherbst, Größe, Fluss mit drei Brücken, Krankenhausgelände, Fabrik, 20 s und 60 s, 1.000 Punkte, Basen außerhalb und wesentlich größer, Viertel nicht gespiegelt („So lassen“), Boni („Boni passen so“). Von der KI gewählt: Lage von Fluss, Brücken und Gebäuden, der Fabrikrabatt ohne Hubschrauber, die Heilung ohne Befestigungen. Offen: das Ja von Ben (Stufe groß), Balance nicht gemessen.
