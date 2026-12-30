// Fog of war on the town: reach to the town edge, houses block the view, less sight in the town, explored ground lingers
import { describe, expect, it } from "vitest";
import { cityBox, fogReach, makeCity, townSight } from "../public/city.js";
import { buildFogGrid, fogGridAt, FOG_FADE, FOG_HOLD } from "../public/fog.js";
import { createRt, RT, rtStep } from "../public/rt.js";
import { FOG_SIGHT, gazeEye, revealRadius, SIGHT_BARE, SIGHT_MAX, simUnit, UNITS, WEAPONS } from "../public/sim.js";
import { RT as FOGGY } from "../public/rt.js";
FOGGY.fog = true; // these rules rest while the fog is out of the game (test/nebel-aus.test.ts)

const wall = (x: number, y: number) => ({ x, y, hw: 40, hh: 300 });
const clearAt = (g: any, x: number, y: number) => 1 - fogGridAt(g, x, y);

describe("fog reach and sight in the town", () => {
  const city = makeCity(RT.w, RT.h, RT.nestX);
  it("the fog reaches back over the middle up to the edge of the town; no town, no reach", () => {
    const box = cityBox(city);
    expect(fogReach(city, RT.w)).toBeCloseTo(RT.w / 2 - box.x0, 0);
    expect(fogReach(city, RT.w)).toBeGreaterThan(1000);
    expect(fogReach([], RT.w)).toBe(0);
  });
  it("units see a quarter less far deep in the town, fully on open ground", () => {
    const box = cityBox(city);
    expect(townSight(city, box.x0 - 50)).toBe(1);
    expect(townSight(city, RT.w / 2)).toBeCloseTo(0.75, 5);
    expect(townSight(city, box.x0 + 150)).toBeLessThan(1);
    expect(townSight(city, box.x0 + 150)).toBeGreaterThan(0.75);
  });
});

describe("fog grid", () => {
  it("a wall between a unit and a spot keeps the spot in the fog, the spot beside the wall is clear", () => {
    const city = [wall(1500, 1000)];
    const g = buildFogGrid(city, [[1000, 1000, 2000]], 11400, 5064);
    expect(clearAt(g, 1900, 1000)).toBeLessThan(0.1); // behind the wall
    expect(clearAt(g, 1900, 1700)).toBeGreaterThan(0.5); // beside it, same distance
    expect(clearAt(g, 1200, 1000)).toBeGreaterThan(0.9); // in front of it
    expect(clearAt(buildFogGrid([], [[1000, 1000, 2000]], 11400, 5064), 1900, 1000)).toBeGreaterThan(0.1); // without the wall: seen
  });
  it("a fallen house no longer blocks", () => {
    const w: any = wall(1500, 1000);
    w.dead = true;
    expect(clearAt(buildFogGrid([w], [[1000, 1000, 2000]], 11400, 5064), 1900, 1000)).toBeGreaterThan(0.1);
  });
  it("explored ground stays clear for a while after the last unit saw it, then the fog closes", () => {
    const mem = { m: null as any };
    buildFogGrid([], [[1000, 1000, 800]], 11400, 5064, mem, 0.1);
    const at = (secs: number) => clearAt(buildFogGrid([], [], 11400, 5064, mem, secs), 1000, 1000);
    expect(at(FOG_HOLD * 0.5)).toBeGreaterThan(0.99); // still held
    const mid = at(FOG_HOLD * 0.5 + FOG_FADE * 0.4);
    expect(mid).toBeLessThan(1); expect(mid).toBeGreaterThan(0); // closing softly
    expect(at(FOG_FADE * 2)).toBe(0); // gone
  });
});

describe("fog in the rules", () => {
  it("a house in the line hides an enemy that stands in range; without the house it is seen; the fog begins at the edge of the town", () => {
    const b: any = createRt(41, { houses: false }); b.units.length = 0; b.fogD = fogReach(b.city, RT.w); // the real town fixes the reach; a test wall replaces the houses below
    const add = (id: number, team: number, x: number, y: number) => { const u = simUnit(b, { id, hp: 1e6, t: "sol", w: id === 1 ? "uzi" : "snp", team, x, y }, 0); u.cd = 1e9; b.units.push(u); return u; }; // the eye carries an Uzi (1870): with a sniper (4080) it would see the whole fog zone
    const box = cityBox(b.city), y = 2500;
    const eye = add(1, 0, box.x0 - 200, y), foe = add(2, 1, box.x0 + 700, y); // foe: in the fog zone of team 0
    b.city = [{ x: box.x0 + 300, y, hw: 60, hh: 200 }];
    rtStep(b, []);
    expect(foe.hid).toBe(true); // the wall is in the line
    b.city = [];
    rtStep(b, []);
    expect(foe.hid).toBe(false);
    const far = add(3, 1, box.x0 + 40, y + 3000); // just inside the edge of the town, no unit near: hidden (fog starts at the town edge, not at the middle)
    rtStep(b, []);
    expect(far.hid).toBe(false); // 40 into the fog zone: the thin edge, still counts as seen
    const deep = add(4, 1, RT.w / 2 - 300, 5000);
    rtStep(b, []);
    expect(deep.hid).toBe(true); // left of the middle, but inside the fog zone and nobody near
    void eye;
  });
});

