// @ts-nocheck
// Situation cards, instant order and veterans of Classic (public/situation.js, public/probe-army.js, docs/features/probe-abwurf-akte.md)
import { describe, expect, it } from "vitest";
import { createRt, maxQueueOf, RT, rtApply, rtEntry, rtPreview, rtStep, spawnOf } from "../public/rt.js";
import { revealRadius, simUnit } from "../public/sim.js";
import { cardPrice, unitPrice } from "../public/rt-cards.js";
import { ALT_ONLY, orderSeen, play, redrawOk, SIT, SIT_KEYS, sitPay, sitPost, sitSight, sitStep } from "../public/situation.js";
import { NOW, nowCost, nowPlaces, VET } from "../public/probe-army.js";
import { PROBE, pointsMult } from "../public/probe.js";
import { mulberry32 } from "../public/sim.js";
import { existsSync } from "node:fs";
import { sitName, sitSay, vetName } from "../public/situation-ui.js";
import { dropNote, lootMark } from "../public/probe-ui.js";
import { LOOT } from "../public/probe.js";
import { hotbar, hotbarClick } from "../public/hotbar.js";
import { cardName } from "../public/rt-cards.js";

const OPEN = SIT.at[0] * 60, SHOW = OPEN + SIT.think * 60;
const make = (opts = {}) => createRt(5, { factions: ["aegis", "freedom"], tactics: [["strike", "emp"], ["emp", "nuke"]], probe: true, ...opts });
const man = (b, team, x, y, card = "ak") => { const u = simUnit(b, { id: b.nid++, ...spawnOf(card), team, x, y }, 0); u.born = b.tick; u.card = card; b.units.push(u); return u; };
const to = (b, tick) => { const ev = []; while (b.tick < tick && !b.over) rtStep(b, ev); return ev; };
const hands = { rearm() {}, wave() {} };
/** A match with the cards on the table (without playing the minutes before). */
const table = (cards, opts) => { const b = make(opts); b.tick = OPEN; b.sit.n = 1; b.sit.open = { cards, at: OPEN, end: SHOW, picks: [null, null] }; return b; };

