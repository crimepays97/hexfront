import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { SHOW_FILES, showOrder } from '../public/menu-show.js';

describe('menu slideshow', () => {
  it('has five scenes per faction and every file exists', () => {
    expect(SHOW_FILES.length).toBe(20);
    for (const f of SHOW_FILES) expect(existsSync('public' + f), f).toBe(true);
  });
  it('shows every picture once and alternates factions', () => {
    const o = showOrder();
    expect(new Set(o).size).toBe(20);
    for (let i = 0; i < 16; i++) expect(o[i].split('/').pop()!.replace(/\d.*/, '')).not.toBe(o[i + 1].split('/').pop()!.replace(/\d.*/, ''));
  });
});
