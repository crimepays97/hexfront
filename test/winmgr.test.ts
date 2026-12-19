import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = (f: string) => readFileSync(`public/${f}`, 'utf8');

describe('window manager (Ben 19.12.2026)', () => {
  it('stores shifts per id under one key and offers a reset', () => {
    const w = src('winmgr.js');
    expect(w).toContain('hf-ui-layout-v1');
    expect(w).toMatch(/export function resetLayout/);
    expect(w).toMatch(/export function draggable/);
  });
  it('every movable panel is wired', () => {
    const g = src('game.js');
    for (const id of ["'ywin'", "'rtree'", "id,'.hb-tick'"]) expect(g).toContain(id);
    expect(src('console.js')).toContain("draggable(c, 'console'");
  });
  it('reset button sits next to the graphics menu', () => {
    const m = src('gfx-menu.js');
    expect(m).toContain('uiResetBtn');
    expect(m).toContain('resetLayout');
  });
  it('console is no longer tilted', () => {
    expect(src('console.css')).not.toContain('perspective(');
    expect(src('hotbar.css')).not.toContain('perspective(');
  });
  it('head quarters card opens the research and comes first', () => {
    const y = src('yard.js');
    expect(y).toContain('data-hq');
    expect(y.indexOf('return hq + BUILDINGS')).toBeGreaterThan(0);
    expect(src('game.js')).toContain("closest('[data-hq]')");
  });
});
