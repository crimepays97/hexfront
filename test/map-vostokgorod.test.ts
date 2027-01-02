// The map "Vostokgorod" (public/maps/vostokgorod.js): the quarter of the style probe (public/ost/plan.js) as a field. Every building of the plan is one house to take,
// with its own time and points; the bases stand larger beyond the ends, at the avenue (Bene 30.12.2026).
import { describe, expect, it } from 'vitest';
import { createRt, rtStep, sitePos, setSiteFit } from '../public/rt.js';
import { MAP, GOAL, SECS, W, H, AVENUE, Z0, Z1, UPM, BASE, NEST_X, vostokCity, toField, fromField } from '../public/maps/vostokgorod.js';
import { PLAN, BRIDGES, RIVER, TOWN, footOf, inRiver, riverX } from '../public/ost/plan.js';
import { BOONS } from '../public/boons.js';
import { plazaStep } from '../public/plaza.js';
import { incomeParts, oilParts } from '../public/money-info.js';
import { unitPrice } from '../public/rt-cards.js';
import { simUnit } from '../public/sim.js';
import { gain } from '../public/type-levels.js';
import { MAPS } from '../public/maps/list.js';

const boonStepNow = (b: any) => { b.tick = 6; plazaStep(b, []); };

describe('map Vostokgorod', () => {
  const city = vostokCity(), houses = (city as any[]).filter((c) => !c.stall), river = (city as any[]).filter((c) => c.water);

  it('is the plan of the style probe: every building once, inside the field', () => {
    expect(PLAN.length).toBe(37); expect(houses.length).toBe(PLAN.reduce((n, p) => n + footOf(p).length, 0));
    expect(new Set(houses.map((c: any) => c.ost)).size).toBe(PLAN.length);
    for (const c of houses) { expect(c.x - c.hw).toBeGreaterThan(0); expect(c.x + c.hw).toBeLessThan(W); expect(c.y - c.hh).toBeGreaterThan(0); expect(c.y + c.hh).toBeLessThan(H); expect(c.fl).toBeGreaterThan(0); }
    expect(W % 100).toBe(0); expect(H % 100).toBe(0); expect(MAPS.some((m: any) => m.id === 'vostokgorod' && m.map === MAP)).toBe(true);
  });

  it('a match on it: one house a building, 20 s for a home, 60 s for the factory, a point every 20 s, 1,000 to win', () => {
    const b = createRt(3, { probe: true, alt: true, factions: ['aegis', 'krasny'], map: MAP });
    expect(b.w).toBe(W); expect(b.ch).toBe(H); expect(b.goal).toBe(GOAL); expect(GOAL).toBe(1000); expect(b.hz.mem.length).toBe(PLAN.length);
    b.hz.mem.forEach((m: number[], k: number) => { const c = b.city[m[0]]; expect(new Set(m.map((i) => b.city[i].ost)).size).toBe(1); expect(b.hz.need[k]).toBe(c.kind === 'factory' ? 60 : SECS); if (c.pts === 1) expect(b.hz.val[k]).toBe(1); else expect(b.hz.val[k]).toBeGreaterThan(1 - 1e-9); });
    expect(b.city.filter((c: any) => c.pts === 1 && c.part === 0).length).toBe(26); expect(SECS).toBe(20);
    expect(b.spawnY[0]).toBe((AVENUE - Z0) * UPM); // new units come in on the avenue
    const nests = b.units.filter((u: any) => u.t === 'mgx'); expect(nests.length).toBe(4); for (const u of nests) expect([NEST_X, W - NEST_X]).toContain(u.x);
    for (let i = 0; i < 300; i++) rtStep(b, []);
    expect(b.tick).toBe(300);
  });

  it('the bases stand larger and further out, at the avenue, for the picture and for the click alike', () => {
    const near = sitePos(0, 'lab', false, W), nearE = sitePos(1, 'lab', false, W);
    setSiteFit(BASE);
    try {
      const far = sitePos(0, 'lab', false, W), farE = sitePos(1, 'lab', false, W);
      expect(far.x).toBeLessThan(near.x - BASE.out); expect(farE.x).toBeGreaterThan(nearE.x + BASE.out); expect(far.x).toBeCloseTo(-(BASE.out + BASE.s * -near.x), 6);
      expect(BASE.s).toBeGreaterThanOrEqual(3); expect(BASE.dy).toBe((AVENUE - (Z0 + (Z0 + H / UPM)) / 2) * UPM);
    } finally { setSiteFit(null); }
    expect(sitePos(0, 'lab', false, W)).toEqual(near);
  });

  it('the river parts the town: water from edge to edge with three gaps, each a bridge; no house stands in it', () => {
    expect(BRIDGES.length).toBe(3); expect(river.length).toBeGreaterThan(30);
    const wet = (x: number, z: number) => { const [fx, fy] = toField(x, z); return river.some((c) => Math.abs(fx - c.x) <= c.hw && Math.abs(fy - c.y) <= c.hh); };
    for (let z = Z0 + 1; z < Z1; z += 1.5) { const over = BRIDGES.some((b) => Math.abs(z - b.z) < b.hw - 1), near = BRIDGES.some((b) => Math.abs(z - b.z) < b.hw + 1); if (over) expect(wet(riverX(z), z), 'z ' + z).toBe(false); else if (!near) for (const d of [-RIVER.water, 0, RIVER.water, -(RIVER.bank + 0.3), RIVER.bank + 0.3 /* the parapet and the railing: nobody walks through them (Bene 30.12.2026) */]) expect(wet(riverX(z) + d, z), 'z ' + z + ' d ' + d).toBe(true); }
    for (const z of [-200, -60, 0, 90, 250]) for (const s of [-1, 1]) expect(wet(riverX(z) + s * (RIVER.bank + 2.6), z), 'promenade ' + z).toBe(false); // ... but on the slabs behind it
    for (const c of houses) { const [x, z] = fromField(c.x, c.y); for (const sx of [-1, 1]) for (const sz of [-1, 1]) expect(inRiver(x + (sx * c.hw) / UPM, z + (sz * c.hh) / UPM, 0, true)).toBe(false); }
  });

  it('men and tanks reach the other bank, and only over the bridges', () => {
    const b: any = createRt(5, { probe: true, alt: true, factions: ['aegis', 'krasny'], map: MAP }); b.units = b.units.filter((u: any) => u.t !== 'mgx'); b.hz.own.fill(0); b.hz.need = b.hz.need.map(() => 1e9);
    const west = riverX(0) - RIVER.bank - 9, mk = (z: number, o: any) => { const [x, y] = toField(west, z), u = simUnit(b, { id: b.nid++, team: 0, x, y, ...o }, 0); u.born = undefined; b.units.push(u); return u; };
    const men = [-100, -20, 90, 100].map((z) => mk(z, { t: 'sol', w: 'ak' })), tank = mk(130, { t: 'kol' }) /* on the avenue: a tank keeps to the roads */, all = [...men, tank], done = new Set<number>(); b.oil = [1e7, 1e7];
    for (let i = 0; i < 60 * 150 && done.size < all.length; i++) {
      rtStep(b, []);
      for (const u of all) { const [x, z] = fromField(u.x, u.y); if (Math.abs(x - riverX(z)) < RIVER.water) expect(BRIDGES.some((q) => Math.abs(z - q.z) < q.hw + 0.5), 'in the water at ' + x.toFixed(1) + ', ' + z.toFixed(1)).toBe(true); if (x > riverX(z) + RIVER.bank) done.add(u.id); }
    }
    expect(done.size).toBe(all.length);
  }, 60000);

  it('every building that is no home gives its bonus, only to the side that holds it', () => {
    const b: any = createRt(5, { probe: true, alt: true, factions: ['krasny', 'aegis'], map: MAP }), k = (key: string) => b.hz.bon.flatMap((q: any, i: number) => (q === key ? [i] : []));
    expect(b.plaza).toBeFalsy(); const count = (key: string) => k(key).length;
    expect(Object.keys(BOONS).filter((q) => q !== 'bazaar' && q !== 'citadel' && q !== 'cafe' && !(BOONS as any)[q].pick).map(count)).toEqual([1, 1, 1, 1, 1, PLAN.filter((p: any) => p.kind === 'garage').length, 2]);
    b.hz.mem.forEach((m: number[], i: number) => expect(!!b.hz.bon[i]).toBe(!b.city[m[0]].pts));
    const price = (p: number, key: string) => unitPrice(key, b.factions[p], b.research[p]), was = { zar: price(0, 'zar'), rek: price(0, 'rek') }, sum = () => incomeParts(b, 0).reduce((a: number, x: any) => a + x.v, 0), money = sum(), oil = oilParts(b, 0).made + oilParts(b, 0).heat;
    boonStepNow(b); expect(price(0, 'zar')).toBe(was.zar); expect(b.boon[0].heal).toBe(0);
    const own = (key: string) => { for (const i of k(key)) b.hz.own[i] = 0; boonStepNow(b); };
    own('factory'); expect(price(0, 'zar') / was.zar).toBeCloseTo(0.9, 1); expect(price(0, 'rek')).toBe(was.rek);
    own('shop'); expect(price(0, 'rek')).toBeLessThan(was.rek); own('hospital'); expect(b.boon[0].heal).toBe(1);
    own('boiler'); expect(oilParts(b, 0).heat).toBe(BOONS.boiler.oil); expect(oilParts(b, 0).made + oilParts(b, 0).heat).toBe(oil + BOONS.boiler.oil);
    own('garage'); own('sub'); expect(sum() - money).toBe(count('garage') * BOONS.garage.cash + 2 * BOONS.sub.cash);
    b.cxp = [0, 0]; gain(b, 1, 1000); gain(b, 0, 1000); expect(b.cxp[0]).toBeCloseTo(b.cxp[1]); own('school'); b.cxp = [0, 0]; gain(b, 1, 1000); gain(b, 0, 1000); expect(b.cxp[0] / b.cxp[1]).toBeCloseTo(1.1);
    expect(b.boon[1].n).toEqual({}); b.hz.own.fill(1); boonStepNow(b); expect(price(0, 'zar')).toBe(was.zar); expect(b.boon[0].n).toEqual({}); // lost: gone at once
  });
});
