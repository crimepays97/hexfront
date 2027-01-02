// Every faction of the new "Classic" has a VIP that works like the Cartel boss (vip.js): starts in the base, drives to a house with five guards, moves in. Only the looks and names differ.
// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep, rtValid } from "../public/rt.js";
import { bossIn } from "../public/houses.js";
import { WEAPONS } from "../public/sim.js";
import { cardIn, UNIT_CARDS, WIKI_CARDS } from "../public/rt-cards.js";
import { cardTip, unitLevels } from "../public/card-tip.js";
import { siteText } from "../public/site-info.js";
import { VIP, vipOf, vipText } from "../public/vip.js";
import cars from "../public/model-vip-cars.js?raw"; // (three.js is not there in the tests: the table is read as text)

const FACS = ["cartel", "aegis", "krasny", "freedom"];
const bossOf = (b, t) => b.units.find((u) => u.team === t && WEAPONS[u.w]?.boss), carOf = (b, t) => b.units.find((u) => u.team === t && u.t === "bsv");

describe("the VIP of every faction", () => {
  for (const fac of FACS) it(`${fac}: from the base by car into a house, with five guards`, () => {
    for (const t of [0, 1]) {
      const b = createRt(3, { probe: true, alt: true, factions: t ? ["cartel", fac] : [fac, "cartel"] });
      b.units = b.units.filter((u) => u.t !== "mgx" && u.team === t);
      const boss = bossOf(b, t), car = carOf(b, t), guards = () => b.units.filter((u) => u.esc === boss.id);
      expect(boss.w).toBe(VIP[fac].w); expect(boss.wait).toBe(1); expect(guards().map((u) => u.w)).toEqual(Array(5).fill(VIP[fac].guard)); expect(car.vfac).toBe(fac === "cartel" ? undefined : fac);
      const k = b.hz.bb.map((q, i) => [t ? b.w - q[1] : q[0], i]).sort((a, c) => a[0] - c[0])[10][1]; b.hz.own[k] = t;
      for (let i = 0; i < 60; i++) rtStep(b);
      expect(rtApply(b, t, { type: "bossmove", k })).toBeNull();
      for (let i = 0; i < 60 * 120 && !bossIn(b, t); i++) { rtStep(b); b.hz.own[k] = t; }
      expect(bossIn(b, t), fac).toBe(true); expect(guards().length).toBe(5);
      const hide = b.units.find((u) => u.t === "bun"); expect(hide.hp).toBe(2000); expect(hide.vfac).toBe(fac === "cartel" ? undefined : fac);
    }
  }, 60_000);
  it("the other modes keep the Cartel boss alone", () => {
    const b = createRt(3, { factions: ["aegis", "cartel"] }); expect(bossOf(b, 0)).toBeUndefined(); expect(carOf(b, 0)).toBeUndefined(); expect(bossOf(b, 1).w).toBe("bos");
  });
  it("a VIP is no card: nobody can buy one", () => {
    const b = createRt(3, { probe: true, alt: true, factions: ["aegis", "krasny"] }); b.money = [1e9, 1e9];
    for (const f of FACS) { const a = { type: "deploy", units: { [VIP[f].w]: 1 } }; expect(rtValid(a) && rtApply(b, 0, a) === null, f).toBe(false); } // turned away at the door (not a card) or by the rules
  });
  it("each has a card in the unit wiki with his own guards, and stays out of the list of cards one can order", () => {
    const guard = { cartel: "Sicarios", aegis: "Sturmsoldaten", krasny: "Elitesoldaten", freedom: "Guerilleros" };
    for (const f of FACS) { const w = VIP[f].w; expect(WIKI_CARDS).toContain(w); expect(cardIn(w, f)).toBe(true); expect(UNIT_CARDS.includes(w)).toBe(w === "bos"); expect(unitLevels(w)).toBe(false);
      expect(cardTip(w, "de", { spot: 1 }, f)).toContain(guard[f]); for (const l of ["de", "en"]) { expect(cardTip(w, l, { spot: 1 }, f)).not.toMatch(/\{|undefined/); expect(siteText("bun", f, l).name).toBe(vipText(f, l).hide); } }
  });
  it("same values for all four, a name of its own and a car of its own", () => {
    const base = WEAPONS.bos; for (const f of FACS) expect({ ...WEAPONS[VIP[f].w] }, f).toEqual({ ...base });
    for (const l of ["de", "en"]) for (const w of ["who", "car"]) expect(new Set(FACS.map((f) => vipText(f, l)[w])).size).toBe(4);
    expect(FACS.filter((f) => new RegExp(`^  ${f}: \\{ //`, "m").test(cars))).toEqual(["aegis", "krasny", "freedom"]); expect(vipOf(undefined)).toBe(VIP.cartel);
  });
});
