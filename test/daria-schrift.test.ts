import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// DARIA-2 paints her words with a small font of her own (model-daria.js, which needs three.js and cannot be loaded here).
// A letter that is missing there does not stay blank: building the vehicle throws (V668, 'TF-07' became 'TM-07').
describe('the stencils of DARIA-2', () => {
  it('has every letter it paints', () => {
    const src = readFileSync('public/model-daria.js', 'utf8');
    const font = src.slice(src.indexOf('const FONT ='), src.indexOf('\n', src.indexOf('const FONT =')));
    const known = new Set([...font.matchAll(/(?:'([^'])'|\b([A-Z0-9])):\s*\[/g)].map((m) => m[1] ?? m[2]));
    const words = [...src.matchAll(/stencil\(\w+, '([^']+)'/g)].map((m) => m[1]);
    expect(words.length).toBeGreaterThan(1);
    for (const w of words) for (const c of w) expect(known, `'${c}' of ${w}`).toContain(c);
  });
});
