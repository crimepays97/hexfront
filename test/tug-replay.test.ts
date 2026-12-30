// @ts-nocheck - plain JS modules
// A saved "Tauziehen" match (tugRecord, tug-net.js) computed again by tools/tug-replay.mjs (docs/packages/tauziehen-pvp.md, P4).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { tugRecord } from "../public/tug-net.js";
import { newTugMatch } from "../public/tug-match.js";
import { TUG_LOADOUT } from "../public/tug-cards.js";
import { replay } from "../tools/tug-replay.mjs";

const loadouts = [TUG_LOADOUT, TUG_LOADOUT];
function record(seed: number, ticks: number) {
  const M = newTugMatch({ seed, loadouts, bot: [0, 1] });
  // the two computers give the orders; a room match has no `levels`, so the log is played again on a state without them
  while (M.b.tick < ticks && !M.b.over) M.f.step(M.f, []);
  const s = { b: M.b, seed, late: null, seen: 0, tug: { loadouts, v2: false } };
  return { s, rec: JSON.parse(JSON.stringify(tugRecord(s, "test"))) };
}

describe("Tauziehen: replay of a saved match", () => {
  const { s, rec } = record(7, 3100);

  it("the same sums; a changed sum, order or end is reported at the first tick", () => {
    expect(rec.log.length).toBeGreaterThan(0);
    const ok = replay(rec);
    expect([ok.diff, ok.tick, ok.sums]).toEqual([null, rec.tick, rec.sums]);
    const bad = structuredClone(rec);
    bad.sums[2].hash ^= 1; bad.sums[4].hash ^= 1;
    expect(replay(bad).diff.tick).toBe(1800);
    expect(replay({ ...rec, log: rec.log.slice(1) }).diff).not.toBeNull();
    expect(replay({ ...rec, final: rec.final ^ 1 }).diff.tick).toBe(rec.tick);
  }, 60_000);

  it("nothing is saved while the state is behind", () => {
    expect(tugRecord({ ...s, late: 10 }, "test")).toBeNull();
    expect(tugRecord({ ...s, seen: s.b.tick + 1 }, "test")).toBeNull();
  });

  it("the tool prints all sums and ends with 0, 1 or 2", () => {
    const tool = fileURLToPath(new URL("../tools/tug-replay.mjs", import.meta.url)), dir = mkdtempSync(join(tmpdir(), "tug-replay-"));
    try {
      const good = join(dir, "good.json"), bad = join(dir, "bad.json");
      writeFileSync(good, JSON.stringify(rec));
      writeFileSync(bad, JSON.stringify({ ...rec, final: rec.final ^ 1 }));
      const out = execFileSync(process.execPath, [tool, good], { encoding: "utf8" });
      for (const x of rec.sums) expect(out).toContain(`tick ${x.tick} `);
      expect(spawnSync(process.execPath, [tool, bad], { encoding: "utf8" })).toMatchObject({ status: 1 });
      expect(spawnSync(process.execPath, [tool, join(dir, "no.json")]).status).toBe(2);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 60_000);
});
