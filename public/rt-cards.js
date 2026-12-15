// rt-cards.js - card catalogue of the real-time game (plan echtzeit-umbau-plan.md, sections 2, 4b/A8).
// Pure data and price helpers, no DOM. Used by hotbar.js (units) and fortbar.js (emplacements).
import { UNITS, WEAPONS } from './sim.js';
import { TEXT } from './base.js';

export const UNIT_CARDS = ['uzi', 'ak', 'flame', 'gl', 'snp', 'tec', 'jav', 'bik', 'mini', 'kol', 'dro', 'mas']; // from the cheapest to the dearest
/** Tier of every unit: it is worth that many points in the balance of forces (TIERS in the unit bar). */
export const TIER = { uzi: 1, ak: 1, flame: 1, gl: 1, snp: 1, tec: 1, jav: 1, bik: 1, mini: 2, kol: 2, dro: 2, mas: 3 };
/** Deployment points a unit of a tier takes in the standing order (RT.maxQueue of them). The score of a breakthrough goes by TIER. */
export const TIER_PLACES = [0, 1, 3, 5];
export const placesOf = (key) => TIER_PLACES[TIER[key] ?? 1];
// special units of a faction (later chosen at the start of a game): a gold star on the card, the faction named in its hover information
export const SPECIAL = { uzi: 'Mafia', bik: 'Drogenkartell' };
/** Cards that only one faction can order (and only it sees): card -> faction id (factions.js). */
export const UNIT_FACTION = { bik: 'cartel' };
// card prices of the soldiers in the real-time match
const SOLDIER_PRICE = { uzi: 30_000, ak: 60_000, flame: 75_000, gl: 100_000, snp: 130_000, jav: 250_000 };
export const FORT_CARDS = ['mor', 'mg', 'pak', 'camp'];

/** Price of one card: soldier + weapon for ak/pzf/sg; otherwise the machine plus its crew at the soldier price (A8). */
export function cardPrice(key) {
  if (key === 'strike' || key === 'emp') return 250_000;
  if (key === 'gunship') return 500_000;
  if (key === 'nuke') return 750_000;
  if (SOLDIER_PRICE[key]) return SOLDIER_PRICE[key];
  if (WEAPONS[key]) return UNITS.sol.c + WEAPONS[key].c;
  const u = UNITS[key];
  if (!u) throw new Error(`unknown card ${key}`);
  return u.c + (u.crew ?? 0) * UNITS.sol.c;
}

const OWN = { de: { ak: 'Sturm\u00adsoldat', uzi: 'Hoodlum', pzf: 'Stinger', gl: 'Grena\u00addier', jav: 'Javelin', tec: 'Technical', bik: 'Guerilla-Biker', sg: 'Schrot', dro: 'Cobra', mini: 'Mosquito', pak: 'Panzer\u00adabwehr', strike: 'Luft\u00adschlag', emp: 'EMP', gunship: 'Gunship', nuke: 'Atom\u00adbombe', flame: 'Scorcher', snp: 'Scharf\u00adschütze', mgx: 'Befestigtes MG-Nest', camp: 'Sammellager' }, en: { nuke: 'Atom bomb', gunship: 'Gunship', emp: 'EMP', mgx: 'Fortified MG nest', ak: 'Assault trooper', uzi: 'Hoodlum', pzf: 'Stinger', gl: 'Grenadier', dro: 'Cobra', mini: 'Mosquito', jav: 'Javelin', tec: 'Technical', bik: 'Guerrilla Biker', sg: 'Shotgun', strike: 'Air strike', flame: 'Scorcher', snp: 'Sniper', camp: 'Rally camp' } };

/** Display name (de/en only). */
export function cardName(key, lang) {
  const l = lang === 'de' ? 'de' : 'en';
  if (OWN[l][key]) return OWN[l][key];
  const t = TEXT[l];
  const v = t.u?.[key] ?? t[key];
  return Array.isArray(v) ? v[0] : String(v ?? key);
}

/** Card key -> icon name of tablet-icons.js. */
export const CARD_ICON = { ak: 'ak47', pzf: 'pzf', sg: 'shotgun', uzi: 'uzi', gl: 'grenade', jav: 'javelin', flame: 'flame', strike: 'airstrike', emp: 'emp', gunship: 'gunship', nuke: 'nuke', snp: 'sniper', kol: 'tank', mas: 'mastodon', dro: 'helicopter', mini: 'minigun_tank', tec: 'technical', bik: 'motorbike', mor: 'artillery', mgx: 'mgnest', mg: 'mgnest', pak: 'atgun', camp: 'camp' };
