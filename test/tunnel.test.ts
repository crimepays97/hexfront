// The Rebels' tunnel (docs/packages/tunnel.md): entrance + exit as one emplacement, dug by diggers, used by own infantry only, one way, nobody can shoot it.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtAdvance, rtApply, rtEntry, rtValid, RT, fortCheck } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS, WEAPONS } from "../public/sim.js";
// @ts-ignore
import { TUN, tunPrice } from "../public/tunnel.js";
// @ts-ignore
import { FORT_CARDS, UNIT_FACTION, fortOpen } from "../public/rt-cards.js";

const run = (b: any, secs: number) => rtAdvance(b, b.tick + Math.round(secs * 60));
const world = (facs: any = ["freedom", "aegis"]) => { const b: any = createRt(5, { factions: facs, houses: false, city: false }); b.units = []; b.money = [9e8, 9e8]; b.chips = [1e6, 1e6]; b.oil = [9999, 9999]; return b; };
const put = (b: any, w: string, team: number, x: number, y: number, extra: any = {}) => {
  const u: any = simUnit(b, { id: b.nid++, t: "sol", w, team, x, y }, 0);
  u.born = b.tick; u.cd = 999; Object.assign(u, extra);
  b.units.push(u);
  return u;
};
const dig = (b: any, x2 = 1900, y2 = 2500, x = 900, y = 2500) => {
  // a unit of team 0 first, so that the build zone reaches the entrance
  put(b, "ak", 0, x + 300, y);
  const err = rtApply(b, 0, { type: "fort", key: "tun", x, y, x2, y2 });
  return err;
};

