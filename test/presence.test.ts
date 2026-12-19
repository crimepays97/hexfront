import { describe, it, expect } from "vitest";
import { touch, ONLINE_MS, ONLINE_MAX, TAB_ID } from "../src/presence";

describe("presence (online count)", () => {
  it("counts each tab once, the caller included", () => {
    const seen: Record<string, number> = {};
    expect(touch(seen, "aaaaaaaa", 1000)).toBe(1);
    expect(touch(seen, "bbbbbbbb", 2000)).toBe(2);
    expect(touch(seen, "aaaaaaaa", 3000)).toBe(2); // same tab again
  });
  it("drops tabs that were not seen for 90 s", () => {
    const seen: Record<string, number> = {};
    touch(seen, "aaaaaaaa", 0); touch(seen, "bbbbbbbb", 50_000);
    expect(touch(seen, "cccccccc", ONLINE_MS + 10_000)).toBe(2); // a is gone (90 s + 10 s), b and c are there
    expect(touch(seen, "cccccccc", ONLINE_MS + 200_000)).toBe(1); // only the caller is left
  });
  it("is bounded against made-up ids", () => {
    const seen: Record<string, number> = {};
    for (let i = 0; i < ONLINE_MAX + 50; i++) touch(seen, "id" + String(i).padStart(8, "0"), 1);
    expect(Object.keys(seen).length).toBe(ONLINE_MAX);
    expect(touch(seen, "id00000000", 2)).toBe(ONLINE_MAX); // known ids still refresh
  });
  it("accepts only plain tab ids", () => {
    expect(TAB_ID.test("a1b2c3d4e5")).toBe(true);
    expect(TAB_ID.test("../x")).toBe(false);
    expect(TAB_ID.test("short")).toBe(false);
  });
});
