import { describe, expect, it } from "vitest";
import { createRt } from "../public/rt.js";
import { SHOT_ALT, SNIPERS, simUnit, stepBattle, TANKS } from "../public/sim.js";

// New Classic: its bullets and grenades fly faster than in the other modes (30.12.2026). The extra ranges of that day are gone again (31.12.2026).
const match = (alt: boolean) => { const b = createRt(5, alt ? { probe: true, alt: true, factions: ["krasny", "cartel"] } as any : { factions: ["krasny", "cartel"] } as any) as any; b.units = []; b.clear = true; /* these tests are about reach and speed, not about what the fog hides */ return b; };

describe("shot speed in the new Classic", () => {
  it("bullets 2.5 times as fast, tank shells and snipers more, grenades twice, artillery, the PaK's rocket and other modes as before", () => {
    const speed = (alt: boolean, t: string, w?: string) => { const b = createRt(5, { ...(alt ? { probe: true, alt: true } : {}), factions: ["krasny", "cartel"], city: false, houses: false } as any) as any, at = (id: number, team: number, x: number, k: string, g?: string) => simUnit(b, { id, t: k, w: g, team, x, y: 300 } as any, 0); const e = at(2, 1, 2500, "kol"); e.hp = e.mh = 1e6; b.units = [at(1, 0, 2000, t, w), e]; for (let i = 0; i < 300; i++) { stepBattle(b, []); const s = b.bullets.find((q: any) => q.src === 1); if (s) return Math.round(Math.hypot(s.vx, s.vy)); } return 0; };
    expect(SHOT_ALT.tank).toBe(1.5);
    for (const t of TANKS) if (t !== "lob") { const was = speed(false, t); expect(was, t).toBeGreaterThan(0); expect(speed(true, t) / was, t).toBeCloseTo(3.75, 2); }
    for (const w of SNIPERS) expect(speed(true, "sol", w) / speed(false, "sol", w), w).toBeCloseTo(3.125, 2);
    expect(speed(true, "btr") / speed(false, "btr")).toBeCloseTo(2.5, 2); expect(speed(true, "sol", "ak") / speed(false, "sol", "ak")).toBeCloseTo(2.5, 2); expect(speed(true, "pak")).toBe(speed(false, "pak"));
    const pace = (alt: boolean, t: string, w?: string) => { const b = match(alt), at = (id: number, team: number, x: number, k: string, g?: string) => simUnit(b, { id, t: k, w: g, team, x, y: 300 } as any, 0), e = at(2, 1, t === "mor" ? 2900 : 2600, "kol"); e.hp = e.mh = 1e6; b.units = [at(1, 0, 2000, t, w), e]; for (let i = 0; i < 900; i++) { stepBattle(b, []); const s = [...b.nades, ...b.shells].find((q: any) => q.src === 1); if (s) return Math.hypot(s.x1 - s.x0, s.y1 - s.y0) / s.T; } return 0; };
    for (const [t, w] of [["sol", "gl"], ["mor"]] as const) { const was = pace(false, t, w); expect(was, t).toBeGreaterThan(0); const r = pace(true, t, w) / was; if (t === "mor") expect(r, t).toBeCloseTo(1, 1); else { expect(r, t).toBeGreaterThan(1.9); expect(r, t).toBeLessThan(2.3); } }
  });
});
