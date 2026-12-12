import { DurableObject } from "cloudflare:workers";
import { botLogLine } from "./bot-log";
import { mulberry32 } from "./bot";
import { runBots } from "./bot-run";
import { Action, applyAction, cleanName, createGame, Game, RuleError, startIfFull, Team, timeUp, VERSION, view } from "./game/rules";

interface Attachment {
  seat: Team | null;
}

type ClientMessage =
  | { type: "join"; name?: string; token?: string }
  | { type: "name"; name: string }
  /** Play against the computer: it takes the free seat (lobby only). */
  | { type: "bot"; level?: string; lang?: string }
  | { type: "action"; action: Action };

export const DEPLOY_MS = 180_000;
/** Extra time after the battle's own length before the server ends it without a player. */
const BATTLE_GRACE_MS = 10_000;
/** Matches without activity and without connections are deleted after this time. */
export const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * One Durable Object per match. It owns the authoritative game state, stores it
 * in Durable Object storage and sends each connection the view it may see,
 * over hibernatable WebSockets. Its alarm serves the phase time limits and the
 * clean-up of abandoned matches.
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

  /** For the lobby: is exactly one player waiting here for an opponent? */
  async isWaiting(): Promise<boolean> {
    const game = await this.load();
    const taken = game.players.filter((p) => p !== null).length;
    return game.phase === "lobby" && taken === 1 && this.online().some(Boolean);
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return send(ws, { type: "error", code: "bad" });
    }
    const game = await this.load();

    if (msg?.type === "join") {
      const seat = this.join(game, cleanName(msg.name), msg.token);
      ws.serializeAttachment({ seat } satisfies Attachment);
      send(ws, { type: "joined", seat, token: seat === null ? undefined : game.players[seat]!.token });
      startIfFull(game);
      await this.save(game);
      return;
    }

    const { seat } = ws.deserializeAttachment() as Attachment;
    if (seat === null) return send(ws, { type: "error", code: "spect" });

    if (msg?.type === "name") {
      game.players[seat]!.name = cleanName(msg.name);
      await this.save(game);
      return;
    }

    if (msg?.type === "bot") {
      const free = game.players.findIndex((p) => p === null);
      // Only while waiting in the lobby, with a seat free, and only the easy bot exists so far.
      if (game.phase !== "lobby" || free === -1 || msg.level !== "easy") return send(ws, { type: "error", code: "bad" });
      game.players[free] = { name: msg.lang === "en" ? "Bot (easy)" : "Bot (leicht)", token: crypto.randomUUID(), bot: "easy" };
      startIfFull(game);
      await this.save(game);
      return;
    }

    if (msg?.type === "action") {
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
    await this.left(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.left(ws);
  }

  async alarm(): Promise<void> {
    const game = await this.load();
    if (game.deadline !== null && Date.now() >= game.deadline) {
      game.deadline = null;
      await this.save(timeUp(game));
      return;
    }
    if (game.deadline === null && this.ctx.getWebSockets().length === 0) {
      const touched = (await this.ctx.storage.get<number>("touched")) ?? 0;
      if (Date.now() >= touched + EXPIRE_MS) {
        this.game = null;
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.deleteAll();
        return;
      }
    }
    await this.ctx.storage.setAlarm(game.deadline ?? Date.now() + EXPIRE_MS);
  }

  /** A connection is gone: tell the others and pause the deployment clock. */
  private async left(ws: WebSocket): Promise<void> {
    const { seat } = ws.deserializeAttachment() as Attachment;
    if (seat === null) return;
    await this.save(await this.load(), ws);
  }

  /** Which seats have at least one open connection. */
  private online(gone?: WebSocket, game: Game | null = this.game): [boolean, boolean] {
    // A computer opponent is always there.
    const on: [boolean, boolean] = [!!game?.players[0]?.bot, !!game?.players[1]?.bot];
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone || socket.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      if (seat !== null) on[seat] = true;
    }
    return on;
  }

  /** Returns the seat for this player, reusing it if the token matches. */
  private join(game: Game, name: string, token?: string): Team | null {
    const existing = game.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) {
      if (name) game.players[existing]!.name = name;
      return existing as Team;
    }
    const free = game.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    game.players[free] = { name, token: crypto.randomUUID() };
    return free as Team;
  }

  private async load(): Promise<Game> {
    if (!this.game) {
      const stored = await this.ctx.storage.get<Game>("game");
      if (stored && stored.v !== VERSION) {
        // Stored by an older version of the rules: same players, new match.
        this.game = { ...createGame(), players: stored.players };
        startIfFull(this.game);
      } else this.game = { ...createGame(), ...stored };
    }
    return this.game;
  }

  private async save(game: Game, gone?: WebSocket): Promise<void> {
    // Log a battle that just ended (game with a bot), then let the bots play their part.
    const logEnd = (before: Game, after: Game) => {
      const line = botLogLine(before, after);
      if (line) console.log(line);
    };
    if (this.game && this.game !== game) logEnd(this.game, game);
    game = runBots(game, mulberry32(crypto.getRandomValues(new Uint32Array(1))[0]), { onBattleEnd: logEnd });
    const online = this.online(gone, game);
    const now = Date.now();
    if (game.phase === "dep") {
      // The deployment clock only runs while both players are connected.
      if (!online[0] || !online[1]) game.deadline = null;
      else game.deadline ??= now + DEPLOY_MS;
    } else if (game.phase === "bat") {
      // Orders during the battle change its length.
      game.deadline = game.startAt + game.battleSecs * 1000 + BATTLE_GRACE_MS;
    } else {
      game.deadline = null;
    }
    this.game = game;
    await this.ctx.storage.put({ game, touched: now });
    await this.ctx.storage.setAlarm(game.deadline ?? now + EXPIRE_MS);
    const timeLeft = game.deadline === null ? null : game.deadline - now;
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      try {
        send(socket, { type: "state", state: { ...view(game, seat), online, timeLeft } });
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: unknown): void {
  ws.send(JSON.stringify(msg));
}
