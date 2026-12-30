# Auswertungsseite (Admin, Reiter „Auswertung“)

**Problem:** Die Admin-Seite zeigte nur grobe Summen in einer langen Liste. Was zu stark, zu schwach oder ungespielt ist, war nicht zu sehen.
**Intent:** Nach Live-Daten balancen, ohne aus wenigen Partien ein Urteil abzulesen.
**Goal:** `/admin` hat zwei Reiter. „Übersicht“ zeigt Abnahmen, wenige Kennzahlen und laufende Spiele. „Auswertung“ (`/admin#balance`) beantwortet ohne Klick: zu stark, zu schwach, spielt keiner. Jede Quote steht neben ihrer Partienzahl.

Daten: `GET /api/admin/balance` (Datenvertrag `auswertung-balance.md`). Die Seite ändert nichts am Server.

## Aufbau
- **Übersicht:** wartende Abnahmen (kompakt, Details im Fenster), Umschalter Angemeldete/Gäste/Alle, Kennzahlen, „Läuft gerade“, darunter alles Bisherige eingeklappt.
- **Auswertung:** Filter (Version, Modus, Zeitraum, Spielstärke, Spielart, Mindestzahl, Daten), drei Listen, Reiter Fraktionen, Einheiten, Forschung, Gebäude, Sonderschläge, Loadout, Datenlage, eingeklappt „Bisherige Zahlen“.
- Dateien: `public/admin-balance.js` (HTML aus reinen Funktionen), `public/admin-balance.css`, Test `test/admin-balance.test.ts`.

## Vorläufige Entscheidungen
- Siegquote als Punkt mit 95-%-Spanne, Achse 20 bis 80 %, Mittellinie 50 %. Unter der Mindestzahl grau, gestrichelt, „noch nicht aussagekräftig“.
- Orange = zu stark, blau = zu schwach, violett = spielt keiner, immer mit Zeichen und Text.
- Version: Standard „alle Versionen“, eine Auswahl wirkt als „ab Version“ (`verFrom`); gemischte Versionen werden angesagt. Zeitraum: 30 Tage.
- Echte Partien sind Standard. Beispieldaten nur per Auswahl, dann mit Banner über der Auswertung.
- „Gerade online“: die Seite ruft den Herzschlag `/api/online` mit einer festen Kennung je Browser und zieht sich selbst ab. Folge: Solange die Übersicht offen ist, zählt der Zähler im Spiel eins mehr; eine zweite Person auf der Admin-Seite zählt mit.
- Zu kurze (unter 2 min) und unbestätigte Partien bleiben draußen und stehen in der Datenlage; „auch ausgeschlossene mitzählen“ (`all=1`) ist standardmäßig aus.
- Die Modus-Knöpfe entstehen aus `MODES` in `admin-balance.js`; ein neuer Modus ist dort eine Zeile (der Server muss ihn kennen).
- Namen: Einheiten und Fraktionen aus den Tabellen `CARD`/`FAC` der Seite, Forschungen aus `research-tree.js`, Gebäude und Sonderschläge in `admin-balance.js`.

## Was der Schnittstelle fehlt
- **Wunsch:** `/api/admin` liefert ein Feld `online` (Zahl der offenen Tabs, ohne einen neuen einzutragen). `/api/online` kennt nur „ich bin da“, kein Abmelden; deshalb zählt die offene Übersicht im Spiel eins mehr.
- Kein Vergleich zweier Versionen in einem Abruf.
- `loadouts` ist leer, bis man in der Lobby eines wählen kann; die Wahlmöglichkeiten haben dann noch keine deutschen Namen.
- Kein Schaden, keine Abschüsse, keine Kosten je Einheit (nur in den bisherigen Zahlen).
- Keine Aufschlüsselung eines Eintrags nach Gegnerfraktion oder Spielstärke in einem Abruf.
- `/api/admin` hat keine exakte Gesamtzahl der Spiele: Die Historie liest die neuesten 3.000 Zeilen; ist das erreicht, steht „mindestens“ dabei.
- Kein Eintrag im Messprotokoll zum Beginn der neuen Zählung (gehört zur Erfassung).

## Prüfung
- Zahlen von Hand nachgerechnet: deckungsgleich. Fraktionsquote jetzt nur ab der Mindestzahl und mit Partienzahl, Grundmenge bei „Genutzt“ sichtbar.
- Vor staging zu beheben (Erfassung, nicht diese Seite): Flugplatz, Waffenfabrik und Drogenlabor werden nie erfasst; Forschungszentrum und Satellitenstation sind nicht baubar; Sandsäcke und HESCO werden nie erfasst; Gebäude zählen auch bei Fraktionen als Gelegenheit, die sie nicht bauen können.
