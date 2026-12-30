import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, rate, rtEntry } from "../public/rt.js";
// @ts-ignore
import { simUnit, WEAPONS, BOSS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER, placesOf } from "../public/rt-cards.js";

const game = (start = false) => {
  const b: any = createRt(3, { factions: ["cartel", "aegis"] });
  b.units = b.units.filter((u: any) => u.t !== "mgx" && (start || !(u.t === "bsv" || u.wait || u.esc !== undefined))); // the boss of the start (Bene 21.12.2026) only where a test wants him
  b.money = [10_000_000, 10_000_000];
  return b;
};
/** The house nearest to the hacienda gate of team 0, where the player usually sends him first. */
const nearK = (b: any) => { const c = b.units.find((u: any) => u.t === "bsv" && u.team === 0); return b.hz.ids.map((_: any, k: number) => k).sort((a: number, z: number) => Math.hypot((b.hz.bb[a][0] + b.hz.bb[a][1]) / 2 - c.x, (b.hz.bb[a][2] + b.hz.bb[a][3]) / 2 - c.y) - Math.hypot((b.hz.bb[z][0] + b.hz.bb[z][1]) / 2 - c.x, (b.hz.bb[z][2] + b.hz.bb[z][3]) / 2 - c.y))[0]; };
const boss = (b: any, team = 0) => b.units.find((u: any) => u.team === team && !u.dead && WEAPONS[u.w]?.boss);

describe("Cartel boss", () => {
  it("is a Tier II unit for 350.000 with the Smuggler's pistol (the numbers stay for the units overview)", () => {
    expect(WEAPONS.bos).toMatchObject({ d: 15, cd: 0.5, r: 1870, c: 350_000 });
    expect([TIER.bos, cardPrice("bos"), chipPrice("bos"), placesOf("bos")]).toEqual([2, 350_000, 0, 3]);
    expect(unitOpen("bos", "cartel") && !unitOpen("bos", "aegis")).toBe(true);
  });
  it("rides with five guards in his SUV to a house on order, all get out there; he cannot be bought; dead, he never comes back", () => {
    const b = game(true), k = nearK(b), own = () => { b.hz.own[k] = 0; };
    own();
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("faction");
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === 0);
    expect(boss(b).wait).toBe(1);
    expect(rtApply(b, 0, { type: "bossmove", k })).toBeNull();
    for (let i = 0; i < 12; i++) { rtStep(b); own(); }
    expect(car.cargo.length).toBe(1 + BOSS.guards);
    expect(boss(b)).toBeUndefined(); // inside
    for (let i = 0; i < 60 * 90 && car.cargo; i++) { rtStep(b); own(); }
    expect(car.cargo).toBeNull();
    expect(car.empty).toBe(true);
    expect(Math.min(...b.hz.ids.map((_: any, k: number) => Math.hypot((b.hz.bb[k][0] + b.hz.bb[k][1]) / 2 - car.x, (b.hz.bb[k][2] + b.hz.bb[k][3]) / 2 - car.y)))).toBeLessThan(600); // at a house
    for (let i = 0; i < 60 * 60 && !b.hz.inside[0]; i++) { rtStep(b); own(); }
    const ins = b.hz.inside[0]; // he walks into his house and is no longer a unit on the field
    expect(ins).toBeTruthy();
    const bs = ins.u;
    expect(b.units.includes(bs)).toBe(false);
    expect(b.units.find((u: any) => u.id === ins.sid)).toMatchObject({ t: "bun", hp: 2000, team: 0 });
    expect(b.units.filter((u: any) => u.esc === bs.id).length).toBe(BOSS.guards);
    expect(b.units.filter((u: any) => u.esc === bs.id).every((u: any) => u.w === "sic" && u.card === "sic" && u.born === undefined)).toBe(true); // Elite Sicarios, never run out
    for (let i = 0; i < 60 * 60; i++) { rtStep(b); own(); } // a minute later the empty car still stands (Bene 18.12.2026: until the boss dies)
    expect(b.units.includes(car)).toBe(true);
    expect(car.dead).toBeFalsy();
    const gang = b.units.filter((u: any) => u.esc === bs.id);
    for (const g of gang.slice(0, 2)) { g.hp = 0; } // part of his gang dies: he lives on
    car.hp = 0; car.dead = true; // the SUV is destroyed: he lives on
    for (let i = 0; i < 120; i++) { rtStep(b); own(); }
    expect(b.hz.inside[0]).toBeTruthy();
    expect(bs.hp).toBeGreaterThan(0);
    expect(gang.slice(2).every((g: any) => b.units.includes(g))).toBe(true); // the rest stands by him
    b.units.find((u: any) => u.id === ins.sid).hp = 0; // the hideout falls: the boss dies
    for (let i = 0; i < 30; i++) { rtStep(b); own(); }
    expect(b.hz.inside[0]).toBeNull();
    expect(bs.dead).toBe(true);
    expect(gang.slice(2).some((g: any) => b.units.includes(g))).toBe(false); // his Elite Sicarios go with him
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("faction"); // dead: he does not come back (Bene 21.12.2026)
    expect(rtApply(b, 0, { type: "bossmove", k })).toBe("bad");
  });
  it("moves into a held house in 10 s: +20 % income, +15 % rate of fire; dead: gone", () => {
    const b = game();
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0;
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y + c.hh + 60 }, 0);
    bs.bk = k;
    b.units.push(bs);
    for (let i = 0; i < 60 * 3; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.inside[0]).toBeTruthy(); // inside at once, as a hideout on the house
    expect(b.hz.boss[0]).toBeNull(); // the bonuses only after 10 s
    for (let i = 0; i < 60 * 12; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.boss[0]).toMatchObject({ k });
    const withBoss = rate(b, 0), saved = b.hz.boss[0];
    b.hz.boss[0] = null;
    const without = rate(b, 0);
    b.hz.boss[0] = saved;
    expect(withBoss).toBeCloseTo(without * 1.2, 5);
    b.units.find((u: any) => u.t === "bun").hp = 0; // the hideout is destroyed
    for (let i = 0; i < 12; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(b.hz.boss[0]).toBeNull();
    expect(bs.dead).toBe(true);
    expect(rate(b, 0)).toBeCloseTo(without, 5);
  });
  it("the hideout is shot at like an enemy emplacement: a soldier near it takes it down, though it stands inside its house", () => {
    const b = game();
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0;
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y + c.hh + 60 }, 0);
    bs.bk = k; b.units.push(bs);
    for (let i = 0; i < 60 * 3; i++) { rtStep(b); b.hz.own[k] = 0; }
    const sh = b.units.find((u: any) => u.t === "bun");
    expect(sh.hp).toBe(2000);
    const foe = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: sh.x + 300, y: sh.y }, 0);
    b.units.push(foe);
    for (let i = 0; i < 60 * 4; i++) { rtStep(b); b.hz.own[k] = 0; }
    expect(sh.hp).toBeLessThan(2000);
  });
});

