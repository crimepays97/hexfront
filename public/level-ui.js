// level-ui.js - the lines about the level of a unit type under its hover card in the match (type-levels.js). i = typeInfo(...) or null.
import { XP } from './xp.js';

export function levelLines(i, lang) {
  if (!i) return '';
  const de = lang === 'de', n = (v) => Math.round(v).toLocaleString(de ? 'de-DE' : 'en-US'), row = (k, v) => `<div class="ct-row"><span>${k}</span><b>${v}</b></div>`, mark = (lv) => (lv > 2 ? '★' : lv > 1 ? 'II' : 'I');
  const own = de ? 'Stufe des Typs' : 'Level of the type';
  if (i.top) return row(own, `★ · ${de ? 'höchste' : 'highest'}`);
  return row(own, mark(i.lv)) + row(`${de ? 'Aufleveln auf' : 'Upgrade to'} ${mark(i.lv + 1)}`, `${n(i.cost)} $`) +
    row(de ? 'Freie Punkte' : 'Free points', i.points) + (i.gate > 2 ? row(de ? 'Ab Commander-Stufe' : 'From commander level', i.gate) : '') +
    row(de ? 'Dann je Einheit' : 'Then per unit', `+${Math.round(XP.hp * 100)} % ${de ? 'Leben' : 'health'}, +${Math.round(XP.dmg * 100)} % ${de ? 'Schaden' : 'damage'}`);
}
