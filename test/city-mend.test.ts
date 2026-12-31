// A house fell: the path fields are mended round the gap (city.js navMended, houseMended) and must hold exactly the numbers of a search from scratch.
import { describe, expect, it } from "vitest";
// @ts-ignore
import * as rt from "../public/rt.js";
// @ts-ignore
import * as city from "../public/city.js";

/** Asks for every field of the town and for the fields to `houses` (the classes of men, vehicles and the Mastodon, both sides, and one long drive). */
function ask(b: any, houses: number[]) {
  for (let cls = 0; cls < 3; cls++) for (let team = 0; team < 2; team++) {
    city.cityWay(b, { team, x: b.w / 2, y: b.ch / 2, t: "sol" }, cls);
    for (const k of houses) { const bb = b.hz.bb[k]; city.cityHouseWay(b, { team, x: bb[0] - 400, y: bb[2] - 300, t: "sol" }, cls, k); }
  }
  city.cityHouseWay(b, { team: 0, x: 900, y: b.ch / 2, t: "bsv" }, 1, houses[0], true);
}
const same = (a: any, c: any) => a.length === c.length && a.every((v: number, i: number) => v === c[i]);

describe("path fields after the fall of a house", () => {
  it("mended fields equal the fields found anew, fall after fall", () => {
    const mk = () => rt.createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] });
    const a = mk(); let s = 99; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const houses = Array.from({ length: 14 }, () => Math.floor(rnd() * a.hz.ids.length));
    ask(a, houses);
    const fell: number[] = []; let fields = 0;
    for (let round = 0; round < 6; round++) {
      const n = round === 3 ? 3 : 1; // once three houses in one go
      for (let i = 0; i < n; i++) {
        const alive = a.city.map((c: any, idx: number) => idx).filter((idx: number) => !a.city[idx].dead && a.city[idx].hp !== Infinity);
        const idx = round === 1 ? a.hz.mem[houses[0]][0] : alive[Math.floor(rnd() * alive.length)]; // once a building of a house that is walked to
        if (a.city[idx].dead) continue;
        fell.push(idx); const c = a.city[idx]; city.cityBlast(a, c.x, c.y, 1, 1e12, []); expect(c.dead).toBe(true);
      }
      ask(a, houses); // mended
      const z = mk(); for (const idx of fell) { const c = z.city[idx]; if (!c.dead) city.cityBlast(z, c.x, c.y, 1, 1e12, []); }
      expect(z.city.map((c: any) => !!c.dead)).toEqual(a.city.map((c: any) => !!c.dead));
      ask(z, houses); // from scratch
      const fa = city.fieldsOf(a), fz = city.fieldsOf(z);
      for (let cls = 0; cls < 3; cls++) for (let team = 0; team < 2; team++) {
        const x = fa.nav.f[cls][team], y = fz.nav.f[cls][team];
        expect(same(x.blocked, y.blocked)).toBe(true); expect(same(x.dist, y.dist)).toBe(true); fields++;
      }
      for (const [key, y] of fz.house.f) {
        const x = fa.house.f.get(key);
        if (!y) { expect(x ?? null).toBeNull(); continue; }
        expect(same(x.blocked, y.blocked)).toBe(true); expect(same(x.dist, y.dist)).toBe(true); fields++;
      }
    }
    expect(fell.length).toBeGreaterThanOrEqual(6); expect(fields).toBeGreaterThan(200);
  }, 120000);
});
