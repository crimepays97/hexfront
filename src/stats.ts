import { DurableObject } from "cloudflare:workers";
import { addTotals, type Flat } from "../public/match-stats.js";
import { features } from "./features";
import type { BalanceRecord } from "./balance-record";
import { aggregate, LIMIT, type Filters } from "./balance";
import { TugGate } from "./balance-tug";
import { tugBoard, tugDelete, tugDropGame, tugEnd, tugHidden, tugHide, tugList, tugMine, tugOne, tugSave, tugSchema, tugTidy, type TugEnd, type TugSaved } from "./tug-store";
import { demoRecords } from "./balance-demo";
import { PT_MAX, ptView, type PtRow } from "./playtest";
import { RANK_MODES, type Mode } from "./modes";
// @ts-ignore plain JS module, shared with the browser and the tests
import { RANK, replay, rankStep } from "../public/rank.js";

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
  /** The match came from the ranked search (the lobby says so, never the browser): it changes the rank points. */
  ranked?: boolean;
  /** "alt" is the new Classic, "classic" (or nothing) Endless Spawn; each has its own rank points and board. */
  mode?: Mode;
}

/** One row of the history of a player, as the statistics page filters it. `flat` is null for a match from before the history existed. */
export interface HistoryRow {
  id: string; ts: number; opp: string; oppUid: string | null; won: boolean; kind: string; dur: number;
  fac: string | null; oppFac: string | null; ver: number | null; flat: Flat | null; has: boolean; seat: number | null;
  /** Ranked match (it counted for the rank), and the change of the rank points and the points afterwards. */
  ranked: boolean; rdelta: number | null; rafter: number | null;
  /** "alt", "classic" or null (from before the column: Endless Spawn). */
  mode: string | null;
}

export interface Profile {
  wins: number;
  losses: number;
  botWins: number;
  botLosses: number;
  recent: { ts: number; opp: string; won: boolean; kind: string; dur: number }[];
}

/** What the opponent may see of a player during a match: results, rank, form and the faction played most. vs: won and lost against the other one. */
export interface PlayerCard { w: number; l: number; bw: number; bl: number; form: number[]; games: number; rating: number; place: number | null; need: number; fav: string | null; vs: [number, number] | null }

export interface FullProfile extends Profile {
  name: string;
  avatar: string | null;
  /** Sums of all counted matches (keys as in match-stats.js; m.<key> is the best single match). */
  totals: Flat;
  /** Per opponent: human players by name (account id when known) and the bots by level. */
  opponents: { key: string; name: string; kind: "human" | "bot"; wins: number; losses: number }[];
  streak: { current: number; best: number };
  /** Rank points: the number, ranked matches so far, place in the board (null while still in the placement matches). */
  rank: { rating: number; games: number; place: number | null; need: number };
  /** Seconds of the shortest win and of the longest match. */
  fastestWin: number;
  longest: number;
  playedSecs: number;
}

/** Wins of the first and the second account asked for; `last`: which of them won the last one, `run` times in a row. */
export interface TugPair { w: [number, number]; last: 0 | 1; run: number }
export interface AdminMatch { id: string; ts: number; kind: string; dur: number; ver: number | null; names: [string, string] | string[]; facs: (string | null)[]; winner: number; mode?: "classic" | "alt" }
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
  /** Rank points: how many ranked matches and players, and everybody with points (banned ones too) so that the admin can take an account out of the board. */
  rank: { matches: number; players: number; aborted: number; abortedRanked: number; list: { uid: string; name: string; rating: number | null; games: number; alt?: { rating: number; games: number }; banned: boolean }[] };
}

export interface RankRow { uid: string; name: string; avatar: string | null; rating: number; games: number; wins: number; losses: number; place: number }
export interface BoardRow { uid: string; name: string; avatar: string | null; wins: number; losses: number; botWins: number; botLosses: number; kills: number; income: number; secs: number }

