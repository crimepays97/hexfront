import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';

// winmgr.js is plain DOM code: a small stand-in for the browser is enough for the memory and the limits
const mem: Record<string, string> = {};
let W: any;
const mk = () => {
  const vars: Record<string, string> = {};
  return { style: { translate: '', scale: '', transformOrigin: '', setProperty: (k: string, v: string) => { vars[k] = v; } }, vars, isConnected: false, hidden: false, offsetWidth: 100, addEventListener() {} } as any;
};
const KEY = 'hf-ui-layout-v1';

describe('UI elements bigger or smaller (Bene 22.12.2026)', () => {
  beforeAll(async () => {
    mem[KEY] = JSON.stringify({ old: [10, 20], big: [0, 0, 9], money: [5, 6, 1.4], broken: [0, 0, 'x'] });
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; } });
    vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('dispatchEvent', () => true);
    vi.stubGlobal('innerWidth', 1600); vi.stubGlobal('innerHeight', 900);
    W = await import('../public/winmgr.js' as string);
  });
  it('keeps the size within the limits and survives nonsense', () => {
    expect(W.clampSize(9)).toBe(W.SIZE_MAX); expect(W.clampSize(0.01)).toBe(W.SIZE_MIN);
    for (const x of [undefined, NaN, 'x', null]) expect(W.clampSize(x)).toBe(1);
  });
  it('reads old entries without a size and restores saved sizes', () => {
    const a = mk(), b = mk(), c = mk(), d = mk(), hud = { hud: true, ox: 0, oy: 1 };
    W.sizable(a, hud, 'old'); expect([a.vars['--ux'], a.vars['--uy'], a.vars['--us']]).toEqual(['10px', '20px', '1']);
    W.sizable(b, hud, 'money'); expect(b.vars['--us']).toBe('1.4'); expect(W.sizeOf('money')).toBe(1.4);
    W.sizable(c, hud, 'big'); expect(c.vars['--us']).toBe(String(W.SIZE_MAX));
    W.sizable(d, hud, 'broken'); expect(d.vars['--us']).toBe('1');
  });
  it('a pinned window takes over size and place', () => {
    const win = mk(), pin = mk();
    W.sizable(win, { ox: 1, oy: 1 }, 'money'); W.sizable(pin, { ox: 1, oy: 1 }, 'pin:oil'); W.copyPos('money', pin, 'pin:oil');
    expect(pin.style.scale).toBe('1.4'); expect(pin.style.translate).toBe('5px 6px');
    expect(JSON.parse(mem[KEY])['pin:oil']).toEqual([5, 6, 1.4]);
  });
  it('reset puts place and size back and empties the memory', () => {
    const m = mk(); W.sizable(m, { hud: true, ox: 0, oy: 1 }, 'money');
    W.resetLayout();
    expect([m.vars['--ux'], m.vars['--us']]).toEqual(['0px', '1']); expect(mem[KEY]).toBe('{}'); expect(W.isMoved()).toBe(false);
  });
  it('every agreed panel is wired', () => {
    const src = (f: string) => readFileSync('public/' + f, 'utf8'), g = src('game.js');
    for (const s of ["'u2:bars'", 'winSize(YP,', 'winSize(el,', 'winSize(RTREE.firstChild,']) expect(g).toContain(s);
    expect(src('console.js')).toContain('sizable(c,'); expect(src('minimap.js')).toContain("'u2:mini'"); expect(src('tactic-bar.js')).toContain("'u2:tmbar'");
  });
});
