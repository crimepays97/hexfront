import { DurableObject } from "cloudflare:workers";
import { addTotals, type Flat } from "../public/match-stats.js";
import { features } from "./features";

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
  /** The factions of seat 0 and seat 1, and the rules version the match was played with (for the filters of the statistics page). */
  facs?: [string | null, string | null];
  ver?: number;
  /** What the end page of the match shows (series, events, strength ...), kept as JSON text so that the match can be looked at again from the history. */
  detail?: string | null;
}

/** One row of the history of a player, as the statistics page filters it. `flat` is null for a match from before the history existed. */
export interface HistoryRow {
  id: string; ts: number; opp: string; oppUid: string | null; won: boolean; kind: string; dur: number;
  fac: string | null; oppFac: string | null; ver: number | null; flat: Flat | null; has: boolean; seat: number | null;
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

export interface AdminMatch { id: string; ts: number; kind: string; dur: number; ver: number | null; names: [string, string] | string[]; facs: (string | null)[]; winner: number }
export interface AdminData {
  now: number; version: number;
  users: { total: number; day: number; week: number; list: { uid: string; name: string; avatar: string | null; wins: number; losses: number; bot_wins: number; bot_losses: number; first_seen: number | null; last_seen: number | null }[] };
  live: { id: string; started: number; kind: string; names: string[]; facs: (string | null)[]; ver: number | null; game: string | null }[];
  guests: { today: number; week: number; total: number; vsBot: number; /** All guest matches, compact, for the scope switch: [ts, bot?, dur, winner, fac0, fac1, guest seats (-1: unknown), number of guests] */ all: (number | string | null)[][]; rows: { ts: number; kind: string; names: string[]; guests: number; facs: (string | null)[]; winner: number | null; dur: number | null; ver: number | null }[] };
  matches: AdminMatch[]; matchTotal: number; kinds: Record<string, number>; withStats: number;
  factions: Record<string, { played: number; won: number; human: number; humanWon: number }>;
  units: Record<string, { spawned: number; placed: number; dmg: number; kills: number; lost: number; matches: number }>;
  timeline: number[][];
  engage: { per: { uid: string; n: number; d: number; f: number; l: number }[]; sessions: number[][]; signups: number[] };
  matrix: Record<string, Record<string, [number, number]>>;
  econ: Record<string, { n: number; sums: Record<string, number> }>;
  usedWin: Record<string, { n: number; won: number }>;
  features: Record<string, { n: number; won: number }>;
  featRows: number;
  started: { n: number };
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
      for (const col of ["fac TEXT", "opp_fac TEXT", "ver INTEGER", "flat TEXT", "seat INTEGER", "feat TEXT"]) {
        try { sql.exec(`ALTER TABLE matches ADD COLUMN ${col}`); } catch { /* already there */ }
      }
      // what the end page needs to show a match again: one row per match (both players read the same one)
      sql.exec("CREATE TABLE IF NOT EXISTS match_data (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, data TEXT NOT NULL)");
      // admin page: matches that are running now, and when a player was first and last seen
      sql.exec("CREATE TABLE IF NOT EXISTS live (id TEXT PRIMARY KEY, started INTEGER NOT NULL, kind TEXT NOT NULL, names TEXT NOT NULL, facs TEXT, ver INTEGER, ended INTEGER NOT NULL DEFAULT 0)");
      // matches with at least one player who is not signed in (no account, so no history of their own): one row per match for the admin page
      sql.exec("CREATE TABLE IF NOT EXISTS guest_matches (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, kind TEXT NOT NULL, names TEXT NOT NULL, guests INTEGER NOT NULL, facs TEXT, winner INTEGER, dur INTEGER, ver INTEGER)");
      try { sql.exec("ALTER TABLE live ADD COLUMN game TEXT"); } catch { /* already there */ }
      try { sql.exec("ALTER TABLE guest_matches ADD COLUMN gmask INTEGER"); } catch { /* already there */ } // which seats had no account (bit 0 = seat 0, bit 1 = seat 1); null for rows from before
      // the approvals of the changes on the admin page (public/changes.json): one row per change and signed-in admin, valid for the version the admin saw
      sql.exec("CREATE TABLE IF NOT EXISTS approvals (id TEXT NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, ver INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (id, uid))");
      try { sql.exec("ALTER TABLE approvals ADD COLUMN vote INTEGER NOT NULL DEFAULT 1"); } catch { /* already there */ } // 1 = approve, -1 = reject
      for (const col of ["first_seen INTEGER", "last_seen INTEGER"]) {
        try { sql.exec(`ALTER TABLE users ADD COLUMN ${col}`); } catch { /* already there */ }
      }
    });
  }

  upsertUser(uid: string, name: string, avatar: string | null): void {
    const now = Date.now();
    this.ctx.storage.sql.exec(
      "INSERT INTO users (uid, name, avatar, first_seen, last_seen) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, first_seen = COALESCE(first_seen, excluded.first_seen), last_seen = excluded.last_seen",
      uid, name, avatar, now, now,
    );
  }

  /** All approvals given so far (admin page and the open summary). */
  approvals(): { id: string; uid: string; name: string; ver: number; at: number; vote: number }[] {
    return this.ctx.storage.sql.exec("SELECT id, uid, name, ver, at, vote FROM approvals").toArray() as { id: string; uid: string; name: string; ver: number; at: number; vote: number }[];
  }

  /** An admin approves (vote 1) or rejects (vote -1) a change in the version he saw, or takes his vote back (vote 0). */
  approve(id: string, ver: number, uid: string, name: string, vote: number): void {
    if (vote === 1 || vote === -1) this.ctx.storage.sql.exec("INSERT OR REPLACE INTO approvals (id, uid, name, ver, at, vote) VALUES (?, ?, ?, ?, ?, ?)", id, uid, name, ver, Date.now(), vote);
    else this.ctx.storage.sql.exec("DELETE FROM approvals WHERE id = ? AND uid = ?", id, uid);
  }

  /** A signed-in player opened the game (at most one write per 10 minutes). */
  seen(uid: string): void {
    const now = Date.now();
    this.ctx.storage.sql.exec("UPDATE users SET last_seen = ?, first_seen = COALESCE(first_seen, ?) WHERE uid = ? AND (last_seen IS NULL OR last_seen < ?)", now, now, uid, now - 600_000);
  }

  /** A match started (or is running): shown on the admin page until it ends. */
  liveStart(id: string, kind: string, names: [string, string], facs: (string | null)[], ver: number, game: string | null = null): void {
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO live (id, started, kind, names, facs, ver, ended, game) VALUES (?, ?, ?, ?, ?, ?, 0, ?)", id, Date.now(), kind, JSON.stringify(names), JSON.stringify(facs), ver, game);
    this.ctx.storage.sql.exec("DELETE FROM live WHERE started < ?", Date.now() - 7 * 86_400_000);
  }

  /** A finished match with a player who is not signed in (counted once per match id). */
  recordGuest(r: { id: string; kind: string; names: string[]; guests: number; facs: (string | null)[]; winner: number; dur: number; ver: number; mask?: number }): void {
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO guest_matches (id, ts, kind, names, guests, facs, winner, dur, ver, gmask) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", r.id, Date.now(), r.kind, JSON.stringify(r.names), r.guests, JSON.stringify(r.facs), r.winner, Math.max(0, Math.round(r.dur)), r.ver, r.mask ?? null);
  }

  liveEnd(id: string): void {
    this.ctx.storage.sql.exec("UPDATE live SET ended = ? WHERE id = ?", Date.now(), id);
  }

  /** Everything the admin page shows. */
  admin(): AdminData {
    const sql = this.ctx.storage.sql, now = Date.now();
    const num = (q: string, ...a: number[]) => (sql.exec(q, ...a).toArray()[0] as { n: number }).n;
    const players = sql.exec("SELECT uid, name, avatar, wins, losses, bot_wins, bot_losses, first_seen, last_seen FROM users ORDER BY COALESCE(last_seen, 0) DESC LIMIT 300").toArray() as
      { uid: string; name: string; avatar: string | null; wins: number; losses: number; bot_wins: number; bot_losses: number; first_seen: number | null; last_seen: number | null }[];
    const live = (sql.exec("SELECT id, started, kind, names, facs, ver, game FROM live WHERE ended = 0 AND started > ? ORDER BY started DESC", now - 90 * 60_000).toArray() as
      { id: string; started: number; kind: string; names: string; facs: string | null; ver: number | null; game: string | null }[]).map((r) => ({ id: r.id, started: r.started, kind: r.kind, names: JSON.parse(r.names) as string[], facs: r.facs ? (JSON.parse(r.facs) as (string | null)[]) : [], ver: r.ver, game: r.game }));
    const grow = sql.exec("SELECT ts, kind, names, guests, facs, winner, dur, ver FROM guest_matches ORDER BY ts DESC LIMIT 200").toArray() as { ts: number; kind: string; names: string; guests: number; facs: string | null; winner: number | null; dur: number | null; ver: number | null }[];
    const gall = (sql.exec("SELECT ts, kind, dur, winner, facs, gmask, guests FROM guest_matches ORDER BY ts DESC LIMIT 3000").toArray() as { ts: number; kind: string; dur: number | null; winner: number | null; facs: string | null; gmask: number | null; guests: number }[]).map((r) => {
      const f = r.facs ? (JSON.parse(r.facs) as (string | null)[]) : [];
      return [r.ts, r.kind.startsWith("bot") ? 1 : 0, r.dur ?? 0, r.winner ?? -1, f[0] ?? null, f[1] ?? null, r.gmask ?? -1, r.guests];
    });
    const guests = {
      all: gall, today: num("SELECT COUNT(*) AS n FROM guest_matches WHERE ts > ?", now - 86_400_000), week: num("SELECT COUNT(*) AS n FROM guest_matches WHERE ts > ?", now - 7 * 86_400_000),
      total: num("SELECT COUNT(*) AS n FROM guest_matches"), vsBot: num("SELECT COUNT(*) AS n FROM guest_matches WHERE kind LIKE 'bot%'"),
      rows: grow.map((r) => ({ ts: r.ts, kind: r.kind, names: JSON.parse(r.names) as string[], guests: r.guests, facs: r.facs ? (JSON.parse(r.facs) as (string | null)[]) : [], winner: r.winner, dur: r.dur, ver: r.ver })),
    };
    const rows = sql.exec(`SELECT m.id, m.ts, m.kind, m.dur, m.ver, m.seat, m.won, m.fac, m.opp_fac, m.opp, m.flat, u.name FROM matches m LEFT JOIN users u ON u.uid = m.uid ORDER BY m.ts DESC LIMIT 3000`).toArray() as
      { id: string; ts: number; kind: string; dur: number; ver: number | null; seat: number | null; won: number; fac: string | null; opp_fac: string | null; opp: string; flat: string | null; name: string | null }[];
    const byId = new Map<string, AdminMatch>();
    const fac: AdminData["factions"] = {}, units: AdminData["units"] = {};
    let withStats = 0;
    for (const r of rows) {
      const seat = r.seat === 1 ? 1 : 0;
      const m = byId.get(r.id) ?? { id: r.id, ts: r.ts, kind: r.kind, dur: r.dur ?? 0, ver: r.ver, names: ["", ""], facs: [null, null], winner: -1 };
      m.names[seat] = r.name ?? "?"; if (!m.names[1 - seat]) m.names[1 - seat] = r.opp;
      m.facs[seat] = r.fac; if (!m.facs[1 - seat]) m.facs[1 - seat] = r.opp_fac;
      if (r.won) m.winner = seat; else if (m.winner < 0) m.winner = 1 - seat;
      byId.set(r.id, m);
      if (r.fac) {
        const f = (fac[r.fac] ??= { played: 0, won: 0, human: 0, humanWon: 0 });
        f.played++; f.won += r.won; if (!r.kind.startsWith("bot")) { f.human++; f.humanWon += r.won; }
      }
      if (r.flat) {
        let flat: Flat = {};
        try { flat = JSON.parse(r.flat) as Flat; } catch { continue; }
        withStats++;
        for (const [k, v] of Object.entries(flat)) {
          const mm = /^([sdklf])\.(.+)$/.exec(k);
          if (!mm) continue;
          const u = (units[mm[2]] ??= { spawned: 0, placed: 0, dmg: 0, kills: 0, lost: 0, matches: 0 });
          if (mm[1] === "s") { u.spawned += v; if (v > 0) u.matches++; } else if (mm[1] === "f") { u.placed += v; if (v > 0) u.matches++; } else if (mm[1] === "d") u.dmg += v; else if (mm[1] === "k") u.kills += v; else u.lost += v;
        }
      }
    }
    const kinds: Record<string, number> = {};
    const all = [...byId.values()];
    const extra = this.adminExtra();
    for (const m of all) kinds[m.kind.startsWith("bot") ? "bot" : "human"] = (kinds[m.kind.startsWith("bot") ? "bot" : "human"] ?? 0) + 1;
    return {
      now, version: 0,
      users: { total: num("SELECT COUNT(*) AS n FROM users"), day: num("SELECT COUNT(*) AS n FROM users WHERE last_seen > ?", now - 86_400_000), week: num("SELECT COUNT(*) AS n FROM users WHERE last_seen > ?", now - 7 * 86_400_000), list: players },
      live, guests, matches: all.slice(0, 300), matchTotal: all.length, kinds, withStats, factions: fac, units,
      timeline: all.map((m) => [m.ts, m.kind.startsWith("bot") ? 1 : 0, m.dur, m.winner]), ...extra,
    };
  }

  /** Numbers for the charts of the admin page: engagement, load, matchups, economy, feature use. */
  private adminExtra() {
    const sql = this.ctx.storage.sql;
    const per = sql.exec("SELECT uid, COUNT(*) AS n, COUNT(DISTINCT ts / 86400000) AS d, MIN(ts) AS f, MAX(ts) AS l FROM matches GROUP BY uid").toArray() as { uid: string; n: number; d: number; f: number; l: number }[];
    const sessions = (sql.exec("SELECT started, ended FROM live ORDER BY started").toArray() as { started: number; ended: number }[]).map((r) => [r.started, r.ended]);
    const signups = (sql.exec("SELECT first_seen AS t FROM users WHERE first_seen IS NOT NULL").toArray() as { t: number }[]).map((r) => r.t);
    const rows = sql.exec("SELECT fac, opp_fac, won, kind, flat, feat, dur FROM matches WHERE fac IS NOT NULL ORDER BY ts DESC LIMIT 3000").toArray() as { fac: string; opp_fac: string | null; won: number; kind: string; flat: string | null; feat: string | null; dur: number }[];
    const matrix: Record<string, Record<string, [number, number]>> = {}, econ: Record<string, { n: number; sums: Record<string, number> }> = {}, feat: Record<string, { n: number; won: number }> = {};
    const used: Record<string, { n: number; won: number }> = {};
    let featRows = 0;
    for (const r of rows) {
      if (r.opp_fac) { const c = ((matrix[r.fac] ??= {})[r.opp_fac] ??= [0, 0]); c[0]++; c[1] += r.won; }
      if (r.flat) {
        let f: Flat = {};
        try { f = JSON.parse(r.flat) as Flat; } catch { continue; }
        const e = (econ[r.fac] ??= { n: 0, sums: {} });
        e.n++;
        for (const k of ["g.income", "g.spent", "g.dmg", "g.kills", "g.lost", "g.units", "g.forts", "g.workers", "g.oilsold", "g.oilmade", "g.strikes", "g.builds", "g.time"]) e.sums[k] = (e.sums[k] ?? 0) + (f[k] ?? 0);
        const seen = new Set<string>();
        for (const k of Object.keys(f)) { const m = /^[sf]\.(.+)$/.exec(k); if (m && f[k] > 0) seen.add(m[1]); }
        for (const c of seen) { const u = (used[c] ??= { n: 0, won: 0 }); u.n++; u.won += r.won; }
      }
      if (r.feat) {
        let f: Record<string, number> = {};
        try { f = JSON.parse(r.feat) as Record<string, number>; } catch { continue; }
        featRows++;
        for (const k of Object.keys(f)) { const u = (feat[k] ??= { n: 0, won: 0 }); u.n++; u.won += r.won; }
      }
    }
    return { engage: { per, sessions, signups }, matrix, econ, usedWin: used, features: feat, featRows, started: sql.exec("SELECT COUNT(*) AS n FROM live").toArray()[0] as { n: number } };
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
      const ins = sql.exec("INSERT OR IGNORE INTO matches (id, uid, ts, opp, won, kind, opp_uid, dur, fac, opp_fac, ver, flat, seat, feat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        r.id, uid, Date.now(), r.names[1 - seat], won ? 1 : 0, r.kind, r.oppUids?.[seat] ?? null, Math.max(0, Math.round(r.dur ?? 0)),
        r.facs?.[seat] ?? null, r.facs?.[1 - seat] ?? null, r.ver ?? null, r.stats ? JSON.stringify(r.stats[seat]) : null, seat, features(r.detail, seat));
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
    if (counted && r.detail) sql.exec("INSERT OR IGNORE INTO match_data (id, ts, data) VALUES (?, ?, ?)", r.id, Date.now(), r.detail);
    return counted;
  }

  /** The whole history of one player for the filters of the statistics page (newest first, at most `limit`). */
  history(uid: string, limit = 400): HistoryRow[] {
    const sql = this.ctx.storage.sql;
    const rows = sql.exec(`SELECT m.id, m.ts, m.opp, m.opp_uid, m.won, m.kind, m.dur, m.fac, m.opp_fac, m.ver, m.flat, m.seat,
        EXISTS (SELECT 1 FROM match_data d WHERE d.id = m.id) AS has
      FROM matches m WHERE m.uid = ? ORDER BY m.ts DESC LIMIT ?`, uid, limit).toArray() as
      { id: string; ts: number; opp: string; opp_uid: string | null; won: number; kind: string; dur: number; fac: string | null; opp_fac: string | null; ver: number | null; flat: string | null; seat: number | null; has: number }[];
    return rows.map((m) => {
      let flat: Flat | null = null;
      try { flat = m.flat ? (JSON.parse(m.flat) as Flat) : null; } catch { flat = null; }
      return { id: m.id, ts: m.ts, opp: m.opp, oppUid: m.opp_uid, won: !!m.won, kind: m.kind, dur: m.dur ?? 0, fac: m.fac, oppFac: m.opp_fac, ver: m.ver, flat, has: !!m.has, seat: m.seat };
    });
  }

  /** The end-page data of one match, only for a player who took part in it. Null when there is none. */
  matchDetail(uid: string, id: string): { row: HistoryRow; detail: unknown } | null {
    const sql = this.ctx.storage.sql;
    const mine = this.history(uid, 10000).find((m) => m.id === id);
    if (!mine) return null;
    const d = sql.exec("SELECT data FROM match_data WHERE id = ?", id).toArray()[0] as { data: string } | undefined;
    if (!d) return null;
    try { return { row: mine, detail: JSON.parse(d.data) }; } catch { return null; }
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
