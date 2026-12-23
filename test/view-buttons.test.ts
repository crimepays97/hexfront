import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The view buttons under the minimap sit inside #hud, which lets the mouse through (pointer-events: none). Until V626 they could not be clicked.
const read = (f: string) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");

describe("view buttons under the minimap", () => {
  const rules = [...read("ui2.css").matchAll(/([^{}]+)\{([^{}]*pointer-events:\s*auto[^{}]*)\}/g)].map((m) => m[1]);
  it("take the mouse again", () => {
    expect(rules.some((s) => s.includes("#ministrip :is(#viewbtn,.cambtn)"))).toBe(true);
  });
  it("leave the map and the gaps of the strip click-through", () => {
    expect(rules.filter((s) => /#mini(strip)?\s*(,|$)|\.mapw|canvas/.test(s.trim()))).toEqual([]);
  });
});
