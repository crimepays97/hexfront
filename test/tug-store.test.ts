// "Tauziehen": saved matches, monthly season and lifetime numbers: the real Stats over an in-memory SQLite, the real room and the real routes.
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
let session: { uid: string; name: string; avatar: string | null } | null = null;
vi.mock("../src/auth", async (orig) => ({ ...(await orig<Any>()), userOf: async () => session }));

import worker from "../src/index";
import { GameRoom, VERSION } from "../src/game-room";
import { Stats } from "../src/stats";
import { softStart, TUG_BOT_ALL, TUG_BOT_PER_ACCOUNT, TUG_KEEP_ALL, TUG_KEEP_DAYS, TUG_KEEP_PER_ACCOUNT, TUG_PAIR_PER_DAY, TUG_UPLOAD_BYTES, tugNums, type TugEnd, type TugSaved } from "../src/tug-store";
// @ts-ignore plain JS module, shared with the browser
import { TUG_LOADOUT } from "../public/tug-cards.js";

type Any = any; // eslint-disable-line

const DAY = 86_400_000;
// ids that look like the real ones, so that a leak in an answer is found
const A = "d111111111", B = "d222222222", C = "d333333333";

function make() {
  const db = new DatabaseSync(":memory:");
  const exec = (q: string, ...a: (string | number | null)[]) => {
    const st = db.prepare(q);
    if (/^\s*SELECT/i.test(q)) { const rows = st.all(...a); return { toArray: () => rows, rowsWritten: 0 }; }
    const r = st.run(...a);
    return { toArray: () => [], rowsWritten: Number(r.changes) };
  };
  let alarm: number | null = null;
  const ctx = { storage: { sql: { exec }, transactionSync: (f: () => void) => f(), getAlarm: async () => alarm, setAlarm: async (t: number) => { alarm = t; } }, blockConcurrencyWhile: (f: () => unknown) => f() };
  const s = new (Stats as Any)(ctx, {}) as Stats;
  for (const [uid, name] of [[A, "Ada"], [B, "Bob"], [C, "Cleo"]]) s.upsertUser(uid, name, `https://cdn.discordapp.com/avatars/${uid.slice(1)}/x.png`);
  return { s, db, alarm: () => alarm, ring: async () => { alarm = null; await s.alarm(); } };
}

const zero = tugNums(null);
let n = 0;
const data = () => ({ seed: 5, loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2: true, strikes: null, log: [], ticks: 3600 });
function end(uids: [string | null, string | null], winner: 0 | 1 | null = 0, over: Partial<TugEnd> = {}): TugEnd {
  const game = `room:${++n}`;
  return { game, uids, winner, dur: 60, nums: [zero, zero], replay: { game, uids, winner, dur: 60, ver: VERSION, rules: 0, data: data() }, ...over };
}
// guest_matches and the other tables of before are not touched by deleting or expiry
const count = (db: DatabaseSync) => (db.prepare("SELECT COUNT(*) AS n FROM tug_games").get() as Any).n as number;

beforeEach(() => { vi.useFakeTimers({ now: Date.UTC(2027, 0, 10) }); vi.stubGlobal("WebSocket", { READY_STATE_OPEN: 1 }); session = null; });
afterEach(() => vi.useRealTimers());

