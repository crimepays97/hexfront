import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { cardStats } from "../public/card-tip.js";
// @ts-ignore plain JS modules
import { simUnit, stepBattle, UNITS, armorOf, paxArmor } from "../public/sim.js";
// @ts-ignore
import { nodesOf, NEEDS_BUILD } from "../public/research-tree.js";
// @ts-ignore
import { unitPrice } from "../public/rt-cards.js";
// @ts-ignore
import { hpFactor } from "../public/rt.js";

const by = (f: string, k: string) => nodesOf(f).find((x: any) => x.k === k);

describe("new research conditions (Bene 19.12.2026)", () => {
  it("Krasny: Ölwalze and Atomares Arsenal both need weapons factory level 3 on top", () => {
    expect(NEEDS_BUILD.walze).toEqual(["fact", 3]);
    expect(NEEDS_BUILD.warhead).toEqual(["fact", 3]);
    expect(by("krasny", "warhead").req).toEqual(["thermo"]);
    expect(by("krasny", "walze").req).toEqual(["opec"]);
  });
  it("Terra Firma: heavy steel needs supply contracts, air combat needs Javelin Block II and airfield level 3", () => {
    expect(by("aegis", "stahl").req).toEqual(["liefer"]);
    expect(NEEDS_BUILD.stahl).toEqual(["fact", 3]);
    expect(by("aegis", "luftkampf").req).toEqual(["javblock"]);
    expect(NEEDS_BUILD.luftkampf).toEqual(["air", 3]);
  });
  it("Cartel: junta needs the vests, pax needs the hitman network; junta no longer gives health or a price cut", () => {
    expect(by("cartel", "junta").req).toContain("westen");
    expect(by("cartel", "pax").req).toContain("killer");
    expect(hpFactor({ junta: true }, { t: "veh", card: "apc" })).toBe(1);
    expect(unitPrice("apc", "cartel", { junta: true })).toBe(unitPrice("apc", "cartel", {}));
  });
  it("no \"either or\" hint in the tier 3 texts", () => {
    for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const nd of nodesOf(f)) for (const s of nd.tx ?? nd.wh ?? []) expect(String(s)).not.toMatch(/Entweder|Either/);
  });
});

describe("Pax Mafiosa: +5 Panzerung for every unit, nothing else for soldiers, racketeers and bribes", () => {
  it("adds 5 to soldiers and vehicles, not to emplacements", () => {
    const on = { pax: true };
    for (const k of ["uzi", "smu", "erp", "bik", "sic", "nar", "apc", "shm", "hal"]) expect(paxArmor(on, k), k).toBe(5);
    for (const k of ["mor", "mg", "pak", "camp"]) expect(paxArmor(on, k), k).toBe(0);
    expect(paxArmor({}, "uzi")).toBe(0);
    expect(cardStats("uzi", on, "cartel").armorVal).toBe(5);
    expect(cardStats("nar", on, "cartel").armorVal).toBe(armorOf("nar") + 5);
  });
  it("takes 5 points off every hit a Hoodlum of the Cartel takes", () => {
    const lost = (pax: boolean) => {
      const b: any = createRt(5, { factions: ["cartel", "aegis"], houses: false, city: false });
      b.units = [];
      b.research[0].pax = pax;
      const h = simUnit(b, { id: 900, t: "sol", w: "uzi", team: 0, x: 1000, y: 2500 }, 0); h.card = "uzi"; h.cd = 999; h.hp = h.mh = 1000; b.units.push(h);
      const e = simUnit(b, { id: 910, t: "sol", w: "ak", team: 1, x: 1300, y: 2500 }, 0); b.units.push(e);
      for (let i = 0; i < 300; i++) stepBattle(b, []);
      return { lost: 1000 - h.hp, hits: b.stat[910]?.dmg ?? 0 };
    };
    const off = lost(false), on = lost(true);
    expect(off.lost).toBeGreaterThan(0);
    expect(on.lost).toBeGreaterThan(0);
    expect(on.lost).toBeLessThan(off.lost);
  });
  it("the text names the armour and no racketeers, bribes or promotion", () => {
    const tx = String(by("cartel", "pax").wh[0]);
    expect(tx).toContain("{Panzerung} +5");
    expect(tx).not.toMatch(/Erpresser|Schmiergeld|Sicario/);
  });
});
