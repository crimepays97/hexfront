# VIP je Fraktion  (Datei: docs/features/vip-einheiten.md)

Stand 01.01.2027: **Etappe 1 gebaut (Bonus nach Standort), dazu ein Prototyp des VIPs für alle vier Fraktionen.** Alle vier bringen vorerst dieselben Boni wie der Kartellboss. Stufe Neu, gilt nur im neuen Classic (`b.alt`). Ersetzt die Idee mit Außengebäuden und freiem Basisbau.

## Zweck

Jede Fraktion bekommt einen VIP wie den Kartellboss. Er zieht in ein gehaltenes Haus ein und bringt Boni, solange er dort sitzt. Das macht einzelne Häuser wichtig und gibt einen Grund zu spähen: Wer den gegnerischen VIP findet und ausschaltet, schadet dem Gegner dauerhaft.

## Werte

Vom Kartellboss übernommen (`BOSS` und `UNITS.bun` in `sim.js`, `houses.js`):

| Was | Wert |
|---|---|
| Kosten | keine, er wartet von Beginn an in der Basis |
| Wachen | 5, kostenlos, kein Ersatz |
| Versteck | 2.000 HP |
| Boni beginnen | 10 s nach dem Einzug |
| Umzug | jederzeit in ein anderes eigenes Haus; Boni ruhen bis 10 s nach dem neuen Einzug |
| Tod | endgültig, für die ganze Partie |

Prototyp (gebaut, `public/vip.js`): gleiche Werte, gleicher Ablauf, nur das Aussehen ist verschieden.

| Fraktion | VIP | Wachen | Auto | Versteck |
|---|---|---|---|---|
| La Familia | Kartellboss | 5 Sicarios | schwarzer SUV (wie bisher) | Dachvilla |
| Terra Magnum | Präsident (der Mann vom Wahlkampfplakat, Menübild `aegis21`) | 5 Sturmsoldaten | weißes offenes Staatscabriolet nach einem Vorbild von 1961, zwei Flaggen auf den Kotflügeln, hintere Türen hinten angeschlagen, vier Mann sichtbar | Präsidentenbunker |
| Krasny Vektor | Ölbaron | 5 Elitesoldaten | gepanzerter SUV, weinrot und gold | Penthouse |
| Nunca Voltar | Comandante | 5 Guerilleros | das Schrägheck aus Vostokgorod, überarbeitet, mit Dachgepäck | Rebellenlager |

Eigene Boni je Fraktion (Vorschläge, noch nicht gebaut, ungemessen):

| Fraktion | VIP | Bonus bei vollem Standort |
|---|---|---|
| La Familia | Kartellboss | +20 % Einkommen, +15 % Commander-XP (wie heute) |
| Terra Magnum | Präsident | Taktikschläge 30 % schneller wieder bereit (Luftschlag und EMP heute 60 s, Gunship 90 s; nicht die Atombombe) |
| Krasny Vektor | Ölbaron | +20 % Ölförderung, +10 % Verkaufspreis |
| Nunca Voltar | Comandante | Häuser in seiner Umgebung werden 30 % schneller eingenommen |

Standort (gebaut, `BOSS.site`, `bossSite` in `houses.js`): Die Häuser der eigenen Feldhälfte werden nach Tiefe in drei gleich große Gruppen geteilt.

| Lage des Hauses | Bonus | Kartellboss |
|---|---|---|
| hinteres Drittel der Häuser | × 0,5 | +10 % Einkommen, +7,5 % Commander-XP |
| mittleres Drittel | × 1 | +20 %, +15 % |
| vorderes Drittel und alles jenseits der Mitte | × 1,5 | +30 %, +22,5 % |

Gezählt werden Häuser, nicht Meter: Auf Citadel stünde im hinteren Drittel der Feldhälfte nur ein einziges Haus.

Zum Vergleich: über die Hälfte aller Häuser gibt +10 % Einkommen.

## Spielertext

