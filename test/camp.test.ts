// Rally camp (docs/packages/sammellager.md): own units that come within its range gather in a formation and hold the position.
import { describe, expect, it, vi } from "vitest";

vi.setConfig({ testTimeout: 30_000 }); // the files run next to each other; whole matches need longer than the 5 s default
import { capacity, slotPos, CAMP_RING } from "../public/camp-form.js";
import { createRt, RT, rtAdvance, rtApply } from "../public/rt.js";
import { UNITS, stepBattle, simUnit, W, H } from "../public/sim.js";
import { cityHit } from "../public/city.js";

const field = { w: W, h: H };
const mem = (list: [number, string, string?][]) => list.map(([id, t, w]) => ({ id, t, w }));

// a soldier on his place changes it now and then (a step to the side, the next house corner): on the way to the new place he counts as standing when he is near it
const onPlace = (u: any) => !!u.ar || Math.hypot(u.x - u.sx, u.y - u.sy) < 130; // a step of 46 plus the arrival radius, plus what the crowd pushes
describe("camp formation", () => {
  const camp = { x: 1000, y: 2500, team: 0 };
  it("a place never depends on who else is there, and every place lies inside the ring", () => {
    for (const role of ["heavy", "tank", "line", "support", "rear", "flank", "air"]) {
      for (let k = 0; k < capacity(role); k++) {
        const p = slotPos(camp, role, k);
        if (!p) continue;
        expect(Math.hypot(p.x - camp.x, p.y - camp.y)).toBeLessThanOrEqual(CAMP_RING + 1e-6);
        expect(slotPos(camp, role, k)).toEqual(p); // the same every time
      }
    }
  });
  it("puts the Mastodon and the tanks in front, then the line, the support, the sniper far behind (enemy end = +x for team 0)", () => {
    const x = (role: string) => slotPos(camp, role, 0)!.x;
    expect(x("heavy")).toBeGreaterThan(x("tank")); expect(x("tank")).toBeGreaterThan(x("line"));
    expect(x("line")).toBeGreaterThan(x("support")); expect(x("support")).toBeGreaterThan(x("rear"));
  });
  it("mirrors for team 1; no two ground places are closer than two bodies plus the spacing, and none touches the camp", () => {
    expect(slotPos({ ...camp, team: 1 }, "tank", 0)!.x).toBeLessThan(camp.x);
    const HB: Record<string, number> = { heavy: 41, tank: 44, line: 16, support: 16, rear: 16, flank: 32 }; // body radius of the role's largest unit (flank: Mosquito)
    const all: { x: number; y: number; role: string }[] = [];
    for (const role of ["heavy", "tank", "line", "support", "rear", "flank"]) for (let k = 0; k < capacity(role); k++) { const p = slotPos(camp, role, k); if (p) all.push({ ...p, role }); }
    for (let i = 0; i < all.length; i++) {
      expect(Math.hypot(all[i].x - camp.x, all[i].y - camp.y)).toBeGreaterThanOrEqual(55 + HB[all[i].role] + 22 - 1); // the camp has body radius 55
      for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y), `${all[i].role} / ${all[j].role}`).toBeGreaterThanOrEqual(HB[all[i].role] + HB[all[j].role] + 22 - 1);
    }
  });
});

