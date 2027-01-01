import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module without types
import { dressEditor, isPc } from '../public/map-editor-look.js';
import { readFileSync } from 'node:fs';

describe('map editor in the look of the new Classic', () => {
  it('leaves the page alone away from a PC (no matchMedia, or a phone)', () => {
    expect(isPc()).toBe(false);
    const el = { classList: { add: () => { throw new Error('touched'); } } };
    expect(dressEditor(el, {})).toBe(false);
  });
  it('catches no map clicks: the wrappers let the pointer through, their boxes do not', () => {
    const css = readFileSync('public/map-editor.css', 'utf8');
    for (const wrap of ['me-side', 'me-p']) {
      expect(css).toMatch(new RegExp(`#mapedit\\.cu \\.${wrap}\\{[^}]*pointer-events:none`));
      expect(css).toMatch(new RegExp(`#mapedit\\.cu \\.${wrap}>\\*\\{pointer-events:auto`));
    }
    expect(css).toMatch(/#mapedit\.cu :is\(\.me-card,\.me-o\)\{[^}]*overflow-y:auto/);
  });
});