describe("looking round pays", () => {
  const u: any = (lk: number) => ({ x: 3000, y: 2000, a: 0, lk, w: "ak", t: "sol", id: 1, team: 0 });
  it("a head turned to the side adds a forward clearing in the direction of the head; a straight head adds nothing", () => {
    expect(gazeEye(u(0), [])).toBeNull();
    expect(gazeEye(u(0.1), [])).toBeNull();
    const g: any = gazeEye(u(0.6), []);
    const r = revealRadius(u(0), []);
    expect(Math.hypot(g[0] - 3000, g[1] - 2000)).toBeCloseTo(0.55 * r, 3); // ahead of the unit by 0.55 r
    expect(Math.hypot(g[0] - 3000, g[1] - 2000) + g[2]).toBeGreaterThan(r); // and reaches further than the normal clearing
    expect(g[1]).toBeLessThan(2000); // head turned by +lk = towards -y at heading 0
  });
  it("the bonus grows with how far the head is turned and is gone again when it is straight", () => {
    const a: any = gazeEye(u(0.35), []), b: any = gazeEye(u(0.6), []);
    expect(Math.hypot(b[0] - 3000, b[1] - 2000)).toBeGreaterThan(Math.hypot(a[0] - 3000, a[1] - 2000));
    expect(gazeEye(u(0), [])).toBeNull();
  });
});

describe("fog from a roof", () => {
  const house = (x: number, y: number, fl: number) => ({ x, y, hw: 60, hh: 200, fl });
  const setup = (city: any[], eyeRoof: boolean) => {
    const b: any = createRt(41, { houses: false }); b.units.length = 0; b.fogD = 1e9;
    const box = cityBox(makeCity(RT.w, RT.h, RT.nestX)), y = 2500;
    const mk = (id: number, team: number, x: number, t = "sol") => { const u = simUnit(b, { id, hp: 1e6, t, w: "snp", team, x, y }, 0); u.cd = 1e9; b.units.push(u); return u; };
    const own = house(box.x0 + 100, y, 2);
    const eye: any = mk(1, 0, own.x); if (eyeRoof) { eye.roof = 0; eye.rz = 1.15 * (2 + 2 * 58 + 1.5); }
    const foe = mk(2, 1, box.x0 + 900);
    b.city = [own, ...city];
    return { b, foe, box, y };
  };
  it("a unit on a roof sees out of its own house; one on the ground inside it does not", () => {
    const roof = setup([], true); rtStep(roof.b, []); expect(roof.foe.hid).toBe(false);
    const ground = setup([], false); rtStep(ground.b, []); expect(ground.foe.hid).toBe(true);
  });
  it("it looks over a low house but not through a high one in the line", () => {
    const low = setup([], true); low.b.city.push(house(low.box.x0 + 250, low.y, 1)); rtStep(low.b, []); expect(low.foe.hid).toBe(false); // 1 storey: top below the sight line
    const tall = setup([], true); tall.b.city.push(house(tall.box.x0 + 250, tall.y, 4)); rtStep(tall.b, []); expect(tall.foe.hid).toBe(true); // 4 storeys stand above the roof
  });
  it("the fog grid is cleared the same way", () => {
    const own: any = house(1500, 1000, 2), tall = house(2000, 1000, 4), lowH = house(2000, 1000, 1), z = 1.15 * (2 + 2 * 58 + 1.5) + 8;
    expect(clearAt(buildFogGrid([own, lowH], [[1500, 1000, 2000, z, own]], 11400, 5064), 2500, 1000)).toBeGreaterThan(0.1);
    expect(clearAt(buildFogGrid([own, tall], [[1500, 1000, 2000, z, own]], 11400, 5064), 2500, 1000)).toBeLessThan(0.1);
  });
});

describe("sight is 1.75 times the range for every unit (Ben 23.12.2026)", () => {
  const all: any[] = [...Object.keys(UNITS).filter((t) => t !== "sol").map((t) => ({ t, r: (UNITS as any)[t].r, look: (UNITS as any)[t].look })), ...Object.keys(WEAPONS).map((w) => ({ t: "sol", w, r: (WEAPONS as any)[w].r }))];
  it("infantry, vehicles, aircraft and emplacements alike; capped at the top, a set value only without a gun or with `look`", () => {
    expect(FOG_SIGHT).toBe(1.75);
    for (const u of all) {
      const want = u.look ?? (u.r > 0 ? Math.min(SIGHT_MAX, 1.75 * u.r) : SIGHT_BARE);
      expect(revealRadius({ ...u, x: 3000, y: 2000 } as any, []), u.w ?? u.t).toBeCloseTo(want, 6);
    }
    expect(FOG_SIGHT * 0.75 * 0.8, "in the town an enemy in the fog is found before he is in range").toBeGreaterThan(1);
    expect(all.filter((u) => u.look).map((u) => u.t).sort()).toEqual(["bik", "bmb", "dar", "med", "rad", "spw"]); // bik: he opens the throttle earlier and clears a little further (Bene 23.12.2026, V664)
  });
});
