// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, fortZone } from "../public/rt.js";
import { simUnit, UNITS } from "../public/sim.js";

const world = (facs = ["cartel", "aegis"]) => {
  const b = createRt(3, { factions: facs, houses: false }); b.money = [9e7, 9e7]; b.oil = [9999, 9999];
  for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };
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
    const b = world();
    const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
    const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3900, y: 2500 });
    const ev = run(b, 14);
    expect(ev.some((e) => e.k === "chop")).toBe(true);
    expect(foe.hp).toBeLessThanOrEqual(0);
    expect(foe.lh?.by).toBe("bik"); // the client names the killer from this: the beheading is drawn only for a biker's kill
    expect(bik.hp).toBeGreaterThan(0);
  });
  it("swings out and strikes again", () => {
    const b = world(); b.gnss = [true, true]; // without fog: only the strikes are looked at, not who sees whom
    const bk = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 }); bk.hp = bk.mh = 1e5; // the Hoodlums got stronger: here only the strikes are counted
    for (const [x, y] of [[4300, 2500], [4450, 2700]]) mk(b, { t: "sol", w: "uzi", team: 1, x, y });
    const ev = run(b, 20);
    expect(ev.filter((e) => e.k === "chop").length).toBeGreaterThanOrEqual(2);
  });
  it("passes the target on its right and the blade is where the target is when it hits", () => {
    for (const [x, y] of [[4300, 2500], [4300, 2300], [4500, 2800]]) {
      const b = world(); b.gnss = [true, true];
      const bik = mk(b, { t: "bik", team: 0, x: 3000, y: 2500 });
      const foe = mk(b, { t: "sol", w: "ak", team: 1, x: 3700, y: 2500 });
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