describe("Rebels' tunnel", () => {
  it("is the Rebels' alone, costs 5.000 per started 100, 200 to 3000 long, counts as one emplacement", () => {
    expect(FORT_CARDS).toContain("tun");
    expect(fortOpen("tun", "freedom")).toBe(true);
    expect(fortOpen("tun", "aegis")).toBe(false);
    expect(fortOpen("tun", undefined)).toBe(false);
    expect(tunPrice(1000)).toBe(50_000);
    expect(tunPrice(2000)).toBe(100_000);
    expect(tunPrice(3000)).toBe(150_000);
    expect(tunPrice(250)).toBe(15_000);
    const a = world(["aegis", "freedom"]); put(a, "ak", 0, 1200, 2500);
    expect(rtApply(a, 0, { type: "fort", key: "tun", x: 900, y: 2500, x2: 1900, y2: 2500 })).toBe("faction");
    const b = world(); const m = b.money[0];
    expect(dig(b)).toBeNull();
    expect(m - b.money[0]).toBe(50_000);
    expect(b.units.filter((u: any) => u.t === "tun")).toHaveLength(1);
    expect(b.units.filter((u: any) => u.t === "tux")).toHaveLength(1);
    const c = world(); put(c, "ak", 0, 1200, 2500);
    expect(rtApply(c, 0, { type: "fort", key: "tun", x: 900, y: 2500, x2: 4000, y2: 2500 })).toBe("long");
    expect(rtApply(c, 0, { type: "fort", key: "tun", x: 900, y: 2500, x2: 1000, y2: 2500 })).toBe("short");
    expect(rtValid({ type: "fort", key: "tun", x: 1, y: 1 })).toBe(false);
    expect(rtEntry(1, 0, { type: "fort", key: "tun", x: 900.4, y: 2500, x2: 1900.2, y2: 2500 })).toMatchObject({ a: { x2: 1900, y2: 2500 } });
  });
  it("the entrance can be shot (100 HP) and takes the whole tunnel with it; the exit cannot be shot", () => {
    expect(UNITS.tun.hp).toBe(100);
    expect(UNITS.tun.wire).toBeUndefined();
    expect(UNITS.tux.wire).toBe(1);
    const b = world(); dig(b);
    const e = b.units.find((u: any) => u.t === "tun"), x = b.units.find((u: any) => u.t === "tux");
    e.dug = e.len; delete x.ghost; delete e.ghost; // a finished tunnel
    const dg = put(b, "ak", 0, e.x + 20, e.y); run(b, 1); // a man inside, walking
    expect(b.tun.length).toBe(1);
    const foe = put(b, "ak", 1, e.x + 400, e.y, { cd: 0 });
    run(b, 10);
    expect(e.hp <= 0 || e.dead || e.home).toBe(true); // shot down
    run(b, 0.5);
    expect(x.home || x.dead).toBe(true); // the exit goes with it
    expect(b.tun.length).toBe(0);
    expect(b.units.includes(dg)).toBe(true); // the man inside came up where he went in
    expect(foe.hp).toBeGreaterThan(0);
  });
  it("a digger dies with the entrance when it is shot down before the tunnel is through", () => {
    const b = world(); dig(b);
    const e = b.units.find((u: any) => u.t === "tun");
    const dg = put(b, "grb", 0, e.x + 20, e.y); run(b, 1);
    expect(b.tun.length).toBe(1);
    expect(e.dug).toBeLessThan(e.len);
    put(b, "ak", 1, e.x + 400, e.y, { cd: 0 });
    run(b, 10);
    expect(e.hp <= 0 || e.dead).toBe(true);
    expect(b.tun.length).toBe(0);
    expect(b.units.includes(dg)).toBe(false); // gone for good, not up at the entrance
  });
  it("tearing the unfinished tunnel down lets the digger come up again", () => {
    const b = world(); dig(b);
    const e = b.units.find((u: any) => u.t === "tun");
    const dg = put(b, "grb", 0, e.x + 20, e.y); run(b, 1);
    expect(rtApply(b, 0, { type: "demolish", id: e.id })).toBeNull();
    run(b, 0.5);
    expect(b.units.includes(dg)).toBe(true);
  });
  it("the entrance may be placed ahead of every own unit; both ends are a ghost until the digger is in and the tunnel is through", () => {
    const b = world(); // no own unit at all
    expect(rtApply(b, 0, { type: "fort", key: "tun", x: 5000, y: 2500, x2: 6000, y2: 2500 })).toBeNull();
    const e = b.units.find((u: any) => u.t === "tun"), x = b.units.find((u: any) => u.t === "tux");
    expect(e.ghost).toBe(true); expect(x.ghost).toBe(true);
    expect(e.cons ?? 0).toBe(0);
    const foe = put(b, "ak", 1, e.x + 300, e.y, { cd: 0 });
    run(b, 10);
    expect(e.hp).toBe(UNITS.tun.hp); // a ghost cannot be hit
    const g = put(b, "grb", 0, e.x + 20, e.y); run(b, 1);
    expect(e.ghost).toBeUndefined(); // the digger is in: built
    expect(x.ghost).toBe(true); // the exit not yet
    run(b, 25);
    expect(e.dug).toBe(e.len);
    expect(x.ghost).toBeUndefined();
    expect(b.units.includes(g)).toBe(true);
    expect(foe.hp).toBeGreaterThan(0);
  });
  it("an enemy near only the exit does not shoot it", () => {
    const b = world(); dig(b); run(b, 6);
    const x = b.units.find((u: any) => u.t === "tux");
    put(b, "ak", 1, x.x + 300, x.y, { cd: 0 });
    run(b, 15);
    expect(x.hp).toBe(UNITS.tux.hp);
  });
  it("a digger at the unfinished entrance goes under and digs 50 a second", () => {
    expect(WEAPONS.grb).toMatchObject({ d: 5, cd: 0.3, r: 1870, s: 65 });
    const b = world(); dig(b);
    const e = b.units.find((u: any) => u.t === "tun");
    expect(e.ghost).toBe(true); // built only when the digger is in
    const g = put(b, "grb", 0, e.x + 20, e.y);
    run(b, 0.2);
    expect(b.units.includes(g)).toBe(false); // underground: out of the list
    run(b, 10);
    expect(e.dug).toBeGreaterThan(450); expect(e.dug).toBeLessThan(550);
    put(b, "grb", 0, e.x + 20, e.y);
    const d0 = e.dug; run(b, 1);
    expect(e.dug - d0).toBeGreaterThan(95); // two diggers: 100 a second
  });
  it("the entrance draws a digger from 500 away: he walks there, then goes under", () => {
    const b = world(); dig(b); run(b, 6);
    const e = b.units.find((u: any) => u.t === "tun");
    const g = put(b, "grb", 0, e.x + 400, e.y + 100);
    run(b, 1);
    expect(b.units.includes(g)).toBe(true); // still walking
    expect(Math.hypot(g.x - e.x, g.y - e.y)).toBeLessThan(400);
    run(b, 6);
    expect(b.units.includes(g)).toBe(false); // underground
    const far = put(b, "grb", 0, e.x + 900, e.y);
    run(b, 1);
    expect(Math.hypot(far.x - e.x, far.y - e.y)).toBeGreaterThan(700); // beyond 500 it is not drawn
  });
  it("in the finished tunnel the base speed is 100 % higher plus the marching bonus (only there, not afterwards)", () => {
    const b = world(); dig(b); run(b, 6);
    const e = b.units.find((u: any) => u.t === "tun");
    put(b, "grb", 0, e.x + 20, e.y); run(b, 30);
    expect(e.dug).toBe(e.len);
    const s = put(b, "ak", 0, e.x + 20, e.y); run(b, 0.3);
    expect(b.tun.length).toBe(1);
    expect(b.tun[0].v).toBeCloseTo(65 * 2 + 115, 5); // base speed doubled, the marching bonus added
  });
  it("when it is dug the diggers come up at the exit, and own infantry now uses it at twice its base speed plus the marching bonus", () => {
    const b = world(); dig(b); run(b, 6);
    const e = b.units.find((u: any) => u.t === "tun");
    const g = put(b, "grb", 0, 1100, 2500);
    run(b, 21); // 1000 at 50 a second
    expect(e.dug).toBe(e.len);
    expect(g.dead).toBe(false);
    expect(b.units.includes(g)).toBe(true);
    expect(g.x).toBeGreaterThan(1850); // up at the exit (and already on the way on)
    const s = put(b, "ak", 0, 950, 2500); // walks into the entrance
    run(b, 0.3);
    expect(b.units.includes(s)).toBe(false);
    run(b, 11); // 1000 at 65 x 2 + 115 = 245 a second: 4 s, so 11 s is plenty
    expect(b.units.includes(s)).toBe(true);
    expect(s.x).toBeGreaterThan(1800);
  });
  it("nobody can hit a man underground, and the enemy cannot use the tunnel or go the other way", () => {
    const b = world(); dig(b); run(b, 6);
    const e = b.units.find((u: any) => u.t === "tun");
    put(b, "grb", 0, 1100, 2500); run(b, 21);
    const foe = put(b, "ak", 1, 950, 2500);
    run(b, 1);
    expect(b.units.includes(foe)).toBe(true); // an enemy walks past the entrance, not into it
    const back = put(b, "ak", 0, 1900, 2500); // at the exit: no way back
    run(b, 1);
    expect(b.units.includes(back)).toBe(true);
    b.units = b.units.filter((u: any) => u !== foe);
    const s = put(b, "ak", 0, 950, 2500); run(b, 0.3);
    const sx = b.tun.length; expect(sx).toBe(1);
    expect(b.units.some((u: any) => u === s)).toBe(false);
    expect(b.tun[0].u.hp).toBeGreaterThan(0);
  });
  it("tearing it down returns half the price, takes both ends away and brings the men up at the entrance", () => {
    const b = world(); dig(b); run(b, 6);
    const e = b.units.find((u: any) => u.t === "tun"), x = b.units.find((u: any) => u.t === "tux");
    const g = put(b, "grb", 0, 1100, 2500); run(b, 1);
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "demolish", id: x.id })).toBeNull(); // the exit counts too
    run(b, 1);
    expect(e.home).toBe(true); expect(x.home).toBe(true);
    expect(b.money[0] - m).toBeGreaterThanOrEqual(25_000);
    expect(b.units.includes(g)).toBe(true);
  });
});
