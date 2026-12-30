import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore
import { simUnit, stepBattle, UNITS } from "../public/sim.js";
// @ts-ignore
import { cardPrice, chipPrice, unitOpen, TIER } from "../public/rt-cards.js";

const field = (foeT: string) => {
  const b: any = createRt(1, { factions: ["krasny", "aegis"], houses: false, city: false });
  b.units = [];
  const vos = simUnit(b, { id: b.nid++, t: "vos", team: 0, x: 3000, y: 2500 }, 0);
  const foe = simUnit(b, { id: b.nid++, t: foeT, w: foeT === "sol" ? "ak" : undefined, team: 1, x: 3700, y: 2500 }, 0);
  b.units.push(vos, foe);
  return { b, vos, foe };
};
const run = (b: any, secs: number) => { const ev: any[] = []; for (let i = 0; i < secs * 60; i++) { const part: any[] = []; stepBattle(b, part); ev.push(...part); } return ev; };

describe("Vostok-7", () => {
  it("is a Tier III card of Krasny Vektor with 30 chips", () => {
    expect(UNITS.vos).toMatchObject({ s: 120, r: 2720, d: 5, cd: 0.1, fuel: 10, pods: { n: 4, d: 125, splash: 100, cd: 5 } });
    expect([TIER.vos, chipPrice("vos")]).toEqual([3, 30]);
    expect(unitOpen("vos", "krasny") && !unitOpen("vos", "aegis")).toBe(true);
    const b = createRt(1, { factions: ["krasny", "aegis"] });
    b.money = [5_000_000, 0]; b.chips = [100, 0];
    expect(rtApply(b, 0, { type: "queue", key: "vos", d: 1 })).toBeNull();
    expect(cardPrice("vos")).toBe(800_000);
  });
  it("fires a volley of 4 rockets 0.15 s apart every 5 s", () => {
    const { b, foe } = field("kol");
    foe.ret = 0; foe.hp = foe.mh = 99999;
    const rk = run(b, 5.8).filter((e) => e.k === "rkt");
    expect(rk.length).toBe(8);
    expect(rk[0].flat).toBe(1);
    expect(Math.sign(rk[0].y0 - 2500)).not.toBe(Math.sign(rk[1].y0 - 2500)); // left pod, right pod
  });
  it("hits aircraft with the rockets too, and the machine gun hurts", () => {
    const { b, foe } = field("dro");
    foe.ret = 0; foe.y = 2500;
    const hp = foe.hp;
    run(b, 3);
    expect(foe.hp).toBeLessThan(hp - 100);
  });
  it("does not fire beyond 2720 (80 m)", () => {
    const { b, foe } = field("kol");
    foe.x = 7020;
    expect(run(b, 1.5).filter((e) => e.k === "rkt").length).toBe(0);
  });
});
