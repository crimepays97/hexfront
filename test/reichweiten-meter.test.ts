// The new Classic (Bene 01.01.2027): ranges in metres unit by unit, no ghost fights in the fog, the great radio tower's circle, the recruits' name.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { RANGE_ALT, SEE_ALT, UNITS, WEAPONS, rangeUp, revealRadius, simUnit, statsFor } from "../public/sim.js";
// @ts-ignore
import { cardStats, cardTip } from "../public/card-tip.js";
// @ts-ignore
import { POST, postEyes, towerSight } from "../public/outpost.js";
// @ts-ignore
import { TAC } from "../public/tactics.js";
// @ts-ignore
import { FORT_CARDS, UNIT_CARDS, unitName } from "../public/rt-cards.js";

const match = () => { const b = createRt(7, { factions: ["aegis", "krasny"], alt: true, probe: true } as any) as any; b.units = []; b.oil = [1e7, 1e7]; return b; };
const put = (b: any, k: string, team: number, x: number, y: number, tac = 0) => { const u = simUnit(b, { id: b.nid++, ...(WEAPONS[k] ? { t: "sol", w: k } : { t: k }), team, x, y } as any, 0) as any; u.card = k; u.tac = tac; b.units.push(u); return u; };
const steps = (b: any, n: number) => { for (let i = 0; i < n; i++) rtStep(b, []); };

describe("ranges in metres", () => {
  it("every card shoots as far as the table says, only in the new Classic", () => {
    for (const [k, m] of Object.entries(RANGE_ALT) as [string, number][]) {
      expect(cardStats(k, { spot: 0.2 }).range / 34, k).toBeCloseTo(m, 5);
      expect(cardStats(k, {}).range, k).toBe(k === "rek" ? 700 : (WEAPONS[k] ?? UNITS[k]).r);
    }
    expect(RANGE_ALT).toMatchObject({ ak: 30, rek: 30, snp: 100, rsn: 90, jav: 35, kol: 50, vol: 200, bik: 10, mor: 120, mg: 50, pak: 60, flak: 60 });
    for (const k of Object.keys(RANGE_ALT)) expect([...UNIT_CARDS, ...FORT_CARDS, "bos"], k).toContain(k);
  });
  it("a unit on the field has it too, research and the levels of an emplacement come on top, and the card says metres", () => {
    const b = match(); expect(statsFor(b, put(b, "ak", 0, 3000, 3000)).r).toBe(30 * 34);
    const at = (n: number) => cardStats("mg", { spot: 0.2 }, undefined, n).range; expect([at(1), at(2), at(3)]).toEqual([1700, 1800, 1875]);
    expect(cardStats("rsn", { spot: 0.2, schule: 1 }).range).toBe(3060 + 100);
    expect(cardTip("kol", "de", { spot: 0.2 }, "aegis")).toContain("50 m");
  });
});

describe("no ghost fights", () => {
  it("who fires straight sees at least as far as he shoots, in the town too", () => {
    const b = match();
    for (const k of Object.keys(RANGE_ALT)) { const d = WEAPONS[k] ?? UNITS[k]; if (!d || d.look || d.min || d.rockets || d.support) continue; const u = put(b, k, 0, b.w / 2, 3000); expect(0.8 * revealRadius(u, b.city, Infinity, true), k).toBeGreaterThan(statsFor(b, u).r); }
  });
  it("two enemies on both sides of the great radio tower see each other through the lattice and fight, whatever their strategy", () => {
    const z = match().posts.find((q: any) => q.kind === "tower");
    for (const tac of [0, TAC.GUARD, TAC.TAKE]) for (const a of [0, 0.8, 1.6, 2.4]) {
      const b = match(), p = put(b, "ak", 0, z.x + Math.cos(a) * 190, z.y + Math.sin(a) * 190, tac), q = put(b, "flame", 1, z.x - Math.cos(a) * 190, z.y - Math.sin(a) * 190, tac), h = p.hp + q.hp;
      steps(b, 240); expect(p.hp + q.hp, `strategy ${tac}, angle ${a}`).toBeLessThan(h);
    }
  });
  it("a man still cannot walk through the tower", () => {
    const b = match(), z = b.posts.find((q: any) => q.kind === "tower"), u = put(b, "ak", 0, z.x, z.y);
    steps(b, 2); expect(Math.max(Math.abs(u.x - z.x), Math.abs(u.y - z.y))).toBeGreaterThan(100);
  });
  it("whoever fires is known for three seconds, artillery is not; nobody vanishes at once", () => {
    const b = match(), x = b.w - 2500, s = put(b, "snk", 1, x, 3000), m = put(b, "mor", 1, x, 3600); // far from every eye of side 0
    steps(b, 1); expect([s.hid, m.hid]).toEqual([true, true]);
    s.fa = m.fa = b.tick; steps(b, 1); expect([s.hid, m.hid]).toEqual([false, true]);
    steps(b, SEE_ALT.shot + SEE_ALT.keep - 10); expect(s.hid).toBe(false); steps(b, 20); expect(s.hid).toBe(true);
  });
});

describe("the great radio tower", () => {
  it("opens four fifths of the field to its holder; fog stays in front of the enemy base", () => {
    const b = match(), z = b.posts.find((q: any) => q.kind === "tower"); expect(postEyes(b, 0)).toEqual([]);
    for (const side of [0, 1]) {
      z.own = side; const [e] = postEyes(b, side); expect(e.r).toBe(towerSight(b, side, z)); let open = 0, n = 0;
      for (let x = 50; x < b.w; x += 100) for (let y = 50; y < b.ch; y += 100) { n++; if ((x - b.w / 2) * (side ? -1 : 1) + b.fogD <= 80 || Math.hypot(x - e.x, y - e.y) <= e.r) open++; }
      expect(open / n).toBeGreaterThan(POST.towerShare - 0.02); expect(open / n).toBeLessThan(POST.towerShare + 0.03);
      expect(Math.hypot((side ? 1500 : b.w - 1500) - e.x, 3000 - e.y)).toBeGreaterThan(e.r); // the enemy base
    }
  });
  it("uncovers an enemy behind the houses in its circle, but nobody at his base", () => {
    const b = match(), z = b.posts.find((q: any) => q.kind === "tower"), near = put(b, "ak", 1, z.x + 4000, 1000, TAC.HOLD), far = put(b, "ak", 1, b.w - 1500, 3000, TAC.HOLD);
    steps(b, 1); expect([near.hid, far.hid]).toEqual([true, true]); z.own = 0; steps(b, 1); expect([near.hid, far.hid]).toEqual([false, true]);
  });
});

it("a recruit one clicks is called Rekruten, the assault trooper keeps his name", () => {
  expect(unitName({ t: "sol", w: "ak", card: "rek" }, "de")).toBe("Rekruten"); expect(unitName({ t: "sol", w: "ak", card: "rek" }, "en")).toBe("Recruits");
  expect(unitName({ t: "sol", w: "ak", card: "ak" }, "de").replace(/\u00ad/g, "")).toBe("Sturmsoldat");
});
