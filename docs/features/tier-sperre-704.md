# Tier-Sperre  (Datei: docs/features/tier-sperre-704.md)

## Zweck
Ein Match im neuen Classic beginnt nur mit Tier-I-Einheiten. Stärkere Einheiten schaltet der Spieler für Geld frei.

## Werte
- Tier II, III und IV öffnen nacheinander für 150.000 $, 350.000 $ und 700.000 $ (`XP.tier`). Kein Punkt (V717) und keine Commander-Stufe (V721, beides Bene 28.12.2026). Punkte heben nur Einheitentypen.
- La Familia: Tier III (Búfalo, Matador, Halcón) hängt allein an der Forschung „Narco-Junta“.
- Kein Kauf für ein Tier ohne Einheiten: La Familia kauft bis II, Nunca Voltar bis III.
- Commander-Stufen: Stufe 2 bei 500.000 XP, Stufe 3 bei 2,3 Mio. XP, danach wie bisher.
- Code: Befehl `tierup`, `tierBuy` in `public/type-levels.js`, `tierShut` in `public/rt-cards.js`.

## Spielertext
Deutsch: „Dieses Tier ist noch gesperrt“, Knopf „Freischalten“. Englisch: die Fassung in denselben Textlisten.

## Ablauf
Gesperrte Karten tragen ein Schloss. Über dem nächsten Tier steht von Anfang an ein goldener Knopf, matt bei zu wenig Geld. Der Bot spart auf das nächste Tier und kauft Stufen nebenbei.

## Sieg
Unverändert.

## Gehört nicht dazu
Endless Spawn und Duo: Dort sind alle Tiers wie bisher offen.

## Entscheidungen
- Bene (27.12.2026): Start nur mit Tier I, Tiers nacheinander, La Familias Tier III nur über die Forschung.
- Bene (28.12.2026): Tiers und Einheitenstufen trennen. Grund: Mit etwa vier Punkten je Partie blieb Terra Magnum und Krasny Vektor bei allen Tiers nur einer für Einheiten, La Familia drei.
- Bene (28.12.2026, V721): Tiers nicht mehr an die Commander-Stufe knüpfen. Ersetzt die Stufen 2, 3, 4 aus V717.
- Geprüfte unangenehme Fälle (`test/tier-lock.test.ts`, `test/lagekarten-neu.test.ts`): übersprungene Tiers lassen sich später nachkaufen; der Punkt aus „Chefsache“ öffnet kein Tier; ein Tier nimmt keinen Punkt weg.
- Von der KI gewählt: die Zahlen der Commander-Stufen, das Verhalten des Bots, Schloss und Knopf.
