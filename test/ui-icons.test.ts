import { describe, it, expect } from "vitest";
import { UI_ICON_NAMES, UI_ICON_PATHS, uiIcon } from "../public/ui-icons.js";

const WANT = ["money", "oil", "chip", "scrap", "shard", "income", "quicksell", "houses", "points",
  "stance_neutral", "stance_defence", "stance_attack", "stance_post", "stance_hold", "stance_mid", "stance_guard", "stance_flee", "view_normal", "view_analysis", "view_action", "view_cinema",
  "wave", "settings", "sound", "speed", "pause", "help"];

describe("ui-icons", () => {
  it("has all 27 symbols", () => {
    expect([...UI_ICON_NAMES].sort()).toEqual([...WANT].sort());
    for (const n of WANT) expect(UI_ICON_PATHS[n].length).toBeGreaterThan(20);
  });
  it("each symbol is well-formed SVG without text", () => {
    for (const n of WANT) {
      const s = uiIcon(n, 20);
      expect(s).toMatch(/^<svg [^>]*viewBox="0 0 24 24"[^>]*>.*<\/svg>$/s);
      expect(s).not.toMatch(/<text|<tspan|<foreignObject/);
      expect(s).toContain("currentColor");
      // balanced tags: only self-closed <path .../> inside
      const inner = s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
      expect(inner.replace(/<path [^>]*\/>/g, "")).toBe("");
      // path data has only commands, numbers and separators
      for (const m of inner.matchAll(/ d="([^"]*)"/g)) expect(m[1]).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s-]+$/);
    }
  });
  it("unknown name gives an empty string", () => { expect(uiIcon("nope")).toBe(""); });
  it("public/ui-icons.js is in sync with the source", async () => {
    const src = await import("../docs/packages/ui-symbole/icons-src.mjs");
    for (const n of WANT) expect(UI_ICON_PATHS[n]).toBe(src.ICONS[n]);
  });
});
