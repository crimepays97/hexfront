// The workshop "Werkstatt" (public/fits.js, docs/features/werkstatt.md): modules a player bolts onto his unit types before a match of the new "Classic".
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { createRt, rtApply, rtStep, oilDemand } from "../public/rt.js";
// @ts-ignore plain JS module
import { statsFor, revealRadius, hurt, DT } from "../public/sim.js";
// @ts-ignore plain JS module
import { UNIT_CARDS, unitOpen, unitPrice, skinOf } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { cardStats, statRank } from "../public/card-tip.js";
// @ts-ignore plain JS module
import { cleanFit, cleanFits, FIT, fitable, fitClass, fitFx, hasTech, matchFits, modName, modRows, MODULES, slotMods, slotName, slotsOf, TECH_SLOTS } from "../public/fits.js";

const match = (fits?: any, facs = ["aegis", "krasny"]) => {
  const b = (createRt as any)(7, { factions: facs, probe: true, alt: true, ...(fits ? { fits } : {}) });
  b.money = [1e12, 1e12]; b.chips = [1e9, 1e9]; b.scrap = [1e9, 1e9]; b.oil = [1e9, 1e9];
  for (const r of b.research) r.tr = 4; // every tier open
  return b;
};
const buy = (b: any, key: string, p = 0) => {
  expect(rtApply(b, p, { type: "deploy", units: { [key]: 1 } }), key).toBeNull();
  for (let i = 0; i < 600 && !b.units.some((u: any) => u.card === key && u.esc === undefined && (u.own ?? u.team) === p); i++) rtStep(b, []);
  const u = b.units.find((x: any) => x.card === key && x.esc === undefined && (x.own ?? x.team) === p);
  expect(u, key).toBeTruthy();
  return u;
};

describe("fits: the rules of the codes", () => {
  it("every card of the game either has a workshop or is left out on purpose", () => {
    const none = (UNIT_CARDS as string[]).filter((k) => !fitClass(k)).sort();
    expect(none).toEqual(["bmb", "bos", "med", "rad", "spw"]); // a new card: give it a class in fits.js, or add it here with a reason (no weapon of its own, never bought, always the same run)
    for (const k of (UNIT_CARDS as string[]).filter((x) => fitClass(x))) expect(fitable(k), k).toBe(true);
  });
  it("a code keeps one known module per slot, in the order of the slots", () => {
    expect(cleanFit("ak", "heavy.long.exo.nope.short")).toBe("long.heavy.exo");
    expect(cleanFit("ak", "plated")).toBe(""); // a vehicle's build does not fit a soldier
    expect(cleanFit("jav", "ap")).toBe(""); // hard-core rounds are for guns, not for launchers
    expect(cleanFit("bab", "bigcal.plated")).toBe("plated"); // the rocket launcher keeps its rockets
    expect(cleanFit("ak", "__proto__.constructor")).toBe("");
    expect(cleanFit("ak", 7 as any)).toBe("");
    expect(fitFx("")).toBeNull();
  });
  it("no module is free: each one has a drawback or a higher price", () => {
    for (const id in MODULES as any) {
      const rows = modRows(id) as [string, string, boolean][];
      expect(rows.some((r) => r[2]), id).toBe(true);
      expect(rows.some((r) => !r[2]), id).toBe(true);
    }
  });
  it("every module a card can take has a name and rows in both languages", () => {
    for (const k of UNIT_CARDS as string[]) for (const s of slotsOf(k)) {
      for (const lang of ["de", "en"]) expect(slotName(s, lang), s).not.toBe(s);
      for (const id of slotMods(k, s)) { for (const lang of ["de", "en"]) expect(modName(id, lang, k), id).not.toBe(id); expect(modRows(id).length, id).toBeGreaterThan(0); }
    }
  });
  it("an army has TECH_SLOTS tech modules: the first ones in the order of the cards keep theirs", () => {
    const cards = (UNIT_CARDS as string[]).filter((k) => unitOpen(k, "aegis") && fitClass(k));
    const all = Object.fromEntries(cards.map((k) => [k, slotMods(k, "t")[0]]));
    const got = matchFits(all, cards);
    expect(Object.values(got).filter((c) => hasTech(c)).length).toBe(TECH_SLOTS);
    expect(cards.length).toBeGreaterThan(TECH_SLOTS);
    expect(Object.keys(got)).toEqual(cards.slice(0, TECH_SLOTS));
  });
  it("the server keeps only known shapes", () => {
    expect(cleanFits(null)).toBeNull();
    expect(cleanFits([1, 2])).toBeNull();
    expect(cleanFits({ aegis: { ak: "long.heavy", bos: "long", nope: "x" }, "x y": { ak: "long" }, krasny: "no" })).toEqual({ aegis: { ak: "long.heavy" } });
    expect(cleanFits({ aegis: { ak: "x".repeat(5000) } })).toBeNull();
  });
});

