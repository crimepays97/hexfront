// Every fortification, building and strike card of the wiki has its action picture (public/img/wiki/build), for every faction
// and level it can be shown in (Bene 23.12.2026).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { FORT_CARDS } from '../public/rt-cards.js';
import { TACTICS } from '../public/rt.js';

const has = (name: string) => fs.existsSync(new URL(`../public/img/wiki/build/${name}.webp`, import.meta.url));
const FACS = ['aegis', 'cartel', 'krasny', 'freedom'];

describe('wiki pictures of fortifications, buildings and strikes', () => {
  it('emplacements: every faction, level 1 to 3', () => {
    for (const f of FACS) for (const k of ['mor', 'mg', 'pak', 'flak']) for (const lv of ['', '-2', '-3']) expect(has(`${k}-${f}${lv}`), `${k}-${f}${lv}`).toBe(true);
    for (const f of FACS) expect(has(`camp-${f}`), `camp-${f}`).toBe(true);
  });
  it('the worker card of the unit rows', () => {
    for (const f of ['aegis', 'krasny', 'freedom']) for (const d of ['wiki/card', 'card']) expect(fs.existsSync(new URL(`../public/img/${d}/worker-${f}.webp`, import.meta.url)), f).toBe(true); // one worker per faction (Bene 27.12.2026)
  });
  it('the other cards', () => {
    const rest = [...FORT_CARDS.filter((k: string) => !['mor', 'mg', 'pak', 'flak', 'camp'].includes(k)), ...TACTICS, 'bsv', 'bsv-aegis', 'bsv-krasny', 'bsv-freedom']; // the cars of the VIPs (vip.js)
    for (const k of rest) expect(has(k), k).toBe(true);
  });
});
