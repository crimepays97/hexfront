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
    expect(price(started(), { kind: "weapon", w: "pzf" })).toBe(100_000);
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
    for (const w of Object.keys(WEAPONS) as ("ak" | "pzf" | "sg")[])
      for (const n of [1, 5, 10]) {
        const g = started();
        expect(price(g, { kind: "weapon", w }, n)).toBe(spent(g, { type: "weapons", w, n }));
      }
  });
  it("worker", () => {
    const g = started();
    expect(price(g, { kind: "worker" }, 5)).toBe(spent(g, { type: "hire", n: 5 }));
  });
  it("weapon card buys into the stock only: no recruit is bought or needed", () => {
    const g = started();
    const after = run(g, { type: "weapons", w: "ak", n: 5 });
    expect(g.sup[0] - after.sup[0]).toBe(5 * 50_000);
    expect(after.stock[0].ak).toBe(5);
    expect(after.army[0].filter((u) => u.t === "sol").length).toBe(0);
  });
  it("vehicle with full crew: price = vehicle", () => {
    for (const t of ["kol", "mor", "dro", "flak", "mini", "mg"] as const) {
      const g = run(started(), { type: "recruit", n: 3 });
      expect(price(g, { kind: "vehicle", t })).toBe(UNITS[t].c);
      expect(spent(g, { type: "buy", t })).toBe(UNITS[t].c);
    }
  });
  it("vehicle with missing crew: blocked 'noRecruit', the server throws crew; nothing is bought along (R1)", () => {
    for (const t of ["kol", "mor", "dro", "flak", "mini", "mg"] as const)
      for (const have of [0, 1, 3]) {
        const g = have ? run(started(), { type: "recruit", n: have }) : started();
        const p = P.totalPrice({ kind: "vehicle", t }, 1, stateOf(g));
        const crew = UNITS[t].crew ?? 0;
        if (have < crew) {
          expect(p.blocked).toBe("noRecruit");
          expect(p.recruitsMissing).toBe(crew - have);
          expect(() => run(g, { type: "buy", t })).toThrow(/crew/);
          expect(() => run(g, { type: "buy", t, crew: true } as unknown as Action)).toThrow(/crew/); // a stray crew flag buys nothing either
        } else {
          expect(p.blocked).toBe(null);
          expect(p.total).toBe(UNITS[t].c);
          expect(spent(g, { type: "buy", t })).toBe(p.total);
        }
      }
  });
  it("armed soldiers do not count as crew", () => {
    const g = run(started(), { type: "recruit", n: 3 }, { type: "weapons", w: "ak", n: 3 }, { type: "arm", w: "ak", n: 3 });
    expect(P.freeMen(stateOf(g))).toBe(0);
    const p = P.totalPrice({ kind: "vehicle", t: "kol" }, 1, stateOf(g));
    expect(p).toMatchObject({ blocked: "noRecruit", recruitsMissing: 3, total: 500_000 });
    expect(() => run(g, { type: "buy", t: "kol" })).toThrow(/crew/);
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
  it("soldier limit 60: recruits are blocked at the limit; a vehicle uses free recruits and stays buyable", () => {
    let g = started(100_000_000);
    for (let i = 0; i < 6; i++) g = run(g, { type: "recruit", n: 10 });
    expect(P.soldierCount(stateOf(g))).toBe(60);
    expect(() => run(g, { type: "recruit", n: 1 })).toThrow();
    // 60 soldiers, none armed: the crew is there, so the vehicle is buyable
    expect(P.totalPrice({ kind: "vehicle", t: "kol" }, 1, stateOf(g)).blocked).toBe(null);
    expect(spent(g, { type: "buy", t: "kol" })).toBe(UNITS.kol.c);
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
    expect(P.cardState(P.totalPrice({ kind: "vehicle", t: "kol" }, 1, s), 100_000)).toBe("locked"); // no recruits for the crew
    const crewed = stateOf(run(started(), { type: "recruit", n: 3 }));
    expect(P.cardState(P.totalPrice({ kind: "vehicle", t: "kol" }, 1, crewed), 100_000)).toBe("short");
    expect(P.cardState(P.totalPrice({ kind: "soldier" }, 11, s), 1e9)).toBe("locked");
  });
});

