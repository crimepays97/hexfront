import { describe, expect, it } from "vitest";
// @ts-ignore plain JS modules
import * as sim from "../public/sim.js";
// @ts-ignore
import { rtApply } from "../public/rt.js";
// @ts-ignore
import { TUG, TUG_LOADOUT, TUG_TIER } from "../public/tug-cards.js";
// @ts-ignore
import { tugCheck } from "../public/tug.js";
// @ts-ignore
import { tugStats } from "../public/tug-stats.js";
// @ts-ignore
import { tugBot } from "../public/tug-bot.js";
// @ts-ignore
import { newTugMatch } from "../public/tug-match.js";

const { statsOf, statsFor, mulberry32 } = sim as any;
const gun = (key: string) => (key === "rek" ? "ak" : (sim as any).WEAPONS[key] ? key : null);
const of = (key: string) => tugStats(gun(key) ? statsOf("sol", gun(key)) : statsOf(key), key);

describe("Tauziehen: own numbers", () => {
  it("the changed units of preise.md", () => {
    expect([of("uzi").r, of("uzi").hp]).toEqual([750, 100]);
    expect(of("mol").hp).toBe(160);
    expect(of("hmr").d).toBe(13);
    expect([of("dhe").hp, of("dhe").d]).toEqual([700, 5]);
    expect(of("btr").d).toBe(10);
    expect(of("pkr").d).toBe(22);
    expect([of("vos").d, of("vos").pods.d, of("vos").pods.n]).toEqual([3, 75, 4]);
    expect([of("vol").hp, of("vol").scud.splash, of("vol").scud.raise]).toEqual([2000, 200, 3]);
    expect(of("dar").hp).toBe(1600);
    expect(of("mg").noAir).toBe(0);
  });
  it("range at most 900 (snipers and emplacements 1000), no minimum range", () => {
    for (const key of [...Object.keys(TUG_TIER), "mg", "pak", "mor"]) {
      const d = of(key);
      expect(d.r, key).toBeLessThanOrEqual(["snp", "snk", "rsn", "fco", "mg", "pak", "mor"].includes(key) ? 1000 : 900);
      expect(d.min ?? 0, key).toBe(0);
    }
    expect(of("vol")).toBe(of("vol"));
  });
  it("outside Tauziehen nothing changes", () => {
    for (const t of ["vol", "dar", "mor", "mg", "vos", "kol"]) expect(statsFor({ tick: 0 }, { t, team: 0 }).r).toBe(statsOf(t).r);
    expect(statsFor({ tick: 0 }, { t: "sol", w: "uzi", team: 0 }).r).toBe(1870);
    expect(statsOf("vol").min).toBe(2210);
  });
});

describe("Tauziehen: the computer opponent", () => {
  it("never asks for something the rules refuse; buys workers, tiers, levels", () => {
    const { b } = newTugMatch({ seed: 3, bot: [] });
    const rnd = [mulberry32(1), mulberry32(2)];
    const refused: string[] = [];
    // the plan needs no battle: the money is handed out, nothing is stepped (a whole match of two computers takes minutes here)
    for (let turn = 0; turn < 300; turn++) {
      for (const team of [0, 1]) {
        b.money[team] += 80;
        for (const a of tugBot(b, team, rnd[team])) { const err = rtApply(b, team, a); if (err) refused.push(`${turn} ${a.type} ${err}`); }
      }
    }
    expect(refused).toEqual([]);
    for (const team of [0, 1]) {
      expect(b.workers[team]).toBe(TUG.maxWorkers);
      expect(b.tug.tier[team]).toBe(4);
      expect(b.tug.wl[team]).toContain(4);
    }
  });
  it("builds emplacements and lights its trench when the enemy comes", () => {
    const { b } = newTugMatch({ seed: 3, bot: [] });
    b.money = [500, 500];
    b.tick = TUG.trench.first;
    const at = (x: number, i: number) => ({ id: 100 + i, team: 1, t: "sol", w: "ak", card: "ak", born: 0, x, y: 700, dead: false });
    b.units.push(...Array.from({ length: 12 }, (_, i) => at(TUG.hqX + 500, i)), ...Array.from({ length: 8 }, (_, i) => at(TUG.trench.x[0], 20 + i)));
    const types = tugBot(b, 0, mulberry32(1)).map((a: any) => a.key ?? a.type);
    expect(types).toContain("ignite");
    expect(types).toContain("mg");
  });
  it("reads the field, not the enemy's money or order, and does not change the match", () => {
    const { b } = newTugMatch({ seed: 1, loadouts: [TUG_LOADOUT, TUG_LOADOUT] });
    const before = JSON.stringify([b.money, b.queue, b.workers]);
    const a = tugBot(b, 1, mulberry32(5));
    expect(JSON.stringify([b.money, b.queue, b.workers])).toBe(before);
    expect(tugCheck(b, 1, a[0])).toBe(null);
    b.money[0] = 9999; b.queue[0] = { ak: 5 };
    expect(tugBot(b, 1, mulberry32(5))).toEqual(a);
  });
  it("plays in a match of the menu, the same way for the same seed", () => {
    const play = () => { const { f, b } = newTugMatch({ seed: 9 }); for (let i = 0; i < 60 * 90; i++) f.step(f, []); return { b, s: JSON.stringify([b.money, b.queue, b.units.map((u: any) => [u.t, u.team, u.x, u.hp])]) }; };
    const x = play();
    expect(x.b.units.some((u: any) => u.team === 1 && u.born !== undefined)).toBe(true);
    expect(play().s).toBe(x.s);
  }, 60_000);
});
