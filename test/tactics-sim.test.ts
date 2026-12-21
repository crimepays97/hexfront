// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { simUnit, UNITS, WEAPONS } from "../public/sim.js";
import { defenseLine, tacDepth } from "../public/tactics.js";

// Tactic modes, package A (docs/packages/taktik-modi.md): behaviour of attack (2) and defence (1) per kind of unit; standard (0) must stay exactly as before.
const world = (opts = {}) => {
  const b = createRt(5, { houses: false, ...opts });
  b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
  b.oil = [1e7, 1e7]; // vehicles stand without oil
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); u.hp = u.mh = o.hp ?? u.hp; b.units.push(u); return u; };
const tough = { hp: 1e7 };
const dummy = (b, o = {}) => mk(b, { t: "mg", team: 1, y: 2400, ...tough, ...o }); // an emplacement that cannot fall: the enemy to shoot at
const play = (b, ticks, each) => { const ev = []; for (let i = 0; i < ticks; i++) { ev.length = 0; rtStep(b, ev); each?.(i, ev); if (b.over) break; } };

describe("tactic modes: standard stays as it was", () => {
  it("a match without any mode: the same hash as on orch/tactics-p0 (before the behaviour was built), and no unit carries a mode", () => {
    const b = createRt(3);
    b.money = [50_000_000, 50_000_000];
    const orders: [string, number][] = [["ak", 14], ["uzi", 8], ["gl", 4], ["jav", 3], ["flame", 4], ["snp", 3], ["kol", 3], ["dro", 3], ["mini", 2]];
    for (const team of [0, 1] as const) {
      rtApply(b, team, { type: "build", key: "oil" });
      for (const [key, n] of orders) for (let i = 0; i < n; i++) rtApply(b, team, { type: "queue", key, d: 1 });
    }
    const h = createHash("sha1");
    play(b, 3000, (i) => { if (i % 300 === 0) h.update(JSON.stringify(b.units.map((u) => [u.id, u.t, Math.round(u.x * 1000), Math.round(u.y * 1000), Math.round(u.hp * 10), u.dead ? 1 : 0, u.home ? 1 : 0]))); });
    expect(b.units.length).toBeGreaterThan(80);
    expect(b.units.some((u) => u.tac || u.tp)).toBe(false);
    expect(h.digest("hex").slice(0, 16)).toBe("dcb0d1b44345c901");
  }, 120_000);

  it("a mode that is written as 0 (standard) behaves like none", () => {
    const run = (set: boolean) => {
      const b = world();
      const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2400, ...tough });
      const k = mk(b, { t: "kol", team: 0, x: 3000, y: 2600, ...tough });
      dummy(b, { x: 6000 });
      if (set) { a.tac = 0; k.tac = 0; }
      play(b, 1500);
      return JSON.stringify([a.x, a.y, k.x, k.y]);
    };
    expect(run(true)).toBe(run(false));
  });

  it("units that cannot have a mode ignore it: Sanitäts-LKW, bomber, smuggler move as without", () => {
    const run = (mode: number) => {
      const b = createRt(5, { houses: false, factions: ["aegis", "cartel"] });
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      const med = mk(b, { t: "med", team: 0, x: 3000, y: 2400 });
      const smu = mk(b, { t: "sol", w: "smu", team: 1, x: 7000, y: 2400 });
      const mate = mk(b, { t: "sol", w: "ak", team: 0, x: 3200, y: 2600 });
      if (mode) { med.tac = mode; smu.tac = mode; }
      play(b, 900);
      return JSON.stringify([med.x, med.y, smu.x, smu.y, mate.x]);
    };
    expect(run(2)).toBe(run(0));
    expect(run(1)).toBe(run(0));
  });
});

