import { describe, expect, it } from "vitest";
import { UNITS, WEAPONS } from "../public/sim.js";
import * as P from "../public/price.js";
import type { PriceCard, PriceState } from "../public/price.js";
import * as R from "../src/game/rules";
import { Action, applyAction, createGame, Game, startIfFull, Team } from "../src/game/rules";

function started(money = 10_000_000): Game {
  const g = createGame();
  g.players = [{ name: "Ada", token: "a" }, { name: "Bob", token: "b" }];
  startIfFull(g);
  g.sup = [money, money];
  return g;
}
const run = (g: Game, ...a: Action[]) => a.reduce((s, x) => applyAction(s, 0 as Team, x), g);
/** The client-side state (what view() gives the browser). */
const stateOf = (g: Game, seat: Team = 0): PriceState => ({
  base: g.army[seat].filter((u) => u.at !== "field"),
  field: g.army[seat].filter((u) => u.at === "field"),
  stock: g.stock[seat],
  lv: g.lv[seat],
  workers: g.workers[seat],
  factory: g.factory[seat],
  eco: g.eco[seat],
  strike: g.strike[seat],
  sup: g.sup[seat],
});
/** Money spent by a list of actions. */
const spent = (g: Game, ...a: Action[]) => g.sup[0] - run(g, ...a).sup[0];
const price = (g: Game, card: PriceCard, qty = 1) => P.totalPrice(card, qty, stateOf(g)).total;

describe("price: constants mirror rules.ts", () => {
  it("matches", () => {
    expect(P.SOLDIER_COST).toBe(10_000);
    expect(P.SOLDIER_COST).toBe(R.price("sol"));
    expect(P.WORKER).toMatchObject({ cost: R.WORKER_COST, pay: R.WORKER_PAY, max: R.MAX_WORKERS });
    expect(P.FACTORY.cost).toBe(R.FACTORY_COST);
    expect(P.FACTORY.upgrade).toBe(R.FACTORY_UPGRADE);
    expect(P.FACTORY.max).toBe(R.FACTORY_MAX);
    expect(P.FACTORY.upkeep).toBe(R.FACTORY_UPKEEP);
    expect(P.FACTORY.capacity(2)).toBe(R.capacity(2));
    expect(P.ECO_COST).toBe(R.ECO_COST);
    expect(P.STRIKE_COST).toBe(R.STRIKE_COST);
    expect(P.MAX_SOLDIERS).toBe(R.MAX_SOLDIERS);
    expect(P.MAX_VEHICLES).toBe(R.MAX_VEHICLES);
    expect(P.MAX_LEVEL).toBe(R.MAX_LEVEL);
    for (const l of [1, 2]) expect(P.upgradeCost(l)).toBe(R.upgradeCost(l));
  });
  it("uses the real unit and weapon prices", () => {
    expect(price(started(), { kind: "weapon", w: "ak" })).toBe(WEAPONS.ak.c);
    expect(price(started(), { kind: "weapon", w: "m16" })).toBe(100_000);
    expect(price(started(), { kind: "weapon", w: "sg" })).toBe(60_000);
    expect(UNITS.kol.c).toBe(500_000);
  });
});

