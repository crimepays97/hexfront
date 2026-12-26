import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { SHOW_FILES, showOrder } from '../public/menu-show.js';

describe('menu slideshow', () => {
  it('has at least ten scenes per faction and every file exists', () => {
    expect(SHOW_FILES.length).toBe(64);
    for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) expect(SHOW_FILES.filter((s) => s.includes(f)).length).toBeGreaterThanOrEqual(10);
    for (const f of SHOW_FILES) expect(existsSync('public' + f), f).toBe(true);
    expect(readdirSync('public/img/show').length).toBe(SHOW_FILES.length); // no file that is never shown
  });
  const fac = (s: string) => s.split('/').pop()!.replace(/\d.*/, '');
  it('shows every picture once and never the same faction twice in a row', () => {
    for (let n = 0; n < 300; n++) { // the counts differ, so many draws
      const o = showOrder();
      expect(new Set(o).size).toBe(64);
      for (let i = 0; i < 63; i++) expect(fac(o[i])).not.toBe(fac(o[i + 1]));
    }
  });
  it('is random: any picture can come first, about equally often', () => {
    const N = 64 * 200, first = new Map<string, number>();
    for (let n = 0; n < N; n++) { const f = showOrder()[0]; first.set(f, (first.get(f) || 0) + 1); }
    expect(first.size).toBe(64);
    for (const [f, k] of first) { expect(k, f).toBeGreaterThan(110); expect(k, f).toBeLessThan(290); } // 200 expected, more than six standard deviations of room
  });
  it('does not start a new round with the faction shown last', () => {
    for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) for (let n = 0; n < 200; n++) {
      const o = showOrder(Math.random, f);
      expect(fac(o[0])).not.toBe(f);
      expect(new Set(o).size).toBe(64);
      for (let i = 0; i < 63; i++) expect(fac(o[i])).not.toBe(fac(o[i + 1]));
    }
  });
});