describe("saved matches", () => {
  it("own first, then the others, newest first; guest and computer without a name; nothing about accounts", () => {
    const { s } = make();
    for (const uids of [[A, B], [B, C], [A, null], [null, null]] as [string | null, string | null][]) { s.tugArchive(end(uids)); vi.advanceTimersByTime(1000); }
    const list = s.tugGames(A);
    expect(list.map((g) => [g.mine, g.names])).toEqual([[true, ["Ada", "Gast"]], [true, ["Ada", "Bob"]], [false, ["Gast", "Gast"]], [false, ["Bob", "Cleo"]]]);
    const one = s.tugGame(B, list[1].id)!;
    expect(one).toMatchObject({ seat: 1, winner: 0, seed: 5, v2: true, ticks: 3600, rules: 0, ver: VERSION });
    expect(one.loadouts).toEqual([TUG_LOADOUT, TUG_LOADOUT]);
    expect(JSON.stringify([list, one, s.tugSeasonBoard(A), s.tugOwn(A)])).not.toMatch(/d?111111111|222222222|cdn\.discord|avatar/);
  });

  it("the name is looked up when shown and is not part of the record", () => {
    const { s, db } = make();
    s.tugArchive(end([A, null]));
    expect(JSON.stringify(db.prepare("SELECT * FROM tug_games").all())).not.toMatch(/Ada|Gast/);
    s.upsertUser(A, "Ada2", null);
    expect(s.tugGames(B)[0].names).toEqual(["Ada2", "Gast"]);
  });

  it("an order with a typed text is not kept", () => {
    const { s } = make(), e = end([A, B]);
    e.replay!.data.log = [{ tick: 9, team: 0, a: { type: "lvl", key: "MaxMust" } }, { tick: 9, team: 0, a: { type: "blast", key: "Erika", x: 1, y: 1 } }, { tick: 10, team: 1, a: { type: "lvl", key: "uzi" } }] as Any;
    s.tugArchive(e);
    expect(s.tugGame(A, s.tugGames(A)[0].id)!.log).toEqual([{ tick: 10, team: 1, a: { type: "lvl", key: "uzi" } }]);
  });

  it(`at most ${TUG_KEEP_PER_ACCOUNT} per account, also for the matches without any account`, () => {
    const { s, db } = make();
    for (let i = 0; i < TUG_KEEP_PER_ACCOUNT + 3; i++) { s.tugArchive(end([A, null])); vi.advanceTimersByTime(10); }
    expect(count(db)).toBe(TUG_KEEP_PER_ACCOUNT);
    for (let i = 0; i < TUG_KEEP_PER_ACCOUNT + 3; i++) s.tugArchive(end([null, null]));
    expect(count(db)).toBe(2 * TUG_KEEP_PER_ACCOUNT);
  });

  it(`at most ${TUG_KEEP_ALL} in all`, () => {
    const { s, db } = make();
    for (let i = 0; i < TUG_KEEP_ALL + 5; i++) { s.tugArchive(end([`u${i}`, null])); vi.advanceTimersByTime(10); }
    expect(count(db)).toBe(TUG_KEEP_ALL);
  });

  it(`gone after ${TUG_KEEP_DAYS} days, cleared on reading and on writing`, () => {
    const { s, db } = make();
    s.tugArchive(end([A, B]));
    const id = s.tugGames(A)[0].id;
    vi.advanceTimersByTime(TUG_KEEP_DAYS * DAY - 1000);
    expect(s.tugGames(A)).toHaveLength(1);
    vi.advanceTimersByTime(2000);
    expect(s.tugGame(A, id)).toBeNull();
    expect(count(db)).toBe(0);
    s.tugArchive(end([A, B]));
    vi.advanceTimersByTime((TUG_KEEP_DAYS + 1) * DAY);
    s.tugArchive(end([C, null]));
    expect(count(db)).toBe(1);
  });

  it("an objection hides the matches of that account from everybody else", () => {
    const { s } = make();
    s.tugArchive(end([A, B]));
    s.tugArchive(end([C, null]));
    const id = s.tugGames(A).find((g) => g.mine)!.id;
    s.tugSetOptOut(A, true);
    expect(s.tugOptOut(A)).toBe(true);
    for (const other of [B, C]) {
      expect(s.tugGames(other).map((g) => g.id)).not.toContain(id);
      expect(s.tugGame(other, id)).toBeNull();
    }
    expect(s.tugGames(A).map((g) => g.id)).toContain(id);
    expect(s.tugGame(A, id)).not.toBeNull();
    s.tugSetOptOut(A, false);
    expect(s.tugGame(C, id)).not.toBeNull();
  });

  it("deleting takes away every match of the account, for everybody", () => {
    const { s, db } = make();
    s.tugArchive(end([A, B]));
    s.tugArchive(end([null, A]));
    s.tugArchive(end([B, C]));
    s.recordGuest({ id: "g1", kind: "human", names: ["Ada", "x"], guests: 1, facs: [null, null], winner: 0, dur: 9, ver: 1 });
    expect(s.tugForget(A)).toBe(2);
    expect(db.prepare("SELECT COUNT(*) AS n FROM guest_matches").get()).toEqual({ n: 1 });
    expect(s.tugGames(B).map((g) => g.names)).toEqual([["Bob", "Cleo"]]);
  });
});

