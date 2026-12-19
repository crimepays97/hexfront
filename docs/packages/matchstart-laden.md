# Paket: Matchstart ohne Ruckler (gemeinsamer Ladescreen, sauberer Countdown)

## Problem
Nach der Taktik-Wahl legt der Server den Start auf "jetzt + 3 s" fest (`begin()` in `src/game-room.ts`, `COUNTDOWN_MS`).
In genau diesen 3 s baut jeder Browser das Spielfeld zum ersten Mal auf. Gemessen am 19.12.2026 (Bot-Spiel, schneller PC,
Browser-Pane, Longtask-Beobachter + MutationObserver auf `#countdown`): ein Block von **1747 ms** und ein zweiter von **390 ms**
im Countdown. Die "3" wurde nie gezeigt, "2" und "1" erschienen **26 ms** nacheinander, "Los" nach 0,85 s.
Auf schwachen Geraeten oder bei langsamem Netz (Module nachladen) ist es schlimmer; zwei Spieler starten dazu ungleich.

## Intent
Beide Spieler sollen den Countdown komplett und gleichzeitig sehen und mit fertig aufgebautem Feld loslegen.

## Goal (pruefbar)
1. Im Countdown gibt es keinen Block ueber 100 ms (Longtask-Messung, gleicher Ablauf wie oben).
2. "3", "2", "1" erscheinen mit je ca. 1000 ms Abstand (MutationObserver-Messung, Abweichung unter 150 ms).
3. Beide Clients starten die Simulation zum selben Server-Zeitpunkt, auch wenn einer 10 s zum Laden braucht (Timeout 20 s).

## Plan (noch nicht gebaut, wartet auf Bens Wort)
1. Server: `begin()` setzt `g.loading = [bot?true:false, ...]` und `startAt = jetzt + 20 s` (Obergrenze). Neue Client-Nachricht `loaded`.
   Sind beide geladen (Bots zaehlen als geladen) oder laeuft der Timeout ab: `startAt = jetzt + COUNTDOWN_MS`, Zustand an alle senden
   (der Client uebernimmt neues `startAt` schon, siehe `rt-session.js` Zeile 47).
2. Client: sobald das Feld einmal gezeichnet wurde (erster `R.frame`), `loaded` senden. Bis dahin ein gemeinsamer Ladescreen
   "Spielfeld wird aufgebaut ... Warte auf Mitspieler" statt Countdown-Zahlen.
3. Aufwaermen waehrend der Taktik-Wahl (12-20 s Leerlauf): Modelle und Shader schon dort vorbereiten, damit der Block kleiner wird.
4. Tests: Server (beide geladen, Timeout, Bot, Zuschauer, Pause verschiebt `startAt`), Client-Messung wie oben.

## Stand
- 19.12.2026 (gebaut, V490 lokal): Server `loaded` + `LOAD_MAX_MS` 15 s (`src/game-room.ts`), Client Ladescreen sofort beim Eintreffen des Zustands (Nachrichten werden bis zum Aufbau in Reihenfolge gehalten), `loaded` nach 3 gezeichneten Bildern. Messung danach (Bot-Spiel, gleicher PC): Block 1799 ms + 371 ms liegen hinter dem Ladescreen, Countdown 3 / 2 / 1 / Los im Abstand von 1000 / 1002 / 1000 ms, kein Block im Countdown. Server-Test `test/rt-load-room.mjs` (beide melden: Countdown 3000 ms; einer fehlt: Start nach 15,2 s). Nicht gebaut: Aufwaermen waehrend der Taktik-Wahl (nur noetig, wenn der Ladescreen zu lange dauert), Zwei-Browser-Test auf zwei echten Geraeten.
- 19.12.2026: Messung und Plan. Gebaut ist nur die Menue-Ladezeit (Menue nach 0,6 s statt 2,9 s, Module parallel vorgeladen).
- Offen: Bens Freigabe fuer das Protokoll (Server-Nachricht `loaded`), danach Bau in der Reihenfolge 3 (Aufwaermen) -> 1/2 (Barriere).

## DoD
Messwerte vorher/nachher im Paket nachgetragen; Server-Tests gruen; zwei echte Browser-Tabs starten gleichzeitig.
