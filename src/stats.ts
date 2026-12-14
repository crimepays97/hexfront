import { DurableObject } from "cloudflare:workers";

/** One finished match, as the room reports it. `uids` / `names` are indexed by seat; uid is null for a guest or a bot. */
export interface MatchResult {
  /** Unique per match (room id + seed), so a repeated report does not count twice. */
  id: string;
  winner: 0 | 1;
  uids: [string | null, string | null];
  names: [string, string];
  /** "human", or "bot:<level>" for a match against the computer. */
  kind: string;
}

export interface Profile {
  wins: number;
  losses: number;
  botWins: number;
  botLosses: number;
  recent: { ts: number; opp: string; won: boolean; kind: string }[];
}

/**
 * Win/loss numbers of the signed-in players. One Durable Object (SQLite storage), so no database has to be set up on the account.
 * Only a match whose result both browsers agreed on reaches it (game-room.ts).
 */
export class Stats extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS users (
        uid TEXT PRIMARY KEY, name TEXT NOT NULL, avatar TEXT,
        wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0,
        bot_wins INTEGER NOT NULL DEFAULT 0, bot_losses INTEGER NOT NULL DEFAULT 0)`);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS matches (
        id TEXT NOT NULL, uid TEXT NOT NULL, ts INTEGER NOT NULL, opp TEXT NOT NULL, won INTEGER NOT NULL, kind TEXT NOT NULL,
        PRIMARY KEY (id, uid))`);
      ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS matches_uid ON matches (uid, ts DESC)");
    });
  }

  upsertUser(uid: string, name: string, avatar: string | null): void {
    this.ctx.storage.sql.exec(
      "INSERT INTO users (uid, name, avatar) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET name = excluded.name, avatar = excluded.avatar",
      uid, name, avatar,
    );
  }

  /** Counts a match for each signed-in player in it. Returns false if it was counted before. */
  record(r: MatchResult): boolean {
    const sql = this.ctx.storage.sql;
    const bot = r.kind.startsWith("bot");
    let counted = false;
    for (const seat of [0, 1] as const) {
      const uid = r.uids[seat];
      if (!uid) continue;
      const won = r.winner === seat;
      const ins = sql.exec("INSERT OR IGNORE INTO matches (id, uid, ts, opp, won, kind) VALUES (?, ?, ?, ?, ?, ?)", r.id, uid, Date.now(), r.names[1 - seat], won ? 1 : 0, r.kind);
      if (ins.rowsWritten === 0) continue; // already there
      counted = true;
      const col = bot ? (won ? "bot_wins" : "bot_losses") : won ? "wins" : "losses";
      sql.exec(`INSERT INTO users (uid, name, ${col}) VALUES (?, ?, 1) ON CONFLICT(uid) DO UPDATE SET ${col} = ${col} + 1`, uid, r.names[seat]);
    }
    return counted;
  }

  profile(uid: string): Profile {
    const sql = this.ctx.storage.sql;
    const u = sql.exec("SELECT wins, losses, bot_wins, bot_losses FROM users WHERE uid = ?", uid).toArray()[0] as Record<string, number> | undefined;
    const recent = sql.exec("SELECT ts, opp, won, kind FROM matches WHERE uid = ? ORDER BY ts DESC LIMIT 15", uid).toArray() as { ts: number; opp: string; won: number; kind: string }[];
    return {
      wins: u?.wins ?? 0, losses: u?.losses ?? 0, botWins: u?.bot_wins ?? 0, botLosses: u?.bot_losses ?? 0,
      recent: recent.map((m) => ({ ts: m.ts, opp: m.opp, won: !!m.won, kind: m.kind })),
    };
  }
}
