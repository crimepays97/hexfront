// The hopping arrow over the player's own units (public/own-arrow.js, Bene 30.12.2026).
import { describe, it, expect } from 'vitest';
import { ARROW, arrowOk, arrowSize, drawOwnArrows, hopOf } from '../public/own-arrow.js';

const ctx = () => { const tips: number[][] = []; let first = true; return { tips, save() {}, restore() {}, beginPath() { first = true; }, moveTo(x: number, y: number) { if (first) tips.push([x, y]); first = false; }, lineTo() {}, closePath() {}, stroke() {}, fill() {} } as any; };
const man = (o: any = {}) => ({ id: 1, t: 'sol', team: 0, x: 0, y: 0, ...o });

describe('the arrow over my own units', () => {
  it('only what is mine, alive, on the field and moves', () => {
    expect(arrowOk(man(), 0)).toBe(true);
    expect(arrowOk(man({ team: 1 }), 0)).toBe(false);
    expect(arrowOk(man({ team: 0, own: 2 }), 0), 'the partner in a match of four').toBe(false);
    for (const o of [{ dead: true }, { home: true }, { ghost: true }]) expect(arrowOk(man(o), 0), JSON.stringify(o)).toBe(false);
    for (const t of ['mgx', 'wire', 'tun']) expect(arrowOk(man({ t }), 0), t).toBe(false);
    expect(arrowOk(man({ t: 'kol' }), 0)).toBe(true);
  });
  it('hops between 0 and 1, comes down to the head, and two units are out of step', () => {
    let lo = 1, hi = 0; for (let t = 0; t < 3; t += 0.01) { const v = hopOf(t, 5); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    expect(lo).toBeLessThan(0.05); expect(hi).toBeGreaterThan(0.95);
    expect(Math.abs(hopOf(0.3, 1) - hopOf(0.3, 2))).toBeGreaterThan(0.05);
    expect(hopOf(0.2, 7)).toBeCloseTo(hopOf(0.2 + 1 / ARROW.hops, 7), 6); // the same again one hop later
  });
  it('stands over the head, higher over a strategy symbol, never below the point it is given, and stays small', () => {
    expect(arrowSize(0.2)).toBe(ARROW.min); expect(arrowSize(50)).toBe(ARROW.max);
    const o = { me: 0, z: 3, at: () => [100, 200], color: '#3af', dark: false, w: 800, h: 600 };
    for (let t = 0; t < 2; t += 0.07) { const a = ctx(), b = ctx(); expect(drawOwnArrows(a, [man(), man({ id: 2, team: 1 })], { ...o, t })).toBe(1); drawOwnArrows(b, [man()], { ...o, t, above: () => 12 }); expect(a.tips[0][0]).toBe(100); expect(a.tips[0][1]).toBeLessThanOrEqual(197); expect(b.tips[0][1]).toBeCloseTo(a.tips[0][1] - 12, 6); }
    expect(drawOwnArrows(ctx(), [man()], { ...o, at: () => [-500, 200], t: 0 }), 'off the screen').toBe(0);
  });
});
