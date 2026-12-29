// tug-labels.js - the words on the cards of "Tauziehen" (German and English only).
import { cardName } from './rt-cards.js';

const WORDS = { de: { armor: 'gegen Panzer', air: 'gegen Luft', group: 'gegen Gruppen' }, en: { armor: 'vs tanks', air: 'vs air', group: 'vs groups' } };
/** The name of a card: the emplacement on the house is a mortar here, not the artillery of the game. */
export const tugName = (key, lang) => (key === 'mor' ? (lang === 'de' ? 'Mörser' : 'Mortar') : cardName(key, lang));
/** At most two counter words, as markup (`plain`: as text for a tooltip). */
export function tagWords(tags = [], lang, plain) {
  const words = tags.slice(0, 2).map((t) => WORDS[lang === 'de' ? 'de' : 'en'][t]);
  return plain ? words.join(', ') : words.map((w) => `<small>${w}</small>`).join('');
}
