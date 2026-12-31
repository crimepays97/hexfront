// Tauziehen: each side raises and lowers its own barbed wire; through the real way of an order (rtSchedule, with the shape filter).
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, rtAdvance, rtSchedule } from "../public/rt.js";
// @ts-ignore
import { tugCheck } from "../public/tug.js";
// @ts-ignore
import { TUG_LOADOUT, tugRules } from "../public/tug-cards.js";

type Any = any;
const W = tugRules(true).wire;
const make = (v2 = true): Any => createRt(1, { tug: { loadouts: [TUG_LOADOUT, TUG_LOADOUT], v2, event: null } });
/** Schedules the switch and runs past it; returns the events. */
const flip = (b: Any, team: number) => { const ev: Any[] = [], e = rtSchedule(b, team, { type: "fence", junk: 1 }); expect(e.a).toEqual({ type: "fence" }); rtAdvance(b, e.tick + 1, ev); return ev.filter((x) => x.k === "fence"); };

describe("the switch of the barbed wire", () => {
  it("switches, stays locked for 30 s, then switches again", () => {
    const b = make();
    expect(b.tug.fence).toEqual([{ up: true, lockUntil: 0 }, { up: true, lockUntil: 0 }]);
    expect(flip(b, 0)).toEqual([{ k: "fence", team: 0, up: false }]);
    const until = b.tug.fence[0].lockUntil;
    expect([b.tug.fence[0].up, b.tug.fence[1].up, W.cool]).toEqual([false, true, 1800]);
    rtAdvance(b, until - 1);
    expect(tugCheck(b, 0, { type: "fence" })).toBe("cool");
    expect(tugCheck(b, 1, { type: "fence" })).toBe(null);
    expect(flip(b, 0)).toEqual([{ k: "fence", team: 0, up: true }]); // scheduled with lead, so it arrives after the lock
    expect(b.tug.fence[0].up).toBe(true);
  });
  it("is refused by the old rules", () => {
    expect(tugCheck(make(false), 0, { type: "fence" })).toBe("bad");
  });
  it("slows own and enemy ground units alike while up, nobody while down", () => {
    /** The way of one rifleman of `team` in 10 ticks from `x`, alone on the field. */
    const way = (team: number, x: number, up: boolean[]) => {
      const b = make();
      rtSchedule(b, team, { type: "queue", key: "ak", d: 1 });
      while (!b.units.some((u: Any) => u.born !== undefined)) rtAdvance(b, b.tick + 1);
      const u = b.units.find((v: Any) => v.born !== undefined);
      b.units = b.units.filter((v: Any) => v.hq || v === u);
      b.tug.fence = up.map((v) => ({ up: v, lockUntil: 0 }));
      u.x = x;
      rtAdvance(b, b.tick + 10);
      return Math.abs(u.x - x);
    };
    for (const team of [0, 1]) {
      const at = (owner: number) => (owner ? make().w - W.at : W.at), free = way(team, (at(0) + at(1)) / 2, [true, true]);
      expect(free).toBeGreaterThan(0);
      for (const owner of [0, 1]) {
        expect(way(team, at(owner), [true, true]) / free).toBeCloseTo(W.factor, 1);
        expect(way(team, at(owner), [owner !== 0, owner !== 1]) / free).toBeCloseTo(1, 1);
      }
    }
  });
});
