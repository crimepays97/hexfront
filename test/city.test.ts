// The town in the middle of the field (docs/packages/stadt-haeuserkampf.md)
import { describe, expect, it } from "vitest";
import { cityBlocked, cityBox, makeCity } from "../public/city.js";
import { createRt, RT, rtAdvance, rtStep } from "../public/rt.js";
import { hbOf, simUnit, stepBattle, UNITS } from "../public/sim.js";

const fresh = (seed = 5) => { const b: any = createRt(seed, { houses: false }); b.units.length = 0; b.money = [1e9, 1e9]; return b; };
const put = (b: any, o: any) => { const u = simUnit(b, { id: b.nid++, hp: 1, ...o }, 0); b.units.push(u); return u; };
const run = (b: any, secs: number, ev: any[] = []) => { for (let i = 0; i < secs * 60 && !b.over; i++) rtStep(b, ev); return ev; };

describe("city layout", () => {
  const city = makeCity(RT.w, RT.h, RT.nestX);
  it("lies in the middle, half way to the nests, and is point-symmetric", () => {
    const box = cityBox(city), reach = (RT.w / 2 - RT.nestX) / 2;
    expect(box.x0).toBeGreaterThan(RT.w / 2 - reach - 260);
    expect(box.x1).toBeLessThan(RT.w / 2 + reach + 260);
    expect(city.length).toBeGreaterThan(20);
    for (const c of city) expect(city.some((d) => d.x === RT.w - c.x && d.y === RT.h - c.y && d.hw === c.hw && d.hh === c.hh)).toBe(true);
  });
  it("keeps at least 56 between groups of houses, the avenues free, and 40 to the field edge", () => {
    for (const a of city.filter((c) => !c.stall)) {
      expect(a.y - a.hh).toBeGreaterThanOrEqual(40);
      expect(a.y + a.hh).toBeLessThanOrEqual(RT.h - 40);
      for (const b of city.filter((c) => !c.stall)) {
        if (a === b || a.comp === b.comp) continue;
        const gx = Math.abs(a.x - b.x) - a.hw - b.hw, gy = Math.abs(a.y - b.y) - a.hh - b.hh;
        expect(Math.max(gx, gy)).toBeGreaterThanOrEqual(56);
      }
      for (const v of city.avenues) expect(Math.abs(a.x - v.x) >= a.hw + v.hw && Math.abs(a.y - v.y) >= a.hh + v.hh || Math.abs(a.x - v.x) >= a.hw + v.hw || Math.abs(a.y - v.y) >= a.hh + v.hh).toBe(true);
    }
  });
  it("is no grid: house sizes differ, there are L and U groups and back yards", () => {
    expect(new Set(city.filter((c) => !c.stall).map((c) => c.hw + "x" + c.hh)).size).toBeGreaterThan(40);
    const sizes: Record<number, number> = {}; for (const c of city.filter((q) => !q.stall)) sizes[c.comp] = (sizes[c.comp] || 0) + 1;
    expect(Object.values(sizes).some((n) => n >= 3)).toBe(true);
    expect(city.yards.length).toBeGreaterThan(0);
  });
  it("is the same in every match", () => {
    expect(JSON.stringify(makeCity(RT.w, RT.h, RT.nestX))).toBe(JSON.stringify(city));
  });
});

