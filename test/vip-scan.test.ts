// A radar scan that covers the enemy's VIP gives him away to its own side and tells his owner (vip-scan.js, Bene 01.01.2027).
// @ts-nocheck
import { describe, expect, it } from "vitest";
import { createRt, rtApply, rtStep } from "../public/rt.js";
import { enterBoss } from "../public/houses.js";
import { WEAPONS } from "../public/sim.js";
import { alertStep, alertText } from "../public/alerts.js";
import { vipArrows, vipAt, vipsSeen } from "../public/vip-scan.js";

/** Terra Magnum (0) against Krasny Vektor (1), whose Oil baron stands alone in the middle of the field. */
function match() {
  const b = createRt(3, { probe: true, alt: true, factions: ["aegis", "krasny"], tactics: [["recon", "strike"], ["recon", "strike"]] });
  b.money = [1e7, 1e7];
  const vip = b.units.find((u) => u.team === 1 && WEAPONS[u.w]?.boss);
  Object.assign(vip, { x: 9000, y: 2000 }); delete vip.haz;
  return { b, vip };
}
const scan = (b, t, x, y) => { expect(rtApply(b, t, { type: "recon", x, y })).toBeNull(); rtStep(b); };
const looks = () => { const a = {}, o = {}; return (b) => [alertStep(a, b, 0), alertStep(o, b, 1)].map((l) => l.filter((x) => x.kind === "vip").map((x) => x.own)); };

it("the golden arrow: over every VIP one can see, over a hideout only for its own side (Bene 02.01.2027)", () => {
  const { b, vip } = match(), see = () => false, ps = (me, hid = see) => vipArrows(b, me, hid).map((v) => v.p);
  expect(ps(0)).toEqual([0, 1]); expect(ps(0, (u) => u === vip)).toEqual([0]); // in the fog: nothing
  const k = b.hz.bb.findIndex((q) => q[0] > 9000); b.hz.own[k] = 1; enterBoss(b, vip, k); b.units = b.units.filter((u) => u !== vip);
  expect(ps(0)).toEqual([0]); expect(ps(1)).toEqual([0, 1]); expect(ps(-1)).toEqual([0, 1]);
  b.alt = false; expect(ps(-1)).toEqual([]);
});

describe("a radar scan finds the VIP", () => {
  it("in the open: a mark, a warning for both sides, once for every scan", () => {
    const { b } = match(), look = looks(); look(b);
    expect(vipsSeen(b)).toEqual([]);
    scan(b, 0, 9500, 2000);
    expect(vipsSeen(b).map((v) => [v.p, v.k])).toEqual([[1, -1]]);
    expect(look(b)).toEqual([[false], [true]]); rtStep(b); expect(look(b)).toEqual([[], []]);
  });
  it("in a house and in his car just the same", () => {
    const { b, vip } = match(), k = b.hz.bb.findIndex((q) => q[0] > 9000); b.hz.own[k] = 1;
    enterBoss(b, vip, k); scan(b, 0, vip.x, vip.y); expect(vipsSeen(b)[0]).toMatchObject({ p: 1, k });
    const c = match(), car = c.b.units.find((u) => u.t === "bsv" && u.team === 1);
    c.b.units = c.b.units.filter((u) => u !== c.vip); car.cargo = [c.vip]; delete car.empty; expect(vipAt(c.b, 1)).toMatchObject({ x: car.x, car: true });
  });
  it("not outside the circle, not by the own scan, not when the scan is over or he is dead", () => {
    const { b, vip } = match(), look = looks(); look(b);
    scan(b, 1, 9000, 2000); scan(b, 0, 9000 + 1702, 2000); expect(vipsSeen(b)).toEqual([]); expect(look(b)).toEqual([[], []]);
    vip.x = 9010; expect(vipsSeen(b).length).toBe(1); // he walks into the running scan
    vip.hp = 0; expect(vipsSeen(b)).toEqual([]); vip.hp = 100;
    b.tacs = []; expect(vipsSeen(b)).toEqual([]);
  });
  it("words for every faction in both languages, and nothing in the state changes", () => {
    for (const fac of ["aegis", "cartel", "krasny", "freedom"]) for (const l of ["de", "en"]) for (const own of [true, false]) for (const w of alertText({ kind: "vip", what: "seen", own, fac }, l)) { expect(w.length).toBeGreaterThan(8); expect(w).not.toMatch(/undefined/); }
    const { b } = match(); scan(b, 0, 9000, 2000); const was = JSON.stringify(b.units); vipsSeen(b); alertStep({}, b, 0); expect(JSON.stringify(b.units)).toBe(was);
  });
});
