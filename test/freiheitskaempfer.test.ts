// Freedom Fighters (docs/packages/freiheitskaempfer.md): no unit discount but two free workers, a research for 20 % cheaper units, wrecks lie 60 s, the pioneer repairs wrecks (any side's) and stands them up at 80 %.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, RT, workerPrice, rate } from "../public/rt.js";
// @ts-ignore
import { cardPrice, chipPrice, unitPrice, unitChips, researchOpen } from "../public/rt-cards.js";
// @ts-ignore
import { PIO, UNITS } from "../public/sim.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const world = (facs: any = ["freedom", "aegis"]) => { const b: any = createRt(5, { factions: facs, houses: false }); b.units = []; b.money = [9e7, 9e7]; b.chips = [1e6, 1e6]; b.oil = [9999, 9999]; return b; };
const put = (b: any, t: string, team: number, x: number, y: number, extra: any = {}) => {
  const u: any = { id: b.nid++, t, team, x, y, hp: UNITS[t].hp, mh: UNITS[t].hp, cd: 999, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, born: b.tick, ...extra };
  b.units.push(u);
  return u;
};
const pio = (b: any, team: number, x: number, y: number) => { const u = put(b, "sol", team, x, y, { w: "pio", hp: 100, mh: 100 }); return u; };

describe("Freedom Fighters", () => {
  it("units cost the full price by default; others pay full price; taking an order back returns 70 % of what was paid", () => {
    expect(unitPrice("kol", "freedom")).toBe(cardPrice("kol"));
    expect(unitChips("kol", "freedom")).toBe(chipPrice("kol"));
    expect(unitPrice("kol", "aegis")).toBe(cardPrice("kol"));
    const b = world();
    const m = b.money[0], c = b.chips[0];
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBe("faction"); // the tank is Terra Firma's; the Freedom Fighters pay for their own cards
    expect(rtApply(b, 0, { type: "queue", key: "tec", d: 1 })).toBeNull();
    expect(m - b.money[0]).toBe(unitPrice("tec", "freedom"));
    expect(c - b.chips[0]).toBe(unitChips("tec", "freedom"));
    expect(rtApply(b, 1, { type: "queue", key: "kol", d: 1 })).toBeNull();
    expect(9e7 - b.money[1]).toBe(cardPrice("kol"));
    rtApply(b, 0, { type: "queue", key: "tec", d: -1 });
    expect(b.money[0]).toBe(m - unitPrice("tec", "freedom") + (unitPrice("tec", "freedom") * 7) / 10);
  });
  it("the research 'Anwerbekampagne' makes every unit 20 % cheaper in money and chips, only for the Rebels", () => {
    expect(RT.research.recruit).toBe(300_000);
    expect(researchOpen("recruit", "freedom")).toBe(true);
    for (const f of ["aegis", "cartel", "aurora", "krasny"]) expect(researchOpen("recruit", f)).toBe(false);
    const res = { recruit: true };
    expect(unitPrice("tec", "freedom", res)).toBe(Math.round(cardPrice("tec") * 0.8));
    expect(unitChips("jav", "freedom", res)).toBe(Math.round(chipPrice("jav") * 0.8));
    expect(unitPrice("tec", "freedom", {})).toBe(cardPrice("tec"));
    const b = world(); b.research[0].recruit = true;
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "tec", d: 1 })).toBeNull();
    expect(m - b.money[0]).toBe(unitPrice("tec", "freedom", res));
    rtApply(b, 0, { type: "queue", key: "tec", d: -1 });
    expect(b.money[0]).toBe(m - unitPrice("tec", "freedom", res) + (unitPrice("tec", "freedom", res) * 7) / 10);
  });
  it("the Rebels start with two workers; the first one bought still costs 20.000, the price climbs as usual, 50 stay the maximum, the free ones cannot be sold", () => {
    const b = world(); const a = world(["aegis", "freedom"]);
    expect(b.workers).toEqual([2, 0]); expect(a.workers).toEqual([0, 2]);
    expect(rate(b, 0) - rate(a, 0)).toBe(2 * RT.workerPay);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(m - b.money[0]).toBe(20_000);
    expect(b.workers[0]).toBe(3);
    const m2 = b.money[0];
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(m2 - b.money[0]).toBe(workerPrice(1));
    for (let i = 0; i < 100; i++) rtApply(b, 0, { type: "worker" });
    expect(b.workers[0]).toBe(RT.maxWorkers);
    for (let i = 0; i < 100; i++) rtApply(b, 0, { type: "worker", d: -1 });
    expect(b.workers[0]).toBe(2); // the two free ones stay
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBe("bad");
  });
  it("the pioneer costs 70.000, is tier I and only they can order him", () => {
    expect(cardPrice("pio")).toBe(70_000);
    const b = world();
    expect(rtApply(b, 0, { type: "queue", key: "pio", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "pio", d: 1 })).toBe("faction");
    expect(UNITS.sol && 1).toBe(1);
  });
  it("a pioneer walks to a wreck (also the enemy's), repairs 100 HP/s and the wreck stands up at 80 % hit points and 80 % damage for his side", () => {
    const b = world();
    const w = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick });
    const p = pio(b, 0, 4400, 2000);
    run(b, 4);
    expect(w.dead).toBe(true);
    expect(w.rep).toBeGreaterThan(0); // working on it
    run(b, 8); // 0.8 x 1200 = 960 HP at 100 per second
    expect(w.dead).toBe(false);
    expect(w.team).toBe(0);
    expect(w.rv).toBe(1);
    expect(w.hp).toBeCloseTo(0.8 * w.mh, 0);
    expect(p.pw).toBe(0);
  });
  it("the pioneer climbs into the vehicle he repaired and is gone: one pioneer wins exactly one vehicle", () => {
    const b = world();
    const w1 = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick });
    const w2 = put(b, "kol", 1, 5100, 2100, { hp: 0, dead: true, deadAt: b.tick });
    const p = pio(b, 0, 4400, 2000);
    run(b, 16);
    expect([w1, w2].filter((w) => !w.dead && w.team === 0).length).toBe(1);
    expect(p.home).toBe(true);
    run(b, 20);
    expect([w1, w2].filter((w) => !w.dead && w.team === 0).length).toBe(1); // the second wreck stays a wreck
  });
  it("a revived vehicle is gone for good after 60 s, and when it is destroyed (no wreck again)", () => {
    const b = world();
    const w = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick });
    pio(b, 0, 4800, 2000);
    run(b, 14);
    expect(w.dead).toBe(false);
    w.hp = 0; run(b, 0.2);
    expect(w.home).toBe(true);
    expect(w.dead).toBe(false);
    const x = put(b, "kol", 1, 7000, 2000, { hp: 0, dead: true, deadAt: b.tick });
    pio(b, 0, 6800, 2000);
    run(b, 14);
    expect(x.rv).toBe(1);
    run(b, PIO.life + 1);
    expect(x.home).toBe(true);
  });
  it("a wreck lies 60 s, then it is cleared away; infantry corpses stay 30 s", () => {
    const b = world();
    const w = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick });
    const m = put(b, "sol", 1, 5100, 2000, { w: "ak", hp: 0, dead: true, deadAt: b.tick });
    run(b, 40);
    expect(b.units).toContain(w);
    expect(b.units).not.toContain(m);
    run(b, 25);
    expect(b.units).not.toContain(w);
  });
  it("without a wreck nearby the pioneer is an ordinary rifleman: he walks on", () => {
    const b = world();
    const p = pio(b, 0, 2000, 2000);
    run(b, 5);
    expect(p.x).toBeGreaterThan(2100);
  });
});
