// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtAdvance, rtApply, rtEntry, rtPreview, rtStep, rtValid, deployCheck, RT } from "../public/rt.js";
import { simUnit, UNITS } from "../public/sim.js";
import { SPW, truckOf, truckLock, truckRoom, truckOpen } from "../public/spawn-truck.js";
import { cardPrice, unitChips, unitOpen, unitPrice, TIER, UNIT_CARDS } from "../public/rt-cards.js";
import { ALT_RES } from "../public/squad.js";

const match = (facs = ["aegis", "krasny"], alt = true) => { const b = createRt(5, { factions: facs, probe: true, alt, city: false, houses: false }); b.money = [9e7, 9e7]; b.chips = [9e4, 9e4]; b.oil = [9e5, 9e5]; b.units = b.units.filter((u) => UNITS[u.t].bld); if (alt) b.research.forEach((r) => { r.tr = 4; }); return b; };
const steps = (b, n) => { const ev = []; for (let i = 0; i < n; i++) rtStep(b, ev); return ev; };
/** A truck at x (from the own end), set up. */
const open = (b, x = 6000, p = 0) => {
  expect(rtApply(b, p, { type: "deploy", units: { spw: 1 } })).toBeNull(); steps(b, 1);
  const u = truckOf(b, p); u.x = p ? b.w - x : x; u.y = b.ch / 2;
  expect(rtApply(b, p, { type: "truck", id: u.id, on: true })).toBeNull();
  const ev = steps(b, SPW.up + 1);
  return { u, ev };
};
const fresh = (b, from) => b.units.filter((u) => u.born > from && u.t !== "spw");

