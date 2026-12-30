// DARIA-2 (docs/features/daria-2.md): the Tomahawk launcher of Terra Firma, a card of the bar since V631.
import { describe, it, expect } from 'vitest';
import { createRt, rtApply, rtStep, spawnOf } from '../public/rt.js';
import { UNIT_CARDS, WIKI_CARDS } from '../public/rt-cards.js';
import { duelCards, setUp, duelStep, newSetup } from '../public/duel-sim.js';
import { simUnit, UNITS } from '../public/sim.js';

function field(foes: [string, number][]) {
  const b: any = createRt(3, { factions: ['aegis', 'krasny'], city: false, houses: false });
  b.units = []; b.gnss = [true, true]; b.oil = [9e5, 9e5];
  const put = (k: string, team: number, x: number) => { const u: any = simUnit(b, { id: b.nid++, ...spawnOf(k), team, x, y: 2500 }, 1.4); u.card = k; b.units.push(u); return u; };
  const me = put('dar', 0, 3000), them = foes.map(([k, d]) => put(k, 1, 3000 + d));
  for (const f of them) { f.cd = 1e9; f.hp = f.mh = 1e6; }
  const shots: { tick: number; at: number }[] = [];
  const run = (secs: number) => { for (let i = 0; i < secs * 60; i++) { for (const f of them) { f.x = f.x0 ??= f.x; f.y = 2500; } const ev: any[] = []; rtStep(b, ev); for (const e of ev) if (e.k === 'rkt' && e.src === me.id) shots.push({ tick: b.tick, at: e.x1 }); } };
  return { b, me, them, shots, run };
}

describe('DARIA-2', () => {
  it('is a card of the bar for Terra Firma only, 650.000 $ and 200 chips (Bene 23.12.2026, tier IV)', () => {
    expect(UNIT_CARDS).toContain('dar');
    expect(WIKI_CARDS).toContain('dar');
    const b: any = createRt(1, { factions: ['aegis', 'krasny'] });
    b.money = [2e6, 2e6]; b.chips = [200, 200];
    expect(rtApply(b, 1, { type: 'queue', key: 'dar', d: 1 })).toBe('faction');
    expect(rtApply(b, 0, { type: 'queue', key: 'dar', d: 1 })).toBe(null);
    expect(b.money[0]).toBe(2e6 - 650_000);
    expect(b.chips[0]).toBe(0);
    expect(duelCards('aegis')).toContain('dar');
    expect(duelCards('krasny')).not.toContain('dar');
  });
  it('fires four missiles 1.5 s apart, loads 14 s and fires again', () => {
    const f = field([['kol', 3000]]); // beyond the minimum range of 2210 (65 m)
    f.run(12);
    expect(f.shots.length).toBe(4);
    expect(f.shots[1].tick - f.shots[0].tick).toBeGreaterThanOrEqual(89);
    expect(f.them[0].hp).toBeLessThan(f.them[0].mh);
    f.run(20);
    expect(f.shots.length).toBeGreaterThan(4);
  });
  it('takes a vehicle before a nearer soldier, and a soldier when nothing else is there', () => {
    const f = field([['ak', 2500], ['kol', 3100]]);
    f.run(5);
    expect(f.shots[0].at).toBeCloseTo(f.them[1].x, -1);
    const g = field([['ak', 2500]]);
    g.run(5);
    expect(g.shots.length).toBeGreaterThan(0);
  });
  it('fires at aircraft too and hurts them', () => {
    const f = field([['vos', 3000]]);
    f.run(8);
    expect(f.shots.length).toBeGreaterThan(0);
    expect(f.them[0].hp).toBeLessThan(f.them[0].mh);
  });
  it('cannot fire below its minimum range and sees only 1200 itself', () => {
    const f = field([['kol', 500]]);
    f.run(5);
    expect(f.shots.length).toBe(0);
    expect((UNITS as any).dar.look).toBe(1200);
  });
  it('fights in the duel simulator', () => {
    const s: any = newSetup();
    s.sides[0].units = { dar: 2 }; s.sides[1].units = { bab: 2 };
    const f: any = setUp(s, 7);
    for (let i = 0; i < 60 * 200 && !f.over; i++) duelStep(f, []);
    expect(f.over).toBeTruthy();
    expect(f.men.filter((m: any) => m.k === 'dar').some((m: any) => m.s?.dmg > 0)).toBe(true);
  });
});
