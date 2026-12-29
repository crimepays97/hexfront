import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore
import { FINALE_MAX, KINDS, pickFinale, titleAt } from "../public/finale-pick.js";
// @ts-ignore
import { OUTRO } from "../public/music.js";

describe("closing scenes", () => {
  it("never takes the same scene twice in a row and reaches all of them", () => {
    for (const last of [null, ...KINDS]) {
      const seen = new Set<string>(); for (let r = 0; r <= 1; r += 0.05) seen.add(pickFinale(last, r));
      expect(seen.has(last as string)).toBe(false); expect(seen.size).toBe(last ? KINDS.length - 1 : KINDS.length);
    }
  });
  it("lasts at most 15 seconds together with the title (rule of Bene, 29.12.2026)", () => {
    expect(FINALE_MAX).toBe(15);
    for (const k of KINDS) {
      const s = readFileSync(k === "generals" ? "public/finale3d.js" : `public/finale-${k}.js`, "utf8"), fade1 = Number(/\bfade1: ([\d.]+)/.exec(s)![1]);
      expect(titleAt({ fade1 }) + OUTRO.hold, k).toBeLessThanOrEqual(FINALE_MAX);
    }
  });
  it("can be pinned in the address, unknown names are ignored", () => {
    expect(pickFinale("baby", 0, "?start&finale=baby")).toBe("baby"); expect(KINDS).toContain(pickFinale(null, 0.5, "?finale=x"));
  });
});
