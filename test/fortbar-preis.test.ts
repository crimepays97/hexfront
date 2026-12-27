import { describe, expect, it } from "vitest";
// @ts-ignore browser module
import { fortbar, fortbarClick } from "../public/fortbar.js";
// @ts-ignore browser module
import { priceIn } from "../public/rt-cards.js";

const ctx = (money: number, faction = "freedom") => ({ alt: true, live: true, money, faction, lang: "de" });
const card = (key: string) => ({ closest: () => ({ dataset: { card: key } }) });

describe("fortifications in the new Classic", () => {
  it("stand from the cheapest to the dearest", () => {
    for (const f of ["aegis", "cartel", "freedom", "krasny"]) {
      const p = [...fortbar(ctx(9e9, f)).matchAll(/data-card="(\w+)"/g)].map((m) => priceIn(m[1], true));
      expect(p.length).toBeGreaterThan(5);
      expect(p).toEqual([...p].sort((a, b) => a - b));
    }
  });
  it("can be chosen with exactly the price the card shows", () => {
    for (const k of ["bag", "wire", "camp", "mg", "pak", "mor"]) {
      expect(fortbarClick(ctx(priceIn(k, true)), card(k))).toEqual({ type: "fortSel", key: k });
      expect(fortbarClick(ctx(priceIn(k, true) - 1), card(k))).toBeNull();
    }
  });
});
