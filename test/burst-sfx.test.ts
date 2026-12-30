import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { burstFire, preloadGun } from "../public/autogun-sfx.js";
import { rockBack } from "../public/rock-back.js";
import { WEAPONS, UNITS } from "../public/sim.js";

describe("burst of the Elite soldier", () => {
  it("starts once per burst and soldier, at the shot that fits the number of rounds", async () => {
    const starts: number[][] = [];
    const node = () => ({ connect() {}, gain: { value: 0 }, playbackRate: { value: 1 }, start: (t: number, off = 0) => starts.push([t, off]) });
    const g = globalThis as any, old = g.fetch;
    g.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
    const ac: any = { createBufferSource: node, createGain: node, decodeAudioData: async () => ({ duration: 0.75 }) };
    preloadGun(ac, "eli"); await new Promise((r) => setTimeout(r, 20)); g.fetch = old;
    for (const [t, left, id] of [[1, 3, 7], [1.02, 3, 8], [1.1, 2, 7], [1.12, 2, 8], [1.2, 1, 7], [2.5, 4, 7], [2.6, 3, 7]]) expect(burstFire(ac, node(), t, 1, "eli", left, id)).toBe(true);
    expect(starts.map(([t, o]) => [t, +o.toFixed(2)])).toEqual([[1, 0.1], [1.02, 0.1], [2.5, 0]]);
  });
  it("has the shots in the recording exactly at the rate of the weapon", () => {
    const w = readFileSync("public/audio/eli-burst.wav"), at = w.indexOf("data") + 8, rate = w.readUInt32LE(24);
    const peak = (a: number, b: number) => { let m = 0; for (let i = Math.floor(a * rate); i < b * rate; i++) m = Math.max(m, Math.abs(w.readInt16LE(at + i * 2))); return m / 32768; };
    for (let i = 0; i < 4; i++) expect(peak(i * WEAPONS.eli.gap, i * WEAPONS.eli.gap + 0.02)).toBeGreaterThan(0.5);
  });
});

describe("Francotirador and Halcón (Bene 26.12.2026)", () => {
  it("is thrown back at once, furthest on the boom, and is still again before the next shot", () => {
    expect(rockBack(0)).toBe(0); expect(rockBack(0.1)).toBeCloseTo(1); expect(rockBack(1)).toBeLessThan(0); expect(rockBack(1.7)).toBe(0);
    for (let s = 0.1; s < 1.7; s += 0.005) expect(Math.abs(rockBack(s + 0.005) - rockBack(s))).toBeLessThan(0.05); // no jump on the way back
  });
  it("has the values of the Terra Magnum sniper except price, rate and damage", () => {
    const { c, make, d, cd, ...rest } = WEAPONS.fco, { c: c2, make: m2, d: d2, cd: cd2, ...snp } = WEAPONS.snp;
    expect([c, d, cd]).toEqual([250000, 180, 6]); expect(rest).toEqual(snp); expect(UNITS.hal.r).toBe(2720);
  });
});
