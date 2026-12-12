import { describe, expect, it } from "vitest";
import { isCameraKey, moveStep, SPEED, TURN } from "../public/camera-keys.js";

describe("camera keys", () => {
  it("W A S D pan the view, Q E turn it", () => {
    expect(moveStep(["w"], 1)).toEqual({ dx: 0, dy: SPEED, dyaw: 0 });
    expect(moveStep(["s"], 1)).toEqual({ dx: 0, dy: -SPEED, dyaw: 0 });
    expect(moveStep(["a"], 1)).toEqual({ dx: SPEED, dy: 0, dyaw: 0 });
    expect(moveStep(["d"], 1)).toEqual({ dx: -SPEED, dy: 0, dyaw: 0 });
    expect(moveStep(["q"], 1).dyaw).toBe(-TURN);
    expect(moveStep(["e"], 1).dyaw).toBe(TURN);
  });
  it("opposite keys cancel, diagonals are not faster, no key means no movement", () => {
    expect(moveStep(["w", "s"], 1)).toEqual({ dx: 0, dy: 0, dyaw: 0 });
    expect(moveStep(["q", "e"], 1).dyaw).toBe(0);
    const d = moveStep(["w", "d"], 1);
    expect(Math.hypot(d.dx, d.dy)).toBeCloseTo(SPEED, 6);
    expect(moveStep([], 1)).toEqual({ dx: 0, dy: 0, dyaw: 0 });
  });
  it("speed follows the frame time", () => {
    expect(moveStep(["w"], 0.5).dy).toBe(SPEED / 2);
  });
  it("only these six keys belong to the camera", () => {
    for (const k of ["w", "a", "s", "d", "q", "e"]) expect(isCameraKey(k)).toBe(true);
    for (const k of ["r", "f", "z", "escape", "enter", " "]) expect(isCameraKey(k)).toBe(false);
  });
});
