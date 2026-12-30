// @ts-nocheck
import { describe, expect, it, onTestFinished } from "vitest";
import { createRt, rtAdvance, rtApply, fortZone } from "../public/rt.js";
import { simUnit, UNITS, BIKE, WEAPONS } from "../public/sim.js";
import { bikeRev } from "../public/drive-sfx.js";

const world = (facs = ["cartel", "aegis"]) => {
  const b = createRt(3, { factions: facs, houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
  for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };
/** The start nests reach 4080 since 30.12.2026 and would shoot the biker down on the way: where only the biker and his target are looked at, they go. */
const noNests = (b) => { b.units = b.units.filter((u) => u.t !== "mgx"); return b; };
/** For scenes whose subject is the ride, not the range: a rifle with its base range (750), a weapon of its own so that no cached "ak" is touched. */
const shortAk = () => { WEAPONS.akShort = { ...WEAPONS.ak, r: WEAPONS.ak.r0 }; onTestFinished(() => { delete WEAPONS.akShort; }); return "akShort"; };
const run = (b, secs, ev = []) => { for (let s = 0; s < secs * 60; s++) rtAdvance(b, b.tick + 1, ev); return ev; };

describe("Machete Biker", () => {
  it("has the agreed numbers", () => {
    expect(UNITS.bik).toMatchObject({ c: 100_000, hp: 350, s: 130 });
  });
  it("can be ordered by the cartel only", () => {
    const b = world();
    expect(rtApply(b, 0, { type: "queue", key: "bik", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "bik", d: 1 })).toBe("faction");
  });
  it("beheads an infantryman in one blow, also an Aegis one with +10 % hp", () => {
    const b = noNests(world());
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3900, y: 2500 });
    const ev = run(b, 14);
    expect(ev.some((e) => e.k === "chop")).toBe(true);
    const swish = ev.findIndex((e) => e.k === "swish"); // the swing is heard first (Bene 23.12.2026)
    expect(swish).toBeGreaterThanOrEqual(0);
    expect(swish).toBeLessThan(ev.findIndex((e) => e.k === "chop"));
    expect(foe.hp).toBeLessThanOrEqual(0);
    expect(foe.lh?.by).toBe("bik"); // the client names the killer from this: the beheading is drawn only for a biker's kill
    expect(bik.hp).toBeGreaterThan(0);
  });
  it("swings out and strikes again", () => {
    const b = noNests(world()); b.gnss = [true, true]; // without fog: only the strikes are looked at, not who sees whom
    const bk = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); bk.hp = bk.mh = 1e5; // the Hoodlums got stronger: here only the strikes are counted
    for (const [x, y] of [[4300, 2500], [4450, 2700]]) mk(b, { t: "sol", w: "uzi", team: 1, x, y });
    const ev = run(b, 20);
    expect(ev.filter((e) => e.k === "chop").length).toBeGreaterThanOrEqual(2);
  });
  it("passes the target on its right and the blade is where the target is when it hits", () => {
    for (const [x, y] of [[4300, 2500], [4300, 2300], [4500, 2800]]) {
      const b = noNests(world()); b.gnss = [true, true]; const w = shortAk();
      const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
      const foe = mk(b, { t: "sol", w, team: 1, x: 3700, y: 2500 });
      foe.x = x; foe.y = y; foe.hp = 1e9; // stays alive: only the geometry is looked at
      let got = false;
      for (let s = 0; s < 60 * 12 && !got; s++) {
        const ev: any[] = []; rtAdvance(b, b.tick + 1, ev);
        for (const e of ev) if (e.k === "chop") {
          const dx = foe.x - bik.x, dy = foe.y - bik.y, hx = Math.cos(bik.hd), hy = Math.sin(bik.hd);
          expect(dx * hx + dy * hy).toBeGreaterThan(-12); // abeam or just ahead
          expect(-dx * hy + dy * hx).toBeGreaterThan(8); // on the right side (the blade hand)
          expect(-dx * hy + dy * hx).toBeLessThan(50);
          got = true; break;
        }
      }
      expect(got, "a blow for " + x + "," + y).toBe(true);
    }
  });
  it("crossing the enemy's last line uses it up and scores its tier points", () => {
    const b = world();
    b.units = b.units.filter((u) => u.t !== "mgx"); // the start nests would shoot it down on the way
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
    for (let s = 0; s < 60 * 120 && !bik.through; s++) rtAdvance(b, b.tick + 1, []);
    expect(bik.through).toBe(true);
    expect(bik.home).toBe(true);
    expect(b.town[0]).toBeGreaterThan(0);
  });
  it("ignores vehicles", () => {
    const b = world();
    mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
    mk(b, { t: "kol", team: 1, x: 3800, y: 2500 });
    const ev = run(b, 10);
    expect(ev.some((e) => e.k === "chop")).toBe(false);
  });
  it("plays the same twice (deterministic)", () => {
    const go = () => { const b = world(); mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); mk(b, { t: "sol", w: "ak", team: 1, x: 3900, y: 2500 }); run(b, 12); return b.units.map((u) => [u.id, Math.round(u.x * 100), Math.round(u.y * 100), Math.round(u.hp * 100)]).join(); };
    expect(go()).toBe(go());
  });
});

