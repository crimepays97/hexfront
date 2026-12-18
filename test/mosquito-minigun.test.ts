// Mosquito minigun (Bene 18.12.2026): 15 rounds a second with 5 damage (= 75 a second like the old 20 x 3.75) and a run-up of 1.5 s before the first round
// and whenever more than 3 s passed since it last had a target in range; the barrels already turn during the run-up.
import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS, MINI, MINIG } from "../public/sim.js";

const field = () => {
  const b: any = createRt(1, { factions: ["aegis", "krasny"], houses: false, city: false });
  b.units = [];
  const put = (t: string, team: number, x: number, w?: string) => { const u: any = simUnit(b, { id: b.nid++, t, w, team, x, y: 2500 }, 0); u.ret = 0; b.units.push(u); return u; };
  return { b, mini: put("mini", 0, 3000), put };
};
const run = (b: any, ticks: number) => { const ev: any[] = []; for (let i = 0; i < ticks; i++) stepBattle(b, ev); return ev; };
const shots = (ev: any[]) => ev.filter((e) => e.k === "fire").length;

describe("Mosquito minigun", () => {
  it("fires 15 rounds a second with 5 damage: the old 75 a second", () => {
    expect(UNITS.mini.d).toBe(5);
    expect(UNITS.mini.d / UNITS.mini.cd).toBeCloseTo(75, 6);
    expect(MINI).toEqual({ warm: 90, gap: 180 });
  });
  it("runs up 1.5 s before the first round, the barrels turn meanwhile", () => {
    const { b, mini, put } = field();
    const foe = put("sol", 1, 3500, "ak"); foe.hp = foe.mh = 1e7; foe.cd = 1e9;
    const ev = run(b, 80);
    expect(shots(ev)).toBe(0);
    expect(ev.filter((e) => e.k === "spin").length).toBe(1);
    expect(mini.spn).toBeGreaterThan(0.5);
    const ev2 = run(b, 60);
    expect(shots(ev2)).toBeGreaterThanOrEqual(8); // 15 a second after that
    expect(shots(ev2)).toBeLessThanOrEqual(15);
  });
  it("needs no new run-up when the next target comes within 3 s, but after more than 3 s", () => {
    const { b, mini, put } = field();
    const f1 = put("sol", 1, 3500, "ak"); f1.hp = f1.mh = 1e7; f1.cd = 1e9;
    run(b, 150); // warm and firing
    f1.x = 11000; // far away: no target in range or sight
    run(b, 100); // 1.7 s without a target: still warm
    const f2 = put("sol", 1, 3500, "ak"); f2.hp = f2.mh = 1e7; f2.cd = 1e9;
    const ev = run(b, 30);
    expect(ev.filter((e) => e.k === "spin").length).toBe(0);
    expect(shots(ev)).toBeGreaterThan(0);
    f2.x = 11000;
    run(b, 200); // 3.3 s alone
    const f3 = put("sol", 1, 3500, "ak"); f3.hp = f3.mh = 1e7; f3.cd = 1e9;
    const ev3 = run(b, 80);
    expect(ev3.filter((e) => e.k === "spin").length).toBe(1);
    expect(shots(ev3)).toBe(0);
    expect(mini.wu).toBeGreaterThan(0);
  });
  it("the turret swings 60 degrees in all: inside it only the gun turns, beyond it the hull follows", () => {
    expect(MINIG.arc).toBeCloseTo(Math.PI / 6, 6);
    const a = field();
    a.mini.a = 0;
    const f1 = a.put("sol", 1, 3000 + 600 * Math.cos(0.4), "ak"); f1.y = 2500 + 600 * Math.sin(0.4); f1.hp = f1.mh = 1e7; f1.cd = 1e9; // 23 degrees off the hull: inside the arc
    run(a.b, 120);
    expect(Math.abs(a.mini.a ?? 0)).toBeLessThan(0.05);
    expect(Math.abs(a.mini.go)).toBeGreaterThan(0.3);
    const c = field();
    c.mini.a = 0;
    const f2 = c.put("sol", 1, 3000, "ak"); f2.y = 2500 + 600; f2.hp = f2.mh = 1e7; f2.cd = 1e9; // 90 degrees off: the hull must turn
    const ev = run(c.b, 300);
    expect(Math.abs(c.mini.go)).toBeLessThanOrEqual(MINIG.arc + 1e-6);
    expect(Math.abs(c.mini.a)).toBeGreaterThan(0.8);
    expect(shots(ev)).toBeGreaterThan(5);
  });
  it("the gun swings at half the old speed, softly: it speeds up, slows down and stops without a jerk", () => {
    expect(MINIG.gun).toBe(1.1);
    const a = field(); a.mini.a = 0;
    const f = a.put("sol", 1, 3000, "ak"); f.y = 2500 + 600; f.x = 3000 + 600 * Math.cos(0.5); f.y = 2500 + 600 * Math.sin(0.5); f.hp = f.mh = 1e7; f.cd = 1e9; // 0.5 rad off
    const go: number[] = [];
    for (let i = 0; i < 90; i++) { run(a.b, 1); go.push(a.mini.go ?? 0); }
    const v = go.map((x, i) => (i ? x - go[i - 1] : x) * 60);
    expect(Math.max(...v)).toBeLessThanOrEqual(1.1 + 1e-6);
    expect(v[0]).toBeLessThan(0.2); // starts gently
    expect(go[go.length - 1]).toBeCloseTo(0.5, 2); // arrives on the target
    const acc = v.slice(1).map((x, i) => Math.abs(x - v[i]) * 60);
    expect(Math.min(...v)).toBeGreaterThan(-0.05); // never swings back past the target
    expect(Math.max(...acc)).toBeLessThan(6); // no jumps in speed
  });
});
