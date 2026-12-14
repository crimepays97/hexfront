import { DurableObject } from "cloudflare:workers";
import { addTotals, type Flat } from "../public/match-stats.js";

/** One finished match, as the room reports it. `uids` / `names` are indexed by seat; uid is null for a guest or a bot. */
export interface MatchResult {
  /** Unique per match (room id + seed), so a repeated report does not count twice. */
  id: string;
  winner: 0 | 1;
  uids: [string | null, string | null];
  /** The account of the opponent of seat 0 and of seat 1 (null: guest or bot). */
  oppUids?: [string | null, string | null];
  names: [string, string];
  /** "human", or "bot:<level>" for a match against the computer. */
  kind: string;
  /** Statistics of both teams (flat tables, see match-stats.js), or null when the two browsers did not agree. */
  stats?: [Flat, Flat] | null;
  /** Length of the match in seconds. */
  dur?: number;
}

export interface Profile {
  wins: number;
  losses: number;
  botWins: number;
  botLosses: number;
  recent: { ts: number; opp: string; won: boolean; kind: string; dur: number }[];
}

export interface FullProfile extends Profile {
  name: string;
  avatar: string | null;
  /** Sums of all counted matches (keys as in match-stats.js; m.<key> is the best single match). */
  totals: Flat;
  /** Per opponent: human players by name (account id when known) and the bots by level. */
  opponents: { key: string; name: string; kind: "human" | "bot"; wins: number; losses: number }[];
  streak: { current: number; best: number };
  /** Seconds of the shortest win and of the longest match. */
  fastestWin: number;
  longest: number;
  playedSecs: number;
}

export interface BoardRow { uid: string; name: string; avatar: string | null; wins: number; losses: number; botWins: number; botLosses: number; kills: number; income: number; secs: number }

/**
 * Win/loss numbers of the signed-in players. One Durable Object (SQLite storage), so no database has to be set up on the account.
 * Only a match whose result both browsers agreed on reaches it (game-room.ts).
 */
