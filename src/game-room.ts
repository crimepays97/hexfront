import { DurableObject } from "cloudflare:workers";
import { applyAction, createGame, RuleError, toPublic } from "./game/logic";
import type { ClientMessage, GameState, PlayerId, ServerMessage } from "./game/types";

interface Attachment {
  seat: PlayerId | null;
}

/**
 * One Durable Object instance per match. It owns the authoritative game state,
 * persists it in its storage and talks to both players over hibernatable WebSockets.
 */
export class GameRoom extends DurableObject<Env> {
  private state: GameState | null = null;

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
      return send(ws, { type: "error", message: "Ungültige Nachricht." });
    }

    const game = await this.load();
    const att = ws.deserializeAttachment() as Attachment;

    if (msg.type === "join") {
      const seat = this.join(game, msg.name, msg.token);
      ws.serializeAttachment({ seat } satisfies Attachment);
      send(ws, { type: "joined", seat, token: seat === null ? undefined : game.players[seat]!.token });
      await this.save(game);
      return;
    }

    if (msg.type === "action") {
      if (att.seat === null) return send(ws, { type: "error", message: "Du schaust nur zu." });
      try {
        const next = applyAction(game, att.seat, msg.action);
        await this.save(next);
      } catch (err) {
        const message = err instanceof RuleError ? err.message : "Interner Fehler.";
        send(ws, { type: "error", message });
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
  private join(game: GameState, name: string, token?: string): PlayerId | null {
    const existing = game.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) return existing as PlayerId;

    const free = game.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    game.players[free] = {
      name: (name || `Spieler ${free + 1}`).slice(0, 24),
      token: crypto.randomUUID(),
    };
    if (game.players.every((p) => p !== null)) game.status = "playing";
    return free as PlayerId;
  }

  private async load(): Promise<GameState> {
    if (!this.state) {
      this.state = (await this.ctx.storage.get<GameState>("game")) ?? createGame();
    }
    return this.state;
  }

  private async save(game: GameState): Promise<void> {
    this.state = game;
    await this.ctx.storage.put("game", game);
    const payload = JSON.stringify({ type: "state", state: toPublic(game) } satisfies ServerMessage);
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(payload);
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: ServerMessage): void {
  ws.send(JSON.stringify(msg));
}
