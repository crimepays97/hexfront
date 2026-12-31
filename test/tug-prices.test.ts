import { describe, expect, it } from "vitest";
import { createRt, rtApply } from "../public/rt.js";
import { TUG_LOADOUT, tugRules } from "../public/tug-cards.js";
import { tugNextUp } from "../public/tug.js";

describe("tug: prices of the rules of the match", () => {
  for (const [v2, worker, tier2, up2] of [[false, 36, 120, 70], [true, 120, 280, 220]] as const) {
    it(`${v2 ? "new" : "old"} rules: worker ${worker}, tier 2 ${tier2}, worker level 2 ${up2}`, () => {
      const b: any = createRt(1, { tug: { v2, loadout: [TUG_LOADOUT, TUG_LOADOUT] } });
      const buy = (type: string, price: number) => {
        b.money = [price - 1, 0];
        expect(rtApply(b, 0, { type })).toBe("money");
        b.money = [price, 0];
        expect(rtApply(b, 0, { type })).toBeFalsy();
        expect(b.money[0]).toBe(0);
      };
      buy("worker", worker);
      buy("tierup", tier2);
      expect(tugNextUp(b, 0)!.price).toBe(up2);
      buy("workerup", up2);
      expect(tugRules(v2).tierPrice[4]).toBe(v2 ? 1200 : 900);
    });
  }
});
