import { describe, expect, it } from "vitest";
import { barColor, DEFAULTS, fromHsl, fromHsv, shiftHex, teamShades, toHsl, toHsv, ui, uiShift, zoneTint } from "../public/colors.js";

const near = (a: string, b: string, tol = 1) => [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= tol);

describe("player colours", () => {
  it("defaults are the look the game always had", () => {
    expect(DEFAULTS).toEqual({ ui: "#2cc4e6", own: "#2f78ff", enemy: "#ff3b3b" });
    expect(uiShift(DEFAULTS.ui)).toEqual({ dh: 0, sat: 1 });
    expect(ui("#2cc4e6")).toBe("#cf9e43"); // only the desert look is left: the cyan of the interface turns into sand gold
    expect(teamShades("#2f78ff")).toEqual({ C: "#2f78ff", T: "#4f6f96", D: "#34506f" });
    expect(teamShades("#ff3b3b")).toEqual({ C: "#ff3b3b", T: "#93483d", D: "#6a2f28" });
    expect(zoneTint("#2f78ff")).toBe("rgba(70,120,210,.16)");
    expect(zoneTint("#ff3b3b")).toBe("rgba(210,70,50,.16)");
    expect(barColor("#2f78ff", true)).toBe("#3b82f6");
    expect(barColor("#ff3b3b", false)).toBe("#ef4444");
  });
  it("wheel maths round-trips (HSV and HSL)", () => {
    for (const hex of ["#2cc4e6", "#ff3b3b", "#2f78ff", "#3dff5e", "#808080", "#000000", "#ffffff", "#e0b04a"]) {
      const v = toHsv(hex), l = toHsl(hex);
      expect(near(fromHsv(v.h, v.s, v.v), hex)).toBe(true);
      expect(near(fromHsl(l.h, l.s, l.l), hex)).toBe(true);
    }
  });
  it("UI shift: hue difference wraps to -180..180, saturation factor is clamped", () => {
    const red = uiShift("#ff0000"), grey = uiShift("#808080");
    expect(red.dh).toBeGreaterThan(-180); expect(red.dh).toBeLessThanOrEqual(180);
    expect(Math.abs(Math.abs(red.dh) - 169.1)).toBeLessThan(0.2);
    expect(grey.sat).toBe(0);
    expect(uiShift("#00ffff").sat).toBeLessThanOrEqual(1.5);
    // shifting the default cyan by its own choice gives the chosen hue
    const s = uiShift("#3dff5e");
    expect(Math.abs(toHsl(shiftHex(DEFAULTS.ui, { dh: s.dh, sat: 1 })).h - toHsl("#3dff5e").h)).toBeLessThan(1.5);
  });
  it("only the cyan family follows the UI colour; green and amber stay", () => {
    for (const hex of ["#3dff5e", "#e0b04a", "#ff5555", "#ffffff"]) expect(ui(hex)).toBe(hex);
  });
  it("custom team colours get tinted and darker shades of their own hue", () => {
    const s = teamShades("#22cc66"), h = toHsl("#22cc66").h;
    expect(s.C).toBe("#22cc66");
    expect(Math.abs(toHsl(s.T).h - h)).toBeLessThan(3);
    expect(toHsl(s.D).l).toBeLessThan(toHsl(s.T).l);
    expect(zoneTint("#22cc66")).toBe("rgba(34,204,102,.16)");
    expect(barColor("#22cc66", true)).toBe("#22cc66");
  });
});
