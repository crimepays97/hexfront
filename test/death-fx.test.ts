// The destruction of each vehicle (public/death-fx.js, Bene 23.12.2026). Looks only: what must hold is that every vehicle has one and that
// the wreck ends up where the simulation has it (its scrap, its fire and its soot mark are there).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-ignore
import { DEATHS } from "../public/death-scripts.js";
// @ts-ignore
import { AIR, fallOf } from "../public/wreck-fall.js";

// models3d.js needs the graphics library: its list of wrecks is read from the text
const HAS_WRECK = readFileSync(new URL("../public/models3d.js", import.meta.url), "utf8").match(/HAS_WRECK = \{([^}]*)\}/)![1].match(/\w+(?=:)/g)!;
const EMPLACEMENTS = ["mor", "pak", "mg"];
const off = (a: number) => Math.abs(a - Math.round(a / (Math.PI * 2)) * Math.PI * 2);

describe("vehicle destructions", () => {
  it("every vehicle that leaves a wreck has its own", () => {
    expect(Object.keys(DEATHS).sort()).toEqual(HAS_WRECK.filter((k) => !EMPLACEMENTS.includes(k)).sort());
  });
  it("is over in time and leaves the wreck where the unit died", () => {
    for (const [kind, d] of Object.entries<any>(DEATHS)) {
      expect(d.dur, kind).toBeGreaterThanOrEqual(1.5);
      expect(d.dur, kind).toBeLessThanOrEqual(4);
      for (const [t] of d.at) expect(t, kind).toBeLessThan(d.dur);
      const end = d.pose(d.dur).body ?? {};
      expect(Math.hypot(end.f ?? 0, end.s ?? 0), kind).toBeLessThanOrEqual(12); // model units: within its own length
      expect(Math.abs(end.h ?? 0), kind).toBeLessThan(0.5); // it lies on the ground
      expect(off(end.roll ?? 0), kind).toBeLessThan(1.4);
      expect(off(end.pitch ?? 0), kind).toBeLessThan(0.3);
    }
  });
  it("an aircraft has hit the ground before its script ends", () => {
    for (const kind of Object.keys(AIR)) expect(fallOf(kind).drop, kind).toBeLessThan(DEATHS[kind].dur);
  });
});
