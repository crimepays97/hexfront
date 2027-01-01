import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const src = (f: string) => readFileSync(`public/${f}`, 'utf8');

describe('window manager (Ben 19.12.2026)', () => {
  it('remembers where a window was dragged to', () => {
    const w = src('winmgr.js');
    expect(w).toContain('hf-ui-layout-v1');
    expect(w).toMatch(/export function draggable/);
  });
  it('only windows can be dragged; no grips for place and size, no reset button (Bene 01.01.2027)', () => {
    const g = src('game.js');
    for (const id of ["'ywin'", "'rtree'"]) expect(g).toContain(id);
    for (const f of ['winmgr.js', 'game.js', 'console.js', 'minimap.js', 'tactic-bar.js', 'gfx-menu.js', 'ui2.css']) expect(src(f), f).not.toMatch(/sizable|ui-grip|uiGrip|uiResetBtn|--us\b/);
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
