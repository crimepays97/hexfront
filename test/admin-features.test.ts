import { describe, expect, it } from "vitest";
import { features } from "../src/features.js";

describe("admin page: what a match used", () => {
  it("counts the events of one seat, research and buildings by key", () => {
    const detail = JSON.stringify({ events: [
      { t: 1, team: 0, k: "nuke" }, { t: 2, team: 1, k: "emp" }, { t: 3, team: 0, k: "research", key: "kevlar" },
      { t: 4, team: 0, k: "build", key: "lab" }, { t: 5, team: 0, k: "nuke" },
    ] });
    expect(JSON.parse(features(detail, 0)!)).toEqual({ nuke: 2, "research.kevlar": 1, "build.lab": 1 });
    expect(JSON.parse(features(detail, 1)!)).toEqual({ emp: 1 });
    expect(features(null, 0)).toBeNull();
    expect(features("not json", 0)).toBeNull();
  });
});
