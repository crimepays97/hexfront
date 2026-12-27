// sit-wiki.js - the situation cards in the wiki (Bene 27.12.2026: a page of their own, in the style of the other pages): which cards, in which groups, and what stands on each.
// Texts, symbols and numbers come from the game (situation-ui.js, SIT). A new card appears by itself once it is in SIT.cards; put it into a group here (test/sit-wiki.test.ts).
import { LOAN, NOT_ALT, SIT, SIT_KEYS } from './situation.js';
import { COMEBACK, LOOK } from './sit-look.js';
import { cardName } from './rt-cards.js';
import { FACTIONS } from './factions.js';
import { clock, sitMark, sitName, sitSay } from './situation-ui.js';

const C = SIT.cards, BOTH = new Set(['red', 'trommel', 'platz']);
const T = {
  de: { title: 'Lagekarten', sub: 'Karten zum Ziehen', groups: ['Punkte und Häuser', 'Kampf', 'Wirtschaft', 'Aufholkarten'], secs: 'Dauer', who: 'Wirkt für', me: 'dich', both: 'beide Seiten', now: 'sofort', end: 'bis zum Ende', pays: (n) => `${n} Auszahlungen`, houses: (n) => `${n} Häuser`, men: (n) => `${n} Infanteristen`,
    third: 'Du darfst zusätzlich einen Taktikschlag einsetzen, den du vor dem Match nicht gewählt hast.', leih: 'Du bekommst die stärksten Fahrzeuge deiner Fraktion geliehen, ohne Ölverbrauch.',
    facts: (w, f) => [`${w.length} Ziehungen: ${w.join(', ')} min`, 'Je Ziehung 3 Karten, 1 wählen', '2 Karten sehen beide Seiten, 1 ist für deine Lage', `${SIT.think} s zum Wählen`, 'Im Rückstand: einmal je Spiel neu ziehen', `Ab ${f} % Rückstand sicher eine Aufholkarte`] },
  en: { title: 'Situation cards', sub: 'Cards to draw', groups: ['Points and houses', 'Combat', 'Economy', 'Comeback cards'], secs: 'Duration', who: 'Works for', me: 'you', both: 'both sides', now: 'at once', end: 'to the end', pays: (n) => `${n} payouts`, houses: (n) => `${n} houses`, men: (n) => `${n} foot soldiers`,
    third: 'You may also use one tactic strike you did not choose before the match.', leih: 'You are lent the strongest vehicles of your faction, without using oil.',
    facts: (w, f) => [`${w.length} draws: ${w.join(', ')} min`, '3 cards per draw, choose 1', '2 cards are seen by both sides, 1 is for your situation', `${SIT.think} s to choose`, 'When behind: draw anew once a match', `${f}% behind or more: always one comeback card`] },
};
const tx = (l) => T[l === 'de' ? 'de' : 'en'];
/** The cards of the "Classic" everybody plays now: all but NOT_ALT. */
export const WIKI_SITS = SIT_KEYS.filter((k) => !NOT_ALT.has(k));
/** The groups of the page; the last one is the comeback cards of sit-look.js. */
export const SIT_GROUPS = [['grab', 'red', 'bounty', 'wette', 'platz'], ['third', 'keil', 'knacker', 'adler', 'tunnel', 'trommel'], ['salvage', 'chef', 'steuer', 'pipe'], [...COMEBACK]];
const lasts = (k, t) => (k === 'red' ? t.pays(C.red.pays) : k === 'falle' ? t.houses(C.falle.houses) : k === 'tunnel' ? t.men(C.tunnel.men) : k === 'einzug' ? t.now : C[k].secs ? `${clock(C[k].secs)} min` : t.end);
/** What stands on a card: name, sentence, rows [label, value], the symbols of the card in the match. */
export function sitText(k, lang) {
  const t = tx(lang), rows = [[t.secs, lasts(k, t)], [t.who, BOTH.has(k) ? t.both : t.me]];
  if (k === 'leih') for (const [f, set] of Object.entries(LOAN)) rows.push([FACTIONS[f][lang === 'de' ? 'de' : 'en'].name, Object.entries(set).map(([u, n]) => `${n}× ${cardName(u, lang)}`).join(', ')]);
  return { name: sitName(k, lang), what: t[k] ?? sitSay(k, lang), rows, mark: sitMark(k, lang) };
}
export const sitHead = (lang) => { const t = tx(lang); return { title: t.title, sub: t.sub, groups: t.groups, facts: t.facts(SIT.window.map(([a, b]) => `${clock(a)}–${clock(b)}`), Math.round(LOOK.far * 100)) }; };