describe("Befestigung abreissen", () => {
  it("tears down an own emplacement for half the price, not the start nest and not the enemy's", () => {
    const b = world();
    b.units = b.units.filter((u) => u.t === "mgx");
    const nest = b.units.find((u) => u.team === 0);
    const mg = mk(b, { t: "mg", team: 0, x: 1500, y: 2000 });
    const foeMg = mk(b, { t: "mg", team: 1, x: 9000, y: 2000 });
    expect(rtApply(b, 0, { type: "demolish", id: nest.id })).toBe("bad");
    expect(rtApply(b, 0, { type: "demolish", id: foeMg.id })).toBe("bad");
    const money = b.money[0];
    expect(rtApply(b, 0, { type: "demolish", id: mg.id })).toBeNull();
    expect(rtApply(b, 0, { type: "demolish", id: mg.id })).toBe("bad"); // not twice
    run(b, 1);
    expect(mg.hp).toBeLessThanOrEqual(0);
    expect(b.money[0] - money).toBeGreaterThan(0);
    expect(foeMg.hp).toBeGreaterThan(0);
  });
  it("the build zone reaches to the biker ahead of the others (not to aircraft)", () => {
    const b = world();
    mk(b, { t: "sol", w: "ak", team: 0, x: 2000, y: 2500 });
    expect(fortZone(b, 0)[1]).toBe(2000);
    mk(b, { t: "dro", team: 0, x: 5000, y: 2500 });
    expect(fortZone(b, 0)[1]).toBe(2000); // a helicopter does not count
    const bik = mk(b, { t: "bik", team: 0, x: 4000, y: 2500 });
    expect(fortZone(b, 0)[1]).toBe(bik.x);
  });
});