describe("fighting in town", () => {
  it("a house stops direct fire: a soldier behind it is not a target, in the open he is", () => {
    const b = fresh();
    const h = b.city.filter((c: any) => !c.stall)[Math.floor(b.city.filter((c: any) => !c.stall).length / 2)]; b.city = [h]; // only this house, so nothing else is in the way
    const a = put(b, { t: "sol", w: "ak", team: 0, x: h.x - h.hw - 120, y: h.y });
    const e = put(b, { t: "sol", w: "ak", team: 1, x: h.x + h.hw + 120, y: h.y });
    expect(cityBlocked(b.city, a.x, a.y, e.x, e.y)).toBe(true);
    run(b, 1);
    expect(e.hp).toBe(e.mh); // nobody has shot
    e.y = h.y + h.hh + 90; a.y = e.y; // both in the street beside the house
    run(b, 3);
    expect(e.hp).toBeLessThan(e.mh);
  });
  it("a tank shoots a house down when a comrade sees an enemy behind it, and leaves it alone when nobody does", () => {
    const mk = (spotter: boolean) => {
      const b = fresh();
      const h = b.city.filter((c: any) => !c.stall)[Math.floor(b.city.filter((c: any) => !c.stall).length / 2)]; b.city = [h];
      const tank = put(b, { t: "kol", team: 0, x: h.x - h.hw - 300, y: h.y, hp: 1200 });
      const e = put(b, { t: "sol", w: "ak", team: 1, x: h.x + h.hw + 120, y: h.y });
      e.hp = e.mh = 1e6; e.cons = 1e9; // does not die and stays where it is (a man looking round would drift): only the house is the question
      if (spotter) { const sp = put(b, { t: "sol", w: "ak", team: 0, x: h.x + h.hw + 120, y: h.y + h.hh + 130 }); sp.hp = sp.mh = 1e6; } // sees the enemy from the street beside the house (and is not shot dead meanwhile)
      return { b, h, tank };
    };
    // alone the tank leaves the house standing (it cannot roll over it, nothing tells it what is behind it); with a spotter it stops and shells it from where it stands
    const fall = (w: any) => { let n = 0; while (!w.h.dead && n < 60 * 40) { rtStep(w.b, []); n++; } return { dead: !!w.h.dead, x: w.tank.x }; };
    const lone = fall(mk(false)), seen = fall(mk(true)), w = mk(true);
    expect(lone.dead).toBe(false);
    expect(seen.dead).toBe(true);
    expect(seen.x).toBeLessThan(w.h.x - w.h.hw - 200); // it fell to the guns from far off
  });
  it("market stalls: there are some, they touch no other house, a man cannot walk into one, they do not stop shots, a tank cannot flatten one", () => {
    const b = fresh(), st = b.city.filter((c: any) => c.stall);
    expect(st.length).toBeGreaterThan(8);
    for (const s of st) for (const h of b.city.filter((c: any) => !c.stall)) { const g = Math.max(Math.abs(s.x - h.x) - s.hw - h.hw, Math.abs(s.y - h.y) - s.hh - h.hh); expect(g).toBeGreaterThanOrEqual(-1); }
    const s0 = st[0], c0 = b.city;
    b.city = [s0];
    const a = put(b, { t: "sol", w: "ak", team: 0, x: s0.x - s0.hw - 60, y: s0.y });
    const e = put(b, { t: "sol", w: "ak", team: 1, x: s0.x + s0.hw + 60, y: s0.y });
    expect(cityBlocked(b.city, a.x, a.y, e.x, e.y)).toBe(false); // a low counter lets the shots through
    expect(cityBlocked(b.city, a.x, a.y, e.x, e.y, 12)).toBe(true); // but a man cannot walk through it
    a.x = s0.x; a.y = s0.y; rtStep(b, []);
    expect(Math.abs(a.x - s0.x) >= s0.hw || Math.abs(a.y - s0.y) >= s0.hh).toBe(true); // pushed out
    a.dead = e.dead = true; // the shell of a tank bursting at a man would hurt the stall next to him: take both away
    const t = put(b, { t: "kol", team: 0, x: s0.x, y: s0.y, hp: 1200 });
    run(b, 1); expect(s0.dead).toBe(false); expect(Math.abs(t.x - s0.x) >= s0.hw + 40 || Math.abs(t.y - s0.y) >= s0.hh + 40).toBe(true);
    void c0; void t;
  });
  it("a soldier gets through the town on the streets, never inside a house, and not slower than the lifetime allows", () => {
    const b = fresh(6);
    const box = cityBox(b.city);
    const u = put(b, { t: "sol", w: "ak", team: 0, x: box.x0 - 400, y: 600 });
    let inside = 0, t = 0;
    while (u.x < box.x1 + 300 && t < 160) {
      rtStep(b, []); t += 1 / 60;
      if (b.city.some((c: any) => Math.abs(u.x - c.x) < c.hw - 1 && Math.abs(u.y - c.y) < c.hh - 1)) inside++;
    }
    expect(inside).toBe(0);
    expect(u.x).toBeGreaterThan(box.x1 + 300);
    expect(t).toBeLessThan(75);
  });
  it("shells, grenades and air strikes bring a house down; it stops blocking and the news goes out", () => {
    for (const how of ["shell", "strike"]) {
      const b = fresh(7);
      const h = b.city[3];
      const ev: any[] = [];
      if (how === "shell") for (let i = 0; i < 12 && !h.dead; i++) { b.shells.push({ team: 0, x1: h.x, y1: h.y, t: 0, T: 0, dm: UNITS.mor.d, src: "x" }); run(b, 0.05, ev); }
      else { b.strikes.push({ team: 0, x: h.x, y: h.y }); b.bombs = [...b.bombs]; for (let i = 0; i < 40; i++) b.bombs.push({ tick: b.tick + 1, team: 0, x: h.x + (i % 5 - 2) * 12, y: h.y + (i % 4 - 1.5) * 12 }); run(b, 0.5, ev); }
      expect(h.dead).toBe(true);
      expect(ev.some((e) => e.k === "bld" && e.id === h.id)).toBe(true);
      expect(cityBlocked(b.city, h.x - h.hw - 5, h.y, h.x + h.hw + 5, h.y)).toBe(false);
    }
  });
  it("houses are solid: a tank cannot drive over one (it stays outside with its whole body), nor can a soldier", () => {
    const b = fresh(8);
    const h = b.city[4]; b.city = [h];
    const tank = put(b, { t: "kol", team: 0, x: h.x - h.hw - 60, y: h.y, crew: [{ id: 900, hp: 100 }, { id: 901, hp: 100 }, { id: 902, hp: 100 }] });
    const man = put(b, { t: "sol", w: "ak", team: 0, x: h.x - h.hw - 60, y: h.y + 40 });
    man.x = h.x; man.y = h.y; // stuck inside: is put out again
    run(b, 0.2);
    expect(Math.abs(man.x - h.x) >= h.hw || Math.abs(man.y - h.y) >= h.hh).toBe(true);
    tank.x = h.x; tank.y = h.y; // in the middle of the house: pushed out by its whole body (HB.kol 44), and the house stands
    for (let i = 0; i < 90; i++) rtStep(b, []);
    expect(h.dead).toBe(false);
    expect(h.hp).toBe(h.mh);
    expect(Math.abs(tank.x - h.x) >= h.hw + 40 || Math.abs(tank.y - h.y) >= h.hh + 40).toBe(true);
  });
  it("a unit that does not get anywhere steps to the side after 2 s, backs up after 4 s and walks another way for a while, then tries again", () => {
    const b = fresh(8); b.city = [];
    const u = put(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2000, hp: 1000 });
    for (let i = 0; i < 1.5 * 60; i++) { rtStep(b, []); u.x = 3000; u.y = 2000; } // held in place: as if a wall stood there
    expect(u.dt).toBeUndefined(); // stage 1 (1 s) only drops the house goal
    let side = false, back = false;
    for (let i = 0; i < 8 * 60; i++) { rtStep(b, []); u.x = 3000; u.y = 2000; if (u.dt && Math.abs(u.dt.x) < 0.2 && Math.abs(u.dt.y) > 0.9) side = true; if (u.dt && u.dt.x < -0.5) back = true; }
    expect(side).toBe(true); // stage 2 (2 s): a quarter turn to the side
    expect(back).toBe(true); // it wanted east (team 0): stage 3 (4 s) goes back
    const tx = u.dt.x;
    u.dt.until = b.tick; u.sn = 0; // the turn is over
    run(b, 12); // the turn is over: it goes east again
    expect(u.dt.until).toBeLessThan(b.tick);
    expect(u.x).toBeGreaterThan(2900);
    void tx;
  });
  it("tanks give emplacements a wide berth and drive round them, straight in their way or slightly off", () => {
    for (const ft of ["mg", "mgx", "pak", "mor"]) for (const dy of [0, 25, -45]) for (const tt of ["kol", "mini"]) {
      const b = fresh(8); b.city = [];
      const f = put(b, { t: ft, team: 0, x: 3000, y: 2500, hp: 1e6 });
      const t = put(b, { t: tt, team: 0, x: 2000, y: 2500 + dy, hp: 1e6, crew: [{ id: 900, hp: 100 }, { id: 901, hp: 100 }, { id: 902, hp: 100 }] });
      let min = 1e9;
      for (let i = 0; i < 60 * 14; i++) { rtStep(b, []); min = Math.min(min, Math.hypot(t.x - f.x, t.y - f.y)); }
      expect(min).toBeGreaterThan(hbOf(t) + hbOf(f) + 50);
      expect(t.x).toBeGreaterThan(3500); // and past it
    }
  });
  it("the marching boost is only +50 in the town, +115 on the open field", () => {
    const b = fresh(8), av = b.city.avenues[1];
    const t = put(b, { t: "kol", team: 0, x: av.x - 200, y: av.y, hp: 1e6, crew: [{ id: 900, hp: 100 }, { id: 901, hp: 100 }, { id: 902, hp: 100 }] });
    run(b, 0.5); const x0 = t.x; run(b, 2);
    expect((t.x - x0) / 2).toBeGreaterThan(UNITS.kol.s + 35); expect((t.x - x0) / 2).toBeLessThan(UNITS.kol.s + 60);
    const o = fresh(8), q = put(o, { t: "kol", team: 0, x: 300, y: 2500, hp: 1e6, crew: [{ id: 900, hp: 100 }] });
    run(o, 0.5); const y0 = q.x; run(o, 2);
    expect((q.x - y0) / 2).toBeGreaterThan(UNITS.kol.s + 100);
  });
  it("soldiers in the town run faster than before but slow to a creep now and then, for different lengths, to look round", () => {
    const b = fresh(8), av = b.city.avenues[1];
    const u = put(b, { t: "sol", w: "ak", team: 0, x: av.x - av.hw + 150, y: av.y, hp: 1e6 });
    const stops: number[] = []; let still = 0, px = u.x, moved = 0;
    for (let i = 0; i < 60 * 25; i++) { rtStep(b, []); const d = Math.abs(u.x - px); px = u.x; if (d < 0.35) still++; else { if (still >= 20) stops.push(still); still = 0; moved += d; } }
    expect(stops.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...stops) - Math.min(...stops)).toBeGreaterThan(20); // not all the same length
    expect(moved / 25).toBeGreaterThan(55); // faster than its own speed on average, although it stops
  });
  it("is deterministic: the same orders give the same town", () => {
    const go = () => { const b: any = createRt(9, { houses: false }); b.money = [1e9, 1e9]; for (const k of ["ak", "kol", "gl"]) { b.money = [1e9, 1e9]; } rtAdvance(b, 60 * 5); return JSON.stringify(b.city.map((c: any) => [c.hp, c.dead])); };
    expect(go()).toBe(go());
  });
});

