// Freedom Fighters (docs/packages/freiheitskaempfer.md): no unit discount but two free workers, a research for 20 % cheaper units, wrecks lie 60 s, the Rebels have no pioneer any more: they take scrap out of wrecks (Ben 17.12.2026).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, RT, workerPrice, rate } from "../public/rt.js";
// @ts-ignore
import { cardPrice, chipPrice, unitPrice, unitChips, unitScrap, researchOpen, TIER, UNIT_FACTION } from "../public/rt-cards.js";
// @ts-ignore
import { SCRAP, scrapOf, UNITS, WEAPONS } from "../public/sim.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const world = (facs: any = ["freedom", "aegis"]) => { const b: any = createRt(5, { factions: facs, houses: false }); b.units = []; b.money = [9e7, 9e7]; b.chips = [1e6, 1e6]; b.scrap = [0, 0]; b.oil = [9999, 9999]; return b; };
const put = (b: any, t: string, team: number, x: number, y: number, extra: any = {}) => {
  const u: any = { id: b.nid++, t, team, x, y, hp: UNITS[t].hp, mh: UNITS[t].hp, cd: 999, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false, born: b.tick, ...extra };
  b.units.push(u);
  return u;
};
const rifle = (b: any, team: number, x: number, y: number) => put(b, "sol", team, x, y, { w: "gue", hp: 100, mh: 100 });