export class Stats extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const sql = ctx.storage.sql;
      sql.exec(`CREATE TABLE IF NOT EXISTS users (
        uid TEXT PRIMARY KEY, name TEXT NOT NULL, avatar TEXT,
        wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0,
        bot_wins INTEGER NOT NULL DEFAULT 0, bot_losses INTEGER NOT NULL DEFAULT 0)`);
      sql.exec(`CREATE TABLE IF NOT EXISTS matches (
        id TEXT NOT NULL, uid TEXT NOT NULL, ts INTEGER NOT NULL, opp TEXT NOT NULL, won INTEGER NOT NULL, kind TEXT NOT NULL,
        PRIMARY KEY (id, uid))`);
      sql.exec("CREATE INDEX IF NOT EXISTS matches_uid ON matches (uid, ts DESC)");
      for (const col of ["opp_uid TEXT", "dur INTEGER NOT NULL DEFAULT 0"]) {
        try { sql.exec(`ALTER TABLE matches ADD COLUMN ${col}`); } catch { /* already there */ }
      }
      sql.exec("CREATE TABLE IF NOT EXISTS totals (uid TEXT PRIMARY KEY, data TEXT NOT NULL)");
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
      const ins = sql.exec("INSERT OR IGNORE INTO matches (id, uid, ts, opp, won, kind, opp_uid, dur) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        r.id, uid, Date.now(), r.names[1 - seat], won ? 1 : 0, r.kind, r.oppUids?.[seat] ?? null, Math.max(0, Math.round(r.dur ?? 0)));
      if (ins.rowsWritten === 0) continue; // already there
      counted = true;
      const col = bot ? (won ? "bot_wins" : "bot_losses") : won ? "wins" : "losses";
      sql.exec(`INSERT INTO users (uid, name, ${col}) VALUES (?, ?, 1) ON CONFLICT(uid) DO UPDATE SET ${col} = ${col} + 1`, uid, r.names[seat]);
      if (r.stats) {
        const row = sql.exec("SELECT data FROM totals WHERE uid = ?", uid).toArray()[0] as { data: string } | undefined;
        let cur: Flat = {};
        try { cur = row ? (JSON.parse(row.data) as Flat) : {}; } catch { cur = {}; }
        const next = addTotals(cur, r.stats[seat]);
        sql.exec("INSERT INTO totals (uid, data) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET data = excluded.data", uid, JSON.stringify(next));
      }
    }
    return counted;
  }

  profile(uid: string): Profile {
    const sql = this.ctx.storage.sql;
    const u = sql.exec("SELECT wins, losses, bot_wins, bot_losses FROM users WHERE uid = ?", uid).toArray()[0] as Record<string, number> | undefined;
    const recent = sql.exec("SELECT ts, opp, won, kind, dur FROM matches WHERE uid = ? ORDER BY ts DESC LIMIT 15", uid).toArray() as { ts: number; opp: string; won: number; kind: string; dur: number }[];
    return {
      wins: u?.wins ?? 0, losses: u?.losses ?? 0, botWins: u?.bot_wins ?? 0, botLosses: u?.bot_losses ?? 0,
      recent: recent.map((m) => ({ ts: m.ts, opp: m.opp, won: !!m.won, kind: m.kind, dur: m.dur ?? 0 })),
    };
  }

  /** Everything for the statistics page of one player. */
  full(uid: string): FullProfile {
    const sql = this.ctx.storage.sql;
    const base = this.profile(uid);
    const u = sql.exec("SELECT name, avatar FROM users WHERE uid = ?", uid).toArray()[0] as { name: string; avatar: string | null } | undefined;
    const t = sql.exec("SELECT data FROM totals WHERE uid = ?", uid).toArray()[0] as { data: string } | undefined;
    let totals: Flat = {};
    try { totals = t ? (JSON.parse(t.data) as Flat) : {}; } catch { totals = {}; }
    const all = sql.exec("SELECT ts, opp, opp_uid, won, kind, dur FROM matches WHERE uid = ? ORDER BY ts ASC", uid).toArray() as
      { ts: number; opp: string; opp_uid: string | null; won: number; kind: string; dur: number }[];
    const opp = new Map<string, FullProfile["opponents"][number]>();
    let cur = 0, best = 0, fastest = 0, longest = 0, secs = 0;
    for (const m of all) {
      const bot = m.kind.startsWith("bot");
      const key = bot ? m.kind : m.opp_uid ?? "n:" + m.opp.toLowerCase();
      const o = opp.get(key) ?? { key, name: bot ? m.kind.slice(4) : m.opp, kind: bot ? "bot" as const : "human" as const, wins: 0, losses: 0 };
      if (!bot) o.name = m.opp;
      if (m.won) o.wins++; else o.losses++;
      opp.set(key, o);
      cur = m.won ? cur + 1 : 0;
      best = Math.max(best, cur);
      if (m.won && m.dur > 0) fastest = fastest ? Math.min(fastest, m.dur) : m.dur;
      longest = Math.max(longest, m.dur);
      secs += m.dur;
    }
    return {
      ...base, name: u?.name ?? "", avatar: u?.avatar ?? null, totals,
      opponents: [...opp.values()].sort((a, b) => b.wins + b.losses - (a.wins + a.losses)).slice(0, 30),
      streak: { current: cur, best }, fastestWin: fastest, longest, playedSecs: secs,
    };
  }

  /** Everybody with at least one counted match, best first: for comparing among friends. */
  board(): BoardRow[] {
    const sql = this.ctx.storage.sql;
    const rows = sql.exec(`SELECT u.uid, u.name, u.avatar, u.wins, u.losses, u.bot_wins, u.bot_losses, t.data
      FROM users u LEFT JOIN totals t ON t.uid = u.uid WHERE u.wins + u.losses + u.bot_wins + u.bot_losses > 0
      ORDER BY u.wins DESC, u.losses ASC LIMIT 50`).toArray() as
      { uid: string; name: string; avatar: string | null; wins: number; losses: number; bot_wins: number; bot_losses: number; data: string | null }[];
    return rows.map((r) => {
      let t: Flat = {};
      try { t = r.data ? (JSON.parse(r.data) as Flat) : {}; } catch { t = {}; }
      return { uid: r.uid, name: r.name, avatar: r.avatar, wins: r.wins, losses: r.losses, botWins: r.bot_wins, botLosses: r.bot_losses, kills: t["g.kills"] ?? 0, income: (t["g.income"] ?? 0) + (t["g.oilsales"] ?? 0), secs: t["g.time"] ?? 0 };
    });
  }
}
