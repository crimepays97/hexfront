import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module without types
import { skin, setSkin, SKINS } from '../public/skin.js';
// @ts-ignore
import { effUi, DESERT_UI, uiShift } from '../public/colors.js';

describe('skin: only the desert is left', () => {
  it('is the desert and cannot be changed', () => {
    expect(skin()).toBe('desert');
    expect(SKINS).toEqual(['desert']);
    setSkin('holo', false);
    expect(skin()).toBe('desert');
  });
  it('the desert replaces the chosen UI colour by sand gold', () => {
    expect(effUi()).toBe(DESERT_UI);
    expect(uiShift(effUi()).dh).not.toBe(0);
  });
});
