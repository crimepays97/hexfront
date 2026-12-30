// The map "Außenposten" (public/maps/aussenposten.js): fair, four bridges, the banks only joined over them, no house in the water. The Classic stays as it is.
import { botDue, botPlan } from '../public/rt-bot.js';
import { describe, expect, it } from 'vitest';
import { createRt, rtStep, rtApply } from '../public/rt.js';
import { outpostCity, outpostLayers, BRIDGES, MAP, W, H } from '../public/maps/aussenposten.js';
import { CELL, cellOf, keyOf, wet } from '../public/map-town.js';

const layers = outpostLayers(), map = { layers };
const turned = (k: number) => { const [c, r] = cellOf(k); return keyOf(W / CELL - 1 - c, H / CELL - 1 - r); };
/** Cells of open ground reachable from (c, r). */
function reach(blocked: (k: number) => boolean, c: number, r: number) {
  const seen = new Set([keyOf(c, r)]), todo = [keyOf(c, r)];
  while (todo.length) {
    const [a, b] = cellOf(todo.pop()!);
    for (const [x, y] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
      const k = keyOf(x, y);
      if (x >= 0 && y >= 0 && x < W / CELL && y < H / CELL && !seen.has(k) && !blocked(k)) { seen.add(k); todo.push(k); }
    }
  }
  return seen;
}

describe('map Außenposten', () => {
  const city = outpostCity(), houses = city.filter((c: any) => !c.water), water = city.filter((c: any) => c.water && !c.edge);

  it('is the same for both sides', () => {
    for (const l of Object.values(layers)) for (const k of Object.keys(l as object)) expect((l as any)[turned(+k)]).toBe((l as any)[k]);
    const key = (c: any, x: number, y: number) => `${x},${y},${c.hw},${c.hh},${c.fl},${c.model ?? ''},${c.edge ?? 0}`;
    const all = new Set(houses.map((c: any) => key(c, c.x, c.y)));
    for (const c of houses) expect(all.has(key(c, W - c.x, H - c.y))).toBe(true);
  });

  it('has four bridges and joins the banks only over them', () => {
    expect(BRIDGES).toHaveLength(4);
    expect(reach((k) => wet(map, k), 10, 45).has(keyOf(W / CELL - 11, 44))).toBe(true);
    expect(reach((k) => k in layers.water, 10, 45).has(keyOf(W / CELL - 11, 44))).toBe(false);
    for (const b of BRIDGES) expect(b.d).toBeGreaterThanOrEqual(12 * 34);
  });

  it('keeps the houses out of the water and apart, four special buildings among them', () => {
    expect(houses.filter((c: any) => c.model).map((c: any) => c.model).sort()).toEqual(['bazaar', 'bazaar', 'hospital', 'hospital']);
    expect(houses.length).toBeGreaterThan(30);
    for (const [zone, n] of [['suburb', 40], ['city', 24], ['industry', 6]] as const) expect(houses.filter((c: any) => c.zone === zone).length).toBeGreaterThanOrEqual(n); // small, tall and long houses
    const over = (a: any, b: any) => Math.abs(a.x - b.x) < a.hw + b.hw && Math.abs(a.y - b.y) < a.hh + b.hh;
    for (const h of houses) { expect(water.some((w: any) => over(h, w))).toBe(false); expect(houses.some((o: any) => o !== h && over(h, o))).toBe(false); }
  });

  it('starts a match of the Classic on it, the bot orders and troops get over the bridges', () => {
    const b: any = createRt(1, { probe: true, alt: true, houses: false, map: MAP });
    expect([b.mapId, b.w, b.ch]).toEqual(['aussenposten', W, H]);
    expect(b.plaza).toBeTruthy();
    let over = false;
    b.money.fill(9e8); b.oil = [1e9, 1e9];
    for (let i = 0; i < 14000 && !b.over && !over; i++) { if (i % 60 === 0) over ||= b.units.some((u: any) => u.t !== 'mgx' && u.team === 0 && u.x > W / 2 + 2500); rtStep(b); if (botDue(b) && i % 60 === 0) for (const team of [0, 1] as const) for (const o of botPlan(b, team, () => 0.5)) if (team === 0) rtApply(b, team, o); }
    if (!over) console.log(b.tick, JSON.stringify(b.units.map((u: any) => [u.t, u.team, Math.round(u.x), Math.round(u.y)]).slice(0, 40)));
    expect(over).toBe(true); // over the island and the far arm (the other side plans but orders nothing, so nobody stops them in the middle)
  }, 60000); // thousands of ticks on the long map take more than the default five seconds

  it('has all three kinds of houses', () => {
    const zones = new Set(MAP.town().filter((c: any) => !c.water).map((c: any) => c.zone));
    for (const z of ['suburb', 'city', 'industry']) expect(zones.has(z)).toBe(true);
  });
  it('refuses an order beyond the outline', () => {
    const b: any = createRt(1, { probe: true, alt: true, map: MAP });
    b.money[0] = 1e9;
    expect(rtApply(b, 0, { type: 'strike', x: 1000, y: 1000 })).toBe('bad'); // beside the narrow end
    expect(rtApply(b, 0, { type: 'strike', x: W / 2, y: 1000 })).toBe(null); // the same height in the circle
  });
});