describe("season", () => {
  it(`rates two different accounts, at most ${TUG_PAIR_PER_DAY} times a day; guests, one account twice and draws not`, () => {
    const { s } = make();
    for (const e of [end([A, null]), end([A, A]), end([A, B], null)]) s.tugArchive(e);
    expect(s.tugSeasonBoard(A).rows).toEqual([]);
    const first = end([A, B]);
    s.tugArchive(first);
    s.tugArchive(first); // the same match again
    for (let i = 0; i < TUG_PAIR_PER_DAY + 3; i++) s.tugArchive(end(i % 2 ? [B, A] : [A, B], i % 2 ? 1 : 0));
    const board = s.tugSeasonBoard(A);
    expect(board.season).toBe("2027-01");
    expect(board.rows.map((r) => [r.place, r.name, r.games, r.wins, r.losses, r.me])).toEqual([[1, "Ada", 5, 5, 0, true], [2, "Bob", 5, 0, 5, false]]);
    expect(board.me).toMatchObject({ place: 1, games: 5 });
    expect(board.rows[0].rating).toBeGreaterThan(1000);
    vi.advanceTimersByTime(DAY + 1);
    s.tugArchive(end([A, B]));
    expect(s.tugSeasonBoard(A).rows[0].games).toBe(6);
  });

  it("a new month halves the distance to 1000", () => {
    const { s } = make();
    for (let i = 0; i < 5; i++) s.tugArchive(end([A, B]));
    const before = s.tugSeasonBoard(A).me.rating;
    vi.setSystemTime(Date.UTC(2027, 1, 1));
    const next = s.tugSeasonBoard(A);
    expect(next.rows).toEqual([]);
    expect(next.me).toMatchObject({ games: 0, place: null });
    expect(Math.abs(next.me.rating - (1000 + (before - 1000) * 0.5))).toBeLessThanOrEqual(1);
    expect(softStart(1200, 2)).toBe(1050);
  });
});

describe("lifetime numbers", () => {
  it("sums, longest match, best streak; bestCombo is a best value", () => {
    const { s } = make();
    const nums = (o: object) => [tugNums(o), zero] as [Any, Any];
    s.tugArchive(end([A, B], 0, { dur: 100, nums: nums({ kills: 4, bestCombo: 7 }) }));
    s.tugArchive(end([A, B], 0, { dur: 300, nums: nums({ kills: 1, bestCombo: 3 }) }));
    s.tugArchive(end([A, B], 1, { dur: 50 }));
    expect(s.tugOwn(A)).toMatchObject({ games: 3, wins: 2, losses: 1, secs: 450, longest: 300, streak: 0, bestStreak: 2, kills: 5, bestCombo: 7, holds: 0 });
    expect(s.tugOwn(B)).toMatchObject({ games: 3, wins: 1, losses: 2, kills: 0 });
  });
  it("checks and caps what a browser sends", () => {
    expect(tugNums({ kills: 1e12, score: -1, bought: 1.5, crates: "3", rushes: 2 })).toEqual({ ...zero, kills: 10_000, rushes: 2 });
  });
});