describe("Machete Biker after a kill", () => {
  // V663 (Bene 23.12.2026): twice the acceleration, and after a kill it gets out of reach before it turns for the next one
  const kill = (rest, start = { x: 3000, y: 2500 }) => {
    const b = world(); b.gnss = [true, true]; b.units.length = 0;
    const bik = mk(b, { t: "bik", team: 0, ...start }); bik.hp = bik.mh = 1e5;
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: start.x + 800, y: start.y });
    const others = rest.map(([x, y]) => mk(b, { t: "sol", w: "ak", team: 1, x, y }));
    for (let s = 0; s < 60 * 12 && foe.hp > 0; s++) rtAdvance(b, b.tick + 1, []);
    expect(foe.hp).toBeLessThanOrEqual(0);
    return { b, bik, others };
  };
  const near = (bik, men) => Math.min(...men.map((f) => Math.hypot(f.x - bik.x, f.y - bik.y)));
  it("rides on flat out after a kill until nobody can reach him", () => {
    const { b, bik, others } = kill([[3900, 2100]]);
    const before = near(bik, others);
    run(b, 0.8); expect(bik.bk?.ph).toBe("flee"); expect(bik.bsp).toBeGreaterThan(470);
    for (let s = 0; s < 60 * 4 && bik.bk?.ph === "flee"; s++) rtAdvance(b, b.tick + 1, []);
    expect(bik.bk?.ph).toBe("out"); // then the bank and the next target
    expect(near(bik, others)).toBeGreaterThan(before + 200);
  });
  it("takes the loop as before when the man survives the blow", () => {
    const b = world(); b.gnss = [true, true]; b.units.length = 0;
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); bik.hp = bik.mh = 1e5;
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3800, y: 2500 }); foe.hp = foe.mh = 1e9;
    const seen = new Set(); for (let s = 0; s < 60 * 8; s++) { rtAdvance(b, b.tick + 1, []); if (bik.bk) seen.add(bik.bk.ph); }
    expect(seen.has("out")).toBe(true); expect(seen.has("flee")).toBe(false);
  });
  it("does not flee over the enemy’s last line", () => {
    const { b, bik } = kill([], { x: 9800, y: 2500 }); // the man stands 800 short of the end of the field
    let fled = 0;
    for (let s = 0; s < 60 * 3; s++) { rtAdvance(b, b.tick + 1, []); if (bik.bk?.ph === "flee") { fled++; expect(bik.x).toBeLessThan(b.w - 240); } }
    expect(fled).toBeLessThan(60); // cut short there
  });
  it("banks round and comes back for the next man, one after the other, also round the houses of the town", () => {
    const b = world(); b.gnss = [true, true]; b.units.length = 0;
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); bik.hp = bik.mh = 1e6;
    const w = shortAk(); // with rifles of 2210 the flight from their reach lasts full length and he loses the last man
    const men = [[4200, 2400], [4400, 2900], [4600, 2100], [4800, 2600]].map(([x, y]) => mk(b, { t: "sol", w, team: 1, x, y }));
    const seen = new Set(); for (let s = 0; s < 60 * 40 && men.some((m) => m.hp > 0); s++) { rtAdvance(b, b.tick + 1, []); if (bik.bk) seen.add(bik.bk.ph); }
    expect(men.filter((m) => m.hp > 0)).toEqual([]);
    expect([...seen].sort()).toEqual(["back", "flee", "out", "swing"]);
  });
  it("returns to its post in defence mode instead of hunting", () => {
    const b = world(); b.gnss = [true, true]; b.units.length = 0;
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); bik.hp = bik.mh = 1e6; bik.tac = 1;
    mk(b, { t: "sol", w: "ak", team: 1, x: 3900, y: 2500 }); mk(b, { t: "sol", w: "ak", team: 1, x: 6500, y: 2500 });
    for (let s = 0; s < 60 * 20; s++) { rtAdvance(b, b.tick + 1, []); expect(bik.bk?.ph).not.toBe("back"); }
  });
});
// Bene 23.12.2026 (V664): the throttle opens 25 % earlier, the top speed is 30 % higher, it comes on in a curve, and the engine howls up with it.
describe("Machete Biker on the run-up", () => {
  it("opens the throttle from about 2550 field units (875 until the ranges were tripled), reaches 3.9 times his pace and never jumps", () => {
    const b = world(), k = mk(b, { t: "bik", team: 0, x: 2000, y: 2500 }), m = mk(b, { t: "sol", w: "ak", team: 1, x: 5500, y: 2500 });
    b.city = []; // the run-up is 2550 long now and would cross the town
    m.hp = m.mh = 1e6;
    let open = 0, top = 0, steep = 0, prev = 0;
    for (let s = 0; s < 12 * 60 && Math.hypot(m.x - k.x, m.y - k.y) > 60; s++) {
      run(b, 1 / 60); m.x = 5500; m.y = 2500;
      if (k.bsp === undefined) continue;
      open ||= Math.hypot(m.x - k.x, m.y - k.y);
      top = Math.max(top, k.bsp); if (prev) steep = Math.max(steep, (k.bsp - prev) * 60); prev = k.bsp;
    }
    expect(open).toBeGreaterThan(2450); expect(open).toBeLessThan(2560);
    expect(top).toBeCloseTo(130 * BIKE.gas, 0); expect(BIKE.gas).toBe(3.9);
    expect(steep).toBeLessThan(700); // before: 840 from the first tick
  });

  it("revs the engine with the speed: quiet and low at his pace, high and louder at full throttle", () => {
    expect(bikeRev(130).rate).toBeLessThan(1.01);
    expect(bikeRev(245).gain).toBe(1);
    expect(bikeRev(390).rate).toBeGreaterThan(1.35);
    expect(bikeRev(507).rate).toBeGreaterThan(1.7);
    expect(bikeRev(900).rate).toBe(bikeRev(507).rate);
  });
});
