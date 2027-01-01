// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { simUnit, STRIKE } from "../public/sim.js";

// Bene 01.01.2027: the warning before an air strike is long enough that a skilled player gets out of the circle.
const REACT = 5; // seconds to hear the alarm, find the circle, select the units and give the order
const field = () => { const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], city: false }); b.units = []; b.oil = [1e7, 1e7]; b.money = [9e6, 9e6]; return b; };
const put = (b, t, w) => { const u = simUnit(b, { id: b.nid++, t, ...(w ? { w } : {}), team: 1, x: b.w * 0.6, y: b.ch * 0.5 }, 0); b.units.push(u); return u; };
const run = (b, s) => { for (let i = 0; i < Math.round(s * 60); i++) rtStep(b, []); };
/** Bomb right on the unit; after `wait` s it is told to retreat. Returns whether it was hit. */
const struck = (t, w, wait) => {
  const b = field(), u = put(b, t, w); rtApply(b, 1, { type: "tac", ids: [u.id], mode: 4 }); run(b, 0.5);
  const hp = u.hp; expect(rtApply(b, 0, { type: "strike", x: Math.round(u.x), y: Math.round(u.y) })).toBeFalsy();
  if (wait === null) run(b, STRIKE.from + 0.5);
  else { run(b, wait); expect(rtApply(b, 1, { type: "tac", ids: [u.id], mode: 7 })).toBeFalsy(); run(b, STRIKE.from + 0.5 - wait); }
  return u.dead || u.hp < hp;
};

describe("air strike: time to get out", () => {
  for (const [t, w] of [["sol", "ak"], ["sol", "snp"], ["kol"], ["zar"], ["lob"], ["vol"]]) {
    it(`${w ?? t}: ordered back ${REACT} s after the alarm it escapes from the middle, standing still it is hit`, () => {
      expect(struck(t, w, REACT)).toBe(false);
      expect(struck(t, w, null)).toBe(true);
    });
  }
  it("who reacts only in the last second is hit", () => { expect(struck("kol", undefined, STRIKE.from - 1)).toBe(true); });
});

describe("Tauziehen keeps its own warning", () => {
  it("the picture of the jet fits the hit", () => {
    const b = createRt(3, { tug: { loadouts: [null, null], v2: true, event: null, strikes: [["airstrike", "emp"], ["airstrike", "emp"]] } }); b.money = [9e6, 9e6];
    expect(rtApply(b, 0, { type: "blast", key: "airstrike", x: Math.round(b.w / 2), y: Math.round(b.ch / 2) })).toBeFalsy();
    const s = b.strikes.at(-1), call = b.tug.blast.at(-1);
    expect(s.tick + Math.round(STRIKE.from * 60)).toBe(call.at); expect(call.at - b.tick).toBe(330);
  });
});
