// Bene's three signals (31.12.2026): the start of a research (the ones you have to decide for have their own), and taking the GNSS licence.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
// @ts-ignore
import { radioFor, SIGNALS, trim } from '../public/radio-sfx.js';
// @ts-ignore
import { beeps, pitchOf } from '../public/tally-sfx.js';
// @ts-ignore
import { nodesOf, nodeOf } from '../public/research-tree.js';

describe('radio signals', () => {
  it('a research with a fork gets the radio signal, every lower research the short hit; unlocking a tier or a level keeps the old sound', () => {
    expect(radioFor({ type: 'research', key: 'x' }, true)).toBe('forkgo');
    expect(radioFor({ type: 'research', key: 'x' }, false)).toBe('resgo');
    expect(radioFor({ type: 'tierup' }, false)).toBeNull();
    expect(radioFor({ type: 'lvup', key: 'ak' }, false)).toBeNull();
  });
  it('GNSS: one signal for taking the licence, another for cancelling or losing it', () => {
    expect(radioFor({ type: 'gnss', on: true }, false)).toBe('gnssgo');
    expect(radioFor({ type: 'gnss', on: false }, false)).toBe('gnssoff');
    expect(readFileSync('public/game.js', 'utf8')).toMatch(/e\.k==='gnssOff'\)\{if\(isMine\(e\)&&SEAT!==null\)\{msg\('gnssOff'\);if\(!SESS\.replaying\)uiSnd\('gnssoff'\)/); // lost for lack of money: the event of the rules
    expect(radioFor({ type: 'build', key: 'sat' }, false)).toBeNull();
  });
  it('every faction has researches to decide between, and they come in pairs', () => {
    for (const f of ['aegis', 'cartel', 'krasny', 'freedom']) {
      const forks = nodesOf(f).filter((n: any) => n.fork);
      expect(forks.length, f).toBeGreaterThan(0);
      for (const n of forks) expect(forks.filter((o: any) => o.fork === n.fork).length, f + ' ' + n.k).toBe(2);
      expect(nodeOf(forks[0].k, f).fork).toBeTruthy();
    }
  });
  it('the recordings are there and game.js plays them', () => {
    for (const f of ['radio-fork.mp3', 'radio-gnss.mp3', 'research-start.mp3', 'card-hover.mp3', 'gnss-off.mp3']) expect(existsSync('public/audio/' + f), f).toBe(true);
    const g = readFileSync('public/game.js', 'utf8');
    expect(g).toContain("radioFor(a,");
    expect(g).toContain('SIGNALS[k]');
    expect(g).toContain("uiSnd(c.matches('.hb-u[data-card]')&&UNIT_CARDS[c.dataset.card]?'cardhover':'hover')"); // the soft click over a unit card
    expect(/const SIGNALS\b|const RADIO=document/.test(g)).toBe(true); // game.js has its own RADIO (the music panel): the import must not take that name
    expect(g).not.toMatch(/import\{[^}]*\bRADIO\b[^}]*\}from'\.\/radio-sfx\.js'/);
    expect(Object.keys(SIGNALS).sort()).toEqual(['forkgo', 'gnssgo', 'gnssoff', 'resgo']);
  });
  it('a recording starts where it sounds and is brought to one loudness', () => {
    const d = new Float32Array(4410); for (let i = 1323; i < 2000; i++) d[i] = 0.2 * Math.sin(i / 3); // 30 ms of silence, then a tone that peaks at 0.2
    const [lead, norm] = trim(d, 44100);
    expect(lead).toBeGreaterThan(0.02); expect(lead).toBeLessThan(0.031);
    expect(norm).toBeCloseTo(3, 1);
    expect(trim(new Float32Array(100), 44100)).toEqual([0, 1]); // silence: nothing to cut, nothing to raise
  });
  it('the counting of the briefing: every beep of the recording is found, a higher value sounds higher', () => {
    const rate = 44100, d = new Float32Array(rate / 2), at = [0.03, 0.11, 0.18, 0.24, 0.31, 0.39, 0.45];
    for (const a of at) for (let i = Math.round(a * rate); i < Math.round((a + 0.03) * rate); i++) d[i] = 0.3 * Math.sin(i / 4);
    const c = beeps(d, rate);
    expect(c.length).toBe(7);
    c.forEach(([s, len]: number[], i: number) => { expect(Math.abs(s - at[i])).toBeLessThan(0.01); expect(len).toBeGreaterThan(0.03); expect(len).toBeLessThan(0.06); });
    expect(beeps(new Float32Array(1000), rate)).toEqual([]);
    expect(pitchOf(0.5)).toBe(1); expect(pitchOf(0.8)).toBeGreaterThan(1); expect(pitchOf(1)).toBeGreaterThan(pitchOf(0.8));
    expect(existsSync('public/audio/tally-count.mp3')).toBe(true); for (const f of ['bonus', 'reveal', 'through', 'boom']) expect(existsSync(`public/audio/tally-${f}.mp3`), f).toBe(true);
    expect(readFileSync('public/game.js', 'utf8')).toContain("if(tallySignal(AC,o,kind)){}");
  });
});
