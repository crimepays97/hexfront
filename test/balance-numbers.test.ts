import { describe, expect, it } from "vitest";
import { aggregate, filtersOf, wilson } from "../src/balance";
import { demoRecords } from "../src/balance-demo";
import { seatRecord, type BalanceRecord, type SeatRecord } from "../src/balance-record";

const f = (q = "") => filtersOf(new URLSearchParams(q));
const seat = (fac: string, units: SeatRecord["units"] = {}): SeatRecord => ({ fac, loadout: null, tactics: null, units, research: {}, build: {}, powers: {} });
const rec = (a: SeatRecord, b: SeatRecord, winner: 0 | 1, extra: Partial<BalanceRecord> = {}): BalanceRecord =>
  ({ id: Math.random().toString(), ts: 1, ver: 1, mode: "alt", kind: "link", bot: null, end: "normal", winner, dur: 300, checked: 1, confirmed: true, rating: [null, null], seats: [a, b], ...extra });

describe("balance numbers", () => {
  it("has a Wilson interval", () => {
    expect(wilson(25, 50)).toEqual({ rate: 0.5, lo: 0.366, hi: 0.634 });
    expect(wilson(0, 0).rate).toBeNull();
  });
  it("leaves mirrors out of faction win rates and bots out by default", () => {
    const list = [
      rec(seat("aegis"), seat("cartel"), 0),
      rec(seat("aegis"), seat("aegis"), 1),
      rec(seat("cartel"), seat("aegis"), 0, { kind: "bot" }),
      rec(seat("aegis"), seat("cartel"), 0, { end: "disputed", winner: null }),
    ];
    const out = aggregate(list, f());
    expect(out.matches).toBe(2);
    expect(out.excluded.disputed).toBe(1);
    expect(out.factions.find((x) => x.key === "aegis")).toMatchObject({ games: 3, mirrors: 1, n: 1, wins: 1, enough: false, verdict: "unclear" });
    expect(aggregate(list, f("kind=bot")).matches).toBe(1);
  });
  it("counts an item win only when one side alone used it", () => {
    const ak = { ak: [2, 5] as [number, number] };
    const out = aggregate([rec(seat("aegis", ak), seat("cartel"), 0), rec(seat("aegis", ak), seat("aegis", ak), 1)], f());
    expect(out.units.find((u) => u.key === "ak")).toMatchObject({ used: 3, eligible: 3, both: 1, n: 1, wins: 1, faction: "aegis", medianSec: 5, avgCount: 2 });
    expect(out.units.find((u) => u.key === "snp")).toMatchObject({ used: 0, eligible: 3 });
  });
  it("names what is too strong, too weak and unplayed once there are enough matches", () => {
    const list = Array.from({ length: 60 }, (_, i) => rec(seat("aegis", { ak: [1, 1] }), seat("cartel"), i < 50 ? 0 : 1));
    const out = aggregate(list, f());
    expect(out.summary.tooStrong.map((x) => x.key)).toEqual(expect.arrayContaining(["aegis", "ak"]));
    expect(out.summary.tooWeak.map((x) => x.key)).toContain("cartel");
    expect(out.summary.unused.map((x) => x.key)).toContain("snp");
  });
  it("filters by skill", () => {
    const list = [rec(seat("aegis"), seat("cartel"), 0, { rating: [1200, 1100] }), rec(seat("aegis"), seat("cartel"), 0, { rating: [900, null] }), rec(seat("aegis"), seat("cartel"), 0)];
    expect(aggregate(list, f("skill=high")).matches).toBe(1);
    expect(aggregate(list, f("skill=low")).matches).toBe(1);
    expect(aggregate(list, f()).matches).toBe(3);
  });
  it("reads filters safely", () => {
    expect(f("mode=x&kind=zz&minN=1&ver=753")).toMatchObject({ mode: "alt", kind: ["ranked", "normal", "link"], minN: 10, verFrom: 753, verTo: 753 });
    expect(filtersOf(new URLSearchParams("days=1"), 100_000_000).from).toBe(13_600_000);
  });
  it("gives demo data a bounded answer", () => {
    const out = aggregate(demoRecords("alt"), f());
    expect(out.matches).toBeGreaterThan(400);
    expect(JSON.stringify(out).length).toBeLessThan(100_000);
    expect(out.summary.tooStrong.length).toBeGreaterThan(0);
  });
  it("leaves short and one-sided claims out and says how many", () => {
    const list = [rec(seat("aegis"), seat("cartel"), 0, { dur: 0 }), rec(seat("aegis"), seat("cartel"), 0, { confirmed: false }), rec(seat("aegis"), seat("cartel"), 0)];
    const out = aggregate(list, f());
    expect(out.matches).toBe(1);
    expect(out.excluded).toMatchObject({ short: 1, unconfirmed: 1 });
    expect(aggregate(list, f("all=1")).matches).toBe(3);
  });
  it("cannot be filled with made-up keys", () => {
    const list = Array.from({ length: 400 }, (_, i) => {
      const events = Array.from({ length: 40 }, (_, n) => ({ t: 60, team: 0, k: "build", key: `x${i}y${n}` }));
      events.push({ t: 60, team: 0, k: "build", key: "benmueller" }, { t: 60, team: 0, k: "research", key: "benmueller" }, { t: 60, team: 0, k: "upgrade", key: "chip" });
      const s = seatRecord({ seat: 0, fac: "benmueller", loadout: { ak: "benmueller", benmueller: "x" }, tactics: ["benmueller", "emp"], flat: { "s.benmueller": 3, "f.benmueller": 1 }, log: [], detail: JSON.stringify({ events }), dur: 300 });
      expect(s).toMatchObject({ fac: null, loadout: null, tactics: ["emp"], units: {}, research: {}, build: { chip: 1 } });
      // even a record that already holds such keys adds no row
      return rec({ ...s, fac: "aegis", build: { ...s.build, [`z${i}`]: 1, benmueller: 1 } }, seat("cartel"), 0);
    });
    const text = JSON.stringify(aggregate(list, f()));
    expect(text).not.toContain("benmueller");
    expect(text).not.toContain('"z1"');
    expect(text.length).toBeLessThan(60_000);
  });
  it("adds up two against two by side", () => {
    const four = { ...rec(seat("aegis"), seat("cartel"), 0), mode: "duo" as const, seats: [seat("aegis"), seat("cartel"), seat("aegis"), seat("krasny")] };
    const out = aggregate([four], f("mode=duo"));
    expect(out.factions.find((x) => x.key === "aegis")).toMatchObject({ games: 2, n: 1, wins: 1 });
    expect(out.matchups).toEqual([]);
    expect(aggregate([{ ...four, seats: [seat("aegis"), seat("aegis"), seat("aegis"), seat("krasny")] }], f("mode=duo")).factions.find((x) => x.key === "aegis")).toMatchObject({ games: 3, mirrors: 1, n: 0 });
  });
});
