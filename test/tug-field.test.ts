// The field of "Tauziehen" (public/tug-field-map.js, tug-field.js): what the picture reads out of the match, the baked dam break and the extra dressing of the map.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { FIELD, damPhase, dressMap, minePhase, trapX } from '../public/tug-field-map.js';
import { FLOOD, FRONT, WOOD } from '../public/tug-flood-data.js';
import { newMap } from '../public/map-data.js';
import { PAD, backdrop } from '../public/tug-look.js';
import { TUG, tugRules } from '../public/tug-cards.js';

const film = () => readFileSync(new URL('../public/tug-flood.png', import.meta.url));

describe('Tauziehen field', () => {
  it('draws a trap only when the rules know it', () => {
    expect(minePhase(undefined, 100)).toBe('none');
    expect(minePhase({ ready: 0 }, 100)).toBe('armed');
    expect(minePhase({ ready: 200 }, 100)).toBe('spent');
    expect(damPhase(undefined, 100).phase).toBe('none');
    expect(damPhase(null, 100).phase).toBe('shut');
    expect(damPhase({ at: 100 }, 160)).toEqual({ phase: 'flood', t: 1 });
    expect(damPhase({ at: 100 }, 100 + 60 * 60).phase).toBe('broken');
  });

  it('mirrors the traps and keeps their order towards the house', () => {
    const w = tugRules(true).w;
    expect(trapX(FIELD.dam.at, 1, w)).toBe(w - FIELD.dam.at);
    expect(FIELD.dam.at).toBeLessThan(tugRules(true).trench!.x[0]);
    expect(tugRules(true).trench!.x[0]).toBeLessThan(FIELD.mine.at);
  });

  it('has a film that fits its grid and stays small', () => {
    const png = film();
    expect(png.readUInt32BE(16)).toBe(FLOOD.cols * FLOOD.nx);
    expect(png.readUInt32BE(20)).toBe(Math.ceil(FLOOD.frames / FLOOD.cols) * FLOOD.ny);
    expect(png.length).toBeLessThan(260 * 1024);
    expect(FRONT).toHaveLength(FLOOD.frames);
    expect(FRONT.every((v, i) => !i || v >= FRONT[i - 1])).toBe(true);
    expect(FRONT[FRONT.length - 1]).toBeGreaterThan(1300);
    expect(WOOD.every((path) => path.length === FLOOD.frames)).toBe(true);
  });

  it('adds life round the lane and leaves the lane and the reservoirs free', () => {
    const w = tugRules(true).w, ch = TUG.ch, map = newMap(w + 2 * PAD.x, PAD.top + ch + PAD.bottom);
    map.items = backdrop(w, ch, tugRules(true).trench, false).map(([a, x, y, r]: any) => ({ a, x: x + PAD.x, y: y + PAD.top, r, s: 1 }));
    const before = map.items.length;
    dressMap(map, w, ch, PAD, false);
    expect(map.items.length).toBeGreaterThan(before + 150);
    expect(map.items.filter((i: any) => i.s > 4000 && i.y > PAD.top && i.y < PAD.top + ch)).toEqual([]);
    for (const t of [0, 1]) {
      const dam = trapX(FIELD.dam.at, t, w);
      expect(map.items.filter((i: any) => Math.abs(i.x - PAD.x - dam) < 330 && i.y - PAD.top > -720 && i.y - PAD.top < -20)).toEqual([]);
    }
    expect(Object.keys(map.ground ?? {}).length).toBeGreaterThan(10);
  });
});
