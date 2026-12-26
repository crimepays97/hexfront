import { describe, it, expect } from "vitest";
// @ts-ignore plain JS modules
import { createRt } from "../public/rt.js";
// @ts-ignore
import { pointsMult } from "../public/probe.js";

describe("the new Classic has no rising stakes (Bene 26.12.2026)", () => {
  it("counts every point once, while Endless Spawn 20s keeps its acts", () => {
    const make = (alt: boolean) => createRt(5, { factions: ["aegis", "krasny"], probe: true, alt });
    for (const min of [0, 9, 15]) expect(pointsMult(make(true), min * 3600)).toBe(1);
    expect([0, 9, 15].map((min) => pointsMult(make(false), min * 3600))).toEqual([0.5, 1.5, 3]);
  });
});
