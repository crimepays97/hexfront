# Anzeige: wie viele Spieler gerade online sind

**Problem:** Beim „Gegner suchen“ sieht man nicht, ob überhaupt jemand da ist. Spieler wissen nicht, ob sich das Warten lohnt.
**Intent:** Ben will, dass man während der Gegnersuche sieht, wie viele andere Spieler gerade auf der Seite sind, im Menü oder im Spiel.
**Goal (prüfbar):** (1) Während der Gegnersuche steht „N Spieler online“ (Deutsch und Englisch). (2) Gezählt wird jeder offene Tab auf der Seite, egal ob Menü, Suche oder Spiel, jeder Tab einmal. (3) Ein Tab, der geschlossen wird oder im Hintergrund liegt, fällt nach spätestens 90 Sekunden heraus. (4) Der Verbrauch bleibt klein: ein Aufruf je Tab alle 45 Sekunden, keiner bei verstecktem Tab. (5) Test für Zählen und Ablaufen, Screenshot der Anzeige.

Auftrag von Ben, 19.12.2026 (zusätzlicher Wunsch während der Arbeit an Handy-Bedienung): „Während man Gegner sucht hätte ich gerne, dass man sieht wie viele andere Spieler gerade auf der Seite (also online im Spiel sind, egal ob im Menü oder in Game, falls das geht)“.

## 1. Befund (Bestand, `src/index.ts`, `wrangler.jsonc`)

- Die Gegnersuche läuft über das Durable Object `Lobby` (`POST /api/match`, eine Lobby `main`).
- Es gibt keine Anwesenheitszählung. Verbindungen zu Spielen (`/api/games/<id>/ws`) zählen nur Spieler in einem Match, nicht die im Menü.

## 2. Plan

1. Server: `POST /api/online` mit zufälliger Tab-Kennung. Die Lobby merkt sich Kennung und Zeit, antwortet mit der Zahl der Kennungen der letzten 90 Sekunden und räumt Alte weg. Staging-Sperre wie bei den anderen Aufrufen.
2. Client: ein Herzschlag alle 45 Sekunden, nur bei sichtbarem Tab, im Menü, in der Suche und im Spiel (eine Stelle). Antwort wird in einer Variable gehalten.
3. Anzeige: Zeile in der Suchansicht „N Spieler online“; bei 1 „Nur du bist gerade online“.
4. Test: Zählen, Ablaufen, doppelte Kennung; Browser-Screenshot.

## 3. Offene Annahmen (Entscheidung durch Ben, sonst gilt die Voreinstellung)

- Die Zahl enthält dich selbst (Voreinstellung: ja).
- Auf der Startseite selbst wird die Zahl nicht gezeigt, nur bei der Suche (so gewünscht).

## 4. Stand

- 19.12.2026 (gebaut, V490 lokal): `src/presence.ts` (`touch`, 90 s, Obergrenze 5000), `Lobby.online`, `POST /api/online?id=`, Client `public/online.js` (Herzschlag 45 s, nur sichtbar), Zeile im Fenster "Warte auf Mitspieler" (`waiting.js`, `.wx-on`). Test `test/presence.test.ts` (4 Faelle), Screenshot "Nur du bist gerade online" geprueft. Zaehlt sich selbst. Je Herzschlag ein Speicher-Schreibzugriff der Lobby (bei 50 Tabs etwa 1 pro Sekunde): bei Bedarf spaeter auf Zwischenspeicher im Arbeitsspeicher umstellen.

- 19.12.2026: Wunsch aufgenommen, Befund erhoben, noch nicht gebaut. Reihenfolge: nach dem Touch-Teil.
