// unit-boosts.js - what makes a clicked unit better than its card: the level of its type, the level of its emplacement, roof and cover, the boss
// and every research that changes it (RESEARCH_SHOWS). Pure lists for the unit window, nothing here changes the match.
import { XP, xlOf } from './xp.js';
import { metres } from './metres.js';
import { RESEARCH_SHOWS } from './research-detail.js';
import { nodeOf, plainBonus, whOf } from './research-tree.js';
import { cardName } from './rt-cards.js';
import { ATTACK_SPEED, GUARD_RANGE } from './tactics.js';
import { fitParts, modLine, modName } from './fits.js';

const pct = (x) => Math.round(x * 100);
/** The bonus lines of a research that concern this unit: if some lines name it, only those; else all of them. */
export function linesFor(text, key, lang) {
  const all = plainBonus(text).split('\n'), me = cardName(key, lang).toLowerCase(), own = all.filter((l) => l.toLowerCase().includes(me));
  return own.length ? own : all;
}
/** o: { u, lv (level of the emplacement), research (of its owner), study (key -> ticks left), faction, boss (the Cartel boss at home), rush (the strategy attack makes it faster: tacRush), guard (the defensive stance lengthens its range: tacReach), lang } -> [{ kind: 'level'|'post'|'res', name, lines, left (s, only while researching) }] */
export function unitBoosts({ u, lv = 1, research = {}, study = {}, faction, boss = false, rush = false, guard = false, lang }) {
  const de = lang === 'de', l = de ? 0 : 1, key = u.w || u.t, keys = new Set([key, u.card].filter(Boolean)), out = [];
  const xl = xlOf(u);
  if (xl > 1) out.push({ kind: 'level', name: `${de ? 'Stufe' : 'Level'} ${xl === 2 ? 'II' : 'III'}`, lines: [`+${pct(XP.hp * (xl - 1))} % ${de ? 'Leben und Schaden' : 'health and damage'}, +${pct(XP.spd * (xl - 1))} % ${de ? 'Tempo' : 'speed'}`] });
  if (u.ft) for (const id of Object.values(fitParts(u.card, u.ft))) out.push({ kind: 'post', name: modName(id, lang, u.card), lines: [modLine(id, lang)] }); // the workshop (fits.js)
  if (lv > 1) out.push({ kind: 'post', name: `${de ? 'Ausbau Stufe' : 'Upgrade level'} ${lv}`, lines: [de ? 'Stärkere Waffe und mehr Leben' : 'Stronger weapon and more health'] });
  if (u.roof !== undefined && u.roof !== null) out.push({ kind: 'post', name: de ? 'Auf dem Dach' : 'On the roof', lines: [de ? '+2,9 m Reichweite und Sicht' : '+2.9 m range and sight'] });
  if (u.ic) out.push({ kind: 'post', name: de ? 'In Deckung' : 'In cover', lines: [de ? 'Mehr Reichweite' : 'More range'] });
  if (rush) out.push({ kind: 'post', name: de ? 'Strategie Angriff' : 'Strategy Attack', lines: [`+${pct(ATTACK_SPEED)} % ${de ? 'Tempo' : 'speed'}`] });
  if (guard) out.push({ kind: 'post', name: de ? 'Defensivhaltung' : 'Defensive stance', lines: [`+${metres(GUARD_RANGE, lang)} ${de ? 'Reichweite' : 'range'}`] });
  if (boss && !research.spot) out.push({ kind: 'post', name: de ? 'Kartellboss' : 'Cartel boss', lines: [de ? '+15 % Feuerrate' : '+15 % rate of fire'] });
  for (const [k, shows] of Object.entries(RESEARCH_SHOWS)) {
    const on = !!research[k], left = study[k];
    if ((!on && left === undefined) || !shows.some((s) => keys.has(s))) continue;
    const nd = nodeOf(k, faction);
    if (nd) out.push({ kind: 'res', name: nd.nm[l], lines: linesFor(whOf(nd, l, research.spot), key, lang), left: on ? undefined : Math.ceil(left / 60) });
  }
  return out;
}
/** Several chosen units for the window: one entry per type, the most numerous first: [{ key, n, hp, mh }]. */
export function selectionGroups(units) {
  const by = new Map();
  for (const u of units) {
    const key = u.card || u.w || u.t, g = by.get(key) ?? { key, n: 0, hp: 0, mh: 0 };
    g.n++; g.hp += Math.max(0, u.hp); g.mh += u.mh; by.set(key, g);
  }
  return [...by.values()].sort((a, b) => b.n - a.n || (a.key < b.key ? -1 : 1));
}
