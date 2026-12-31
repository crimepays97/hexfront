import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHOTS } from '../public/tug-draft-ui.js';

describe('pictures of the card draft', () => {
  it('the lists name exactly the files that exist', () => {
    for (const dir of ['unit', 'strike'] as const) {
      const files = readdirSync(`public/img/tug/${dir}`).map((f) => f.replace(/\.webp$/, ''));
      expect([...SHOTS[dir]].sort()).toEqual(files.sort());
    }
  });
});
