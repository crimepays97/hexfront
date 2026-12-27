// @ts-nocheck
// The tiers of the new "Classic" (Bene 27.12.2026): a match starts with Tier I, the others are opened in order with commander points; La Familia's Tier III hangs on the research alone.
import { describe, expect, it } from "vitest";
import { createRt, deployCheck, rtApply, rtEntry, rtPreview, rtValid } from "../public/rt.js";
import { TIER, UNIT_CARDS, cardIn, tierShut } from "../public/rt-cards.js";
import { commander, levelCost, tierInfo } from "../public/type-levels.js";
import { XP } from "../public/xp.js";
import { hotbar } from "../public/hotbar.js";

const make = (f = "aegis") => { const b = createRt(3, { factions: [f, "krasny"], probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; b.scrap = [1e5, 1e5]; return b; };
const lift = (b, lv) => { b.cxp[0] = XP.steps[lv - 1]; };
const up = (b) => rtApply(b, 0, { type: "tierup" });
const bar = (b, f = "aegis") => hotbar({ faction: f, research: b.research[0], lang: "de", money: 1e8, chips: 1e4, scrap: 1e5, queue: {}, live: true, squad: { field: 0, cap: 80 }, tier: tierInfo(b, 0) });

describe("tiers of the new Classic", () => {
  it("starts with Tier I only, for every faction", () => {
    for (const f of ["aegis", "krasny", "cartel", "freedom"]) { const b = make(f); for (const k of UNIT_CARDS) if (k !== "bos" && cardIn(k, f) && !["apc", "shm", "hal"].includes(k)) expect(deployCheck(b, 0, { [k]: 1 }), k).toBe(TIER[k] === 1 ? null : "tier"); }
  });
  it("opens II, III, IV in this order for a point and money each: 150,000, 350,000, 700,000 $", () => {
    const b = make(), m = b.money[0]; expect(up(b)).toBe("point");
    for (const [lv, open, shut] of [[2, "jav", "kol"], [3, "kol", "mas"], [4, "mas", null]]) { lift(b, lv); expect(up(b)).toBeNull(); expect(deployCheck(b, 0, { [open]: 1 })).toBeNull(); if (shut) expect(deployCheck(b, 0, { [shut]: 1 })).toBe("tier"); expect(commander(b, 0).points).toBe(0); }
    expect(m - b.money[0]).toBe(1_200_000); lift(b, 8); expect(up(b)).toBe("bad"); expect(commander(b, 0).points).toBe(4);
  });
  it("without the money nothing opens, and the price is near that of the levels the point could buy instead", () => {
    const b = make(); lift(b, 2); b.money[0] = 149_999; expect(up(b)).toBe("money"); expect(tierInfo(b, 0).open).toBe(1); expect(commander(b, 0).points).toBe(1);
    expect(bar(b)).toContain("150K".replace("K", " K")); expect(hotbar({ faction: "aegis", research: b.research[0], lang: "de", money: 1000, chips: 0, scrap: 0, queue: {}, live: true, squad: { field: 0, cap: 80 }, tier: tierInfo(b, 0) })).toContain("hb-tpoor");
    const lv = (k, n, o) => levelCost(k, "aegis", n, o); // the dearest level II below the tier costs more or about as much, the cheapest one less
    for (const [t, cheap, dear] of [[2, lv("ak", 2, 0), lv("gl", 2, 0) * 1.5], [3, lv("gl", 2, 1), lv("hmr", 2, 1)], [4, lv("snp", 2, 2), lv("kol", 2, 2)]]) { expect(XP.tier[t]).toBeGreaterThan(cheap); expect(XP.tier[t]).toBeLessThan(dear); }
  });
  it("a point goes either into a tier or into a level", () => {
    const b = make(); lift(b, 2); expect(rtApply(b, 0, { type: "lvup", key: "jav" })).toBe("tier"); expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBeNull(); expect(up(b)).toBe("point");
  });
  it("La Familia: Tier III hangs on Narco-Junta alone; no point can go into a tier without units", () => {
    const b = make("cartel"); expect(deployCheck(b, 0, { apc: 1 })).toBe("junta");
    b.research[0].junta = true; for (const k of ["apc", "shm", "hal"]) expect(deployCheck(b, 0, { [k]: 1 })).toBeNull(); expect(deployCheck(b, 0, { nar: 1 })).toBe("tier");
    lift(b, 8); b.research[0].junta = false; expect(rtApply(b, 0, { type: "lvup", key: "apc" })).toBe("junta"); expect(up(b)).toBeNull(); expect(deployCheck(b, 0, { nar: 1 })).toBeNull(); expect(up(b)).toBe("bad"); expect(commander(b, 0).points).toBe(6);
    const r = make("freedom"); lift(r, 8); expect([up(r), up(r), up(r)]).toEqual([null, null, "bad"]);
  });
  it("the order passes the server check, the preview does not touch the match, other modes have no lock", () => {
    const b = make(); lift(b, 2); expect(rtValid({ type: "tierup" })).toBe(true); expect(rtEntry(5, 0, { type: "tierup", x: 1 })).toEqual({ tick: 5, team: 0, a: { type: "tierup" } });
    expect(tierInfo(rtPreview(b, 0, [{ type: "tierup" }]), 0).open).toBe(2); expect(tierInfo(b, 0).open).toBe(1);
    const c = createRt(3, { factions: ["aegis", "krasny"], probe: true }); expect(rtApply(c, 0, { type: "tierup" })).toBe("bad"); expect(tierShut("mas", c.research[0])).toBe(false);
  });
  it("the bar shows locks, and the button only at the next tier while a point is free", () => {
    const b = make(); expect(bar(b).split("hb-lock").length - 1).toBe(UNIT_CARDS.filter((k) => cardIn(k, "aegis") && TIER[k] > 1).length); expect(bar(b)).not.toContain("data-tierup");
    lift(b, 2); expect(bar(b).split("data-tierup").length).toBe(2); expect(bar(b)).toContain("Tier II freischalten"); up(b); expect(bar(b)).not.toContain("data-tierup"); expect(bar(b)).toContain("Tier III ist noch gesperrt");
  });
});
