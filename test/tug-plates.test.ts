import { describe, expect, it } from "vitest";
// @ts-ignore
import { wirePlate, minePlate } from "../public/tug-plates.js";

describe("tug: plates of wire and mines on the field", () => {
  it("the own wire is a yellow button when free, shows the seconds while locked", () => {
    expect(wirePlate({ up: false, lockUntil: 0 }, 100, true, "de", "R")).toEqual({ text: "Draht ziehen (R)", hot: true });
    expect(wirePlate({ up: true, lockUntil: 0 }, 100, true, "de", "R")).toEqual({ text: "Draht entfernen (R)", hot: true });
    expect(wirePlate({ up: true, lockUntil: 100 + 12 * 60 }, 100, true, "de")).toEqual({ text: "Stacheldraht 12 s", hot: false });
    expect(wirePlate({ up: true, lockUntil: 0 }, 100, false, "en")).toEqual({ text: "Barbed wire", hot: false });
  });
  it("only the own ready minefield is yellow", () => {
    expect(minePlate({ ready: 0 }, 100, true, "de")).toEqual({ text: "Minen bereit", hot: true });
    expect(minePlate({ ready: 0 }, 100, false, "de").hot).toBe(false);
    expect(minePlate({ ready: 160 }, 100, true, "de")).toEqual({ text: "Minen 1 s", hot: false });
  });
});
