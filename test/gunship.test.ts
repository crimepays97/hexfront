import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import { createRt, RT, rtApply, rtEntry, rtPreview, rtStep } from "../public/rt.js";
// @ts-ignore no type file
import { GUNSHIP } from "../public/sim.js";

const started = () => {
  const b = createRt(1);
  b.money = [5_000_000, 5_000_000];
  return b;
};
const run = (b: any, n: number) => { const ev: any[] = []; for (let i = 0; i < n; i++) rtStep(b, ev); return ev; };
const soldiers = (b: any) => { rtApply(b, 1, { type: "queue", key: "ak", d: 1, n: 3 }); run(b, RT.ticks + 1); return b.units.filter((u: any) => u.team === 1 && u.card === "ak"); };

describe("gunship", () => {
  it("costs 1,000,000, can only shoot while it is there and has to reload", () => {
    const b = started();
    expect(rtApply(b, 0, { type: "shot", gun: 0, x: 100, y: 100 })).toBe("bad");
    const before = b.money[0];
    expect(rtApply(b, 0, { type: "gunship" })).toBeNull();
    expect(before - b.money[0]).toBe(1_000_000);
    expect(rtApply(b, 0, { type: "gunship" })).toBe("cool");
    expect(rtApply(b, 0, { type: "shot", gun: 1, x: 100, y: 100 })).toBeNull();
    expect(rtApply(b, 0, { type: "shot", gun: 1, x: 100, y: 100 })).toBe("cool");
    expect(rtApply(b, 0, { type: "shot", gun: 0, x: 100, y: 100 })).toBeNull();
    expect(rtApply(b, 1, { type: "shot", gun: 0, x: 100, y: 100 })).toBe("bad");
    run(b, GUNSHIP.secs * 60);
    expect(rtApply(b, 0, { type: "shot", gun: 1, x: 100, y: 100 })).toBe("bad");
  });
  it("its shells land after their flight time and hurt only the enemy", () => {
    const b = started(), foes = soldiers(b);
    expect(foes.length).toBe(3);
    rtApply(b, 0, { type: "gunship" });
    rtApply(b, 0, { type: "shot", gun: 1, x: foes[0].x, y: foes[0].y });
    expect(run(b, GUNSHIP.guns[1].flight - 2).some((e) => e.k === "gunhit")).toBe(false);
    const ev = run(b, 4);
    expect(ev.filter((e) => e.k === "gunhit").length).toBe(1);
    expect(ev.filter((e) => e.k === "death" && e.u.team === 1).length).toBeGreaterThan(0);
    expect(ev.filter((e) => e.k === "death" && e.u.team === 0).length).toBe(0);
  });
  it("is a logged order that the preview runs without touching the match", () => {
    const b = started();
    expect(rtEntry(10, 0, { type: "shot", gun: 2, x: 1, y: 1 })).toBeNull();
    expect(rtEntry(10, 0, { type: "shot", gun: 1, x: 10.4, y: 1 }).a).toEqual({ type: "shot", gun: 1, x: 10, y: 1 });
    rtPreview(b, 0, [{ type: "gunship" }, { type: "shot", gun: 0, x: 1, y: 1 }]);
    expect(b.gunships.length).toBe(0);
    expect(b.bombs.length).toBe(0);
    expect(b.money[0]).toBe(5_000_000);
  });
});
