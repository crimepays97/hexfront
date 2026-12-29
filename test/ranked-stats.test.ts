// Rank points per mode (Ben 29.12.2026: the boards of Classic and Endless Spawn are separate): the real Stats over an in-memory SQLite.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it, vi } from "vitest";

vi.mock("cloudflare:workers", () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));

import { Stats, type MatchResult } from "../src/stats";
import { modeOf } from "../src/modes";

function make(db = new DatabaseSync(":memory:")): Stats {
  const exec = (q: string, ...a: (string | number | null)[]) => {
    const st = db.prepare(q);
    if (/^\s*SELECT/i.test(q)) { const rows = st.all(...a); return { toArray: () => rows, rowsWritten: 0 }; }
    const r = st.run(...a);
    return { toArray: () => [], rowsWritten: Number(r.changes) };
  };
  const ctx = { storage: { sql: { exec }, transactionSync: (f: () => void) => f() }, blockConcurrencyWhile: (f: () => unknown) => f() };
  return new (Stats as any)(ctx, {}) as Stats; // eslint-disable-line
}

let n = 0;
const game = (mode: "classic" | "alt" | undefined, winner: 0 | 1 = 0): MatchResult =>
  ({ id: `m${++n}`, winner, uids: ["a", "b"], oppUids: ["b", "a"], names: ["Ada", "Bob"], kind: "human", ranked: true, mode });
const points = (s: Stats, mode: "classic" | "alt") => ["a", "b"].map((u) => s.rating(u, mode)!);

describe("rank points per mode", () => {
  it("a Classic result leaves the Endless points alone and the other way round, also after a rebuild", () => {
    const s = make();
    s.record(game(undefined)); // Endless Spawn
    const endless = points(s, "classic");
    expect(endless[0]).toMatchObject({ games: 1 });
    expect(endless[0].rating).toBeGreaterThan(1000);
    s.record(game("alt", 1));
    expect(points(s, "classic")).toEqual(endless);
    const alt = points(s, "alt");
    expect(alt[0]).toMatchObject({ games: 1 });
    expect(alt[1].rating).toBeGreaterThan(1000);
    expect(alt[1].rating).toBeCloseTo(endless[0].rating, 6); // the first game of the pair in this mode counts fully
    s.record(game("classic"));
    expect(points(s, "alt")).toEqual(alt);
    const before = [points(s, "classic"), points(s, "alt")];
    s.rankRebuild();
    for (const [i, mode] of (["classic", "alt"] as const).entries()) {
      points(s, mode).forEach((p, seat) => { expect(p.games).toBe(before[i][seat].games); expect(p.rating).toBeCloseTo(before[i][seat].rating, 6); });
    }
  });

  it("pair count, board, cards and history are per mode; a ban holds for all", () => {
    const s = make();
    for (let i = 0; i < 5; i++) s.record(game("alt"));
    expect(s.pairCount("a", "b", "alt")).toBe(5);
    expect(s.pairCount("a", "b")).toBe(0);
    expect(s.leaderboard("a").rows).toHaveLength(0);
    expect(s.leaderboard("a").me).toMatchObject({ rating: 1000, games: 0, need: 5 });
    const board = s.leaderboard("a", 100, "alt");
    expect(board.rows.map((r) => [r.uid, r.wins, r.losses, r.place])).toEqual([["a", 5, 0, 1], ["b", 0, 5, 2]]);
    expect(board).toMatchObject({ total: 2, me: { place: 1, games: 5 } });
    expect(s.cards(["a", "b"], "alt")[0]).toMatchObject({ games: 5, place: 1 });
    expect(s.history("a")[0].mode).toBe("alt");
    s.rankBan("a", true);
    expect(s.rating("a")).toBeNull();
    expect(s.rating("a", "alt")).toBeNull();
    expect(s.leaderboard(null, 100, "alt").rows.map((r) => r.uid)).toEqual([]);
    s.rankBan("a", false);
    expect(s.rating("a", "alt")).toMatchObject({ games: 5 });
  });

  it("Classic stays out of faction and unit numbers, but in matches, history, wins and losses", () => {
    const s = make();
    const facs: [string, string] = ["aegis", "krasny"];
    s.record({ ...game("classic"), facs, stats: [{ "s.ak": 3 }, { "s.ak": 1 }] });
    s.record({ ...game("alt"), facs: ["cartel", "freedom"], stats: [{ "s.kol": 5 }, {}] });
    s.record({ ...game("alt"), facs: ["cartel", "freedom"] });
    const a = s.admin();
    expect(Object.keys(a.factions).sort()).toEqual(["aegis", "krasny"]);
    expect(Object.keys(a.matrix).sort()).toEqual(["aegis", "krasny"]);
    expect(Object.keys(a.econ).sort()).toEqual(["aegis", "krasny"]);
    expect([Object.keys(a.units), Object.keys(a.usedWin)]).toEqual([["ak"], ["ak"]]);
    expect(a.matchTotal).toBe(3);
    expect(s.history("a")).toHaveLength(3);
    expect(s.profile("a").wins).toBe(3);
    expect(s.cards(["a"], "classic")[0]!.fav).toBe("aegis");
    expect(s.cards(["a"], "alt")[0]!.fav).toBe("cartel");
  });

  it("an existing database keeps its points as Endless Spawn", () => {
    const db = new DatabaseSync(":memory:");
    make(db).record(game(undefined));
    const old = make(db).rating("a")!;
    expect(old.games).toBe(1);
    expect(make(db).rating("a", "alt")).toEqual({ rating: 1000, games: 0 });
  });

  it("?mode=: without it, or unknown, it is Endless Spawn", () => {
    expect([modeOf("alt"), modeOf(null), modeOf("x'--")]).toEqual(["alt", "classic", "classic"]);
  });
});

describe("admin page", () => {
  it("Classic-only players show no Endless points in the list but can be banned, and every match says its mode", () => {
    const s = make();
    s.record(game("alt"));
    s.record(game("classic"));
    s.record({ ...game("alt"), uids: ["c", "d"], oppUids: ["d", "c"], names: ["Cleo", "Dan"] });
    const a = s.admin();
    expect(a.rank.list.map((r) => r.uid).sort()).toEqual(["a", "b", "c", "d"]); // Classic-only accounts stay: the admin can ban them
    const row = (uid: string) => a.rank.list.find((r) => r.uid === uid)!;
    expect(row("c")).toMatchObject({ rating: null, games: 0, alt: { games: 1 } });
    expect(row("a")).toMatchObject({ games: 1, alt: { games: 1 } });
    s.rankBan("c", true);
    expect(s.admin().rank.list.find((r) => r.uid === "c")!.banned).toBe(true);
    expect(readFileSync("public/admin-page.html", "utf8")).toContain("r.rating === null ? '–'");
    expect(a.matches.map((m) => m.mode).sort()).toEqual(["alt", "alt", "classic"]);
    expect(readFileSync("public/admin-page.html", "utf8")).toContain("m.mode === 'alt' ? 'Classic' : 'Endlos'");
  });
});
