import { describe, it, expect } from 'vitest';
import { roomAt, roomWind, STOREY } from '../public/rooms.js';
import { MAP, setScenery } from '../public/map-theme.js';

// The rooms behind the panes of the houses "2050" (V727): what a pane tells its shader has to survive the way through one number and a 32-bit float.
describe('rooms behind the panes', () => {
  it('gives back place, width, height, open ends, light and kind of room', () => {
    for (const w of [18, 120, 433]) for (const x of [0, w / 2, w]) for (const z of [2, 77.5, 640]) for (const left of [false, true]) for (const right of [false, true]) for (const lit of [0, 1, 2]) for (const room of [0, 19, 20, 21]) {
      const p = roomAt(x, w, z, { left, right, lit, room }); expect(p).toBeLessThan(-1e6); // world-kit.js tells it from wind and leaves by this
      const [a, b] = roomWind(p).map(Math.fround), code = Math.floor(b / 1000) - 1, W = Math.floor(a / 1024);
      expect(W).toBe(Math.round(w + (left ? 0 : 12) + (right ? 0 : 12)));
      expect(a - W * 1024).toBeCloseTo(x + (left ? 0 : 12), 0); expect(b % 1000).toBeCloseTo(z - 2, 0);
      expect([code % 2 === 1, Math.floor(code / 2) % 2 === 1, Math.floor((code % 12) / 4), Math.floor(code / 12)]).toEqual([left, right, lit, room]);
    }
  });
  it('has storeys as tall as the houses', () => { setScenery('2050'); expect(STOREY).toBeCloseTo(58 * MAP.lift); setScenery('standard'); });
});
