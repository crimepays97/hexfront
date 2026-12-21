import { describe, it, expect } from "vitest";
// @ts-ignore
import { createRt, rtApply, rtStep, RT } from "../public/rt.js";
// @ts-ignore
import { estatePts, ESTATE_ROAD } from "../public/estate.js";
// @ts-ignore
import { WEAPONS } from "../public/sim.js";

describe("Cartel boss: in his hacienda from the start, sent out by the player (Bene 21.12.2026)", () => {
  for (const team of [0, 1]) it(`team ${team}: stands in front of the parked SUV with five guards, drives the road on order, the gang never runs out`, () => {
    const b: any = createRt(3, { factions: team ? ["aegis", "cartel"] : ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    const out = (x: number) => (team === 0 ? x < 0 : x > RT.w);
    const boss = b.units.find((u: any) => u.team === team && WEAPONS[u.w]?.boss);
    const car = b.units.find((u: any) => u.t === "bsv" && u.team === team);
    expect(boss.wait).toBe(1);
    expect(out(boss.x) && out(car.x)).toBe(true); // in the hacienda, behind the own end line
    expect(car.empty).toBe(true);
    expect(b.units.filter((u: any) => u.team === team && u.esc === boss.id).length).toBe(5);
    expect(b.units.some((u: any) => u.team === 1 - team && (u.t === "bsv" || WEAPONS[u.w]?.boss))).toBe(false); // only the Cartel has him
    expect(rtApply(b, team, { type: "queue", key: "bos", d: 1 })).toBe("faction"); // no longer a card
    for (let i = 0; i < 60 * 3; i++) rtStep(b); // the men settle (they push each other a little apart)
    const [x0, y0] = [boss.x, boss.y];
    for (let i = 0; i < 60 * 20; i++) rtStep(b);
    expect(Math.hypot(boss.x - x0, boss.y - y0)).toBeLessThan(2); // he waits for the order
    const k = 0;
    b.hz.own[k] = team;
    expect(rtApply(b, team, { type: "bossmove", k })).toBeNull();
    for (let i = 0; i < 12; i++) { rtStep(b); b.hz.own[k] = team; }
    expect(boss.wait).toBeUndefined();
    expect(car.cargo.length).toBe(6);
    expect(car.est).toBeDefined();
    const road = estatePts(team, RT.w, RT.h);
    expect(Math.hypot(car.x - road[0].x, car.y - road[0].y)).toBeLessThan(400);
    for (let i = 0; i < 60 * 60 && car.est !== undefined; i++) { rtStep(b); b.hz.own[k] = team; }
    expect(car.est).toBeUndefined(); // it has reached the field
    expect(car.x > 0 && car.x < RT.w).toBe(true);
    for (let i = 0; i < 60 * 90 && car.cargo; i++) { rtStep(b); b.hz.own[k] = team; }
    const gang = b.units.filter((u: any) => u.team === team && u.esc !== undefined);
    expect(gang.length).toBeGreaterThanOrEqual(5);
    expect(gang.every((u: any) => u.born === undefined)).toBe(true); // a VIP: no time limit
    expect(ESTATE_ROAD.length).toBeGreaterThan(4);
  });
  it("without a house of his side the order is refused; dead, he does not come back", () => {
    const b: any = createRt(3, { factions: ["cartel", "aegis"] });
    b.units = b.units.filter((u: any) => u.t !== "mgx");
    b.money[0] = 1e8;
    for (let k = 0; k < b.hz.ids.length; k++) b.hz.own[k] = -1;
    expect(rtApply(b, 0, { type: "bossmove", k: 0 })).toBe("bad");
    expect(rtApply(b, 1, { type: "bossmove", k: 0 })).toBe("bad");
    const boss = b.units.find((u: any) => WEAPONS[u.w]?.boss);
    boss.hp = 0;
    for (let i = 0; i < 120; i++) rtStep(b);
    expect(b.units.some((u: any) => u.team === 0 && WEAPONS[u.w]?.boss && !u.dead)).toBe(false);
    expect(b.units.some((u: any) => u.team === 0 && (u.esc !== undefined || u.t === "bsv") && !u.dead && !u.gone)).toBe(false); // gang and car go with him
    b.hz.own[0] = 0;
    expect(rtApply(b, 0, { type: "bossmove", k: 0 })).toBe("bad"); // nobody left to send
    expect(rtApply(b, 0, { type: "queue", key: "bos", d: 1 })).toBe("faction"); // and no card to buy him again
  });
});