describe("boss house", () => {
  it("cannot be taken by the enemy while the boss sits inside", () => {
    const b = game();
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0;
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y + c.hh + 60 }, 0);
    bs.bk = k; b.units.push(bs);
    for (let i = 0; i < 60 * 3; i++) rtStep(b);
    expect(b.hz.inside[0]).toBeTruthy();
    b.units.push(simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: c.x, y: c.y + c.hh + 40 }, 0));
    for (let i = 0; i < 60 * 15; i++) { rtStep(b); b.units.forEach((u: any) => { if (u.team === 0 && u.t === "sol" && u.esc !== undefined) u.hp = 0; }); }
    expect(b.hz.own[k]).toBe(0);
  });
});

describe("boss whose SUV was shot up", () => {
  it("walks on to a free house and takes it with his guards", () => {
    const b = game(true), k0 = nearK(b);
    b.hz.own[k0] = 0;
    expect(rtApply(b, 0, { type: "bossmove", k: k0 })).toBeNull();
    for (let i = 0; i < 12; i++) { rtStep(b); b.hz.own[k0] = 0; }
    b.hz.own[k0] = -1; // the house is not his any more: no house is held before the car gets there
    for (let i = 0; i < 12; i++) rtStep(b);
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === 0);
    for (let i = 0; i < 60 * 8; i++) rtStep(b);
    car.hp = 0; // shot up on the way, before any house is held
    let bs: any;
    for (let i = 0; i < 60 * 120 && !b.hz.boss[0]; i++) { rtStep(b); bs = boss(b); }
    expect(car.cargo).toBeNull();
    expect(b.hz.inside[0]).toBeTruthy();
    expect(b.hz.inside[0].u.dead).toBeFalsy();
    expect(b.hz.boss[0]).toBeTruthy();
  });
});

