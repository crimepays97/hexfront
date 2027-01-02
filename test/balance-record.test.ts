// @ts-ignore plain JS module
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore plain JS module
import { details } from "../public/admin-balance.js";
import { aggregate } from "../src/balance";
import type { BalanceRecord } from "../src/balance-record";
import { describe, expect, it } from "vitest";
import { agreed, cleanLoadout, confirmedBy, endOf, seatRecord } from "../src/balance-record";

const log = [
  { tick: 600, team: 0, a: { type: "deploy", units: { ak: 2 } } },
  { tick: 1200, team: 0, a: { type: "deploy", units: { ak: 1, snp: 1 } } },
  { tick: 900, team: 1, a: { type: "fort", key: "mg", x: 1, y: 1 } },
];
const detail = JSON.stringify({ events: [
  { t: 1800, team: 0, k: "research", key: "stahl" },
  { t: 2400, team: 0, k: "nuke" },
  { t: 100, team: 1, k: "research", key: "<script>" },
] });
const seat = (s: 0 | 1, flat: Record<string, number> | null) => seatRecord({ seat: s, fac: "aegis", loadout: null, tactics: null, flat, log, detail, dur: 30 });

describe("balance record", () => {
  it("counts appeared cards, takes the second of the first order and limits browser values", () => {
    const a = seat(0, { "s.ak": 3, "s.snp": 1e9, "s.evil": 4, "k.ak": 5 });
    expect(a.units).toEqual({ ak: [3, 10], snp: [5000, 20] });
    expect(a.research).toEqual({ stahl: 30 });
    expect(a.powers).toEqual({ nuke: 1 });
    const b = seat(1, { "f.mg": 2 });
    expect(b.units).toEqual({ mg: [2, 15] });
    expect(b.research).toEqual({}); // unknown keys are dropped
    expect(seat(0, null).units).toBeNull();
  });
  it("times never pass the length of the match", () => {
    expect(seatRecord({ seat: 0, fac: null, loadout: null, tactics: null, flat: null, log, detail, dur: 12 }).research).toEqual({ stahl: 12 });
  });
  it("says how the match ended", () => {
    expect(endOf({ winner: 1, claims: [1, 1] })).toEqual({ end: "normal", winner: 1 });
    expect(endOf({ winner: 1, claims: [0, 1] })).toEqual({ end: "disputed", winner: null });
    expect(endOf({ winner: 1, forfeit: true, claims: [null, null] })).toEqual({ end: "forfeit", winner: 1 });
    expect(endOf({ winner: 1, unrated: true, claims: [1] })).toEqual({ end: "unrated", winner: null });
    expect(endOf({ aborted: true, winner: null, claims: [] })).toEqual({ end: "aborted", winner: null });
  });
  it("trusts numbers only when the reports agree", () => {
    const x: [any, any] = [{ "s.ak": 1 }, {}], y: [any, any] = [{ "s.ak": 2 }, {}];
    expect(agreed([x]).checked).toBe(0);
    expect(agreed([x, x]).checked).toBe(1);
    expect(agreed([x, y])).toEqual({ stats: null, checked: -1 });
    expect(agreed([null]).stats).toBeNull();
  });
  it("needs no second report unless only the winner speaks", () => {
    const x = { seats: [0, 1], winner: 0 };
    expect(confirmedBy({ ...x, claims: [0, null] })).toBe(false); // only the one who says "I won"
    expect(confirmedBy({ ...x, claims: [null, 0] })).toBe(true); // the loser says it
    expect(confirmedBy({ ...x, claims: [0, 0] })).toBe(true);
    expect(confirmedBy({ ...x, claims: [null, null], forfeit: true })).toBe(true);
    expect(confirmedBy({ seats: [1], winner: 1, claims: [1], bot: true })).toBe(true);
  });
  it("accepts only loadouts the game offers", () => {
    const offered = { ak: ["scope"] };
    expect(cleanLoadout({ ak: "scope", nope: "x" }, offered)).toEqual({ ak: "scope" });
    expect(cleanLoadout({ ak: "benmueller" }, offered)).toBeNull();
    expect(cleanLoadout({ ak: "scope" })).toBeNull(); // none yet
  });
  it("splits two against two by player and reads the buildings missing from the time axis from the log", () => {
    const log = [
      { tick: 60, team: 0, a: { type: "deploy", units: { ak: 1 } } }, { tick: 120, team: 2, a: { type: "deploy", units: { ak: 1, uzi: 1 } } },
      { tick: 600, team: 2, a: { type: "build", key: "air" } }, { tick: 660, team: 2, a: { type: "build", key: "meth" } }, { tick: 700, team: 2, a: { type: "build", key: "benmueller" } },
    ];
    const events = [{ t: 240, team: 0, own: 2, k: "research", key: "stahl" }];
    const placed = [{}, {}, { air: 1, bag: 3 }, {}];
    const s = seatRecord({ seat: 2, partner: 0, fac: "aegis", loadout: null, tactics: null, flat: { "s.ak": 4, "s.uzi": 2 }, log, detail: JSON.stringify({ events, placed }), dur: 300 });
    expect(s.units).toEqual({ ak: [2, 2], uzi: [2, 2], bag: [3, null] });
    expect(s.research).toEqual({ stahl: 4 });
    expect(s.build).toEqual({ air: 10 }); // the refused orders (drug lab, unknown) are not in what was built
    expect(seatRecord({ seat: 0, partner: 2, fac: "cartel", loadout: null, tactics: null, flat: { "s.ak": 4, "s.uzi": 2 }, log, detail: JSON.stringify({ events }), dur: 300 }).units).toEqual({ ak: [2, 1] });
  });
});