describe("spawn truck", () => {
  it("costs 100,000 $ in the new Classic, 50 chips for Terra Magnum only; only Terra Magnum and Krasny Vektor have it", () => {
    expect([cardPrice("spw"), unitPrice("spw", "aegis", ALT_RES), TIER.spw]).toEqual([500_000, 100_000, 2]);
    expect(["aegis", "krasny"].map((f) => unitChips("spw", f, ALT_RES))).toEqual([50, 0]);
    for (const [f, left] of [["aegis", 50], ["krasny", 100]]) { const b = match([f, "cartel"]); b.chips[0] = 100; expect(rtApply(b, 0, { type: "deploy", units: { spw: 1 } })).toBeNull(); expect(b.chips[0]).toBe(left); }
    const poor = match(); poor.chips[0] = 49; expect(rtApply(poor, 0, { type: "deploy", units: { spw: 1 } })).toBe("chips");
    expect(["aegis", "cartel", "krasny", "freedom", null].map((f) => unitOpen("spw", f))).toEqual([true, false, true, false, false]);
  });
  it("exists only in the new Classic", () => {
    const b = match(["aegis", "krasny"], false);
    expect(rtApply(b, 0, { type: "queue", key: "spw", d: 1 })).toBe("faction");
    expect(rtApply(b, 0, { type: "now", key: "spw", d: 1 })).toBe("faction");
    expect(deployCheck(match(["freedom", "krasny"]), 0, { spw: 1 })).toBe("faction");
  });
  it("is set up in 8 s, stands still, and is chosen as the spawn point", () => {
    const b = match(), { u, ev } = open(b);
    expect([u.stn, u.x, b.exitSel[0], b.exitSel[1]]).toEqual([2, 6000, u.id, null]);
    expect(ev.some((e) => e.k === "truckup")).toBe(true);
    b.units.push(simUnit(b, { id: b.nid++, t: "sol", w: "ak", team: 0, x: 9000, y: 500 }, 1));
    steps(b, 300); expect([u.x, u.y]).toEqual([6000, b.ch / 2]);
    expect(rtApply(b, 0, { type: "truck", id: u.id, on: false })).toBeNull();
    steps(b, SPW.down - 2); expect(u.stn).toBe(3); expect(truckOpen(b, 0)).toBeNull();
    steps(b, 300); expect(u.stn).toBe(0); expect(u.x).toBeGreaterThan(6000); // it follows the army again
  });
  it("lets out small units only, at most 10 places in 20 s; tanks and the rest come from the base", () => {
    const b = match(), { u } = open(b), t = b.tick;
    expect(rtApply(b, 0, { type: "deploy", units: { ak: 5, kol: 1, jav: 2 } })).toBeNull(); steps(b, 1); // jav takes 3 places, ak 1: 5 + 3 fit, one jav is left over
    const near = fresh(b, t).filter((q) => Math.abs(q.x - u.x) < 600);
    expect(near.length).toBe(6); expect(near.every((q) => TIER[q.card] <= 2 && q.x < u.x)).toBe(true);
    expect(fresh(b, t).filter((q) => q.x < 600).map((q) => q.card).sort()).toEqual(["jav", "kol"]);
    expect(truckRoom(b, u).free).toBe(2);
    const t2 = b.tick; rtApply(b, 0, { type: "deploy", units: { ak: 6 } }); steps(b, 1);
    expect(fresh(b, t2).filter((q) => q.x > 5000).length).toBe(2); expect(fresh(b, t2).filter((q) => q.x < 600).length).toBe(4);
    steps(b, SPW.every); expect(truckRoom(b, u)).toEqual({ free: 10, left: 0 });
  });
  it("needs its own half and no enemy within 900; an enemy who comes closer shuts it", () => {
    const b = match();
    rtApply(b, 0, { type: "deploy", units: { spw: 1 } }); steps(b, 1);
    const u = truckOf(b, 0); u.x = b.w / 2 + 10;
    expect(rtApply(b, 0, { type: "truck", id: u.id, on: true })).toBe("spwfar");
    u.x = 6000; u.y = 2000; const foe = simUnit(b, { id: b.nid++, t: "med", team: 1, x: 6800, y: 2000 }, 1); b.units.push(foe);
    expect(rtApply(b, 0, { type: "truck", id: u.id, on: true })).toBe("spwfoe");
    foe.x = 9000; expect(rtApply(b, 0, { type: "truck", id: u.id, on: true })).toBeNull(); steps(b, SPW.up + 1);
    foe.x = u.x + 500; foe.y = u.y; expect(truckOpen(b, 0)).toBeNull();
    const t = b.tick; rtApply(b, 0, { type: "deploy", units: { ak: 3 } }); steps(b, 1);
    expect(fresh(b, t).every((q) => q.x < 600)).toBe(true);
  });
  it("one per player; after a loss the next one waits 90 s", () => {
    const b = match(), { u } = open(b);
    expect(deployCheck(b, 0, { spw: 1 })).toBe("spwone"); expect(deployCheck(b, 1, { spw: 1 })).toBeNull(); expect(deployCheck(b, 1, { spw: 2 })).toBe("spwone");
    u.hp = 0; u.dead = true; steps(b, 1);
    expect(deployCheck(b, 0, { spw: 1 })).toBe("spwlock"); expect(truckLock(b, 0)).toBeGreaterThan(SPW.lock - 5);
    steps(b, SPW.lock); expect(deployCheck(b, 0, { spw: 1 })).toBeNull();
  });
  it("can be switched off for the base and on again, only by its owner", () => {
    const b = match(), { u } = open(b);
    expect(rtApply(b, 0, { type: "exitsel", id: -1 })).toBeNull(); expect(truckOpen(b, 0)).toBeNull();
    expect(rtApply(b, 0, { type: "exitsel", id: u.id })).toBeNull(); expect(truckOpen(b, 0)).toBe(u);
    expect(rtApply(b, 1, { type: "truck", id: u.id, on: false })).toBe("bad"); expect(rtApply(b, 1, { type: "exitsel", id: u.id })).toBe("bad");
  });
  it("works the same for the right side", () => { const b = match(), { u } = open(b, 6000, 1), t = b.tick; rtApply(b, 1, { type: "deploy", units: { flame: 2 } }); steps(b, 1); expect(fresh(b, t).every((q) => q.x > u.x && q.x < u.x + 600)).toBe(true); });
  it("the preview does not touch the truck, and the order passes the check of the server", () => {
    const b = match(); rtApply(b, 0, { type: "deploy", units: { spw: 1 } }); steps(b, 1); const u = truckOf(b, 0);
    rtPreview(b, 0, [{ type: "truck", id: u.id, on: true }]); expect(u.stn | 0).toBe(0);
    expect(rtEntry(9, 0, { type: "truck", id: u.id, on: true, x: 1 })).toEqual({ tick: 9, team: 0, a: { type: "truck", id: u.id, on: true } });
    expect(rtValid({ type: "truck", id: u.id })).toBe(false); expect(UNIT_CARDS).toContain("spw");
  });
  it("in a real town it drives up behind the army, stays on its own half, and nobody comes out inside a house", () => {
    const run = () => {
      const b = createRt(7, { factions: ["krasny", "cartel"], probe: true, alt: true }); b.research[0].tr = 2; b.money = [9e7, 9e7]; b.oil = [9e5, 9e5];
      rtApply(b, 0, { type: "deploy", units: { rek: 6, spw: 1 } }); steps(b, 60 * 100);
      const u = truckOf(b, 0); if (!u) return { b, u };
      const x = u.x; rtApply(b, 0, { type: "truck", id: u.id, on: true }); steps(b, SPW.up + 1); const t = b.tick;
      rtApply(b, 0, { type: "deploy", units: { rek: 5 } }); steps(b, 1);
      return { b, u, x, got: fresh(b, t).map((q) => [q.x, q.y]) };
    };
    const r = run(), q = run();
    expect(r.x).toBeGreaterThan(1500); expect(r.x).toBeLessThanOrEqual(r.b.w / 2);
    for (const [x, y] of r.got) expect(r.b.city.some((c) => !c.dead && Math.abs(x - c.x) < c.hw && Math.abs(y - c.y) < c.hh)).toBe(false);
    expect(q.got).toEqual(r.got); // the same in every browser
  }, 60000);
});
describe("EMP order", () => { it("passes the check of the server (it was refused since V688)", () => { expect(rtValid({ type: "emp", x: RT.w / 2, y: 500 })).toBe(true); expect(rtValid({ type: "emp", x: RT.wAlt + 1, y: 500 })).toBe(false); }); });

