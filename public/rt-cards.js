// rt-cards.js - card catalogue of the real-time game (plan echtzeit-umbau-plan.md, sections 2, 4b/A8).
// Pure data and price helpers, no DOM. Used by hotbar.js (units) and fortbar.js (emplacements).
import { UNITS, WEAPONS } from './sim.js';
import { TEXT } from './base.js';

export const UNIT_CARDS = ['ak', 'pzf', 'flame', 'snp', 'kol', 'dro', 'flak', 'mini'];
export const FORT_CARDS = ['mor', 'mg', 'pak'];

/** Price of one card: soldier + weapon for ak/pzf/sg; otherwise the machine plus its crew at the soldier price (A8). */
export function cardPrice(key) {
  if (key === 'strike') return 1_500_000;
  if (WEAPONS[key]) return UNITS.sol.c + WEAPONS[key].c;
  const u = UNITS[key];
  if (!u) throw new Error(`unknown card ${key}`);
  return u.c + (u.crew ?? 0) * UNITS.sol.c;
}

const OWN = { de: { ak: 'Sturmgewehr', pzf: 'Raketenwerfer', sg: 'Schrot', strike: 'Luft\u00adschlag', flame: 'Flamm\u00adsoldat', snp: 'Scharf\u00adschütze' }, en: { ak: 'Rifleman', pzf: 'Rocket launcher', sg: 'Shotgun', strike: 'Air strike', flame: 'Flame trooper', snp: 'Sniper' } };

/** Display name (de/en only). */
export function cardName(key, lang) {
  const l = lang === 'de' ? 'de' : 'en';
  if (OWN[l][key]) return OWN[l][key];
  const t = TEXT[l];
  const v = t.u?.[key] ?? t[key];
  return Array.isArray(v) ? v[0] : String(v ?? key);
}

/** Card key -> icon name of tablet-icons.js. */
export const CARD_ICON = { ak: 'ak47', pzf: 'pzf', sg: 'shotgun', flame: 'flame', strike: 'airstrike', snp: 'sniper', kol: 'tank', dro: 'helicopter', flak: 'antiair', mini: 'minigun_tank', mor: 'artillery', mg: 'mgnest', pak: 'atgun' };
