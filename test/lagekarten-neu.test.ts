// @ts-nocheck
// The 14 situation cards of the new "Classic" and the draw that looks at the match (public/situation.js, public/sit-look.js)
import { describe, expect, it } from "vitest";
import { vi } from "vitest";
vi.mock("../public/maps/classic-v3.js", () => import("./fixtures/classic-v3-square.js")); // the rules of the big square: Sand Canyon of 31.12.2026 has none, this is the map before it
import { createRt, fieldCount, oilRate, rate, RT, rtApply, rtPreview, rtStep, spawnOf } from "../public/rt.js";
import { hurt, simUnit, statsFor } from "../public/sim.js";
import { ALT_ONLY, botCard, handOf, LOAN, NOT_ALT, SIT, SIT_KEYS } from "../public/situation.js";
import { COMEBACK, LOOK, look, worth } from "../public/sit-look.js";
import { incomeParts } from "../public/money-info.js";
import { commander } from "../public/type-levels.js";
import { sitInfo } from "../public/sit-info.js";
import { cityBox } from "../public/city.js";

const FACS = ["aegis", "krasny", "cartel", "freedom"], C = SIT.cards;
const make = (f = ["aegis", "krasny"], seed = 7) => createRt(seed, { factions: f, probe: true, alt: true });
const man = (b, team, x, y, card = "ak") => { const u = simUnit(b, { id: b.nid++, ...spawnOf(card), team, x, y }, 0); u.born = b.tick; u.card = card; b.units.push(u); return u; };
const run = (b, n) => { const ev = []; for (let i = 0; i < n && !b.over; i++) rtStep(b, ev); return ev; };
/** Side 0 plays the card in the real step, side 1 a harmless one. */
const turn = (b, key, other = "grab") => { b.sit.n = 3; b.sit.open = { hands: [[key, key, key], [other, other, other]], at: b.tick, end: b.tick, picks: [0, 0] }; return run(b, 1); };
const mid = (b) => { const c = cityBox(b.city); return [(c.x0 + c.x1) / 2, b.ch / 2]; };

describe("the draw looks at the match", () => {
  const behind = (b) => { b.town = [200, 2500]; b.hz.own.fill(1); b.hz.n = [0, b.hz.ids.length]; for (let i = 0; i < 12; i++) man(b, 1, b.w - 400, 400 + i * 100, "zar"); for (let i = 0; i < 6; i++) man(b, 0, 400, 400 + i * 100); };
  it("measures who is behind, the same for both seen from the other side", () => { const b = make(); expect(look(b)[0].behind).toBeCloseTo(0); behind(b); const s = look(b); expect(s[0].behind).toBeGreaterThan(0.8); expect(s[1].behind).toBeCloseTo(-s[0].behind); });
  it("who is far behind always gets a comeback card of his own, the leader never on the shared places", () => {
    for (let seed = 1; seed < 40; seed++) {
      const b = make(["aegis", "krasny"], seed); behind(b); b.tick = SIT.window[0][0] * 60 - 1; run(b, 2); const o = b.sit.open; expect(o).not.toBeNull();
      const h = [0, 1].map((t) => handOf(o, t)); expect(COMEBACK.has(h[0][2])).toBe(true); expect(h[0].slice(0, 2)).toEqual(h[1].slice(0, 2)); for (const k of h[0].slice(0, 2)) expect(COMEBACK.has(k)).toBe(false); for (const l of h) expect(new Set(l).size).toBe(3);
    }
  });
  it("comeback cards come up more often behind than level", () => {
    const share = (prep) => { let n = 0; for (let seed = 1; seed <= 30; seed++) { const b = make(["aegis", "krasny"], seed); prep(b); b.tick = SIT.window[0][1] * 60 - 1; run(b, 2); if (COMEBACK.has(handOf(b.sit.open, 0)[2])) n++; } return n / 30; };
    const level = (b) => { for (const t of [0, 1]) for (let i = 0; i < 6; i++) man(b, t, t ? b.w - 400 : 400, 400 + i * 100, "ak"); }; // the same men on both sides: truly level
    expect(share(behind)).toBe(1); expect(share(level)).toBeLessThan(0.5);
  }, 30_000);
  it("a card that could do nothing is never dealt: no oil to tap, no tanks to crack, no house to trap", () => {
    for (let seed = 1; seed < 60; seed++) { const b = make(["aegis", "krasny"], seed); b.oilLv = [0, 0]; b.workers = [0, 0]; b.money = [0, 0]; b.tick = SIT.window[0][1] * 60 - 1; run(b, 2); for (const t of [0, 1]) for (const k of ["pipe", "knacker", "falle", "keil", "tunnel", "steuer", "bounty", "trommel"]) expect(handOf(b.sit.open, t)).not.toContain(k); }
  });
  it("comes early when the match asks for it, else at the end of the window, never before it", () => {
    const calm = make(), [from, to] = SIT.window[0]; calm.tick = from * 60 - 1; run(calm, 120); expect(calm.sit.open).toBeNull(); calm.tick = to * 60 - 1; run(calm, 2); expect(calm.sit.open).not.toBeNull();
    const hot = make(); behind(hot); hot.tick = (from - 1) * 60; run(hot, 50); expect(hot.sit.open).toBeNull(); run(hot, 12); expect(hot.sit.open).not.toBeNull();
  });
  it("every new card can come up, and the bot always takes one of its three", () => {
    const b = make(["aegis", "krasny"]); behind(b); b.oilLv = [1, 2]; b.money = [1e6, 1e6]; b.workers = [9, 9]; b.sit.moved = 1; b.tick = 9000; const [x, y] = mid(b); for (let i = 0; i < 9; i++) { man(b, 1, x, y + i * 30, "rpg"); man(b, 0, x - 900, y + i * 30, "kol"); } b.hz.n = [5, 5];
    const s = look(b); for (const k of ALT_ONLY) expect(worth(b, 0, k, s), k).toBeGreaterThan(0);
    b.sit.open = { hands: [["chef", "wette", "leih"], ["chef", "wette", "platz"]], at: b.tick, end: b.tick + 900, picks: [null, null] }; for (const t of [0, 1]) { const a = botCard(b, t, () => 0.5); expect(rtApply(b, t, a)).toBeNull(); }
  });
});

