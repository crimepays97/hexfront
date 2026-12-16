// Filter and evaluation of the match history (public/stats-filter.js).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { filterRows, aggregate, byFaction, trend, options, isFiltered, DEFAULT_FILTER, DAY } from "../public/stats-filter.js";

const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const row = (o: any = {}) => ({ id: "m" + Math.random(), ts: NOW - DAY, opp: "Bene", oppUid: "u2", won: true, kind: "human", dur: 600, fac: "aegis", oppFac: "cartel", ver: 208, flat: { "g.kills": 10, "g.income": 1000, "g.lost": 5, "g.dmg": 800, "s.ak": 7 }, has: true, seat: 0, ...o });
const ROWS = [
  row({ id: "a", ts: NOW - 1 * DAY, won: true }),
  row({ id: "b", ts: NOW - 3 * DAY, won: false, kind: "bot:hard", opp: "Bot", oppUid: null, fac: "cartel", oppFac: "aegis", dur: 200 }),
  row({ id: "c", ts: NOW - 20 * DAY, won: true, ver: 190, flat: null, dur: 900 }),
  row({ id: "d", ts: NOW - 40 * DAY, won: false, fac: "krasny", ver: 150, dur: 400 }),
];
const ids = (r: any[]) => r.map((m) => m.id).join("");

describe("stats filter", () => {
  it("no filter keeps everything; filters narrow it down", () => {
    expect(isFiltered(DEFAULT_FILTER)).toBe(false);
    expect(ids(filterRows(ROWS, DEFAULT_FILTER, NOW, 208))).toBe("abcd");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, period: "7d" }, NOW))).toBe("ab");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, period: "30d" }, NOW))).toBe("abc");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, foe: "bot" }, NOW))).toBe("b");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, foe: "bot:hard" }, NOW))).toBe("b");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, foe: "human" }, NOW))).toBe("acd");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, result: "lost" }, NOW))).toBe("bd");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, fac: "cartel" }, NOW))).toBe("b");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, oppFac: "aegis" }, NOW))).toBe("b");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, ver: "current" }, NOW, 208))).toBe("ab");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, dur: "short" }, NOW))).toBe("b");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, dur: "mid" }, NOW))).toBe("ad");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, dur: "long" }, NOW))).toBe("c");
    expect(ids(filterRows(ROWS, { ...DEFAULT_FILTER, opp: "ben" }, NOW))).toBe("acd");
    expect(isFiltered({ ...DEFAULT_FILTER, dur: "long" })).toBe(true);
  });
  it("the aggregate counts wins, streaks and sums only the matches that have numbers", () => {
    const p = aggregate(ROWS);
    expect(p.wins).toBe(2); expect(p.losses).toBe(1); expect(p.botLosses).toBe(1); expect(p.botWins).toBe(0);
    expect(p.detailed).toBe(3);
    expect(p.totals["g.kills"]).toBe(30);
    expect(p.totals["m.kills"]).toBe(10);
    expect(p.fastestWin).toBe(600); // the 900 s win is slower
    expect(p.longest).toBe(900);
    expect(p.playedSecs).toBe(600 + 200 + 900 + 400);
    expect(p.streak).toEqual({ current: 1, best: 1 });
    expect(p.opponents.find((o: any) => o.name === "Bene")).toMatchObject({ wins: 2, losses: 1 });
    expect(p.recent[0].won).toBe(true);
  });
  it("win rate per faction, the trend and the filter options", () => {
    expect(byFaction(ROWS, "fac")).toEqual([
      { id: "aegis", games: 2, wins: 2, rate: 1 },
      { id: "cartel", games: 1, wins: 0, rate: 0 },
      { id: "krasny", games: 1, wins: 0, rate: 0 },
    ]);
    expect(byFaction(ROWS, "oppFac")[0]).toMatchObject({ id: "cartel", games: 3 });
    const t = trend(ROWS);
    expect(t.map((x: any) => x.id).join("")).toBe("dcba"); // oldest first
    expect(t[3].rate).toBeCloseTo(0.5);
    expect(t[1].kills).toBe(0); // the match without numbers
    const o = options(ROWS);
    expect(o.facs).toEqual(["aegis", "cartel", "krasny"]);
    expect(o.vers).toEqual([208, 190, 150]);
    expect(o.bots).toEqual(["bot:hard"]);
  });
});