describe("tactic modes: attack (2)", () => {
  // The attacker crosses the field past an enemy it cannot kill: it must fire on the way, never stop, and reach the line.
  const attack = (t: string, w: string | undefined, extra = {}) => {
    const b = world();
    const a = mk(b, { t, w, team: 0, x: 3000, y: 2400, ...tough, ...extra });
    a.tac = 2;
    dummy(b, { x: 8200 });
    const shots: number[] = [];
    let still = 0, last = a.x;
    play(b, 7000, (i, ev) => {
      for (const e of ev) if (e.k === "fire" && e.u?.id === a.id) shots.push(Math.round(a.x));
      if (i % 20 === 0 && !a.home && a.x > 3100) { if (Math.abs(a.x - last) < 2) still++; last = a.x; }
    });
    return { a, shots, still, spread: shots.length ? Math.max(...shots) - Math.min(...shots) : 0 };
  };

  it("infantry: fires on the move across the enemy, never stands, takes no house, crosses the line", () => {
    const r = attack("sol", "ak");
    expect(r.shots.length).toBeGreaterThan(10);
    expect(r.spread).toBeGreaterThan(300); // shots from places far apart = it walked while it fired
    expect(r.still).toBeLessThanOrEqual(2);
    expect(r.a.through).toBe(true);
  });

  it("infantry in town: walks past the houses without taking one (standard takes one)", () => {
    const run = (mode: number) => {
      const b = createRt(5, { factions: ["aegis", "cartel"] });
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3600, y: 2500, ...tough });
      if (mode) a.tac = mode;
      let held = 0;
      play(b, 2400, () => { held = Math.max(held, b.hz.own.filter((o: number) => o === 0).length); });
      return { held, x: a.x, hg: !!a.hg };
    };
    const std = run(0), att = run(2);
    expect(std.held).toBeGreaterThan(0);
    expect(att.held).toBe(0);
    expect(att.hg).toBe(false);
    expect(att.x).toBeGreaterThan(std.x);
  }, 60_000);

  it("tank: turret fires on the move, crosses the line", () => {
    const r = attack("kol", undefined);
    expect(r.shots.length).toBeGreaterThan(3);
    expect(r.spread).toBeGreaterThan(200);
    expect(r.a.through).toBe(true);
  });

  it("only the base speed once an enemy is in range (no marching bonus)", () => {
    const b = world();
    const a = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2400, ...tough });
    a.tac = 2;
    dummy(b, { x: 4000 });
    const near: number[] = [], far: number[] = [];
    play(b, 900, () => { const e = b.units.find((u) => u.t === "mg"); const d = Math.hypot(e.x - a.x, e.y - a.y); (d < UNITS.sol.r ? near : far).push(Math.hypot(a.vx, a.vy)); });
    expect(near.length).toBeGreaterThan(30);
    expect(Math.max(...far)).toBeGreaterThan(WEAPONS.ak.s * 1.8); // marching bonus far from the enemy
    expect(Math.max(...near)).toBeLessThanOrEqual(WEAPONS.ak.s + 0.01); // base speed in range
  });

  it("aircraft: flies straight at the line, fires on the way, crosses it", () => {
    const r = attack("dro", undefined);
    expect(r.shots.length).toBeGreaterThan(3);
    expect(r.a.through).toBe(true);
  });
});

