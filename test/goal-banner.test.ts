// The banner over the goal under the mouse while choosing where to conquer (goal-pick.js): every kind of goal has its words.
import { describe, expect, it } from "vitest";
import { goalTask } from "../public/goal-pick.js";
import { BOONS } from "../public/boons.js";

describe("what the units will do there", () => {
  it("says it as Bene asked", () => {
    expect(goalTask({ kind: "block" }, false, "de")).toBe("Häuserblock einnehmen");
    expect(goalTask({ kind: "factory" }, true, "de")).toBe("Fabrik erobern");
    expect(goalTask({ kind: "crate" }, false, "de")).toBe("Vorratsabwurf sichern");
    expect(goalTask({ kind: "hospital" }, false, "en")).toBe("Take hospital");
  });
  it("knows every kind of goal in both languages", () => {
    for (const kind of ["square", "fuel", "mast", "tower", "crate", "house", "block", ...Object.keys(BOONS)]) for (const l of ["de", "en"]) expect(goalTask({ kind }, false, l), kind).not.toMatch(/undefined/);
  });
});
