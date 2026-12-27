# Tier-Sperre  (Datei: docs/features/tier-sperre-704.md)

## Zweck
Ein Match im neuen Classic beginnt nur mit Tier-I-Einheiten. Stärkere Einheiten kommen erst, wenn der Commander aufsteigt.

## Werte
- Tier II, III und IV öffnen nacheinander, je ein Commander-Punkt und Geld: 150.000 $, 350.000 $, 700.000 $ (`XP.tier`, Bene 27.12.2026: „es muss so viel kosten, dass man abwägen muss“; Zahlen von der KI, etwa der Preis der Stufe, die derselbe Punkt sonst kaufen könnte). Derselbe Punkt kann stattdessen einen Einheitentyp um eine Stufe heben.
- La Familia: Tier III (Búfalo, Matador, Halcón) hängt allein an der Forschung „Narco-Junta“ und kostet keinen Punkt.
- Kein Punkt für ein Tier ohne Einheiten: La Familia öffnet mit Punkten bis II, Nunca Voltar bis III.
- Commander-Stufen: Stufe 2 bei 500.000 XP, Stufe 3 bei 2,3 Mio. XP, danach wie bisher.
- Code: Befehl `tierup`, `tierBuy` in `public/type-levels.js`, `tierShut` in `public/rt-cards.js`.

## Spielertext
Deutsch: „Dieses Tier ist noch gesperrt“, Knopf „Freischalten“. Englisch: die Fassung in denselben Textlisten.

## Ablauf
Gesperrte Karten tragen ein Schloss. Sobald ein Punkt frei ist, steht über dem nächsten Tier ein goldener Knopf. Der Bot öffnet erst alle Tiers und kauft dann Stufen.

## Sieg
Unverändert.

## Gehört nicht dazu
Endless Spawn und Duo: Dort sind alle Tiers wie bisher offen.

## Entscheidungen
- Bene (27.12.2026): Start nur mit Tier I, Tiers nacheinander, La Familias Tier III nur über die Forschung.
- Von der KI gewählt: die Zahlen der Commander-Stufen, das Verhalten des Bots, Schloss und Knopf.
