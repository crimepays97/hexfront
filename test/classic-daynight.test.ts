import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module without types
import { applyNight, styleOf } from '../public/classic-daynight.js';
import { readFileSync } from 'node:fs';

const body = (...on: string[]) => {
  const set = new Set(on);
  return { set, classList: { contains: (c: string) => set.has(c), toggle: (c: string, v: boolean) => { if (v) set.add(c); else set.delete(c); } } };
};

describe('surface light or dark', () => {
  it('has two values: light only when chosen, an old "auto" or no choice is dark', () => {
    expect([null, 'auto', 'dark', 'light'].map(styleOf)).toEqual(['dark', 'dark', 'dark', 'light']);
    expect(readFileSync('public/tablet-system.js', 'utf8')).not.toContain('value="auto"');
  });
  it('holds on the page and in the map editor, and leaves other surfaces alone', () => {
    const at = (mode: string, ...on: string[]) => { const b = body(...on); applyNight(b, mode); return b.set.has('cu-night'); };
    expect([at('dark', 'cu'), at('light', 'cu'), at('light', 'cu', 'cu-night'), at('dark')]).toEqual([true, false, false, false]);
    expect(readFileSync('public/map-editor.js', 'utf8')).toContain('applyNight(el, UI_STYLE.mode)');
  });
});