/** The real room with the real statistics behind it. */
function room(stats: Stats, uids: (string | undefined)[]) {
  const rpc = new Proxy(stats as Any, { get: (t, k: string) => async (...a: unknown[]) => t[k](...a) }); // over RPC every method answers with a promise
  const env: Any = { STATS: { idFromName: () => 0, get: () => rpc }, LOBBY: { idFromName: () => 0, get: () => ({ wasRanked: async () => false, wasSearched: async () => false }) } };
  const m = new Map<string, Any>(), sockets: Any[] = [], waiting: Promise<unknown>[] = [];
  const storage = {
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string | Record<string, Any>, v?: Any) => { for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) m.set(a, structuredClone(b)); },
    delete: async (k: string) => { m.delete(k); }, deleteAll: async () => m.clear(), setAlarm: async () => {}, deleteAlarm: async () => {},
  };
  const r = new (GameRoom as Any)({ storage, id: { toString: () => "room" }, waitUntil: (p: Promise<unknown>) => { waiting.push(p); }, getWebSockets: () => sockets }, env) as GameRoom;
  const ws: Any[] = uids.map((uid) => {
    let att: Any = { seat: null, uid };
    const s = { readyState: 1, send: () => {}, close: () => {}, serializeAttachment: (a: Any) => { att = a; }, deserializeAttachment: () => att };
    sockets.push(s);
    return s;
  });
  const say = (s: Any, msg: Any) => r.webSocketMessage(s, JSON.stringify(msg));
  const start = async () => {
    for (const s of ws) await say(s, { type: "join", name: "Frei Getippt", tug: true, cards: TUG_LOADOUT });
    for (const t of ["ready", "loaded"]) for (const s of ws) await say(s, { type: t });
    vi.setSystemTime(m.get("game").startAt + 10_000);
  };
  const drop = async (s: Any) => { s.readyState = 3; await r.webSocketClose(s, 1001); };
  /** Lets the time pass and runs the alarm of the room. */
  const wait = async (ms: number) => { vi.advanceTimersByTime(ms); await r.alarm(); };
  return { a: ws[0], b: ws[1], say, start, drop, wait, g: () => m.get("game") };
}

describe("from the room", () => {
  const over = (winner: 0 | 1, kills: number) => ({ type: "over", winner, tick: 500, tugStats: { kills } });

  it("saved and counted when both browsers agree, with the orders of both sides", async () => {
    const { s, db } = make(), w = room(s, [A, B]);
    await w.start();
    for (const x of [w.a, w.b]) await w.say(x, { type: "action", action: { type: "queue", key: "uzi", d: 1 } });
    await w.say(w.a, over(0, 3));
    expect(count(db)).toBe(0);
    await w.say(w.b, over(0, 8));
    const g = s.tugGame(A, s.tugGames(A)[0].id)!;
    expect(g.log.map((e) => e.team)).toEqual([0, 1]);
    expect(g).toMatchObject({ winner: 0, names: ["Ada", "Bob"], seed: w.g().seed });
    expect([s.tugOwn(A).kills, s.tugOwn(B).kills]).toEqual([3, 8]);
    expect(s.tugSeasonBoard(A).rows).toHaveLength(2);
    expect(JSON.stringify(db.prepare("SELECT * FROM tug_games").all())).not.toContain("Frei Getippt");
  });

  it("guests keep no name; a draw both agree on is saved", async () => {
    const { s, db } = make(), w = room(s, [undefined, undefined]);
    await w.start();
    for (const x of [w.a, w.b]) await w.say(x, { type: "over", draw: true, tick: 500 });
    expect(s.tugGames(A)[0]).toMatchObject({ names: ["Gast", "Gast"], winner: null });
    expect(JSON.stringify(db.prepare("SELECT * FROM tug_games").all())).not.toContain("Frei Getippt");
  });

  it("a disagreement counts and saves nothing; giving up counts but is not saved", async () => {
    const { s, db } = make(), w = room(s, [A, B]);
    await w.start();
    await w.say(w.a, over(0, 1));
    await w.say(w.b, over(1, 1));
    expect([count(db), s.tugOwn(A).games, s.tugSeasonBoard(A).rows.length]).toEqual([0, 0, 0]);
    const q = room(s, [A, B]);
    await q.start();
    vi.setSystemTime(q.g().startAt + 130_000);
    await q.say(q.a, { type: "resign" });
    expect([count(db), s.tugOwn(B).wins, s.tugSeasonBoard(A).rows[0].name]).toEqual([0, 1, "Bob"]);
  });
});

/** A running match of two accounts, `secs` seconds in. */
async function playing(secs: number) {
  const x = make(), w = room(x.s, [A, B]);
  await w.start();
  vi.setSystemTime(w.g().startAt + secs * 1000);
  return { ...x, ...w };
}
const wins = (s: Stats) => [s.tugOwn(A).wins, s.tugOwn(B).losses, s.tugSeasonBoard(A).rows.length];