describe("price: card price equals the money the server takes", () => {
  it("soldier x1/x5/x10", () => {
    for (const n of [1, 5, 10]) {
      const g = started();
      expect(price(g, { kind: "soldier" }, n)).toBe(spent(g, { type: "recruit", n }));
      expect(price(g, { kind: "soldier" }, n)).toBe(n * 10_000);
    }
  });
  it("weapon x1/x5/x10 for every weapon", () => {
    for (const w of Object.keys(WEAPONS) as ("ak" | "m16" | "sg")[])
      for (const n of [1, 5, 10]) {
        const g = started();
        expect(price(g, { kind: "weapon", w }, n)).toBe(spent(g, { type: "weapons", w, n }));
      }
  });
  it("worker", () => {
    const g = started();
    expect(price(g, { kind: "worker" }, 5)).toBe(spent(g, { type: "hire", n: 5 }));
  });
  it("kit without stock: soldier + weapon", () => {
    const g = started();
    const plan = P.kitPlan("ak", 5, stateOf(g));
    expect(plan.ok).toBe(true);
    expect(plan.actions).toEqual([{ type: "recruit", n: 5 }, { type: "weapons", w: "ak", n: 5 }, { type: "arm", w: "ak", n: 5 }]);
    const after = run(g, ...(plan.actions as Action[]));
    expect(g.sup[0] - after.sup[0]).toBe(plan.total);
    expect(plan.total).toBe(5 * 10_000 + 5 * 50_000);
    // all five are armed and in the yard
    expect(after.army[0].filter((u) => u.w === "ak").length).toBe(5);
    expect(after.stock[0].ak ?? 0).toBe(0);
  });
  it("kit with stock: the stock is deducted", () => {
    let g = run(started(), { type: "weapons", w: "m16", n: 3 });
    let plan = P.kitPlan("m16", 3, stateOf(g));
    expect(plan.actions.map((a) => a.type)).toEqual(["recruit", "arm"]); // no weapons action
    expect(plan.total).toBe(30_000);
    expect(g.sup[0] - run(g, ...(plan.actions as Action[])).sup[0]).toBe(30_000);
    plan = P.kitPlan("m16", 5, stateOf(g));
    expect(plan.actions).toEqual([{ type: "recruit", n: 5 }, { type: "weapons", w: "m16", n: 2 }, { type: "arm", w: "m16", n: 5 }]);
    expect(plan.total).toBe(5 * 10_000 + 2 * 100_000);
    expect(g.sup[0] - run(g, ...(plan.actions as Action[])).sup[0]).toBe(plan.total);
    // existing unarmed soldiers in the yard do not break the kit
    g = run(g, { type: "recruit", n: 2 });
    plan = P.kitPlan("m16", 3, stateOf(g));
    const after = run(g, ...(plan.actions as Action[]));
    expect(g.sup[0] - after.sup[0]).toBe(plan.total);
    expect(after.army[0].filter((u) => u.w === "m16").length).toBe(3);
  });
  it("vehicle with full crew: price = vehicle", () => {
    for (const t of ["kol", "mor", "dro", "flak", "mini", "mg"] as const) {
      const g = run(started(), { type: "recruit", n: 3 });
      expect(price(g, { kind: "vehicle", t })).toBe(UNITS[t].c);
      expect(spent(g, { type: "buy", t })).toBe(UNITS[t].c);
    }
  });
  it("vehicle with missing crew: vehicle + missing soldiers x 10.000", () => {
    for (const [t, have] of [["kol", 0], ["kol", 1], ["dro", 0], ["flak", 1], ["mini", 0]] as const) {
      const g = have ? run(started(), { type: "recruit", n: have }) : started();
      const plan = P.vehiclePlan(t, stateOf(g));
      const miss = (UNITS[t].crew ?? 0) - have;
      expect(plan.total).toBe(UNITS[t].c + miss * 10_000);
      expect(P.totalPrice({ kind: "vehicle", t }, 1, stateOf(g)).soldiers).toBe(miss);
      const after = run(g, ...(plan.actions as Action[]));
      expect(g.sup[0] - after.sup[0]).toBe(plan.total);
      expect(after.army[0].filter((u) => u.t === t).length).toBe(1);
    }
  });
  it("armed soldiers do not count as crew", () => {
    const g = run(started(), { type: "recruit", n: 3 }, { type: "weapons", w: "ak", n: 3 }, { type: "arm", w: "ak", n: 3 });
    expect(P.freeMen(stateOf(g))).toBe(0);
    expect(price(g, { kind: "vehicle", t: "kol" })).toBe(500_000 + 30_000);
    const plan = P.vehiclePlan("kol", stateOf(g));
    expect(g.sup[0] - run(g, ...(plan.actions as Action[])).sup[0]).toBe(plan.total);
  });
  it("research level 1 -> 2 -> 3, then max", () => {
    let g = started();
    expect(price(g, { kind: "research", t: "kol" })).toBe(spent(g, { type: "upgrade", t: "kol" }));
    expect(price(g, { kind: "research", t: "kol" })).toBe(500_000);
    g = run(g, { type: "upgrade", t: "kol" });
    expect(price(g, { kind: "research", t: "kol" })).toBe(1_000_000);
    expect(spent(g, { type: "upgrade", t: "kol" })).toBe(1_000_000);
    g = run(g, { type: "upgrade", t: "kol" });
    expect(P.totalPrice({ kind: "research", t: "kol" }, 1, stateOf(g)).blocked).toBe("max");
    expect(P.levelBonusPercent()).toBe(35);
  });
  it("buildings and strike", () => {
    let g = started();
    expect(price(g, { kind: "building", b: "factory" })).toBe(spent(g, { type: "factory" }));
    expect(price(g, { kind: "building", b: "eco" })).toBe(spent(g, { type: "eco" }));
    expect(price(g, { kind: "strike" })).toBe(spent(g, { type: "strike" }));
    g = run(g, { type: "factory" });
    expect(price(g, { kind: "building", b: "factory" })).toBe(spent(g, { type: "factory" }));
    expect(price(g, { kind: "building", b: "factory" })).toBe(750_000);
    g = run(g, { type: "eco" }, { type: "strike" });
    expect(P.totalPrice({ kind: "building", b: "eco" }, 1, stateOf(g)).blocked).toBe("owned");
    expect(P.totalPrice({ kind: "strike" }, 1, stateOf(g)).blocked).toBe("owned");
  });
});

