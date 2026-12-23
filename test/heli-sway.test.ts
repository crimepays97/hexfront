import { describe, it, expect } from 'vitest';
import { heliSway, HELIS } from '../public/heli-sway.js';
import { UNITS } from '../public/sim.js';

const KEYS = ['side', 'fwd', 'up', 'yaw', 'roll', 'pitch'] as const;

describe('helicopter sway (looks only)', () => {
  it('covers every helicopter and no other aircraft', () => {
    const air = Object.entries(UNITS as Record<string, { air?: number }>).filter(([, d]) => d.air).map(([k]) => k);
    expect([...HELIS].sort()).toEqual(air.filter((k) => k !== 'bmb').sort());
  });

  it('never stands still, stays small and moves without jumps', () => {
    for (const speed of [0, 45, 130]) {
      let last = heliSway(0, 0.2, 0.7, speed), moved = 0;
      for (let i = 1; i <= 60 * 40; i++) {
        const w = heliSway(i / 60, 0.2, 0.7, speed);
        expect(Math.abs(w.side)).toBeLessThanOrEqual(24);
        expect(Math.abs(w.fwd)).toBeLessThanOrEqual(9);
        expect(Math.abs(w.up)).toBeLessThanOrEqual(4);
        for (const k of ['yaw', 'roll', 'pitch'] as const) expect(Math.abs(w[k])).toBeLessThan(0.25);
        expect(Math.abs(w.side - last.side)).toBeLessThan(1); // under one field unit a frame
        for (const k of ['yaw', 'roll', 'pitch'] as const) expect(Math.abs(w[k] - last[k])).toBeLessThan(0.01);
        moved += Math.abs(w.side - last.side);
        last = w;
      }
      expect(moved).toBeGreaterThan(200);
    }
  });

  it('is the same for the same unit and different between units', () => {
    expect(heliSway(12.3, 0.1, 0.9, 50)).toEqual(heliSway(12.3, 0.1, 0.9, 50));
    const a = heliSway(12.3, 0.1, 0.9, 50), b = heliSway(12.3, 0.6, 0.3, 50);
    expect(KEYS.some((k) => Math.abs(a[k] - b[k]) > 0.01)).toBe(true);
  });
});