describe("research star (new Classic)", () => {
  it("a match with star orders shows up in the answer per strand with its stage", () => {
    const b: any = createRt(7, { factions: ["krasny", "freedom"], probe: true, alt: true });
    b.cxp = b.cxp.map(() => 3.1e7); // plenty of commander points
    for (const key of ["dmg", "dmg", "dmg", "hp"]) expect(rtApply(b, 0, { type: "star", key })).toBeNull();
    const detail = JSON.stringify({ events: b.events });
    const seats = [0, 1].map((seat) => seatRecord({ seat, fac: b.factions[seat], loadout: null, tactics: null, flat: null, log: [], detail, dur: 300, alt: true }));
    expect(seats[0].star).toEqual({ dmg: [3, 0], hp: [1, 0] });
    expect(seats[0].research).toBeNull();
    const old = seatRecord({ seat: 0, fac: "krasny", loadout: null, tactics: null, flat: null, log: [], detail: JSON.stringify({ events: [{ t: 60, team: 0, k: "research", key: "stahl" }] }), dur: 300 });
    expect(old.research).toEqual({ stahl: 1 });
    expect("star" in old).toBe(false);
    const rec = (id: string, s: typeof seats): BalanceRecord => ({ id, ts: 0, ver: 1, mode: "alt", kind: "link", bot: null, end: "normal", winner: 0, dur: 300, checked: 1, confirmed: true, rating: [null, null], seats: s });
    const res: any = aggregate([rec("new", seats), rec("old", [old, old])], { mode: "alt", kind: ["link"], skill: "all", minN: 1, all: false } as never);
    const row = (k: string) => res.star.find((x: any) => x.key === k)!;
    expect(row("dmg")).toMatchObject({ used: 1, eligible: 2, avgCount: 3, stages: [0, 0, 1], n: 1, wins: 1 });
    expect(row("hp")).toMatchObject({ used: 1, stages: [1, 0, 0] });
    expect(res.research.find((x: any) => x.key === "stahl")!.used).toBe(2); // old records stay readable
    const html = details(res, { card: {}, fac: {} }, { tab: "star", fac: "", sort: "auto" });
    expect(html).toContain("Forschungsstern");
    expect(html).toContain("Bis Stufe 1 · 2 · 3");
    expect(html).toContain("Schaden");
  });
});