describe("price: limits and affordability", () => {
  it("affordability reports what is missing", () => {
    expect(P.affordability(60_000, 100_000)).toEqual({ ok: true, missing: 0 });
    expect(P.affordability(60_000, 48_000)).toEqual({ ok: false, missing: 12_000 });
  });
  it("kitPlan refuses without money and does not act", () => {
    const g = started(200_000);
    const s = stateOf(g);
    const plan = P.kitPlan("ak", 10, s);
    expect(plan).toMatchObject({ ok: false, reason: "money", actions: [] });
    expect(plan.total).toBe(600_000);
    expect(P.affordability(plan.total, g.sup[0]).missing).toBe(400_000);
  });
  it("soldier limit 60: kit and vehicle crew are blocked before the server says full", () => {
    let g = started(100_000_000);
    for (let i = 0; i < 6; i++) g = run(g, { type: "recruit", n: 10 });
    expect(P.soldierCount(stateOf(g))).toBe(60);
    // M15: free recruits are used first, so a kit still works at 60 recruits; at 60 armed soldiers it is blocked
    expect(P.kitPlan("ak", 1, stateOf(g)).ok).toBe(true);
    let armed = g;
    for (let i = 0; i < 6; i++) armed = run(armed, { type: "weapons", w: "ak", n: 10 }, { type: "arm", w: "ak", n: 10 });
    expect(P.kitPlan("ak", 1, stateOf(armed)).reason).toBe("soldierLimit");
    expect(() => run(g, { type: "recruit", n: 1 })).toThrow();
    // 60 soldiers, none armed: crew is there, so the vehicle is still buyable
    expect(P.vehiclePlan("kol", stateOf(g)).ok).toBe(true);
    // 5 below the limit: 6 would break it
    const g2 = started(100_000_000);
    const g3 = run(g2, ...Array.from({ length: 5 }, () => ({ type: "recruit", n: 10 }) as Action), { type: "recruit", n: 5 });
    expect(P.totalPrice({ kind: "soldier" }, 6, stateOf(g3)).blocked).toBe("soldierLimit");
    expect(P.totalPrice({ kind: "soldier" }, 5, stateOf(g3)).blocked).toBe(null);
  });
  it("vehicle limit 20 and worker limit 50", () => {
    let g = started(1_000_000_000);
    for (let i = 0; i < 20; i++) g = run(g, { type: "recruit", n: 2 }, { type: "buy", t: "mg" });
    expect(P.totalPrice({ kind: "vehicle", t: "mg" }, 1, stateOf(g)).blocked).toBe("vehicleLimit");
    for (let i = 0; i < 5; i++) g = run(g, { type: "hire", n: 10 });
    expect(P.totalPrice({ kind: "worker" }, 1, stateOf(g)).blocked).toBe("workerLimit");
  });
  it("cardState", () => {
    const s = stateOf(started(100_000));
    expect(P.cardState(P.totalPrice({ kind: "soldier" }, 1, s), 100_000)).toBe("affordable");
    expect(P.cardState(P.totalPrice({ kind: "vehicle", t: "kol" }, 1, s), 100_000)).toBe("short");
    expect(P.cardState(P.totalPrice({ kind: "soldier" }, 11, s), 1e9)).toBe("locked");
  });
});

