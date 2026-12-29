import { describe, expect, it } from "vitest";
// @ts-ignore
import { createRt, rtStep, rtApply, maxQueueOf } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { bossBonusText, extortPay } from "../public/houses.js";
// @ts-ignore
import { houseWindow } from "../public/house-win.js";

describe("Cartel boss notices", () => {
  it("bonus text names both bonuses", () => {
    expect(bossBonusText("de")).toBe("+20 % Einkommen · +15 % Feuerrate");
    expect(bossBonusText("de", true)).toBe("+20 % Einkommen · +15 % Commander-XP"); // the new Classic (Bene 29.12.2026)
  });
  it("a racketeer shows his take every 4 s as one bounty event (the booking stays per second)", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    const k = 0, c = b.city[b.hz.ids[k]];
    b.hz.own[k] = 0;
    const u = simUnit(b, { id: b.nid++, t: "sol", w: "erp", team: 0, x: c.x, y: c.y + c.hh + 40 }, 0);
    u.xk = k; b.units.push(u);
    const ev: any[] = [];
    for (let i = 0; i < 19; i++) extortPay(b, 0.2, 250, ev); // 3.8 s: nothing yet
    expect(ev.length).toBe(0);
    extortPay(b, 0.2, 250, ev); // 4 s
    expect(ev.length).toBe(1);
    expect(ev[0]).toMatchObject({ k: "bounty", team: 0, id: u.id, amount: 1000 });
  });
  it("the house window of the boss's house says so", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    const k = 0, i = b.hz.ids[k];
    b.hz.own[k] = 0; b.hz.boss[0] = { k, id: 1 };
    const html = houseWindow({ b, i, team: 0, live: true, money: 0, lang: "de" });
    expect(html).toContain("Kartellboss aktiv");
    expect(html).toContain("+20 % Einkommen");
    b.hz.boss[0] = null;
    expect(houseWindow({ b, i, team: 0, live: true, money: 0, lang: "de" })).not.toContain("Kartellboss aktiv");
  });
});

describe("Cartel boss: deployment limit 40", () => {
  it("raises the limit from 30 to 40 while he is moved in", () => {
    const b: any = createRt(5, { factions: ["cartel", "aegis"] });
    expect(maxQueueOf(b, 0)).toBe(30);
    b.hz.boss[0] = { k: 0, id: 1 };
    expect(maxQueueOf(b, 0)).toBe(40);
    expect(maxQueueOf(b, 1)).toBe(30);
    b.money[0] = 1e8;
    for (let i = 0; i < 30; i++) rtApply(b, 0, { type: "queue", key: "uzi", d: 1 });
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBeNull(); // 31st fits now
    b.hz.boss[0] = null;
    expect(rtApply(b, 0, { type: "queue", key: "uzi", d: 1 })).toBe("queue");
  });
});
