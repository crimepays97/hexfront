// @ts-nocheck
// The running loops of the machine weapons (public/autogun-sfx.js): what keeps them from breaking off in a big battle (Bene 24.12.2026)
import { describe, expect, it } from "vitest";
import { lateBy, voiceStep } from "../public/autogun-sfx.js";

describe("loops of the machine weapons", () => {
  const v = (o = {}) => ({ gain: 0.8, last: 10, at: 10, ...o }), HOLD = 0.2, BUSY = 0.15;
  it("a page that was busy gives its guns the lost time back, a punctual clock gives nothing", () => {
    expect(lateBy(10, 10.4, 0.025)).toBeCloseTo(0.375); expect(lateBy(10, 10.025, 0.025)).toBe(0); expect(lateBy(10, 10.03, 0.025)).toBe(0);
  });
  it("a quiet shot outside the picture does not turn the loud gun down, but takes over once the loud one is silent", () => {
    expect(voiceStep(v(), true, 0.24, 10.1, HOLD, BUSY)).toBe("keep"); expect(voiceStep(v(), true, 0.24, 10.3, HOLD, BUSY)).toBe("move");
  });
  it("with all voices taken a busy voice stays with its shooters; an idle one or a much louder shot moves it", () => {
    expect(voiceStep(v(), false, 0.8, 10.1, HOLD, BUSY)).toBe("skip"); expect(voiceStep(v(), false, 0.8, 10.16, HOLD, BUSY)).toBe("move"); expect(voiceStep(v({ gain: 0.24 }), false, 0.8, 10.05, HOLD, BUSY)).toBe("move");
  });
});
