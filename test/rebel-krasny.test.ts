import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, oilDemand, rate } from "../public/rt.js";
// @ts-ignore
import { simUnit, camoOf, UNITS } from "../public/sim.js";
// @ts-ignore
import { nodesOf, researchBlock } from "../public/research-tree.js";
// @ts-ignore
import { unitChips, unitPrice } from "../public/rt-cards.js";

describe("Rebels research tree (Bene 19.12.2026)", () => {
  const by = (k: string) => nodesOf("freedom").find((x: any) => x.k === k);
  it("moved nodes: recruit and the decision in Scrap & workshop, cavalry under Guerrilla, no plates, no camouflage nets", () => {
    expect(by("platten")).toBeUndefined();
    expect(by("tarn")).toBeUndefined();
    expect([by("recruit").br, by("recruit").t, by("recruit").req]).toEqual(["scrap", 1, []]);
    expect([by("recycling").t, by("recycling").req, by("koenige").t, by("koenige").req]).toEqual([2, ["recruit"], 3, ["recycling"]]);
    expect([by("kav").br, by("kav").t]).toEqual(["guer", 2]);
    expect([by("spreng").t, by("spreng").req]).toEqual([2, ["stuetz"]]);
    expect(nodesOf("freedom").some((x: any) => x.br === "folk")).toBe(false);
    expect(researchBlock("spreng", "freedom", {}, {})).toBe("req");
    expect(researchBlock("spreng", "freedom", { stuetz: true }, {})).toBe("");
  });
  it("Scrap kings carry the +20 % health of the plates", () => {
    const b: any = createRt(3, { factions: ["freedom", "aegis"], houses: false, city: false });
    const pkr = simUnit(b, { id: b.nid++, t: "pkr", team: 0, x: 3000, y: 2500 }, 0); b.units.push(pkr);
    b.research[0].koenige = true; rtStep(b);
    expect(pkr.rf).toBeCloseTo(1.2, 5);
  });
  it("People's army: the Hedge sniper is camouflaged until he has not fired for 5 s", () => {
    const b: any = createRt(3, { factions: ["freedom", "aegis"], houses: false, city: false });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const snp = simUnit(b, { id: b.nid++, t: "sol", w: "rsn", team: 0, x: 3000, y: 2500 }, 0); snp.hp = snp.mh = 1e7; snp.cd = 1e9; snp.s = 0; b.units.push(snp);
    const foe = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 3300, y: 2500 }, 0); foe.hp = foe.mh = 1e7; foe.s = 0; b.units.push(foe);
    for (let i = 0; i < 400; i++) rtStep(b);
    const lost = (b0: any) => 1e7 - b0;
    expect(lost(snp.hp)).toBeGreaterThan(0); // without the research he is a target
    const c: any = createRt(3, { factions: ["freedom", "aegis"], houses: false, city: false });
    c.units = c.units.filter((u: any) => u.t !== "mgx");
    c.research[0].volk = true;
    const s2 = simUnit(c, { id: c.nid++, t: "sol", w: "rsn", team: 0, x: 3000, y: 2500 }, 0); s2.hp = s2.mh = 1e7; s2.cd = 1e9; s2.s = 0; c.units.push(s2);
    const f2 = simUnit(c, { id: c.nid++, t: "sol", w: "ak", team: 1, x: 3300, y: 2500 }, 0); f2.hp = f2.mh = 1e7; f2.s = 0; c.units.push(f2);
    for (let i = 0; i < 400; i++) rtStep(c);
    expect(camoOf(c, s2)).toBe(true);
    expect(s2.cam).toBe(1);
    expect(1e7 * 1.25 - s2.hp).toBe(0); // untouched (the +25 % health of the research applies to his maximum)
    s2.fa = c.tick; // he fires: visible for 5 s
    expect(camoOf(c, s2)).toBe(false);
    s2.fa = c.tick - 5 * 60 - 1;
    expect(camoOf(c, s2)).toBe(true);
  });
});

describe("Krasny Vektor: no microchips, 25 % more oil (Bene 19.12.2026)", () => {
  it("no chip factory, no unit costs chips, the other factions are unchanged", () => {
    const b: any = createRt(3, { factions: ["krasny", "aegis"], houses: false });
    b.money[0] = 9e9;
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBe("faction");
    for (const k of ["kol", "zar", "mas", "ak", "jav"]) expect(unitChips(k, "krasny", {})).toBe(0);
    expect(unitChips("kol", "aegis", {})).toBeGreaterThan(0);
    expect(unitPrice("kol", "krasny", {})).toBeGreaterThan(0);
  });
  it("every Krasny unit burns 25 % more oil", () => {
    const mk = (fac: string) => {
      const b: any = createRt(3, { factions: [fac, "aegis"], houses: false, city: false });
      b.units = b.units.filter((u: any) => u.team !== 0);
      b.units.push(simUnit(b, { id: b.nid++, t: "kol", team: 0, x: 3000, y: 2500 }, 0));
      return oilDemand(b, 0);
    };
    expect(mk("krasny")).toBeCloseTo(mk("aegis") * 1.25, 5);
  });
  it("a worker pays 250 $/s instead of 400", () => {
    const pay = (fac: string) => { const b: any = createRt(3, { factions: [fac, "aegis"], houses: false }); const r0 = rate(b, 0); b.workers[0] += 2; return (rate(b, 0) - r0) / 2; };
    expect(pay("krasny")).toBe(250);
    expect(pay("aegis")).toBe(400);
  });
});
