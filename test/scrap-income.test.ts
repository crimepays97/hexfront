// The scrap box of the Rebels shows the sum "men x 0,1 = + n/s" (Ben 17.12.2026); houses/points target 4000.
import { describe, it, expect } from "vitest";
import { resourceModel } from "../public/console-view.js";
import { HOUSE } from "../public/houses.js";

describe("scrap income display", () => {
  const base = { lang: "de", seat: 0, screen: "play", oil: 10, chips: 5, scrap: 40, freedom: true, scrapMen: 23, chipIn: 9 };
  it("is infantrymen on the field times 0.1 per second for the Rebels", () => {
    const r = resourceModel(base)!;
    expect(r.chipKind).toBe("scrap");
    expect(r.scrapMen).toBe(23);
    expect(r.scrapPer).toBe(0.1);
    expect(r.chipRate).toBeCloseTo(2.3, 5);
    expect(r.chipN).toBe(40);
  });
  it("keeps the chip rate for the others", () => {
    const r = resourceModel({ ...base, freedom: false })!;
    expect(r.chipKind).toBe("chip");
    expect(r.chipRate).toBe(9);
  });
  it("the target of a match is 4000 points", () => {
    expect(HOUSE.target).toBe(4000);
  });
});
