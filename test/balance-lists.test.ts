// Every entry the balance page can call "nobody plays it" must be something a match can build and something a match records.
import { describe, expect, it } from "vitest";
// @ts-ignore plain JS module
import { createRt, rtApply } from "../public/rt.js";
// @ts-ignore plain JS module
import { fortCards, fortOpen, tacOpen, UNIT_CARDS, unitOpen } from "../public/rt-cards.js";
// @ts-ignore plain JS module
import { NEEDS_BUILD, researchOpen } from "../public/research-tree.js";
// @ts-ignore plain JS module
import { isWall } from "../public/wall.js";
import { matchStats } from "../public/match-stats.js";
import { BUILDING_KEYS, buildingOpen, FACTION_KEYS, POWER_KEYS, RESEARCH_LIST, seatRecord } from "../src/balance-record";

const fresh = (fac: string, alt: boolean) => {
  const b = (createRt as any)(7, { factions: [fac, fac], probe: true, alt });
  b.money = [1e12, 1e12]; b.chips = [1e9, 1e9]; b.scrap = [1e9, 1e9]; b.oil = [1e9, 1e9];
  return b;
};
const record = (b: any, fac: string) => seatRecord({ seat: 0, fac, loadout: null, tactics: null, flat: matchStats(b)[0], log: [], detail: JSON.stringify({ events: b.events, placed: b.st.placed }), dur: 600 });
const NEVER = ["bad", "faction"];
/** Listed, but no match can order it: kept out of "nobody plays it" by NOT_BUYABLE in balance.ts. */
const NOT_ORDERED = new Set(["bos"]);

describe.each([["alt", true], ["classic", false]])("balance lists (%s)", (_, alt) => {
  describe.each(FACTION_KEYS as string[])("%s", (fac) => {
    it("buildings: all can be built and are recorded", () => {
      for (const k of BUILDING_KEYS.filter((x) => buildingOpen(x, fac))) {
        const b = fresh(fac, alt);
        // some start with the oil tower: then it is its upgrade that gets recorded
        expect(rtApply(b, 0, k === "oil" && b.oilLv[0] > 0 ? { type: "upgrade" } : { type: "build", key: k }), k).toBeNull();
        expect(Object.keys(record(b, fac).build!), k).toContain(k);
      }
      for (const k of BUILDING_KEYS.filter((x) => !buildingOpen(x, fac))) expect(rtApply(fresh(fac, alt), 0, { type: "build", key: k }), k).toBe("faction");
    });
    it("units and emplacements: can be ordered and are recorded", () => {
      for (const k of (UNIT_CARDS as string[]).filter((x) => unitOpen(x, fac) && !NOT_ORDERED.has(x) && (alt || x !== "spw"))) {
        const b = fresh(fac, alt);
        // the new Classic orders squads ("deploy"), the other one a standing queue
        expect(NEVER, k).not.toContain(rtApply(b, 0, alt ? { type: "deploy", units: { [k]: 1 } } : { type: "queue", key: k, d: 1 }));
        b.st.spawned[0][k] = 1;
        expect(Object.keys(record(b, fac).units!), k).toContain(k);
      }
      for (const k of (fortCards(alt) as string[]).filter((x) => fortOpen(x, fac))) {
        const b = fresh(fac, alt);
        expect(NEVER, k).not.toContain(rtApply(b, 0, { type: "fort", key: k, x: 1500, y: b.ch / 2, x2: 2500, y2: b.ch / 2, r: 0 }));
        b.st.placed[0][k] = 1;
        expect(Object.keys(record(b, fac).units!), isWall(k) ? `wall ${k}` : k).toContain(k);
      }
    });
    it("researches and strikes: can be ordered", () => {
      for (const k of RESEARCH_LIST.filter((x) => researchOpen(x, fac))) {
        const got = rtApply(fresh(fac, alt), 0, { type: "research", key: k });
        if (alt) expect(got, k).toBe("bad"); else expect(NEVER, k).not.toContain(got); // the new "Classic" has the research star instead
        const need = (NEEDS_BUILD as Record<string, [string, number]>)[k];
        if (need) expect(BUILDING_KEYS, k).toContain(need[0]);
      }
      for (const k of POWER_KEYS.filter((x) => tacOpen(x, fac))) {
        const b = fresh(fac, alt);
        expect(rtApply(b, 0, { type: k, x: b.w / 2, y: b.ch / 2 }), k).toBeNull();
        expect(Object.keys(record(b, fac).powers!), k).toContain(k);
      }
    });
  });
});
