// @ts-nocheck
// The tiers of the new "Classic" (Bene 27.12.2026): a match starts with Tier I, the others are bought in order with money alone, points are for unit levels only (Bene 28.12.2026); La Familia's vehicles wait for Tier III like everybody's.
import { describe, expect, it } from "vitest";
import { createRt, deployCheck, rtApply, rtEntry, rtPreview, rtValid } from "../public/rt.js";
import { UNIT_CARDS, cardIn, tierIn, tierShut } from "../public/rt-cards.js";
import { botPlan } from "../public/rt-bot.js";
import { commander, tierInfo } from "../public/type-levels.js";
import { XP } from "../public/xp.js";
import { hotbar } from "../public/hotbar.js";

const make = (f = "aegis") => { const b = createRt(3, { factions: [f, "krasny"], probe: true, alt: true }); b.money = [1e8, 1e8]; b.chips = [1e4, 1e4]; b.scrap = [1e5, 1e5]; return b; };
const lift = (b, lv) => { b.cxp[0] = XP.steps[lv - 1]; };
const up = (b) => rtApply(b, 0, { type: "tierup" });
const bar = (b, f = "aegis") => hotbar({ faction: f, research: b.research[0], lang: "de", money: 1e8, chips: 1e4, scrap: 1e5, queue: {}, live: true, squad: { field: 0, cap: 80 }, tier: tierInfo(b, 0) });

describe("tiers of the new Classic", () => {
  it("starts with Tier I only, for every faction", () => {
    for (const f of ["aegis", "krasny", "cartel", "freedom"]) { const b = make(f); for (const k of UNIT_CARDS) if (k !== "bos" && cardIn(k, f)) expect(deployCheck(b, 0, { [k]: 1 }), k).toBe(tierIn(k, true) === 1 ? null : "tier"); }
  });
  it("opens II, III, IV in this order for money alone, on commander level 1: 150,000, 350,000, 700,000 $", () => {
    const b = make(), m = b.money[0]; let paid = 0;
    for (const [cost, open, shut] of [[150_000, "jav", "kol"], [350_000, "kol", "mas"], [700_000, "mas", null]]) { expect(deployCheck(b, 0, { [open]: 1 })).toBe("tier"); expect(up(b)).toBeNull(); paid += cost; expect(m - b.money[0]).toBe(paid); expect(deployCheck(b, 0, { [open]: 1 })).toBeNull(); if (shut) expect(deployCheck(b, 0, { [shut]: 1 })).toBe("tier"); }
    expect(up(b)).toBe("bad"); expect(commander(b, 0)).toMatchObject({ lv: 1, points: 0 });
  });
  it("without the money nothing opens, the button shows the price alone", () => {
    const b = make(); lift(b, 2); b.money[0] = 149_999; expect(up(b)).toBe("money"); expect(tierInfo(b, 0).open).toBe(1); expect(commander(b, 0).points).toBe(1);
    expect(bar(b)).toContain("<small>150 K $</small>"); expect(bar(b)).not.toContain("1 Punkt"); expect(hotbar({ faction: "aegis", research: b.research[0], lang: "de", money: 1000, chips: 0, scrap: 0, queue: {}, live: true, squad: { field: 0, cap: 80 }, tier: tierInfo(b, 0) })).toContain("hb-tpoor");
  });
  it("tier and level do not get in each other's way, a skipped tier can be bought later", () => {
    const b = make(); lift(b, 2); expect(rtApply(b, 0, { type: "lvup", key: "jav" })).toBe("tier"); expect(rtApply(b, 0, { type: "lvup", key: "ak" })).toBeNull(); expect(commander(b, 0).points).toBe(0); expect(up(b)).toBeNull(); expect(rtApply(b, 0, { type: "lvup", key: "jav" })).toBe("point");
    const c = make(); lift(c, 4); expect([up(c), up(c), up(c), up(c)]).toEqual([null, null, null, "bad"]); expect(commander(c, 0).points).toBe(3);
  });
  it("La Familia: the vehicles wait for Tier III like everybody's, artillery has no tier; no money can go into a tier without units", () => {
    const b = make("cartel"); for (const k of ["apc", "shm", "hal"]) expect(deployCheck(b, 0, { [k]: 1 }), k).toBe("tier"); expect(tierShut("mor", b.research[0])).toBe(false);
    lift(b, 2); expect(rtApply(b, 0, { type: "lvup", key: "apc" })).toBe("tier");
    expect([up(b), deployCheck(b, 0, { apc: 1 })]).toEqual([null, "tier"]); expect(up(b)).toBeNull(); for (const k of ["apc", "shm", "hal"]) expect(deployCheck(b, 0, { [k]: 1 }), k).toBeNull(); expect(up(b)).toBe("bad");
    const r = make("freedom"); lift(r, 8); expect([up(r), up(r), up(r)]).toEqual([null, null, "bad"]);
  });
  it("the bot orders nothing that is locked", () => {
    const b = make("cartel"); let sent = 0;
    for (let i = 0; i < 12; i++) for (const o of botPlan(b, 0, () => (i % 12) / 12, "hard")) { const err = rtApply(b, 0, o); expect(["tier", "junta"], o.type).not.toContain(err); if (o.type === "deploy" && !err) sent++; }
    expect(sent).toBeGreaterThan(0);
  });
  it("the order passes the server check, the preview does not touch the match, other modes have no lock", () => {
    const b = make(); lift(b, 2); expect(rtValid({ type: "tierup" })).toBe(true); expect(rtEntry(5, 0, { type: "tierup", x: 1 })).toEqual({ tick: 5, team: 0, a: { type: "tierup" } });
    expect(tierInfo(rtPreview(b, 0, [{ type: "tierup" }]), 0).open).toBe(2); expect(tierInfo(b, 0).open).toBe(1);
    const c = createRt(3, { factions: ["aegis", "krasny"], probe: true }); expect(rtApply(c, 0, { type: "tierup" })).toBe("bad"); expect(tierShut("mas", c.research[0])).toBe(false);
  });
  it("the bar shows locks, and the button at the next tier from the first second", () => {
    const b = make(); expect(bar(b).split("hb-lock").length - 1).toBe(UNIT_CARDS.filter((k) => cardIn(k, "aegis") && tierIn(k, true) > 1).length);
    expect(bar(b).split("data-tierup").length).toBe(2); expect(bar(b)).toContain("Tier II freischalten"); up(b); expect(bar(b).split("data-tierup").length).toBe(2); expect(bar(b)).toContain("Tier III freischalten"); expect(bar(b)).toContain("Tier IV ist noch gesperrt (freischalten für 700 K $)");
  });
});
