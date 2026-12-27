import { describe, it, expect } from "vitest";
import { createRt, rtApply, rtStep, RT } from "../public/rt.js";
import { waveList, waveSelState, waveCenter } from "../public/wave-bar.js";

describe("wave symbols", () => {
  it("records a wave per spawn and lists living units newest first", () => {
    const b: any = createRt(7, { houses: false });
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 }); rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    for (let i = 0; i < RT.ticks * 41; i++) rtStep(b);
    const L = waveList(b, 0);
    expect(L.length).toBeGreaterThanOrEqual(2);
    expect(L[0].t).toBeGreaterThan(L[1].t);
    expect(L[0].ids.length).toBe(2);
    expect(L[0].alive).toBeLessThanOrEqual(L[0].total);
  }, 60000);
  it("health drops with losses and selection state works", () => {
    const b: any = createRt(7, { houses: false });
    rtApply(b, 0, { type: "queue", key: "ak", d: 1 }); rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
    for (let i = 0; i < RT.ticks * 21; i++) rtStep(b);
    const w = waveList(b, 0)[0];
    const u = b.units.find((x: any) => x.id === w.ids[0]);
    u.dead = true;
    const w2 = waveList(b, 0)[0];
    expect(w2.alive).toBeLessThan(w.total);
    expect(w2.total).toBe(w.total);
    expect(waveSelState(w2, new Set())).toBe(0);
    expect(waveSelState(w2, new Set(w2.ids))).toBe(2);
  }, 60000);
  it("the camera goes to the thickest crowd of the wave, not to the empty middle between two groups", () => {
    const w: any = { ids: [1, 2, 3] };
    const us: any[] = [{ id: 1, x: 100, y: 10 }, { id: 2, x: 300, y: 30 }, { id: 3, x: 900, y: 900, dead: true }];
    expect(waveCenter(us, w)).toMatchObject({ x: 200, y: 20 });
    expect(waveCenter([...us, { id: 4, x: 6000, y: 20 }], { ids: [1, 2, 4] })).toMatchObject({ x: 200, y: 20 });
    expect(waveCenter([], w)).toBeNull();
  });
});
