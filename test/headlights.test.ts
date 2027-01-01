import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// lampsAt is pure, but headlights.js imports three.js and the models: read the function out of the file instead of loading the module
const src = readFileSync(new URL('../public/headlights.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('export function lampsAt'), src.indexOf('function poolTex'));
const lampsAt = new Function(body.replace('export function lampsAt', 'return function lampsAt'))() as (h: number | null | undefined) => number;

describe('headlights', () => {
  it('are on at night, in the early morning and at dusk, off by day', () => {
    expect(lampsAt(6)).toBe(1);
    expect(lampsAt(22)).toBe(1);
    expect(lampsAt(24)).toBe(1);
    expect(lampsAt(13)).toBe(0);
    expect(lampsAt(9)).toBe(0);
    expect(lampsAt(18)).toBe(0);
    expect(lampsAt(19)).toBeGreaterThan(0.5);
  });
  it('are off without the day cycle', () => {
    expect(lampsAt(null)).toBe(0);
    expect(lampsAt(undefined)).toBe(0);
  });
  it('never use a real light source', () => {
    expect(src).not.toMatch(/PointLight|SpotLight/);
  });
});
