import { describe, expect, it } from "vitest";
// @ts-ignore
import { KINDS, pickFinale } from "../public/finale-pick.js";

describe("closing scenes", () => {
  it("never takes the same scene twice in a row and reaches all of them", () => {
    for (const last of [null, ...KINDS]) {
      const seen = new Set<string>(); for (let r = 0; r <= 1; r += 0.05) seen.add(pickFinale(last, r));
      expect(seen.has(last as string)).toBe(false); expect(seen.size).toBe(last ? KINDS.length - 1 : KINDS.length);
    }
  });
  it("can be pinned in the address, unknown names are ignored", () => {
    expect(pickFinale("baby", 0, "?start&finale=baby")).toBe("baby"); expect(KINDS).toContain(pickFinale(null, 0.5, "?finale=x"));
  });
});
