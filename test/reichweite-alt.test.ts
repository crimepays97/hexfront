import { describe, expect, it } from "vitest";
import { cardStats } from "../public/card-tip.js";
import { WIKI_CARDS } from "../public/rt-cards.js";
import { symbolStats } from "../public/research-view.js";
import { nodeOf, whOf } from "../public/research-tree.js";
import { mapFight, newMap, reachOf } from "../public/map-data.js";
import { createRt } from "../public/rt.js";
import { BTR, NAR, RANGE_ALT, rangeUp, SHOT_ALT, SNIPERS, reaches, simUnit, statsFor, stepBattle, TANKS, UNITS, WEAPONS } from "../public/sim.js";

// New Classic: every unit reaches 250 farther (Bene, 30.12.2026); emplacements and the other modes stay as they were.
const range = (k: string, spot?: number) => (cardStats(k, spot ? { spot } : {}) as any).range;
const match = (alt: boolean) => { const b = createRt(5, alt ? { probe: true, alt: true, factions: ["krasny", "cartel"] } as any : { factions: ["krasny", "cartel"] } as any) as any; b.units = []; return b; };

describe("+250 range in the new Classic", () => {
  it("on every card but the machete and the unarmed", () => {
    expect(RANGE_ALT.add).toBe(250);
    const same = WIKI_CARDS.filter((k: string) => range(k, 1) === range(k));
    expect([...same].sort()).toEqual(["bik", "bmb", "rad", "spw"]);
    for (const k of WIKI_CARDS) if (!same.includes(k)) expect(range(k, 1), k).toBe(range(k) + (TANKS.has(k) ? 1000 : ["bab", "dar"].includes(k) ? 1250 : UNITS[k]?.air ? 750 : SNIPERS.has(k) ? 1250 : k === "uzi" ? 400 : WEAPONS[k] || k === "rek" ? 500 : 250));
    for (const k of ["mg", "pak", "mor"]) { expect(range(k, 1), k).toBe(range(k) + 500); for (const lv of [2, 3]) expect((cardStats(k, { spot: 1 }, undefined, lv) as any).range, k + lv).toBe((cardStats(k, {}, undefined, lv) as any).range + 500); expect(reaches(k)).toBe(false); }
  });
  it("the unit on the field has it, elsewhere not", () => {
    for (const alt of [true, false]) { const b = match(alt), u = simUnit(b, { id: 1, t: "sol", w: "ak", team: 0, x: 3000, y: 900 } as any, 0); expect(statsFor(b, u).r).toBe(alt ? 1250 : 750); expect(rangeUp(b, u)).toBe(alt ? 500 : 0); }
  });
  it("bullets 2.5 times as fast, tank shells and snipers more, grenades twice, artillery, the PaK's rocket and other modes as before", () => {
    const speed = (alt: boolean, t: string, w?: string) => { const b = createRt(5, { ...(alt ? { probe: true, alt: true } : {}), factions: ["krasny", "cartel"], city: false, houses: false } as any) as any, at = (id: number, team: number, x: number, k: string, g?: string) => simUnit(b, { id, t: k, w: g, team, x, y: 300 } as any, 0); const e = at(2, 1, 2500, "kol"); e.hp = e.mh = 1e6; b.units = [at(1, 0, 2000, t, w), e]; for (let i = 0; i < 300; i++) { stepBattle(b, []); const s = b.bullets.find((q: any) => q.src === 1); if (s) return Math.round(Math.hypot(s.vx, s.vy)); } return 0; };
    expect(SHOT_ALT.tank).toBe(1.5);
    for (const t of TANKS) if (t !== "lob") { const was = speed(false, t); expect(was, t).toBeGreaterThan(0); expect(speed(true, t) / was, t).toBeCloseTo(3.75, 2); }
    for (const w of SNIPERS) expect(speed(true, "sol", w) / speed(false, "sol", w), w).toBeCloseTo(3.125, 2);
    expect(speed(true, "btr") / speed(false, "btr")).toBeCloseTo(2.5, 2); expect(speed(true, "sol", "ak") / speed(false, "sol", "ak")).toBeCloseTo(2.5, 2); expect(speed(true, "pak")).toBe(speed(false, "pak"));
    const pace = (alt: boolean, t: string, w?: string) => { const b = match(alt), at = (id: number, team: number, x: number, k: string, g?: string) => simUnit(b, { id, t: k, w: g, team, x, y: 300 } as any, 0), e = at(2, 1, t === "mor" ? 2900 : 2600, "kol"); e.hp = e.mh = 1e6; b.units = [at(1, 0, 2000, t, w), e]; for (let i = 0; i < 900; i++) { stepBattle(b, []); const s = [...b.nades, ...b.shells].find((q: any) => q.src === 1); if (s) return Math.hypot(s.x1 - s.x0, s.y1 - s.y0) / s.T; } return 0; };
    for (const [t, w] of [["sol", "gl"], ["mor"]] as const) { const was = pace(false, t, w); expect(was, t).toBeGreaterThan(0); const r = pace(true, t, w) / was; if (t === "mor") expect(r, t).toBeCloseTo(1, 1); else { expect(r, t).toBeGreaterThan(1.9); expect(r, t).toBeLessThan(2.3); } }
  });
  it("the map editor has the same ranges, the mode Operation not", () => {
    const map = { ...newMap(), units: ["ak", "zar", "bab", "dro", "mg"].map((k, i) => ({ k, team: 0, x: 1000, y: 500 + 300 * i })) }, r = (far: boolean) => { const f = mapFight(map, 1, far); return map.units.map((q) => reachOf(f, q.k, 0)!.r); };
    expect(r(true)).toEqual([1250, 2000, 2800, 1750, 1400]); expect(r(false)).toEqual([750, 1000, 1550, 1000, 900]);
  });
  it("the ambulance heals that much farther", () => {
    for (const [alt, healed] of [[true, true], [false, false]] as const) {
      const b = match(alt), at = (id: number, t: string, x: number) => simUnit(b, { id, t, w: t === "sol" ? "ak" : undefined, team: 0, x, y: 900 } as any, 0);
      const m = at(1, "med", 2000), u = at(2, "sol", 2000 + UNITS.med.r + 150); u.hp = 20; b.units = [m, u]; for (let i = 0; i < 20; i++) stepBattle(b, []);
      expect(u.hp > 20, String(alt)).toBe(healed);
    }
  });
  it("side guns are on the card, research texts name the ranges of the mode", () => {
    expect([BTR.side.r, NAR.r]).toEqual([700, 650]);
    for (const [k, f, unit] of [["lazarett", "aegis"], ["killer", "cartel"], ["schule", "freedom", "rsn"]] as const) for (const spot of [undefined, 1]) {
      const row = symbolStats(k, unit as any, "de", spot as any).find((r: any) => r[0] === "range")!;
      expect(whOf(nodeOf(k, f), 0, spot), k).toContain(`${row[2].toLocaleString("de-DE")} → ${row[3].toLocaleString("de-DE")}`);
    }
  });
});
