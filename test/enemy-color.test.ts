import { describe, expect, it } from "vitest";
import { current, loadColors, resolveEnemy, setFoeColor } from "../public/colors.js";

describe("enemy colour", () => {
  it("takes the opponent's own colour, but not one that looks like mine", () => {
    expect(resolveEnemy({ own: "#2f78ff", foe: "#22aa44" })).toBe("#22aa44");
    expect(resolveEnemy({ own: "#2f78ff", foe: "#2f78ff" })).toBe("#ff3b3b");
    expect(resolveEnemy({ own: "#ff3b3b", foe: null })).toBe("#2f78ff");
  });
  it("ignores an enemy or interface colour saved before the options lost them", () => {
    const old: Record<string, string> = { wf_col_enemy: "#ffaa00", wf_col_enemy_fixed: "1", wf_col_ui: "#ff00ff" };
    loadColors({ get: (k: string) => old[k] ?? null });
    expect(current.ui).toBe("#2cc4e6");
    expect(current.enemy).toBe("#ff3b3b");
    setFoeColor("#22aa44");
    expect(current.enemy).toBe("#22aa44");
  });
});
