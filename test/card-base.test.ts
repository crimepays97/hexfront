// The Scorcher burns oil while he shoots; changed values show their base value in grey.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { simUnit, stepBattle } from "../public/sim.js";
// @ts-ignore
import { createRt, oilDemand } from "../public/rt.js";
// @ts-ignore
import { cardTip } from "../public/card-tip.js";

describe("Scorcher oil", () => {
  it("burns 0.1 oil/s only while shooting", () => {
    const b = createRt(3, { factions: ["cartel", "cartel"], houses: false, city: false });
    b.units = [];
    const mk = (spec: any) => { const u = simUnit(b, spec, 0); b.units.push(u); return u; };
    mk({ t: "sol", w: "flame", team: 0, x: 3000, y: 2500 });
    expect(oilDemand(b, 0)).toBe(0);
    const foe = mk({ t: "mas", team: 1, x: 3400, y: 2500 }); foe.cd = 999;
    for (let i = 0; i < 60; i++) stepBattle(b, []);
    expect(oilDemand(b, 0)).toBeCloseTo(0.1);
    foe.dead = true;
    for (let i = 0; i < 20; i++) stepBattle(b, []);
    expect(oilDemand(b, 0)).toBe(0);
  });
});

describe("Lobster oil", () => {
  it("burns 3.75 oil/s (Krasny: +50 % on the unit), and 0.75 more while shooting", () => {
    const b = createRt(3, { factions: ["aegis", "cartel"], houses: false, city: false });
    b.units = [];
    const mk = (spec: any) => { const u = simUnit(b, spec, 0); b.units.push(u); return u; };
    mk({ t: "lob", team: 0, x: 3000, y: 2500 });
    expect(oilDemand(b, 0)).toBeCloseTo(3.75);
    const foe = mk({ t: "mas", team: 1, x: 3500, y: 2500 }); foe.cd = 999;
    for (let i = 0; i < 120; i++) stepBattle(b, []);
    expect(oilDemand(b, 0)).toBeCloseTo(4.5);
    expect(cardTip("lob", "de")).toContain("3,75 Öl/s + 0,75 beim Schießen");
  });
});

describe("card tip", () => {
  it("shows the oil use of the Scorcher", () => {
    expect(cardTip("flame", "de")).toContain("0,1 Öl/s beim Schießen");
  });
  it("shows the base value in grey behind a changed one, and nothing otherwise", () => {
    expect(cardTip("kol", "de")).not.toContain("ct-base");
    expect(cardTip("kol", "de", {}, "aegis")).toContain('<b class="ct-up">1.320 <i class="ct-base">(1.200)</i></b>');
    expect(cardTip("kol", "de", { stahl: true })).toContain('<i class="ct-base">(1.200)</i>');
    expect(cardTip("flame", "de", { napalm: true })).toContain('<i class="ct-base">(5)</i>');
  });
});
