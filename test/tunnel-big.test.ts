// The Rebels' large tunnel exit (Ben 17.12.2026): 500.000, up to three per side (Ben 18.12.2026), one of them chosen as the spawn point, up to the own edge of the town but behind own units, once built the spawn point, 1000 HP, can be shot.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, RT, fortZoneFor, spawnExit } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS } from "../public/sim.js";
// @ts-ignore
import { cityBox } from "../public/city.js";
// @ts-ignore
import { FORT_CARDS, fortOpen, cardPrice } from "../public/rt-cards.js";

const world = (city = false) => { const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city }); b.units = []; b.money = [9e8, 9e8]; b.chips = [1e6, 1e6]; b.scrap = [1e6, 1e6]; b.oil = [9999, 9999]; return b; };
const put = (b: any, w: string, team: number, x: number, y: number) => { const u: any = simUnit(b, { id: b.nid++, t: "sol", w, team, x, y }, 0); u.born = b.tick; u.cd = 999; b.units.push(u); return u; };
const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));

describe("Large tunnel exit", () => {
  it("is the Rebels' alone, costs 500.000, has 1000 HP, and up to three stand per side", () => {
    expect(FORT_CARDS).toContain("tex");
    expect(fortOpen("tex", "freedom")).toBe(true);
    expect(fortOpen("tex", "aegis")).toBe(false);
    expect(cardPrice("tex")).toBe(500_000);
    expect(UNITS.tex.hp).toBe(1000);
    const b = world(); put(b, "ak", 0, 1500, 2500);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: 900, y: 2500 })).toBeNull();
    expect(m - b.money[0]).toBe(500_000);
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: 1000, y: 2000 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: 1000, y: 3000 })).toBeNull();
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: 1000, y: 4000 })).toBe("kind"); // the fourth
    const c = world("aegis" as any); c.factions = ["aegis", "aegis"]; put(c, "ak", 0, 1500, 2500);
    expect(rtApply(c, 0, { type: "fort", key: "tex", x: 900, y: 2500 })).toBe("faction");
  });
  it("goes only behind the own units and no further than the own edge of the town", () => {
    const b = world(true); const edge = cityBox(b.city).x0;
    put(b, "ak", 0, edge + 1500, 2500); // the foremost own unit lies deep in the town
    const z = fortZoneFor(b, 0, "tex");
    expect(z[1]).toBeCloseTo(edge, 5);
    expect(fortZoneFor(b, 0, "mg")[1]).toBeGreaterThan(edge); // other emplacements may go as far as the unit
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: edge + 200, y: 2500 })).toBe("half");
    expect(rtApply(b, 0, { type: "fort", key: "tex", x: edge - 200, y: 2500 })).toBeNull();
    const w = world(); put(w, "ak", 0, 1500, 2500);
    expect(rtApply(w, 0, { type: "fort", key: "tex", x: 2000, y: 2500 })).toBe("half"); // ahead of the unit
  });
  it("becomes the spawn point after 5 s of building and the base again when it falls", () => {
    const b = world(); put(b, "ak", 0, 3000, 2500);
    rtApply(b, 0, { type: "fort", key: "tex", x: 2000, y: 1500 });
    const tex = b.units.find((u: any) => u.t === "tex");
    rtApply(b, 0, { type: "queue", key: "gue", d: 1 });
    run(b, 1.1 * 20); // the next tick comes while it is still being built: the barracks
    const first = b.units.filter((u: any) => u.card === "gue");
    expect(first.length).toBeGreaterThan(0);
    expect(Math.abs(first[0].x - 2000)).toBeGreaterThan(300);
    b.units = b.units.filter((u: any) => u.card !== "gue");
    tex.cons = 0; // finished
    run(b, 21);
    const sp = b.units.filter((u: any) => u.card === "gue");
    expect(sp.length).toBeGreaterThan(0);
    expect(Math.abs(sp[0].x - 2000)).toBeLessThan(RT.rowSize * 100);
    expect(Math.abs(sp[0].y - 1500)).toBeLessThan(400);
    b.units = b.units.filter((u: any) => u.card !== "gue");
    tex.hp = 0; tex.dead = true; // shot down
    run(b, 21);
    const back = b.units.filter((u: any) => u.card === "gue");
    expect(back.length).toBeGreaterThan(0);
    expect(back[0].x).toBeLessThan(1000);
  });
});

describe("Large tunnel exit: choosing the spawn point (Ben 18.12.2026)", () => {
  const two = () => {
    const b = world(); put(b, "ak", 0, 3000, 2500);
    rtApply(b, 0, { type: "fort", key: "tex", x: 2000, y: 1000 });
    rtApply(b, 0, { type: "fort", key: "tex", x: 2000, y: 4000 });
    const [a, c] = b.units.filter((u: any) => u.t === "tex"); a.cons = 0; c.cons = 0;
    return { b, a, c };
  };
  it("spawns at the first finished exit until another is chosen", () => {
    const { b, a, c } = two();
    expect(spawnExit(b, 0)).toBe(a);
    expect(rtApply(b, 0, { type: "exitsel", id: c.id })).toBeNull();
    expect(spawnExit(b, 0)).toBe(c);
    expect(spawnExit(b, 1)).toBeNull();
  });
  it("refuses an unfinished, foreign or wrong unit, and falls back when the chosen one falls", () => {
    const { b, a, c } = two();
    const d: any = simUnit(b, { id: b.nid++, t: "tex", team: 0, x: 2000, y: 2500 }, 0); d.cons = 5; b.units.push(d);
    expect(rtApply(b, 0, { type: "exitsel", id: d.id })).toBe("bad");
    expect(rtApply(b, 1, { type: "exitsel", id: a.id })).toBe("bad");
    expect(rtApply(b, 0, { type: "exitsel", id: b.units.find((u: any) => u.t === "sol").id })).toBe("bad");
    rtApply(b, 0, { type: "exitsel", id: c.id });
    c.hp = 0; c.dead = true;
    expect(spawnExit(b, 0)).toBe(a);
  });
});

describe("Large tunnel exit: back to the base (Ben 19.12.2026)", () => {
  it("id -1 chooses the base, an exit can be chosen again afterwards", () => {
    const b: any = createRt(5, { factions: ["freedom", "aegis"], houses: false, city: false });
    b.units = [];
    const a: any = simUnit(b, { id: b.nid++, t: "tex", team: 0, x: 1500, y: 2500 }, 0); b.units.push(a);
    expect(spawnExit(b, 0)).toBe(a);
    expect(rtApply(b, 0, { type: "exitsel", id: -1 })).toBeNull();
    expect(spawnExit(b, 0)).toBeNull();
    expect(b.exitSel[1]).toBeNull();
    expect(rtApply(b, 0, { type: "exitsel", id: a.id })).toBeNull();
    expect(spawnExit(b, 0)).toBe(a);
  });
});
