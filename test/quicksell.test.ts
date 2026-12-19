import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sellPlan } from '../public/trade-win.js';

const src = (f: string) => readFileSync(`public/${f}`, 'utf8');

describe('quick sell in the resources panel (Ben 19.12.2026)', () => {
  it('has a button under oil and chips that fires hf-quicksell, labelled with the percent', () => {
    const c = src('console.js');
    expect(c).toContain('id="oilQs"');
    expect(c).toContain('id="chipQs"');
    expect(c).toContain('hf-quicksell');
    expect(c).toMatch(/Quicksell/);
  });
  it('game.js uses one shared percent for the sell windows and the buttons, default 50', () => {
    const g = src('game.js');
    expect(g).toMatch(/SELLPCT=50/);
    expect(g).toContain("addEventListener('hf-quicksell'");
    expect(g).toContain('tabUpdate({sellPct:SELLPCT');
  });
  it('sells half of the stock at 50 %', () => {
    expect(sellPlan({ oil: 201, chips: 0, sellPct: 50, faction: 'aegis' }, 'oil').n).toBe(100);
  });
  it("hides the resources panel on the waiting screen", () => {
    expect(readFileSync("public/flow.css", "utf8")).toContain('#console[data-screen="lobby"]{visibility:hidden}');
  });
});
