import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { SHOW, STAGE, STAGE_FORTS, stageable } from "../public/unit-stage.js";
// @ts-expect-error plain JS module without types
import { UNIT_CARDS } from "../public/rt-cards.js";

// The firing demonstration of the units overview (Bene 22.12.2026): every card shows its weapon by the real rules
const SHOTS = new Set(["fire", "flame", "rkt", "bmbdrop", "chop", "c4throw"]);
const play = (key: string, sec: number) => {
  SHOW.start(key);
  const run = SHOW.n, seen: string[] = []; let healed = false;
  const ally = SHOW.b.units.find((u: { team: number; t: string }) => u.team === 0 && u !== SHOW.me), hp0 = ally?.hp;
  for (let i = 0; i < sec * 60 && SHOW.n === run && !SHOW.due; i++) for (const e of SHOW.step(1 / 60 + 1e-9)) seen.push(e.k);
  if (ally && ally.hp > hp0) healed = true;
  return { seen, healed };
};

describe("unit stage", () => {
  it("every unit and every armed emplacement fires within 6 seconds", () => {
    for (const k of [...UNIT_CARDS, ...STAGE_FORTS]) {
      if (k === "med" || k === "rad" || k === "spw") continue;
      expect(play(k, 6).seen.some((s) => SHOTS.has(s)), k).toBe(true);
    }
  });
  it("the ambulance heals the damaged tank beside it", () => { expect(play("med", 6).healed).toBe(true); });
  it("the enemy is never drawn, except the men the biker needs", () => {
    for (const k of UNIT_CARDS) { SHOW.start(k); for (const f of SHOW.foes) expect(!!f.unseen, k).toBe(STAGE[k]?.foe !== "men"); }
  });
  it("the show goes on for ever: the unit does not run off, die or end the match", () => {
    for (const k of ["ak", "kol", "dro", "bos"]) { SHOW.start(k); for (let i = 0; i < 60 * 60; i++) SHOW.step(1 / 60 + 1e-9); expect(SHOW.me.dead || SHOW.me.home || SHOW.b.over, k).toBeFalsy(); }
  });
  it("the worker has his own show: no unit of the rules, it never ends", () => {
    expect(stageable("worker")).toBe(true); SHOW.start("worker");
    expect(SHOW.me.worker).toBe(true); expect(SHOW.b.units).toHaveLength(0);
    for (let i = 0; i < 50; i++) expect(SHOW.step(0.2)).toEqual([]);
    expect(SHOW.due).toBe(false); SHOW.stop();
  });
  it("wire, camp and tunnel stand there without a fight, the tunnel exit is not shown", () => { for (const k of ["wire", "camp", "tun"]) { expect(stageable(k)).toBe(true); SHOW.start(k); expect(SHOW.me.site).toBe(k); expect(SHOW.step(1)).toEqual([]); } expect(stageable("tex")).toBe(false); SHOW.stop(); expect(SHOW.b).toBeNull(); });
});

describe("stats of the firing demonstration", () => {
  it("every shown card has its main numbers marked in the card window, and a rank between 0 and 1", async () => {
    const { cardTip, cardStats, statRank } = await import("../public/card-tip.js");
    const { UNIT_CARDS } = await import("../public/rt-cards.js");
    for (const k of [...UNIT_CARDS, "mor", "mg", "pak"]) {
      const tip = cardTip(k, "de");
      expect(tip, k).toContain('data-s="hp"');
      for (const s of [...tip.matchAll(/data-s="(\w+)"/g)].map((m) => m[1])) {
        const r = statRank(k, s); expect(r, k + s).toBeGreaterThanOrEqual(0); expect(r).toBeLessThanOrEqual(1);
        if (cardStats(k)![s as "hp"] > 0) expect(r, k + s).toBeGreaterThan(0);
      }
    }
    expect(statRank("kol", "penVal")).toBe(0.5); expect(statRank("mas", "dmg")).toBe(1); expect(statRank("mas", "hp")).toBe(1); expect(statRank("ak", "armorVal")).toBe(0);
    expect(statRank("dhe", "cd")).toBe(1); // the shortest attack interval is the best
  });
});

