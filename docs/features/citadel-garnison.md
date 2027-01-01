# Garnison der Zitadelle  (Datei: docs/features/citadel-garnison.md)

## Zweck
Die Zitadelle gibt der Karte „Citadel“ ihren Namen, brachte aber nur so viel wie jedes große Haus. Jetzt ist sie eine Festung, deren Besitz die ganze Stadt schützt, und damit ein zweites Ziel neben dem Funkturm.

## Werte
- Wer sie hält: Der Gegner braucht für jedes Haus dieser Seite 3 s länger (`guard: 3` in `public/boons.js`). Ein Wohnhaus dauert dann 6 statt 3 s, ein Bonushaus 23 statt 20 s, auch die Zitadelle selbst.
- Die Zitadelle einzunehmen dauert 20 s wie bei jedem Bonushaus (vorher 3 s). Ihre Punkte bleiben bei 2 je 20 s.
- Alle Quellen der Einnahmezeit: eigene Zeit des Hauses (`h.need`) oder 3 s, dazu die Garnison. Regel und Anzeigen fragen nur `takeSecs` (`public/houses.js`). Mehrere Zitadellen auf einer Karte zählen nicht doppelt.
- Gilt im neuen Classic auf jeder Karte, auf der das Bauteil „Große Zitadelle“ steht.

## Spielertext
„Zitadelle. Wer sie hält: Gegner brauchen je Haus +3 s“ / “Citadel. Holder: Enemies need per house +3 s”. Erzeugt aus dem Spielwert, steht im Hausfenster, im Infofenster, am Bonus-Symbol und in den Karteninfos.

## Stark und schwach gegen
Stark gegen schnelle Einheiten, die im Vorbeifahren Häuser umdrehen, und gegen kleine Trupps hinter der Front. Schwach gegen einen Gegner, der ein Viertel erst freikämpft und dann stehen bleibt. Wer sie hält, ist nicht besser im Kampf und nimmt selbst nicht schneller ein.

## Entscheidungen
- Bene 01.01.2027: Bonus für die Zitadelle, von drei Vorschlägen „Garnison“.
- Von der KI gewählt: 3 s als fester Aufschlag statt einer Verdopplung (sonst 40 s bei Bonushäusern), 20 s Einnahmezeit, kein doppeltes Zählen, Symbol, Bild (Ausschnitt aus dem Ladebild).
- Sinnprobe: andere Spielweise (Häuser lassen sich nicht mehr im Vorbeigehen nehmen), ein Satz ohne „außer“.
- Geprüfte unangenehme Fälle (`test/citadel-garnison.test.ts`): die Zitadelle wechselt mitten in einer Einnahme den Besitzer; freie Häuser bleiben bei 3 s; die eigene Seite hat keinen Vorteil beim Einnehmen.
- Bekannt und unverändert: Zieht der Kartellboss in ein Bonushaus ein, ist es nicht einzunehmen, nur zu zerstören. Das gilt auch hier.
- Nicht gemessen: ob der Vorteil des Führenden zu groß wird.