describe("camp in the simulation", () => {
  const mk = () => {
    const b: any = createRt(7, { houses: false });
    b.rt = true;
    return b;
  };
  it("is defined as a fortification that does not shoot", () => {
    expect(UNITS.camp.camp).toBe(1); expect(UNITS.camp.bld).toBe(1); expect(UNITS.camp.r).toBe(650); expect(UNITS.camp.d).toBe(0);
  });
  it("gathers own units in range, they stop at their place, and they march on when it falls", () => {
    const b = mk();
    b.units = []; b.city = [];
    const camp = simUnit(b, { id: 1, t: "camp", team: 0, x: 3000, y: 2500 }, 0);
    const a = simUnit(b, { id: 2, t: "sol", w: "ak", team: 0, x: 2700, y: 2500 }, 0);
    const far = simUnit(b, { id: 3, t: "sol", w: "ak", team: 0, x: 900, y: 1200 }, 0);
    b.units.push(camp, a, far);
    const ev: any[] = [];
    for (let i = 0; i < 900; i++) stepBattle(b, ev);
    expect(a.cp).toBe(1);
    expect(far.cp).toBeUndefined();
    const slotDist = Math.hypot(a.x - a.sx, a.y - a.sy);
    expect(slotDist).toBeLessThanOrEqual(30); // standing on its place (arrival radius of a soldier)
    expect(Math.hypot(a.vx, a.vy)).toBeLessThan(1);
    camp.hp = 0; camp.dead = true;
    const x0 = a.x;
    for (let i = 0; i < 300; i++) stepBattle(b, ev);
    expect(a.cp).toBeUndefined();
    expect(a.x).toBeGreaterThan(x0 + 100); // on towards the enemy again
  });
});

