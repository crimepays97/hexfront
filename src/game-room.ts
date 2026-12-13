import { DurableObject } from "cloudflare:workers";
import { createRt, rate, RT, rtAdvance, rtDo, tickIn, type RtLogEntry, type RtMatch } from "../public/rt.js";
import { botDue, botOrder, botPeriod } from "./rt-bot";

type Team = 0 | 1;

interface Attachment {
  seat: Team | null;
}

type ClientMessage =
  | { type: "join"; name?: string; token?: string }
  | { type: "name"; name: string }
  /** Play against the computer: it takes the free seat (lobby only). */
  | { type: "bot"; level?: string; lang?: string }
  | { type: "action"; action: unknown };

interface Player {
  name: string;
  token: string;
  bot?: "easy";
}

/** What the Durable Object stores. The running match is rebuilt from seed and log (the simulation is deterministic). */
interface Stored {
  v: number;
  phase: "lobby" | "play" | "over";
  players: [Player | null, Player | null];
  seed: number;
  /** Server time (ms) at which tick 0 of the match happens. */
  startAt: number;
  log: RtLogEntry[];
  winner: Team | null;
  /** Tick at which the match ended. */
  endTick: number;
}

/** Bumped when the rules change: a stored match of an older version restarts with the same players. */
export const VERSION = 100;
/** Countdown between "both players are here" and tick 0. */
export const COUNTDOWN_MS = 3_000;
/** The match is advanced and checked this often. */
const LOOP_MS = 250;
/** A match nobody is connected to for this long is ended (nobody can win it). */
const ABANDON_MS = 60_000;
/** Matches without activity and without connections are deleted after this time. */
export const EXPIRE_MS = 7 * 24 * 60 * 60 * 1000;
export const NAME_LENGTH = 16;

const cleanName = (n: unknown) => (typeof n === "string" ? n.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, NAME_LENGTH) : "");
const fresh = (): Stored => ({ v: VERSION, phase: "lobby", players: [null, null], seed: 0, startAt: 0, log: [], winner: null, endTick: 0 });

/**
 * One Durable Object per match. It owns the authoritative real-time match (public/rt.js, the same code the browsers
 * replay), advances it with a short alarm loop, and sends every connection the log of player actions plus the
 * server clock, so that the browsers can run the same simulation in step.
 */
export class GameRoom extends DurableObject<Env> {
  private g: Stored | null = null;
  private b: RtMatch | null = null;
  private lastSeen = Date.now();
  private botTick = -1;

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket", { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat: null } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** For the lobby: is exactly one player waiting here for an opponent? */
  async isWaiting(): Promise<boolean> {
    const g = await this.load();
    return g.phase === "lobby" && g.players.filter((p) => p !== null).length === 1 && this.online().some(Boolean);
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
    } catch {
      return send(ws, { type: "error", code: "bad" });
    }
    const g = await this.load();
    this.lastSeen = Date.now();

