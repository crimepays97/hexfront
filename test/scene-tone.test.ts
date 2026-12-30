import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { SCENERY, STYLES, setScenery, setMap } from '../public/map-theme.js';
import { PLAIN, SAND, calm, gain, groundTone, toneShape } from '../public/scene-tone.js';
import { M } from '../public/world-mats.js';

// The colours of the desert town in the style "Standard" (Bene, 30.12.2026): calmer houses, light sand. Looks only, and only in this style.
afterEach(() => { setScenery('standard'); setMap('desert'); });
const CLAY = [0.39, 0.19, 0.08], lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

describe('colours of the desert town', () => {
  it('are those of the standard style; every other style is left alone', () => {
    expect(groundTone()).toEqual(SAND);
    for (const id of STYLES.filter((s: string) => s !== 'standard')) { setScenery(id); expect(groundTone()).toEqual(PLAIN); expect(toneShape([...CLAY], [M.sand])).toEqual(CLAY); }
  });
  it('a saved choice of the two trials falls back to the standard style', () => {
    for (const id of ['calm', 'sand']) { setScenery(id); expect(SCENERY.id).toBe('standard'); }
  });
  it('a clay wall gets lighter and less colourful, a dark opening stays dark', () => {
    const c = calm(...(CLAY as [number, number, number])), spread = (q: number[]) => (Math.max(...q) - Math.min(...q)) / Math.max(...q);
    expect(lum(c)).toBeGreaterThan(lum(CLAY) * 1.2); expect(spread(c)).toBeLessThan(spread(CLAY));
    expect(lum(calm(0.02, 0.015, 0.01))).toBeCloseTo(lum([0.02, 0.015, 0.01]), 4);
    expect(toneShape([...CLAY], [M.plaster])).toEqual(c);
  });
  it('sand keeps its grain: what is lighter stays lighter, in the script and in the shader alike', () => {
    for (const c of [0, 1, 2]) for (let v = 0.02; v < 1; v += 0.02) expect(gain(v + 0.02, c, SAND[c])).toBeGreaterThan(gain(v, c, SAND[c]));
    const ref = (f: string, re: RegExp) => re.exec(readFileSync(`public/${f}`, 'utf8'))![1];
    expect(ref('desert3d.js', /rgb \/ vec3\(([^)]*)\)/)).toBe(ref('scene-tone.js', /REF = \[([^\]]*)\]/));
  });
});
