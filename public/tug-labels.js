// tug-labels.js - the words on the cards of "Tauziehen" (German and English only).
import { cardName } from './rt-cards.js';
import { metres } from './metres.js';
import { statsOf, WEAPONS } from './sim.js';
import { REKGUN } from './rek.js';
import { tugStats } from './tug-stats.js';
import { TUG } from './tug-cards.js';

const WORDS = { de: { armor: 'gegen Panzer', air: 'gegen Luft', group: 'gegen Masse' }, en: { armor: 'vs tanks', air: 'vs air', group: 'vs groups' } };
/** The name of a card: the emplacement on the house is a mortar here, not the artillery of the game. */
export const tugName = (key, lang) => (key === 'mor' ? (lang === 'de' ? 'Mörser' : 'Mortar') : cardName(key, lang));
/** At most two counter words, as markup (`plain`: as text for a tooltip). */
export function tagWords(tags = [], lang, plain) {
  const words = tags.slice(0, 2).map((t) => WORDS[lang === 'de' ? 'de' : 'en'][t]);
  return plain ? words.join(', ') : words.map((w) => `<small>${w}</small>`).join('');
}

const INFO = { de: { hp: 'Leben', dmg: 'Schaden je s', range: 'Reichweite', men: 'Mann je Karte' }, en: { hp: 'Health', dmg: 'Damage per s', range: 'Range', men: 'men per card' } };
/** The numbers of a card for its hint: health, damage and how often, range, two men where a card is two. */
export function cardTip(key, lang) {
  const w = INFO[lang === 'de' ? 'de' : 'en'];
  const d = key === 'rek' ? { ...REKGUN, r: REKGUN.r0 } : tugStats(statsOf(WEAPONS[key] ? 'sol' : key, WEAPONS[key] ? key : undefined), key);
  const num = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  return [tugName(key, lang), d.hp && `${w.hp} ${num(d.hp)}`, d.d && d.cd && `${w.dmg} ${num(Math.round(d.d / d.cd))}`, d.r && `${w.range} ${metres(d.r, lang)}`, TUG.men[key] && `${TUG.men[key]} ${w.men}`].filter(Boolean).join(' · ');
}
