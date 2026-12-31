# Fahrzeuge: keine Gebäude, Panzer nur auf Straßen (neuer Classic)

Entscheidungen von Bene, 31.12.2026. Gilt nur im neuen Classic (`b.alt`).

- **Keine Gebäude:** Bodenfahrzeuge nehmen weder Häuser noch Tankstellen oder Funktürme ein und halten eine Einnahme auch nicht auf (`houses.js` `houseTaker`). Den Stadtplatz und die Abwurfkiste halten sie weiter.
- **Kein „Erobern“:** Fahrzeuge bekommen die Strategie nicht (`tactics.js` `tacFits`).
- **Panzer auf Straßen:** Kampfpanzer, Zar, Planierpanzer, Matador, Mosquito, Mastodon, Lobster, BTR-97, Panzerkarre und Búfalo fahren nur auf Straßen (`tank-road.js` `ROAD_BOUND`). Je Partie wird einmal ein Netz aus 50er-Zellen über die Straßen der Karte gelegt (gemalte Straßen und Brücken, Kurvenstraßen des Editors, die Straßenzüge von Außenposten und Vostokgorod). Wohin die Straße nicht führt, bleibt der Panzer am nächsten Straßenpunkt stehen; reicht sie nicht in Schussweite eines Gegners, marschiert er weiter. Eine Karte ohne durchgehende Straße bindet niemanden.
- Gebundene Panzer suchen keinen Weg um Häuser. Messung am 31.12.2026 (40 Panzer, drei Karten): Rechenzeit je Tick praktisch unverändert (die Wegfelder waren schon vorher für alle gemeinsam), auf Vostokgorod und Außenposten keine Wandkontakte mehr (vorher 0,9 % und 2,3 % der Zeit).
