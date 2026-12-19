import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module without declarations
import { LEVELS, TARGET_P95_MS, JANK_MS, MAX_GAP_MS, HITCH_MS, MAX_HITCHES, MAX_JANKY, MIN_FRAMES, WARM_MS, WARM_MAX_MS, MEASURE_MS, RUN_MAX_MS, percentile, summarize, chooseLevel } from "../public/gfx-bench-logic.js";

const run = (ms: number, n = 100, extra: number[] = []) => [...Array(n).fill(ms), ...extra];
const sums = (hq: number[], normal: number[], perf: number[] = run(8)) => ({ perf: summarize(perf), normal: summarize(normal), hq: summarize(hq) });

describe("gfx-bench: Konstanten", () => {
  it("drei Stufen, Ziele benannt, Lauf unter 10 s", () => {
    expect(LEVELS).toEqual(["perf", "normal", "hq"]);
    expect(TARGET_P95_MS).toEqual({ hq: 14, normal: 14 });
    expect(MAX_JANKY).toBe(0);
    expect(HITCH_MS).toBeGreaterThan(JANK_MS);
    expect(JANK_MS).toBeGreaterThan(TARGET_P95_MS.hq);
    expect(3 * (WARM_MAX_MS + MEASURE_MS)).toBeLessThanOrEqual(RUN_MAX_MS - 3000); // room for the one-off hitches of HQ
    expect(WARM_MS).toBeLessThanOrEqual(WARM_MAX_MS);
  });
});

describe("gfx-bench: summarize", () => {
  it("Perzentil nach dem naechsten Rang", () => {
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.5)).toBe(5);
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.95)).toBe(10);
    expect(percentile([], 0.5)).toBeNaN();
  });
  it("Median, p95, ruckelnde Bilder", () => {
    const s = summarize(run(16.7, 95, [40, 40, 40, 50, 60]));
    expect(s.frames).toBe(100);
    expect(s.median).toBeCloseTo(16.7);
    expect(s.p95).toBeCloseTo(16.7); // 5 of 100 above: the nearest rank 95 is still 16.7
    expect(s.janky).toBe(5);
    expect(s.maxGap).toBe(60);
    expect(s.valid).toBe(true);
  });
  it("ungueltig: zu wenige Bilder, NaN, Unendlich, 0, negative Werte, langer Bildabstand, kein Feld", () => {
    expect(summarize(run(16, MIN_FRAMES - 1))).toMatchObject({ valid: false, reason: "few" });
    expect(summarize(run(16, MIN_FRAMES))).toMatchObject({ valid: true });
    expect(summarize(run(16, 50, [NaN]))).toMatchObject({ valid: false, reason: "nan" });
    expect(summarize(run(16, 50, [Infinity]))).toMatchObject({ valid: false, reason: "nan" });
    expect(summarize(run(16, 50, [0]))).toMatchObject({ valid: false, reason: "nan" });
    expect(summarize(run(16, 50, [-3]))).toMatchObject({ valid: false, reason: "nan" });
    expect(summarize(run(16, 50, Array(MAX_HITCHES + 1).fill(HITCH_MS)))).toMatchObject({ valid: false, reason: "gap" });
    expect(summarize(run(16, 50, Array(MAX_HITCHES).fill(HITCH_MS)))).toMatchObject({ valid: true, hitches: MAX_HITCHES });
    expect(summarize(undefined as any)).toMatchObject({ valid: false, frames: 0 });
    expect(summarize([])).toMatchObject({ valid: false });
  });
});

describe("gfx-bench: chooseLevel", () => {
  it("schnelle Maschine: HQ", () => {
    expect(chooseLevel(sums(run(11), run(8)))).toMatchObject({ level: "hq", valid: true });
  });
  it("HQ zu langsam, Normal haelt: Normal", () => {
    expect(chooseLevel(sums(run(30), run(14)))).toMatchObject({ level: "normal", valid: true });
  });
  it("beide zu langsam: Performance (auch wenn deren eigene Messung schlecht ist)", () => {
    expect(chooseLevel(sums(run(40), run(33), run(30)))).toMatchObject({ level: "perf", valid: true });
  });
  it("Grenze: p95 genau am Ziel haelt, knapp darueber nicht", () => {
    expect(chooseLevel(sums(run(TARGET_P95_MS.hq), run(8))).level).toBe("hq");
    expect(chooseLevel(sums(run(TARGET_P95_MS.hq + 0.1), run(TARGET_P95_MS.normal))).level).toBe("normal");
    expect(chooseLevel(sums(run(40), run(TARGET_P95_MS.normal + 0.1))).level).toBe("perf");
  });
  it("p95 zaehlt, nicht der Median: einzelne Ausreisser unter 5 % druecken HQ nicht", () => {
    expect(chooseLevel(sums(run(12, 96, [13, 13, 13, 13]), run(8))).level).toBe("hq");
    expect(chooseLevel(sums(run(12, 90, Array(10).fill(20)), run(8))).level).toBe("normal"); // 10 % of the frames at 20 ms pushes the p95 over 14 ms
  });
  it("ungueltige Messung der geprueften Stufen: kein Ergebnis", () => {
    expect(chooseLevel(sums(run(11, 5), run(8)))).toMatchObject({ level: null, valid: false, reason: "few", at: "hq" });
    expect(chooseLevel(sums(run(40), run(10, 50, Array(MAX_HITCHES + 1).fill(2000))))).toMatchObject({ level: null, valid: false, reason: "gap", at: "normal" });
    expect(chooseLevel({})).toMatchObject({ level: null, valid: false, reason: "missing" });
    expect(chooseLevel(null)).toMatchObject({ level: null, valid: false });
  });
  it("ein einziges Ruckeln (ueber JANK_MS) sperrt die Stufe, auch bei gutem p95 (MAX_JANKY = 0)", () => {
    expect(chooseLevel(sums(run(8, 99, [JANK_MS + 1]), run(8))).level).toBe("normal");
    expect(chooseLevel(sums(run(8, 99, [JANK_MS]), run(8))).level).toBe("hq");
  });
  it("einmalige Aussetzer (Shader, erstes Laden) zaehlen als Hitch, nicht als Ruckler", () => {
    const s = summarize(run(8, 99, [1500]));
    expect(s).toMatchObject({ valid: true, hitches: 1, janky: 0, frames: 99 });
    expect(s.maxGap).toBe(1500);
    expect(chooseLevel(sums(run(8, 99, [1500]), run(8))).level).toBe("hq");
  });
  it("HQ gueltig und gut: Normal und Performance werden nicht gebraucht", () => {
    expect(chooseLevel({ hq: summarize(run(10)) })).toMatchObject({ level: "hq" });
  });
  it("HQ gueltig aber zu langsam, Normal ungueltig: kein Ergebnis", () => {
    expect(chooseLevel({ hq: summarize(run(40)), normal: summarize([]) })).toMatchObject({ level: null, valid: false, at: "normal" });
  });
});