describe("what the 14 cards do", () => {
  it("Chefsache: a commander point at once, no income for 45 s, the window says the same", () => {
    const b = make(), p = commander(b, 0).points; turn(b, "chef"); expect(commander(b, 0).points).toBe(p + 1); expect(commander(b, 1).points).toBe(p); const m = b.money[0]; run(b, 600); expect(b.money[0]).toBe(m); expect(incomeParts(b, 0)).toEqual([]); run(b, C.chef.secs * 60); expect(b.money[0]).toBeGreaterThan(m); b.money[0] = 1e6;  expect(rtApply(b, 0, { type: "lvup", key: b.factions[0] === "aegis" ? "ak" : "rpg" })).toBeNull(); expect(commander(b, 0).points).toBe(p);
  });
  it("Sprengfalle: three houses blow up under who takes them and belong to nobody", () => {
    const b = make(["krasny", "aegis"]); turn(b, "falle"); const h = b.hz, k = 0, bb = h.bb[k]; b.town = [0, 0];
    for (let i = 1; i <= 4; i++) { b.units = []; h.own[k] = 0; const t = man(b, 1, bb[0] - 40, (bb[2] + bb[3]) / 2, "ak"); t.hp = t.mh = 1250; t.tac = 0; /* (a man: vehicles take no houses; with the health of the tank that stood here) */ const hp = t.hp; for (let n = 0; n < 400 && h.own[k] === 0; n++) { t.x = bb[0] - 40; t.y = (bb[2] + bb[3]) / 2; run(b, 1); } expect(h.own[k]).toBe(i <= 3 ? -1 : 1); if (i <= 3) expect(t.hp).toBeLessThan(hp - 200); else expect(t.hp).toBe(hp); }
  });
  it("Einberufung: up to eight workers become men; Krasny Vektor gets pairs", () => {
    for (const f of FACS) { const b = make([f, "aegis"]); b.workers[0] = 9; turn(b, "einzug"); run(b, 2); expect(b.workers[0], f).toBe(1); expect(fieldCount(b, 0), f).toBe(8); expect(b.free[0]).toBeLessThanOrEqual(1); }
  });
  it("Panzerkeil: three together are faster and tougher, one alone is not", () => {
    const b = make(), l = [0, 1, 2].map((i) => man(b, 0, 900, 900 + i * 100, "kol")), one = man(b, 0, 900, 3000, "kol"), s = statsFor(b, one).s; turn(b, "keil"); run(b, 31); expect(statsFor(b, l[0]).s).toBeCloseTo(s * 1.15); expect(statsFor(b, one).s).toBe(s); const h = [l[0].hp, one.hp]; hurt(b, l[0], 100, "x"); hurt(b, one, 100, "x"); expect(one.hp - h[1]).toBeCloseTo(l[0].hp - h[0] - 5);
    b.tick += C.keil.secs * 60; expect(statsFor(b, l[0]).s).toBe(s);
  });
  it("Wette: the stake is gone at once; more houses after 3 minutes pay three times as much, fewer nothing", () => {
    for (const win of [true, false]) { const b = make(); b.money[0] = 80_000; turn(b, "wette"); expect(b.money[0]).toBeLessThan(31_000); b.tick += C.wette.secs * 60 - 2; b.hz.own.fill(-1); b.hz.own[0] = win ? 0 : 1; b.hz.n = win ? [1, 0] : [0, 1]; const m = b.money[0]; const ev = run(b, 4); expect(b.money[0] - m > 149_000).toBe(win); expect(ev.filter((e) => e.k === "sitgain").length).toBe(win ? 1 : 0); expect(b.sit.on[0].wette).toBeUndefined(); }
  });
  it("Stadtsteuer: 15 $/s a house, at most 1,000, and the money window adds up", () => {
    const b = make(); turn(b, "steuer"); const r = rate(b, 0); b.hz.n = [4, 0]; expect(rate(b, 0) - r).toBeCloseTo(60); expect(incomeParts(b, 0).reduce((a, p) => a + p.v, 0)).toBeCloseTo(rate(b, 0)); b.hz.n = [100, 0]; /* under half of the houses: no income bonus on top */ expect(rate(b, 0) - r).toBeCloseTo(1000);
  });
  it("Pipeline-Klau: half of the enemy's oil goes over, nothing is made twice", () => { const b = make(); b.oilLv = [1, 2]; const o = [oilRate(b, 0), oilRate(b, 1)]; turn(b, "pipe"); expect(oilRate(b, 1)).toBeCloseTo(o[1] / 2); expect(oilRate(b, 0)).toBeCloseTo(o[0] + o[1] / 2); });
  it("Panzerknacker: foot soldiers go through 10 armour, vehicles do not get it", () => {
    const b = make(), a = man(b, 0, 300, 300), v = man(b, 0, 300, 900, "hmr"), t = man(b, 1, 9000, 900, "zar"); const hit = (s) => { const h = t.hp; hurt(b, t, 30, s.id); return h - t.hp; }; expect(hit(a)).toBe(20); turn(b, "knacker"); t.hp = t.mh; expect(hit(a)).toBe(30); expect(hit(v)).toBe(20);
  });
  it("Adlerauge: only who stands shoots further", () => {
    const b = make(), a = man(b, 0, 300, 300), w = man(b, 0, 300, 900), r = statsFor(b, a).r; turn(b, "adler"); for (let i = 0; i < 95; i++) { a.x = 300; a.y = 300; run(b, 1); } expect(statsFor(b, a).r).toBeCloseTo(r * 1.2); expect(statsFor(b, w).r).toBe(r);
  });
  it("Katakomben: the next six foot soldiers come out at an own house, tanks and the seventh from the base", () => {
    const b = make(); b.money[0] = 5e6; b.chips[0] = 999; b.research[0] = { ...b.research[0], tr: 4 }; b.hz.own[3] = 0; const h = b.city[b.hz.ids[3]]; turn(b, "tunnel"); expect(rtApply(b, 0, { type: "deploy", units: { ak: 7, kol: 1 } })).toBeNull(); const v = rtPreview(b, 0); expect(v.sit.on[0].tunnel).toBe(6); run(b, 1);
    const men = b.units.filter((u) => u.card === "ak" && u.esc === undefined); /* not the guards of the President */ expect(men.filter((u) => Math.abs(u.x - h.x) < h.hw + 400).length).toBe(6); expect(men.filter((u) => u.x < 600).length).toBe(1); expect(b.units.find((u) => u.card === "kol").x).toBeLessThan(600); expect(b.sit.on[0].tunnel).toBe(0);
  });
  it("Leihgabe: every faction gets its vehicles, they need no oil and leave after 90 s", () => {
    for (const f of FACS) { const b = make([f, "aegis"]); b.oil[0] = 0; b.oilLv[0] = 0; turn(b, "leih"); expect(b.units.some((u) => u.loan), f).toBe(false); expect(rtApply(b, 0, { type: "lend", x: 2000, y: b.ch / 2 })).toBeNull(); expect(rtApply(b, 0, { type: "lend", x: 2000, y: 500 })).toBe("bad"); run(b, 5 * 60); const l = b.units.filter((u) => u.loan); expect(l.length, f).toBe(Object.values(LOAN[f]).reduce((a, n) => a + n, 0)); const x = l[0].x; run(b, 300); expect(l[0].x - x, f).toBeGreaterThan(50); b.tick += C.leih.secs * 60; run(b, 7); expect(b.units.some((u) => u.loan)).toBe(false); expect(commander(b, 1).xp).toBe(0); }
  });
  it("Trommelfeuer: ten seconds of warning, then shells on the town for both sides", () => {
    const b = make(), [x, y] = mid(b); turn(b, "trommel"); expect(run(b, C.trommel.warn * 60 - 5).some((e) => e.k === "gunhit")).toBe(false); const l = [0, 1].flatMap((t) => Array.from({ length: 30 }, (_, i) => { const u = man(b, t, x - 600 + (i % 6) * 200, y - 1200 + i * 80, t ? "zar" : "kol"); u.tac = 1; return u; })); const ev = run(b, 21 * 60); expect(ev.filter((e) => e.k === "gunhit" && e.sit).length).toBeGreaterThan(60); expect(Object.keys(b.stat)).toContain("gunship-1"); expect(b.stat["gunship-1"].dmg).toBeGreaterThan(0); expect(l.length).toBe(60);
  });
  it("Platzkönig: the square pays 30 % to whoever holds it, also to the other side", () => { const b = make(); turn(b, "platz"); b.bonusOf = [false, false]; const r = rate(b, 1); b.bonusOf = [false, true]; expect(rate(b, 1)).toBeCloseTo(r * 1.3); expect(incomeParts(b, 1).reduce((a, p) => a + p.v, 0)).toBeCloseTo(rate(b, 1)); b.tick += C.platz.secs * 60; expect(rate(b, 1)).toBeCloseTo(r * (1 + RT.bonus)); });
  it("Blutrache: one per cent for each unit lost since, at most 25", () => {
    const b = make(), a = man(b, 0, 300, 300), e = man(b, 1, 9000, 300, "kol"); man(b, 0, 300, 900).hp = 0; run(b, 12); turn(b, "rache"); const hit = () => { e.hp = e.mh; hurt(b, e, 200, a.id); return e.mh - e.hp; }, base = hit(); for (let i = 0; i < 10; i++) man(b, 0, 300, 900).hp = 0; run(b, 12); expect(hit() - base).toBeCloseTo(20); for (let i = 0; i < 40; i++) man(b, 0, 300, 900).hp = 0; run(b, 12); expect(hit() - base).toBeCloseTo(50);
  });
  it("two runs with the same seed stay the same with every card in play", () => {
    const go = () => { const b = make(["aegis", "krasny"], 11), [x, y] = mid(b); for (let i = 0; i < 12; i++) { man(b, 0, x - 500, y + i * 60, i % 3 ? "ak" : "kol"); man(b, 1, x + 500, y + i * 60, i % 3 ? "rpg" : "zar"); } for (const k of ALT_ONLY) turn(b, k, k); run(b, 900); return JSON.stringify([b.units.map((u) => [u.id, u.x, u.y, u.hp]), b.money, b.town]); };
    expect(go()).toBe(go());
  });
});

