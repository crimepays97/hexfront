// tab-research.js - Reiter FORSCHUNG (Teilpaket F, Konzept 3.8 D). Ersetzt den Inline-Block `researchTab` aus game.js ui() (Zeile "res").
// researchTab(c) -> HTML-String. Karte je Einheitenart: Symbol, Kurzname, Stufe n/3, Kosten der NAECHSTEN Stufe, Wirkung der naechsten Stufe
// (+35 % Schaden und Leben je Stufe: sim.js mul = 1 + 0.35 * (Stufe - 1); hier price.js levelBonusPercent), Stufenbalken, Zustaende.
// Kontext c (game.js ctx() + c.lv):
//   L     Texte (TEXT[lang]; L.u[art][0] = Name)
//   lang  'de' | 'en'
//   dep   Kauf erlaubt (Aufstellung, nicht bereit)
//   sup   Geld
//   lv    { art: Stufe }  = S.lv[ME]  (NEU im Kontext: ctx() muss lv: S.lv[ME] liefern)
// Hooks fuer A: data-a='{"type":"upgrade","t":art}' (unveraendert, Server-Aktion). Kein weiterer Zustand, keine Kategorien, keine Mengen.
import { icon } from './tablet-icons.js';
import { card } from './tablet-kit.js';
import { cardState, levelBonusPercent, levelFacts, MAX_LEVEL, shortMoney, totalPrice, upgradeCost } from './price.js';
import { UNITS } from './sim.js';

const TX = {
  de: { head: 'Forschung', short: (n) => `fehlt ${n}`, lvl: 'Stufe', max: 'MAX', note: 'gilt für alle Einheiten der Art', dmg: 'Schaden', hp: 'Leben', next: 'Nächste Stufe' },
  en: { head: 'Research', short: (n) => `short ${n}`, lvl: 'Level', max: 'MAX', note: 'applies to all units of the type', dmg: 'Damage', hp: 'HP', next: 'Next level' },
};
const SHORT = { de: { kol: 'Panzer', dro: 'Hubschr.', mini: 'Minigun', pak: 'PaK' }, en: { mini: 'Minigun', pak: 'Anti-tank' } };
const ICON = { sol: 'soldier', kol: 'tank', mor: 'artillery', dro: 'helicopter', flak: 'antiair', mg: 'mgnest', mini: 'minigun_tank', pak: 'atgun' };
const ROMAN = ['', 'I', 'II', 'III'];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const steps = (lv) => `<span class="r-steps" aria-label="${lv}/${MAX_LEVEL}">${Array.from({ length: MAX_LEVEL }, (_, i) => `<i${i < lv ? ' class="on"' : ''}></i>`).join('')}</span>`;

export function researchTab(c) {
  const T = TX[c.lang] || TX.en;
  const pct = levelBonusPercent();
  const sh = (v) => shortMoney(v, c.lang);
  const cards = Object.keys(UNITS).map((t) => {
    const lv = Math.min(MAX_LEVEL, (c.lv && c.lv[t]) || 1);
    const p = totalPrice({ kind: 'research', t }, 1, { lv: c.lv || {} });
    const maxed = lv >= MAX_LEVEL;
    const state = maxed ? 'max' : !c.dep ? 'locked' : cardState(p, c.sup);
    const miss = Math.max(0, p.total - (c.sup ?? 0));
    const name = (SHORT[c.lang] || {})[t] || c.L.u[t][0];
    const f = levelFacts(t, lv);
    const row = (ico, lbl, pair, fallback = '') => `<span class="r-val" title="${esc(lbl)}">${icon(ico, { size: 12 })}<b>${pair ? (pair[1] == null ? pair[0] : `${pair[0]} → ${pair[1]}`) : fallback}</b></span>`;
    const vals = `<span class="r-vals">${row('heart', T.hp, f.hp)}${row('damage', T.dmg, f.dmg, maxed ? '' : `+${pct} %`)}</span>`;
    const tip = f.hp[1] == null ? '' : ` > ${ROMAN[lv + 1]}: ${T.hp} ${f.hp[0]} → ${f.hp[1]}${f.dmg ? `, ${T.dmg} ${f.dmg[0]} → ${f.dmg[1]}` : `, ${T.dmg} +${pct} %`}`;
    return card({
      icon: ICON[t], name, price: maxed ? T.max : sh(p.total), short: T.short(sh(miss)), state, lock: '',
      stats: `${steps(lv)}${vals}`,
      title: `${c.L.u[t][0]} · ${T.lvl} ${ROMAN[lv]}${tip}`,
      attrs: { 'data-a': { type: 'upgrade', t } },
    });
  });
  const legend = `<div class="r-legend"><span>${T.lvl} II <b>${sh(upgradeCost(1))}</b></span><span>III <b>${sh(upgradeCost(2))}</b></span><span class="r-note">${T.note}</span></div>`;
  return `<div class="tab-research"><div class="r-grid">${cards.join('')}</div>${legend}</div>`;
}
