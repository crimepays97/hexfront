// Bene 19.12.2026: the shells of the Zar make their own impact sound (`zar` on the hit event); other tanks do not.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";

const hits = (t: string) => {
  const b: any = createRt(5, { factions: ["krasny", "aegis"], houses: false, city: false });
  b.units = [];
  const a = simUnit(b, { id: b.nid++, t, team: 0, x: 3000, y: 2500 }, 0); a.s = 0;
  const f = simUnit(b, { id: b.nid++, t: "kol", team: 1, x: 3500, y: 2500 }, 0); f.hp = f.mh = 1e7; f.cd = 1e9; f.s = 0;
  b.units.push(a, f);
  const all: any[] = [];
  for (let i = 0; i < 60 * 15; i++) { const ev: any[] = []; rtStep(b, ev); all.push(...ev.filter((e) => e.k === "hit" && e.big)); }
  return all;
};
describe("Zar shell impact flag", () => {
  it("the Zar's shells carry zar, the Kampfpanzer's do not", () => {
    const z = hits("zar"), k = hits("kol");
    expect(z.length).toBeGreaterThan(0);
    expect(z.every((e) => e.zar === true)).toBe(true);
    expect(k.length).toBeGreaterThan(0);
    expect(k.some((e) => e.zar)).toBe(false);
  });
});
