import { expect, it } from "vitest";
// @ts-ignore browser module
import { cardPrice, unitPrice } from "../public/rt-cards.js";
// @ts-ignore browser module
import { ALT_RES } from "../public/squad.js";

it("prices of Nunca Voltar in the new Classic (Bene 27.12.2026), the old mode keeps its own", () => {
  for (const [k, v] of Object.entries({ gue: 10_000, mol: 15_000, gur: 25_000, rsn: 20_000, grb: 5_000, dhe: 75_000 })) {
    expect(unitPrice(k, "freedom", ALT_RES), k).toBe(v);
    expect(unitPrice(k, "freedom", {}), k).toBe(cardPrice(k));
  }
});