/** The accounts with the rank points of one mode, as a table (the mode comes from the fixed list, never from a request). */
const rankTable = (mode: Mode): string => (mode === "classic" ? "users" : `(SELECT a.uid, a.name, a.avatar, a.rban, r.rating, r.rgames FROM mode_rank r JOIN users a ON a.uid = r.uid WHERE r.mode = '${RANK_MODES.find((m) => m === mode)}')`);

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
      try { sql.exec("ALTER TABLE approvals ADD COLUMN proxy_by TEXT"); } catch { /* already there */ } // set when the owner entered the vote for the second admin ("verbally agreed"); old rows stay empty
      for (const col of ["first_seen INTEGER", "last_seen INTEGER"]) {
        try { sql.exec(`ALTER TABLE users ADD COLUMN ${col}`); } catch { /* already there */ }
      }
      // rank points (public/rank.js): per account, and per match what it changed
      for (const col of ["rating REAL NOT NULL DEFAULT 1000", "rgames INTEGER NOT NULL DEFAULT 0", "rlast INTEGER NOT NULL DEFAULT 0", "rban INTEGER NOT NULL DEFAULT 0"]) {
        try { sql.exec(`ALTER TABLE users ADD COLUMN ${col}`); } catch { /* already there */ }
      }
      // rsearch: the match came from the ranked search (never changed afterwards); "ranked" is what the last calculation made of it. The recalculation reads only rsearch, so invite matches are never ranked.
      for (const col of ["ranked INTEGER NOT NULL DEFAULT 0", "rdelta REAL", "rafter REAL", "rsearch INTEGER NOT NULL DEFAULT 0"]) {
        try { sql.exec(`ALTER TABLE matches ADD COLUMN ${col}`); } catch { /* already there */ }
      }
      try { sql.exec("ALTER TABLE matches ADD COLUMN mode TEXT"); } catch { /* already there */ } // null: Endless Spawn, from before the new Classic could count
      // rank points of the other modes; Endless Spawn keeps the columns of `users` (its points stay as they are). The ban (users.rban) is for all.
      sql.exec("CREATE TABLE IF NOT EXISTS mode_rank (uid TEXT NOT NULL, mode TEXT NOT NULL, rating REAL NOT NULL, rgames INTEGER NOT NULL, rlast INTEGER NOT NULL, PRIMARY KEY (uid, mode))");
      // matches that broke off because of the server (deploy, error, room lost): never counted, never rated; one row per match (Ben 20.12.2026)
      sql.exec("CREATE TABLE IF NOT EXISTS aborted_matches (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, kind TEXT NOT NULL, names TEXT NOT NULL, uids TEXT NOT NULL, ranked INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL, ver INTEGER)");
      // balance numbers: one row per match, without accounts or names (docs/packages/auswertung-balance.md)
      sql.exec("CREATE TABLE IF NOT EXISTS balance_matches (id TEXT PRIMARY KEY, ts INTEGER NOT NULL, ver INTEGER NOT NULL, mode TEXT NOT NULL, data TEXT NOT NULL)");
      sql.exec("CREATE INDEX IF NOT EXISTS balance_mode_ts ON balance_matches (mode, ts DESC)");
      sql.exec("CREATE INDEX IF NOT EXISTS users_rating ON users (rating DESC)");
      sql.exec("CREATE INDEX IF NOT EXISTS matches_pair ON matches (uid, opp_uid, ts)");
      // "Tauziehen": the balance of two accounts (a < b); counts only, no names
      sql.exec("CREATE TABLE IF NOT EXISTS tug_pairs (a TEXT NOT NULL, b TEXT NOT NULL, wa INTEGER NOT NULL, wb INTEGER NOT NULL, last TEXT NOT NULL, run INTEGER NOT NULL, game TEXT NOT NULL, PRIMARY KEY (a, b))");
      tugSchema(sql); // "Tauziehen": saved matches, season, lifetime numbers (tug-store.ts)
      sql.exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
      sql.exec("CREATE TABLE IF NOT EXISTS sound_levels (key TEXT PRIMARY KEY, trim_db REAL NOT NULL, updated_at INTEGER NOT NULL, who TEXT NOT NULL)"); // /sound: dB trim per sound key ("m", "g:<group>", channel ids)
      // once: the board is calculated from all matches played so far (human against human, both signed in)
      const hasMeta = (k: string) => sql.exec("SELECT v FROM meta WHERE k = ?", k).toArray().length > 0;
      if (!hasMeta("rank_v1")) {
        sql.exec("UPDATE matches SET rsearch = 1 WHERE kind = 'human'"); // from before the ranked search: the origin is unknown, all count (as announced in the measuring log)
        this.rankRebuild();
        sql.exec("INSERT INTO meta (k, v) VALUES ('rank_v1', ?), ('rank_v2', ?)", String(Date.now()), String(Date.now()));
      } else if (!hasMeta("rank_v2")) { // databases that ran V401: what the last calculation ranked is what came from the search
        sql.exec("UPDATE matches SET rsearch = 1 WHERE ranked = 1");
        this.rankRebuild();
        sql.exec("INSERT INTO meta (k, v) VALUES ('rank_v2', ?)", String(Date.now()));
      }
    });
  }

  /** The saved sound levels of the test system (see public/sound-levels.js): { trim: {channel: dB}, group: {id: dB}, master: dB }. */
  /** "Tauziehen": the balance of two accounts in the order they are asked in; null before their first counted match. */
  tugPair(uids: [string, string]): TugPair | null {
    const [a, b] = [...uids].sort();
    const r = this.ctx.storage.sql.exec("SELECT wa, wb, last, run FROM tug_pairs WHERE a = ? AND b = ?", a, b).toArray()[0] as { wa: number; wb: number; last: string; run: number } | undefined;
    if (!r) return null;
    return { w: uids[0] === a ? [r.wa, r.wb] : [r.wb, r.wa], last: r.last === uids[0] ? 0 : 1, run: r.run };
  }

  /** Enters a match once (`game`: room and seed; the same one again changes nothing). */
  tugResult(game: string, uids: [string, string], winner: 0 | 1): TugPair | null {
    const [a, b] = [...uids].sort(), won = uids[winner], wa = won === a ? 1 : 0;
    this.ctx.storage.sql.exec(
      "INSERT INTO tug_pairs (a, b, wa, wb, last, run, game) VALUES (?, ?, ?, ?, ?, 1, ?) ON CONFLICT(a, b) DO UPDATE SET wa = wa + excluded.wa, wb = wb + excluded.wb, run = CASE WHEN last = excluded.last THEN run + 1 ELSE 1 END, last = excluded.last, game = excluded.game WHERE game <> excluded.game",
      a, b, wa, 1 - wa, won, game,
    );
    return this.tugPair(uids);
  }

  /** "Tauziehen": the end of a room match (season, lifetime numbers, saved match); the same one again changes nothing. */
  async tugArchive(e: TugEnd): Promise<void> {
    this.ctx.storage.transactionSync(() => tugEnd(this.ctx.storage.sql, e, Date.now()));
    if (e.replay) await this.tugSchedule();
  }

  tugDrop(game: string): void { tugDropGame(this.ctx.storage.sql, game); }

  /** Saved matches expire also when nobody asks: one alarm a day while there are any (this object uses its alarm for nothing else). */
  private async tugSchedule(): Promise<void> {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 86_400_000);
  }

  async alarm(): Promise<void> {
    if (tugTidy(this.ctx.storage.sql, Date.now())) await this.ctx.storage.setAlarm(Date.now() + 86_400_000);
  }

  private uploadGate = new TugGate();

  /** "Tauziehen": a match against the computer sent by a signed-in browser; never rated. "limit": too many in a short time. */
  async tugAdd(m: TugSaved, uid: string): Promise<"ok" | "limit"> {
    if (!this.uploadGate.allow("", uid, Date.now())) return "limit";
    this.ctx.storage.transactionSync(() => { tugSave(this.ctx.storage.sql, m, Date.now()); });
    await this.tugSchedule();
    return "ok";
  }

  tugSeasonBoard(uid: string) { return tugBoard(this.ctx.storage.sql, uid, Date.now()); }
  tugOwn(uid: string) { return tugMine(this.ctx.storage.sql, uid); }
  tugGames(uid: string) { return tugList(this.ctx.storage.sql, uid, Date.now()); }
  tugGame(uid: string, id: string) { return tugOne(this.ctx.storage.sql, uid, id, Date.now()); }
  tugForget(uid: string): number { return tugDelete(this.ctx.storage.sql, uid); }
  tugOptOut(uid: string): boolean { return tugHidden(this.ctx.storage.sql, uid); }
  tugSetOptOut(uid: string, hidden: boolean): void { tugHide(this.ctx.storage.sql, uid, hidden, Date.now()); }

  soundLevels(): { trim: Record<string, number>; group: Record<string, number>; master: number; at: number } {
    const rows = this.ctx.storage.sql.exec("SELECT key, trim_db, updated_at FROM sound_levels").toArray() as { key: string; trim_db: number; updated_at: number }[];
    const out = { trim: {} as Record<string, number>, group: {} as Record<string, number>, master: 0, at: 0 };
    for (const r of rows) {
      if (r.key === "m") out.master = r.trim_db; else if (r.key.startsWith("g:")) out.group[r.key.slice(2)] = r.trim_db; else out.trim[r.key] = r.trim_db;
      out.at = Math.max(out.at, r.updated_at);
    }
    return out;
  }

  /** Replaces all saved levels by these (0 dB entries are not stored). */
  soundApply(lv: { trim?: Record<string, number>; group?: Record<string, number>; master?: number }, who: string): number {
    const sql = this.ctx.storage.sql, now = Date.now();
    const rows: [string, number][] = [];
    for (const [k, v] of Object.entries(lv.trim ?? {})) rows.push([k, v]);
    for (const [k, v] of Object.entries(lv.group ?? {})) rows.push(["g:" + k, v]);
    if (lv.master) rows.push(["m", lv.master]);
    this.ctx.storage.transactionSync(() => {
      sql.exec("DELETE FROM sound_levels");
      for (const [k, v] of rows) if (v) sql.exec("INSERT INTO sound_levels (key, trim_db, updated_at, who) VALUES (?, ?, ?, ?)", k, v, now, who);
    });
    return rows.filter(([, v]) => v).length;
  }

  // ---------- notebook of the playtests (playtest.ts), test system only: the table is made at the first use, so live never has it ----------
  private ptSql() {
    const sql = this.ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS playtest (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, uid TEXT NOT NULL, who TEXT NOT NULL, kind TEXT NOT NULL, match TEXT NOT NULL, ver INTEGER NOT NULL, data TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)");
    return sql;
  }
  ptList(uid: string) {
    return ptView(this.ptSql().exec("SELECT * FROM playtest ORDER BY id DESC").toArray() as unknown as PtRow[], uid, Date.now());
  }
  /** Adds a note or a sheet (a second sheet of the same one for the same match replaces the first); false when the notebook is full. */
  ptAdd(e: { kind: string; match: string; data: Record<string, unknown> }, uid: string, who: string, ver: number): boolean {
    const sql = this.ptSql();
    if ((sql.exec("SELECT COUNT(*) AS n FROM playtest").one() as { n: number }).n >= PT_MAX) return false;
    this.ctx.storage.transactionSync(() => {
      if (e.kind === "match" && sql.exec("SELECT id FROM playtest WHERE kind = 'match' AND match = ?", e.match).toArray().length) return; // both browsers report it
      if (e.kind === "sheet") sql.exec("DELETE FROM playtest WHERE kind = 'sheet' AND uid = ? AND match = ?", uid, e.match);
      sql.exec("INSERT INTO playtest (ts, uid, who, kind, match, ver, data) VALUES (?, ?, ?, ?, ?, ?, ?)", Date.now(), uid, who, e.kind, e.match, ver, JSON.stringify(e.data));
    });
    return true;
  }
  ptDone(id: number, on: boolean): void { this.ptSql().exec("UPDATE playtest SET done = ? WHERE id = ?", on ? 1 : 0, id); }
  /** Only what somebody wrote himself can be taken out again. */
  ptDelete(id: number, uid: string): void { this.ptSql().exec("DELETE FROM playtest WHERE id = ? AND uid = ?", id, uid); }

  upsertUser(uid: string, name: string, avatar: string | null): void {
    const now = Date.now();
    this.ctx.storage.sql.exec(
      "INSERT INTO users (uid, name, avatar, first_seen, last_seen) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET name = excluded.name, avatar = excluded.avatar, first_seen = COALESCE(first_seen, excluded.first_seen), last_seen = excluded.last_seen",
      uid, name, avatar, now, now,
    );
  }

  /** All approvals given so far (admin page and the open summary). `proxy_by` is the account that entered the vote for somebody else (verbal consent), else null. */
  approvals(): { id: string; uid: string; name: string; ver: number; at: number; vote: number; proxy_by: string | null }[] {
    return this.ctx.storage.sql.exec("SELECT id, uid, name, ver, at, vote, proxy_by FROM approvals").toArray() as { id: string; uid: string; name: string; ver: number; at: number; vote: number; proxy_by: string | null }[];
  }

  /** An admin approves (vote 1) or rejects (vote -1) a change in the version he saw, or takes his vote back (vote 0). */
  approve(id: string, ver: number, uid: string, name: string, vote: number): void {
    if (vote === 1 || vote === -1) this.ctx.storage.sql.exec("INSERT OR REPLACE INTO approvals (id, uid, name, ver, at, vote, proxy_by) VALUES (?, ?, ?, ?, ?, ?, NULL)", id, uid, name, ver, Date.now(), vote);
    else this.ctx.storage.sql.exec("DELETE FROM approvals WHERE id = ? AND uid = ?", id, uid);
  }

  /** The proxy account (the owner) enters both approvals: its own, and one for `otherUid` marked `proxy_by` = the owner. `on` false takes back the owner's vote and only those of the other that were entered this way.
   *  Returns "conflict" when the other account has voted "no" itself (a click of its own is never overwritten). */
  approveBoth(id: string, ver: number, byUid: string, byName: string, otherUid: string, on: boolean): "ok" | "conflict" {
    const sql = this.ctx.storage.sql;
    const other = sql.exec("SELECT vote, proxy_by, ver FROM approvals WHERE id = ? AND uid = ?", id, otherUid).toArray()[0] as { vote: number; proxy_by: string | null; ver: number } | undefined;
    if (!on) {
      sql.exec("DELETE FROM approvals WHERE id = ? AND uid = ?", id, byUid);
      if (other?.proxy_by === byUid) sql.exec("DELETE FROM approvals WHERE id = ? AND uid = ?", id, otherUid);
      return "ok";
    }
    const own = other && !other.proxy_by && other.ver === ver; // its own click in THIS version (an older version's vote no longer counts)
    if (own && other.vote === -1) return "conflict";
    sql.exec("INSERT OR REPLACE INTO approvals (id, uid, name, ver, at, vote, proxy_by) VALUES (?, ?, ?, ?, ?, 1, NULL)", id, byUid, byName, ver, Date.now());
    if (own && other.vote === 1) return "ok"; // it approved by itself: stays as it is
    const known = (sql.exec("SELECT name FROM users WHERE uid = ?", otherUid).toArray()[0] as { name: string } | undefined)?.name
      ?? (sql.exec("SELECT name FROM approvals WHERE uid = ? LIMIT 1", otherUid).toArray()[0] as { name: string } | undefined)?.name ?? "Bene";
    sql.exec("INSERT OR REPLACE INTO approvals (id, uid, name, ver, at, vote, proxy_by) VALUES (?, ?, ?, ?, ?, 1, ?)", id, otherUid, known, ver, Date.now(), byUid);
    return "ok";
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

  /** A match the server broke off (not a player's fault): marked "aborted", changes neither the statistics nor the rank points. */
  recordAborted(r: { id: string; kind: string; names: string[]; uids: (string | null)[]; ranked: boolean; reason: string; ver: number }): void {
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO aborted_matches (id, ts, kind, names, uids, ranked, reason, ver) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", r.id, Date.now(), r.kind, JSON.stringify(r.names), JSON.stringify(r.uids), r.ranked ? 1 : 0, r.reason, r.ver);
  }

  /** A finished match with a player who is not signed in (counted once per match id). */
  recordGuest(r: { id: string; kind: string; names: string[]; guests: number; facs: (string | null)[]; winner: number; dur: number; ver: number; mask?: number }): void {
    this.ctx.storage.sql.exec("INSERT OR IGNORE INTO guest_matches (id, ts, kind, names, guests, facs, winner, dur, ver, gmask) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", r.id, Date.now(), r.kind, JSON.stringify(r.names), r.guests, JSON.stringify(r.facs), r.winner, Math.max(0, Math.round(r.dur)), r.ver, r.mask ?? null);
  }

  liveEnd(id: string): void {
    this.ctx.storage.sql.exec("UPDATE live SET ended = ? WHERE id = ?", Date.now(), id);
  }

  /** Writes (or completes) the balance record of one match. The accounts are only used to look up the rank points and are not stored. */
  balanceRecord(r: BalanceRecord, uids: [string | null, string | null]): void {
    const sql = this.ctx.storage.sql;
    const old = sql.exec("SELECT data FROM balance_matches WHERE id = ?", r.id).toArray()[0] as { data: string } | undefined;
    if (old) {
      const was = JSON.parse(old.data) as BalanceRecord; // the time and the points from before the match stay
      sql.exec("UPDATE balance_matches SET data = ? WHERE id = ?", JSON.stringify({ ...r, ts: was.ts, rating: was.rating }), r.id);
      return;
    }
    const rating = uids.map((uid) => {
      const s = uid && (r.mode === "alt" || r.mode === "classic") ? this.rankState(uid, r.mode) : undefined;
      return s && s.n >= RANK.placement ? Math.round(s.r) : null;
    }) as [number | null, number | null];
    sql.exec("INSERT INTO balance_matches (id, ts, ver, mode, data) VALUES (?, ?, ?, ?, ?)", r.id, r.ts, r.ver, r.mode, JSON.stringify({ ...r, rating }));
  }

  private tugGate = new TugGate();

  /** Writes one match of "Tauziehen"; false when a limit is reached (balance-tug.ts). `uid` only picks the quota and is not stored. */
  tugMatch(r: Omit<BalanceRecord, "id" | "ts" | "ver">, ip: string, uid: string | null, ver: number): boolean {
    const sql = this.ctx.storage.sql, now = Date.now();
    const stored = (from: number) => (sql.exec("SELECT COUNT(*) AS n FROM balance_matches WHERE mode = 'tug' AND ts >= ?", from).toArray()[0] as { n: number }).n;
    if (!this.tugGate.allow(ip, uid, now, stored)) return false;
    const rec: BalanceRecord = { ...r, id: crypto.randomUUID(), ts: Math.floor(now / 3_600_000) * 3_600_000, ver };
    sql.exec("INSERT INTO balance_matches (id, ts, ver, mode, data) VALUES (?, ?, ?, ?, ?)", rec.id, rec.ts, rec.ver, rec.mode, JSON.stringify(rec));
    return true;
  }

  /** The answer of GET /api/admin/balance. `demo` computes invented matches instead and reads nothing. */
  balance(f: Filters, demo: boolean) {
    const sql = this.ctx.storage.sql, now = Date.now();
    const head = { demo, generatedAt: now, minN: f.minN, filters: f };
    if (demo) {
      const inRange = demoRecords(f.mode, now).filter((r) => (f.verFrom === null || r.ver >= f.verFrom) && (f.verTo === null || r.ver <= f.verTo) && (f.from === null || r.ts >= f.from) && (f.to === null || r.ts <= f.to));
      return { ...head, versions: [{ ver: 753, matches: 600 }], window: LIMIT, truncated: false, unfinished: 0, ...aggregate(inRange, f) };
    }
    const range = [f.verFrom ?? 0, f.verTo ?? 1e9, f.from ?? 0, f.to ?? 1e15] as const;
    // only the newest LIMIT matches of the mode are ever read (index on mode and time); version and time are filtered afterwards
    const rows = sql.exec("SELECT ver, ts, data FROM balance_matches WHERE mode = ? ORDER BY ts DESC LIMIT ?", f.mode, LIMIT + 1).toArray() as { ver: number; ts: number; data: string }[];
    const records: BalanceRecord[] = [], perVer = new Map<number, number>();
    for (const r of rows.slice(0, LIMIT)) {
      perVer.set(r.ver, (perVer.get(r.ver) ?? 0) + 1);
      if (r.ver < range[0] || r.ver > range[1] || r.ts < range[2] || r.ts > range[3]) continue;
      try { records.push(JSON.parse(r.data) as BalanceRecord); } catch { /* a broken row is left out */ }
    }
    const versions = [...perVer].sort((a, b) => b[0] - a[0]).map(([ver, matches]) => ({ ver, matches }));
    const unfinished = f.mode === "tug" ? 0 : (sql.exec("SELECT COUNT(*) AS n FROM live WHERE ended = 0 AND (kind = 'duo') = ? AND ver >= ? AND ver <= ? AND started >= ? AND started <= ? AND started < ?", f.mode === "duo" ? 1 : 0, ...range, now - 90 * 60_000).toArray()[0] as { n: number }).n;
    return { ...head, versions, window: LIMIT, truncated: rows.length > LIMIT, unfinished, ...aggregate(records, f) };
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
    const rows = sql.exec(`SELECT m.id, m.ts, m.kind, m.dur, m.ver, m.seat, m.won, m.fac, m.opp_fac, m.opp, m.flat, m.mode, u.name FROM matches m LEFT JOIN users u ON u.uid = m.uid ORDER BY m.ts DESC LIMIT 3000`).toArray() as
      { id: string; ts: number; kind: string; dur: number; ver: number | null; seat: number | null; won: number; fac: string | null; opp_fac: string | null; opp: string; flat: string | null; mode: string | null; name: string | null }[];
    const byId = new Map<string, AdminMatch>();
    const fac: AdminData["factions"] = {}, units: AdminData["units"] = {};
    let withStats = 0;
    for (const r of rows) {
      const seat = r.seat === 1 ? 1 : 0;
      const m = byId.get(r.id) ?? { id: r.id, ts: r.ts, kind: r.kind, dur: r.dur ?? 0, ver: r.ver, mode: r.mode === "alt" ? "alt" as const : "classic" as const, names: ["", ""], facs: [null, null], winner: -1 };
      m.names[seat] = r.name ?? "?"; if (!m.names[1 - seat]) m.names[1 - seat] = r.opp;
      m.facs[seat] = r.fac; if (!m.facs[1 - seat]) m.facs[1 - seat] = r.opp_fac;
      if (r.won) m.winner = seat; else if (m.winner < 0) m.winner = 1 - seat;
      byId.set(r.id, m);
      if (r.fac && r.mode !== "alt") { // the new Classic has other prices: it stays out of the balance numbers
        const f = (fac[r.fac] ??= { played: 0, won: 0, human: 0, humanWon: 0 });
        f.played++; f.won += r.won; if (!r.kind.startsWith("bot")) { f.human++; f.humanWon += r.won; }
      }
      if (r.flat && r.mode !== "alt") {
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
      rank: {
        matches: num("SELECT COUNT(DISTINCT id) AS n FROM matches WHERE ranked = 1"), players: num("SELECT COUNT(*) AS n FROM users WHERE rgames > 0 OR uid IN (SELECT uid FROM mode_rank WHERE rgames > 0)"),
        aborted: num("SELECT COUNT(*) AS n FROM aborted_matches"), abortedRanked: num("SELECT COUNT(*) AS n FROM aborted_matches WHERE ranked = 1"),
        list: (sql.exec("SELECT u.uid, u.name, u.rating, u.rgames, u.rban, m.rating AS arating, m.rgames AS agames FROM users u LEFT JOIN mode_rank m ON m.uid = u.uid AND m.mode = 'alt' WHERE u.rgames > 0 OR u.rban = 1 OR m.rgames > 0 ORDER BY u.rgames > 0 DESC, u.rating DESC, m.rating DESC LIMIT 200").toArray() as { uid: string; name: string; rating: number; rgames: number; rban: number; arating: number | null; agames: number | null }[])
          .map((r) => ({ uid: r.uid, name: r.name, rating: r.rgames > 0 ? Math.round(r.rating) : null, games: r.rgames, ...(r.agames ? { alt: { rating: Math.round(r.arating!), games: r.agames } } : {}), banned: !!r.rban })), // no Endless game: no Endless points
      },
    };
  }

  /** Numbers for the charts of the admin page: engagement, load, matchups, economy, feature use. */
  private adminExtra() {
    const sql = this.ctx.storage.sql;
    const per = sql.exec("SELECT uid, COUNT(*) AS n, COUNT(DISTINCT ts / 86400000) AS d, MIN(ts) AS f, MAX(ts) AS l FROM matches GROUP BY uid").toArray() as { uid: string; n: number; d: number; f: number; l: number }[];
    const sessions = (sql.exec("SELECT started, ended FROM live ORDER BY started").toArray() as { started: number; ended: number }[]).map((r) => [r.started, r.ended]);
    const signups = (sql.exec("SELECT first_seen AS t FROM users WHERE first_seen IS NOT NULL").toArray() as { t: number }[]).map((r) => r.t);
    const rows = sql.exec("SELECT fac, opp_fac, won, kind, flat, feat, dur FROM matches WHERE fac IS NOT NULL AND mode IS NOT 'alt' ORDER BY ts DESC LIMIT 3000").toArray() as { fac: string; opp_fac: string | null; won: number; kind: string; flat: string | null; feat: string | null; dur: number }[];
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
      const ins = sql.exec("INSERT OR IGNORE INTO matches (id, uid, ts, opp, won, kind, opp_uid, dur, fac, opp_fac, ver, flat, seat, feat, mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        r.id, uid, Date.now(), r.names[1 - seat], won ? 1 : 0, r.kind, r.oppUids?.[seat] ?? null, Math.max(0, Math.round(r.dur ?? 0)),
        r.facs?.[seat] ?? null, r.facs?.[1 - seat] ?? null, r.ver ?? null, r.stats ? JSON.stringify(r.stats[seat]) : null, seat, features(r.detail, seat), r.mode ?? null);
      if (ins.rowsWritten === 0) continue; // already there
      if (r.ranked && !bot && r.uids[0] && r.uids[1]) sql.exec("UPDATE matches SET rsearch = 1 WHERE id = ? AND uid = ?", r.id, uid);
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
    if (counted && r.ranked && !bot && r.uids[0] && r.uids[1] && r.uids[0] !== r.uids[1]) this.rankApply(r.id, r.uids[0], r.uids[1], r.winner === 0, r.mode ?? "classic");
    return counted;
  }

  /** The rank points of one account in one mode (undefined: no account). The ban is one for all modes. */
  private rankState(uid: string, mode: Mode): { r: number; n: number; last: number; rban: number } | undefined {
    const sql = this.ctx.storage.sql;
    const u = sql.exec("SELECT rating AS r, rgames AS n, rlast AS last, rban FROM users WHERE uid = ?", uid).toArray()[0] as { r: number; n: number; last: number; rban: number } | undefined;
    if (!u || mode === "classic") return u;
    const m = sql.exec("SELECT rating AS r, rgames AS n, rlast AS last FROM mode_rank WHERE uid = ? AND mode = ?", uid, mode).toArray()[0] as { r: number; n: number; last: number } | undefined;
    return { r: m?.r ?? RANK.start, n: m?.n ?? 0, last: m?.last ?? 0, rban: u.rban };
  }

  private rankStore(uid: string, mode: Mode, r: number, n: number, last: number): void {
    const sql = this.ctx.storage.sql;
    if (mode === "classic") sql.exec("UPDATE users SET rating = ?, rgames = ?, rlast = ? WHERE uid = ?", r, n, last, uid);
    else sql.exec("INSERT OR REPLACE INTO mode_rank (uid, mode, rating, rgames, rlast) VALUES (?, ?, ?, ?, ?)", uid, mode, r, n, last);
  }

  /** One ranked match changes the points of both players in its mode (the same step as the recalculation uses). */
  private rankApply(id: string, a: string, b: string, aWon: boolean, mode: Mode): void {
    const sql = this.ctx.storage.sql, now = Date.now();
    const sa = this.rankState(a, mode), sb = this.rankState(b, mode);
    if (!sa || !sb || sa.rban || sb.rban) return;
    const k = (sql.exec("SELECT COUNT(*) AS n FROM matches WHERE uid = ? AND opp_uid = ? AND ranked = 1 AND ts > ? AND id <> ? AND COALESCE(mode, 'classic') = ?", a, b, now - RANK.pairMs, id, mode).toArray()[0] as { n: number }).n;
    const s = rankStep(sa, sb, aWon, k, now);
    if (!s.ranked) return;
    const upd = (u: string, cur: { r: number; n: number }, d: number) => {
      this.rankStore(u, mode, cur.r + d, cur.n + 1, now);
      sql.exec("UPDATE matches SET ranked = 1, rdelta = ?, rafter = ? WHERE id = ? AND uid = ?", d, cur.r + d, id, u);
    };
    upd(a, sa, s.da); upd(b, sb, s.db);
  }

  /** Calculates the rank points of everybody anew from all matches (human against human, both signed in), oldest first, each mode by itself. Used once at the start and after a ban. */
  rankRebuild(): void {
    const sql = this.ctx.storage.sql;
    const banned = new Set((sql.exec("SELECT uid FROM users WHERE rban = 1").toArray() as { uid: string }[]).map((r) => r.uid));
    sql.exec("UPDATE users SET rating = ?, rgames = 0, rlast = 0", RANK.start);
    sql.exec("DELETE FROM mode_rank");
    sql.exec("UPDATE matches SET ranked = 0, rdelta = NULL, rafter = NULL");
    for (const mode of RANK_MODES) {
      const rows = sql.exec(`SELECT id, ts, uid, opp_uid, won FROM matches m WHERE kind = 'human' AND opp_uid IS NOT NULL AND uid < opp_uid AND rsearch = 1 AND COALESCE(mode, 'classic') = ?
        AND EXISTS (SELECT 1 FROM matches o WHERE o.id = m.id AND o.uid = m.opp_uid)`, mode).toArray() as { id: string; ts: number; uid: string; opp_uid: string; won: number }[];
      const { players, results } = replay(rows.map((r) => ({ id: r.id, ts: r.ts, a: r.uid, b: r.opp_uid, aWon: !!r.won })), banned);
      for (const [uid, p] of players) this.rankStore(uid, mode, p.r, p.n, p.last);
      const by = new Map(rows.map((r) => [r.id, r]));
      for (const x of results) {
        if (!x.ranked) continue;
        const m = by.get(x.id)!;
        sql.exec("UPDATE matches SET ranked = 1, rdelta = ?, rafter = ? WHERE id = ? AND uid = ?", x.da, x.ra, x.id, m.uid);
        sql.exec("UPDATE matches SET ranked = 1, rdelta = ?, rafter = ? WHERE id = ? AND uid = ?", x.db, x.rb, x.id, m.opp_uid);
      }
    }
  }

  /** Takes an account out of the board (or back in) and calculates everybody's points anew without its matches. */
  rankBan(uid: string, on: boolean): void {
    this.ctx.storage.sql.exec("UPDATE users SET rban = ? WHERE uid = ?", on ? 1 : 0, uid);
    this.rankRebuild();
  }

  /** For the ranked search: the points of a signed-in player (null: unknown or banned). */
  rating(uid: string, mode: Mode = "classic"): { rating: number; games: number } | null {
    const r = this.rankState(uid, mode);
    return r && !r.rban ? { rating: r.r, games: r.n } : r ? null : { rating: RANK.start, games: 0 };
  }

  /** Ranked matches of this pair in the last 24 h (the search does not pair them any more at the limit). */
  pairCount(a: string, b: string, mode: Mode = "classic"): number {
    return (this.ctx.storage.sql.exec("SELECT COUNT(*) AS n FROM matches WHERE uid = ? AND opp_uid = ? AND ranked = 1 AND ts > ? AND COALESCE(mode, 'classic') = ?", a, b, Date.now() - RANK.pairMs, mode).toArray()[0] as { n: number }).n;
  }

  /** The board of the main menu: everybody who has finished the placement matches, best first, and where the asking player stands. */
  leaderboard(uid: string | null, limit = 100, mode: Mode = "classic"): { rows: RankRow[]; me: { rating: number; games: number; place: number | null; need: number } | null; total: number } {
    const sql = this.ctx.storage.sql;
    const rows = sql.exec(`SELECT u.uid, u.name, u.avatar, u.rating, u.rgames,
        (SELECT COUNT(*) FROM matches m WHERE m.uid = u.uid AND m.ranked = 1 AND m.won = 1 AND COALESCE(m.mode, 'classic') = ?) AS w,
        (SELECT COUNT(*) FROM matches m WHERE m.uid = u.uid AND m.ranked = 1 AND m.won = 0 AND COALESCE(m.mode, 'classic') = ?) AS l
      FROM ${rankTable(mode)} u WHERE u.rgames >= ? AND u.rban = 0 ORDER BY u.rating DESC, u.rgames DESC LIMIT ?`, mode, mode, RANK.placement, limit).toArray() as
      { uid: string; name: string; avatar: string | null; rating: number; rgames: number; w: number; l: number }[];
    const total = (sql.exec(`SELECT COUNT(*) AS n FROM ${rankTable(mode)} u WHERE rgames >= ? AND rban = 0`, RANK.placement).toArray()[0] as { n: number }).n;
    return { rows: rows.map((r, i) => ({ uid: r.uid, name: r.name, avatar: r.avatar, rating: Math.round(r.rating), games: r.rgames, wins: r.w, losses: r.l, place: i + 1 })), me: uid ? this.rankOf(uid, mode) : null, total };
  }

  private rankOf(uid: string, mode: Mode = "classic"): { rating: number; games: number; place: number | null; need: number } {
    const sql = this.ctx.storage.sql;
    const u = this.rankState(uid, mode);
    const rating = u?.r ?? RANK.start, games = u?.n ?? 0;
    const done = !!u && games >= RANK.placement && !u.rban;
    const place = done ? (sql.exec(`SELECT COUNT(*) AS n FROM ${rankTable(mode)} u WHERE rgames >= ? AND rban = 0 AND (rating > ? OR (rating = ? AND rgames > ?))`, RANK.placement, rating, rating, games).toArray()[0] as { n: number }).n + 1 : null;
    return { rating: Math.round(rating), games, place, need: Math.max(0, RANK.placement - games) };
  }

  /** The whole history of one player for the filters of the statistics page (newest first, at most `limit`). */
  history(uid: string, limit = 400): HistoryRow[] {
    const sql = this.ctx.storage.sql;
    const rows = sql.exec(`SELECT m.id, m.ts, m.opp, m.opp_uid, m.won, m.kind, m.dur, m.fac, m.opp_fac, m.ver, m.flat, m.seat,
        EXISTS (SELECT 1 FROM match_data d WHERE d.id = m.id) AS has, m.ranked, m.rdelta, m.rafter, m.mode
      FROM matches m WHERE m.uid = ? ORDER BY m.ts DESC LIMIT ?`, uid, limit).toArray() as
      { id: string; ts: number; opp: string; opp_uid: string | null; won: number; kind: string; dur: number; fac: string | null; opp_fac: string | null; ver: number | null; flat: string | null; seat: number | null; has: number; ranked: number; rdelta: number | null; rafter: number | null; mode: string | null }[];
    return rows.map((m) => {
      let flat: Flat | null = null;
      try { flat = m.flat ? (JSON.parse(m.flat) as Flat) : null; } catch { flat = null; }
      return { id: m.id, ts: m.ts, opp: m.opp, oppUid: m.opp_uid, won: !!m.won, kind: m.kind, dur: m.dur ?? 0, fac: m.fac, oppFac: m.opp_fac, ver: m.ver, flat, has: !!m.has, seat: m.seat, ranked: !!m.ranked, rdelta: m.rdelta, rafter: m.rafter, mode: m.mode };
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

  /** The cards of the players of one match (null: not signed in). */
  cards(uids: (string | null)[], mode: Mode = "classic"): (PlayerCard | null)[] {
    const sql = this.ctx.storage.sql;
    return uids.map((uid, i): PlayerCard | null => {
      if (!uid) return null;
      const u = sql.exec("SELECT wins, losses, bot_wins, bot_losses FROM users WHERE uid = ?", uid).toArray()[0] as Record<string, number> | undefined, opp = uids[1 - i];
      const form = (sql.exec("SELECT won FROM matches WHERE uid = ? ORDER BY ts DESC LIMIT 6", uid).toArray() as { won: number }[]).map((m) => m.won);
      const fav = sql.exec("SELECT fac FROM matches WHERE uid = ? AND fac IS NOT NULL AND COALESCE(mode, 'classic') = ? GROUP BY fac ORDER BY COUNT(*) DESC, MAX(ts) DESC LIMIT 1", uid, mode).toArray()[0] as { fac: string } | undefined;
      const vs = opp ? (sql.exec("SELECT COALESCE(SUM(won), 0) AS w, COUNT(*) AS n FROM matches WHERE uid = ? AND opp_uid = ?", uid, opp).toArray()[0] as { w: number; n: number }) : null;
      return { w: u?.wins ?? 0, l: u?.losses ?? 0, bw: u?.bot_wins ?? 0, bl: u?.bot_losses ?? 0, form, ...this.rankOf(uid, mode), fav: fav?.fac ?? null, vs: vs ? [vs.w, vs.n - vs.w] : null };
    });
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
      streak: { current: cur, best }, fastestWin: fastest, longest, playedSecs: secs, rank: this.rankOf(uid),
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