describe("price: stat bars", () => {
  it("matches the concept's measured examples (3.6)", () => {
    expect(P.statSegments("sol", "ak")).toMatchObject({ dmg: 2, hp: 2, range: 3, speed: 4 });
    expect(P.statSegments("kol")).toMatchObject({ dmg: 2, hp: 5, range: 4, speed: 3 });
    const mg = P.statSegments("mg");
    expect(mg).toMatchObject({ dmg: 5, hp: 4, range: 3, speed: null });
    expect(P.statSegments("sol")).toMatchObject({ dmg: 0, needsWeapon: true });
    expect(P.statSegments("mor").speed).toBe(null);
    for (const t of Object.keys(UNITS)) for (const v of Object.values(P.statSegments(t, t === "sol" ? "m16" : undefined))) if (typeof v === "number") expect(v).toBeLessThanOrEqual(5);
  });
  it("short money / payback", () => {
    expect(P.shortMoney(10_000, "de")).toBe("10.000");
    expect(P.shortMoney(120_000)).toBe("120.000");
    expect(P.shortMoney(110_000, "de")).toBe("110.000");
    expect(P.shortMoney(1_200_000, "de")).toBe("1,2 Mio");
    expect(P.shortMoney(1_000_000, "en")).toBe("1M");
    expect(P.workerPayback()).toBe(4);
  });
  it("short money is never rounded: reading the text back gives the exact amount (M1)", () => {
    const back = (s: string) => (s.includes("Mio") ? Math.round(Number(s.replace(" Mio", "").replace(",", ".")) * 1_000_000) : Number(s.replace(/\./g, "")));
    for (const v of [1_050_000, 1_475_000, 1_020_000, 110_000, 60_000, 1_500_000, 1_000_000, 530_000, 2_100_000]) expect(back(P.shortMoney(v, "de"))).toBe(v);
    expect(P.shortMoney(1_050_000, "de")).toBe("1,05 Mio");
    expect(P.shortMoney(1_475_000, "de")).toBe("1,475 Mio");
  });
  it("levelFacts gives real values of the level and the next one (M8)", () => {
    expect(P.levelFacts("kol", 1)).toEqual({ hp: [700, 945], dmg: [60, 81] });
    expect(P.levelFacts("kol", 3).hp).toEqual([1190, null]);
    expect(P.levelFacts("sol", 1)).toEqual({ hp: [100, 135], dmg: null });
  });
  it("vehicle counter counts yard and field (M2)", () => {
    const st = (base: unknown[], field: unknown[]) => ({ base, field, stock: {}, lv: {}, workers: 0 }) as never;
    const veh = (i: number) => ({ t: "mg", at: "base", id: i, hp: 1 });
    expect(P.vehicleCount(st([veh(1)], [veh(2)]))).toBe(2);
    const many = (n: number, k: number) => Array.from({ length: n }, (_, i) => veh(i + k));
    expect(P.totalPrice({ kind: "vehicle", t: "mg" }, 1, st(many(10, 0), many(10, 100))).blocked).toBe("vehicleLimit");
    expect(P.totalPrice({ kind: "vehicle", t: "mg" }, 1, st(many(10, 0), many(9, 100))).blocked).toBe(null);
  });
});

