import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtAdvance } from "../public/rt.js";
// @ts-ignore
import { simUnit, UNITS } from "../public/sim.js";
// @ts-ignore
import { TIER, UNIT_CARDS, unitOpen, unitPrice } from "../public/rt-cards.js";
// @ts-ignore
import { RT } from "../public/rt.js";

const FACS = ["aegis", "krasny", "cartel", "freedom"];
const cards = (f: string, ok: (k: string) => boolean) => UNIT_CARDS.filter((k: string) => unitOpen(k, f) && ok(k));

describe("weapons factory and airfield discounts (5 % per level, every faction)", () => {
  it("unitPrice: factory −5 % per level on every ground vehicle, none on infantry, airfield −5 % per level on air units", () => {
    for (const f of FACS) {
      const base = (k: string) => unitPrice(k, f, {});
      for (const k of cards(f, (k) => !!UNITS[k] && !UNITS[k].air)) for (const lv of [1, 2, 3]) {
        expect(unitPrice(k, f, { fd: lv })).toBeLessThan(base(k));
        expect(Math.abs(unitPrice(k, f, { fd: lv }) - base(k) * (1 - 0.05 * lv))).toBeLessThanOrEqual(1);
      }
      for (const k of cards(f, (k) => !UNITS[k])) expect(unitPrice(k, f, { fd: 3, ad: 3 })).toBe(base(k));
      for (const k of cards(f, (k) => !!UNITS[k]?.air)) for (const lv of [1, 2, 3]) expect(Math.abs(unitPrice(k, f, { ad: lv }) - base(k) * (1 - 0.05 * lv))).toBeLessThanOrEqual(1);
    }
  });
  it("in the game: building and upgrading sets the level, and the order is charged the cut price", () => {
    for (const f of FACS) {
      const b: any = createRt(7, { factions: [f, "aegis"], houses: false, city: false });
      b.money[0] = 9e9; b.chips[0] = 1e9; b.scrap[0] = 1e9; b.research[0].junta = true; // the Cartel's tier III vehicles need it
      const k = cards(f, (k) => TIER[k] === 3 && !!UNITS[k] && !UNITS[k].air)[0];
      expect(k, f).toBeDefined();
      const charge = () => { const m = b.money[0]; const r = rtApply(b, 0, { type: "queue", key: k, d: 1 }); expect(r, `${f} ${k}`).toBeNull(); const c = m - b.money[0]; rtApply(b, 0, { type: "queue", key: k, d: -1 }); return c; };
      const full = charge();
      expect(rtApply(b, 0, { type: "build", key: "fact" })).toBeNull(); rtAdvance(b, b.tick + RT.buildTicks + 2);
      expect(b.research[0].fd).toBe(1);
      expect(Math.abs(charge() - full * 0.95)).toBeLessThanOrEqual(1);
      for (const lv of [2, 3]) { expect(rtApply(b, 0, { type: "upgrade", key: "fact" })).toBeNull(); expect(b.research[0].fd).toBe(lv); expect(Math.abs(charge() - full * (1 - 0.05 * lv))).toBeLessThanOrEqual(1); }
      expect(b.research[1].fd).toBeUndefined(); // the other side is not touched
      expect(rtApply(b, 0, { type: "build", key: "air" })).toBeNull(); rtAdvance(b, b.tick + RT.buildTicks + 2);
      expect(b.research[0].ad).toBe(1);
      for (const lv of [2, 3]) { expect(rtApply(b, 0, { type: "upgrade", key: "air" })).toBeNull(); expect(b.research[0].ad).toBe(lv); }
    }
  });
});