describe("Freedom Fighters", () => {
  it("units cost the full price by default; others pay full price; taking an order back returns 30 % of what was paid", () => {
    expect(unitPrice("kol", "freedom")).toBe(cardPrice("kol"));
    expect(unitChips("kol", "freedom")).toBe(chipPrice("kol"));
    expect(unitPrice("kol", "aegis")).toBe(cardPrice("kol"));
    const b = world();
    const m = b.money[0], c = b.chips[0];
    b.scrap[0] = 1000;
    expect(cardPrice("tec")).toBe(150_000); // Ben 17.12.2026: Technical 150.000 + 400 scrap
    expect(unitScrap("tec", "freedom")).toBe(400);
    expect(unitScrap("tec", "aegis")).toBe(0); // scrap only counts for the Rebels
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBe("faction"); // the tank is Terra Firma's; the Freedom Fighters pay for their own cards
    expect(rtApply(b, 0, { type: "queue", key: "tec", d: 1 })).toBeNull();
    expect(m - b.money[0]).toBe(unitPrice("tec", "freedom"));
    expect(c - b.chips[0]).toBe(unitChips("tec", "freedom"));
    expect(b.scrap[0]).toBe(600);
    expect(rtApply(b, 1, { type: "queue", key: "kol", d: 1 })).toBeNull();
    expect(9e7 - b.money[1]).toBe(cardPrice("kol"));
    rtApply(b, 0, { type: "queue", key: "tec", d: -1 });
    expect(b.money[0]).toBe(m - unitPrice("tec", "freedom") + (unitPrice("tec", "freedom") * 3) / 10);
    expect(b.scrap[0]).toBe(600 + 120); // 30 % of the scrap comes back, like the money and the chips
  });
  it("the research 'Anwerbekampagne' makes every unit 15 % cheaper in money and chips, only for the Rebels", () => {
    expect(RT.research.recruit).toBe(250_000); // halved (Bene 31.12.2026)
    expect(researchOpen("recruit", "freedom")).toBe(true);
    for (const f of ["aegis", "cartel", "aurora", "krasny"]) expect(researchOpen("recruit", f)).toBe(false);
    const res = { recruit: true };
    expect(unitPrice("tec", "freedom", res)).toBe(Math.round(cardPrice("tec") * 0.85));
    expect(unitChips("jav", "freedom", res)).toBe(Math.round(chipPrice("jav") * 0.85));
    expect(unitPrice("tec", "freedom", {})).toBe(cardPrice("tec"));
    const b = world(); b.research[0].recruit = true; b.scrap[0] = 1000;
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "tec", d: 1 })).toBeNull();
    expect(m - b.money[0]).toBe(unitPrice("tec", "freedom", res));
    rtApply(b, 0, { type: "queue", key: "tec", d: -1 });
    expect(b.money[0]).toBe(m - unitPrice("tec", "freedom", res) + (unitPrice("tec", "freedom", res) * 3) / 10);
  });
  it("the Rebels start with two workers; the first one bought still costs the base price, the price climbs as usual, 50 stay the maximum, the free ones cannot be sold", () => {
    const b = world(); const a = world(["aegis", "freedom"]);
    expect(b.workers).toEqual([2, 0]); expect(a.workers).toEqual([0, 2]);
    expect(rate(b, 0) - rate(a, 0)).toBe(2 * RT.workerPay);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(m - b.money[0]).toBe(40_000);
    expect(b.workers[0]).toBe(3);
    const m2 = b.money[0];
    expect(rtApply(b, 0, { type: "worker" })).toBeNull();
    expect(m2 - b.money[0]).toBe(workerPrice(1, "freedom")); // 2.5 % more per worker (V673)
    for (let i = 0; i < 100; i++) rtApply(b, 0, { type: "worker" });
    expect(b.workers[0]).toBe(RT.maxWorkers);
    for (let i = 0; i < 100; i++) rtApply(b, 0, { type: "worker", d: -1 });
    expect(b.workers[0]).toBe(2); // the two free ones stay
    expect(rtApply(b, 0, { type: "worker", d: -1 })).toBe("bad");
  });
  it("the Rebel sniper: tier I, 110.000, a shot every 2 s for 50 damage (Bene 23.12.2026), only for the Rebels", () => {
    expect(cardPrice("rsn")).toBe(110_000);
    expect(TIER.rsn).toBe(2); // Bene 23.12.2026: all three snipers are tier II
    expect(UNIT_FACTION.rsn).toBe("freedom");
    expect(WEAPONS.rsn.d).toBe(50); // Ben 23.12.2026
    expect(WEAPONS.rsn.cd).toBe(2);
    const b = world();
    expect(rtApply(b, 0, { type: "queue", key: "rsn", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "rsn", d: 1 })).toBe("faction");
  });
  it("there is no pioneer any more", () => {
    expect(UNITS.sol && (WEAPONS as any).pio).toBeUndefined();
    expect(() => cardPrice("pio")).toThrow();
  });
  it("the two improvised vehicles cost 150.000 less than their models and scrap instead of chips; without scrap the card is refused, 30 % of the scrap comes back", () => {
    expect(cardPrice("pkr")).toBe(cardPrice("btr") - 150_000);
    expect(cardPrice("plz")).toBe(350_000); // Ben 17.12.2026 (the Zar costs 530.000)
    expect(chipPrice("pkr")).toBe(0);
    expect(chipPrice("plz")).toBe(0);
    expect(unitScrap("pkr", "freedom")).toBe(1000);
    expect(unitScrap("plz", "freedom")).toBe(1200);
    expect(UNIT_FACTION.pkr).toBe("freedom");
    expect(UNIT_FACTION.plz).toBe("freedom");
    expect(Math.abs(UNITS.pkr.d / UNITS.pkr.cd - UNITS.btr.d / UNITS.btr.cd)).toBeLessThan(1);
    expect(Math.abs(UNITS.plz.d / UNITS.plz.cd - UNITS.zar.d / UNITS.zar.cd)).toBeLessThan(1);
    const b = world();
    expect(rtApply(b, 0, { type: "queue", key: "pkr", d: 1 })).toBe("scrap");
    b.scrap[0] = 2000;
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "pkr", d: 1 })).toBeNull();
    expect(b.scrap[0]).toBe(1000);
    expect(m - b.money[0]).toBe(300_000);
    expect(rtApply(b, 0, { type: "queue", key: "pkr", d: -1 })).toBeNull();
    expect(b.scrap[0]).toBeCloseTo(1000 + 300, 5);
    expect(rtApply(b, 1, { type: "queue", key: "pkr", d: 1 })).toBe("faction");
  });
  it("the Rebels cannot build a chip factory (they have scrap instead)", () => {
    const b = world();
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBe("faction");
    expect(rtApply(b, 1, { type: "build", key: "chip" })).toBeNull();
  });
  it("a destroyed vehicle leaves a wreck with scrap (1 per 10 hit points of the vehicle)", () => {
    const b = world();
    const v = put(b, "btr", 1, 5000, 2000);
    v.hp = 0;
    run(b, 0.3);
    expect(v.dead).toBe(true);
    expect(v.sc).toBe(150); // 1500 HP
    expect(scrapOf(1200)).toBe(120);
  });
  it("a Rebel unit with no enemy walks to the nearest wreck (also the enemy's) and takes scrap out of it; the wreck is not stood up again", () => {
    const b = world();
    const w = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick, sc: 20 });
    const p = rifle(b, 0, 4400, 2000);
    run(b, 6);
    expect(b.scrap[0]).toBeGreaterThan(0);
    expect(w.sc).toBeLessThan(20);
    expect(w.dead).toBe(true);
    run(b, 20);
    expect(w.sc).toBe(0);
    expect(b.scrap[0]).toBeGreaterThanOrEqual(20); // all of it (and the 0.1 per second the man makes himself)
    expect(w.rv).toBeUndefined();
    expect(p.pw).toBe(0);
  });
  it("a unit at a wreck takes 10 scrap per 0.1 s, several units at one wreck add up", () => {
    const one = world();
    const w1 = put(one, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: one.tick, sc: 1000 });
    rifle(one, 0, 4900, 2000);
    run(one, 2);
    const left1 = w1.sc;
    const many = world();
    const w3 = put(many, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: many.tick, sc: 1000 });
    rifle(many, 0, 4900, 2000); rifle(many, 0, 4900, 2050); rifle(many, 0, 4900, 1950);
    run(many, 2);
    expect(1000 - left1).toBeGreaterThan(100); // one man: 100 per second
    expect(1000 - left1).toBeLessThanOrEqual(200);
    expect(1000 - w3.sc).toBeGreaterThan((1000 - left1) * 2.4); // three men: about three times as much
  });
  it("units of other factions leave the wrecks alone, and a Rebel who has an enemy to fight does not go collecting", () => {
    const b = world(["aegis", "freedom"]);
    const w0 = put(b, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: b.tick, sc: 20 });
    put(b, "sol", 0, 4400, 2000, { w: "ak", hp: 100, mh: 100 });
    run(b, 12);
    expect(w0.sc).toBe(20);
    const c = world();
    const wc = put(c, "kol", 1, 5000, 2000, { hp: 0, dead: true, deadAt: c.tick, sc: 20 });
    put(c, "sol", 1, 4300, 2300, { w: "ak", hp: 100000, mh: 100000 });
    rifle(c, 0, 4000, 2000);
    run(c, 1);
    expect(wc.sc).toBe(20);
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
  it("every Rebel infantryman on the field makes 0.1 scrap per second; other factions and vehicles make none", () => {
    const b = world();
    rifle(b, 0, 2000, 2000); rifle(b, 0, 2000, 2100); put(b, "tec", 0, 2000, 2200); rifle(b, 1, 9000, 2000);
    run(b, 10);
    expect(b.scrap[0]).toBeCloseTo(2, 1);
    expect(b.scrap[1]).toBe(0);
  });
  it("without a wreck nearby a Rebel rifleman just walks on", () => {
    const b = world();
    const p = rifle(b, 0, 2000, 2000);
    run(b, 5);
    expect(p.x).toBeGreaterThan(2100);
  });

});
