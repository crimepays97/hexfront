# Hexfront – Wüstenfront

Rundenbasierter Taktik-Auto-Battler für **zwei Spieler** im Browser, gebaut auf **Cloudflare Workers** und **Durable Objects**.

Beide Spieler kaufen gleichzeitig Einheiten, stellen sie in ihrer Hälfte auf und klicken auf „Bereit“. Dann kämpfen die Einheiten automatisch. Wer verliert, dessen Basis nimmt Schaden. Wer die gegnerische Basis auf 0 bringt, gewinnt.

## So funktioniert es

- **Server** (`GameRoom`, ein Durable Object pro Partie) verwaltet Vorrat, Einheiten, Upgrades, Runden und Basis-HP und speichert alles im Durable-Object-Storage. Jeder Spieler bekommt nur seine eigene Sicht: Neue gegnerische Einheiten bleiben bis zum Kampf verborgen.
- **Kampf**: Beide Browser simulieren ihn mit demselben Zufalls-Seed. Der zuerst fertige Browser meldet die Überlebenden, und der Server wertet die Runde aus.
- **Client** (`public/game.js`): 2,5D-Canvas-Grafik mit Kamera, Sound und den Sprachen Deutsch, Englisch und Chinesisch. Spieler 2 sieht das Feld gedreht, die eigene Seite ist immer links.

## Aufbau

```
src/
  index.ts          Worker: POST /api/games, WebSocket /api/games/:id/ws, statische Dateien
  game-room.ts      Durable Object: Spielstand, Persistenz, WebSockets
  game/rules.ts     Spielregeln (rein, testbar)
public/
  index.html        Oberfläche
  game.js           Grafik, Simulation, Netzwerk
test/rules.test.ts  Regeltests
ROADMAP.md          Erledigtes und offene Aufgaben
```

## Entwicklung

```bash
npm install
npm run dev        # http://localhost:8787 – den Einladungslink in einem zweiten Fenster öffnen
npm test
npm run typecheck
```

Deployment: Jeder Push auf `main` wird über Cloudflare Workers Builds automatisch veröffentlicht.
