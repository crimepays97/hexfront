import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module without types
import { NIGHT_AT, applyNight, applyOutside } from '../public/classic-daynight.js';
import { readFileSync } from 'node:fs';

const body = (...on: string[]) => {
  const set = new Set(on);
  return { set, classList: { contains: (c: string) => set.has(c), toggle: (c: string, v: boolean) => { if (v) set.add(c); else set.delete(c); } } };
};
// the night share of day-cycle.js (three.js is not installed for tests, so the line is checked in the source)
const share = (h: number) => Math.min(1, Math.max(0, (h - 20.2) / 1.6));
const nightAt = (h: number) => { const b = body('cu'); applyNight(b, share(h)); return b.set.has('cu-night'); };

describe('classic surface follows the day of the map', () => {
  it('uses the night share of the map', () => {
    expect(readFileSync('public/day-cycle.js', 'utf8')).toContain('Math.min(1, Math.max(0, (h - 20.2) / 1.6))');
  });
  it('is light all day and turns once in the evening', () => {
    const states = Array.from({ length: 181 }, (_, i) => nightAt(6 + i / 10));
    expect(states.filter((s, i) => i && s !== states[i - 1]).length).toBe(1);
    expect(nightAt(6)).toBe(false);
    expect(nightAt(20.4)).toBe(false);
    expect(nightAt(20.7)).toBe(true);
    expect(nightAt(24)).toBe(true);
  });
  it('keeps the chosen light or dark at every hour', () => {
    const at = (mode: string, night: number) => { const b = body('cu'); applyNight(b, night, mode); return b.set.has('cu-night'); };
    expect([at('auto', 0), at('auto', 1)]).toEqual([false, true]);
    expect([at('light', 0), at('light', 1)]).toEqual([false, false]);
    expect([at('dark', 0), at('dark', 1)]).toEqual([true, true]);
    const other = body();
    applyNight(other, 1, 'dark');
    expect(other.set.has('cu-night')).toBe(false);
  });
  it('is dark outside a match unless light is chosen', () => {
    const at = (mode?: string) => { const b = body('cu'); applyOutside(b, mode); return b.set.has('cu-night'); };
    expect([at(), at('auto'), at('dark'), at('light')]).toEqual([true, true, true, false]);
    expect(readFileSync('public/map-editor.js', 'utf8')).toContain('applyOutside(el, UI_STYLE.mode)');
  });
  it('leaves other surfaces alone and takes the night off again', () => {
    const other = body();
    applyNight(other, 1);
    expect(other.set.has('cu-night')).toBe(false);
    const b = body('cu', 'cu-night');
    applyNight(b, NIGHT_AT - 0.01);
    expect(b.set.has('cu-night')).toBe(false);
  });
});
