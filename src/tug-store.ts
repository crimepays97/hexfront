// "Tauziehen": saved matches (to play against later), the monthly season and the lifetime numbers of an account. Pure functions over the SQLite
// of the Stats object (stats.ts). What is kept, how long and who sees it: docs/packages/tauziehen-speicherung.md.
// @ts-ignore plain JS module, shared with the browser and the tests
import { RANK, rankStep, shownRating } from "../public/rank.js";
// @ts-ignore plain JS module
import { draftDeckOk, loadoutOk, strikesOk, TUG, TUG_STRIKES, TUG_TIER } from "../public/tug-cards.js";
import { rtEntry, type RtLogEntry } from "../public/rt.js";
import { TUG_LEVELS, TUG_MAX_TICKS } from "./balance-tug";

/** Saved matches: how long, how many per account (the matches without any account share one such quota) and how many in all. */
export const TUG_KEEP_DAYS = 90, TUG_KEEP_PER_ACCOUNT = 30, TUG_KEEP_ALL = 200;
/** Uploaded matches against the computer have their own limits: they never push out a match of the room. */
export const TUG_BOT_PER_ACCOUNT = 10, TUG_BOT_ALL = 100;
/** A match the server decided (given up, stayed away) gives season points only after this time of play. */
export const TUG_DECIDED_MIN_SECS = 120;
/** Rated matches of the same two accounts within 24 hours. */
export const TUG_PAIR_PER_DAY = 5;
/** An upload of a match against the computer: size in bytes and number of orders. */
export const TUG_UPLOAD_BYTES = 500_000, TUG_UPLOAD_ORDERS = 6000;
const DAY_MS = 86_400_000;

/** The lifetime numbers the browser sends for its own seat at the end, with the most one match can add. `bestCombo` is a best value, the rest are sums. */
export const TUG_NUMS = { kills: 10_000, score: 10_000_000, bought: 5000, crates: 1000, rushes: 1000, holds: 10_000, bestCombo: 1000 } as const;
export type TugNums = Record<keyof typeof TUG_NUMS, number>;
const NUM_KEYS = Object.keys(TUG_NUMS) as (keyof TugNums)[];

/** Missing or anything but a whole number from 0 up: 0; more than the limit: the limit. */
export function tugNums(x: unknown): TugNums {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  return Object.fromEntries(NUM_KEYS.map((k) => { const v = o[k]; return [k, typeof v === "number" && Number.isInteger(v) && v > 0 ? Math.min(v, TUG_NUMS[k]) : 0]; })) as TugNums;
}

export const tugRulesVersion = (): number => (TUG.v2 as { rules?: number } | undefined)?.rules ?? 0;

/** What a saved match needs to be computed again (createRt(seed, {tug: {loadouts, v2, strikes, levels}}) with the log). Holds no account. */
export interface TugReplayData {
  seed: number; loadouts: (string[] | null)[]; v2: boolean; strikes?: string[][] | null; log: RtLogEntry[]; ticks: number;
  /** Matches against the computer only: the seat the computer played and its level. */
  bot?: { seat: 0 | 1; level: string };
}

/** Never holds a name: names are looked up by account when the match is shown. */
export interface TugSaved {
  /** Unique per match (room and seed, or account, seed and length): saved once. */
  game: string;
  uids: [string | null, string | null];
  winner: 0 | 1 | null;
  /** Seconds. */
  dur: number;
  ver: number;
  rules: number;
  data: TugReplayData;
}

/** The end of one match of the room, for the season and the lifetime numbers (and, if both browsers agreed, to be saved). */
export interface TugEnd {
  game: string;
  uids: [string | null, string | null];
  winner: 0 | 1 | null;
  dur: number;
  nums: [TugNums, TugNums];
  replay: TugSaved | null;
  /** Decided by the server before TUG_DECIDED_MIN_SECS: no season points. */
  tooShort?: boolean;
}

