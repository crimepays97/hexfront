import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS, HOOD_KILLS } from "../public/sim.js";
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
    expect(by("krasny", "walze").req).toEqual(["gazprom"]);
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

describe("Pax Mafiosa: a Hoodlum rises to a Sicario after three kills", () => {
  const run = (pax: boolean) => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"], houses: false, city: false });
    b.units = [];
    b.research[0].pax = pax;
    const h = simUnit(b, { id: 900, t: "sol", w: "uzi", team: 0, x: 1000, y: 2500 }, 0); h.card = "uzi"; h.born = 1; h.hp = 30; b.units.push(h);
    for (let i = 0; i < 4; i++) { const e = simUnit(b, { id: 910 + i, t: "sol", w: "ak", team: 1, x: 1300 + i * 20, y: 2500 + i * 10 }, 99); e.hp = 1; e.cd = 999; b.units.push(e); }
    for (let i = 0; i < 400; i++) stepBattle(b, []);
    return { h, b };
  };
  it("kills are counted by the killing shot; the third makes him a Sicario with full health and a new timer", () => {
    const { h, b } = run(true);
    expect(HOOD_KILLS).toBe(3);
    expect(h.w).toBe("sic");
    expect(h.hp).toBeGreaterThan(30);
    expect(h.born).toBeGreaterThan(1);
    expect(h.lv).toBeDefined();
    expect(b.units.filter((u: any) => u.team === 1 && u.hp > 0).length).toBeLessThanOrEqual(1);
  });
  it("without Pax Mafiosa he stays a Hoodlum", () => {
    expect(run(false).h.w).toBe("uzi");
  });
});
