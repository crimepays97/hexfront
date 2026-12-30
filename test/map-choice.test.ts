// createRt takes another map (opts.map): one of the map editor (MAP_V 1) plays in the Classic with its own size; without it the Classic is as before.
import { describe, expect, it } from 'vitest';
import { createRt, rtApply, rtStep } from '../public/rt.js';
import { botDue, botPlan } from '../public/rt-bot.js';
import { newMap, paint, keyOf } from '../public/map-data.js';

/** 14000 x 8000, a river across the middle with two bridges, a few houses on both banks. */
function riverMap() {
  const map: any = newMap(14000, 8000);
  for (let r = 0; r < 80; r++) for (let c = 67; c < 73; c++) paint(map, 'water', 'water', keyOf(c, r));
  for (const r0 of [18, 57]) for (let r = r0; r < r0 + 5; r++) for (let c = 67; c < 73; c++) paint(map, 'bridge', 'stone', keyOf(c, r));
  for (const y of [1200, 3400, 4600, 6800]) for (const x of [4800, 5800]) for (const [px, py] of [[x, y], [14000 - x, 8000 - y]]) map.items.push({ a: 'house22', x: px, y: py, r: 0, s: 3 });
  return map;
}
const match = (map?: unknown): any => createRt(7, { probe: true, alt: true, map });

describe('a chosen map in the Classic', () => {
  it('leaves the Classic as it is without one', () => {
    const a = match(), b: any = createRt(7, { probe: true, alt: true });
    expect([a.w, a.ch, a.mapId]).toEqual([20400, 6100, undefined]);
    expect(a.city).toEqual(b.city);
    expect(a.units).toEqual(b.units);
  });

  it('plays a map of the editor for some minutes, the same every time', () => {
    const play = () => {
      const map = riverMap(), before = JSON.stringify(map), b = match(map);
      b.units = b.units.filter((u: any) => u.t !== 'mgx'); // the start nests reach 4080 since 30.12.2026 and hold both sides at the river: without them the way over the bridges is looked at
      expect([b.w, b.ch, b.mapId]).toEqual([14000, 8000, 'custom']);
      expect(b.city.some((c: any) => c.water)).toBe(true);
      let n = 0; const rnd = () => ((n = (n + 7) % 97) / 97);
      let crossed = false;
      for (let t = 0; t < 60 * 300 && !b.over; t++) {
        rtStep(b);
        if (botDue(b) && b.tick % 60 === 0) for (const team of [0, 1] as const) for (const a of botPlan(b, team, rnd)) rtApply(b, team, a);
        if (t % 60 === 0) crossed ||= b.units.some((u: any) => u.t !== 'mgx' && (u.team === 0 ? u.x > 7400 : u.x < 6600));
      }
      expect(crossed).toBe(true);
      expect(rtApply(b, 0, { type: 'spawn', y: 7500 })).toBeFalsy();
      expect(JSON.stringify(map)).toBe(before);
      return b.units.map((u: any) => [u.id, Math.round(u.x), Math.round(u.y), Math.round(u.hp)]);
    };
    expect(play()).toEqual(play());
  }, 120000);
});

// live offers exactly the official maps that are not marked as test maps
describe('maps offered on live', () => {
  it('keeps the server list equal to public/maps/list.js', async () => {
    const { MAPS } = await import('../public/maps/list.js' as string), { LIVE_MAPS, offeredMap } = await import('../src/maps');
    expect(LIVE_MAPS).toEqual(MAPS.filter((m: any) => m.id && !m.test).map((m: any) => m.id));
    expect([offeredMap('aussenposten', false), offeredMap('c:abcdefghij', false), offeredMap('c:abcdefghij', true), offeredMap('nope', false)]).toEqual(['aussenposten', 'c:abcdefghij', 'c:abcdefghij', '']);
  });
});