describe("staying away", () => {
  const over = { type: "over", winner: 0, tick: 9000 };

  it("counts as a loss after the grace time, for season and lifetime numbers, not for the pair balance", async () => {
    const w = await playing(150);
    await w.drop(w.b);
    await w.wait(59_000);
    expect(wins(w.s)).toEqual([0, 0, 0]);
    await w.wait(2000);
    expect(wins(w.s)).toEqual([1, 1, 2]);
    expect(w.s.tugOwn(A).secs).toBe(150);
    expect([count(w.db), w.s.tugPair([A, B])]).toEqual([0, null]);
  });

  it("the winner's own report alone ends nothing while the other is away, and leaving afterwards does not save the other", async () => {
    const w = await playing(170);
    await w.drop(w.b);
    await w.say(w.a, over);
    expect([w.g().phase, ...wins(w.s)]).toEqual(["play", 0, 0, 0]);
    vi.advanceTimersByTime(10_000);
    await w.drop(w.a);
    await w.wait(60_000);
    expect(wins(w.s)).toEqual([1, 1, 2]);
  });

  it("closing the page right after the winner's report counts too; coming back and reporting is a normal end", async () => {
    const w = await playing(170);
    await w.say(w.a, over);
    await w.drop(w.b);
    expect(wins(w.s)).toEqual([0, 0, 0]);
    await w.wait(61_000);
    expect(wins(w.s)).toEqual([1, 1, 2]);
    const q = await playing(170);
    await q.say(q.a, over);
    await q.say(q.b, over);
    await q.drop(q.b);
    await q.wait(61_000);
    expect([count(q.db), ...wins(q.s)]).toEqual([1, 1, 1, 2]);
  });

  it("a report alone without anybody leaving counts nothing", async () => {
    const w = await playing(170);
    await w.say(w.a, over);
    await w.wait(120_000);
    expect(wins(w.s)).toEqual([0, 0, 0]);
  });

  it("no season points before two minutes of play, neither for giving up nor for leaving", async () => {
    const w = await playing(100);
    await w.say(w.b, { type: "resign" });
    expect(wins(w.s)).toEqual([1, 1, 0]);
    const q = await playing(90);
    await q.drop(q.b);
    await q.wait(61_000);
    expect(wins(q.s)).toEqual([1, 1, 0]);
    const late = await playing(125);
    await late.say(late.b, { type: "resign" });
    expect(wins(late.s)).toEqual([1, 1, 2]);
  });

  it("a match with a difference in the check sums is not saved, also when it shows after the end", async () => {
    const sum = (hash: number) => ({ type: "sum", tick: 600, hash, n: 0, v: 1 });
    const w = await playing(150);
    await w.say(w.a, sum(1));
    await w.say(w.b, sum(2));
    for (const x of [w.a, w.b]) await w.say(x, over);
    expect([count(w.db), ...wins(w.s)]).toEqual([0, 1, 1, 2]);
    const q = await playing(150);
    for (const x of [q.a, q.b]) await q.say(x, over);
    expect(count(q.db)).toBe(1);
    await q.say(q.a, sum(1));
    await q.say(q.b, sum(2));
    expect(count(q.db)).toBe(0);
  });
});

describe("uploads and expiry", () => {
  const up = (uid: string, game: string): TugSaved => ({ game, uids: [uid, null], winner: 0, dur: 60, ver: VERSION, rules: 0, data: { ...data(), bot: { seat: 1, level: "easy" } } });

  it(`uploads never push out a match of the room: ${TUG_BOT_PER_ACCOUNT} per account, ${TUG_BOT_ALL} in all, apart`, async () => {
    const { s, db } = make();
    await s.tugArchive(end([A, B]));
    let t = 0;
    for (let account = 0; account < 12; account++)
      for (let i = 0; i < TUG_BOT_PER_ACCOUNT + 2; i++) { vi.advanceTimersByTime(200_000); await s.tugAdd(up(account ? `u${account}` : A, `bot:${++t}`), account ? `u${account}` : A); }
    expect(count(db)).toBe(TUG_BOT_ALL + 1);
    expect(s.tugGames(A).filter((g) => g.mine && g.names.includes("Computer")).length).toBe(0); // the oldest went first
    expect(s.tugGames(A).map((g) => g.names)).toContainEqual(["Ada", "Bob"]);
    expect((db.prepare("SELECT COUNT(*) AS n FROM tug_games WHERE ua = 'u11'").get() as Any).n).toBe(TUG_BOT_PER_ACCOUNT);
  });

  it("the daily alarm deletes what expired without anybody asking, and stops when nothing is left", async () => {
    const x = make();
    await x.s.tugArchive(end([A, B]));
    expect(x.alarm()).toBe(Date.now() + DAY);
    vi.advanceTimersByTime(DAY);
    await x.ring();
    expect([count(x.db), x.alarm()]).toEqual([1, Date.now() + DAY]);
    vi.advanceTimersByTime(TUG_KEEP_DAYS * DAY);
    await x.ring();
    expect([count(x.db), x.alarm()]).toEqual([0, null]);
  });
});