describe("boss guards are bound to the hideout", () => {
  it("a guard standing at another house does not take it, a normal Hoodlum does", () => {
    const b = game();
    const c = b.city[b.hz.ids[1]];
    b.hz.own[1] = -1;
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: 0, y: 0 }, 0);
    bs.bk = 0; b.units.push(bs);
    const g = simUnit(b, { id: b.nid++, t: "sol", w: "uzi", team: 0, x: c.x, y: c.y + c.hh + 20 }, 0);
    g.esc = bs.id; b.units.push(g);
    const stay = () => { g.x = c.x; g.y = c.y + c.hh + 20; g.hp = 1e6; };
    for (let i = 0; i < 60 * 8; i++) { stay(); rtStep(b); }
    expect(b.hz.own[1]).not.toBe(0);
    delete g.esc;
    for (let i = 0; i < 60 * 8; i++) { stay(); rtStep(b); }
    expect(b.hz.own[1]).toBe(0);
  });
});

describe("boss move: the SUV takes the direct way", () => {
  it("a far house is reached within a minute, without a detour into the enemy half", () => {
    const setup = () => {
    const b = game(true), k0 = nearK(b);
    b.hz.own[k0] = 0;
    expect(rtApply(b, 0, { type: "bossmove", k: k0 })).toBeNull();
    for (let i = 0; i < 60 * 100 && !b.hz.inside[0]; i++) { rtStep(b); b.hz.own[k0] = 0; }
    const mid = (k: number) => [(b.hz.bb[k][0] + b.hz.bb[k][1]) / 2, (b.hz.bb[k][2] + b.hz.bb[k][3]) / 2];
    const near = b.hz.ids.map((_: any, k: number) => k).filter((k: number) => k !== b.hz.inside[0].k).sort((a: number, z: number) => Math.hypot(mid(a)[0] - mid(b.hz.inside[0].k)[0], mid(a)[1] - mid(b.hz.inside[0].k)[1]) - Math.hypot(mid(z)[0] - mid(b.hz.inside[0].k)[0], mid(z)[1] - mid(b.hz.inside[0].k)[1]))[0];
    b.hz.own[near] = 0; // first a short move to the next house (the way the boss usually goes)
    expect(rtApply(b, 0, { type: "bossmove", k: near })).toBeNull();
    for (let i = 0; i < 60 * 30 && b.hz.inside[0]?.k !== near; i++) { b.hz.own[near] = 0; rtStep(b); }
    return { b, mid };
    };
    const { b, mid } = setup();
    const k0 = b.hz.inside[0].k;
    const [x0, y0] = mid(k0);
    const far = b.hz.ids.map((_: any, k: number) => k).filter((k: number) => k !== k0 && Math.hypot(mid(k)[0] - x0, mid(k)[1] - y0) > 2200 && Math.hypot(mid(k)[0] - x0, mid(k)[1] - y0) < 3200 && Math.abs(mid(k)[0] - x0) < 800);
    expect(far.length).toBeGreaterThan(0);
    const run = (k2: number) => { // the same drive from the same start, one target after the other
      const c: any = setup().b, [x2] = mid(k2);
      c.hz.own[k2] = 0;
      expect(rtApply(c, 0, { type: "bossmove", k: k2 })).toBeNull();
      let maxX = 0, t = -1;
      for (let i = 0; i < 60 * 60; i++) {
        c.hz.own[k2] = 0; rtStep(c);
        const car = c.units.find((u: any) => u.t === "bsv" && u.team === 0 && u.cargo);
        if (car) maxX = Math.max(maxX, car.x);
        if (c.hz.inside[0]?.k === k2) { t = i / 60; break; }
      }
      return { k2, t, over: maxX - Math.max(x0, x2) };
    };
    for (const k2 of far.slice(0, 5)) {
      const r = run(k2);
      expect(r.t, `house ${k2}`).toBeGreaterThan(0);
      expect(r.t, `house ${k2}`).toBeLessThan(45);
      expect(r.over, `house ${k2}`).toBeLessThan(1200); // no trip to the enemy lines
    }
  }, 60000);
});

