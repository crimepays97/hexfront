# Spawn-LKW

Stufe: neu (Probe). Nur im neuen Classic. Für live braucht es das Ja von Bene und Ben.

## Zweck
Ein beweglicher Spawnpunkt, der den Laufweg verkürzt, ohne dass man mitten im Kampf spawnen kann.

## Werte
Schlüssel `spw`, Tier II (3 Plätze), 100.000 $ im neuen Classic (Listenpreis 500.000), 50 Mikrochips nur bei Terra Magnum (Krasny Vektor: keine), 400 Leben, Tempo 80, Öl 2/s bei Krasny Vektor und 0,5/s bei Terra Magnum (Bene 27.12.2026, `fuelOf` in `sim.js`), keine Waffe, keine Stufen. Terra Magnum und Krasny Vektor; Nunca Voltar hat den großen Tunnelausgang, La Familia seit V708 das Rekrutierungshaus (`karte-rekrutierungshaus-708.md`). Regeln in `public/spawn-truck.js` (`SPW`).

- **Fahren:** folgt den ausgerückten eigenen Truppen von selbst, 500 hinter ihrer Mitte, höchstens bis kurz vor die Feldmitte (`supportStep` in `sim.js`). Boss, Leibwächter und Besatzungen zählen nicht.
- **Aufbau:** Befehl `truck`, 8 s, Abbau 4 s. Er steht dabei fest. Nur auf der eigenen Hälfte und ohne kampffähigen Gegner im Umkreis von 900.
- **Spawnen:** höchstens 10 Aufstellpunkte in 20 s, gezählt ab der ersten Einheit, nur Tier I und II. Was nicht passt, kommt im selben Zug aus der Basis. Steht ein Gegner näher als 900, kommt alles aus der Basis.
- **Auswahl:** nach dem Aufbau ist er der Spawnpunkt; im Fenster des LKW auf „Aus der Basis spawnen“ umschaltbar (`exitsel`, wie beim Tunnelausgang).
- **Anzahl:** einer je Spieler, nach dem Verlust 90 s Sperre.
- **Gegner:** sieht den aufgebauten LKW und 420 um ihn herum durch den Nebel.

## Spielertext
DE: Fahrbarer Spawnpunkt: fährt deiner Armee hinterher, höchstens bis zur Feldmitte. Aufgebaut kommen neue Einheiten aus Tier I und II dort heraus statt in der Basis. Ohne Waffe, hält wenig aus, und aufgebaut sieht ihn der Gegner.
EN: Mobile spawn point: drives behind your army, at most to the middle of the field. Once set up, new units of tier I and II come out there instead of at the base. No weapon, fragile, and the enemy sees it once it is set up.

## Stark und schwach gegen
Stark, wenn die eigene Armee eine Linie hält und Nachschub an Infanterie braucht. Schwach gegen Flankierer, Hubschrauber und Taktikschläge.

## Gehört nicht dazu
Andere Modi, Ranked, der Bot (er kauft ihn nicht), von Hand steuern.

## Entscheidungen
Bene (26.12.2026): „Ja, Probe bauen“ zum Vorschlag mit Aufbauzeit, Feldmitte, Abstand 900, 10 Punkten je 20 s, Tier I und II, einem LKW, 90 s Sperre, 100.000 $, nicht für Nunca Voltar. Auf Nachfrage zuerst keine Mikrochips, danach am selben Tag: bei Terra Magnum 50, sonst keine, weil Mikrochips die exklusive Ressource von Terra Magnum sind. Der LKW ist für alle nur ein Platzhalter; irgendwann bekommt jede Fraktion ihre eigene Spawn-Einheit.
Von der KI gewählt: Tier II, 400 Leben, Tempo 80, Rest der Bestellung kommt aus der Basis, Sichtkreis 420, Aussehen (Klappen, Rampe, Mast mit Flagge), der Bot kauft ihn nicht.