describe("price: stat bars", () => {
  it("matches the concept's measured examples (3.6)", () => {
    expect(P.statSegments("sol", "ak")).toMatchObject({ dmg: 2, hp: 2, range: 3, speed: 4 });
    expect(P.statSegments("kol")).toMatchObject({ dmg: 2, hp: 5, range: 4, speed: 3 });
    const mg = P.statSegments("mg");
    expect(mg).toMatchObject({ dmg: 5, hp: 4, range: 4, speed: null });
    expect(P.statSegments("sol")).toMatchObject({ dmg: 0, needsWeapon: true });
    expect(P.statSegments("mor").speed).toBe(null);
    for (const t of Object.keys(UNITS)) for (const v of Object.values(P.statSegments(t, t === "sol" ? "pzf" : undefined))) if (typeof v === "number") expect(v).toBeLessThanOrEqual(5);
  });
  it("short money / payback", () => {
    expect(P.shortMoney(10_000, "de")).toBe("10.000");
    expect(P.shortMoney(120_000)).toBe("120.000");
    expect(P.shortMoney(110_000, "de")).toBe("110.000");
    expect(P.shortMoney(1_200_000, "de")).toBe("1,2 Mio");
    expect(P.shortMoney(1_000_000, "en")).toBe("1M");
    expect(P.workerPayback()).toBe(2);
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
    const crew = [1, 2, 3].map((i) => ({ t: "sol", at: "base", id: 900 + i }));
    const st = (base: unknown[], field: unknown[]) => ({ base: [...base, ...crew], field, stock: {}, lv: {}, workers: 0 }) as never;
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
  it("R2: Rekrut first, then weapons named after the weapon, then workers; weapon cards buy into the stock", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const html = personalTab(ctx({ base: [sol(1), sol(2), sol(3)], stock: { ak: 2 }, qty: 10 }));
    for (const grp of ["Rekruten", "Waffen (ins Waffenlager)"]) expect(html).toContain(`>${grp}<`);
    expect(html.indexOf('data-a=\'{"type":"recruit"')).toBeLessThan(html.indexOf('data-a=\'{"type":"weapons"'));
    expect(html).not.toContain('"type":"hire"'); // workers moved to BUILDINGS > Economy (menu plan U6)
    for (const n of ["AK-47", "Panzerfaust", "Schrot"]) expect(html).toContain(`k-name">${n}<`);
    expect(html).not.toContain("data-kit='{");
    expect(html).not.toContain("Soldat+");
    expect(html).not.toContain("frei 3"); // the count moved to the stock bar (army-status.js)
    expect(html).toContain('"type":"weapons","w":"ak","n":10');
    expect(html).toContain("500.000"); // 10 x 50.000, nothing more
    const g = run(started(), { type: "weapons", w: "ak", n: 10 });
    expect(started().sup[0] - g.sup[0]).toBe(500_000);
  });
  it("R2: a weapon card shows the stock of that weapon", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const count = (h: string, name: string) => Number(new RegExp(`k-own">(\\d+)</span></span><span class="k-name">${name}<`).exec(h)?.[1]);
    const h = personalTab(ctx({ stock: { ak: 4, pzf: 1 } }));
    expect(count(h, "AK-47")).toBe(4);
    expect(count(h, "Panzerfaust")).toBe(1);
  });
  it("R2: LAGER stands above BASIS; one arm chip per kit, armAll; no arm button in BASIS; empty hint without stock", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const html = personalTab(ctx({ base: [sol(1), sol(2), sol(3)], stock: { ak: 2, pzf: 1 } }));
    const [pre, rest] = html.split('class="p-row p-lager"');
    const [lager, basis] = rest.split('class="p-row p-hof"');
    expect(pre).not.toContain('"type":"arm"');
    expect(basis).not.toContain('"type":"arm"');
    expect(lager.match(/data-a='\{"type":"arm"/g)?.length).toBe(2);
    expect(lager.match(/"type":"armAll"/g)?.length).toBe(1);
    const empty = personalTab(ctx({ base: [sol(1)], stock: {} }));
    expect(empty).toContain("p-lager");
    expect(empty).toContain("leer – Waffen oben kaufen");
    expect(empty).not.toContain('"type":"armAll"');
    expect(basis).toContain("+10.000"); // sell shows the proceeds as text
    expect(basis).toContain("verkaufen:"); // K4: the sell buttons carry the word
    expect(basis).not.toMatch(/p-static/); // K4: no recruit counter chip in the yard row
  });
  it("R2: LAGER chip counts free recruits: blocked with 'n Rekruten fehlen', else n = min(qty, stock)", async () => {
    const { personalTab } = await import("../public/tab-personal.js");
    const chip = (h: string) => h.split('class="p-row p-lager"')[1].split('class="p-row p-hof"')[0];
    const one = chip(personalTab(ctx({ base: [sol(1), sol(2), sol(3)], stock: { ak: 5 }, qty: 1 })));
    expect(one).toContain('"type":"arm","w":"ak","n":1');
    expect(one).toContain("AK 5 → Rekrut ×1");
    const five = chip(personalTab(ctx({ base: [sol(1), sol(2), sol(3)], stock: { ak: 5 }, qty: 5 })));
    expect(five).toContain("2 Rekruten fehlen");
    expect(five).toMatch(/<button class="kchip p-poor"[^>]*disabled/);
    const ten = chip(personalTab(ctx({ base: Array.from({ length: 10 }, (_, i) => sol(i + 1)), stock: { ak: 2 }, qty: 10 })));
    expect(ten).toContain('"type":"arm","w":"ak","n":2');
    expect(ten.match(/"type":"armAll"/g)?.length).toBe(1);
  });
});

describe("issuePlan and the cards equal the server (R1)", () => {
  it("weapon x qty x every weapon: card total = booking of weapons", () => {
    for (const w of Object.keys(WEAPONS) as ("ak" | "pzf" | "sg")[])
      for (const n of [1, 5, 10]) {
        const g = started();
        expect(P.totalPrice({ kind: "weapon", w }, n, stateOf(g)).total).toBe(spent(g, { type: "weapons", w, n }));
      }
  });
  it("issuePlan for recruits 0/2/10 x stock 0/2/10 x qty 1/5/10: blocked exactly when the server would arm fewer", () => {
    for (const rec of [0, 2, 10])
      for (const stock of [0, 2, 10])
        for (const qty of [1, 5, 10]) {
          let g = started();
          if (rec) g = run(g, { type: "recruit", n: rec });
          if (stock) g = run(g, { type: "weapons", w: "ak", n: stock });
          const plan = P.issuePlan("ak", qty, stateOf(g));
          if (plan.blocked) {
            expect(plan.n === 0 ? "noStock" : "noRecruit").toBe(plan.blocked);
            expect(plan.blocked === "noStock" ? stock : Math.min(qty, stock) - rec).toBe(plan.blocked === "noStock" ? 0 : plan.recruitsMissing);
          } else {
            const after = run(g, { type: "arm", w: "ak", n: plan.n });
            expect(after.army[0].filter((u) => u.w === "ak").length).toBe(plan.n);
            expect(after.sup[0]).toBe(g.sup[0]); // issuing is free
            expect(plan.n).toBe(Math.min(qty, stock));
          }
        }
  });
  it("a variant in stock is issued like any weapon; without stock nothing is issued", () => {
    const st = { base: [{ t: "sol", at: "base", id: 1 }, { t: "sol", at: "base", id: 2 }], field: [], stock: { "ak+scope": 2 }, workers: 0 } as never;
    expect(P.issuePlan("ak+scope", 5, st)).toEqual({ n: 2, recruitsMissing: 0, blocked: null });
    expect(P.issuePlan("pzf", 1, st).blocked).toBe("noStock");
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

describe("price: every card equals the money the server takes (R1, all states)", () => {
  const states: [string, () => Game][] = [
    ["empty", () => started()],
    ["2 recruits", () => run(started(), { type: "recruit", n: 2 })],
    ["5 recruits", () => run(started(), { type: "recruit", n: 5 })],
    ["stock ak 3", () => run(started(), { type: "weapons", w: "ak", n: 3 })],
    ["stock pzf 2 + 1 recruit", () => run(started(), { type: "weapons", w: "pzf", n: 2 }, { type: "recruit", n: 1 })],
    ["stock sg 10 + 10 recruits", () => run(started(), { type: "weapons", w: "sg", n: 10 }, { type: "recruit", n: 10 })],
    ["armed soldiers only", () => run(started(), { type: "recruit", n: 3 }, { type: "weapons", w: "ak", n: 3 }, { type: "arm", w: "ak", n: 3 })],
  ];
  it("vehicle: blocked noRecruit and the server throws crew, or total = booking", () => {
    for (const [, mk] of states)
      for (const t of ["kol", "mor", "dro", "flak", "mini", "mg"] as const) {
        const g = mk();
        const p = P.totalPrice({ kind: "vehicle", t }, 1, stateOf(g));
        if (p.blocked === "noRecruit") expect(() => run(g, { type: "buy", t })).toThrow(/crew/);
        else expect(spent(g, { type: "buy", t })).toBe(p.total);
      }
  });
});
