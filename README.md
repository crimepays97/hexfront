# Hexfront

Rundenbasiertes Strategiespiel für zwei Spieler, gebaut auf **Cloudflare Workers** und **Durable Objects**.

Jede Partie ist ein eigenes Durable Object (`GameRoom`). Es hält den maßgeblichen Spielstand, speichert ihn im Durable-Object-Storage und verteilt jede Änderung über WebSockets (Hibernation API) an beide Spieler und Zuschauer.

## Spielregeln (Startversion)

- 10 × 10 Felder, jeder Spieler hat 5 Einheiten.
- Pro Zug darf jede eigene Einheit einmal ziehen und einmal angreifen (Angriff beendet die Bewegung).
- Einheiten blockieren Felder, Bewegung nur orthogonal.
- Wer alle gegnerischen Einheiten besiegt, gewinnt.

| Einheit    | LP | Bewegung | Reichweite | Angriff |
|------------|----|----------|------------|---------|
| Infanterie | 10 | 2        | 1          | 4       |
| Bogenschütze | 6 | 2      | 3          | 3       |
| Kavallerie | 8  | 4        | 1          | 3       |

## Aufbau

```
src/
  index.ts         Worker: API-Routen und Weiterleitung an das Durable Object
  game-room.ts     Durable Object: Spielstand, Persistenz, WebSockets
  game/types.ts    Typen und Einheitenwerte
  game/logic.ts    Reine Spielregeln (ohne Cloudflare-Abhängigkeiten, gut testbar)
public/            Browser-Client (Canvas)
test/              Vitest-Tests der Spielregeln
```

### API

- `POST /api/games` → `{ "id": "…" }` legt eine neue Partie an.
- `GET /api/games/:id/ws` → WebSocket zur Partie.
  - Client → Server: `{ type: "join", name, token? }`, `{ type: "action", action }`
  - Server → Client: `joined`, `state`, `error`

Beim Beitritt bekommt jeder Spieler ein geheimes Token (im Browser gespeichert), mit dem er nach einem Reload seinen Platz zurückbekommt. Ab dem dritten Beitritt ist man Zuschauer.

## Entwicklung

```bash
npm install
npm run dev        # lokal unter http://localhost:8787
npm test           # Regeltests
npm run typecheck
npm run deploy     # nach `npx wrangler login`
```

Nach Änderungen an `wrangler.jsonc`: `npm run cf-typegen`.

## Ideen für die nächsten Schritte

- Gelände (Wald, Berge, Wasser) mit Bewegungskosten und Verteidigungsbonus
- Nebel des Krieges (Server schickt jedem Spieler nur, was er sieht)
- Ressourcen, Städte und Einheitenproduktion
- Zug-Timer über Durable-Object-Alarms
- Lobby und Matchmaking über ein zweites Durable Object