describe("personal tab (M4, M5)", () => {
  const sol = (id: number, w?: string) => ({ id, t: "sol", at: "base", ...(w ? { w } : {}) });
  const ctx = (over: Record<string, unknown>) => ({ lang: "de", base: [], field: [], sup: 10_000_000, dep: true, sel: null, stock: {}, workers: 0, qty: 1, page: { hof: 0, lager: 0 }, ...over }) as Record<string, unknown>;
  it("M4: names, groups, stock line; price = booking (stock 2 AK, x10)", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const html = personalTab(ctx({ stock: { ak: 2 }, qty: 10 }));
    expect(html).toContain("Soldat+AK");
    expect(html).toContain("Rekrut");
    for (const grp of ["Kämpfer", "Rekrut", "Arbeiter"]) expect(html).toContain(`>${grp}<`);
    expect(html).toContain("2 aus Lager");
    expect(html).not.toContain("Waffe nötig");
    const g = run(started(), { type: "weapons", w: "ak", n: 2 });
    const plan = P.kitPlan("ak", 10, stateOf(g));
    expect(plan.total).toBe(500_000);
    expect(g.sup[0] - run(g, ...(plan.actions as Action[])).sup[0]).toBe(500_000);
    expect(html).toContain("500.000");
  });
  it("M4: the number on a weapon card counts yard and field carriers of any upgrade", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const count = (h: string, name: string) => Number(new RegExp(`k-own">(\\d+)</span></span><span class="k-name">${name}<`).exec(h)?.[1]);
    const c0 = ctx({ base: [sol(1, "ak"), sol(2, "ak+scope")], field: [{ id: 3, t: "sol", w: "ak" }] });
    expect(count(personalTab(c0), "Soldat\\+AK")).toBe(3);
    expect(count(personalTab({ ...c0, base: [...(c0.base as object[]), sol(4, "ak")] }), "Soldat\\+AK")).toBe(4);
  });
  it("M5: stock row only with stock; one arm button per kit, armAll; no arm button in BASIS", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const html = personalTab(ctx({ base: [sol(1), sol(2), sol(3)], stock: { ak: 2, m16: 1 } }));
    const [pre, lager] = html.split('class="p-row p-lager"');
    const basis = pre.split('class="p-row p-hof"')[1];
    expect(basis).not.toContain('"type":"arm"');
    expect(lager.match(/data-a='\{"type":"arm"/g)?.length).toBe(2);
    expect(lager.match(/"type":"armAll"/g)?.length).toBe(1);
    expect(personalTab(ctx({ base: [sol(1)], stock: {} }))).not.toContain("p-lager");
    expect(basis).toContain("+10.000"); // sell shows the proceeds as text
  });
});

describe("price: free recruits are used first (M15)", () => {
  it("2 recruits, empty stock, AK x1 -> 50.000, actions weapons + arm, booking equal", () => {
    const g = run(started(), { type: "recruit", n: 2 });
    const plan = P.kitPlan("ak", 1, stateOf(g));
    expect(plan.total).toBe(50_000);
    expect(plan.actions).toEqual([{ type: "weapons", w: "ak", n: 1 }, { type: "arm", w: "ak", n: 1 }]);
    expect(g.sup[0] - run(g, ...(plan.actions as Action[])).sup[0]).toBe(50_000);
  });
  it("price = booking for mixed states (recruits x stock x qty)", () => {
    for (const [rec, stock, n] of [[0, 0, 1], [1, 0, 3], [3, 0, 3], [2, 1, 5], [5, 5, 5], [4, 2, 2], [0, 4, 10], [7, 0, 10]] as const) {
      let g = started();
      if (rec) g = run(g, { type: "recruit", n: rec });
      if (stock) g = run(g, { type: "weapons", w: "m16", n: stock });
      const s = stateOf(g);
      const plan = P.kitPlan("m16", n, s);
      expect(plan.ok).toBe(true);
      expect(plan.total).toBe(Math.max(0, n - rec) * 10_000 + Math.max(0, n - stock) * 100_000);
      const after = run(g, ...(plan.actions as Action[]));
      expect(g.sup[0] - after.sup[0]).toBe(plan.total);
      expect(after.army[0].filter((u) => u.t === "sol" && u.w === "m16").length).toBe(n);
    }
  });
  it("stock chip: a variant in stock needs recruits only; without stock it cannot be bought", async () => {
    const st = { base: [], field: [], stock: { "ak+scope": 2 }, workers: 0 } as never;
    const one = P.totalPrice({ kind: "kit", w: "ak+scope" }, 2, st);
    expect(one).toMatchObject({ total: 20_000, soldiers: 2, weapons: 0, blocked: null });
    expect(P.totalPrice({ kind: "kit", w: "ak+scope" }, 3, st).blocked).toBe("noStock");
    const { personalTab } = await import("../public/tab-personal.js");
    const html = personalTab({ lang: "de", base: [], field: [], sup: 1_000_000, dep: true, sel: null, stock: { ak: 2 }, workers: 0, qty: 1, page: { hof: 0, lager: 0 } });
    const lager = html.split('class="p-row p-lager"')[1];
    expect(lager).toContain("data-kit='{\"w\":\"ak\"");
    expect(lager).toContain("10.000"); // missing recruit is shown as price on the chip
  });
});

