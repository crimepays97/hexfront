// The smugglers' warehouse (Bene 23.12.2026, V665, docs/features/karte-schmuggler-lager-665.md): a house the Cartel holds is turned into a warehouse;
// the Smugglers carry diamond shards there, walk back and are paid at their own line.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, RT } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { depotOf, houseTaken, UP } from "../public/house-up.js";

/** A Cartel side that holds the house nearest to its own end. */
const world = (facs = ["cartel", "aegis"]) => {
  const b: any = createRt(3, { factions: facs });
  b.units = b.units.filter((u: any) => u.t !== "mgx");
  b.money = [5_000_000, 5_000_000];
  const k = b.hz.ids.map((_: number, i: number) => i).sort((x: number, y: number) => b.hz.bb[x][0] - b.hz.bb[y][0])[0];
  b.hz.own[k] = 0;
  return { b, k, i: b.hz.mem[k][0] as number };
};
const build = (b: any, i: number) => { expect(rtApply(b, 0, { type: "houseup", i, key: "depot" })).toBeNull(); rtStep(b); };
const smuggler = (b: any) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "smu", team: 0, x: RT.inset, y: 2500 }, 0); u.card = "smu"; u.born = b.tick; b.units.push(u); return u; };
/** Steps until `done` (at most `secs` of game time); the house stays ours. */
const until = (b: any, k: number, secs: number, done: () => boolean) => { for (let n = 0; n < secs * 60; n++) { if (done()) return n / 60; rtStep(b); if (b.hz.own[k] === 0) b.hz.kn[0][k] = 0; } return done() ? secs : -1; };

describe("Smugglers' warehouse", () => {
  it("costs 200.000, is for the Cartel only, on a held house, one per player", () => {
    const { b, i } = world();
    const other = b.hz.ids.map((_: number, k: number) => k).find((k: number) => b.hz.own[k] < 0)!;
    expect(rtApply(b, 0, { type: "houseup", i: b.hz.mem[other][0], key: "depot" })).toBe("own");
    const m0 = b.money[0];
    build(b, i);
    expect(m0 - b.money[0]).toBeGreaterThan(UP.depotPrice - 1000);
    expect(depotOf(b, 0)).toBe(i);
    b.hz.own[other] = 0;
    expect(rtApply(b, 0, { type: "houseup", i: b.hz.mem[other][0], key: "depot" })).toBe("depot");
    const w = world(["aegis", "cartel"]);
    expect(rtApply(w.b, 0, { type: "houseup", i: w.i, key: "depot" })).toBe("faction");
  });
  it("two orders in the same moment make one warehouse; no courier sets off for a round he cannot finish", () => {
    const { b, k, i } = world();
    const other = b.hz.ids.map((_: number, n: number) => n).find((n: number) => b.hz.own[n] < 0)!;
    b.hz.own[other] = 0;
    expect(rtApply(b, 0, { type: "houseup", i, key: "depot" })).toBeNull();
    expect(rtApply(b, 0, { type: "houseup", i: b.hz.mem[other][0], key: "depot" })).toBe("depot");
    rtStep(b);
    b.shards[0] = 10;
    const u = smuggler(b);
    u.tt = 60 * 40; // his last round took 40 s
    u.born = b.tick - (RT.lifeCycles * RT.ticks - 60 * 20); // 20 s left
    for (let n = 0; n < 60 * 5; n++) { rtStep(b); b.hz.own[k] = 0; }
    expect([u.sh ?? 0, b.shards[0]]).toEqual([0, 10]);
  });
  it("is given up for half the price, then another house can take over", () => {
    const { b, i } = world();
    build(b, i);
    const m0 = b.money[0];
    expect(rtApply(b, 0, { type: "houseup", i, key: "undepot" })).toBeNull();
    expect(b.money[0] - m0).toBe(100_000);
    rtStep(b);
    expect(depotOf(b, 0)).toBe(-1);
    expect(rtApply(b, 0, { type: "houseup", i, key: "depot" })).toBeNull();
  });
  it("round trip: load at the line, drop at the warehouse, walk back, get paid, load again", () => {
    const { b, k, i } = world();
    build(b, i);
    b.shards[0] = 25;
    const u = smuggler(b);
    rtStep(b);
    expect([u.sh, b.shards[0]]).toEqual([10, 15]);
    const there = until(b, k, 90, () => u.dl === 10);
    expect(there).toBeGreaterThan(5);
    expect(u.sh).toBe(0);
    const paid0 = b.st.smugPay[0];
    expect(paid0).toBe(0); // nothing at the warehouse: the money waits at the line
    expect(until(b, k, 90, () => b.st.smugPay[0] > 0)).toBeGreaterThan(5);
    expect(b.st.smugPay[0]).toBe(10 * RT.shardValue);
    expect(u.x).toBeLessThan(RT.smugLine + 60);
    expect([u.sh, u.dl]).toEqual([10, 0]); // and off again with the next load
    expect(until(b, k, 120, () => b.st.smug[0] === 2)).toBeGreaterThan(0);
  });
  it("Double freight makes a shard worth 50 % more", () => {
    const { b, k, i } = world();
    build(b, i);
    b.research[0].fracht = 1;
    b.shards[0] = 10;
    smuggler(b);
    until(b, k, 150, () => b.st.smugPay[0] > 0);
    expect(b.st.smugPay[0]).toBe(150_000);
  });
  it("warehouse lost on the way: he turns back and the shards go into the store again", () => {
    const { b, k, i } = world();
    build(b, i);
    b.shards[0] = 10;
    const u = smuggler(b);
    for (let n = 0; n < 60 * 8; n++) rtStep(b);
    b.hz.own[k] = 1; houseTaken(b, k, 1); // the enemy takes the house
    expect(depotOf(b, 0)).toBe(-1);
    expect(b.city[i].up.depot).toBeUndefined();
    expect(until(b, k, 90, () => u.sh === 0)).toBeGreaterThan(0);
    expect([b.shards[0], b.st.smugPay[0]]).toEqual([10, 0]);
  });
  it("time up with goods on him: they stay in the store", () => {
    const { b, i } = world();
    build(b, i);
    b.shards[0] = 10;
    const u = smuggler(b);
    rtStep(b);
    u.born = b.tick - RT.lifeCycles * RT.ticks;
    while (b.tick % RT.ticks !== 0) rtStep(b);
    expect(b.units.includes(u)).toBe(false);
    expect(b.shards[0]).toBe(10);
  });
  it("without a warehouse he loads nothing and fights like any man on foot", () => {
    const { b } = world();
    b.shards[0] = 10;
    const u = smuggler(b);
    const foe = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 500, y: 2500 }, 0);
    foe.hp = foe.mh = 1e7; foe.cd = 1e9; foe.s = 0;
    b.units.push(foe);
    for (let n = 0; n < 60 * 6; n++) rtStep(b);
    expect([u.sh ?? 0, b.shards[0], u.sm]).toEqual([0, 10, undefined]);
    expect(u.x).toBeLessThan(500); // he stands and shoots instead of running past
  });
});
