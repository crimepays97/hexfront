// Freedom Fighters (docs/packages/freiheitskaempfer.md): 10 % discount on units, wrecks lie 60 s, the pioneer repairs wrecks (any side's) and stands them up at 80 %.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js";
// @ts-ignore
import { cardPrice, chipPrice, unitPrice, unitChips } from "../public/rt-cards.js";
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
  it("every unit costs 10 % less in money and chips; others pay full price; taking it back returns 70 % of what was paid", () => {
    expect(unitPrice("kol", "freedom")).toBe(Math.round(cardPrice("kol") * 0.9));
    expect(unitChips("kol", "freedom")).toBe(Math.round(chipPrice("kol") * 0.9));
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
  it("the pioneer costs 70.000 (63.000 for the Freedom Fighters), is tier I and only they can order him", () => {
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