// the whole thing in a real match setup (town, oil, spawn ticks): watched 17.12.2026, units walked back and forth, circled their places and stood about doing nothing
describe("camp in a real match", () => {
  const match = (seed: number, x: number) => {
    const b: any = createRt(seed, { houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
    const q = (key: string, n: number) => { for (let i = 0; i < n; i++) rtApply(b, 0, { type: "queue", key, d: 1 }); };
    q("uzi", 5); q("ak", 3); q("flame", 2); q("gl", 2); q("snp", 1); // 13 men; no chips here, so no vehicles
    rtAdvance(b, b.tick + 60 * 33);
    expect(rtApply(b, 0, { type: "fort", key: "camp", x, y: RT.h / 2 })).toBeNull();
    const sweep = () => { for (const u of b.units) if (u.team === 0 && !u.dead && u.cp === undefined && u.x > x + 900 && u.t !== "mgx") u.dead = true; }; // what passes the camp leaves (a breakthrough would end the match)
    return { b, sweep, members: () => b.units.filter((u: any) => u.cp !== undefined && !u.dead) };
  };
  for (const [seed, x] of [[11, 1500], [11, 2300], [5, 1100]] as const) {
    it(`two waves gather round a camp at ${x} (seed ${seed}): every member ends up standing on its place`, () => {
      const { b, sweep, members } = match(seed, x);
      for (let s = 1; s <= 110; s++) { rtAdvance(b, b.tick + 60); sweep(); if (s === 12) for (const k of Object.keys(b.queue[0])) b.queue[0][k] = 0; } // no third wave
      const m = members();
      expect(m.length).toBeGreaterThan(12);
      expect(m.filter((u: any) => !onPlace(u)).map((u: any) => u.t)).toEqual([]);
      for (const u of m) if (u.t !== "sol") expect(Math.hypot((u.vx ?? 0), (u.vy ?? 0))).toBeLessThan(1); // and stands (a soldier now and then walks to a new place)
      const used = m.map((u: any) => `${u.t}${u.w ?? ""}:${u.sk}`); expect(new Set(used).size).toBe(used.length); // one place each
    });
  }
  it("is deterministic: the same match twice gives the same positions to the last digit (the server and both browsers must agree)", () => {
    const run = () => { const { b, sweep } = match(11, 1500); for (let s = 0; s < 60; s++) { rtAdvance(b, b.tick + 60); sweep(); } return JSON.stringify(b.units.map((u: any) => [u.id, u.x, u.y, u.cp ?? null, u.sk ?? null, u.ar ?? 0])); };
    expect(run()).toBe(run());
  }, 60_000);
  it("an enemy raid is fought off, the members do not run further than the leash allows and all return to their places", () => {
    const { b, sweep, members } = match(11, 1500);
    for (let s = 0; s < 70; s++) { rtAdvance(b, b.tick + 60); sweep(); if (s === 12) for (const k of Object.keys(b.queue[0])) b.queue[0][k] = 0; }
    const before = members().length, raid = [["ak", 2700, 2300], ["ak", 2700, 2400], ["uzi", 2750, 2500]].map(([w, x, y], i) => simUnit(b, { id: 9000 + i, t: "sol", w, team: 1, x, y } as any, 0));
    b.units.push(...raid);
    const camp = b.units.find((u: any) => u.t === "camp");
    let far = 0;
    for (let s = 0; s < 40; s++) { rtAdvance(b, b.tick + 60); sweep(); for (const u of members()) far = Math.max(far, Math.hypot(u.x - camp.x, u.y - camp.y)); }
    expect(raid.every((e: any) => e.dead)).toBe(true);
    expect(far).toBeLessThan(900);
    expect(members().length).toBeGreaterThanOrEqual(before);
    expect(members().filter((u: any) => !onPlace(u)).length).toBe(0);
  });
});

// a camp inside the town (17.12.2026, Ben: "innerhalb der Stadt funktioniert das nicht"): the men take cover at house corners instead of rows
describe("camp inside the town", () => {
  const run = () => {
    const b: any = createRt(11, { houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
    const q = (key: string, n: number) => { for (let i = 0; i < n; i++) rtApply(b, 0, { type: "queue", key, d: 1 }); };
    q("uzi", 3); q("ak", 3); q("tec", 2); q("kol", 2);
    rtAdvance(b, b.tick + 60 * 60);
    expect(rtApply(b, 0, { type: "fort", key: "camp", x: 4700, y: 2532 })).toBeNull();
    for (let s = 1; s <= 110; s++) { rtAdvance(b, b.tick + 60); for (const u of b.units) if (u.team === 0 && !u.dead && u.cp === undefined && u.x > 5900 && u.t !== "mgx") u.dead = true; if (s === 45) for (const k of Object.keys(b.queue[0])) b.queue[0][k] = 0; }
    return b;
  };
  it("gathers the men in cover round the corners of the houses, standing, none inside a house", { timeout: 60_000 }, () => {
    const b = run(), m = b.units.filter((u: any) => u.cp !== undefined && !u.dead);
    expect(m.length).toBeGreaterThan(15);
    expect(m.filter((u: any) => !onPlace(u)).length).toBeLessThanOrEqual(2);
    for (const u of m) expect(cityHit(b.city, u.x, u.y, 0)).toBeNull();
  });
  it("is not stiff: they kneel, look round and go to another corner, never into a house", () => {
    const b = run(), kneel = new Set(), look = new Set(), moved = new Set(), at = new Map<number, string>();
    for (let i = 0; i < 12 * 60; i++) {
      rtAdvance(b, b.tick + 10);
      for (const u of b.units) {
        if (u.cp === undefined || u.dead || u.t !== "sol") continue;
        if (u.cs) kneel.add(u.id);
        if (u.lk) look.add(u.id);
        const k = Math.round(u.sx) + "," + Math.round(u.sy); if (at.has(u.id) && at.get(u.id) !== k) moved.add(u.id); at.set(u.id, k);
        expect(cityHit(b.city, u.sx, u.sy, 0)).toBeNull(); // a new corner is never inside a house either
      }
    }
    expect(kneel.size).toBeGreaterThanOrEqual(2);
    expect(look.size).toBeGreaterThanOrEqual(2);
    expect(moved.size).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it("is deterministic", () => {
    const f = () => JSON.stringify(run().units.map((u: any) => [u.id, u.x, u.y, u.cp ?? null, u.sk ?? null]));
    expect(f()).toBe(f());
  }, 60_000);
});

// Ben 17.12.2026: nobody stands stiff in the camp (outside and in the town): watch over a sector, scan, kneel, change the place
describe("camp: the men are not stiff", () => {
  const seen = (b: any, secs: number) => {
    const f = { kneel: new Set(), look: new Set(), moved: new Set(), faces: new Map() } as any;
    const sx0 = new Map<number, string>();
    for (let s = 0; s < secs * 6; s++) {
      rtAdvance(b, b.tick + 10);
      for (const u of b.units) {
        if (u.cp === undefined || u.dead || u.t !== "sol") continue;
        if (u.cs) f.kneel.add(u.id);
        if (u.lk) f.look.add(u.id);
        const k = Math.round(u.sx) + "," + Math.round(u.sy);
        if (sx0.has(u.id) && sx0.get(u.id) !== k) f.moved.add(u.id);
        sx0.set(u.id, k);
        const set = f.faces.get(u.id) ?? f.faces.set(u.id, new Set()).get(u.id); set.add(Math.round(((u.a ?? 0) * 4)));
      }
    }
    return f;
  };
  it("outside the town: they kneel, look round, change places and turn through several sectors", () => {
    const b: any = createRt(11, { houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
    for (let i = 0; i < 8; i++) rtApply(b, 0, { type: "queue", key: i % 2 ? "ak" : "uzi", d: 1 });
    rtAdvance(b, b.tick + 60 * 30);
    expect(rtApply(b, 0, { type: "fort", key: "camp", x: 1500, y: RT.h / 2 })).toBeNull();
    rtAdvance(b, b.tick + 60 * 50);
    const f = seen(b, 120);
    expect(f.kneel.size).toBeGreaterThanOrEqual(2);
    expect(f.look.size).toBeGreaterThanOrEqual(2);
    expect(f.moved.size).toBeGreaterThanOrEqual(2);
    expect([...f.faces.values()].filter((v: any) => v.size >= 3).length).toBeGreaterThanOrEqual(2);
  }, 60_000);
  it("is deterministic", () => {
    const go = () => {
      const b: any = createRt(11, { houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
      for (let i = 0; i < 6; i++) rtApply(b, 0, { type: "queue", key: "ak", d: 1 });
      rtAdvance(b, b.tick + 60 * 30); rtApply(b, 0, { type: "fort", key: "camp", x: 1500, y: RT.h / 2 }); rtAdvance(b, b.tick + 60 * 90);
      return JSON.stringify(b.units.map((u: any) => [u.id, u.x, u.y, u.a, u.cs ?? 0, u.lk ?? 0, u.sx ?? null]));
    };
    expect(go()).toBe(go());
  }, 60_000);
});

// Ben 17.12.2026: units ran into the range of a camp in the town and stopped at once where they stood; now they walk on to cover or a spread-out spot
describe("camp in the town: no stopping at the edge of the range", () => {
  it("a man who enters at the edge of the range gets a place a good walk further in, and the places are spread out", () => {
    const b: any = createRt(7, { houses: false }); b.rt = true; b.units = [];
    const cx = W / 2 - 700;
    const camp = simUnit(b, { id: 1, t: "camp", team: 0, x: cx, y: 2500 }, 0);
    b.units.push(camp);
    for (let i = 0; i < 6; i++) b.units.push(simUnit(b, { id: 10 + i, t: "sol", w: "ak", team: 0, x: cx - 600, y: 2400 + i * 40 }, 0));
    stepBattle(b, []);
    const m = b.units.filter((u: any) => u.t === "sol" && u.cp === 1);
    expect(m.length).toBe(6);
    for (const u of m) {
      expect(Math.hypot(u.sx - u.x, u.sy - u.y), "walks on, does not stop where it entered").toBeGreaterThan(120);
      expect(Math.hypot(u.sx - cx, u.sy - 2500)).toBeLessThanOrEqual(UNITS.camp.r);
    }
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) expect(Math.hypot(m[i].sx - m[j].sx, m[i].sy - m[j].sy)).toBeGreaterThanOrEqual(59);
  });
});