describe("personal tab: aufs Feld shows its number (M6)", () => {
  it("x10 with 7 AK carriers in the yard -> chip puts down 5; x1 -> 1; 3 carriers -> 3", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const men = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i + 1, t: "sol", at: "base", w: "ak" }));
    const ctx = (qty: number, n: number) => ({ lang: "de", base: men(n), field: [], sup: 1e7, dep: true, sel: null, stock: {}, workers: 0, qty, page: { hof: 0, lager: 0 } });
    const chip = (h: string) => /aufs Feld ×(\d)/.exec(h)?.[1];
    expect(chip(personalTab(ctx(10, 7)))).toBe("5");
    expect(chip(personalTab(ctx(1, 7)))).toBe("1");
    expect(chip(personalTab(ctx(5, 3)))).toBe("3");
    expect(personalTab(ctx(10, 7))).toContain('"n":5');
    expect(personalTab(ctx(1, 7))).toContain("höchstens 5");
  });
});

describe("price: kit and vehicle cards equal the money of the single M16 actions", () => {
  const states: [string, () => Game][] = [
    ["empty", () => started()],
    ["2 recruits", () => run(started(), { type: "recruit", n: 2 })],
    ["5 recruits", () => run(started(), { type: "recruit", n: 5 })],
    ["stock ak 3", () => run(started(), { type: "weapons", w: "ak", n: 3 })],
    ["stock m16 2 + 1 recruit", () => run(started(), { type: "weapons", w: "m16", n: 2 }, { type: "recruit", n: 1 })],
    ["stock sg 10 + 10 recruits", () => run(started(), { type: "weapons", w: "sg", n: 10 }, { type: "recruit", n: 10 })],
    ["armed soldiers only", () => run(started(), { type: "recruit", n: 3 }, { type: "weapons", w: "ak", n: 3 }, { type: "arm", w: "ak", n: 3 })],
    ["variant stock", () => { const g = started(); g.stock[0] = { "ak+scope": 3 }; return run(g, { type: "recruit", n: 1 }); }],
  ];
  it("kit", () => {
    for (const [, mk] of states)
      for (const [w, n] of [["ak", 1], ["ak", 4], ["m16", 3], ["sg", 10], ["ak+scope", 2]] as const) {
        const g = mk();
        const p = P.totalPrice({ kind: "kit", w }, n, stateOf(g));
        if (p.blocked) continue;
        expect(spent(g, { type: "kit", w, n } as Action)).toBe(p.total);
      }
  });
  it("vehicle with crew:true", () => {
    for (const [, mk] of states)
      for (const t of ["kol", "mor", "dro", "flak", "mini", "mg"] as const) {
        const g = mk();
        const p = P.totalPrice({ kind: "vehicle", t }, 1, stateOf(g));
        if (p.blocked) continue;
        expect(spent(g, { type: "buy", t, crew: true })).toBe(p.total);
      }
  });
});
