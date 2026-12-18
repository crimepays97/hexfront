import { describe, it, expect } from "vitest";
// @ts-ignore
import { nodesOf, researchBlock, researchCost, researchTime, RESEARCH_BASE } from "../public/research-tree.js";
// @ts-ignore
import { createRt, rtApply, rtAdvance, RT, hpFactor, rate, researchIncome, extortPer } from "../public/rt.js";
// @ts-ignore
import { unitPrice } from "../public/rt-cards.js";
// @ts-ignore
import { nodeState } from "../public/research-view.js";

const FAC = ["aegis", "cartel", "krasny", "freedom"];
describe("research trees (concept 18.12.2026)", () => {
  it("every faction has a tree with three tiers and exactly one fork of two tops", () => {
    for (const f of FAC) {
      const n = nodesOf(f);
      expect(n.length).toBeGreaterThan(18);
      expect([1, 2, 3].every((t) => n.some((x: any) => x.t === t))).toBe(true);
      expect(n.filter((x: any) => x.fork).length).toBe(2);
      for (const x of n) for (const r of x.req) expect(n.some((y: any) => y.k === r)).toBe(true);
    }
  });
  it("times are 20 / 30 / 45 s by tier", () => {
    expect([1, 2, 3].map((t) => researchTime(nodesOf("aegis").find((x: any) => x.t === t).k, "aegis"))).toEqual([1200, 1800, 2700]);
  });
  it("a fork is final and requirements must be done", () => {
    const [a, b] = nodesOf("krasny").filter((x: any) => x.fork).map((x: any) => x.k);
    expect(researchBlock(a, "krasny", {}, {})).toBe("req");
    const done: any = {}; for (const x of nodesOf("krasny")) if (x.k !== a && x.k !== b) done[x.k] = true;
    expect(researchBlock(a, "krasny", done, {})).toBe("");
    expect(researchBlock(b, "krasny", { ...done, [a]: true }, {})).toBe("fork");
    expect(researchBlock(b, "krasny", done, { [a]: 100 })).toBe("fork");
  });
  it("Gazprom 1 Mio needs OPEC (750k), recruit campaign 500k", () => {
    expect(researchCost("gazprom", "krasny")).toBe(1_000_000);
    expect(researchCost("opec", "krasny")).toBe(750_000);
    expect(researchBlock("gazprom", "krasny", {}, {})).toBe("req");
    expect(RESEARCH_BASE.recruit).toBe(500_000);
  });
  it("research order works through the server rules: tier II waits for tier I", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"], houses: false });
    b.money[0] = 9e9;
    expect(rtApply(b, 0, { type: "research", key: "gazprom" })).not.toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "opec" })).not.toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "motoren" })).toBeNull();
    rtAdvance(b, b.tick + 1300);
    expect(rtApply(b, 0, { type: "research", key: "opec" })).toBeNull();
    rtAdvance(b, b.tick + 1900);
    expect(b.research[0].opec).toBe(true);
    expect(rtApply(b, 0, { type: "research", key: "gazprom" })).toBeNull();
  });
  it("hp factors stack but stay at +75 %", () => {
    const r = { kevlar: true, westen: true, volk: true };
    expect(hpFactor(r, { t: "sol", w: "uzi" })).toBeCloseTo(1.2 * 1.3);
    expect(hpFactor({ kevlar: 1, westen: 1, kuh: 1, volk: 1 }, { t: "sol", card: "bik", w: "bik" })).toBeLessThanOrEqual(1.75);
  });
  it("tree states for the window", () => {
    const ctx: any = { faction: "aegis", research: {}, study: {}, money: 1e9, live: true };
    const first = nodesOf("aegis").find((x: any) => x.t === 1 && !x.req.length);
    expect(nodeState(first, ctx)).toBe("ready");
    const tankNode = nodesOf("aegis").find((x: any) => x.k === "feuerleit"), airNode = nodesOf("aegis").find((x: any) => x.k === "logistik");
    expect(nodeState(tankNode, ctx)).toBe("fact");
    expect(nodeState(tankNode, { ...ctx, factLv: 1 })).toBe("ready");
    expect(nodeState(airNode, ctx)).toBe("airf");
    expect(nodeState(airNode, { ...ctx, air: true })).toBe("ready");
    expect(nodeState(airNode, { ...ctx, faction: "freedom" })).not.toBe("airf"); // the Rebels have an airfield from the start
    expect(nodeState(first, { ...ctx, research: { [first.k]: true } })).toBe("done");
  });
  it("cartel income researches add money", () => {
    const b = createRt(1, { factions: ["cartel", "aegis"] });
    const before = rate(b, 0);
    b.research[0].konto = true;
    expect(rate(b, 0)).toBeGreaterThanOrEqual(before);
    expect(extortPer(b, 0)).toBeGreaterThan(0);
    expect(typeof researchIncome(b, 0)).toBe("number");
    expect(unitPrice("tec", "freedom", { recruit: true })).toBeGreaterThan(0);
  });
  it("the armour branch needs the weapons factory, its levels gate the tiers (250k / 500k / 1 Mio)", () => {
    const b = createRt(1, { factions: ["aegis", "krasny"], houses: false });
    b.money[0] = 9e9;
    expect(RT.buildCost.fact).toBe(250_000);
    expect(RT.buildCost.air).toBe(250_000);
    expect(RT.factCost).toEqual([0, 500_000, 1_000_000]);
    expect(rtApply(b, 0, { type: "research", key: "feuerleit" })).toBe("fact");
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBe("bad"); // not built yet
    expect(rtApply(b, 0, { type: "build", key: "fact" })).toBeNull();
    expect(rtApply(b, 0, { type: "build", key: "fact" })).toBe("built");
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(b.factLv[0]).toBe(1);
    expect(rtApply(b, 0, { type: "research", key: "feuerleit" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "kevlar" })).toBeNull(); // the rest needs no factory
    rtAdvance(b, b.tick + 1300);
    expect(rtApply(b, 0, { type: "research", key: "era" })).toBe("fact"); // tier II needs level 2
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBeNull();
    expect(m - b.money[0]).toBe(500_000);
    expect(rtApply(b, 0, { type: "research", key: "era" })).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBeNull();
    expect(b.factLv[0]).toBe(3);
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBe("bad"); // the top level
    expect(unitPrice("mas", "aegis", b.research[0])).toBe(Math.round(unitPrice("mas", "aegis", {}) * 0.7)); // Tier IV −30 % at level 3
    expect(unitPrice("kol", "aegis", b.research[0])).toBe(unitPrice("kol", "aegis", {})); // other tiers unchanged
  });
  it("the airfield gates the air research; Cartel and Rebels have both from the start", () => {
    const b = createRt(1, { factions: ["aegis", "cartel"], houses: false });
    b.money[0] = 9e9; b.money[1] = 9e9;
    expect(b.air).toEqual([false, false]); // the Cartel has no airfield at all
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBe("bad"); // nothing to upgrade yet
    expect(rtApply(b, 0, { type: "research", key: "logistik" })).toBe("airf");
    expect(rtApply(b, 0, { type: "build", key: "air" })).toBeNull();
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(b.air[0]).toBe(true);
    expect(rtApply(b, 0, { type: "research", key: "logistik" })).toBeNull();
    expect(rtApply(b, 1, { type: "build", key: "air" })).toBe("faction"); // the Cartel never buys it
    expect(rtApply(b, 1, { type: "build", key: "fact" })).toBe("faction");
    expect(rtApply(b, 0, { type: "build", key: "lab" })).toBe("bad");
    // the Cartel takes off with the drug lab (2 Mio): the capo, the pact and the junta wait for it
    b.research[1].exp = 1;
    expect(rtApply(b, 1, { type: "research", key: "capo" })).toBe("meth");
    expect(rtApply(b, 1, { type: "build", key: "meth" })).toBeNull();
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(rtApply(b, 1, { type: "research", key: "capo" })).toBeNull();
    expect(createRt(1, { factions: ["freedom", "aegis"] }).air[0]).toBe(true); // the Rebels have the airfield from the start
  });
});
