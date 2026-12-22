import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { SHOW_FILES, showOrder } from '../public/menu-show.js';

describe('menu slideshow', () => {
  it('has at least ten scenes per faction and every file exists', () => {
    expect(SHOW_FILES.length).toBe(43);
    for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) expect(SHOW_FILES.filter((s) => s.includes(f)).length).toBeGreaterThanOrEqual(10);
    for (const f of SHOW_FILES) expect(existsSync('public' + f), f).toBe(true);
  });
  it('shows every picture once and alternates factions', () => {
    const fac = (s: string) => s.split('/').pop()!.replace(/\d.*/, '');
    for (let n = 0; n < 300; n++) { // the counts differ, so many draws
      const o = showOrder();
      expect(new Set(o).size).toBe(43);
      for (let i = 0; i < 42; i++) expect(fac(o[i])).not.toBe(fac(o[i + 1]));
    }
  });
});