describe("situation cards: the table", () => {
  it("is missing outside Classic, and its orders are refused", () => {
    const b = make({ probe: false }); expect(b.sit).toBeUndefined(); expect(b.now).toBeUndefined();
    for (const a of [{ type: "sit", i: 0 }, { type: "sitnew" }, { type: "now", key: "ak", d: 1 }]) expect(rtApply(b, 0, a)).toBe("bad");
    expect(sitPay(b)).toBe(1); expect(sitSight(b, 0)).toBe(Infinity);
  });
  it("lies there three times, always with three different cards, none twice a match, turned over exactly with a wave", () => {
    const b = make(); const seen = []; let opens = 0;
    for (const s of SIT.at) {
      expect((s + SIT.think) % RT.tickSecs).toBe(0);
      b.tick = s * 60; const ev = []; sitStep(b, ev, hands); if (ev.some((e) => e.k === "sitopen")) opens++;
      expect(b.sit.open.cards.length).toBe(3); seen.push(...b.sit.open.cards); b.tick = b.sit.open.end; sitStep(b, [], hands); expect(b.sit.open).toBeNull();
    }
    expect(opens).toBe(3); expect(new Set(seen).size).toBe(9);
  });
  it("roof command only comes up when both sides have an emplacement on a roof", () => {
    for (let seed = 1; seed < 40; seed++) { const b = make(); b.rng.set(seed); b.tick = OPEN; sitStep(b, [], hands); expect(b.sit.open.cards).not.toContain("roof"); }
  });
  it("bounty and salvage only come up when both sides have such vehicles, in the field or in the order", () => {
    const seen = (q) => { const s = new Set(); for (let seed = 1; seed < 60; seed++) { const b = make(); b.rng.set?.(seed); b.queue[0] = q[0]; b.queue[1] = q[1]; b.tick = OPEN; sitStep(b, [], hands); b.sit.open.cards.forEach((k) => s.add(k)); } return s; };
    const none = seen([{ ak: 3 }, { gue: 3 }]), one = seen([{ kol: 1 }, { gue: 3 }]), both = seen([{ kol: 1 }, { plz: 1 }]);
    for (const s of [none, one]) { expect(s.has("bounty")).toBe(false); expect(s.has("salvage")).toBe(false); } expect(both.has("bounty")).toBe(true); expect(both.has("salvage")).toBe(true);
  });
  it("gives each side the card it chose, the middle one to who did not choose, and may be changed until then", () => {
    const b = table(["market", "last", "bounty"]);
    expect(rtApply(b, 0, { type: "sit", i: 3 })).toBe("bad"); expect(rtApply(b, 0, { type: "sit", i: 0 })).toBeNull(); expect(rtApply(b, 0, { type: "sit", i: 2 })).toBe("bad"); // chosen is locked
    b.tick = SHOW; const ev = [], m = b.money[0]; sitStep(b, ev, hands);
    expect(ev.find((e) => e.k === "sitshow").keys).toEqual(["market", "last"]); expect(b.money[0] - m).toBe(SIT.cards.market.money);
    expect(orderSeen(b, 0)).toBe(true); expect(orderSeen(b, 1)).toBe(false); expect(rtApply(b, 0, { type: "sit", i: 1 })).toBe("bad");
  });
  it("only the side behind may draw again, once, in the first seconds; nobody has chosen in the old mode", () => {
    const b = table(["market", "last", "bounty"]); b.town = [100, 300]; b.sit.used = ["market", "last", "bounty"];
    expect(rtApply(b, 1, { type: "sitnew" })).toBe("bad"); expect(redrawOk(b, 0)).toBe(true); expect(rtApply(b, 0, { type: "sitnew" })).toBeNull(); expect(rtApply(b, 0, { type: "sitnew" })).toBe("bad");
    b.tick++; sitStep(b, [], hands); expect(b.sit.open.picks).toEqual([null, null]); for (const k of ["market", "last", "bounty"]) expect(b.sit.open.cards).not.toContain(k);
    const late = table(["market", "last", "bounty"]); late.town = [100, 300]; late.tick = OPEN + SIT.redraw * 60; expect(rtApply(late, 0, { type: "sitnew" })).toBe("bad");
  });
  it("drawing again never undoes a locked choice of the new Classic", () => {
    const b = make({ alt: true }); b.tick = OPEN; b.sit.n = 1; b.town = [100, 300];
    const hands3 = [["chef", "pipe", "keil"], ["chef", "pipe", "rache"]];
    b.sit.open = { hands: hands3, at: OPEN, end: SHOW, last: SHOW + 900, picks: [null, null] }; b.sit.mine = [["keil"], ["rache"]];
    expect(rtApply(b, 1, { type: "sit", i: 2 })).toBeNull(); expect(rtApply(b, 1, { type: "sit", i: 0 })).toBe("bad");
    expect(rtApply(b, 0, { type: "sitnew" })).toBeNull(); b.tick++; sitStep(b, [], hands);
    expect(b.sit.open.picks).toEqual([null, 2]); expect(b.sit.open.hands[1]).toEqual(hands3[1]); expect(b.sit.open.hands[0]).not.toEqual(hands3[0]);
  });
  it("the preview of the bars never touches the match", () => {
    const b = table(["market", "last", "bounty"]), before = JSON.stringify([b.sit, b.now, b.money]);
    rtPreview(b, 0, [{ type: "sit", i: 2 }, { type: "now", key: "ak", d: 1 }]); expect(JSON.stringify([b.sit, b.now, b.money])).toBe(before);
  });
  it("orders pass the server's shape check, nonsense does not", () => {
    expect(rtEntry(5, 0, { type: "sit", i: 1, x: 9 }).a).toEqual({ type: "sit", i: 1 }); expect(rtEntry(5, 0, { type: "sit", i: 7 })).toBeNull(); expect(rtEntry(5, 0, { type: "now", key: "xx", d: 1 })).toBeNull(); expect(rtEntry(5, 0, { type: "now", key: "ak", d: 2 })).toBeNull();
  });
});

