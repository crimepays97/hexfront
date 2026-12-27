import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { enterBoss } from "../public/houses.js";
// @ts-ignore
import { ALERT, alertStep, alertText, placesOf } from "../public/alerts.js";
// @ts-ignore
import { houseMenu, houseWindowClick } from "../public/house-win.js";
// @ts-ignore
import { yardMenu } from "../public/yard.js";

const step = (b: any, n = 1) => { for (let i = 0; i < n; i++) rtStep(b, []); };
/** La Familia holds three ordinary houses: the boss in the first, the warehouse on the second, the recruiting house on the third. */
function town() {
  const b: any = createRt(5, { probe: true, alt: true, factions: ["cartel", "aegis"] });
  const free = b.hz.ids.map((i: number, k: number) => [i, k]).filter(([i, k]: number[]) => !b.city[i].model && b.hz.mem[k].length === 1).slice(0, 3);
  for (const [, k] of free) b.hz.own[k] = 0;
  b.money[0] = 5e6;
  const boss = b.units.find((u: any) => u.w === "bos" && u.team === 0) ?? simUnit(b, { id: b.nid++, t: "sol", w: "bos", team: 0, x: 0, y: 0 }, 0);
  delete boss.wait;
  enterBoss(b, boss, free[0][1]);
  expect(rtApply(b, 0, { type: "houseup", i: free[1][0], key: "depot" })).toBeNull();
  expect(rtApply(b, 0, { type: "houseup", i: free[2][0], key: "wrb" })).toBeNull();
  step(b, 2);
  return { b, free };
}

describe("warnings for hideout, warehouse and recruiting house", () => {
  it("an attack warns once in a while, the end of a place always, for the owner and for the enemy", () => {
    const { b, free } = town(), me: any = {}, foe: any = {};
    expect(Object.keys(placesOf(b, 0)).sort()).toEqual(["bun", "dep", "rec"]);
    expect(alertStep(me, b, 0)).toEqual([]); alertStep(foe, b, 1);
    const hide = b.units.find((u: any) => u.t === "bun");
    hide.hp -= 50; b.city[free[1][0]].hp -= 50; b.tick += 10;
    expect(alertStep(me, b, 0).map((a: any) => [a.kind, a.what])).toEqual([["bun", "hit"], ["dep", "hit"]]);
    expect(alertStep(foe, b, 1)).toEqual([]);
    hide.hp -= 50; b.tick += 10; expect(alertStep(me, b, 0)).toEqual([]);
    hide.hp -= 50; b.tick += ALERT.again; expect(alertStep(me, b, 0)).toHaveLength(1);
    hide.hp = 0; b.units.find((u: any) => u.t === "wrb").hp = 0; b.city[free[1][0]].dead = 1; step(b, 3);
    const l = alertStep(me, b, 0);
    expect(l.map((a: any) => [a.kind, a.what, a.own]).sort()).toEqual([["bun", "gone", true], ["dep", "gone", true], ["rec", "gone", true]]);
    expect(alertStep(foe, b, 1).filter((a: any) => !a.own)).toHaveLength(3);
    expect(alertText(l.find((a: any) => a.kind === "rec"), "de")[0]).toBe("Rekrutierungshaus zerstört");
  });
  it("moving the boss out and giving the warehouse up are no losses, a house taken by the enemy is", () => {
    const { b, free } = town(), mem: any = {}; alertStep(mem, b, 0);
    const other = b.hz.ids.findIndex((i: number, k: number) => !b.city[i].model && !free.some(([, q]: number[]) => q === k)); b.hz.own[other] = 0;
    expect(rtApply(b, 0, { type: "bossmove", k: other })).toBeNull();
    expect(rtApply(b, 0, { type: "houseup", i: free[1][0], key: "undepot" })).toBeNull();
    step(b, 40);
    expect(Object.keys(placesOf(b, 0))).toEqual(["rec"]); expect(alertStep(mem, b, 0)).toEqual([]);
    expect(rtApply(b, 0, { type: "houseup", i: free[1][0], key: "depot" })).toBeNull(); step(b, 2); alertStep(mem, b, 0);
    b.hz.own[free[1][1]] = 1; delete b.city[free[1][0]].dp; b.tick++;
    expect(alertStep(mem, b, 0)).toMatchObject([{ kind: "dep", what: "taken", own: true }]);
  });
});

describe("menus in the info window", () => {
  it("a house of La Familia lists every upgrade with its price, and every click is known to the window", () => {
    const { b, free } = town(), ctx = { b, i: free[1][0], team: 0, live: true, money: 5e6, lang: "de" }, m = houseMenu(ctx);
    for (const k of ["mor", "mg", "pak", "bunker", "undepot"]) expect(m.html).toContain(`data-act="up:${k}"`);
    for (const [, act] of m.html.matchAll(/data-act="([^"]+)"/g)) expect(houseWindowClick(ctx, act)).not.toBeNull();
    expect(houseMenu({ ...ctx, i: free[0][0] }).html).toContain('data-act="evac"');
    expect(houseMenu({ ...ctx, team: 1 }).html).not.toContain("data-act");
  });
  it("a building of the yard comes without a head of its own", () => {
    const ctx = { lang: "de", live: true, money: 1e6, oil: 100, oilLv: 1, demand: 0, faction: "aegis", alt: true, airLv: 0 };
    expect(yardMenu(ctx, "oil").title).toContain("Stufe 1"); expect(yardMenu(ctx, "oil").html).not.toContain("tw-head");
    expect(yardMenu(ctx, "air").html).toContain('data-act="upgrade"'); expect(yardMenu(ctx, "air").html).not.toContain("yw-head");
  });
});