describe("the info window explains cards and bonuses", () => {
  it("every card in both languages, from both sides: whose it is and what it does, no gap in the text", () => {
    const b = make(); b.tick = 100; for (const t of [0, 1]) b.sit.on[t] = Object.fromEntries(SIT_KEYS.map((k) => [k, 5000]));
    for (const key of SIT_KEYS.filter((k) => !NOT_ALT.has(k))) for (const l of ["de", "en"]) {
      const [pick, mine, foe] = [null, 0, 1].map((owner) => sitInfo(b, 0, { key, owner }, l)); for (const i of [pick, mine, foe]) { expect(i.sheet, key).not.toMatch(/undefined|NaN|\{/); expect(i.title.length).toBeGreaterThan(2); }
      expect(mine.sheet).toContain(l === "de" ? "Gehört dir" : "Yours"); expect(foe.sheet).toContain(l === "de" ? "Gehört dem Gegner" : "The enemy's"); expect(pick.sheet).toContain(l === "de" ? "zur Wahl" : "to choose");
      if (key !== "red") expect(foe.sheet.match(/<p.*?<\/p>/)[0], key).not.toBe(mine.sheet.match(/<p.*?<\/p>/)[0]);
    }
    for (const key of ["hosp", "bazaar"]) expect(sitInfo(b, 0, { key, owner: 1 }, "de").html).toContain("Gegner");
  });
});
