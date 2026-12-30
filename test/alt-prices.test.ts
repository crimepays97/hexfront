import { describe, expect, it, onTestFinished } from "vitest";
import { buildPrice, createRt, fortUpCost, oilNext, rtApply, tacPrice, RT } from "../public/rt.js";
import { cardPrice, priceIn, unitPrice } from "../public/rt-cards.js";
import { ALT_RES } from "../public/squad.js";
import { simUnit } from "../public/sim.js";
import { upPrice } from "../public/house-up.js";

const match = (alt: boolean) => createRt(3, { factions: ["aegis", "krasny"], probe: true, alt }) as any;
describe("prices of the new Classic (Bene 26.12.2026)", () => {
  it("emplacements: level 1, both upgrades, the same on a roof", () => {
    const want: any = { mg: [50_000, 45_000, 50_000], pak: [50_000, 37_000, 50_000], mor: [75_000, 38_000, 75_000] };
    for (const [k, [one, two, three]] of Object.entries(want) as any) {
      expect([priceIn(k, true), fortUpCost({ t: k, lv: 1 }, true), fortUpCost({ t: k, lv: 2 }, true), fortUpCost({ t: k, lv: 3 }, true)]).toEqual([one, two, three, null]);
      expect(upPrice(k, true)).toBe(one); expect(priceIn(k, false)).toBe(cardPrice(k));
    }
  });
  it("placing one takes the new price and remembers it for the refund", () => {
    for (const [k, price] of [["camp", 25_000], ["wire", 5_000], ["mg", 50_000]] as const) {
      const b = match(true); b.money[0] = 1e6; b.units.push(simUnit(b, { id: 9999, t: "sol", team: 0, x: 2000, y: 60 }, 0));
      let err: any = "x"; for (let x = RT.fortMargin + 60; x < 1900 && err; x += 90) err = rtApply(b, 0, { type: "fort", key: k, x, y: 700, r: 0 });
      expect(err).toBeNull(); expect(1e6 - b.money[0]).toBe(price); expect(b.units.find((u: any) => u.t === k).paid).toBe(price);
    }
  });
  it("Hoodlum 10,000 $, Smuggler 15,000 $; elsewhere they stay", () => {
    expect(["uzi", "smu"].map((k) => unitPrice(k, "cartel", ALT_RES))).toEqual([10_000, 15_000]); expect(["uzi", "smu"].map((k) => unitPrice(k, "cartel", {}))).toEqual([cardPrice("uzi"), cardPrice("smu")]);
  });
  it("oil tower: cheapest for Krasny Vektor, 100,000 to build for the others (Bene 29.12.2026)", () => {
    const all = (b: any, p: number) => [0, 1, 2, 3, 4, 5, 6].map((lv) => { b.oilLv = [lv, lv]; return oilNext(b, p); });
    expect(all(match(true), 1)).toEqual([50_000, 60_000, 100_000, 180_000, 320_000, 500_000, 600_000]);
    expect(all(match(true), 0)).toEqual([100_000, ...RT.oilCost.slice(1, 6), null]); expect(all(match(false), 1)).toEqual(RT.oilCost);
    const b = match(true); b.money = [1e6, 1e6]; b.oilLv = [0, 0]; expect(rtApply(b, 1, { type: "build", key: "oil" })).toBeNull(); expect(1e6 - b.money[1]).toBe(50_000);
  });
  it("satellite station 200,000 $; elsewhere it stays", () => {
    (RT as any).fog = true; onTestFinished(() => { (RT as any).fog = false; }); // the fog, and with it the station, is out of the game for now (nebel-aus.test.ts)
    for (const [alt, want] of [[true, 200_000], [false, 500_000]] as const) for (const p of [0, 1]) { const b = match(alt); b.money = [1e6, 1e6]; expect(buildPrice(b, p, "sat")).toBe(want); expect(rtApply(b, p, { type: "build", key: "sat" })).toBeNull(); expect(1e6 - b.money[p]).toBe(want); }
    expect(buildPrice(match(true), 0, "fact")).toBe(250_000);
  });
  it("tactical strikes; elsewhere they stay", () => {
    const of = (b: any) => ["strike", "emp", "gunship", "nuke"].map((k) => tacPrice(b, 0, k));
    expect(of(match(true))).toEqual([100_000, 50_000, 500_000, 1_000_000]);
    expect(of(match(false))).toEqual([150_000, 100_000, 1_500_000, 1_000_000]);
  });
});
