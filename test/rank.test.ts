import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { RANK, kFor, expected, duel, windowFor, pairWeight, replay } from "../public/rank.js";

describe("rank", () => {
  it("K falls with the number of games and stops at the floor", () => {
    expect(kFor(0)).toBeCloseTo(64, 5);
    expect(kFor(20)).toBeLessThan(kFor(10));
    expect(kFor(500)).toBeCloseTo(RANK.kMin, 1);
    expect(kFor(100, 61 * 86_400_000)).toBeGreaterThan(kFor(100)); // after a long pause K rises, points stay
  });
  it("a win against an equal opponent gives half of K; the pool stays at its mean for equal K", () => {
    const d = duel({ r: 1000, n: 200, idle: 0 }, { r: 1000, n: 200, idle: 0 }, true);
    expect(d.da).toBeCloseTo(RANK.kMin / 2, 2);
    expect(d.da + d.db).toBeCloseTo(0, 9);
    expect(expected(1400, 1000)).toBeCloseTo(10 / 11, 3);
  });
  it("search window grows, then takes anybody", () => {
    expect(windowFor(0)).toBe(100);
    expect(windowFor(25_000)).toBe(200);
    expect(windowFor(60_000)).toBe(Infinity);
  });
  it("pair limit: three per 24 h, the weight halves per repeat", () => {
    expect([0, 1, 2].map(pairWeight)).toEqual([1, 0.5, 0.25]);
    expect(pairWeight(3)).toBeNull();
  });
  it("replay: deterministic, only the first three games of a pair in 24 h count, banned accounts do not", () => {
    const g = (i: number, a: string, b: string, aWon: boolean, ts = 1000 + i) => ({ id: "m" + i, ts, a, b, aWon });
    const games = [0, 1, 2, 3, 4].map((i) => g(i, "A", "B", true));
    const x = replay(games);
    expect(x.results.map((r: any) => r.ranked)).toEqual([true, true, true, false, false]);
    expect(x.players.get("A").n).toBe(3);
    expect(x.players.get("A").r).toBeGreaterThan(1000);
    expect(x.players.get("A").r + x.players.get("B").r).toBeCloseTo(2000, 6);
    const again = replay(games);
    expect(again.players.get("A").r).toBe(x.players.get("A").r);
    // the next day it counts again
    const later = replay([...games, g(9, "A", "B", true, 1000 + 86_400_000 + 5)]);
    expect(later.results[5].ranked).toBe(true);
    const banned = replay(games, new Set(["B"]));
    expect(banned.players.size).toBe(0);
  });
  it("Elo with two different K does not drift far from the mean (500 random games)", () => {
    let s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const games = Array.from({ length: 4000 }, (_, i) => { const a = "p" + Math.floor(rnd() * 40); let b = "p" + Math.floor(rnd() * 40); if (b === a) b = "p41"; return { id: "g" + i, ts: i * 3_600_000 * 5, a, b, aWon: rnd() < 0.5 }; });
    const { players } = replay(games);
    const mean = [...players.values()].reduce((t: number, p: any) => t + p.r, 0) / players.size;
    expect(Math.abs(mean - 1000)).toBeLessThan(15);
  });
});
