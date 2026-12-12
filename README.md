# Hexfront

Rundenbasierter Taktik-Auto-Battler für **zwei Spieler** im Browser, gebaut auf **Cloudflare Workers** und **Durable Objects**.

Beide Spieler werben gleichzeitig in ihrer Basis Soldaten an, bewaffnen sie, kaufen und bemannen Geräte, stellen alles in ihrer Hälfte auf und klicken auf „Bereit“. Dann kämpfen die Einheiten automatisch. Die Aufstellung dauert höchstens 180 Sekunden. Ein Klick auf eine Einheit zeigt ihre Werte; Käufe, Verkäufe und Forschung lassen sich bis zum Kampf rückgängig machen (Strg+Z / Strg+Y). Einen Mitspieler findest du über den Einladungslink oder über „Gegner suchen“. Wer verliert, dessen Basis nimmt Schaden. Wer die gegnerische Basis auf 0 bringt, gewinnt.

Gebäude stehen als Module hinter der Basis: Ein Klick auf die Kaserne rekrutiert, ein Klick auf die gebaute Waffenfabrik öffnet die Produktion. Unter „Rekrutieren“ wirbst du Soldaten und Arbeiter an, unter „Waffen“ bewaffnest du sie. Arbeiter erhöhen die Einnahmen, die jede Runde wachsen. In der Kaserne gibt es den Luftschlag, das Wirtschaftsgebäude zeigt die (noch wirkungslosen) Skill-Trees. Gekaufte und produzierte Waffen liegen in einem gemeinsamen Lager; neue Soldaten marschieren in den Hof, wo du sie anklicken, benennen und ausrüsten kannst. Die Waffenfabrik baut Waffen für ein Fünftel des Ladenpreises, auf Wunsch mit Zielfernrohr, Schnellfeuer oder panzerbrechender Munition. Während des Kampfes lassen sich eigene Einheiten per Klick zurückziehen oder evakuieren.

## So funktioniert es

- **Server** (`GameRoom`, ein Durable Object pro Partie) verwaltet Geld, Einheiten, Upgrades, Runden und Basis-HP und speichert alles im Durable-Object-Storage. Jeder Spieler bekommt nur seine eigene Sicht: Neue gegnerische Einheiten bleiben bis zum Kampf verborgen.
- **Kampf**: Der Server berechnet ihn selbst (`public/sim.js`). Beide Browser zeigen dieselbe deterministische Simulation mit demselben Zufalls-Seed; sobald ein Spieler sie gesehen oder übersprungen hat, beginnt die nächste Runde.
- **Client** (`public/game.js`): 2,5D-Canvas-Grafik mit Kamera, Sound und den Sprachen Deutsch, Englisch und Chinesisch. Spieler 2 sieht das Feld gedreht, die eigene Seite ist immer links.

## Aufbau

```
src/
  index.ts          Worker: POST /api/games und /api/match, WebSocket /api/games/:id/ws, statische Dateien
  game-room.ts      Durable Object: Spielstand, Persistenz, WebSockets
  game/rules.ts     Spielregeln (rein, testbar)
  lobby.ts          Durable Object: Matchmaking
public/
  index.html        Oberfläche
  game.js           Bedienung, Netzwerk, Effekte
  base.js           Basis: Rekrutierung, Fuhrpark, Werte-Kasten
  yard.js           Hof und Parkplatz hinter der Basis
  sim.js            Kampfsimulation (Server und Browser)
test/rules.test.ts  Regel- und Simulationstests
test/e2e.mjs        Zwei-Browser-Test
ROADMAP.md          Erledigtes und offene Aufgaben
```

## Entwicklung

```bash
npm install
npm run dev        # http://localhost:8787 – den Einladungslink in einem zweiten Fenster öffnen
npm test
npm run test:e2e   # bei laufendem npm run dev, nutzt das installierte Chrome
npm run typecheck
```

Deployment: Jeder Push auf `main` wird über Cloudflare Workers Builds automatisch veröffentlicht.