    if (msg?.type === "join") {
      const seat = this.join(g, cleanName(msg.name), msg.token);
      ws.serializeAttachment({ seat } satisfies Attachment);
      send(ws, { type: "joined", seat, token: seat === null ? undefined : g.players[seat]!.token });
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    const { seat } = ws.deserializeAttachment() as Attachment;
    if (seat === null) return send(ws, { type: "error", code: "spect" });

    if (msg?.type === "name") {
      g.players[seat]!.name = cleanName(msg.name);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "bot") {
      const free = g.players.findIndex((p) => p === null);
      // Only while waiting in the lobby, with a seat free, and only the easy bot exists.
      if (g.phase !== "lobby" || free === -1 || msg.level !== "easy") return send(ws, { type: "error", code: "bad" });
      g.players[free] = { name: msg.lang === "en" ? "Bot (easy)" : "Bot (leicht)", token: crypto.randomUUID(), bot: "easy" };
      this.startIfFull(g);
      await this.persist(g);
      this.broadcast();
      return;
    }

    if (msg?.type === "action") {
      if (g.phase !== "play") return send(ws, { type: "error", code: "bad" });
      const b = this.advance(g);
      const err = rtDo(b, seat, msg.action);
      if (err) return send(ws, { type: "error", code: err });
      g.log = b.log;
      await this.persist(g);
      this.broadcast();
    }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    // 1005/1006 are reserved and may not be sent back.
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "closing");
    } catch {
      // already closed
    }
    this.broadcast(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.broadcast(ws);
  }

  /** The loop: advances the match to the server clock, lets the bot order, ends the match, cleans up abandoned ones. */
  async alarm(): Promise<void> {
    const g = await this.load();
    const now = Date.now();
    if (g.phase === "play") {
      const b = this.advance(g);
      let changed = false;
      if (g.players.some((p) => p?.bot) && botDue(b) && this.botTick !== botPeriod(b)) {
        this.botTick = botPeriod(b);
        for (const t of [0, 1] as Team[]) if (g.players[t]?.bot) botOrder(b, t, Math.random);
        g.log = b.log;
        changed = true;
      }
      if (b.over) {
        g.phase = "over";
        g.winner = b.winner;
        g.endTick = b.tick;
        changed = true;
      } else if (!this.online().some((o, i) => o && !g.players[i]?.bot) && now - this.lastSeen > ABANDON_MS) {
        g.phase = "over";
        g.winner = null;
        g.endTick = b.tick;
        changed = true;
      }
      if (changed) {
        await this.persist(g);
        this.broadcast();
      } else this.broadcastSync();
      if (g.phase === "play") return void (await this.ctx.storage.setAlarm(now + LOOP_MS));
    }
    if (this.ctx.getWebSockets().length === 0) {
      const touched = (await this.ctx.storage.get<number>("touched")) ?? 0;
      if (now >= touched + EXPIRE_MS) {
        this.g = null;
        this.b = null;
        await this.ctx.storage.deleteAlarm();
        await this.ctx.storage.deleteAll();
        return;
      }
    }
    await this.ctx.storage.setAlarm(now + EXPIRE_MS);
  }

  /** Which seats have at least one open connection (a bot is always there). */
  private online(gone?: WebSocket): [boolean, boolean] {
    const on: [boolean, boolean] = [!!this.g?.players[0]?.bot, !!this.g?.players[1]?.bot];
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone || socket.readyState !== WebSocket.READY_STATE_OPEN) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      if (seat !== null) on[seat] = true;
    }
    return on;
  }

  /** Returns the seat for this player, reusing it if the token matches. */
  private join(g: Stored, name: string, token?: string): Team | null {
    const existing = g.players.findIndex((p) => p && token && p.token === token);
    if (existing !== -1) {
      if (name) g.players[existing]!.name = name;
      return existing as Team;
    }
    const free = g.players.findIndex((p) => p === null);
    if (free === -1) return null; // spectator
    g.players[free] = { name, token: crypto.randomUUID() };
    return free as Team;
  }

  private startIfFull(g: Stored): void {
    if (g.phase !== "lobby" || g.players.some((p) => p === null)) return;
    g.phase = "play";
    g.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    g.startAt = Date.now() + COUNTDOWN_MS;
    g.log = [];
    g.winner = null;
    this.b = null;
    this.botTick = -1;
  }

  /** The tick the match is at, by the server clock (negative during the countdown). */
  private tickNow(g: Stored): number {
    return Math.floor(((Date.now() - g.startAt) / 1000) * 60);
  }

  /** The running match, rebuilt from seed and log if needed, advanced to now. */
  private advance(g: Stored): RtMatch {
    if (!this.b) {
      this.b = createRt(g.seed);
      this.b.log = [...g.log];
    }
    if (g.phase === "play") rtAdvance(this.b, Math.max(0, this.tickNow(g)));
    return this.b;
  }

  private async load(): Promise<Stored> {
    if (!this.g) {
      const stored = await this.ctx.storage.get<Stored>("game");
      if (stored && stored.v !== VERSION) {
        // Stored by an older version of the rules: same players, new match.
        this.g = { ...fresh(), players: stored.players };
        this.startIfFull(this.g);
      } else this.g = { ...fresh(), ...stored };
      if (this.g.phase === "play") await this.ctx.storage.setAlarm(Date.now() + LOOP_MS);
    }
    return this.g;
  }

  private async persist(g: Stored): Promise<void> {
    this.g = g;
    await this.ctx.storage.put({ game: g, touched: Date.now() });
    await this.ctx.storage.setAlarm(Date.now() + (g.phase === "play" ? LOOP_MS : EXPIRE_MS));
  }

  /** Everything a browser needs to run the match itself: seed, start time, the log of actions, and the server clock. */
  private broadcast(gone?: WebSocket): void {
    const g = this.g;
    if (!g) return;
    const online = this.online(gone);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === gone) continue;
      const { seat } = socket.deserializeAttachment() as Attachment;
      try {
        send(socket, {
          type: "state",
          state: {
            v: g.v, ph: g.phase, seat, seed: g.seed, startAt: g.startAt, now: Date.now(), log: g.log,
            names: g.players.map((p) => p?.name ?? null), bots: g.players.map((p) => !!p?.bot), online,
            winner: g.winner, endTick: g.endTick, cfg: { tickSecs: RT.tickSecs },
          },
        });
      } catch {
        // socket already gone
      }
    }
  }

  /** A light message with the server clock and the money of both sides, so the browsers can keep their clocks in step and notice drift. */
  private broadcastSync(): void {
    const b = this.b;
    if (!b || !this.g) return;
    if (b.tick % 60 >= 15) return; // about once a second
    const msg = { type: "sync", now: Date.now(), tick: b.tick, money: b.money.map(Math.round), rate: [rate(b, 0), rate(b, 1)], tickIn: tickIn(b) };
    for (const socket of this.ctx.getWebSockets()) {
      try {
        send(socket, msg);
      } catch {
        // socket already gone
      }
    }
  }
}

function send(ws: WebSocket, msg: unknown): void {
  ws.send(JSON.stringify(msg));
}
