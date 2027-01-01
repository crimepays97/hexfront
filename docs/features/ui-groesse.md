# UI-Elemente in der Größe anpassen  (Datei: docs/features/ui-groesse.md)

**Seit 01.01.2027 entfernt (Bene):** Die Griffe zum Verschieben und Vergrößern und der Knopf „UI zurücksetzen“ sind weg, früher gespeicherte Plätze und Größen gelten nicht mehr. Die Größe der Oberfläche stellt man in den Optionen ein (`public/ui-scale.js`). Gebäude- und Forschungsfenster lassen sich weiter an ihrer Titelzeile ziehen. Alles Folgende ist Geschichte.

Wunsch, Bene (22.12.2026): „spieler erlauben, alle einzelnen UI-elemente im spiel durch click and drag größer oder kleiner zu machen und so auf seine bedürfnisse anzupassen“. Danach: „mach das ui-elemente ding bitte nochmal und beachte, dass ben neue regeln festgelegt hat“.

## Antworten
<!-- Alle sechs Fragen beantwortet, Antworten woertlich. -->
1. In welcher Partie hat dir das gefehlt? Welches Element war zu groß oder zu klein?
   Bene: „Geldanzeige ist zu klein während Einheitenleiste zu groß ist, das lässt sich schwer richtig balancen ohne individuelles tool“
2. Welche Entscheidung trifft der Spieler dadurch anders?
   Bene: „er trifft nicht unbedingt andere Entscheidungen, es geht hier vor allem um Bedienkomfort für die Augen“
3. Das hier macht fast dasselbe: warum nicht das verbessern? (Zur Wahl: 1. Bens Verschieben um eine Ecke zum Vergrößern ergänzen, 2. Regler in den Einstellungen)
   Bene: „erste variante bitte“
4. Wie kontert der Gegner das? (Hier: Kann sich jemand einen Vorteil verschaffen? Vorschlag Grenze etwa 60 % bis 160 %, von der KI gewählt)
   Bene: „nein, niemand kann sich einen vorteil verschaffen, aber eine begrenzung ist auch gut“
5. Was wird unübersichtlicher oder überflüssig? (Vorschlag der KI: Nachbarn weichen nicht aus, der Spieler schiebt selbst; Ecke nur sichtbar, wenn die Maus am Rand ist; „↺ UI“ setzt auch die Größen zurück; überflüssig wird nichts)
   Bene: „passt so“
6. Woran sehen wir im Test, dass es gut ist?
   Bene: „wir sehen dass es gut ist, wenn man es individuell auf die eigenen Bedürfnisse fürs Auge und Spielfluss anpassen kann“

## Urteil
In Vorhandenes einbauen (Urteil der KI, 22.12.2026): kein eigenes Werkzeug, sondern eine Erweiterung von `public/winmgr.js`. Dafür spricht: Bildschirme und Augen sind verschieden, ein fester Wert für alle passt nicht; niemand bekommt einen Vorteil. Dagegen spricht: Es ändert keine Entscheidung im Spiel, darf also im Gefecht nicht stören. Deshalb Griffe nur am Rand, feste Grenzen, ein Knopf für alles zurück. Umfang jetzt: Geld/Rohstoffe, Strategieleiste, Minikarte, Kaufleiste, Gebäudefenster, Forschung. Nicht dabei: Punkteanzeige und Knöpfe oben rechts.

## Einpassung
Andere Spiele: World of Warcraft hat einen „Edit Mode“; dort zieht man Elemente an ihren Platz und stellt die Größe je Element ein (Quelle: Suchergebnisse zu warcraft.wiki.gg/wiki/HUD_Edit_Mode und Anleitungen, nicht selbst nachgespielt). Unterschied hier: kein eigener Modus, die Griffe erscheinen am Rand des Elements, wie mit Bene besprochen.

Vorhanden und wiederverwendet: `public/winmgr.js` (Ben 19.12.2026) mit Speicher `hf-ui-layout-v1` und Knopf „↺ UI“. Beim Nachsehen gefunden: In der neuen Oberfläche (`body.ui2`, 21.12.2026) sind die Köpfe zum Ziehen ausgeblendet und `translate` ist gesperrt, Leisten und Geld waren dort nicht mehr verschiebbar. Das Verschieben kommt deshalb mit zurück, sonst könnte man Überdecktes nicht wegschieben.

## Spieltest
Lokal gebaut (V589), von Bene lokal angesehen. Von der KI im Browser geprüft: Geld 147 %, Leiste 60 % und nach dem Neuladen unverändert, verdeckte Strategieleiste hervorgezogen, Fenster bleibt beim Ziehen offen, „↺ UI“ stellt alles zurück.

Bene nach dem lokalen Ansehen (22.12.2026): „Es sieht sehr gut aus und hilft beim anpassen des layouts an den eigenen spielstil, jetzt push endlich“
