# Schmuggler-Lager (V665)

Feature-Blatt: `docs/features/karte-schmuggler-lager-665.md`.

## Mittel
Ein Grundwert oder eine Tabelle reichten nicht: Der neue Weg (Lager, zurück, Kasse, neu laden) ist eine neue Regel. Das Lager selbst ist eine Zeile mehr in der Tabelle der Haus-Ausbauten (`UP` in `house-up.js`). Die alte Zahlung beim Durchbruch (`SMUG.pay`, Splitter beim Überqueren) ist entfernt, nicht zusätzlich liegen gelassen.

## Sinnprobe (nur La Familia)
(a) Anderes Spielgefühl: eine Pendelroute, die beide Seiten sehen und verteidigen oder angreifen. (b) Ohne die Regel wäre La Familia nur ärmer. (c) Gilt für ein Gebäude und eine Einheit. (d) „La Familia verdient Splitter-Geld, indem Schmuggler sie ins Lager bringen und an der Linie kassieren.“

## Ablauf
- `houseup {i, key:"depot"}` setzt `c.dp` = Spieler; `undepot` nimmt es zurück. `depotOf(b, spieler)` sucht es.
- `smuggleStep` (`rt.js`, nach dem Haus-Schritt): `u.sm` ist der Ort, zu dem er läuft, `u.sh` die Splitter am Mann, `u.dl` die abgelieferten, `u.tt` die Dauer seiner letzten Runde.
- `errand` (`sim.js`): läuft dorthin, schießt im Laufen, hält dafür nicht an. Aus der Stadt heraus erst zur Kante der eigenen Seite, weil die Wegsuche nur in der Stadt arbeitet.
- Haus genommen (`houseTaken`) oder eingestürzt: Lager weg.

## Einkommen
| Labor | $/s | netto | mit Doppelter Fracht netto |
|---|---|---|---|
| Stufe 1 | 2.000 | 1.500 | 2.500 |
| Stufe 2 | 4.000 | 2.500 | 4.500 |
| Stufe 3 | 8.000 | 3.000 | 7.000 |

Ohne Gegner gemessen, also die Decke. Der Boden ist 0 (Lager verloren oder Schmuggler abgefangen).

## Abschlussfeld
1. **Lager fällt, während er trägt:** er kehrt um, die Splitter gehen in den Vorrat, keine Zahlung.
2. **Zwei Lager im selben Moment bestellt:** die zweite Bestellung wird abgelehnt.
3. **Ablauf kurz nach dem Laden:** er lädt nicht, wenn die Restzeit kürzer ist als seine letzte Runde; was er beim Ablauf trägt, bleibt im Vorrat.

Test: `test/schmuggler-lager.test.ts`. Ohne Lager sind die Prüfsummen aus `tools/tactics-measure.mjs hash` unverändert.