export function tugSchema(sql: SqlStorage): void {
  sql.exec("CREATE TABLE IF NOT EXISTS tug_games (id TEXT PRIMARY KEY, game TEXT NOT NULL UNIQUE, ts INTEGER NOT NULL, ua TEXT, ub TEXT, bot INTEGER, winner INTEGER, dur INTEGER NOT NULL, ver INTEGER NOT NULL, rules INTEGER NOT NULL, data TEXT NOT NULL)");
  // accounts that object to their matches being offered to others
  sql.exec("CREATE TABLE IF NOT EXISTS tug_hidden (uid TEXT PRIMARY KEY, ts INTEGER NOT NULL)");
  // matches already counted (a repeated report changes nothing) and the rated pairs of the last day; a < b
  sql.exec("CREATE TABLE IF NOT EXISTS tug_counted (game TEXT PRIMARY KEY, ts INTEGER NOT NULL, a TEXT, b TEXT, rated INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS tug_season (uid TEXT NOT NULL, season TEXT NOT NULL, rating REAL NOT NULL, games INTEGER NOT NULL, wins INTEGER NOT NULL, losses INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (uid, season))");
  sql.exec(`CREATE TABLE IF NOT EXISTS tug_totals (uid TEXT PRIMARY KEY, games INTEGER NOT NULL, wins INTEGER NOT NULL, losses INTEGER NOT NULL, secs INTEGER NOT NULL, longest INTEGER NOT NULL,
    streak INTEGER NOT NULL, best_streak INTEGER NOT NULL, ${NUM_KEYS.map((k) => `${k} INTEGER NOT NULL`).join(", ")})`);
}

/** The season of a moment: the calendar month in UTC, "2026-12". */
export const tugSeason = (now: number): string => new Date(now).toISOString().slice(0, 7);
const monthNo = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));

/** Soft restart: with every new month the distance to the start value is halved. */
export const softStart = (old: number, months: number): number => RANK.start + (old - RANK.start) * 0.5 ** months;

interface SeasonState { r: number; n: number; wins: number; losses: number; last: number }

function seasonState(sql: SqlStorage, uid: string, season: string): SeasonState {
  const row = sql.exec("SELECT season, rating, games, wins, losses, last FROM tug_season WHERE uid = ? AND season <= ? ORDER BY season DESC LIMIT 1", uid, season).toArray()[0] as
    { season: string; rating: number; games: number; wins: number; losses: number; last: number } | undefined;
  if (row?.season === season) return { r: row.rating, n: row.games, wins: row.wins, losses: row.losses, last: row.last };
  return { r: row ? softStart(row.rating, monthNo(season) - monthNo(row.season)) : RANK.start, n: 0, wins: 0, losses: 0, last: 0 };
}

const banned = (sql: SqlStorage, uid: string) => !!(sql.exec("SELECT rban FROM users WHERE uid = ?", uid).toArray()[0] as { rban: number } | undefined)?.rban;

/** Season points of one agreed match between two different accounts, with the rank calculation of the other modes. */
function rate(sql: SqlStorage, uids: [string, string], winner: 0 | 1, now: number): boolean {
  const [a, b] = [...uids].sort();
  const k = (sql.exec("SELECT COUNT(*) AS n FROM tug_counted WHERE a = ? AND b = ? AND rated = 1 AND ts > ?", a, b, now - DAY_MS).toArray()[0] as { n: number }).n;
  if (k >= TUG_PAIR_PER_DAY || banned(sql, a) || banned(sql, b)) return false;
  const season = tugSeason(now), st = uids.map((u) => seasonState(sql, u, season));
  const step = rankStep(st[0], st[1], winner === 0, k, now) as { ranked: boolean; da: number; db: number };
  if (!step.ranked) return false;
  [step.da, step.db].forEach((d, seat) => {
    const s = st[seat], won = winner === seat ? 1 : 0;
    sql.exec("INSERT OR REPLACE INTO tug_season (uid, season, rating, games, wins, losses, last) VALUES (?, ?, ?, ?, ?, ?, ?)",
      uids[seat], season, s.r + d, s.n + 1, s.wins + won, s.losses + 1 - won, now);
  });
  return true;
}

