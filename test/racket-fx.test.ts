import { beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error plain js
import { noteDoor, setDoor, turnDoor } from '../public/house-door.js';
// @ts-expect-error plain js
import { clear, route } from '../public/racket-way.js';

// The round of the Protection racketeer (Bene 29.12.2026): once a minute to the door, knock, a gap, banknotes; an enemy in range or a hit breaks it off. Looks only.

describe('the door of a house', () => {
  it('only the first door counts, and it turns with the house', () => {
    const k: any = {}, f = { nx: 0, ny: 1, tx: 1, ty: 0, cx: 0, cy: 0, half: 40 };
    noteDoor(k, f, 10, 11, 2, 40, 1, '#123'); noteDoor(k, f, -30, 11, 2, 40, 1, '#456');
    expect(k.door).toMatchObject({ x: 10, y: 41, nx: 0, ny: 1, c: '#123' });
    const t = turnDoor(k.door, 90); expect([t.x, t.y, t.nx, t.ny].map((v: number) => Math.round(v))).toEqual([-41, 10, -1, 0]);
    expect(turnDoor(undefined, 90)).toBe(null);
  });
});

describe('the way to it', () => {
  const house = { x: 0, y: 0, hw: 100, hh: 80 };
  it('goes round the house, never through a wall', () => {
    const w = route([150, 0], [-150, 0], [house]); expect(w.pts.length).toBeGreaterThan(2);
    for (let i = 1; i < w.pts.length; i++) expect(clear(w.pts[i - 1], w.pts[i], house)).toBe(true);
  });
  it('is straight when nothing stands between, and none when the door is walled up', () => {
    expect(route([150, 0], [150, 90], [house]).pts.length).toBe(2);
    expect(route([150, 0], [-150, 0], [house, { x: -150, y: 0, hw: 20, hh: 20 }])).toBe(null);
  });
});

// three.js comes from the net in the game; the rules of the round are read out of the file without it
describe('the round', async () => {
  const fs = await import('node:fs'), sim: any = await import('../public/sim.js' as string), houses: any = await import('../public/houses.js' as string), doors: any = await import('../public/house-door.js' as string), way: any = await import('../public/racket-way.js' as string);
  const src = fs.readFileSync('public/racket-fx.js', 'utf8').split('// ---------- the picture')[0].replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const PERF = { on: false }, F: any = new Function('Q', 'WEAPONS', 'HOUSE', 'doorOf', 'route', 'PERF', src + '\nreturn { stepRounds, roundOf, shiftOf, ROUND, along };')(sim.Q, sim.WEAPONS, houses.HOUSE, doors.doorOf, way.route, PERF);
  let city: any[], hz: any, u: any, foe: any, tick = 0; const L: any[] = [];
  const run = (s: number, f?: () => void) => { for (let i = 0; i < s * 20; i++) { tick += 3; F.stepRounds(L, tick, hz, city); f?.(); } };
  const till = (ok: () => boolean, max = 80) => { for (let i = 0; i < max * 20; i++) { if (ok()) return true; tick += 3; F.stepRounds(L, tick, hz, city); } return false; };
  const mode = () => F.roundOf(1)?.v?.mode;
  beforeEach(() => {
    PERF.on = false; tick = 0; F.stepRounds([], 0, null, null);
    city = [{ x: 1000, y: 1000, hw: 100, hh: 80 }]; setDoor(city[0], { x: 0, y: 72, nx: 0, ny: 1, hw: 11, z0: 2, z1: 40, c: '#000' }); hz = { own: [0], mem: [[0]] };
    u = { id: 1, t: 'sol', w: 'erp', team: 0, hp: 100, x: 1150, y: 1000, a: 0, xk: 0 }; foe = { id: 2, t: 'sol', w: 'ak', team: 1, hp: 100, x: 1150 + sim.WEAPONS.erp.r - 20, y: 1000 }; L.length = 0; L.push(u);
  });
  it('he knocks, the door opens a gap, he is back at his place, and the rules never moved him', () => {
    let open = 0; expect(till(() => mode() === 'door')).toBe(true); const s = F.shiftOf(u); expect(Math.hypot(u.x + s.x - 1000, u.y + s.y - 1083)).toBeLessThan(40);
    run(15, () => { open = Math.max(open, F.roundOf(1).open); }); expect(open).toBeGreaterThan(0.9); expect(F.shiftOf(u)).toBe(undefined); expect(F.roundOf(1).open).toBe(0); expect([u.x, u.y]).toEqual([1150, 1000]);
  });
  it('once a minute', () => { let n = 0, was: any; run(200, () => { const m = mode(); if (m === 'door' && was !== 'door') n++; was = m; }); expect(n).toBe(4); });
  it.each([['an enemy in range', () => L.push(foe)], ['a hit', () => { u.ht = tick; }], ['a target', () => { u.tg = 2; }], ['the house is lost', () => { hz.own[0] = 1; }], ['the house falls', () => { city[0].dead = true; }]])('%s breaks it off at once', (_n, f) => {
    expect(till(() => F.roundOf(1)?.open > 0.9)).toBe(true); f(); run(0.05); expect(mode()).toBe('run'); run(1.2); expect(F.roundOf(1).open).toBe(0); expect(Math.hypot(F.shiftOf(u)?.x ?? 0, F.shiftOf(u)?.y ?? 0)).toBeLessThan(5);
  });
  it('with an enemy in range he does not even start; not in the performance mode', () => { L.push(foe); run(40); expect(mode()).toBe(undefined); L.pop(); PERF.on = true; run(40); expect(F.roundOf(1)).toBe(undefined); });
});