describe("tactical strikes in the show room (Bene 22.12.2026)", () => {
  it("every strike is ordered by the real rules, hits something and starts again", () => {
    for (const k of ["strike", "emp", "gunship", "nuke"]) {
      expect(stageable(k), k).toBe(true); SHOW.start(k);
      const b = SHOW.b; expect(b.strikes.length + b.emps.length + b.gunships.length + b.nukes.length, k).toBe(1);
      let slowed = false;
      for (let i = 0; i < 30 * 60 && !SHOW.due; i++) { SHOW.step(1 / 60 + 1e-9); if (b.emps.length && b.tick > 240) slowed = true; }
      expect(SHOW.due, k).toBe(true);
      if (k === "emp") expect(slowed).toBe(true); else expect(SHOW.foes.filter((f: { dead: boolean }) => f.dead).length, k).toBeGreaterThan(3);
    }
    SHOW.start("ak"); expect(SHOW.frame).toBeNull(); SHOW.stop();
  }, 20000);
  // Bene 23.12.2026: the camera shook with the fliers. The simulation takes 60 steps a second, a 144 Hz screen draws between them
  it("a flying unit is drawn moving evenly, whatever the picture rate", () => {
    SHOW.start("bmb"); const at = () => ({ x: SHOW.me.x + (SHOW.me.lag?.x ?? 0), y: SHOW.me.y + (SHOW.me.lag?.y ?? 0) });
    for (let i = 0; i < 144; i++) SHOW.step(1 / 144);
    let p = at(); const d: number[] = [];
    for (let i = 0; i < 72; i++) { SHOW.step(1 / 144); const q = at(); d.push(Math.hypot(q.x - p.x, q.y - p.y)); p = q; }
    expect(Math.min(...d)).toBeGreaterThan(1); expect(Math.max(...d) / Math.min(...d)).toBeLessThan(1.2); // stepped it would be 0 or 5.8
    SHOW.stop();
  });
  it("a helicopter in the show room is not jolted by its own shots", () => {
    for (const k of ["dro", "vos", "hal", "dhe"]) { SHOW.start(k); expect(SHOW.me.calm, k).toBe(true); }
    SHOW.start("mini"); expect(SHOW.me.calm).toBeFalsy(); SHOW.stop();
  });
});

describe("levels of the units in the wiki (Bene 26.12.2026)", () => {
  it("card, show room and match give the same numbers for level II and III", async () => {
    const { cardStats, cardTip, unitLevels, levelNote } = await import("../public/card-tip.js");
    const { XP } = await import("../public/xp.js");
    const { statsFor, UNITS } = await import("../public/sim.js");
    for (const k of UNIT_CARDS.filter((q: string) => unitLevels(q))) {
      expect(UNITS[k]?.bld || UNITS[k]?.immobile, k).toBeFalsy();
      const one = cardStats(k)!;
      for (const lv of [2, 3]) {
        const s = cardStats(k, {}, undefined, lv)!;
        expect(s.hp, k).toBeCloseTo(one.hp * (1 + XP.hp * (lv - 1)), 6);
        expect(cardTip(k, "de", {}, undefined, false, lv), k).not.toMatch(/NaN|undefined/);
        SHOW.lv = 1; SHOW.start(k); const mh = SHOW.me.mh, sp = statsFor(SHOW.b, SHOW.me).s;
        SHOW.lv = lv; SHOW.start(k);
        expect(SHOW.me.mh, k).toBeCloseTo(mh * (1 + XP.hp * (lv - 1)), 6); expect(SHOW.b.stat[SHOW.me.id].lv).toBe(lv);
        if (one.speed) expect(statsFor(SHOW.b, SHOW.me).s / sp, k).toBeCloseTo(s.speed / one.speed, 6);
      }
    }
    SHOW.lv = 1; SHOW.stop();
    expect(cardStats("ak", {}, undefined, 3)!.dmg).toBeCloseTo(cardStats("ak")!.dmg * 1.4, 6);
    expect(levelNote(3, "de", "ak", "aegis")).toBe("1 Commander-Punkt und 156.000 $, ab Commander-Stufe 5: +40 % Leben, +40 % Schaden, +20 % Tempo");
    for (const k of ["bos", "med", "rad", "spw", "mg", "worker"]) expect(unitLevels(k), k).toBe(false);
  });
});
