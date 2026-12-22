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
      if (k === "med" || k === "rad") continue;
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
  it("wire, camp and tunnels have nothing to show", () => { for (const k of ["wire", "camp", "tun", "tex"]) expect(stageable(k)).toBe(false); SHOW.stop(); expect(SHOW.b).toBeNull(); });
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
