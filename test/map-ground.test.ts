import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLOCK, FULL, GP, GROUNDS, SPAN, blockOf, cleanGround, falloff, groundAt, groundStroke, pack, unpack } from "../public/map-ground.js";
import { cleanMap, mapFight, newMap } from "../public/map-data.js";

const share = (m: any, x: number, y: number, id: number) => groundAt(m, x, y).find((q: any) => q[0] === id)?.[1] ?? 0;
describe("painted ground of the map editor", () => {
  it("has at least 20 materials, each with name, photo and small picture", () => {
    expect(GROUNDS.length).toBeGreaterThanOrEqual(20); expect(GROUNDS.length).toBeLessThanOrEqual(63); expect(new Set(GROUNDS.map((g) => g.key)).size).toBe(GROUNDS.length);
    for (const g of GROUNDS) { expect(g.de && g.en, g.key).toBeTruthy(); for (const d of ["", "small/"]) expect(existsSync(`public/textures/ground/${d}${g.key}.webp`), d + g.key).toBe(true); }
  });
  it("a hard brush ends sharply, a soft one runs out", () => {
    const hard: any = newMap(2000, 2000), soft: any = newMap(2000, 2000); groundStroke(hard, 3, { radius: 300, hard: 1 }).to(1000, 1000); groundStroke(soft, 3, { radius: 300, hard: 0 }).to(1000, 1000);
    expect(share(hard, 1010, 1010, 3)).toBe(1); expect(share(hard, 1260, 1010, 3)).toBe(1); expect(share(hard, 1340, 1010, 3)).toBe(0);
    expect(share(soft, 1010, 1010, 3)).toBeGreaterThan(0.95); const mid = share(soft, 1160, 1010, 3); expect(mid).toBeGreaterThan(0.3); expect(mid).toBeLessThan(0.7); expect(share(soft, 1340, 1010, 3)).toBe(0);
    for (const h of [0, 0.5, 1]) { let last = 1; for (let d = 0; d < 400; d += 10) { const f = falloff(d, 300, h); expect(f).toBeLessThanOrEqual(last); last = f; } expect(last).toBe(0); }
  });
  it("going to and fro in one stroke does not harden the rim; strength limits it", () => {
    const m: any = newMap(2000, 2000), s = groundStroke(m, 1, { radius: 200, hard: 0, strength: 0.5 }); s.to(1000, 1000); const a = JSON.stringify(m.ground); for (let i = 0; i < 5; i++) s.to(1000, 1000);
    expect(JSON.stringify(m.ground)).toBe(a); expect(share(m, 1010, 1010, 1)).toBeCloseTo(0.5, 1);
  });
  it("a second material mixes with the first, erasing brings the sand back", () => {
    const m: any = newMap(2000, 2000); groundStroke(m, 1, { radius: 300 }).to(1000, 1000); groundStroke(m, 2, { radius: 300, strength: 0.5 }).to(1000, 1000);
    const q = groundAt(m, 1010, 1010); expect(q.map((e: any) => e[0])).toEqual([1, 2]); expect(q[0][1] + q[1][1]).toBeCloseTo(1, 1);
    groundStroke(m, 5, { radius: 300, strength: 0.6 }).to(1000, 1000); expect(groundAt(m, 1010, 1010).length).toBe(2); // two stay, the ground stays covered
    expect(groundAt(m, 1010, 1010).reduce((s: number, e: any) => s + e[1], 0)).toBeCloseTo(1, 1);
    groundStroke(m, 0, { radius: 600 }).to(1000, 1000); expect(m.ground).toBeUndefined();
  });
  it("a stroke is one line across blocks and stays on the map", () => {
    const m: any = newMap(4000, 2000), s = groundStroke(m, 4, { radius: 100 }); s.to(100, 1000); expect(s.to(3900, 1000)).toBe(true);
    for (let x = 50; x < 3950; x += 50) expect(share(m, x, 1000, 4), String(x)).toBe(1);
    for (const k of Object.keys(m.ground)) { expect(Math.floor(+k / 1000) * SPAN).toBeLessThan(4000); expect((+k % 1000) * SPAN).toBeLessThan(2000); }
  });
  it("survives saving, loading and a new size; broken paint falls away", () => {
    const m: any = newMap(4000, 2000); groundStroke(m, 7, { radius: 400, hard: 0.3 }).to(3000, 1000); const c: any = cleanMap(JSON.parse(JSON.stringify(m))); expect(c.ground).toEqual(m.ground);
    expect((cleanMap({ ...m, w: 2000 }) as any).ground).toBeUndefined(); expect("ground" in cleanMap(newMap())).toBe(false);
    const key = blockOf(1000, 1000), n = BLOCK * BLOCK, strange = new Uint8Array(4 * n); strange[0] = 63; strange[2 * n] = FULL; if (GROUNDS.length < 63) expect(cleanGround({ [key]: pack(strange) }, 4000, 2000)).toBeUndefined();
    for (const bad of ["", "A9", "?4096", "A99999", 5, null]) expect(cleanGround({ [key]: bad }, 4000, 2000)).toBeUndefined();
    const a = Uint8Array.from({ length: 4 * n }, (_, i) => (i * 7) % 64); expect(unpack(pack(a))).toEqual(a); expect(SPAN).toBe(BLOCK * GP);
  });
  it("is only a picture: the fight on the map is the same", () => {
    const m: any = { ...newMap(), units: [{ k: "ak", team: 0, x: 900, y: 900 }] }, p = structuredClone(m); groundStroke(p, 7, { radius: 900 }).to(1000, 1000); const s = (q: any) => { const f = mapFight(q, 3); const { $map, ...city } = f.b.city as any; return JSON.stringify([f.b.units, city]); }; expect(s(p)).toBe(s(m));
  });
});
