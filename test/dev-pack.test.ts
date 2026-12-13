import { describe, it, expect } from "vitest";
// @ts-ignore no type file
import { devParse } from "../public/dev-pack.js";

describe("console command /give", () => {
  const names = ["Ben", "Bo Bo"];
  it("parses resource, amount and the player name exactly as typed", () => {
    expect(devParse("/give oil 500 Ben", names, "de").action).toEqual({ type: "give", res: "oil", amount: 500, to: 0 });
    expect(devParse("/give money 1000000 Bo Bo", names, "en").action).toEqual({ type: "give", res: "money", amount: 1000000, to: 1 });
  });
  it("is case sensitive for the name and refuses bad input", () => {
    expect(devParse("/give oil 5 ben", names, "de").error).toContain("nicht gefunden");
    expect(devParse("/give gold 5 Ben", names, "de").error).toContain("money oder oil");
    expect(devParse("/give oil -5 Ben", names, "de").error).toContain("ganze Zahl");
    expect(devParse("/give oil 5", names, "de").error).toContain("Benutzung");
    expect(devParse("/nope", names, "de").error).toContain("Unbekannt");
    expect(devParse("", names, "de").error).toBeTruthy();
  });
});
