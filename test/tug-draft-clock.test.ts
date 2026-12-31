import { describe, expect, it } from 'vitest';
import { warnSecond } from '../public/tug-draft-ui.js';

describe('the warning of the draft clock', () => {
  it('counts the last three seconds of an open choice', () => {
    expect([10, 3.01, 3, 2.4, 1, 0.2, 0].map((s) => warnSecond(s, true))).toEqual([0, 0, 3, 3, 1, 1, 0]);
  });
  it('stays quiet once the card is chosen', () => {
    expect(warnSecond(2, false)).toBe(0);
  });
});
