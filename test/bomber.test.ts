// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js";
import { cardPrice, chipPrice, placesOf, TIER } from "../public/rt-cards.js";
import { simUnit, UNITS, BMB, REPAIRABLE } from "../public/sim.js";

const world = (facs = ["aegis", "cartel"]) => {
  const b = createRt(3, { factions: facs, houses: false }); b.money = [9e8, 9e8]; b.oil = [9999, 9999]; b.chips = [999, 999];
  for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };
const run = (b, secs, ev = []) => { for (let s = 0; s < secs * 60; s++) rtAdvance(b, b.tick + 1, ev); return ev; };

describe("Bomber", () => {
  it("has the agreed numbers", () => {
    expect(UNITS.bmb).toMatchObject({ hp: 1500, s: 225, fuel: 4, air: 1 });
    expect(UNITS.bmb.s / UNITS.dro.s).toBeCloseTo((4 / 3) * 1.3, 1); // a third faster than the Cobra, plus 30 % (Ben 17.12.2026)
    expect(cardPrice("bmb")).toBe(2_000_000);
    expect(chipPrice("bmb")).toBe(150);
    expect(TIER.bmb).toBe(4);
    expect(placesOf("bmb")).toBe(10);
    expect(UNITS.bmb.fuel).toBeGreaterThan(UNITS.mas.fuel); // thirstier than the Mastodon
    expect(BMB).toMatchObject({ d1: 1500, d2: 500, ring: 100, outer: 150 });
    expect(REPAIRABLE.has("bmb")).toBe(true);
  });
  it("really flies a third faster than the Cobra plus 30 %, listed and in the field (cruising and in combat)", () => {
    const fly = (key) => {
      const b = world();
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      const u = mk(b, { t: key, team: 0, x: 1500, y: 2500 });
      run(b, 3);
      const x0 = u.x, y0 = u.y;
      run(b, 2);
      return Math.hypot(u.x - x0, u.y - y0) / 2;
    };
    const dro = fly("dro"), bmb = fly("bmb");
    expect(bmb / dro).toBeGreaterThan(1.69);
    expect(bmb / dro).toBeLessThan(1.77);
  });
  it("can be ordered by every faction, costs money and chips", () => {
    for (const f of ["aegis", "cartel", "krasny", "aurora", "freedom"]) {
      const b = world([f, "aegis"]);
      expect(rtApply(b, 0, { type: "queue", key: "bmb", d: 1 })).toBeNull();
    }
    const b = world();
    const m0 = b.money[0], c0 = b.chips[0];
    expect(rtApply(b, 0, { type: "queue", key: "bmb", d: 1 })).toBeNull();
    expect(m0 - b.money[0]).toBe(2_000_000);
    expect(c0 - b.chips[0]).toBe(150);
  });
  it("drops a bomb that falls on the target: 1500 in the core, 500 in the ring, nothing beyond", () => {
    const b = world();
    mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    const near = mk(b, { t: "kol", team: 1, x: 3900, y: 2500, empty: false });
    const ev = run(b, 12);
    expect(ev.some((e) => e.k === "bmbdrop")).toBe(true);
    const hit = ev.find((e) => e.k === "bmbhit");
    expect(hit).toBeTruthy();
    expect(hit.r1).toBe(100);
    expect(hit.r2).toBe(150);
    expect(near.hp).toBeLessThan(near.mh); // the tank (1200 hp) took the bomb
  });
  it("damage bands: 1500 inside 100, 500 between 100 and 150, none beyond (tank, tough enough to survive both)", () => {
    const b = world();
    const bm = mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    bm.cd = 99; // no automatic drop; drop by hand
    const half = UNITS.mas.rad * 0.5; // the distance is taken to the edge of the body
    const offs = [0, BMB.ring + half + 15, BMB.outer + half + 15]; // three tanks (3600 hp each) far apart, each with its own bomb
    const mas = offs.map((_, i) => mk(b, { t: "mas", team: 1, x: 5000, y: 600 + i * 1400 }));
    run(b, 0.1); // let them settle, then aim each bomb at its own distance from where the tank really stands
    b.drops = mas.map((m, i) => ({ x0: m.x - offs[i], y0: m.y, x1: m.x - offs[i], y1: m.y, t: 0, T: 0.01, team: 0, src: bm.id }));
    const hp0 = mas.map((m) => m.hp);
    rtAdvance(b, b.tick + 1, []);
    const lost = mas.map((m, i) => Math.round(hp0[i] - m.hp));
    expect(lost[0]).toBe(1500);
    expect(lost[1]).toBe(500);
    expect(lost[2]).toBe(0);
  });
  it("never hurts its own side or aircraft", () => {
    const b = world();
    const bm = mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 }); bm.cd = 99;
    const own = mk(b, { t: "kol", team: 0, x: 5000, y: 800 });
    b.drops = [{ x0: 5000, y0: 800, x1: 5000, y1: 800, t: 0, T: 0.01, team: 0, src: bm.id }];
    run(b, 0.2);
    expect(own.hp).toBe(own.mh);
    const c = world();
    const bm2 = mk(c, { t: "bmb", team: 0, x: 3000, y: 2500 }); bm2.cd = 99;
    const heli = mk(c, { t: "dro", team: 1, x: 5010, y: 800 });
    c.drops = [{ x0: 5000, y0: 800, x1: 5000, y1: 800, t: 0, T: 0.01, team: 0, src: bm2.id }];
    run(c, 0.2);
    expect(heli.hp).toBe(heli.mh);
  });
  it("comes round for the next run on a wide circle and drops again", () => {
    const b = world();
    mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    b.oil[1] = 0; // no oil on the other side: its tank stands still
    mk(b, { t: "mas", team: 1, x: 4200, y: 2500 }); // 3600 hp: survives the first bombs
    const ev = run(b, 60);
    expect(ev.filter((e) => e.k === "bmbdrop").length).toBeGreaterThanOrEqual(2);
  });
  it("turns on a circle that fits its speed: never tighter than R, no snapping", () => {
    const b = world();
    const bm = mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    b.oil[1] = 0;
    mk(b, { t: "mas", team: 1, x: 4200, y: 2500 });
    let last = null, worst = 0;
    for (let s = 0; s < 40 * 60; s++) {
      rtAdvance(b, b.tick + 1, []);
      if (bm.dead) break;
      if (last !== null && bm.hd !== undefined) { let df = Math.abs(bm.hd - last); if (df > Math.PI) df = 2 * Math.PI - df; worst = Math.max(worst, df * 60); }
      last = bm.hd;
    }
    expect(worst).toBeLessThanOrEqual((UNITS.bmb.s + 115 * (UNITS.bmb.s / UNITS.dro.s)) / BMB.R + 0.05); // rad/s: the circle stays R at the cruising speed too
  });
  it("stays in front of the last line when nothing is in sight", () => {
    const b = world();
    const bm = mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    run(b, 90);
    expect(bm.x).toBeLessThanOrEqual(b.w - b.airLine + 1);
    expect(bm.hp).toBe(bm.mh);
  });
  it("hunts infantry far away instead of waiting at the line: it flies to them and bombs them", () => {
    const b = createRt(3, { factions: ["aegis", "cartel"] }); b.money = [9e8, 9e8]; b.oil = [9999, 9999];
    for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
    mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    mk(b, { t: "sol", w: "ak", team: 0, x: 5000, y: 2500 }); // an own man that sees the enemy
    const foes = Array.from({ length: 6 }, (_, i) => mk(b, { t: "sol", w: "ak", team: 1, x: 6200 + i * 20, y: 2200 + i * 60 }));
    const ev = run(b, 60);
    expect(ev.filter((e) => e.k === "bmbdrop").length).toBeGreaterThanOrEqual(1);
    expect(foes.filter((f) => f.dead || f.hp <= 0).length).toBeGreaterThanOrEqual(4);
  });
  it("leaves a wreck a pioneer can repair", () => {
    const b = world(["freedom", "aegis"]);
    const bm = mk(b, { t: "bmb", team: 1, x: 4000, y: 2500 });
    const pio = mk(b, { t: "sol", w: "pio", team: 0, x: 3900, y: 2500 });
    bm.hp = 0;
    run(b, 20);
    expect(bm.dead === true || bm.rv === 1).toBe(true);
    run(b, 20);
    expect(bm.rv).toBe(1); // stood up again for the freedom fighter side
    expect(bm.team).toBe(0);
  });
});
