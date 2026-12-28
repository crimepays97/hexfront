# Tier-Sperre  (Datei: docs/features/tier-sperre-704.md)

## Zweck
Ein Match im neuen Classic beginnt nur mit Tier-I-Einheiten. Stärkere Einheiten kommen erst, wenn der Commander aufsteigt.

## Werte
- Tier II, III und IV öffnen nacheinander für 150.000 $, 350.000 $ und 700.000 $ (`XP.tier`), ab Commander-Stufe 2, 3 und 4 (`XP.tierLv`). Kein Punkt (Bene 28.12.2026, V717; vorher Punkt und Geld). Punkte heben nur Einheitentypen.
- La Familia: Tier III (Búfalo, Matador, Halcón) hängt allein an der Forschung „Narco-Junta“.
- Kein Kauf für ein Tier ohne Einheiten: La Familia kauft bis II, Nunca Voltar bis III.
- Commander-Stufen: Stufe 2 bei 500.000 XP, Stufe 3 bei 2,3 Mio. XP, danach wie bisher.
- Code: Befehl `tierup`, `tierBuy` in `public/type-levels.js`, `tierShut` in `public/rt-cards.js`.

## Spielertext
Deutsch: „Dieses Tier ist noch gesperrt“, Knopf „Freischalten“. Englisch: die Fassung in denselben Textlisten.

## Ablauf
Gesperrte Karten tragen ein Schloss. Sobald die Commander-Stufe reicht, steht über dem nächsten Tier ein goldener Knopf. Der Bot öffnet erst alle Tiers und kauft dann Stufen.

## Sieg
Unverändert.

## Gehört nicht dazu
Endless Spawn und Duo: Dort sind alle Tiers wie bisher offen.

## Entscheidungen
- Bene (27.12.2026): Start nur mit Tier I, Tiers nacheinander, La Familias Tier III nur über die Forschung.
- Bene (28.12.2026): Tiers und Einheitenstufen trennen. Grund: Mit etwa vier Punkten je Partie blieb Terra Magnum und Krasny Vektor bei allen Tiers nur einer für Einheiten, La Familia drei.
- Von der KI gewählt (V717): Commander-Stufen 2, 3, 4, damit kein Tier früher kommt als bisher. Geprüfte unangenehme Fälle (`test/tier-lock.test.ts`, `test/lagekarten-neu.test.ts`): übersprungene Tiers lassen sich später nachkaufen; der Punkt aus „Chefsache“ öffnet kein Tier; ein Tier nimmt keinen Punkt weg.
- Von der KI gewählt: die Zahlen der Commander-Stufen, das Verhalten des Bots, Schloss und Knopf.