describe("tactic modes: defence (1)", () => {
  const LINE = (b: any, team: number) => defenseLine(b, team);

  it("infantry: goes to the line, stands there spread out; enemy in sight but out of range: it waits, not follows", () => {
    const b = world();
    const us = Array.from({ length: 6 }, (_, i) => mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2400 + i * 4, ...tough }));
    us.forEach((u) => { u.tac = 1; });
    dummy(b, { x: LINE(b, 0) + 1000 }); // 1000 away: in sight (2800) but beyond the range of 700
    play(b, 2400);
    const line = LINE(b, 0);
    for (const u of us) expect(Math.abs(u.x - line)).toBeLessThan(100);
    for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) expect(Math.hypot(us[i].x - us[j].x, us[i].y - us[j].y)).toBeGreaterThanOrEqual(40);
    const before = us.map((u) => [u.x, u.y]);
    play(b, 600);
    us.forEach((u, i) => expect(Math.hypot(u.x - before[i][0], u.y - before[i][1])).toBeLessThan(30)); // it stands
  });

  it("enemy in range: it shoots from its place and stays", () => {
    const b = world();
    const u = mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 2400, ...tough });
    u.tac = 1;
    dummy(b, { x: LINE(b, 0) + 650 }); // in range (700) from just before the line on
    let shots = 0;
    play(b, 2400, (i, ev) => { for (const e of ev) if (e.k === "fire" && e.u?.id === u.id) shots++; });
    expect(shots).toBeGreaterThan(10);
    expect(Math.abs(u.x - LINE(b, 0))).toBeLessThan(100);
  });

  it("tank stands ~350 in front of the infantry, rocket launcher 300 behind the line; team 1 mirrored", () => {
    for (const team of [0, 1]) {
      const b = world({ factions: ["krasny", "krasny"] });
      const dir = team === 0 ? 1 : -1, x0 = team === 0 ? 3000 : 8400;
      const inf = mk(b, { t: "sol", w: "ak", team, x: x0, y: 2200, ...tough }), tank = mk(b, { t: "kol", team, x: x0, y: 2600, ...tough }), bab = mk(b, { t: "bab", team, x: x0, y: 3000, ...tough });
      for (const u of [inf, tank, bab]) u.tac = 1;
      play(b, 6000);
      const line = LINE(b, team);
      expect((tank.x - inf.x) * dir).toBeGreaterThan(300);
      expect((tank.x - inf.x) * dir).toBeLessThan(400);
      expect((bab.x - line) * dir).toBeLessThan(-200);
      expect(Math.abs(inf.x - line)).toBeLessThan(100);
      expect(tacDepth(tank)).toBe(350);
    }
  });

  it("with a town: the line is the town edge facing the enemy; infantry gathers there", () => {
    const b = createRt(5);
    b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
    const us = Array.from({ length: 4 }, (_, i) => mk(b, { t: "sol", w: "ak", team: 0, x: 3000, y: 1800 + i * 500, ...tough }));
    us.forEach((u) => { u.tac = 1; });
    play(b, 3600);
    const line = LINE(b, 0);
    for (const u of us) expect(Math.abs(u.x - line)).toBeLessThan(160);
    for (const u of us) expect(u.hg).toBeFalsy(); // looks for no house
  }, 60_000);

  it("helicopter: circles in front of the town edge, never follows, never crosses the line", () => {
    const b = world();
    const h = mk(b, { t: "dro", team: 0, x: 3000, y: 2400, ...tough });
    h.tac = 1;
    dummy(b, { x: LINE(b, 0) + 2000 });
    const xs: number[] = [], ys: number[] = [];
    play(b, 4200, (i) => { if (i > 2400) { xs.push(h.x); ys.push(h.y); } });
    const line = LINE(b, 0);
    expect(Math.min(...xs)).toBeGreaterThan(line - 900);
    expect(Math.max(...xs)).toBeLessThan(line + 400);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(400); // it patrols along the line
    expect(h.through).toBeFalsy();
  });

  it("the biker only charges what stands near the line, otherwise patrols in front of it", () => {
    const b = createRt(5, { houses: false, factions: ["cartel", "aegis"] });
    b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
    const k = mk(b, { t: "bik", team: 0, x: 3000, y: 2400, ...tough });
    k.tac = 1;
    dummy(b, { x: LINE(b, 0) + 3000 });
    play(b, 3600);
    expect(k.x).toBeLessThan(LINE(b, 0) + 400);
    expect(k.x).toBeGreaterThan(LINE(b, 0) - 900);
  });

  it("same match twice gives the same state (places are decided by ids and positions only)", () => {
    const run = () => {
      const b = world();
      for (let i = 0; i < 12; i++) mk(b, { t: i % 4 === 0 ? "kol" : "sol", w: i % 4 === 0 ? undefined : "ak", team: 0, x: 3000 + i * 10, y: 2400, ...tough }).tac = 1;
      play(b, 1800);
      return JSON.stringify(b.units.map((u) => [u.id, u.x, u.y, u.tp]));
    };
    expect(run()).toBe(run());
  });
});

describe("tactic modes: technical (own speed, own gun angle)", () => {
  it("attack: no NaN, it drives on, its gun points at the enemy, crosses the line", () => {
    const b = createRt(5, { houses: false, factions: ["freedom", "aegis"] });
    b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
    b.oil = [1e7, 1e7];
    const t = mk(b, { t: "tec", team: 0, x: 3000, y: 2400, ...tough });
    t.tac = 2;
    dummy(b, { x: 8200 });
    let shots = 0;
    play(b, 6000, (i, ev) => { for (const e of ev) if (e.k === "fire" && e.u?.id === t.id) shots++; expect(Number.isFinite(t.x)).toBe(true); });
    expect(shots).toBeGreaterThan(3);
    expect(t.through).toBe(true);
  });
});

describe("tactic modes: garrison", () => {
  it("a unit with a mode never joins a house garrison (standard does)", () => {
    const run = (mode: number) => {
      const b = createRt(5);
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      const i = b.hz.ids[0], c = b.city[i]; // a house that team 0 holds, with a garrison place
      b.hz.own[0] = 0; b.hcamp = [i];
      const u = mk(b, { t: "sol", w: "ak", team: 0, x: c.x - c.hw - 20, y: c.y, ...tough });
      if (mode) u.tac = mode;
      play(b, 120);
      return u.gar !== undefined;
    };
    expect(run(0)).toBe(true);
    expect(run(1)).toBe(false);
    expect(run(2)).toBe(false);
  });
});