describe("fits: in a match", () => {
  it("without fits nothing of the workshop is in the match", () => {
    const b = match();
    expect(b.research[0].fit).toBeUndefined();
    expect(b.fitOn).toBeUndefined();
    expect(buy(b, "ak").ft).toBeUndefined();
  });
  it("only the new Classic takes fits, and only for the faction that is played", () => {
    const old = (createRt as any)(7, { factions: ["aegis", "krasny"], fits: [{ aegis: { ak: "long" } }, null] });
    expect(old.research[0].fit).toBeUndefined();
    const b = match([{ krasny: { rpg: "long" }, aegis: { ak: "long", uzi: "long" } }, { aegis: { ak: "short" } }]);
    expect(b.research[0].fit).toEqual({ ak: "long" });
    expect(b.research[1].fit).toBeUndefined();
  });
  it("a soldier with a long barrel, heavy armour and a first-aid kit: numbers, health, price", () => {
    const plain = match(), b = match([{ aegis: { ak: "long.heavy.medkit" } }, null]);
    const u0 = buy(plain, "ak"), u = buy(b, "ak"), d0 = statsFor(plain, u0), d = statsFor(b, u);
    expect(u.ft).toBe("long.heavy.medkit");
    expect(d.r).toBeCloseTo(d0.r * 1.2, 6);
    expect(d.cd).toBeCloseTo(d0.cd / 0.85, 6);
    expect(d.s).toBeCloseTo(d0.s * 0.85, 6);
    expect(d.d).toBe(d0.d);
    expect(u.mh).toBeCloseTo(u0.mh * 1.3, 6);
    expect(u.hp).toBeCloseTo(u.mh, 6);
    const p0 = unitPrice("ak", "aegis", plain.research[0]), p = unitPrice("ak", "aegis", b.research[0]);
    expect(p).toBe(Math.round((p0 * 1.35) / 1000) * 1000);
    expect(unitPrice("gl", "aegis", b.research[0])).toBe(unitPrice("gl", "aegis", plain.research[0])); // another card keeps its price
    // the other side fights with the standard
    expect(statsFor(b, buy(b, "rpg", 1)).r).toBe(statsFor(plain, buy(plain, "rpg", 1)).r);
  });
  it("armour of a module is taken off every hit, penetration of a module cancels armour", () => {
    const b = match([{ aegis: { ak: "heavy", kol: "plated" } }, { krasny: { rek: "ap" } }]);
    const sol = buy(b, "ak"), tank = buy(b, "kol"), foe = buy(b, "rek", 1), plainFoe = buy(b, "rpg", 1);
    let hp = sol.hp; hurt(b, sol, 10, plainFoe.id); expect(hp - sol.hp).toBeCloseTo(9, 6); // heavy armour: 1
    hp = tank.hp; hurt(b, tank, 40, plainFoe.id); const lost = hp - tank.hp;
    hp = tank.hp; hurt(b, tank, 40, foe.id); expect(hp - tank.hp).toBeCloseTo(lost + 5, 6); // hard-core rounds: 5 of the armour cancelled
  });
  it("a first-aid kit mends only while nobody has hit the unit for FIT.calm seconds", () => {
    const b = match([{ aegis: { ak: "medkit" } }, null]), u = buy(b, "ak"), foe = buy(b, "rpg", 1);
    foe.x = 1e5; // far away: nobody fights
    hurt(b, u, 50, foe.id);
    const hp = u.hp, calm = Math.ceil(FIT.calm / DT);
    for (let i = 0; i < calm - FIT.every - 1; i++) rtStep(b, []);
    expect(u.hp).toBe(hp);
    for (let i = 0; i < 4 * FIT.every; i++) rtStep(b, []);
    expect(u.hp).toBeGreaterThan(hp);
    for (let i = 0; i < 4000 && u.hp < u.mh; i++) rtStep(b, []);
    expect(u.hp).toBe(u.mh); // never above the full health
  });
  it("sight, oil and speed of a vehicle follow its modules", () => {
    const plain = match(), b = match([{ aegis: { hmr: "lite.thermal" } }, null]);
    const u0 = buy(plain, "hmr"), u = buy(b, "hmr");
    expect(revealRadius(u, [])).toBeCloseTo(revealRadius(u0, []) * 1.6, 6);
    expect(statsFor(b, u).s).toBeCloseTo(statsFor(plain, u0).s * 1.2, 6);
    expect(u.mh).toBeCloseTo(u0.mh * 0.8, 6);
    const oil = (x: any, m: any) => oilDemand(m, 0);
    expect(oil(u, b)).toBeCloseTo(oil(u0, plain) * 0.8, 6);
  });
  it("the card window shows what the match plays with", () => {
    const b = match([{ aegis: { ak: "ap.heavy" } }, null]), u = buy(b, "ak"), d = statsFor(b, u), s = cardStats("ak", b.research[0], "aegis");
    expect(s.range).toBeCloseTo(d.r, 6); expect(s.cd).toBeCloseTo(d.cd, 6); expect(s.speed).toBeCloseTo(d.s, 6); expect(s.dmg).toBeCloseTo(d.d, 6);
    expect(s.hp).toBeCloseTo(u.mh, 6);
    expect(s.armorVal).toBe(1); expect(s.penVal).toBe(5);
  });
  it("the model is told what the unit carries, and a unit without modules looks as before", () => {
    const b = match([{ aegis: { ak: "long.heavy", kol: "bigcal.plated.aps" } }, null]), u = buy(b, "ak"), t = buy(b, "kol"), plain = buy(match(), "ak");
    expect(skinOf(u)).toMatch(/#long\.heavy$/); expect(skinOf(t)).toMatch(/#bigcal\.plated\.aps$/);
    expect(String(skinOf(plain) ?? "")).not.toContain("#");
    expect(skinOf(u).replace(/#[a-z.]+$/, "")).toBe(skinOf(plain) || "");
  });
  it("health with modules is a whole number, in the match and in the card window", () => {
    const b = match([{ aegis: { kol: "bigcal.plated.aps" } }, null]), t = buy(b, "kol");
    expect(Number.isInteger(t.mh)).toBe(true); expect(cardStats("kol", b.research[0], "aegis").hp).toBe(t.mh);
  });
  it("the bars of the show room rank the unit with its modules", () => {
    expect(statRank("ak", "hp", 1, "heavy.exo")).toBeGreaterThan(statRank("ak", "hp"));
    expect(statRank("ak", "range", 1, "short")).toBeLessThan(statRank("ak", "range"));
    expect(statRank("ak", "hp", 1, "")).toBe(statRank("ak", "hp"));
  });
  it("two browsers with the same fits play the same match", () => {
    const run = () => { const b = match([{ aegis: { ak: "short.light", hmr: "plated.fcs" } }, { krasny: { rek: "heavy.medkit", tgr: "autoload.net" } }]); for (const [p, k] of [[0, "ak"], [1, "rek"], [0, "hmr"], [1, "tgr"]] as [number, string][]) rtApply(b, p, { type: "deploy", units: { [k]: 2 } }); for (let i = 0; i < 1500; i++) rtStep(b, []); return JSON.stringify(b.units.map((u: any) => [u.id, u.x, u.y, u.hp, u.ft])); };
    expect(run()).toBe(run());
  });
});