describe("technical in town", () => {
  it("drives round the houses instead of flattening them", () => {
    const b: any = createRt(3, { houses: false });
    const houses = () => b.city.filter((c: any) => !c.dead).length;
    const n = houses();
    b.units = [{ id: 1, t: "tec", team: 0, x: 3600, y: 1500, hp: 350, mh: 350, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false }];
    b.dry = [false, false];
    b.oil = [1000, 1000];
    const inside = () => b.city.some((c: any) => !c.dead && Math.abs(b.units[0].x - c.x) < c.hw && Math.abs(b.units[0].y - c.y) < c.hh);
    let hit = 0;
    for (let i = 0; i < 60 * 40 && b.units[0].x < 7000; i++) { stepBattle(b, []); if (inside()) hit++; }
    expect(b.units[0].x).toBeGreaterThan(6500);
    expect(houses()).toBe(n);
    expect(hit).toBe(0);
  });
});

describe("Mastodon in town", () => {
  it("finds its way through on either side", () => {
    for (const team of [0, 1]) for (const y of [600, 2500, 4400]) {
      const b: any = createRt(3, { houses: false });
      b.units = [{ id: 1, t: "mas", team, x: team ? 7800 : 3600, y, hp: 3600, mh: 3600, cd: 0, ret: 0, crew: [], empty: false, dead: false, home: false, flee: false }];
      b.dry = [false, false];
      b.oil = [1000, 1000];
      const done = () => (team ? b.units[0].x < 4200 : b.units[0].x > 7200);
      for (let i = 0; i < 60 * 90 && !done(); i++) stepBattle(b, []);
      expect([team, y, done()]).toEqual([team, y, true]);
    }
  });
});
