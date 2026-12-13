// card-tip.js - hologram pop above a card of the unit bar or the fortification bar: damage per shot, health, attack interval,
// and which targets it can hit. Pure data + HTML string, no DOM (game.js shows it). Numbers come straight from sim.js.
import { UNITS, WEAPONS } from './sim.js';
import { cardName } from './rt-cards.js';
import { esc } from './hotbar.js';

const T = {
  de: { dmg: 'Schaden pro Schuss', hp: 'Leben', cd: 'Angriffsintervall', targets: 'Ziele', ground: 'nur Bodeneinheiten', air: 'nur Luftziele', both: 'Boden und Luft', s: 's', rocket: (d, c, l) => `Zusätzlich Rakete: ${d} Schaden alle ${c} s` },
  en: { dmg: 'Damage per shot', hp: 'Health', cd: 'Attack interval', targets: 'Targets', ground: 'ground units only', air: 'air targets only', both: 'ground and air', s: 's', rocket: (d, c) => `Plus rocket: ${d} damage every ${c} s` },
};

/** Numbers of one card (unit or fortification). */
export function cardStats(key) {
  const w = WEAPONS[key], u = UNITS[key];
  if (w) return { dmg: w.d, hp: w.hp ?? UNITS.sol.hp, cd: w.cd, hits: w.noAir ? 'ground' : 'both' };
  if (!u) return null;
  return { dmg: u.d, hp: u.hp, cd: u.cd, hits: u.aa ? 'air' : u.noAir ? 'ground' : 'both', rocket: u.rocket ? { d: u.rocket, cd: u.rocketCd } : null };
}

const fmt = (v, lang) => (Math.round(v * 100) / 100).toLocaleString(lang === 'de' ? 'de' : 'en');

/** Inner HTML of the pop; '' for an unknown card. */
export function cardTip(key, lang) {
  const s = cardStats(key);
  if (!s) return '';
  const t = T[lang === 'de' ? 'de' : 'en'], l = lang === 'de' ? 'de' : 'en';
  const row = (k, v, cls = '') => `<div class="ct-row"><span>${esc(k)}</span><b${cls ? ` class="${cls}"` : ''}>${esc(v)}</b></div>`;
  return `<div class="ct-name">${esc(cardName(key, l))}</div>` +
    row(t.dmg, fmt(s.dmg, l)) + row(t.hp, fmt(s.hp, l)) + row(t.cd, `${fmt(s.cd, l)} ${t.s}`) +
    row(t.targets, t[s.hits === 'ground' ? 'ground' : s.hits === 'air' ? 'air' : 'both'], 'ct-' + s.hits) +
    (s.rocket ? `<div class="ct-note">${esc(t.rocket(fmt(s.rocket.d, l), fmt(s.rocket.cd, l)))}</div>` : '');
}
