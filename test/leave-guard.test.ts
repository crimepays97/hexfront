// leave-guard.js: the question before the page goes while a match runs, and Ctrl+W in an own full screen.
import { describe, expect, it } from 'vitest';
// @ts-ignore - plain browser module
import { beforeUnload, guardMatch, leaving, lockKeys, matchRunning } from '../public/leave-guard.js';

const ask = () => {
  const e = { asked: false, returnValue: undefined as unknown, preventDefault() { this.asked = true; } };
  beforeUnload(e);
  return e.asked;
};

describe('leave guard', () => {
  it('asks only while a match runs', () => {
    let on = false;
    const off = guardMatch(() => on);
    expect(ask()).toBe(false);
    on = true;
    expect(ask()).toBe(true);
    off();
    expect(ask()).toBe(false);
  });

  it('does not ask when the game leaves on its own', () => {
    const off = guardMatch(() => true);
    leaving();
    expect(matchRunning()).toBe(false);
    expect(ask()).toBe(false);
    leaving(false);
    expect(ask()).toBe(true);
    off();
  });

  it('keeps Ctrl+W only in full screen, and does nothing where the browser cannot', () => {
    const calls: unknown[] = [];
    const keyboard = { lock: async (keys: string[]) => { calls.push(keys); }, unlock: () => { calls.push('unlock'); } };
    lockKeys(true, keyboard);
    lockKeys(false, keyboard);
    expect(calls).toEqual([['KeyW'], 'unlock']);
    expect(() => lockKeys(true, undefined)).not.toThrow();
  });
});
