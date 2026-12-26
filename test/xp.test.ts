import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, deployCost, rtAdvance, rtApply, rtEntry, rtPreview, rtValid } from "../public/rt.js";
// @ts-ignore
import { statsFor } from "../public/sim.js";
// @ts-ignore
import { vetStep } from "../public/probe-army.js";
// @ts-ignore
import { levelCost, needOf, typeInfo } from "../public/type-levels.js";
// @ts-ignore
import { XP } from "../public/xp.js";
// @ts-ignore
import { hotbar } from "../public/hotbar.js";

const make = (factions = ["aegis", "krasny"]) => { const b = createRt(3, { factions, probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; return b; };
const buy = (b: any, p: number, units: any) => { const n = b.units.length; expect(rtApply(b, p, { type: "deploy", units })).toBeNull(); rtAdvance(b, b.tick + 1, []); return b.units.slice(n); };
const step = (b: any) => { const ev: any[] = []; b.tick = 6; vetStep(b, ev); return ev; };

describe("levels of unit types in the new Classic", () => {
  it("a kill is worth its price to the killer's type, a loss a quarter to its own", () => {
    const b = make(), [ak] = buy(b, 0, { ak: 1 }), [zar] = buy(b, 1, { zar: 1 });
    zar.dead = true; zar.killer = ak.id; step(b);
    const v = b.tx[0].ak;
    expect(v).toBeGreaterThan(0); expect(b.tx[1].zar).toBeCloseTo(v * XP.loss); expect(Object.keys(b.tx[0])).toEqual(["ak"]);
    step(b); expect(b.tx[0].ak).toBe(v); // counted once
  });
  it("needs XP and money; the XP stay the same, the money rises with every other type", () => {
    const b = make();
    expect([needOf("ak", "aegis", 2), needOf("ak", "aegis", 3), levelCost("ak", "aegis", 2), levelCost("ak", "aegis", 3)]).toEqual([600, 1800, 60000, 120000]);
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBe("xp");
    b.tx[0].ak = b.tx[0].gl = 1e9; const gl = typeInfo(b, 0, "gl");
    const m = b.money[0]; expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBeNull(); expect(m - b.money[0]).toBe(60000);
    expect(typeInfo(b, 0, "gl")).toMatchObject({ next: gl.next, cost: gl.cost * 1.25 });
    b.money[0] = 0; expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBe("money"); b.money[0] = 1e8;
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBeNull(); expect(typeInfo(b, 0, "ak")).toMatchObject({ lv: 3, next: null });
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBe("bad");
  });
  it("lifts the living without healing them, new ones appear on the level and cost more", () => {
    const b = make(), [u, o] = buy(b, 0, { ak: 1, gl: 1 }), s = statsFor(b, u).s, mh = u.mh, price = deployCost(b, 0, { ak: 1 }).m;
    u.hp = 10; b.tx[0].ak = 1e9; rtApply(b, 0, { type: "lvup", key: "ak" }); const ev = step(b);
    expect(ev.filter((e) => e.k === "lvl").map((e) => e.u.id)).toEqual([u.id]);
    expect([u.xl, u.hp, o.xl, b.stat[u.id].lv]).toEqual([2, 10, undefined, 2]); expect(u.mh).toBeCloseTo(mh * 1.2);
    rtApply(b, 0, { type: "lvup", key: "ak" }); step(b); expect(u.mh).toBeCloseTo(mh * 1.4); expect(statsFor(b, u).s).toBeCloseTo(s * (1 + 2 * XP.spd));
    expect(deployCost(b, 0, { ak: 1 }).m).toBe(Math.round((price * 1.3) / 1000) * 1000);
    const [n] = buy(b, 0, { ak: 1 }); expect(n.xl).toBe(3); expect(n.hp).toBeCloseTo(n.mh); expect(n.mh).toBeCloseTo(mh * 1.4);
  });
  it("a preview of the order leaves the match alone", () => {
    const b = make(); b.tx[0].ak = 1e9; const p = rtPreview(b, 0, [{ type: "lvup", key: "ak" }]);
    expect([typeInfo(p, 0, "ak").lv, typeInfo(b, 0, "ak").lv, b.money[0]]).toEqual([2, 1, 1e8]);
  });
  it("only a unit with five own kills gets a name, once", () => {
    const b = make(), [u] = buy(b, 0, { ak: 1 });
    b.stat[u.id] = { dmg: 0, kills: 4 }; expect(step(b)).toEqual([]); b.stat[u.id].kills = 5; expect(step(b).map((e) => e.k)).toEqual(["named"]); expect(step(b)).toEqual([]); expect([u.nm, u.xl]).toEqual([1, undefined]);
  });
  it("checks the shape of the order", () => {
    for (const key of ["bos", "med", "mg", "nope", undefined, "__proto__"]) expect(rtValid({ type: "lvup", key }), String(key)).toBe(false);
    expect(rtEntry(5, 0, { type: "lvup", key: "ak", x: 1 })).toEqual({ tick: 5, team: 0, a: { type: "lvup", key: "ak" } });
  });
  it("every card shows the bar, a full one the button", () => {
    const b = make(); b.tx[0].ak = 30000; b.tx[0].gl = 1e9;
    const h = hotbar({ faction: "aegis", research: b.research[0], lang: "de", money: 1e8, chips: 0, scrap: 0, queue: {}, maxQueue: 30, live: true, level: (k: string) => typeInfo(b, 0, k) }), card = (k: string) => h.split('data-card="' + k + '"')[1].split("</button>")[0];
    expect(card("ak")).toContain("width:50%"); expect(card("ak")).not.toContain("data-lvup"); expect(card("gl")).toContain('data-lvup="gl"');
  });
  it("leaves Endless Spawn 20s with its veterans", () => {
    const b = createRt(3, { factions: ["aegis", "krasny"], probe: true }), u: any = { id: 901, t: "sol", w: "ak", team: 0, x: 500, y: 500, hp: 100, mh: 100, born: 0 };
    b.units.push(u); b.stat[901] = { dmg: 0, kills: 5 }; step(b);
    expect([u.vet, u.xl, b.tx]).toEqual([1, undefined, undefined]);
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBe("bad");
  });
});
