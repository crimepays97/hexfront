import { DurableObject } from "cloudflare:workers";
import { Action, applyAction, createGame, Game, RuleError, startIfFull, Team, view } from "./game/rules";

interface Attachment {
  seat: Team | null;
}

type ClientMessage = { type: "join"; name?: string; token?: string } | { type: "action"; action: Action };

/**
 * One Durable Object per match. It owns the authoritative game state, stores it
 * in Durable Object storage and sends each connection the view it may see,
 * over hibernatable WebSockets.
 */
export class GameRoom extends DurableObject<Env> {
  private game: Game | null = null;

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return send(ws, { type: "error", code: "bad" });
    }
    const game = await this.load();

    if (msg.type === "join") {
      const seat = this.join(game, msg.name ?? "", msg.token);
      ws.serializeAttachment({ seat } satisfies Attachment);
      send(ws, { type: "joined", seat, token: seat === null ? undefined : game.players[seat]!.token });
      startIfFull(game);
      await this.save(game);
      return;
    }

    if (msg.type === "action") {
      const { seat } = ws.deserializeAttachment() as Attachment;
      if (seat === null) return send(ws, { type: "error", code: "spect" });
      try {
        const next = applyAction(game, seat, msg.action);
        if (next !== game) await this.save(next);
      } catch (err) {
        if (!(err instanceof RuleError)) console.error(err);
        send(ws, { type: "error", code: err instanceof RuleError ? err.code : "bad" });
      }
    }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    // 1005/1006 are reserved and may not be sent back.
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closing");
    } catch {
      // already closed
    }
  }

  /** Returns the seat for this player, reusing it if the token matches. */
  private join(game: Game, name: string, token?: string): Team | null {
    const existing = game.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) return existing as Team;
    const free = game.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    game.players[free] = {
      name: (name || `Spieler ${free + 1}`).slice(0, 24),
      token: crypto.randomUUID(),
    };
    return free as Team;
  }

  private async load(): Promise<Game> {
    if (!this.game) this.game = (await this.ctx.storage.get<Game>("game")) ?? createGame();
    return this.game;
  }

  private async save(game: Game): Promise<void> {
    this.game = game;
    await this.ctx.storage.put("game", game);
    for (const socket of this.ctx.getWebSockets()) {
      const { seat } = socket.deserializeAttachment() as Attachment;
      try {
        send(socket, { type: "state", state: view(game, seat) });
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: unknown): void {
  ws.send(JSON.stringify(msg));
}
