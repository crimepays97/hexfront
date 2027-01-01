import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { createRt } from "../public/rt.js";
// @ts-expect-error plain JS module without types
import { simUnit, stepBattle, UNITS, rangeUp } from "../public/sim.js";
// @ts-expect-error plain JS module without types
import { cardTip, cardStats } from "../public/card-tip.js";

// The ambulance of the new Classic (Bene 01.01.2027): it heals up to two units at once instead of everybody around it.
const world = (lab = {}) => {
  const b = createRt(3, { factions: ["aegis", "krasny"], city: false, houses: false });
  b.units = []; b.research = [{ spot: 1, ...lab }, { spot: 1 }];
  return b;
};
const put = (b: any, o: any, hp = 1) => { const u = simUnit(b, { id: b.nid++, team: 0, ...o }, 0); u.hp = u.mh * hp; u.cd = 1e9; b.units.push(u); return u; };
/** Plays `secs` seconds; everybody stays where he was put. */
const hold = (b: any, secs: number) => { const at = b.units.map((u: any) => [u, u.x, u.y]); for (let i = 0; i < Math.round(secs * 60); i++) { stepBattle(b, []); for (const [u, x, y] of at) { u.x = x; u.y = y; } } };
const REACH = UNITS.med.r + rangeUp({ t: "med" });

describe("ambulance: up to two at once", () => {
  it("heals two of four wounded, 20 HP per second each, the worst wounded first", () => {
    const b = world(), m = put(b, { t: "med", x: 3000, y: 2500 });
    const [a, c, d, e] = [0.5, 0.2, 0.3, 0.6].map((hp, i) => put(b, { t: "kol", x: 3200, y: 2200 + i * 200 }, hp)), h = [a, c, d, e].map((u) => u.hp);
    hold(b, 1);
    expect(m.hl).toEqual([c.id, d.id]);
    expect([a, c, d, e].map((u, i) => Math.round(u.hp - h[i]))).toEqual([0, 20, 20, 0]);
  });
  it("stays with a unit until it is whole, then takes the next; nobody wounded: no beam", () => {
    const b = world(), m = put(b, { t: "med", x: 3000, y: 2500 });
    const a = put(b, { t: "kol", x: 3200, y: 2300 }, 0.5), c = put(b, { t: "kol", x: 3200, y: 2500 }, 0.6); a.hp = a.mh - 30;
    hold(b, 0.5); const late = put(b, { t: "kol", x: 3200, y: 2700 }, 0.1);
    hold(b, 0.5); expect(m.hl).toEqual([a.id, c.id]); // the worse wounded one that comes later waits
    hold(b, 1); expect(a.hp).toBe(a.mh); expect(m.hl).toEqual([c.id, late.id]);
    c.hp = c.mh; late.hp = late.mh; hold(b, 0.1); expect(m.hl).toBeUndefined();
  });
  it("prefers who stands before it over who stands behind it, for both sides", () => {
    for (const team of [0, 1]) {
      const b = world(), dir = team ? -1 : 1, m = put(b, { t: "med", team, x: 5000, y: 2500 });
      const back = put(b, { t: "kol", team, x: 5000 - dir * 300, y: 2500 }, 0.1), f1 = put(b, { t: "kol", team, x: 5000 + dir * 300, y: 2300 }, 0.9), f2 = put(b, { t: "kol", team, x: 5000 + dir * 300, y: 2700 }, 0.8);
      hold(b, 0.1); expect(m.hl).toEqual([f2.id, f1.id]);
      f1.hp = f1.mh; hold(b, 0.1); expect(m.hl).toEqual([f2.id, back.id]);
    }
  });
  it("two ambulances never share a patient: they heal up to four", () => {
    const b = world(), m = put(b, { t: "med", x: 3000, y: 2400 }), n = put(b, { t: "med", x: 3000, y: 2600 });
    const men = [0, 1, 2].map((i) => put(b, { t: "kol", x: 3200, y: 2300 + i * 200 }, 0.2)), h = men[0].hp;
    hold(b, 1);
    expect([...m.hl, ...n.hl].sort()).toEqual(men.map((u) => u.id).sort()); expect(men.map((u) => Math.round(u.hp - h))).toEqual([20, 20, 20]);
  });
  it("lets go of who leaves its range, dies or is an enemy; a destroyed ambulance heals nobody", () => {
    const b = world(), m = put(b, { t: "med", x: 3000, y: 2500 });
    const a = put(b, { t: "kol", x: 3200, y: 2300 }, 0.2), c = put(b, { t: "kol", x: 3200, y: 2700 }, 0.2), foe = put(b, { t: "kol", team: 1, x: 3100, y: 2500 }, 0.1);
    hold(b, 0.1); expect(m.hl).toEqual([a.id, c.id]);
    a.x = 3000 + REACH + 50; hold(b, 0.1); expect(m.hl).toEqual([c.id]);
    c.hp = 0; c.dead = true; hold(b, 0.1); expect(m.hl).toBeUndefined(); expect(foe.hp).toBeCloseTo(foe.mh * 0.1, 3);
    a.x = 3200; m.hp = 0; m.dead = true; const h = a.hp; hold(b, 0.5); expect(a.hp).toBe(h);
  });
  it("reaches as far as the card says, with and without the field hospital", () => {
    for (const lab of [{}, { lazarett: 1 }]) {
      const b = world(lab), far = cardStats("med", b.research[0], "aegis").range; put(b, { t: "med", x: 3000, y: 2500 });
      const a = put(b, { t: "kol", x: 3000 + far - 5, y: 2500 }, 0.2), c = put(b, { t: "kol", x: 3000 + far + 5, y: 2600 }, 0.2), h = a.hp;
      hold(b, 1); expect(a.hp - h).toBeCloseTo("lazarett" in lab ? 30 : 20, 1); expect(c.hp).toBeCloseTo(c.mh * 0.2, 3);
    }
  });
  it("says so on the card, in both languages", () => {
    expect(cardTip("med", "de", { spot: 1 }, "aegis")).toContain("bis zu 2 verwundete Einheiten"); expect(cardTip("med", "en", { spot: 1 }, "aegis")).toContain("up to 2 wounded units");
    expect(cardTip("med", "de", {}, "aegis")).toContain("alle eigenen Einheiten");
  });
});
