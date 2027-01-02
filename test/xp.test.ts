import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt, deployCost, rtAdvance, rtApply, rtEntry, rtPreview, rtStep, rtValid } from "../public/rt.js";
// @ts-ignore
import { simUnit, statsFor, stepBattle } from "../public/sim.js";
// @ts-ignore
import { vetStep } from "../public/probe-army.js";
// @ts-ignore
import { commander, gain, hasLevels, levelCost, takeGain, typeInfo } from "../public/type-levels.js";
// @ts-ignore
import { XP } from "../public/xp.js";
// @ts-ignore
import { badgeModel } from "../public/commander-ui.js";
// @ts-ignore
import { promoModel, promoShow } from "../public/promo.js";
// @ts-ignore
import { hotbar } from "../public/hotbar.js";

const make = (factions = ["aegis", "krasny"]) => { const b = createRt(3, { factions, probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; b.research[1].tr = 4; return b; }; // the enemy may field everything
const buy = (b: any, p: number, units: any) => { const n = b.units.length; expect(rtApply(b, p, { type: "deploy", units })).toBeNull(); rtAdvance(b, b.tick + 1, []); return b.units.slice(n); };
const step = (b: any) => { const ev: any[] = []; b.tick = 6; vetStep(b, ev); return ev; };

const lift = (b: any, lv: number, p = 0) => { b.cxp[p] = XP.steps[lv - 1]; };

describe("commander level and levels of unit types in the new Classic", () => {
  it("a promotion without an own battle (backdrop match) is ignored instead of failing", () => {
    expect(() => promoShow(null, 0, 2, { lang: "de", avatars: null })).not.toThrow();
  });
  it("a kill is worth its price to the player, a loss a quarter; all units share one pot", () => {
    const b = make(), [ak, gl] = buy(b, 0, { ak: 1, gl: 1 }), [zar, z2] = buy(b, 1, { zar: 2 });
    zar.dead = true; zar.killer = ak.id; step(b);
    const v = b.cxp[0];
    expect(v).toBeGreaterThan(0); expect(b.cxp[1]).toBeCloseTo(v * XP.loss);
    step(b); expect(b.cxp[0]).toBe(v); // counted once
    z2.dead = true; z2.killer = gl.id; step(b); expect(b.cxp[0]).toBeCloseTo(2 * v);
  });
  it("taking houses and the square is worth a little, each time once; the other modes know nothing of it", () => {
    const b = make(), ev = [{ k: "take", team: 0 }, { k: "take", team: 1 }, { k: "plaza", team: 0 }, { k: "post", team: 1 }]; takeGain(b, ev);
    expect(b.cxp[0]).toBeCloseTo((XP.house + XP.plaza) * XP.gain); expect(b.cxp[1]).toBeCloseTo(XP.house * XP.gain); const o: any = createRt(3, {}); takeGain(o, ev); expect(o.cxp).toBeUndefined();
    const c = make(), h = c.hz, i = c.city[h.ids[0]], u = buy(c, 0, { ak: 1 })[0], all: any[] = [];
    for (let n = 0; n < 60 * 8; n++) { u.x = i.x; u.y = i.y - i.hh - 20; u.hp = u.mh; rtStep(c, all); } // one list of events over many ticks
    const n = all.filter((e) => e.k === "take" && e.team === 0).length; expect(n).toBeGreaterThan(0); expect(c.cxp[0]).toBeCloseTo(n * XP.house * XP.gain);
  }, 60000);
  it("the Cartel boss in his hideout brings 15 % more commander XP and no higher rate of fire; the other modes keep the rate of fire (Bene 29.12.2026)", () => {
    const b = make(); gain(b, 0, 1000); const plain = b.cxp[0]; expect(plain).toBeCloseTo(1100);
    b.hz.boss = [{ k: 0 }, null]; gain(b, 0, 1000); gain(b, 1, 1000); expect(b.cxp[0] - plain).toBeCloseTo(1265); expect(b.cxp[1]).toBeCloseTo(1100);
    const cool = (alt: boolean, boss: boolean) => { const m: any = createRt(3, { factions: ["cartel", "aegis"], ...(alt ? { probe: true, alt: true } : {}) }), u = simUnit(m, { id: m.nid++, t: "sol", w: "uzi", team: 0, x: 600, y: 2500 }, 5); m.units.push(u); if (boss) m.hz.boss = [{ k: 0 }, null]; const c = u.cd; stepBattle(m, []); return c - u.cd; };
    expect(cool(true, false)).toBeGreaterThan(0); expect(cool(true, true)).toBeCloseTo(cool(true, false), 8); expect(cool(false, true)).toBeCloseTo(cool(false, false) * 1.15, 8);
  });
  it("every commander level gives a point and is announced once; the way never gets shorter", () => {
    const b = make(); expect(commander(b, 0)).toMatchObject({ lv: 1, points: 0, part: 0 });
    b.cxp[0] = 2.5e5; expect(commander(b, 0)).toMatchObject({ lv: 1, part: 0.5, xp: 2500, next: 5000 });
    lift(b, 3); expect(step(b).filter((e) => e.k === "cmd")).toEqual([{ k: "cmd", team: 0, lv: 3 }]); expect(step(b)).toEqual([]);
    expect(commander(b, 0)).toMatchObject({ lv: 3, points: 2 });
    b.cxp[0] = 1e9; expect(XP.steps.length).toBe(13); expect(commander(b, 0)).toMatchObject({ lv: XP.steps.length, points: XP.steps.length - 1, next: null, part: 1 });
    const way = XP.steps.slice(1).map((v, i) => v - XP.steps[i]); for (let i = 1; i < way.length; i++) expect(way[i]).toBeGreaterThanOrEqual(way[i - 1]);
  });
  it("needs a point, money and for level III commander level 3; every other type makes it dearer", () => {
    const b = make(), up = (key: string) => rtApply(b, 0, { type: "lvup", key });
    expect([levelCost("ak", "aegis", 2), levelCost("ak", "aegis", 3)]).toEqual([70000, 140000]);
    expect(up("ak")).toBe("point");
    lift(b, 2); b.sit.on[0] = { ...b.sit.on[0], pt: 1 }; /* a second point from a situation card */ const gl = typeInfo(b, 0, "gl"), m = b.money[0];
    expect(up("ak")).toBeNull(); expect(m - b.money[0]).toBe(70000); expect(commander(b, 0).points).toBe(1);
    expect(typeInfo(b, 0, "gl").cost).toBe(Math.round((gl.cost * 1.25) / 1000) * 1000);
    expect(typeInfo(b, 0, "ak").ready).toBe(false); expect(up("ak")).toBe("cmdlv");
    b.sit.on[0].pt = 0; lift(b, XP.gate[2]); b.money[0] = 0; expect(up("ak")).toBe("money"); b.money[0] = 1e8;
    expect(up("ak")).toBeNull(); expect(typeInfo(b, 0, "ak")).toMatchObject({ lv: 3, top: true }); expect(up("ak")).toBe("bad");
    lift(b, 5); expect(up("gl")).toBeNull(); lift(b, 6); expect(up("jav")).toBe("tier"); expect(rtApply(b, 0, { type: "tierup" })).toBeNull(); expect(up("jav")).toBeNull(); expect(up("hmr")).toBeNull(); /* the tier took no point */ expect(up("snp")).toBe("point");
  });
  it("lifts the living without healing them, new ones appear on the level and cost more", () => {
    const b = make(), [u, o] = buy(b, 0, { ak: 1, gl: 1 }), s = statsFor(b, u).s, mh = u.mh, price = deployCost(b, 0, { ak: 1 }).m;
    u.hp = 10; lift(b, 5); rtApply(b, 0, { type: "lvup", key: "ak" }); const ev = step(b);
    expect(ev.filter((e) => e.k === "lvl").map((e) => e.u.id)).toEqual([u.id]);
    expect([u.xl, u.hp, o.xl, b.stat[u.id].lv]).toEqual([2, 10, undefined, 2]); expect(u.mh).toBeCloseTo(mh * 1.2);
    rtApply(b, 0, { type: "lvup", key: "ak" }); step(b); expect(u.mh).toBeCloseTo(mh * 1.4); expect(statsFor(b, u).s).toBeCloseTo(s * (1 + 2 * XP.spd));
    expect(deployCost(b, 0, { ak: 1 }).m).toBe(Math.round((price * 1.3) / 1000) * 1000);
    const [n] = buy(b, 0, { ak: 1 }); expect(n.xl).toBe(3); expect(n.hp).toBeCloseTo(n.mh); expect(n.mh).toBeCloseTo(mh * 1.4);
  });
  it("a preview of the order leaves the match alone", () => {
    const b = make(); lift(b, 2); const p = rtPreview(b, 0, [{ type: "lvup", key: "ak" }]);
    expect([typeInfo(p, 0, "ak").lv, typeInfo(b, 0, "ak").lv, b.money[0]]).toEqual([2, 1, 1e8]);
  });
  it("no unit gets a name for its kills (Bene, 29.12.2026)", () => {
    const b = make(), [u] = buy(b, 0, { ak: 1 });
    b.stat[u.id] = { dmg: 0, kills: 9 }; expect(step(b)).toEqual([]); expect([u.nm, u.vet, u.xl]).toEqual([undefined, undefined, undefined]);
  });
  it("checks the shape of the order", () => {
    for (const key of ["bos", "med", "mg", "nope", undefined, "__proto__"]) expect(rtValid({ type: "lvup", key }), String(key)).toBe(false);
    expect(rtEntry(5, 0, { type: "lvup", key: "ak", x: 1 })).toEqual({ tick: 5, team: 0, a: { type: "lvup", key: "ak" } });
  });
  it("the arrow with price and button is only on a card with a free point, no XP bar any more", () => {
    const b = make(), cards = () => { const h = hotbar({ faction: "aegis", research: b.research[0], lang: "de", money: 1e8, chips: 0, scrap: 0, queue: {}, maxQueue: 30, live: true, level: (k: string) => (hasLevels(k) ? typeInfo(b, 0, k) : null) }); return (k: string) => h.split('data-card="' + k + '"')[1].split("</button>")[0]; };
    expect(cards()("ak")).not.toMatch(/data-lvup|hb-xp/);
    lift(b, 2); expect(cards()("ak")).toContain('data-lvup="ak"'); expect(cards()("ak")).toContain("Stufe II"); expect(cards()("med")).not.toContain("data-lvup");
    rtApply(b, 0, { type: "lvup", key: "ak" }); expect(cards()("ak")).toContain('class="hb-lv">II'); expect(cards()("gl")).not.toContain("data-lvup");
  });
  it("a free point without the commander level for level III shows a grey arrow with the reason (Bene 29.12.2026)", () => {
    const b = make(), card = () => { const h = hotbar({ faction: "aegis", research: b.research[0], lang: "de", money: 1e8, chips: 0, scrap: 0, queue: {}, maxQueue: 30, live: true, level: (k: string) => (hasLevels(k) ? typeInfo(b, 0, k) : null) }); return h.split('data-card="ak"')[1].split("</button>")[0]; };
    lift(b, 2); rtApply(b, 0, { type: "lvup", key: "ak" }); expect(card()).not.toContain("hb-lvwait"); // no point left
    b.sit.on[0] = { ...b.sit.on[0], pt: 1 }; expect(typeInfo(b, 0, "ak")).toMatchObject({ ready: false, wait: true }); expect(card()).toContain("hb-lvwait"); expect(card()).toContain("ab Commander " + XP.gate[2]); expect(card()).not.toContain("data-lvup=");
    lift(b, XP.gate[2]); expect(typeInfo(b, 0, "ak")).toMatchObject({ ready: true, wait: false }); expect(card()).toContain('data-lvup="ak"');
  });
  it("the badges show level and way, the free points only to their owner", () => {
    const b = make(); lift(b, 3); lift(b, 2, 1);
    expect(badgeModel(b, 0, true, "de")).toMatchObject({ lv: 3, part: 0, points: 2 }); expect(badgeModel(b, 1, false, "de")).toMatchObject({ lv: 2, points: 0, title: "Gegnerischer Commander, Stufe 2" });
  });
  it("leaves Endless Spawn 20s with its veterans", () => {
    const b = createRt(3, { factions: ["aegis", "krasny"], probe: true }), u: any = { id: 901, t: "sol", w: "ak", team: 0, x: 500, y: 500, hp: 100, mh: 100, born: 0 };
    b.units.push(u); b.stat[901] = { dmg: 0, kills: 5 }; step(b);
    expect([u.vet, u.xl, b.cxp]).toEqual([1, undefined, undefined]);
    expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBe("bad");
  });
});

describe("the promotion of the commander (promo.js, Bene 28.12.2026)", () => {
  it("names the level, the free points and what they are for", () => {
    const b = createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"] } as any) as any;
    b.cxp[0] = XP.steps[1];
    expect(promoModel(b, 0, 2, "de")).toMatchObject({ level: "Stufe 2", points: "1 freier Punkt", use: "Für Einheiten oder Forschung" });
    b.cxp[0] = XP.steps[4];
    expect(promoModel(b, 0, 3, "en")).toMatchObject({ level: "Level 3", points: "4 free points", use: "Unit level III is now possible" });
    b.research = [{ ...b.research[0], tr: 4 }, b.research[1]];
    expect(promoModel(b, 0, 4, "de")).toMatchObject({ points: "4 freie Punkte", use: "Für Einheiten oder Forschung" });
  });
});
