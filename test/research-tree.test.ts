import { describe, it, expect } from "vitest";
// @ts-ignore
import { nodesOf, researchBlock, researchCost, researchTime, RESEARCH_BASE } from "../public/research-tree.js";
// @ts-ignore
import { createRt, rtApply, rtAdvance, RT, buildPrice, hpFactor, rate, researchIncome, extortPer } from "../public/rt.js";
// @ts-ignore
import { unitPrice } from "../public/rt-cards.js";
// @ts-ignore
import { nodeState } from "../public/research-view.js";

const FAC = ["aegis", "cartel", "krasny", "freedom"];
describe("research trees (concept 18.12.2026)", () => {
  it("every faction has a tree with three tiers and exactly one fork of two tops", () => {
    for (const f of FAC) {
      const n = nodesOf(f);
      expect(n.length).toBeGreaterThan(7);
      expect([1, 2, 3].every((t) => n.some((x: any) => x.t === t))).toBe(true);
      expect(n.filter((x: any) => x.fork).length).toBe(2);
      for (const x of n) for (const r of x.req) expect(n.some((y: any) => y.k === r)).toBe(true);
    }
  });
  it("every research takes 20 s, whatever the tier (Bene 19.12.2026)", () => {
    expect([1, 2, 3].map((t) => researchTime(nodesOf("aegis").find((x: any) => x.t === t).k, "aegis"))).toEqual([1200, 1200, 1200]);
  });
  it("a fork is final and requirements must be done", () => {
    const [a, b] = nodesOf("krasny").filter((x: any) => x.fork).map((x: any) => x.k);
    expect(researchBlock(a, "krasny", {}, {})).toBe("req");
    const done: any = {}; for (const x of nodesOf("krasny")) if (x.k !== a && x.k !== b) done[x.k] = true;
    expect(researchBlock(a, "krasny", done, {})).toBe("");
    expect(researchBlock(b, "krasny", { ...done, [a]: true }, {})).toBe("fork");
    expect(researchBlock(b, "krasny", done, { [a]: 100 })).toBe("fork");
  });
  it("Oil steamroller 550k needs the oil package (OPEC 375k + Gazprom 250k), recruit campaign 250k", () => {
    expect(researchCost("walze", "krasny")).toBe(550_000);
    expect(researchCost("opec", "krasny")).toBe(625_000);
    expect(researchBlock("walze", "krasny", {}, {})).toBe("req");
    expect(RESEARCH_BASE.recruit).toBe(250_000);
  });
  it("one order starts the whole package (Bene 31.12.2026)", () => {
    const b = createRt(1, { factions: ["krasny", "aegis"], houses: false });
    b.money[0] = 9e9;
        expect(rtApply(b, 0, { type: "research", key: "napalm" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "napalm" })).not.toBeNull(); // already running
    expect(b.money[0]).toBe(9e9 - 125_000 - 400_000);
    expect(rtApply(b, 0, { type: "research", key: "thermo" })).not.toBeNull(); // came with the same order
    expect(rtApply(b, 0, { type: "research", key: "opec" })).toBeNull(); // a package counts once: a second order fits
    expect(rtApply(b, 0, { type: "research", key: "wehr" })).toBe("busy");
    rtAdvance(b, b.tick + 1300);
    expect([b.research[0].napalm, b.research[0].thermo, b.research[0].opec, b.research[0].gazprom]).toEqual([true, true, true, true]);
  });
  it("hp factors stack but stay at +75 %", () => {
    const r = { kevlar: true, westen: true, volk: true };
    expect(hpFactor(r, { t: "sol", w: "uzi" })).toBeCloseTo(1.2 * 1.3);
    expect(hpFactor({ kevlar: 1, westen: 1, kuh: 1, volk: 1 }, { t: "sol", card: "bik", w: "bik" })).toBeLessThanOrEqual(1.75);
  });
  it("tree states for the window", () => {
    const ctx: any = { faction: "aegis", research: {}, study: {}, money: 1e9, live: true };
    const first = nodesOf("aegis").find((x: any) => x.t === 1 && !x.req.length && !x.hide);
    expect(nodeState(first, ctx)).toBe("ready");
    const tankNode = nodesOf("aegis").find((x: any) => x.k === "stahl"), airNode = nodesOf("aegis").find((x: any) => x.k === "luftkampf");
    expect(nodeState(tankNode, ctx)).toBe("req"); // heavy steel: supply contracts first (Bene 19.12.2026)
    expect(nodeState(airNode, ctx)).toBe("req"); // air combat: Javelin Block II first
    const rt1 = { fabrik: true, liefer: true, combat: true, javblock: true };
    expect(nodeState(tankNode, { ...ctx, research: rt1 })).toBe("fact");
    expect(nodeState(tankNode, { ...ctx, research: rt1, factLv: 3 })).toBe("ready");
    expect(nodeState(airNode, { ...ctx, research: rt1 })).toBe("airf");
    expect(nodeState(airNode, { ...ctx, research: rt1, air: true, airLv: 1 })).toBe("airf"); // all three levels
    expect(nodeState(airNode, { ...ctx, research: rt1, air: true, airLv: 2 })).toBe("ready");
    expect(nodeState(first, { ...ctx, research: { fabrik: true, liefer: true } })).toBe("done"); // the package as a whole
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
    expect(rtApply(b, 0, { type: "research", key: "stahl" })).not.toBeNull(); // supply contracts first
    b.research[0].fabrik = true; b.research[0].liefer = true;
    expect(rtApply(b, 0, { type: "research", key: "stahl" })).toBe("fact");
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBe("bad"); // not built yet
    expect(rtApply(b, 0, { type: "build", key: "fact" })).toBeNull();
    expect(rtApply(b, 0, { type: "build", key: "fact" })).toBe("built");
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(b.factLv[0]).toBe(1);
    expect(rtApply(b, 0, { type: "research", key: "stahl" })).toBe("fact"); // heavy steel needs level 3
    rtAdvance(b, b.tick + 1300);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBeNull();
    expect(m - b.money[0]).toBe(500_000);
    expect(rtApply(b, 0, { type: "research", key: "stahl" })).toBe("fact"); // still level 2
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBeNull();
    expect(b.factLv[0]).toBe(3);
    expect(rtApply(b, 0, { type: "research", key: "stahl" })).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBe("bad"); // the top level
    expect(unitPrice("mas", "aegis", b.research[0])).toBe(Math.round(unitPrice("mas", "aegis", {}) * 0.85)); // Tier IV −15 % at level 3 (5 % per level)
    expect(unitPrice("kol", "aegis", b.research[0])).toBe(Math.round(unitPrice("kol", "aegis", {}) * 0.85)); // Tier III too
    expect(unitPrice("ak", "aegis", b.research[0])).toBe(unitPrice("ak", "aegis", {})); // lower tiers unchanged
  });
  it("the airfield gates the air research; Cartel and Rebels buy both for 150k", () => {
    const b = createRt(1, { factions: ["aegis", "cartel"], houses: false });
    b.money[0] = 9e9; b.money[1] = 9e9;
    expect(b.air).toEqual([false, false]);
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBe("bad"); // nothing to upgrade yet
    b.research[0].combat = true; b.research[0].javblock = true;
    expect(rtApply(b, 0, { type: "research", key: "luftkampf" })).toBe("airf");
    expect(rtApply(b, 0, { type: "build", key: "air" })).toBeNull();
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(b.air[0]).toBe(true);
    expect(rtApply(b, 0, { type: "research", key: "luftkampf" })).toBe("airf"); // needs all three levels
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBeNull();
    expect(rtApply(b, 0, { type: "research", key: "luftkampf" })).toBeNull();
    const mc = b.money[1];
    expect(rtApply(b, 1, { type: "build", key: "air" })).toBeNull(); // the Cartel buys it too, cheaper
    expect(mc - b.money[1]).toBe(150_000);
    expect(buildPrice(b, 0, "fact")).toBe(250_000);
    expect(buildPrice(createRt(1, { factions: ["freedom", "aegis"] }), 0, "air")).toBe(150_000);
    expect(rtApply(b, 0, { type: "build", key: "lab" })).toBe("bad");
    // the Cartel takes off with the drug lab (2 Mio): the pact and the junta wait for it
    b.research[1].erpresserring = true; b.research[1].konto = true; b.research[1].killer = true; b.research[1].kuh = true;
    expect(rtApply(b, 1, { type: "research", key: "pax" })).toBe("meth");
    expect(rtApply(b, 1, { type: "build", key: "meth" })).toBeNull();
    rtAdvance(b, b.tick + RT.buildTicks + 2);
    expect(rtApply(b, 1, { type: "research", key: "pax" })).toBeNull();
  });
});
