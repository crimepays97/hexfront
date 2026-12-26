// Every unit card belongs to exactly one faction (Ben 17.12.2026); the two snipers differ: Terra Firma's has more range, Krasny Vektor's Ochotnik more damage.
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtAdvance, RT } from "../public/rt.js";
import { cardIn, UNIT_CARDS, UNIT_FACTION, unitOpen, TIER, cardPrice } from "../public/rt-cards.js";
import { botPlan } from "../public/rt-bot.js";
import { WEAPONS } from "../public/sim.js";
import { FACTION_IDS } from "../public/factions.js";

const SETS: Record<string, string[]> = {
  cartel: ["uzi", "bik", "smu", "erp", "nar", "sic", "fco", "bos", "apc", "shm", "hal", "spw"],
  freedom: ["rsn", "pkr", "plz", "tec", "gue", "gur", "grb", "mol", "rkt", "dhe"],
  krasny: ["flame", "rek", "snk", "lob", "btr", "bab", "zar", "rpg", "vol", "tgr", "eli", "vos", "spw"],
  aegis: ["ak", "gl", "snp", "med", "jav", "hmr", "mini", "kol", "dro", "mas", "bmb", "dar", "spw"],
  aurora: ["rad"],
};
describe("unit sets per faction", () => {
  it("assigns every unit card to exactly one faction, as agreed", () => {
    for (const k of UNIT_CARDS) expect(FACTION_IDS).toContain(UNIT_FACTION[k]);
    for (const f of FACTION_IDS) expect(UNIT_CARDS.filter((k) => cardIn(k, f)).sort()).toEqual([...SETS[f]].sort());
  });
  it("opens a card only to its faction; without a faction the old open set stays", () => {
    for (const k of UNIT_CARDS) for (const f of FACTION_IDS) expect(unitOpen(k, f)).toBe(cardIn(k, f));
    for (const k of ["ak", "kol", "tec", "snp", "flame", "uzi"]) expect(unitOpen(k, null)).toBe(true);
    for (const k of ["bik", "rek", "rsn", "med", "lob", "rad", "snk", "gue", "gur", "grb", "mol", "rkt", "btr", "bab"]) expect(unitOpen(k, null)).toBe(false);
  });
  it("refuses a foreign card at the order", () => {
    const b: any = createRt(3, { factions: ["krasny", "aegis"], houses: false }); b.money = [9e8, 9e8]; b.chips = [999, 999];
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBe("faction");
    expect(rtApply(b, 0, { type: "queue", key: "snk", d: 1 })).toBeNull();
    expect(rtApply(b, 1, { type: "queue", key: "snk", d: 1 })).toBe("faction");
    expect(rtApply(b, 1, { type: "queue", key: "snp", d: 1 })).toBeNull();
  });
  it("snipers: Terra Firma a little more range, Krasny Vektor a little more damage, same price and tier", () => {
    expect(WEAPONS.snp.r).toBeGreaterThan(WEAPONS.snk.r);
    expect(WEAPONS.snk.d).toBeGreaterThan(WEAPONS.snp.d);
    expect(TIER.snk).toBe(2); // Ben 19.12.2026: Tier II (3 order places), 200.000; Bene 23.12.2026: the Terra Firma sniper and the Rebel sniper are tier II too
    expect(cardPrice("snk")).toBe(200_000);
  });
  it("the Rebels' Guerillero has the assault trooper's numbers except the faster gun (20 damage every 0.4 s, Bene 23.12.2026), costs the same, tier I", () => {
    expect([(WEAPONS as any).gue.r, (WEAPONS as any).ak.r]).toEqual([800, 750]); // only the assault trooper got more range (Bene 22.12.2026)
    for (const f of ["s", "bs", "spread", "hp"]) expect((WEAPONS as any).gue[f]).toEqual((WEAPONS as any).ak[f]);
    expect((WEAPONS as any).gue).toMatchObject({ d: 20, cd: 0.4 });
    expect((WEAPONS as any).gur).toMatchObject({ d: 20, cd: 0.4 }); // the mounted one carries the same gun
    expect(cardPrice("gue")).toBe(cardPrice("ak"));
    expect(TIER.gue).toBe(1);
  });
  it("a bot only orders cards of its own faction", () => {
    for (const f of FACTION_IDS.filter((x) => x !== "aurora")) for (const level of ["easy", "medium", "hard", "veryhard"]) {
      const b: any = createRt(11, { factions: [f, "aegis"], houses: false }); b.money = [5e7, 5e7]; b.chips = [999, 999]; b.oil = [9999, 9999];
      rtAdvance(b, 600, []);
      let n = 0;
      for (const a of botPlan(b, 0, Math.random, level, {}) as any[]) if (a.type === "queue" && a.d > 0) { n++; expect(unitOpen(a.key, f)).toBe(true); }
      expect(n).toBeGreaterThan(0);
    }
  });
});
