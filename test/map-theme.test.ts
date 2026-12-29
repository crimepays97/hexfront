import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { MAP, MAP_THEMES, themeOf, setMap, wallTop, roofLift } from '../public/map-theme.js';

// The surroundings of the field (Bene, 23.12.2026): a theme is looks only, and the game picks one at random from all that are not off.
const first = MAP.id;
afterAll(() => setMap(first));

describe('map themes', () => {
  it('picks every theme that is on, about equally often, and the same one for the same seed (both players see the same map)', () => {
    const open = MAP_THEMES.filter((t) => !t.off);
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 4000; seed++) {
      const id = themeOf(seed * 2654435761);
      expect(themeOf(seed * 2654435761)).toBe(id);
      count[id] = (count[id] ?? 0) + 1;
    }
    expect(Object.keys(count).sort()).toEqual(open.map((t) => t.id).sort());
    for (const n of Object.values(count)) expect(n).toBeGreaterThan((4000 / open.length) * 0.85);
  });

  it('leaves the green town out of the pick for now (Bene, V667), but can still draw it', () => {
    expect(MAP_THEMES.find((t) => t.id === 'terra')?.off).toBe(true);
    for (let seed = 1; seed <= 500; seed++) expect(themeOf(seed)).toBe('desert');
  });

  it.each(['desert', 'terra'])('draws the houses of %s taller than the rules count them', (id) => { // the desert since V726 (Bene, 29.12.2026: the sizes of 2050 for the old style as well)
    setMap(id);
    expect(wallTop({ fl: 3 })).toBeGreaterThan(2 + 3 * 58);
    expect(roofLift(100)).toBeGreaterThan(100);
    expect(roofLift(0)).toBe(0); // on the ground nothing changes
  });

  it('keeps the pieces between the houses where they are: the simulation counts them', () => { // city3d.js needs three.js and cannot be loaded here
    const src = readFileSync('public/city3d.js', 'utf8').replace(/\r/g, '');
    for (const name of ['function ground(', 'export function decoLayout(']) {
      const at = src.indexOf(name), body = src.slice(at, src.indexOf('\n}', at));
      expect(at).toBeGreaterThan(0);
      expect(body).not.toMatch(/\bMAP\b|TERRA|terra/);
    }
  });

  it('is unknown to the rules', () => {
    for (const f of ['sim.js', 'rt.js', 'city.js', 'houses.js', 'house-up.js']) expect(readFileSync(`public/${f}`, 'utf8')).not.toContain('map-theme');
  });
});