function addTotals(sql: SqlStorage, uid: string, won: boolean | null, secs: number, nums: TugNums): void {
  const old = sql.exec("SELECT * FROM tug_totals WHERE uid = ?", uid).toArray()[0] as Record<string, number> | undefined;
  const o = (k: string) => Number(old?.[k] ?? 0);
  const streak = won ? o("streak") + 1 : 0;
  const values = [o("games") + 1, o("wins") + (won === true ? 1 : 0), o("losses") + (won === false ? 1 : 0), o("secs") + secs, Math.max(o("longest"), secs), streak, Math.max(o("best_streak"), streak),
    ...NUM_KEYS.map((k) => (k === "bestCombo" ? Math.max(o(k), nums[k]) : o(k) + nums[k]))];
  sql.exec(`INSERT OR REPLACE INTO tug_totals (uid, games, wins, losses, secs, longest, streak, best_streak, ${NUM_KEYS.join(", ")}) VALUES (?${", ?".repeat(values.length)})`, uid, ...values);
}

/** Removes what is older than TUG_KEEP_DAYS; called on every write and read. */
export function tugExpire(sql: SqlStorage, now: number): void {
  sql.exec("DELETE FROM tug_games WHERE ts < ?", now - TUG_KEEP_DAYS * DAY_MS);
}

/** A match found to be unfit after it was saved (the two browsers computed it differently). */
export const tugDropGame = (sql: SqlStorage, game: string): void => { sql.exec("DELETE FROM tug_games WHERE game = ?", game); };

/** Expires and says whether any saved match is left (the daily alarm goes on only then). */
export function tugTidy(sql: SqlStorage, now: number): boolean {
  tugExpire(sql, now);
  return (sql.exec("SELECT COUNT(*) AS n FROM tug_games").toArray()[0] as { n: number }).n > 0;
}

/** An order with a free text key that names no card and no strike (the game refuses it anyway) is not kept: the log holds nothing typed by anybody. */
const known = (e: RtLogEntry) => {
  const a = e.a as { type: string; key?: string };
  return a.type === "lvl" ? Object.hasOwn(TUG_TIER, a.key!) || a.key === "brk" : a.type === "blast" ? Object.hasOwn(TUG_STRIKES, a.key!) : true;
};

