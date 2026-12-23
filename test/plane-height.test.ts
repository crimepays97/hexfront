import { describe, it, expect, beforeEach } from "vitest";
import { CENTRE, planeLift, notePlane, forgetPlane, clearPlanes, planeZ, planeNear } from "../public/plane-height.js";

describe("planes fly twice as high", () => {
  beforeEach(() => clearPlanes());
  it("doubles the height of the body's centre over the ground", () => {
    for (const lift of [120, 280]) expect(planeLift(lift, CENTRE) + CENTRE).toBeCloseTo(2 * (lift + CENTRE));
  });
  it("only knows the planes it was told about", () => {
    expect(planeZ(1)).toBeUndefined();
    notePlane(1, 100, 100, 700);
    expect(planeZ(1)).toBe(700);
    expect(planeNear(150, 100)).toBe(700);
    expect(planeNear(400, 100)).toBeUndefined();
    forgetPlane(1);
    expect(planeZ(1)).toBeUndefined();
  });
});
