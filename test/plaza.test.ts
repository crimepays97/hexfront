import { describe, it, expect } from "vitest";
import { vi } from "vitest";
vi.mock("../public/maps/classic-v3.js", () => import("./fixtures/classic-v3-square.js")); // the rules of the big square: Sand Canyon of 31.12.2026 has none, this is the map before it
// @ts-ignore plain JS modules
import { createRt, extortPer, baseIncome, workerPay } from "../public/rt.js";
// @ts-ignore
import { PLAZA, plazaStep } from "../public/plaza.js";
// @ts-ignore
import { simUnit, DT } from "../public/sim.js";
// @ts-ignore
import { SQUAD } from "../public/squad.js";
// @ts-ignore
import { unitPrice, UNIT_CARDS } from "../public/rt-cards.js";

const match = () => createRt(3, { factions: ["aegis", "cartel"], probe: true, alt: true });
const man = (b: any, team: number, at = 0) => { const z = b.plaza; const u = simUnit(b, { id: b.nid++, t: "sol", team, x: z.x0 + 100 + at, y: z.y0 + 100 }, 0); b.units.push(u); return u; };
/** Seconds of the square alone (nothing else of the match runs). */
const run = (b: any, secs: number) => { const ev: any[] = []; for (let i = 0, n = Math.round(secs / DT); i < n; i++) { b.tick++; plazaStep(b, ev); } return ev; };

describe("the big square of Classic Alternativ", () => {
  it("the match is played on the map: the square, the bazaar and the hospital", () => {
    const b = match();
    expect([b.w, b.ch]).toEqual([20400, 6100]);
    expect(b.plaza).toMatchObject({ x0: 9300, x1: 11100, y0: 1900, y1: 4200, own: -1 });
    for (const m of ["bazaar", "hospital"]) expect(b.city.filter((c: any) => c.model === m).length).toBe(1);
  });
  it("one unit takes it in 30 s, three in 10 s", () => {
    for (const [n, secs] of [[1, 30], [3, 10]]) {
      const b = match(); for (let i = 0; i < n; i++) man(b, 0, i * 40);
      run(b, secs - 0.5); expect(b.plaza.own).toBe(-1);
      run(b, 1); expect(b.plaza.own).toBe(0);
      expect(b.bonusOf).toEqual([true, false]);
    }
  });
  it("one enemy on it stops the taking for both", () => {
    const b = match(); man(b, 0); man(b, 0, 40); run(b, 5); const p = b.plaza.p; man(b, 1, 80);
    run(b, 60);
    expect(b.plaza).toMatchObject({ own: -1, both: true, p });
  });
  it("taken, it is locked for 90 s; then the other side can take it back", () => {
    const b = match(); const a = man(b, 0); run(b, PLAZA.secs + 0.2); a.dead = true; man(b, 1);
    run(b, PLAZA.lock - 1); expect(b.plaza.own).toBe(0);
    run(b, 1 + PLAZA.secs - 1); expect(b.plaza.own).toBe(0);
    run(b, 2); expect(b.plaza.own).toBe(1); expect(b.holder).toBe(1);
  });
  it("hospital heals 1 HP a second, bazaar takes 10 % off the price, only for the holder", () => {
    const b = match(), h = b.hz;
    for (let k = 0; k < h.ids.length; k++) if (h.mem[k].some((i: number) => ["bazaar", "hospital"].includes(b.city[i].model))) h.own[k] = 0;
    const own = man(b, 0), foe = man(b, 1, 4000); own.hp = foe.hp = 10;
    run(b, 3);
    expect([own.hp, foe.hp]).toEqual([13, 10]);
    expect(b.research[0].spot).toBeCloseTo(SQUAD.price * 0.9);
    expect(b.research[1].spot).toBe(SQUAD.price);
  });
  it("unit prices are whole thousands, with the bazaar too", () => {
    for (const key of UNIT_CARDS) for (const spot of [SQUAD.price, SQUAD.price * 0.9]) expect(unitPrice(key, "aegis", { spot }) % 1000).toBe(0);
  });
  it("the racketeer collects 200 $/s here, with his research 280 (Bene 30.12.2026); elsewhere as before", () => {
    expect([extortPer(match(), 1), extortPer({ research: [{ erpresserring: true, spot: SQUAD.price }] }, 0)]).toEqual([200, 280]);
    expect([extortPer({ research: [{}] }, 0), extortPer({ research: [{ erpresserring: true }] }, 0)]).toEqual([250, 350]);
  });
  it("the same base income for every faction here (Bene 02.01.2027), the old one elsewhere", () => {
    const base = (f: string, alt: boolean) => baseIncome(createRt(3, { factions: [f, "aegis"], probe: true, alt }), 0);
    expect(["aegis", "krasny", "freedom", "cartel"].map((f) => base(f, true))).toEqual([1000, 1000, 1000, 1000]);
    expect(["aegis", "krasny", "freedom", "cartel"].map((f) => base(f, false))).toEqual([1500, 1500, 1500, 3500]);
  });
  it("a worker of Terra Magnum and Nunca Voltar brings 200 $/s here, 400 elsewhere and for Krasny Vektor", () => {
    const pay = (f: string, alt: boolean) => workerPay(createRt(3, { factions: [f, "aegis"], probe: true, alt }), 0);
    expect([pay("aegis", true), pay("freedom", true), pay("krasny", true), pay("aegis", false), pay("freedom", false)]).toEqual([200, 200, 400, 400, 400]);
  });
  it("other modes have no square", () => {
    expect(createRt(3, { factions: ["aegis", "cartel"], probe: true }).plaza).toBeUndefined();
  });
});

describe("the holder of the square sees it at the side (Bene 27.12.2026)", () => {
  it("info window: bonus, lock, whose it is", async () => {
    // @ts-ignore no type file
    const { createRt } = await import("../public/rt.js"), { sitInfo } = await import("../public/sit-info.js");
    const b: any = createRt(3, { probe: true, alt: true, factions: ["aegis", "krasny"] }); b.plaza.own = 0; b.plaza.lock = b.tick + 90 * 60;
    const mine = sitInfo(b, 0, { key: "square", owner: 0 }, "de"), foe = sitInfo(b, 1, { key: "square", owner: 0 }, "en");
    expect(mine.title).toBe("Stadtplatz"); expect(mine.sheet).toContain("+10 %"); expect(mine.sheet).toContain("1:30"); expect(mine.sheet).toContain("Gehört dir"); expect(foe.sheet).toContain("The enemy holds the square");
  });
});