/** Saves one match (once) and throws out the expired ones and those beyond the limits. */
export function tugSave(sql: SqlStorage, m: TugSaved, now: number): string | null {
  tugExpire(sql, now);
  const id = crypto.randomUUID();
  const ins = sql.exec("INSERT OR IGNORE INTO tug_games (id, game, ts, ua, ub, bot, winner, dur, ver, rules, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id, m.game, now, m.uids[0], m.uids[1], m.data.bot?.seat ?? null, m.winner, m.dur, m.ver, m.rules, JSON.stringify({ ...m.data, log: m.data.log.filter(known) }));
  if (ins.rowsWritten === 0) return null;
  const accounts = [...new Set(m.uids.filter((u): u is string => !!u))];
  // matches of the room and uploads against the computer (column bot) are limited apart
  const up = m.data.bot !== undefined, kind = up ? "bot IS NOT NULL" : "bot IS NULL", each = up ? TUG_BOT_PER_ACCOUNT : TUG_KEEP_PER_ACCOUNT;
  const trim = (where: string, keep: number, ...a: string[]) =>
    sql.exec(`DELETE FROM tug_games WHERE id IN (SELECT id FROM tug_games WHERE ${kind} AND ${where} ORDER BY ts DESC, rowid DESC LIMIT -1 OFFSET ${keep})`, ...a);
  for (const uid of accounts) trim("(ua = ? OR ub = ?)", each, uid, uid);
  if (!accounts.length) trim("ua IS NULL AND ub IS NULL", each);
  trim("1", up ? TUG_BOT_ALL : TUG_KEEP_ALL);
  return id;
}

/** Deletes every saved match the account sat in; returns how many. */
export function tugDelete(sql: SqlStorage, uid: string): number {
  const n = (sql.exec("SELECT COUNT(*) AS n FROM tug_games WHERE ua = ? OR ub = ?", uid, uid).toArray()[0] as { n: number }).n;
  sql.exec("DELETE FROM tug_games WHERE ua = ? OR ub = ?", uid, uid);
  return n;
}

export const tugHidden = (sql: SqlStorage, uid: string): boolean => sql.exec("SELECT uid FROM tug_hidden WHERE uid = ?", uid).toArray().length > 0;
export function tugHide(sql: SqlStorage, uid: string, hidden: boolean, now: number): void {
  if (hidden) sql.exec("INSERT OR REPLACE INTO tug_hidden (uid, ts) VALUES (?, ?)", uid, now);
  else sql.exec("DELETE FROM tug_hidden WHERE uid = ?", uid);
}

/** The end of a room match: counted once. The same account on both seats counts for nothing. */
export function tugEnd(sql: SqlStorage, e: TugEnd, now: number): void {
  const [ua, ub] = e.uids;
  const [a, b] = ua && ub ? [ua, ub].sort() : [ua, ub];
  const ins = sql.exec("INSERT OR IGNORE INTO tug_counted (game, ts, a, b, rated) VALUES (?, ?, ?, ?, 0)", e.game, now, a, b);
  if (ins.rowsWritten === 0) return;
  sql.exec("DELETE FROM tug_counted WHERE ts < ?", now - 2 * DAY_MS);
  if (e.replay) tugSave(sql, e.replay, now);
  if (ua && ua === ub) return;
  e.uids.forEach((uid, seat) => { if (uid) addTotals(sql, uid, e.winner === null ? null : e.winner === seat, e.dur, e.nums[seat]); });
  if (ua && ub && e.winner !== null && !e.tooShort && rate(sql, [ua, ub], e.winner, now)) sql.exec("UPDATE tug_counted SET rated = 1 WHERE game = ?", e.game);
}

/** The season board (best first) and the own place; no account ids leave the server. */
export function tugBoard(sql: SqlStorage, uid: string, now: number) {
  const season = tugSeason(now);
  const all = sql.exec("SELECT s.uid, COALESCE(u.name, 'Spieler') AS name, s.rating, s.games, s.wins, s.losses FROM tug_season s LEFT JOIN users u ON u.uid = s.uid WHERE s.season = ? AND COALESCE(u.rban, 0) = 0 ORDER BY s.rating DESC, s.games DESC", season).toArray() as
    { uid: string; name: string; rating: number; games: number; wins: number; losses: number }[];
  const rows = all.map((r, i) => ({ place: i + 1, name: r.name, rating: shownRating(r.rating) as number, games: r.games, wins: r.wins, losses: r.losses, me: r.uid === uid }));
  const mine = rows.find((r) => r.me), s = seasonState(sql, uid, season);
  return { season, rows: rows.slice(0, 100), total: rows.length, me: { place: mine?.place ?? null, rating: shownRating(s.r) as number, games: s.n, wins: s.wins, losses: s.losses } };
}

export function tugMine(sql: SqlStorage, uid: string) {
  const r = sql.exec("SELECT * FROM tug_totals WHERE uid = ?", uid).toArray()[0] as Record<string, number> | undefined;
  const v = (k: string) => Number(r?.[k] ?? 0);
  return {
    games: v("games"), wins: v("wins"), losses: v("losses"), secs: v("secs"), longest: v("longest"), streak: v("streak"), bestStreak: v("best_streak"),
    ...(Object.fromEntries(NUM_KEYS.map((k) => [k, v(k)])) as TugNums),
  };
}

interface GameRow { id: string; ts: number; ua: string | null; ub: string | null; na: string | null; nb: string | null; bot: number | null; winner: 0 | 1 | null; dur: number; ver: number; rules: number }
/** Names come from the account at the moment of showing. */
const SELECT = "SELECT g.id, g.ts, g.ua, g.ub, x.name AS na, y.name AS nb, g.bot, g.winner, g.dur, g.ver, g.rules";
const FROM = "FROM tug_games g LEFT JOIN users x ON x.uid = g.ua LEFT JOIN users y ON y.uid = g.ub";
/** Visible to the asking account: no OTHER account of the match objects. Takes the asking uid twice. */
const VISIBLE = "NOT EXISTS (SELECT 1 FROM tug_hidden h WHERE (h.uid = g.ua AND h.uid <> ?) OR (h.uid = g.ub AND h.uid <> ?))";
/** One match as the browser gets it: names by seat ("Computer", "Gast" without an account). */
const shown = (r: GameRow, uid: string) => ({
  id: r.id, at: r.ts, dur: r.dur, winner: r.winner, mine: r.ua === uid || r.ub === uid, ver: r.ver, rules: r.rules,
  names: [[r.ua, r.na], [r.ub, r.nb]].map(([account, name], seat) => (r.bot === seat ? "Computer" : account ? name ?? "Spieler" : "Gast")),
});

/** The own matches first, then the others, each newest first. */
export function tugList(sql: SqlStorage, uid: string, now: number) {
  tugExpire(sql, now);
  const own = sql.exec(`${SELECT} ${FROM} WHERE (g.ua = ? OR g.ub = ?) AND ${VISIBLE} ORDER BY g.ts DESC, g.rowid DESC`, uid, uid, uid, uid).toArray() as unknown as GameRow[];
  const others = sql.exec(`${SELECT} ${FROM} WHERE COALESCE(g.ua, '') <> ? AND COALESCE(g.ub, '') <> ? AND ${VISIBLE} ORDER BY g.ts DESC, g.rowid DESC`, uid, uid, uid, uid).toArray() as unknown as GameRow[];
  return [...own, ...others].map((r) => shown(r, uid));
}

/** One saved match to compute again; `seat`: where the asking account sat (null: not its match). Null: none, expired or not offered. */
export function tugOne(sql: SqlStorage, uid: string, id: string, now: number) {
  tugExpire(sql, now);
  const r = sql.exec(`${SELECT}, g.data ${FROM} WHERE g.id = ? AND ${VISIBLE}`, id, uid, uid).toArray()[0] as unknown as (GameRow & { data: string }) | undefined;
  if (!r) return null;
  let data: TugReplayData;
  try { data = JSON.parse(r.data) as TugReplayData; } catch { return null; }
  return { ...shown(r, uid), seat: r.ua === uid ? 0 : r.ub === uid ? 1 : null, ...data };
}

const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/** A match against the computer as a browser sends it: checked field by field, unknown fields are dropped. Null when anything does not fit. */
export function tugUpload(x: unknown, orders: readonly string[], version: number): Omit<TugSaved, "game" | "uids"> & { seat: 0 | 1 } | null {
  const o = x as Record<string, unknown> | null;
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  if (!whole(o.seed, 0, 0xffffffff) || !whole(o.ticks, 300, TUG_MAX_TICKS) || !whole(o.seat, 0, 1) || !TUG_LEVELS.includes(o.level as string)) return null;
  if (!(o.winner === 0 || o.winner === 1 || o.winner === null) || typeof o.v2 !== "boolean" || !whole(o.ver, 1, version) || !whole(o.rules, 0, tugRulesVersion())) return null;
  const decks = o.loadouts, strikes = o.strikes ?? null;
  if (!Array.isArray(decks) || decks.length !== 2 || !decks.every((d) => loadoutOk(d) || draftDeckOk(d))) return null;
  if (strikes !== null && !(Array.isArray(strikes) && strikes.length === 2 && strikes.every((s) => strikesOk(s)))) return null;
  if (!Array.isArray(o.log) || o.log.length > TUG_UPLOAD_ORDERS) return null;
  const log: RtLogEntry[] = [];
  for (const e of o.log as { tick?: unknown; team?: unknown; a?: { type?: unknown } }[]) {
    if (!e || !whole(e.tick, 0, o.ticks + 600) || !whole(e.team, 0, 1) || typeof e.a?.type !== "string" || !orders.includes(e.a.type)) return null;
    let entry: RtLogEntry | null = null;
    try { entry = rtEntry(e.tick, e.team, e.a as never); } catch { /* refused below */ }
    if (!entry || JSON.stringify(entry).length > 200) return null;
    log.push(entry);
  }
  const seat = o.seat as 0 | 1;
  return {
    seat, winner: o.winner, dur: Math.round(o.ticks / 60), ver: o.ver, rules: o.rules,
    data: { seed: o.seed, loadouts: decks.map((d: string[]) => [...d]), v2: o.v2, strikes: strikes && (strikes as string[][]).map((s) => [...s]), log, ticks: o.ticks, bot: { seat: (1 - seat) as 0 | 1, level: o.level as string } },
  };
}
