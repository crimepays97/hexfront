// Bene 18.12.2026: small-calibre bullets in an unarmoured body make the flesh sound (`sm` on the hit event).
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

const hits = (tt: string) => {
  const b: any = createRt(5, { factions: ["aegis", "aegis"], houses: false, city: false });
  b.units = [];
  const a = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 0, x: 3000, y: 2500 }, 0); a.s = 0;
  const f = simUnit(b, { id: b.nid++, t: tt, w: tt === "sol" ? "ak" : undefined, team: 1, x: 3300, y: 2500 }, 0); f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
  b.units.push(a, f);
  const all: any[] = [];
  for (let i = 0; i < 240; i++) { const ev: any[] = []; rtStep(b, ev); all.push(...ev.filter((e) => e.k === "hit")); }
  return all;
};
describe("bullet hit sound flag", () => {
  it("infantry hit by rifle bullets: sm on the hit events", () => {
    const h = hits("sol");
    expect(h.length).toBeGreaterThan(3);
    expect(h.every((e) => e.sm === 1)).toBe(true);
  });
  it("an armoured vehicle gets none", () => {
    const h = hits("kol");
    expect(h.filter((e) => e.sm).length).toBe(0);
  });
});