it("burns 2 oil per second for Krasny Vektor and 0.5 for Terra Magnum, in the match and on the card (Bene 27.12.2026)", async () => {
  // @ts-ignore browser module
  const { oilDemand } = await import("../public/rt.js");
  // @ts-ignore browser module
  const { cardStats, cardTip } = await import("../public/card-tip.js");
  // @ts-ignore browser module
  const { sceneUrl } = await import("../public/hotbar.js");
  const { existsSync } = await import("node:fs");
  for (const [f, oil, text] of [["krasny", 2, "2 Öl/s"], ["aegis", 0.5, "0,5 Öl/s"]] as const) {
    const b = match([f, "cartel"]); b.chips[0] = 100; const before = oilDemand(b, 0);
    expect(rtApply(b, 0, { type: "deploy", units: { spw: 1 } })).toBeNull(); steps(b, 1);
    expect(b.units.filter((u: any) => u.t === "spw").length).toBe(1);
    expect(oilDemand(b, 0) - before).toBeCloseTo(oil, 6);
    expect(cardStats("spw", ALT_RES, f).fuel).toBe(oil);
    expect(cardTip("spw", "de", ALT_RES, f)).toContain(text);
  }
  expect([sceneUrl("spw", "krasny"), sceneUrl("spw", "aegis"), sceneUrl("zar", "krasny")]).toEqual(["/img/card/spw-krasny.webp", "/img/card/spw.webp", "/img/card/zar.webp"]);
  for (const d of ["card", "wiki/card"]) expect(existsSync(new URL(`../public/img/${d}/spw-krasny.webp`, import.meta.url))).toBe(true);
});
