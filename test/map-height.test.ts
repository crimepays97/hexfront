import { describe, expect, it } from 'vitest';
// @ts-ignore
import { HP, HMAX, HMIN, SLOPE, cleanHeight, heightAt, heightField, heightStroke, highRange, highSight, levelUnder, packH, ramp, ridge, slopeAt, slopeClass, steepAlong, unpackH } from '../public/map-height.js';
// @ts-ignore
import { cleanMap, newMap } from '../public/map-data.js';

const flat = () => newMap(3000, 2000);

describe('heights of a map (map editor)', () => {
  it('a block survives packing, and broken texts are refused', () => {
    const a = new Int16Array(1024); for (let i = 0; i < 1024; i++) a[i] = HMIN + ((i * 52) % (HMAX - HMIN + 4));
    expect([...unpackH(packH(a))]).toEqual([...a]);
    expect(packH(new Int16Array(1024))).toBe('BE1024');
    expect(unpackH('BE1023')).toBeNull();
    expect(unpackH('..1024')).toBeNull(); // higher than the highest
    expect(unpackH('B')).toBeNull();
  });

  it('a flat map has no heights and asks nothing', () => {
    const m = flat();
    expect(heightField(m)).toBeNull();
    expect(heightAt(null, 500, 500)).toBe(0);
    expect(slopeAt(null, 500, 500)).toBe(0);
    expect(ridge(null, 0, 0, 60, 900, 0, 30)).toBe(false);
    expect('height' in cleanMap(m)).toBe(false);
  });

  it('raising makes a hill of at most the amount, however long the brush rests', () => {
    const m = flat(), s = heightStroke(m, 'up', { radius: 300, hard: 0.5, amount: 200 });
    const box = s.to(1500, 1000);
    expect(box[0]).toBeGreaterThanOrEqual(1150); expect(box[0]).toBeLessThan(1500); expect(box[2]).toBeGreaterThan(1500); expect(box[3]).toBeLessThanOrEqual(1350);
    expect(s.to(1500, 1000)).toBeNull(); // the same touch again: nothing more
    const f = heightField(m);
    expect(heightAt(f, 1500, 1000)).toBe(200);
    expect(heightAt(f, 1500 + 290, 1000)).toBeLessThan(40);
    expect(heightAt(f, 2500, 1000)).toBe(0);
    heightStroke(m, 'up', { radius: 300, amount: 200 }).to(1500, 1000); // a second stroke adds
    expect(heightAt(heightField(m), 1500, 1000)).toBe(400);
  });

  it('the heights survive saving and loading, and never leave their limits', () => {
    const m = flat();
    for (let n = 0; n < 12; n++) heightStroke(m, 'up', { radius: 200, hard: 1, amount: 272 }).to(1000, 1000);
    heightStroke(m, 'down', { radius: 200, hard: 1, amount: 272 }).to(2400, 600); heightStroke(m, 'down', { radius: 200, hard: 1, amount: 272 }).to(2400, 600);
    const back = cleanMap(JSON.parse(JSON.stringify(m))), f = heightField(back);
    expect(heightAt(f, 1000, 1000)).toBe(HMAX);
    expect(heightAt(f, 2400, 600)).toBe(HMIN);
    expect(back.height).toEqual(m.height);
    expect(cleanHeight({ 5000: packH(new Int16Array(1024).fill(40)), 0: 'nonsense' }, 3000, 2000)).toBeUndefined(); // outside the map, broken
  });

  it('levelling back to nothing leaves a flat map', () => {
    const m = flat();
    heightStroke(m, 'up', { radius: 200, amount: 100 }).to(800, 800);
    heightStroke(m, 'level', { radius: 400, hard: 1, level: 0 }).to(800, 800);
    expect(m.height).toBeUndefined();
  });

  it('smoothing turns a cliff into a slope, levelling makes a plateau', () => {
    const m = flat();
    heightStroke(m, 'up', { radius: 250, hard: 1, amount: 240 }).to(1500, 1000);
    const before = slopeAt(heightField(m), 1500 + 240, 1000);
    expect(slopeClass(before)).toBe(2);
    for (let n = 0; n < 6; n++) heightStroke(m, 'smooth', { radius: 500, hard: 1 }).to(1500, 1000);
    expect(slopeAt(heightField(m), 1500 + 240, 1000)).toBeLessThan(before / 2);
    const s = heightStroke(m, 'level', { radius: 300, hard: 1 }); s.to(2700, 300); s.to(1500, 1000); // from flat ground into the hill: everything on the way becomes 0
    expect(heightAt(heightField(m), 1500, 1000)).toBe(0);
  });

  it('a ramp joins two heights in a straight, gentle line', () => {
    const m = flat();
    heightStroke(m, 'up', { radius: 300, hard: 1, amount: 240 }).to(2400, 1000);
    expect(steepAlong(heightField(m), 1000, 1000, 2400, 1000)).toBe(2);
    expect(ramp(m, 1000, 1000, 2300, 1000, 200)).not.toBeNull();
    const f = heightField(m);
    expect(heightAt(f, 1650, 1000)).toBeCloseTo(120, -1);
    expect(steepAlong(f, 1000, 1000, 2300, 1000)).toBe(0);
    expect(240 / 1300).toBeLessThan(SLOPE.steep);
  });

  it('a building levels the ground under it', () => {
    const m = flat();
    heightStroke(m, 'up', { radius: 600, hard: 0, amount: 300 }).to(1500, 1000);
    const z = heightAt(heightField(m), 1700, 1000), box = { x: 1700, y: 1000, hw: 150, hh: 100 };
    expect(levelUnder(m, box)).not.toBeNull();
    const f = heightField(m);
    for (const [x, y] of [[1550, 900], [1850, 1100], [1700, 1000], [1600, 1050]]) expect(Math.abs(heightAt(f, x, y) - z)).toBeLessThanOrEqual(2);
    expect(levelUnder(flat(), box)).toBeNull(); // a flat map stays without heights
  });

  it('a hill hides what lies behind it, not what stands on it', () => {
    const m = flat();
    heightStroke(m, 'up', { radius: 300, hard: 0.6, amount: 200 }).to(1500, 1000);
    const f = heightField(m), eye = 60, body = 30;
    expect(ridge(f, 500, 1000, eye, 2500, 1000, body)).toBe(true); // across the hill
    expect(ridge(f, 500, 300, eye, 2500, 300, body)).toBe(false); // past it
    expect(ridge(f, 500, 1000, eye, 1500, 1000, 200 + body)).toBe(false); // up to the man on the top
    expect(ridge(f, 1500, 1000, 200 + eye, 2500, 1000, body)).toBe(false); // and down from there
    expect(ridge(f, 500, 1000, 600, 2500, 1000, body)).toBe(false); // from high above (a roof, a helicopter)
  });

  it('high ground: more range and sight downhill, capped, never less uphill', () => {
    expect(highRange(0)).toBe(1); expect(highRange(-500)).toBe(1);
    expect(highRange(10 * 34)).toBeCloseTo(1.1, 6); expect(highRange(40 * 34)).toBeCloseTo(1.15, 6);
    expect(highSight(10 * 34)).toBeCloseTo(1.2, 6); expect(highSight(40 * 34)).toBeCloseTo(1.3, 6); expect(highSight(-80)).toBe(1);
    expect(HP).toBe(50);
  });
});