describe("routes", () => {
  const { s } = make();
  const env: Any = { STATS: { idFromName: () => 0, get: () => s } };
  const call = async (path: string, method = "GET", body?: unknown, origin = "https://t.test") =>
    (await worker.fetch!(new Request("https://t.test" + path, { method, headers: { Origin: origin }, body: body === undefined ? undefined : JSON.stringify(body) }) as Any, env)) as Response;
  const upload = { seed: 9, ticks: 1200, seat: 0, level: "easy", winner: 0, v2: false, ver: VERSION, rules: 0, loadouts: [TUG_LOADOUT, TUG_LOADOUT], log: [{ tick: 40, team: 1, a: { type: "queue", key: "uzi", d: 1, name: "x" } }] };

  it("everything needs a sign-in", async () => {
    for (const [p, m] of [["season", "GET"], ["me", "GET"], ["games", "GET"], ["game?id=x", "GET"], ["optout", "GET"], ["optout", "POST"], ["games", "POST"], ["games", "DELETE"]])
      expect((await call("/api/tug/" + p, m)).status, m + " " + p).toBe(401);
  });

  it("a match against the computer is checked, limited, never rated", async () => {
    session = { uid: A, name: "Ada", avatar: null };
    expect((await call("/api/tug/games", "POST", upload, "https://evil.test")).status).toBe(403);
    for (const bad of [{ ...upload, loadouts: [TUG_LOADOUT] }, { ...upload, seed: "9" }, { ...upload, ticks: 10 }, { ...upload, log: [{ tick: 1, team: 0, a: { type: "give" } }] }, { ...upload, log: Array(6001).fill({ tick: 1, team: 0, a: { type: "fence" } }) }])
      expect((await call("/api/tug/games", "POST", bad)).status).toBe(400);
    expect((await call("/api/tug/games", "POST", { ...upload, pad: "x".repeat(TUG_UPLOAD_BYTES) })).status).toBe(413);
    expect((await call("/api/tug/games", "POST", upload)).status).toBe(204);
    expect((await call("/api/tug/games", "POST", { ...upload, seed: 10 })).status).toBe(429);
    const { games } = (await (await call("/api/tug/games")).json()) as Any;
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({ names: ["Ada", "Computer"], mine: true });
    const one = (await (await call("/api/tug/game?id=" + games[0].id)).json()) as Any;
    expect(one).toMatchObject({ bot: { seat: 1, level: "easy" }, seat: 0 });
    expect(one.log).toEqual([{ tick: 40, team: 1, a: { type: "queue", key: "uzi", d: 1 } }]);
    expect((await (await call("/api/tug/season")).json() as Any).rows).toEqual([]);
    expect((await (await call("/api/tug/me")).json() as Any).games).toBe(0);
  });

  it("objection and deleting", async () => {
    session = { uid: A, name: "Ada", avatar: null };
    expect((await call("/api/tug/optout", "POST", { hidden: "yes" })).status).toBe(400);
    expect((await call("/api/tug/optout", "POST", { hidden: true })).status).toBe(204);
    expect(await (await call("/api/tug/optout")).json()).toEqual({ hidden: true });
    expect(await (await call("/api/tug/games", "DELETE")).json()).toEqual({ deleted: 1 });
    expect(await (await call("/api/tug/games")).json()).toEqual({ games: [] });
  });
});
