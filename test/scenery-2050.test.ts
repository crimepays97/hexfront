import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { ASSETS } from '../public/map-assets.js';
import { MAP, SCENERY, setScenery, setMap, wallTop, roofLift, unitGrow, is2050, isFlat } from '../public/map-theme.js';

// The scenery style "2050" (Bene, 28.12.2026): houses, scenery, ground and sizes look different, nothing of the rules does.
const src = (f: string) => readFileSync(`public/${f}`, 'utf8').replace(/\r/g, '');
afterEach(() => { setScenery('standard'); setMap('desert'); });

describe('scenery style 2050', () => {
  it('is a choice, and the way back works in the middle of a match', () => {
    expect([SCENERY.id, MAP.id]).toEqual(['standard', 'desert']);
    setScenery('2050');
    expect(is2050()).toBe(true);
    setMap('desert'); // game.js says so with every picture
    expect(is2050()).toBe(true);
    setScenery('standard');
    expect(MAP.id).toBe('desert');
    setScenery('nonsense');
    expect(SCENERY.id).toBe('standard');
  });

  it.each(['standard', '2050', 'flat'])('%s gives a man a believable size next to a house, and leaves what lies on the grid alone', (style) => {
    setScenery(style);
    const man = 53 * unitGrow('sol'), storey = (wallTop({ fl: 2 }) - wallTop({ fl: 1 })); // 53 kit units: the drawn height of a soldier
    expect(storey / man).toBeGreaterThan(1.55); // 1.83 m in a storey of about 3 m
    expect(storey / man).toBeLessThan(1.9);
    for (const t of ['bag', 'wire', 'hes', 'bun', 'wrb', 'tun']) expect(unitGrow(t)).toBe(1);
    expect(wallTop({ fl: 3 }) * 1.15).toBeCloseTo(roofLift(1.15 * (2 + 3 * 58 + 1.5)) - 1.5 * 1.15); // what stands on a roof stands on the drawn roof
  });

  it('draws every piece of scenery of the maps anew', async () => { // props-2050.js needs three.js and cannot be loaded here: its rows are read
    const rows = new Set([...src('props-2050.js').matchAll(/([a-zA-Z]+)(?:: (?:\(k|DRAW2050)|\(k, r\) \{)/g)].map((m) => m[1]));
    const used = new Set<string>();
    for (const f of readdirSync('public/maps')) for (const map of Object.values(await import(`../public/maps/${f}`)) as any[]) for (const i of map?.items ?? []) if (ASSETS[i.a] && ASSETS[i.a].col !== 'house') used.add(i.a);
    expect(used.size).toBeGreaterThan(30);
    const own = ['bigMast', 'fence', 'waterfall']; // drawn in their own detail already, like every piece of Vostokgorod (east…: the copy of that map for the editor)
    expect([...used].filter((id) => !rows.has(id) && !own.includes(id) && !/^east[A-Z]/.test(id))).toEqual([]);
  });

  it('Flat White has the sizes of the standard style, and the flags of the players keep their colours', () => {
    const sizes = () => [wallTop({ fl: 1 }), wallTop({ fl: 3 }), unitGrow('sol'), unitGrow('kol')], std = sizes();
    setScenery('flat');
    expect([isFlat(), is2050()]).toEqual([true, false]);
    expect(sizes()).toEqual(std);
    setMap('desert');
    expect(isFlat()).toBe(true);
    expect(src('flat-view.js')).toMatch(/d\.flag \|\|/);
    expect(src('models3d.js')).toMatch(/mesh\.userData\.flag = true/);
    expect(src('city3d.js')).toMatch(/m\.userData\.flag = /);
    setScenery('standard');
    expect(isFlat()).toBe(false);
  });

  it('is unknown to the rules, and is never sent', () => {
    for (const f of ['sim.js', 'rt.js', 'city.js', 'houses.js', 'house-up.js', 'deco.js']) expect(src(f)).not.toMatch(/2050|setScenery|unitGrow/);
    expect(readFileSync('src/game-room.ts', 'utf8')).not.toMatch(/setScenery|wf_scenery/);
  });
});