describe("boss guards at the hideout", () => {
  it("all five stand at their places round the house, none runs off or shuffles", () => {
    const b = game(true), k0 = nearK(b);
    b.hz.own[k0] = 0;
    expect(rtApply(b, 0, { type: "bossmove", k: k0 })).toBeNull();
    for (let i = 0; i < 60 * 110; i++) { rtStep(b); b.hz.own[k0] = 0; }
    expect(b.hz.boss[0]).toBeTruthy();
    const bb = b.hz.bb[b.hz.inside[0].k], cx = (bb[0] + bb[1]) / 2, cy = (bb[2] + bb[3]) / 2;
    const gs = b.units.filter((u: any) => u.esc !== undefined && !u.dead);
    expect(gs.length).toBe(BOSS.guards);
    const before = gs.map((u: any) => [u.x, u.y]);
    for (let i = 0; i < 60 * 10; i++) rtStep(b);
    gs.forEach((u: any, i: number) => {
      expect(Math.hypot(u.x - cx, u.y - cy)).toBeLessThan(400); // near the house
      expect(Math.hypot(u.x - before[i][0], u.y - before[i][1])).toBeLessThan(5); // and still
    });
  });
});

describe("boss guards only defend", () => {
  it("a guard does not run after an enemy beyond his range, unless he is hit", () => {
    const b = game();
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: 3000, y: 2500 }, 0);
    b.units.push(bs);
    const g = simUnit(b, { id: b.nid++, t: "sol", w: "sic", team: 0, x: 3000, y: 2540 }, 0);
    g.esc = bs.id; g.esi = 0; b.units.push(g);
    const foe = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 1, x: 3000 + 1000, y: 2540 }, 0);
    foe.hp = foe.mh = 1e9; b.units.push(foe);
    const keep = () => { foe.x = 4000; foe.y = 2540; bs.x = 3000; bs.y = 2500; };
    for (let i = 0; i < 60 * 10; i++) { keep(); rtStep(b); }
    expect(Math.hypot(g.x - 3000, g.y - 2540)).toBeLessThan(200);
  });
});

describe("boss evacuation", () => {
  it("leaves the hideout on order, drives with his crew to another own house and moves in there", () => {
    const b = game();
    const k = 0, k2 = 1, c = b.city[b.hz.ids[k]];
    const own = () => { b.hz.own[k] = 0; if (b.hz.own[k2] !== 1) b.hz.own[k2] = 0; };
    own();
    const bs = simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: c.x, y: c.y + c.hh + 60 }, 0);
    bs.bk = k; b.units.push(bs);
    for (let i = 0; i < 60 * 3; i++) { rtStep(b); own(); }
    for (let i = 0; i < 60 * 12; i++) { rtStep(b); own(); }
    expect(b.hz.inside[0].k).toBe(k);
    expect(b.hz.boss[0]).toBeTruthy();
    expect(rtEntry(5, 0, { type: "bossmove", k: 1 })).toMatchObject({ a: { type: "bossmove", k: 1 } }); // the server lets the action through
    expect(rtApply(b, 0, { type: "bossmove", k })).toBe("bad"); // not the house he sits in
    expect(rtApply(b, 0, { type: "bossmove", k: 2 })).toBe("bad"); // not a house of his side
    expect(rtApply(b, 0, { type: "bossmove", k: k2 })).toBeNull();
    for (let i = 0; i < 12; i++) { rtStep(b); own(); }
    expect(b.hz.inside[0]).toBeNull();
    expect(b.hz.boss[0]).toBeNull(); // no bonuses on the road
    expect(b.units.some((u: any) => u.t === "bun")).toBe(false);
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === 0);
    expect(car.cargo[0].id).toBe(bs.id);
    for (let i = 0; i < 60 * 150 && !(b.hz.inside[0] && b.hz.inside[0].k === k2); i++) { rtStep(b); own(); }
    expect(b.hz.inside[0]?.k).toBe(k2);
    for (let i = 0; i < 60 * 11; i++) { rtStep(b); own(); }
    expect(b.hz.boss[0]).toMatchObject({ k: k2 }); // the bonuses are back
  });
});