- Hauswahl: „Boss-Versteck: ein Haus anklicken, das du hältst. Gold bringt am meisten, Grau am wenigsten (Esc bricht ab).“ / “Boss hideout: click a house you hold. Gold pays most, grey least (Esc cancels).” Das Infofenster nennt für das Haus unter der Maus die Boni.
- Beschuss (gab es schon, mit Ton und Kamerasprung): „Bossversteck wird angegriffen“ / “Boss hideout under attack”
- Tod (gab es schon): „Bossversteck zerstört. Der Boss ist tot, seine Boni sind weg.“ / “Boss hideout destroyed. The boss is dead, the bonuses are gone.”
- Vom gegnerischen Boss nennt das Infofenster nur die Spanne („+10 bis 30 %“), damit es seinen Standort nicht verrät.
- Namen: Kartellboss / Cartel boss, Präsident / President, Ölbaron / Oil baron, Comandante / Comandante

## Stark und schwach gegen

- **Stark:** in gut gehaltenen Vierteln nahe der Front, bei früher Kontrolle über Häuser.
- **Schwach gegen:** Aufklärung, schnelle Überfälle, Waffen gegen Häuser (stürzt das Haus ein, stirbt er).
- **Radaraufklärung (Bene 01.01.2027):** Liegt er im Kreis des Schlags, sehen Aufklärer und Besitzer ein Ausrufezeichen über ihm und bekommen Meldung und Ton (`public/vip-scan.js`, Blatt `taktik-radaraufklaerung.md`).
- **Luftschlag:** zwei Bomben zu 300 Schaden, das Versteck hält mehrere aus.
- **Atombombe:** Nur der direkte Treffer (Radius 900) tötet ihn. Die Druckwelle verschont im neuen Classic sein Versteck und dessen Haus. Sitzt er noch im Wagen, trifft sie ihn.
- **Hinweise für den Gegner:** Wachen vor dem Haus und geparkter Wagen, sobald er das Haus sieht. Kein Text, keine Markierung auf der Minikarte.

## Entscheidungen

Von Bene (01.01.2027):
- Jede Fraktion bekommt einen VIP, das übrige Spiel bleibt weitgehend wie jetzt.
- Ein toter VIP ist endgültig tot.

- Alle VIPs funktionieren vorerst wie der Kartellboss; nur das Versteck-Modell und das Auto hängen von der Fraktion ab. Autos: Lincoln-Cabriolet von 1961 mit Flaggen, gepanzerter SUV, Saab aus Vostokgorod; La Familia behält ihren.
- Der VIP von Terra Magnum ist der Präsident aus dem Menübild mit dem Wahlkampfplakat, neu modelliert; das Menübild zeigt jetzt dasselbe Modell.
- Aufklären kommt später.

Von der KI gewählt, noch nicht bestätigt:
- Namen, Figuren und Wachen der drei neuen VIPs, Gestaltung der Verstecke, Farben und Einzelheiten der Autos (keine Marken, keine Abzeichen)
- alle neuen VIPs, Boni und Zahlen, der Bonus nach Standort samt Dritteln und × 0,5 / 1 / 1,5
- die Druckwelle verschont das Versteck (vorgelegt, Bene sagte „Ja, bauen“)
- der Bot wählt sein Haus weiter ohne Blick auf den Standort
- keine zusätzliche Belohnung für den Abschuss: der dauerhafte Verlust reicht
- keine freien Bewegungsbefehle; Spähen läuft über einen Auftrag „Aufklären“ für ein Gebiet (eigene Karte)

Offen:
1. Ist × 1,5 an der Front genug Anreiz? Wegen des endgültigen Todes könnten alle hinten bleiben. Das zeigt nur das Spielen.

## Etappen

1. Bonus nach Standort, nur mit dem Kartellboss (gebaut; die Warnung gab es schon). Test `test/boss-site.test.ts`.
2. Prototyp der drei weiteren VIPs mit Figur, Auto und Versteck (gebaut). Test `test/vip-fraktionen.test.ts`. In der Kommandozentrale hat jeder VIP seine Karte, dazu sein Auto und sein Versteck; im Spiel bleibt er unverkäuflich (`VIP_CARDS` in `rt-cards.js`). Dort steht er in einer eigenen Reihe „VIP“ über Tier I, nicht in Tier II (Bene, 01.01.2027); in den Regeln behält er Tier II (Preis, Panzerung, Durchbruch-Punkte).
3. Auftrag „Aufklären“.
4. Eigene Boni je Fraktion.