describe("situation cards: what they do", () => {
  const act = (b) => ({ rearm: (t) => { throw new Error("use rtStep"); }, wave() {} });
  /** Turns the cards over in the real step. */
  const turn = (key, prep = () => {}, opts) => { const b = table([key, key, key], opts); prep(b); b.tick = SHOW - 1; const ev = []; rtStep(b, ev); return { b, ev }; };
  it("rearm gives the full price of the whole order back, after the wave has appeared", () => {
    const { b, ev } = turn("rearm", (b) => { b.money[0] = 1e6; rtApply(b, 0, { type: "queue", key: "ak", d: 1, n: 4 }); });
    expect(b.queue[0].ak).toBe(0); expect(ev.filter((e) => e.k === "spawn" && e.u.card === "ak").length).toBe(4); expect(b.money[0]).toBeCloseTo(1e6 + RT.payTicks * 0, -4);
  });
  it("double wave: the next wave comes again 10 s later, the same men, once", () => {
    const { b } = turn("twice", (b) => { b.queue[0] = { ak: 3 }; }); const n = (ev) => ev.filter((e) => e.k === "spawn" && e.u.team === 0).length;
    expect(n(to(b, SHOW + 1200))).toBe(3); rtApply(b, 0, { type: "queue", key: "ak", d: -1 }); expect(n(to(b, SHOW + 1799))).toBe(0); expect(n(to(b, SHOW + 1800))).toBe(3); expect(n(to(b, SHOW + 2400))).toBe(2); expect(n(to(b, SHOW + 3599))).toBe(0);
  });
  it("outpost: the next waves appear at the edge of the town, then the barracks again", () => {
    const { b } = turn("post", (b) => { b.queue[0] = { ak: 1 }; b.queue[1] = { gue: 1 }; }); const xs = [];
    const W = SIT.cards.post.waves; for (let i = 1; i <= W + 1; i++) { const ev = to(b, SHOW + 1200 * i); xs.push(ev.filter((e) => e.k === "spawn").map((e) => e.u.team)); if (i <= W) expect(b.units.some((u) => u.team === 0 && u.born === b.tick && u.x > 2500 && u.x < b.w / 2)).toBe(true); else expect(b.units.filter((u) => u.born === b.tick && u.team === 0).every((u) => u.x < 500)).toBe(true); }
    expect(sitPost(b, 0)).toBeNull();
  });
  it("all on red counts double for both, and still only double when both chose it", () => {
    const { b } = turn("red"); expect(sitPay(b)).toBe(2); to(b, SHOW + 1200 * 3 - 1); expect(sitPay(b)).toBe(2); to(b, SHOW + 1200 * 3); expect(sitPay(b)).toBe(1);
  });
  it("bounty pays for new tier III kills only, once each; salvage pays the owner", () => {
    const b = make(); const old = man(b, 1, 5000, 500, "pkr"); old.dead = true; old.hp = 0; b.tick = 6;
    play(b, 0, "bounty", hands); play(b, 1, "salvage", hands); const t = man(b, 1, 5200, 900, "pkr"), s = man(b, 1, 5200, 1200, "gue"); t.dead = s.dead = true; const m = b.money[1];
    sitStep(b, [], hands); sitStep(b, [], hands); expect(b.town[0]).toBe(SIT.cards.bounty.points * pointsMult(b)); expect(b.money[1] - m).toBeCloseTo(cardPrice("pkr") * SIT.cards.salvage.share);
  });
  it("third strike opens one that was not chosen, only for this side", () => {
    const b = table(["third", "third", "third"]); b.sit.third = ["nuke", "strike"]; b.tick = SHOW; sitStep(b, [], hands);
    expect(b.tactics).toEqual([["strike", "emp", "nuke"], ["emp", "nuke", "strike"]]); b.money[0] = 5e6; expect(rtApply(b, 0, { type: "nuke", x: 6000, y: 2000 })).toBeNull(); expect(rtApply(b, 0, { type: "gunship" })).toBe("tactic");
  });
  it("last man: men stay twice as long, the order has five places less", () => {
    const b = make(), n = maxQueueOf(b, 0); play(b, 0, "last", hands); expect(maxQueueOf(b, 0)).toBe(n - 5); expect(maxQueueOf(b, 1)).toBe(n);
    const u = man(b, 0, 300, 300), v = man(b, 1, RT.w - 300, 300, "gue"); u.tac = v.tac = 1; to(b, RT.lifeCycles * RT.ticks); expect(b.units.includes(u)).toBe(true); expect(b.units.includes(v)).toBe(false);
  });
  it("roof command lifts only own emplacements on roofs, never above level 3", () => {
    const b = make(); const a = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 0, y: 0 }, 0), c = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 0, y: 0 }, 0), d = simUnit(b, { id: b.nid++, t: "mg", team: 0, x: 0, y: 0 }, 0); a.roof = 1; c.roof = 2; c.lv = 3; b.units.push(a, c, d); const hp = a.mh;
    play(b, 0, "roof", hands); expect([a.lv, c.lv, d.lv]).toEqual([2, 3, undefined]); expect(a.mh).toBeGreaterThan(hp);
  });
  it("radio silence cuts the enemy's sight for a minute, never beyond what he sees anyway", () => {
    const b = make(); play(b, 0, "hush", hands); const u = man(b, 1, 5000, 500, "rsn"); expect(revealRadius(u, b.city, sitSight(b, 1))).toBe(SIT.cards.hush.sight); expect(sitSight(b, 0)).toBe(Infinity); b.tick += SIT.cards.hush.secs * 60; expect(sitSight(b, 1)).toBe(Infinity);
  });
  it("every card has an effect that was tried here", () => { expect(SIT_KEYS.filter((k) => !ALT_ONLY.has(k)).length).toBe(12); expect(ALT_ONLY.size).toBe(14); /* test/lagekarten-neu.test.ts */ });
});

