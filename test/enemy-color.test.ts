import { describe, expect, it } from "vitest";
import { current, fixEnemy, loadColors, newMatchColors, resolveEnemy, setColor, setFoeColor } from "../public/colors.js";

const memory = () => { const m = new Map<string, string>(); return { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => void m.set(k, v) }; };

describe("enemy colour", () => {
  it("takes the opponent's own colour, but not one that looks like mine", () => {
    expect(resolveEnemy({ own: "#2f78ff", foe: "#22aa44" })).toBe("#22aa44");
    expect(resolveEnemy({ own: "#2f78ff", foe: "#2f78ff" })).toBe("#ff3b3b");
    expect(resolveEnemy({ own: "#ff3b3b", foe: null })).toBe("#2f78ff");
  });
  it("a picked colour holds for one match, a ticked one for all", () => {
    const store = memory();
    loadColors(store);
    setFoeColor("#22aa44");
    expect(current.enemy).toBe("#22aa44");
    setColor("enemy", "#ffaa00", store);
    expect(current.enemy).toBe("#ffaa00");
    newMatchColors();
    expect(current.enemy).toBe("#22aa44");
    setColor("enemy", "#ffaa00", store);
    fixEnemy(true, store);
    newMatchColors();
    setFoeColor("#22aa44");
    expect(current.enemy).toBe("#ffaa00");
    loadColors(store);
    expect(current.enemy).toBe("#ffaa00");
    fixEnemy(false, store);
    newMatchColors();
    setFoeColor("#22aa44");
    expect(current.enemy).toBe("#22aa44");
  });
});
