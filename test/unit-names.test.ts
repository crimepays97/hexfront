import { describe, it, expect } from "vitest";
// @ts-ignore plain JS module
import { ownName, setOwnName, NAME_MAX, escName } from "../public/unit-names.js";

describe("own names for units", () => {
  it("keeps a trimmed, limited name per match; empty takes it away", () => {
    setOwnName(1, 7, "  Der   Lange ");
    expect(ownName(1, 7)).toBe("Der Lange");
    setOwnName(1, 8, "x".repeat(60));
    expect(ownName(1, 8)!.length).toBe(NAME_MAX);
    setOwnName(1, 7, "   ");
    expect(ownName(1, 7)).toBe(null);
    expect(ownName(2, 8)).toBe(null); // another match
  });
  it("cannot break out of the unit window's markup", () => expect(escName('<b a="1">&')).toBe("&lt;b a=&quot;1&quot;&gt;&amp;"));
});