describe("instant order", () => {
  it("costs a quarter, comes once with the next wave on top of the order, and is not in the order afterwards", () => {
    const b = make(); b.money[0] = 1e6; rtApply(b, 0, { type: "queue", key: "ak", d: 1 }); const m = b.money[0];
    expect(rtApply(b, 0, { type: "now", key: "ak", d: 1 })).toBeNull(); expect(m - b.money[0]).toBe(unitPrice("ak", "aegis", {}) * NOW.share);
    const n = (ev) => ev.filter((e) => e.k === "spawn" && e.u.team === 0).length; expect(n(to(b, 1200))).toBe(2); expect(n(to(b, 2400))).toBe(1); expect(b.queue[0].ak).toBe(1);
  });
  it("holds five places a wave: tier IV never fits, a full standing order does not matter", () => {
    const b = make(); b.money[0] = 9e6; b.chips[0] = 999; b.queue[0] = { ak: 30 }; expect(rtApply(b, 0, { type: "now", key: "mas", d: 1 })).toBe("nowfull"); expect(rtApply(b, 0, { type: "now", key: "kol", d: 1 })).toBeNull(); expect(nowPlaces(b, 0)).toBe(5); expect(rtApply(b, 0, { type: "now", key: "ak", d: 1 })).toBe("nowfull");
  });
  it("taken back before the wave it returns exactly what was paid, also after a research that changes the price", () => {
    const b = make(); b.money[1] = 1e6; b.scrap[1] = 5000; const before = [b.money[1], b.scrap[1]]; expect(rtApply(b, 1, { type: "now", key: "pkr", d: 1 })).toBeNull(); b.research[1] = { ...b.research[1], recruit: true }; expect(rtApply(b, 1, { type: "now", key: "pkr", d: -1 })).toBeNull(); expect([b.money[1], b.scrap[1]]).toEqual(before); expect(rtApply(b, 1, { type: "now", key: "pkr", d: -1 })).toBe("bad");
  });
  it("refuses what the faction cannot order", () => { const b = make(); b.money[0] = 9e6; expect(rtApply(b, 0, { type: "now", key: "gue", d: 1 })).toBe("faction"); expect(rtApply(b, 0, { type: "now", key: "ak", d: 1 })).toBeNull(); expect(nowCost(b, 0, "ak").m).toBe(cardPrice("ak") / 4); });
});

describe("veterans", () => {
  const kills = (b, u, n) => { b.stat[u.id] = { dmg: 0, kills: n }; };
  it("five kills: stays beyond its time; at most five a side, the sixth moves up when one falls", () => {
    const b = make(); const l = Array.from({ length: 6 }, (_, i) => man(b, 0, 300, 300 + i * 200)); l.forEach((u) => kills(b, u, VET.kills)); to(b, 6); expect(l.map((u) => u.vet)).toEqual([1, 1, 1, 1, 1, undefined]);
    l[0].hp = 0; const ev = to(b, 12); expect(ev.filter((e) => e.k === "vetlost")).toHaveLength(1); expect(b.town[1]).toBe(VET.points * PROBE.acts[0].mult); expect(l[5].vet).toBe(1); to(b, 24); expect(b.town[1]).toBe(VET.points * PROBE.acts[0].mult);
    const old = man(b, 1, RT.w - 300, 300, "gue"); for (const u of l) u.tac = 1; old.tac = 1; to(b, RT.lifeCycles * RT.ticks + 1200); expect(b.units.includes(l[1])).toBe(true); expect(b.units.includes(old)).toBe(false);
  });
  it("does not exist outside Classic", () => { const b = make({ probe: false }), u = man(b, 0, 300, 300); kills(b, u, 9); to(b, 12); expect(u.vet).toBeUndefined(); });
});

