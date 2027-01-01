// The four tactical strikes of 01.01.2027 (tac-new.js): parachute drop, radar scan, drive-by, minefield.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { simUnit } from "../public/sim.js";
import { postEyes } from "../public/outpost.js";
import { JUMP, MINES, PARA, TAC_NEW, tacPlace } from "../public/tac-new.js";

const match = (f: string[], seed = 5) => { const b: any = (createRt as any)(seed, { alt: true, factions: f, tactics: [null, null] }); b.hold = null; b.sit = null; b.money = [9e9, 9e9]; b.units = []; return b; };
const run = (b: any, n: number) => { const all: any[] = []; for (let i = 0; i < n; i++) { const ev: any[] = []; (rtStep as any)(b, ev); all.push(...ev); } return all; };
const add = (b: any, t: string, w: string | undefined, team: number, x: number, y: number) => { const u: any = (simUnit as any)(b, { id: b.nid++, t, w, team, x, y }, 0); u.card = w || t; u.born = b.tick; b.units.push(u); return u; };
const go = (b: any, team: number, type: string, x: number, y: number) => (rtApply as any)(b, team, { type, x, y });

describe("who may use them", () => {
  it("drop: Terra Magnum, drive-by: La Familia, mines: Rebels, scan: everybody", () => {
    const own: Record<string, string> = { para: "aegis", drive: "cartel", mines: "freedom" };
    for (const f of ["aegis", "cartel", "krasny", "freedom"]) for (const k of Object.keys(TAC_NEW)) {
      const b = match([f, "krasny"]);
      expect(go(b, 0, k, b.w * 0.4, b.ch / 2), `${f} ${k}`).toBe(!own[k] || own[k] === f ? null : "faction");
    }
  });
  it("cost the price once and then have to cool down", () => {
    const b = match(["cartel", "krasny"]), m = b.money[0];
    expect(go(b, 0, "drive", b.w / 2, b.ch / 2)).toBeNull();
    expect(m - b.money[0]).toBe(50000);
    expect(go(b, 0, "drive", b.w / 2, b.ch / 2)).toBe("cool");
  });
});

describe("parachute drop", () => {
  it("ten seconds later six jump, five riflemen and one sniper, and land near the spot", () => {
    const b = match(["aegis", "krasny"]), x = b.w / 2, y = b.ch / 2;
    go(b, 0, "para", x, y);
    const before = run(b, PARA.delay * 60);
    expect(before.some((e) => e.k === "touch")).toBe(false);
    run(b, JUMP.length + 120);
    const men = b.units.filter((u: any) => u.team === 0 && (u.card === "ak" || u.card === "snp"));
    expect(men.map((u: any) => u.card).sort()).toEqual(["ak", "ak", "ak", "ak", "ak", "snp"]);
    for (const u of men) expect(Math.hypot(u.x - x, u.y - y)).toBeLessThan(900);
  });
  it("falls like a man: fast at first, then slowly under the canopy", () => {
    const speed = (i: number) => (JUMP[i - 1][0] - JUMP[i][0]) * 60;
    expect(speed(50)).toBeGreaterThan(speed(JUMP.length - 5) * 1.2);
    expect(speed(JUMP.length - 5) / 34).toBeCloseTo(5.2, 0); // m/s
  });
  it("never lands next to the enemy's end", () => {
    expect(tacPlace("para", 0, 11000, 11400)).toBe(11400 - PARA.end);
    expect(tacPlace("para", 1, 50, 11400)).toBe(PARA.end);
  });
});

describe("radar scan", () => {
  it("uncovers 50 m around the spot for 30 s, only for its own side", () => {
    const b = match(["krasny", "krasny"]), n = (t: number) => (postEyes as any)(b, t).filter((e: any) => e.r === 1700 && e.x === 9000).length;
    go(b, 1, "recon", 9000, 2000);
    expect([n(1), n(0)]).toEqual([1, 0]);
    run(b, 30 * 60 - 2); expect(n(1)).toBe(1);
    run(b, 4); expect(n(1)).toBe(0);
  });
});

describe("drive-by", () => {
  it("wipes out light infantry, hardly scratches a tank, and the riders leave", () => {
    const b = match(["cartel", "krasny"]), x = b.w / 2 + 1500, y = b.ch * 0.3, men: any[] = [];
    for (let i = 0; i < 20; i++) men.push(add(b, "sol", "rek", 1, x - 400 + (i % 5) * 200, y - 300 + ((i / 5) | 0) * 200));
    const tank = add(b, "zar", undefined, 1, x + 100, y);
    go(b, 0, "drive", x, y); run(b, 23 * 60);
    expect(men.filter((u) => !u.dead && u.hp > 0).length).toBeLessThanOrEqual(3);
    expect(tank.hp).toBeGreaterThan(tank.mh * 0.8);
    expect(b.units.some((u: any) => u.ride && !u.dead)).toBe(false); // who was shot stays as a wreck for a minute, like every vehicle
  });
});

describe("minefield", () => {
  const field = () => { const b = match(["freedom", "krasny"]), x = Math.round(b.w * 0.42), y = Math.round(b.ch / 2); expect(go(b, 0, "mines", x, y)).toBeNull(); run(b, MINES.arm * 60 + 10); return { b, x, y }; };
  it("lays a fixed number, unarmed for three seconds", () => {
    for (const [fx, fy] of [[0.42, 0.5], [0.3, 0.3], [0.5, 0.5], [0.6, 0.2]]) { const b = match(["freedom", "krasny"]); go(b, 0, "mines", Math.round(b.w * fx), Math.round(b.ch * fy)); run(b, 2); expect(b.tacs[0].mines, `${fx} ${fy}`).toHaveLength(MINES.n); } // also between houses
  });
  it("goes off under an enemy on foot, not under its own side and not under a helicopter", () => {
    for (const [t, w, team, blown] of [["sol", "rek", 1, true], ["sol", "gue", 0, false], ["vos", undefined, 1, false]] as const) {
      const { b } = field(), n = b.tacs[0].mines.length, m = b.tacs[0].mines[0], u = add(b, t, w as any, team, m.x, m.y), hp = u.hp;
      run(b, 2);
      expect(b.tacs[0].mines.length < n, `${t} ${team}`).toBe(blown);
      expect(u.hp < hp || !!u.dead, `${t} ${team}`).toBe(blown);
    }
  });
});

it("runs the same in every browser", () => {
  const play = () => { const b = match(["cartel", "freedom"], 9); go(b, 0, "drive", b.w / 2, b.ch / 2); go(b, 1, "mines", b.w / 2, b.ch / 2); for (let i = 0; i < 8; i++) add(b, "sol", i % 2 ? "uzi" : "gue", i % 2 ? 0 : 1, b.w / 2 + i * 60, b.ch / 2 - 200 + i * 50); run(b, 900); return JSON.stringify([b.units.map((u: any) => [u.id, u.x, u.y, u.hp]), b.tacs]); };
  expect(play()).toBe(play());
});
