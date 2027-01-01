// tug-labels.js - the words on the cards of "Tauziehen" (German and English only).
import { cardName } from './rt-cards.js';
import { metres } from './metres.js';
import { statsOf, WEAPONS } from './sim.js';
import { REKGUN } from './rek.js';
import { TUG_ROLE, roleStats, tugStats } from './tug-stats.js';
import { TUG } from './tug-cards.js';

const WORDS = { de: { armor: 'gegen Panzer', air: 'gegen Luft', group: 'gegen Masse' }, en: { armor: 'vs tanks', air: 'vs air', group: 'vs groups' } };
/** The fortifications: the three directions and the name of every stage (stage 1 is the same for all). */
export const KEEP_WORDS = {
  de: { title: 'Wallwerk', first: 'Sandsackkranz', wall: ['Bollwerk', 'Plattenmantel', 'Turmschanze', 'Eisenfeste'], guns: ['Geschützkrone', 'Doppellafette', 'Feuerkanzel', 'Donnerkrone'], spark: ['Funkenwerk', 'Störmast', 'Lichtbogen', 'Gewitterspule'],
    what: { first: '+8.300 Leben, Dachwaffen Schaden ×1,2', wall: ['+16.700 Leben, repariert sich', '+25.000 Leben, 2 Schartentürme', '+41.700 Leben, Versiegeln: 8 s unverwundbar'], guns: ['Alle Dachwaffen gratis, Schaden ×1,6', '+6.100 Leben, Schaden ×2,2, mehr Reichweite', '+8.300 Leben, Granatsalve alle 12 s'], spark: ['Bremst Bodeneinheiten vor dem Haus um 25 %', '+8.300 Leben, Blitze, mehr Geld', '+12.500 Leben, Gewitter: viele Ziele, Fahrzeuge stehen'] } },
  en: { title: 'Ramparts', first: 'Sandbag ring', wall: ['Bulwark', 'Plate coat', 'Tower sconce', 'Iron keep'], guns: ['Gun crown', 'Twin mounts', 'Fire pulpit', 'Thunder crown'], spark: ['Spark works', 'Jamming mast', 'Arc', 'Storm coil'],
    what: { first: '+8,300 health, roof guns deal ×1.2', wall: ['+16,700 health, repairs itself', '+25,000 health, 2 gun towers', '+41,700 health, Seal: 8 s untouchable'], guns: ['All roof guns free, damage ×1.6', '+6,100 health, damage ×2.2, more range', '+8,300 health, shell salvo every 12 s'], spark: ['Slows ground units near the house by 25%', '+8,300 health, arcs, more money', '+12,500 health, storm: many targets, vehicles freeze'] } },
};
/** Name of stage `level` (1..4) in direction `dir`, and what it brings. */
export const keepName = (level, dir, lang) => { const w = KEEP_WORDS[lang === 'de' ? 'de' : 'en']; return level === 1 ? w.first : w[dir][level - 1]; };
export const keepWhat = (level, dir, lang) => { const w = KEEP_WORDS[lang === 'de' ? 'de' : 'en'].what; return level === 1 ? w.first : w[dir][level - 2]; };

/** The name of a card: the emplacement on the house is a mortar here, not the artillery of the game. */
export const tugName = (key, lang) => (key === 'mor' ? (lang === 'de' ? 'Mörser' : 'Mortar') : cardName(key, lang));
/** At most two counter words, as markup (`plain`: as text for a tooltip). */
export function tagWords(tags = [], lang, plain) {
  const words = tags.slice(0, 2).map((t) => WORDS[lang === 'de' ? 'de' : 'en'][t]);
  return plain ? words.join(', ') : words.map((w) => `<small>${w}</small>`).join('');
}

/** The tactical strikes (tug-cards.js TUG_STRIKES): name and one line. */
export const STRIKE_WORDS = {
  de: { salvo: ['Sperrfeuer', 'Drei Salven auf eine Stelle, nach 1,5 s'], airstrike: ['Luftschlag', 'Eine schwere Bombe, nach 5,5 s'], emp: ['EMP', 'Bremst 15 s alle in der Fläche, auch eigene; kein Schaden'], fire: ['Brandschlag', 'Der Boden brennt 8 s, gegen Bodentruppen'] },
  en: { salvo: ['Barrage', 'Three salvos on one spot, after 1.5 s'], airstrike: ['Air strike', 'One heavy bomb, after 5.5 s'], emp: ['EMP', 'Slows everyone in the area for 15 s, own units too; no damage'], fire: ['Fire strike', 'The ground burns for 8 s, against ground troops'] },
};

/** What the new cards do, in one line. */
const ABOUT = {
  de: { spr: 'Läuft in die erste Gegnergruppe und explodiert (Fläche, am Haus wenig)', bku: 'Fährt vorbei und schießt mit der Uzi, nur Bodenziele', nin: 'Getarnt: taucht kurz vor dem Gegner auf und tötet einen Infanteristen, 2 s sichtbar. Nur gegen Infanterie' },
  en: { spr: 'Runs into the first enemy group and blows up (area, little damage to the house)', bku: 'Drives past firing his Uzi, ground targets only', nin: 'Cloaked: appears right before the enemy and kills one infantryman, visible for 2 s. Infantry only' },
};
const INFO = { de: { hp: 'Leben', dmg: 'Schaden je s', range: 'Reichweite', men: 'Mann je Karte' }, en: { hp: 'Health', dmg: 'Damage per s', range: 'Range', men: 'men per card' } };
/** The numbers of a card for its hint: health, damage and how often, range, two men where a card is two. */
export function cardTip(key, lang, v2 = false) {
  const w = INFO[lang === 'de' ? 'de' : 'en'];
  const base = key === 'rek' ? REKGUN : tugStats(statsOf(WEAPONS[key] ? 'sol' : key, WEAPONS[key] ? key : undefined), key);
  const d = v2 ? roleStats(base, key) : base;
  const role = v2 && TUG_ROLE[key] && (d.r <= 700 ? ['Nahkampf', 'Close fighter'] : d.r >= 1150 ? ['Weitschuss', 'Long range'] : ['Mittlere Reichweite', 'Medium range'])[lang === 'de' ? 0 : 1];
  const num = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
  const about = ABOUT[lang === 'de' ? 'de' : 'en'][key];
  return [tugName(key, lang), role, about, d.hp && `${w.hp} ${num(d.hp)}`, !d.blade && d.d && d.cd && `${w.dmg} ${num(Math.round(d.d / d.cd))}`, !d.blade && !d.boom && d.r && `${w.range} ${metres(d.r, lang)}`, TUG.men[key] && `${TUG.men[key]} ${w.men}`].filter(Boolean).join(' · ');
}
