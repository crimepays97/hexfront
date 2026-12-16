// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, RT, rtAdvance, rtApply, rtEntry, rtPreview, rtValid, chipRate, chipNext } from "../public/rt.js";
import { cardPrice, chipPrice } from "../public/rt-cards.js";
import { botPlan } from "../public/rt-bot.js";
import { cardTip } from "../public/card-tip.js";

const world = () => { const b = createRt(5, { city: false }); b.units.length = 0; b.money = [9e8, 9e8]; return b; };
const run = (b, secs) => rtAdvance(b, b.tick + Math.round(secs * 60));

describe("Mikrochips (docs/packages/mikrochips.md)", () => {
  it("has the agreed numbers", () => {
    expect([chipPrice("kol"), chipPrice("mini"), chipPrice("dro"), chipPrice("mas"), chipPrice("jav")]).toEqual([40, 40, 50, 125, 10]);
    for (const k of ["uzi", "ak", "flame", "gl", "snp", "tec", "bik", "rek", "med", "rad"]) expect(chipPrice(k)).toBe(0);
    expect(RT.chipRate).toEqual([0, 0.75, 1.5, 2.625, 4.5]);
    expect(RT.chipCost).toEqual([150_000, 100_000, 200_000, 400_000]);
    expect(RT.chipStart).toBe(0);
  });
  it("tier I needs no chips; tier II and III are refused without them", () => {
    const b = world();
    expect(b.chips).toEqual([0, 0]);
    expect(rtApply(b, 0, { type: "queue", key: "ak", d: 1 })).toBeNull();
    expect(rtApply(b, 0, { type: "queue", key: "kol", d: 1 })).toBe("chips");
    expect(rtApply(b, 0, { type: "queue", key: "mas", d: 1 })).toBe("chips");
  });
  it("books the chips once at the click and gives 70 % back when taken out", () => {
    const b = world(); b.chips = [200, 0];
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "queue", key: "mas", d: 1 })).toBeNull();
    expect(b.chips[0]).toBe(75);
    expect(b.money[0]).toBe(m - cardPrice("mas"));
    expect(rtApply(b, 0, { type: "queue", key: "mas", d: 1 })).toBe("chips"); // 75 < 125
    expect(rtApply(b, 0, { type: "queue", key: "mas", d: -1 })).toBeNull();
    expect(b.chips[0]).toBeCloseTo(75 + 87.5, 6);
  });
  it("the standing order costs no chips at the tick", () => {
    const b = world(); b.chips = [100, 0];
    rtApply(b, 0, { type: "queue", key: "kol", d: 1 });
    const c = b.chips[0];
    run(b, 45); // two ticks
    expect(b.units.filter((u) => u.team === 0 && u.t === "kol").length).toBeGreaterThanOrEqual(2);
    expect(b.chips[0]).toBe(c);
  });
  it("the factory builds in 5 s, then makes 0.75 chip/s; upgrades 1.5 / 2.625 / 4.5 for 100k / 200k / 400k", () => {
    const b = world();
    expect(chipRate(b, 0)).toBe(0);
    run(b, 10);
    expect(b.chips[0]).toBe(0); // no factory, no chips
    expect(rtApply(b, 0, { type: "upgrade", key: "chip" })).toBe("bad");
    const m0 = b.money[0];
    expect(rtApply(b, 0, { type: "build", key: "chip" })).toBeNull();
    expect(b.money[0]).toBe(m0 - 150_000);
    run(b, RT.buildTicks / 60 + 0.2);
    expect(b.chipLv[0]).toBe(1);
    const c1 = b.chips[0]; run(b, 10);
    expect(b.chips[0] - c1).toBeCloseTo(7.5, 0);
    let mt = b.money[0];
    for (const [lv, price, rate] of [[2, 100_000, 1.5], [3, 200_000, 2.625], [4, 400_000, 4.5]]) {
      expect(chipNext(b, 0)).toBe(price);
      mt = b.money[0];
      expect(rtApply(b, 0, { type: "upgrade", key: "chip" })).toBeNull();
      expect(b.money[0]).toBe(mt - price);
      expect(b.chipLv[0]).toBe(lv);
      const c = b.chips[0]; run(b, 10);
      expect(b.chips[0] - c).toBeCloseTo(rate * 10, 0);
    }
    expect(chipNext(b, 0)).toBeNull();
    expect(rtApply(b, 0, { type: "upgrade", key: "chip" })).toBe("built");
  });
  it("an upgrade without key is still the oil tower; the chip upgrade is a valid logged action", () => {
    expect(rtValid({ type: "upgrade" })).toBe(true);
    expect(rtValid({ type: "upgrade", key: "chip" })).toBe(true);
    expect(rtValid({ type: "upgrade", key: "lab" })).toBe(false);
    expect(rtEntry(1, 0, { type: "upgrade", key: "chip" }).a).toEqual({ type: "upgrade", key: "chip" });
    expect(rtEntry(1, 0, { type: "upgrade" }).a).toEqual({ type: "upgrade" });
  });
  it("the preview copy of a team does not touch the real chips", () => {
    const b = world(); b.chips = [200, 0];
    const p = rtPreview(b, 0, [{ type: "queue", key: "kol", d: 1 }]);
    expect(p.chips[0]).toBe(160);
    expect(b.chips[0]).toBe(200);
  });
  it("chips can be given for testing, never taken away", () => {
    const b = world();
    expect(rtValid({ type: "give", res: "chips", amount: 500, to: 0 })).toBe(true);
    expect(rtValid({ type: "give", res: "chips", amount: -5, to: 0 })).toBe(false);
    rtApply(b, 0, { type: "give", res: "chips", amount: 500, to: 0 });
    expect(b.chips[0]).toBe(500);
  });
  it("the hover window names the chip price of tier II and III cards only", () => {
    expect(cardTip("mas", "de")).toContain("Mikrochips");
    expect(cardTip("kol", "en")).toContain("Microchips");
    expect(cardTip("ak", "de")).not.toContain("Mikrochips");
  });
  it("the bot builds the chip factory and orders tier II and III only with chips", () => {
    const b = world(); b.money = [3e6, 3e6];
    const rnd = () => 0.5;
    const first = botPlan(b, 0, rnd, "veryhard", {});
    expect(first.some((a) => a.type === "build" && a.key === "chip")).toBe(true);
    expect(first.some((a) => a.type === "queue" && chipPrice(a.key) > 0)).toBe(false); // no chips yet: no tier II or III
    b.chips = [9999, 0]; b.chip = [true, false]; b.chipLv = [1, 0]; b.oilLv = [3, 0]; b.oil = [900, 0];
    let tier2 = 0;
    for (let i = 0; i < 12; i++) for (const a of botPlan(b, 0, () => (i + 1) / 13, "veryhard", {})) if (a.type === "queue" && chipPrice(a.key) > 0) tier2 += a.n ?? 1;
    expect(tier2).toBeGreaterThan(0);
  });
});

describe("selling chips", () => {
  it("100 chips bring 10.000 money, like oil but worth more", () => {
    const b: any = createRt(3, { houses: false });
    b.chips = [250, 0];
    const m = b.money[0];
    expect(rtApply(b, 0, { type: "sell", n: 100, res: "chips" })).toBeNull();
    expect(b.money[0]).toBe(m + 10_000);
    expect(b.chips[0]).toBe(150);
    expect(rtApply(b, 1, { type: "sell", n: 100, res: "chips" })).toBe("chips");
  });
});
