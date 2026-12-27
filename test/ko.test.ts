// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, strength } from "../public/rt.js";
import { KO, koLeft } from "../public/ko.js";
const match = (o = {}) => createRt(3, { factions: ["aegis", "krasny"], probe: true, alt: true, ...o });
const all = (b, t) => { b.hz.own.fill(t); };
describe("win by K.O. (Bene 27.12.2026)", () => {
  it("every house for more than 90 s wins and pays 1000 points of combat strength", () => {
    const b = match(); all(b, 1); rtAdvance(b, b.tick + 60);
    expect(koLeft(b)).toMatchObject({ team: 1 }); const from = b.ko.at;
    rtAdvance(b, from + KO.secs * 60); expect(b.over).toBe(false);
    rtAdvance(b, from + KO.secs * 60 + 5); expect(b.over).toBe(true); expect(b.winner).toBe(1); expect(koLeft(b)).toBe(null);
    const s = strength(b); expect(s.bonus).toEqual([0, KO.bonus]); expect(s.total[1]).toBeGreaterThanOrEqual(1000);
  });
  it("one house lost, even to nobody, stops the clock and it begins anew", () => {
    const b = match(); all(b, 0); rtAdvance(b, b.tick + 3000); expect(b.ko.team).toBe(0);
    b.hz.own[0] = -1; rtAdvance(b, b.tick + 60); expect(b.ko).toBe(null);
    all(b, 0); rtAdvance(b, b.tick + 60); expect(koLeft(b).secs).toBeGreaterThan(87);
  });
  it("holds only in the new Classic", () => { const b = createRt(3, { factions: ["aegis", "krasny"] }); if (b.hz?.ids.length) { all(b, 0); rtAdvance(b, b.tick + 120); expect(b.ko ?? null).toBe(null); } });
});
