import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { oneAtATime, MENU_ENTRIES } from '../public/menu-one.js';

const later = () => { let done!: (m: string) => void; const p = new Promise<string>((r) => { done = r; }); return { p, done }; };

describe('one section of the menu at a time', () => {
  it('drops a section that arrives after another entry was taken', async () => {
    const open: string[] = [];
    const menu = oneAtATime(() => { open.length = 0; });
    const units = later(), news = later();
    menu.leave();
    const a = menu.take(units.p, (m) => open.push(m)); // "command center": still loading
    menu.leave(); open.push('bot'); // "versus bot" opens at once
    units.done('units'); await a;
    expect(open).toEqual(['bot']);
    menu.leave();
    const b = menu.take(news.p, (m) => open.push(m));
    news.done('news'); await b;
    expect(open).toEqual(['news']);
  });
  it('keeps only the last of several quick clicks', async () => {
    const open: string[] = [];
    const menu = oneAtATime(() => { open.length = 0; });
    const all = ['units', 'units', 'news', 'options', 'editor'].map((name) => {
      const l = later();
      menu.leave();
      return { name, done: l.done, took: menu.take(l.p, (m) => open.push(m)) };
    });
    for (const s of [...all].reverse()) s.done(s.name);
    await Promise.all(all.map((s) => s.took));
    expect(open).toEqual(['editor']);
  });
  it('counts the playtest button as an entry: it closes the others and they close it', () => {
    const start = readFileSync('public/start.js', 'utf8'), pt = readFileSync('public/playtest.js', 'utf8');
    expect(MENU_ENTRIES).toContain('[data-pt]');
    expect(pt).toContain("b.dataset.pt = '1'");
    expect(pt).not.toContain('stopPropagation(); book()'); // the click must reach the menu
    expect(pt).toContain("b.addEventListener('hf-open', book)");
    expect(pt).toContain("box.addEventListener('hf-close', close)");
    expect(start).toContain("b.dispatchEvent(new Event('hf-open'))");
    expect(start).toContain(".pt-back')");
    expect(pt).toContain('if (m) m.click(); else book();'); // F8 in the menu goes the same way
  });
  it('covers every entry of the menu, and the menu uses it', () => {
    const start = readFileSync('public/start.js', 'utf8');
    for (const a of start.matchAll(/class="mb-(?:t|f)[^"]*"[^>]*?(data-[a-z]+)=/g)) expect(MENU_ENTRIES).toContain(`[${a[1]}]`);
    for (const a of ['data-go', 'data-units', 'data-editor', 'data-options', 'data-changes', 'data-tut', 'data-drop']) expect(MENU_ENTRIES).toContain(`[${a}]`);
    expect(start).toContain('b?.matches(MENU_ENTRIES)');
    expect(start).not.toMatch(/import\('\.\/(units-menu|changelog-menu|options-menu|map-editor)\.js'\)\.then\(\(m\) => m\.open/);
  });
});
