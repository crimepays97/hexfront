import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import * as rules from "../public/rt.js";
// @ts-ignore
import { TUG_LOADOUT } from "../public/tug-cards.js";
// @ts-ignore
import { tugCheck } from "../public/tug.js";
// @ts-ignore
import { simUnit, statsFor } from "../public/sim.js";
// @ts-ignore
import { tugBot } from "../public/tug-bot.js";

const { createRt, rtAdvance, rtApply, rtEntry } = rules as any;
const make = (v2 = true) => createRt(2, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2, event: null } });
/** A man or machine put on the lane. */
const put = (b: any, team: number, t: string, x: number, w?: string) => {
  const u = simUnit(b, { id: b.nid++, t, ...(w ? { w } : {}), team, x, y: b.ch / 2, hpMax: 1e6 }, 0);
  u.card = w ?? t;
  u.born = b.tick;
  b.units.push(u);
  return u;
};
/** A shooter of side 0 with the three kinds before it: the rifleman nearest, then the tank, then the helicopter. */
const scene = (w = "ak") => {
  const b = make(), me = put(b, 0, "sol", 4000, w);
  const inf = put(b, 1, "sol", 4200, "ak"), arm = put(b, 1, "kol", 4350), air = put(b, 1, "dro", 4500);
  for (const u of [inf, arm, air]) u.cd = 1e9;
  return { b, me, inf, arm, air };
};
const aimed = (s: any, key: string) => {
  if (key !== "std") expect(rtApply(s.b, 0, { type: "focus", key })).toBe(null);
  rtAdvance(s.b, s.b.tick + 1);
  return s.me.tg?.id;
};

describe("Tauziehen: the target choice", () => {
  it("shoots the chosen kind first where it is in range, else as usual", () => {
    for (const [key, want] of [["std", "inf"], ["inf", "inf"], ["arm", "arm"], ["air", "air"]] as const) {
      const s = scene("eli");
      expect(statsFor(s.b, s.me).r).toBeGreaterThan(500);
      expect([key, aimed(s, key)]).toEqual([key, s[want].id]);
    }
    const s = scene("eli");
    s.air.x = 7000; // out of range
    expect(aimed(s, "air")).toBe(s.inf.id);
  });
  it("holds at once, also against a locked target, and only for the own side", () => {
    const s = scene("eli");
    expect(aimed(s, "std")).toBe(s.inf.id);
    expect(aimed(s, "arm")).toBe(s.arm.id);
    expect(s.b.tug.focus).toEqual(["arm", null]);
  });
  it("what a weapon cannot hit stays so", () => {
    const s = scene("uzi"); // no aircraft
    expect(aimed(s, "air")).not.toBe(s.air.id);
  });
  it("has a short lock, is refused when nothing changes, and does not exist in the old rules", () => {
    const b = make();
    expect(rtApply(b, 0, { type: "focus", key: "std" })).toBe("same");
    expect(rtApply(b, 0, { type: "focus", key: "air" })).toBe(null);
    expect(tugCheck(b, 0, { type: "focus", key: "arm" })).toBe("focuswait");
    rtAdvance(b, b.tick + 130);
    expect(tugCheck(b, 0, { type: "focus", key: "arm" })).toBe(null);
    expect(tugCheck(make(false), 0, { type: "focus", key: "arm" })).toBe("bad");
    expect(rtEntry(1, 0, { type: "focus", key: "air" })?.a).toEqual({ type: "focus", key: "air" });
    expect(rtEntry(1, 0, { type: "focus", key: "x" })).toBeNull();
  });
  it("the computer aims at aircraft when some stand against it", () => {
    const s = scene();
    expect(tugBot(s.b, 0, () => 0.5)).toContainEqual({ type: "focus", key: "air" });
  });
});
