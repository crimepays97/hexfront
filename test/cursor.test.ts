import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error plain js
import { cur, CURSORS, cursorUrl } from '../public/cursor.js';

it('every cursor word of the style sheets has its drawing (cursor.js), except for the text bar', () => {
  const words = new Set<string>(); for (const f of readdirSync('public')) if (f.endsWith('.css')) for (const m of readFileSync('public/' + f, 'utf8').matchAll(/cursor:\s*([a-z-]+)/g)) words.add(m[1]);
  const open = [...words].filter((w) => !CURSORS[w] && !['text', 'inherit', 'auto', 'none', 'var'].includes(w)); expect(open).toEqual([]);
});
it('the word stays as the fallback and the point that clicks lies in the drawing', () => {
  for (const n of Object.keys(CURSORS)) { const [, x, y] = CURSORS[n]; expect(x >= 0 && x < 32 && y >= 0 && y < 32).toBe(true); expect(cursorUrl(n).endsWith(`,${n}`)).toBe(true); expect(cur(n)).toBe(`var(--cur-${n},${n})`); }
  expect(cur('')).toBe('');
});
