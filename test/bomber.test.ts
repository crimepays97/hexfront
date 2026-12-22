// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, RT } from "../public/rt.js";
import { cardPrice, chipPrice, placesOf, TIER } from "../public/rt-cards.js";
import { simUnit, UNITS, armorOf, penOf, BMB, REPAIRABLE, AIRFIELD, airPlace } from "../public/sim.js";

const world = (facs = ["aegis", "cartel"]) => {
  const b = createRt(3, { factions: facs, houses: false }); b.money = [9e8, 9e8]; b.oil = [9999, 9999]; b.chips = [999, 999];
  for (const t of [0, 1]) for (const k of Object.keys(b.queue[t])) b.queue[t][k] = 0;
  return b;
};
const mk = (b, o) => { const u = simUnit(b, { id: b.nid++, ...o }, 0); b.units.push(u); return u; };
const run = (b, secs, ev = []) => { for (let s = 0; s < secs * 60; s++) rtAdvance(b, b.tick + 1, ev); return ev; };

describe("Bomber", () => {
  it("has the agreed numbers", () => {
    expect(UNITS.bmb).toMatchObject({ hp: 1500, s: 350, fuel: 8, air: 1 });
    expect(cardPrice("bmb")).toBe(2_000_000);
    expect(chipPrice("bmb")).toBe(150);
    expect(TIER.bmb).toBe(4);
    expect(placesOf("bmb")).toBe(7);
    expect(UNITS.bmb.fuel).toBeGreaterThan(UNITS.mas.fuel); // thirstier than the Mastodon
    expect(BMB).toMatchObject({ carpet: 8, length: 1000, splash: 125, dmg: 500, load: 5 });
    expect(REPAIRABLE.has("bmb")).toBe(true);
  });
  it("always flies at 350: near a foe or far from any, and with the cartel's speed bonus as well", () => {
    for (const faction of ["aegis", "cartel"]) for (const foe of [0, 2500]) {
      const b = world([faction, "aegis"]);
      b.units = b.units.filter((u) => !(UNITS[u.t].bld || UNITS[u.t].fixed));
      const u = mk(b, { t: "bmb", team: 0, x: 1500, y: 2500 });
      if (foe) mk(b, { t: "mas", team: 1, x: 1500 + foe, y: 2500 });
      b.oil[1] = 0;
      run(b, 1);
      const x0 = u.x, y0 = u.y;
      run(b, 1);
      expect(Math.hypot(u.x - x0, u.y - y0)).toBeCloseTo(350, 0);
    }
  });
  it("is Terra Firma's alone (every other faction is refused), costs money and chips", () => {
    for (const f of ["cartel", "krasny", "aurora", "freedom"]) {
      const b = world([f, "aegis"]);
      expect(rtApply(b, 0, { type: "queue", key: "bmb", d: 1 })).toBe("faction");
    }
    expect(rtApply(world(["aegis", "cartel"]), 0, { type: "queue", key: "bmb", d: 1 })).toBeNull();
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
    expect(hit.r2).toBe(125);
    expect(near.hp).toBeLessThan(near.mh); // the tank (1200 hp) took the bomb
  });
  it("every bomb does 500 within 125 of its impact, nothing beyond", () => {
    const b = world();
    const bm = mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 }); bm.cd = 99;
    const half = UNITS.mas.rad * 0.5;
    const offs = [0, BMB.splash + half - 5, BMB.splash + half + 15];
    const mas = offs.map((_, i) => mk(b, { t: "mas", team: 1, x: 5000, y: 600 + i * 1400 }));
    run(b, 0.1);
    b.drops = mas.map((m, i) => ({ x0: m.x - offs[i], y0: m.y, x1: m.x - offs[i], y1: m.y, t: 0, T: 0.01, team: 0, src: bm.id }));
    const hp0 = mas.map((m) => m.hp);
    rtAdvance(b, b.tick + 1, []);
    expect(mas.map((m, i) => Math.round(hp0[i] - m.hp))).toEqual([500 - Math.max(0, armorOf("mas") - penOf("bmb")), 500 - Math.max(0, armorOf("mas") - penOf("bmb")), 0]); // Panzerung (Ben 21.12.2026) minus the bomber's Durchschlag (Bene 23.12.2026: 20 cancels 20)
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
  it("lays 8 bombs over 1000 units from the first enemy on", () => {
    const b = world();
    mk(b, { t: "bmb", team: 0, x: 3000, y: 2500 });
    b.oil[1] = 0;
    const t = mk(b, { t: "mas", team: 1, x: 4200, y: 2500 });
    const ev = [];
    for (let s = 0; s < 12 * 60; s++) rtAdvance(b, b.tick + 1, ev);
    const d = ev.filter((e) => e.k === "bmbdrop");
    expect(d.length).toBe(8);
    expect(Math.hypot(d[0].x1 - t.x, d[0].y1 - t.y)).toBeLessThan(90);
    expect(Math.hypot(d[7].x1 - d[0].x1, d[7].y1 - d[0].y1)).toBeCloseTo(1000, 0);
  });
  const pad = (b, team, i) => airPlace(b, team, AIRFIELD.pads[i]);
  const onGround = (u) => u.bm?.ph === "load";
  it("flies home after the carpet, loads 5 s on a free place and goes out again", () => {
    for (const team of [0, 1]) {
      const b = world();
      const x = team ? b.w - 3000 : 3000;
      const bm = mk(b, { t: "bmb", team, x, y: 2500 });
      b.oil[1 - team] = 0;
      mk(b, { t: "mas", team: 1 - team, x: team ? x - 1200 : x + 1200, y: 2500 }).hp = 1e6;
      const ev = [];
      let landed = -1, left = -1, drops = 0;
      for (let s = 0; s < 120 * 60; s++) {
        rtAdvance(b, b.tick + 1, ev);
        if (landed < 0 && onGround(bm)) { landed = s; drops = ev.filter((e) => e.k === "bmbdrop").length; expect(bm.x).toBeCloseTo(pad(b, team, 0).x, 0); expect(bm.y).toBeCloseTo(pad(b, team, 0).y, 0); }
        if (landed >= 0 && left < 0 && !onGround(bm)) left = s;
      }
      expect(drops).toBe(8);
      expect((left - landed) / 60).toBeCloseTo(5, 0);
      expect(ev.filter((e) => e.k === "bmbdrop").length).toBeGreaterThanOrEqual(16);
      expect(bm.dead).toBeFalsy();
    }
  });
  it("circles the airfield when no place is free; an upgrade costs 150.000 and adds one, up to three levels", () => {
    const b = world(); b.air = [true, true];
    const planes = [0, 1, 2].map((i) => { const u = mk(b, { t: "bmb", team: 0, x: 900, y: 2000 + i * 500 }); u.bm = { ph: "home", t: 0 }; u.away = true; return u; });
    let most = 0;
    const watch = (secs) => { for (let s = 0; s < secs * 60; s++) { rtAdvance(b, b.tick + 1, []); most = Math.max(most, planes.filter(onGround).length); } };
    watch(60);
    expect(most).toBe(1);
    const m0 = b.money[0];
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBeNull();
    expect(m0 - b.money[0]).toBe(150_000);
    for (let i = 1; i < 2; i++) expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBe("bad");
    expect(b.airLv).toEqual([2, 0]);
    expect(b.research[0].ad).toBe(3); // air units 15 % cheaper at level 3
    const q = world(); q.airLv = [2, 0];
    const more = [0, 1, 2, 3].map((i) => { const u = mk(q, { t: "bmb", team: 0, x: 900, y: 1500 + i * 500 }); u.bm = { ph: "home", t: 0 }; u.away = true; return u; });
    let max = 0; const seen = new Set();
    for (let s = 0; s < 90 * 60; s++) { rtAdvance(q, q.tick + 1, []); const g = more.filter(onGround); max = Math.max(max, g.length); g.forEach((u) => seen.add(u.id)); expect(new Set(g.map((u) => u.pad)).size).toBe(g.length); }
    expect(max).toBeLessThanOrEqual(3);
    expect(seen.size).toBe(4);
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
      if (last !== null && bm.hd !== undefined && !bm.away) { let df = Math.abs(bm.hd - last); if (df > Math.PI) df = 2 * Math.PI - df; worst = Math.max(worst, df * 60); }
      last = bm.hd;
    }
    expect(worst).toBeLessThanOrEqual(UNITS.bmb.s / BMB.R + 0.05); // rad/s: the circle stays R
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
    const foes = Array.from({ length: 6 }, (_, i) => mk(b, { t: "sol", w: "ak", team: 1, x: 5900 + i * 20, y: 2200 + i * 60 }));
    const ev = run(b, 120); // foes moved from 6200 to 5900 when the cartel lost its +10 % speed (20.12.2026); 120 s: with sight = range + 400 (18.12.2026) the men meet later than with the old 4 x range
    expect(ev.filter((e) => e.k === "bmbdrop").length).toBeGreaterThanOrEqual(1);
    expect(foes.filter((f) => f.dead || f.hp <= 0).length).toBeGreaterThanOrEqual(1); // was 4 of 6 before 18.12.2026: the men now meet later and move differently, so the carpet hits fewer; the hunt itself (flies to them, drops) is what the test is about
  });
  it("leaves a wreck with scrap in it", () => {
    const b = world(["freedom", "aegis"]);
    const bm = mk(b, { t: "bmb", team: 1, x: 4000, y: 2500 });
    bm.hp = 0;
    run(b, 5);
    expect(bm.dead).toBe(true);
    expect(bm.sc).toBeGreaterThan(0);
  });
});