describe("what the player sees", () => {
  it("every card has its picture, a short name and one sentence in both languages, without a placeholder", () => {
    for (const k of SIT_KEYS) { expect(existsSync(`public/img/sit/${k}.webp`), k).toBe(true);
      for (const l of ["de", "en"]) { expect(sitName(k, l).length, k).toBeLessThanOrEqual(16); const s = sitSay(k, l, 1, "strike"); expect(s.length, k).toBeGreaterThan(20); expect(s.length, k).toBeLessThanOrEqual(110); expect(s).not.toMatch(/undefined|NaN|\{/); } }
    expect(existsSync("public/img/sit/drop.webp")).toBe(true);
  });
  it("the numbers in the sentences are the ones of the game, with the factor of the act", () => {
    const has = (k, n, m = 1) => { for (const l of ["de", "en"]) expect(sitSay(k, l, m).replace(/[.,](?=\d{3})/g, ""), k).toMatch(new RegExp("(^|\\D)" + n + "(\\D|$)")); }, C = SIT.cards;
    has("twice", C.twice.after); has("post", C.post.waves); has("grab", C.grab.points * 3, 3); has("grab", C.grab.secs); has("red", C.red.mult); has("bounty", C.bounty.points * 3, 3); has("market", C.market.money); has("last", C.last.waves); has("last", RT.lifeCycles); has("last", C.last.places); has("hush", C.hush.secs); has("salvage", C.salvage.share * 100);
  });
  it("the crate: symbols and numbers for every content and faction, the note says who took it", () => {
    for (const k of LOOT) for (const f of ["aegis", "cartel", "krasny", "freedom"]) { const m = lootMark(k, "de", f, 1.5); expect(m).not.toMatch(/undefined|NaN/); if (k === "tank") expect(m).toContain(`/img/card/${PROBE.loot.tank[f]}.webp`); if (k === "points") expect(m).toContain("+225"); }
    const o = { lang: "de", me: 0, fac: "aegis", mult: 1, cardName }; expect(dropNote({ k: "dropget", key: "money", team: 0 }, o).side).toBe("me"); expect(dropNote({ k: "dropget", key: "money", team: 1 }, o).side).toBe("foe"); expect(dropNote({ k: "droplost", key: "money" }, o)).toBeNull();
  });
  const bar = (b, once) => ({ L: {}, lang: "de", money: b.money[0], chips: b.chips[0], scrap: 0, queue: b.queue[0], live: true, tickIn: 8, tickSecs: 20, faction: "aegis", research: {}, maxQueue: 30, once, now: { count: { ak: 2 }, places: nowPlaces(b, 0), max: NOW.places, cost: (k) => nowCost(b, 0, k) } });
  it("instant order: with Ctrl the card takes it at its price, without Ctrl and outside Classic the bar is the old one", () => {
    const b = make(); b.money[0] = 5e6; b.chips[0] = 500; const el = (k) => ({ closest: () => ({ dataset: { card: k } }) });
    expect(hotbarClick(bar(b, true), el("ak"), false)).toEqual({ type: "now", key: "ak", d: 1 }); expect(hotbarClick(bar(b, true), el("ak"), true)).toEqual({ type: "now", key: "ak", d: -1 }); expect(hotbarClick(bar(b, true), el("gl"), true)).toBeNull();
    expect(hotbarClick(bar(b, false), el("ak"), false)).toEqual({ type: "queue", key: "ak", d: 1 });
    const h = hotbar(bar(b, true)); expect(h).toContain("15 K"); expect(h).toContain(`0/${NOW.places}</b>`); expect(h).toContain("hb-once");
    const old = { ...bar(b, false), now: null }; expect(hotbar({ ...old, once: true })).toBe(hotbar(old)); expect(hotbarClick({ ...old, once: true }, el("ak"), false)).toEqual({ type: "queue", key: "ak", d: 1 });
  });
  it("a veteran keeps his name, and every faction has its own names", () => {
    const b = make(), u = man(b, 0, 300, 300); expect(vetName(b, u)).toBe(vetName(b, { ...u, x: 900 })); const v = man(b, 1, 900, 300, "gue"); v.id = u.id; expect(vetName(b, v)).not.toBe(vetName(b, u));
  });
});
