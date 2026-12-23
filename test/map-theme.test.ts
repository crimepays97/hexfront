import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { MAP, MAP_THEMES, themeOf, setMap, wallTop, roofLift } from '../public/map-theme.js';

// The surroundings of the field (Bene, 23.12.2026): a theme is looks only, and the game picks one at random from all there are.
const first = MAP.id;
afterAll(() => setMap(first));

describe('map themes', () => {
  it('picks every theme, about equally often, and the same one for the same seed (both players see the same map)', () => {
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 4000; seed++) {
      const id = themeOf(seed * 2654435761);
      expect(themeOf(seed * 2654435761)).toBe(id);
      count[id] = (count[id] ?? 0) + 1;
    }
    expect(Object.keys(count).sort()).toEqual(MAP_THEMES.map((t) => t.id).sort());
    for (const n of Object.values(count)) expect(n).toBeGreaterThan((4000 / MAP_THEMES.length) * 0.85);
  });

  it('draws the desert as it was and the green town taller', () => {
    setMap('desert');
    expect([wallTop({ fl: 3 }), roofLift(100)]).toEqual([2 + 3 * 58, 100]);
    setMap('terra');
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
