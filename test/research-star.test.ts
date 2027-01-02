// The research star of the new "Classic" (public/research-star.js): eight strands of three stages, a commander point each, no money.
import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, oilDemand, rate, rtAdvance, rtApply, rtEntry, rtPreview, rtStep, rtValid } from "../public/rt.js";
// @ts-ignore
import { hurt, simUnit, statsFor } from "../public/sim.js";
// @ts-ignore
import { commander, starInfo } from "../public/type-levels.js";
// @ts-ignore
import { STAR, STAR_KEYS } from "../public/research-star.js";
// @ts-ignore
import { botPlan } from "../public/rt-bot.js";
// @ts-ignore
import { XP } from "../public/xp.js";

const make = (factions = ["aegis", "aegis"]) => { const b: any = createRt(3, { factions, probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; b.research = b.research.map((r: any) => ({ ...r, tr: 4 })); b.cxp[0] = XP.steps.at(-1); return b; };
const buy = (b: any, p: 0 | 1, units: any) => { const n = b.units.length; expect(rtApply(b, p, { type: "deploy", units })).toBeNull(); rtAdvance(b, b.tick + 1, []); return b.units.slice(n); };
const star = (b: any, key: string, p: 0 | 1 = 0) => rtApply(b, p, { type: "star", key });
const full = (b: any, key: string, p: 0 | 1 = 0) => { for (let i = 0; i < 3; i++) expect(star(b, key, p)).toBeNull(); };
/** What one hit of `dm` takes off a fresh copy of the target. */
const hit = (b: any, o: any, src: any, dm = 100) => { o.hp = o.mh; hurt(b, o, dm, src); return o.mh - o.hp; };

describe("research star of the new Classic", () => {
  it("has eight strands of three stages with the planned values", () => {
    expect(Object.fromEntries(STAR.list.map((s: any) => [s.key, s.values]))).toEqual({ dmg: [0.08, 0.16, 0.25], hp: [0.1, 0.2, 0.3], arm: [2, 4, 6], pen: [4, 8, 12], rng: [2, 4, 6], spd: [1, 2, 3], oil: [0.15, 0.3, 0.45], inc: [400, 800, 1500] });
    expect(STAR.list.every((s: any) => s.de && s.en)).toBe(true);
  });

  it("a stage costs one point and no money; three stages, then the strand is full", () => {
    const b = make(), money = b.money[0], points = commander(b, 0).points;
    expect(points).toBe(12);
    full(b, "dmg");
    expect([b.money[0], commander(b, 0).points, b.research[0].st]).toEqual([money, points - 3, { dmg: 3 }]);
    expect(star(b, "dmg")).toBe("bad");
    expect(star(b, "nonsense")).toBe("bad");
    expect(starInfo(b, 0).strands[0]).toMatchObject({ key: "dmg", stage: 3, value: 0.25, next: null, top: true, ready: false });
    b.money[0] = 0; expect(star(b, "hp")).toBeNull(); // no money needed
  });

  it("needs a free point and takes at most four different strands, which can all be filled", () => {
    const b = make(); b.cxp[0] = 0;
    expect(star(b, "dmg")).toBe("point");
    b.cxp[0] = XP.steps.at(-1);
    for (const k of ["dmg", "hp", "arm", "pen"]) expect(star(b, k)).toBeNull();
    expect(star(b, "rng")).toBe("strands");
    expect(starInfo(b, 0)).toMatchObject({ used: 4, max: 4, points: 8 });
    expect(starInfo(b, 0).strands.find((s: any) => s.key === "rng")).toMatchObject({ open: false, why: "strands", next: 2 });
    for (const k of ["dmg", "hp", "arm", "pen"]) for (let i = 0; i < 2; i++) expect(star(b, k)).toBeNull();
    expect(commander(b, 0).points).toBe(0);
  });

  it("shares the points with the unit levels", () => {
    const b = make(); b.cxp[0] = XP.steps[1];
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBeNull();
    expect(star(b, "dmg")).toBe("point");
    const c = make(); c.cxp[0] = XP.steps[1];
    expect(star(c, "dmg")).toBeNull();
    expect(rtApply(c, 0, { type: "lvup", key: "ak" })).toBe("point");
  });

  it("damage: +8 / +16 / +25 % on the hits of own units, not of emplacements", () => {
    const b = make(), [ak] = buy(b, 0, { ak: 1 }), [foe] = buy(b, 1, { ak: 1 });
    const mg = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 500, y: 500 }, 0); b.units.push(mg);
    rtStep(b, []);
    const base = hit(b, foe, ak.id);
    for (const v of [1.08, 1.16, 1.25]) { expect(star(b, "dmg")).toBeNull(); expect(hit(b, foe, ak.id)).toBeCloseTo(base * v); }
    expect(hit(b, foe, mg.id)).toBeCloseTo(base);
    expect(hit(b, foe, "strike0")).toBeCloseTo(base);
  });

  it("health: +10 / +20 / +30 % for units in the field and new ones", () => {
    const b = make(), [u] = buy(b, 0, { ak: 1 }), mh = u.mh;
    const mg = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 500, y: 500 }, 0); b.units.push(mg); const mgh = mg.mh;
    for (const v of [1.1, 1.2, 1.3]) { expect(star(b, "hp")).toBeNull(); rtStep(b, []); expect(u.mh).toBeCloseTo(mh * v); }
    const [n] = buy(b, 0, { ak: 1 }); rtStep(b, []);
    expect(n.mh).toBeCloseTo(mh * 1.3); expect(n.hp).toBeCloseTo(n.mh);
    expect(mg.mh).toBe(mgh);
  });

  it("armor: 2 / 4 / 6 less per hit; penetration: 4 / 8 / 12 cancels armor", () => {
    const b = make(), [u] = buy(b, 0, { ak: 1 }), [foe] = buy(b, 1, { ak: 1 });
    for (const v of [2, 4, 6]) { expect(star(b, "arm")).toBeNull(); expect(hit(b, u, foe.id)).toBeCloseTo(100 - v); }
    b.cxp[1] = XP.steps.at(-1);
    for (const v of [4, 8, 12]) { expect(star(b, "pen", 1)).toBeNull(); expect(hit(b, u, foe.id)).toBeCloseTo(100 - Math.max(0, 6 - v)); }
  });

  it("range: +2 / +4 / +6 m; speed: +1 / +2 / +3 km/h", () => {
    const b = make(), [u] = buy(b, 0, { ak: 1 }), { r, s } = statsFor(b, u);
    for (const v of [2, 4, 6]) { expect(star(b, "rng")).toBeNull(); expect(statsFor(b, u).r).toBeCloseTo(r + v * 34); }
    for (const v of [1, 2, 3]) { expect(star(b, "spd")).toBeNull(); expect(statsFor(b, u).s).toBeCloseTo(s + (v * 34) / 3.6); }
    expect(statsFor(b, u)).toBe(statsFor(b, u)); // cached: no new object per call
  });

  it("oil use: -15 / -30 / -45 %", () => {
    const b = make(); buy(b, 0, { kol: 1 });
    const need = oilDemand(b, 0); expect(need).toBeGreaterThan(0);
    for (const v of [0.85, 0.7, 0.55]) { expect(star(b, "oil")).toBeNull(); expect(oilDemand(b, 0)).toBeCloseTo(need * v); }
  });

  it("income: +400 / +800 / +1,500 $ per second", () => {
    const b = make(), base = rate(b, 0), foe = rate(b, 1);
    for (const v of [400, 800, 1500]) { expect(star(b, "inc")).toBeNull(); expect(rate(b, 0)).toBeCloseTo(base + v); }
    expect(rate(b, 1)).toBe(foe);
  });

  it("is an order like any other: checked, stamped, previewed without touching the match, the same on both sides", () => {
    expect(rtValid({ type: "star", key: "dmg" })).toBe(true);
    expect(rtValid({ type: "star", key: "x" })).toBe(false);
    expect(rtEntry(10, 0, { type: "star", key: "dmg", extra: 1 } as any)).toEqual({ tick: 10, team: 0, a: { type: "star", key: "dmg" } });
    const b = make(), p = rtPreview(b, 0, [{ type: "star", key: "dmg" }]);
    expect(p.research[0].st).toEqual({ dmg: 1 }); expect(b.research[0].st).toBeUndefined();
    const play = () => { const m = make(); m.log = STAR_KEYS.slice(0, 5).map((key: string, i: number) => rtEntry(5 + i, 0, { type: "star", key })); m.log.push(rtEntry(20, 0, { type: "deploy", units: { ak: 3, kol: 1 } })); rtAdvance(m, 1500); return JSON.stringify([m.money, m.oil, m.research, m.units.map((u: any) => [u.id, u.x, u.y, u.hp])]); };
    expect(play()).toBe(play());
  });

  it("replaces research in the Classic: the order is refused, Narco-Junta is not needed", () => {
    const b = make(["cartel", "aegis"]);
    for (const key of ["junta", "diy", "radio"]) expect(rtApply(b, 0, { type: "research", key })).toBe("bad");
    expect(b.study[0]).toEqual({});
    expect(rtApply(b, 0, { type: "deploy", units: { shm: 1 } })).toBeNull();
  });

  it("leaves the other modes as they were", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] }); b.money = [1e8, 1e8];
    expect(star(b, "dmg")).toBe("bad");
    expect(b.research[0]?.st).toBeUndefined();
    expect(rtApply(b, 0, { type: "research", key: "diy" })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "shm", d: 1 })).toBe("junta");
  });

  it("the bot spends its points on the star and never orders research in the Classic", () => {
    const b = make(["krasny", "aegis"]), memo = {};
    let stars = 0;
    for (let i = 0; i < 12; i++) for (const a of (botPlan as any)(b, 0, () => 0.5, "hard", memo)) { expect(a.type).not.toBe("research"); if (a.type === "star") { expect(rtApply(b, 0, a)).toBeNull(); stars++; } }
    expect(stars).toBe(12);
    expect(b.research[0].st).toEqual({ dmg: 3, hp: 3, inc: 3, arm: 3 });
  });
});
