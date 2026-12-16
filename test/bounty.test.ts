import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, RT, rtApply, rtStep } from "../public/rt.js";

/** Both sides order, then play until the first bounty is paid. */
function until(key0: string, key1: string) {
  const b = createRt(3, { houses: false });
  b.money = [20_000_000, 20_000_000]; b.chips = [1e6, 1e6];
  rtApply(b, 0, { type: "queue", key: key0, d: 1, n: 4 });
  rtApply(b, 1, { type: "queue", key: key1, d: 1, n: 4 });
  for (let i = 0; i < 60 * 240 && !b.over; i++) {
    const before = [...b.money], ev: any[] = [];
    rtStep(b, ev);
    const paid = ev.filter((e) => e.k === "bounty");
    if (paid.length) return { b, ev, paid, before };
  }
  throw new Error("nobody was paid");
}

describe("kill bounty", () => {
  it("pays the killer's team by the tier of the dead unit", () => {
    const { b, paid, before, ev } = until("ak", "ak");
    for (const p of paid) {
      expect(p.amount).toBe(100);
      expect(b.units.find((u: any) => u.id === p.id).team).toBe(p.team);
    }
    expect(ev.some((e) => e.k === "death" && e.u.team !== paid[0].team)).toBe(true);
    expect(b.money[paid[0].team] - before[paid[0].team]).toBeGreaterThanOrEqual(100);
  });
  it("pays 1000 for tier III", () => {
    const { paid } = until("kol", "kol");
    expect(paid[0].amount).toBe(RT.bounty[3]);
  });
  it("pays nothing for kills by a tactic", () => {
    const b = createRt(1, { houses: false });
    b.money = [5_000_000, 5_000_000]; b.chips = [1e6, 1e6];
    rtApply(b, 1, { type: "queue", key: "ak", d: 1, n: 3 });
    for (let i = 0; i <= RT.ticks; i++) rtStep(b, []);
    const foe = b.units.find((u: any) => u.team === 1 && u.card === "ak");
    rtApply(b, 0, { type: "nuke", x: foe.x, y: foe.y });
    const ev: any[] = [];
    for (let i = 0; i < 6 * 60; i++) { foe.x = b.nukes[0].x; rtStep(b, ev); }
    expect(ev.some((e) => e.k === "death" && e.u.team === 1)).toBe(true);
    expect(ev.some((e) => e.k === "bounty")).toBe(false);
  });
});
