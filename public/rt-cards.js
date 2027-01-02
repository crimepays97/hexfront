// rt-cards.js - card catalogue of the real-time game (plan echtzeit-umbau-plan.md, sections 2, 4b/A8).
// Pure data and price helpers, no DOM. Used by hotbar.js (units) and fortbar.js (emplacements).
import { VIP, VIP_W, vipText } from './vip.js';
import { WALL_CARDS } from './wall.js';
import { UNITS, WEAPONS } from './sim.js';
import { TEXT } from './base.js';
import { facMods } from './factions.js';
import { REKGUN } from './rek.js';

export const UNIT_CARDS = ['uzi', 'ak', 'flame', 'rpg', 'gl', 'snp', 'snk', 'rsn', 'gue', 'gur', 'grb', 'mol', 'rkt', 'tec', 'smu', 'erp', 'tgr', 'nar', 'sic', 'eli', 'fco', 'bos', 'jav', 'hmr', 'bik', 'rek', 'med', 'rad', 'spw', 'btr', 'pkr', 'dhe', 'mini', 'apc', 'shm', 'kol', 'zar', 'plz', 'bab', 'hal', 'dro', 'dar', 'vos', 'mas', 'lob', 'vol', 'bmb']; // from the cheapest to the dearest
/** Drafts: only the unit wiki and the duel simulator know them (WIKI_CARDS); no match can order them. None at the moment (DARIA can be bought since V631). */
export const DRAFT_CARDS = [];
/** The VIPs of the other factions (vip.js, Bene 01.01.2027): like the Cartel boss they stand in the base from the start; cards only in the unit wiki and the duel simulator, no match can order them. */
export const VIP_CARDS = Object.values(VIP).map((v) => v.w).filter((w) => !UNIT_CARDS.includes(w));
export const WIKI_CARDS = [...UNIT_CARDS, ...DRAFT_CARDS, ...VIP_CARDS];
/** Tier of every unit: it is worth that many points in the balance of forces (TIERS in the unit bar). */
export const TIER = { apc: 3, shm: 3, hal: 3, bos: 2, prs: 2, oba: 2, com: 2, nar: 2, erp: 1, smu: 1, uzi: 1, ak: 1, flame: 1, gl: 1, snp: 2, snk: 2, rsn: 2, fco: 2, gue: 1, grb: 1, mol: 1, gur: 2, rkt: 2, tgr: 2, hmr: 2, eli: 2, sic: 2, rpg: 1, vol: 4, tec: 2, jav: 2, btr: 3, pkr: 3, plz: 3, bab: 3, dar: 4, bik: 1, rek: 1, med: 2, rad: 1, spw: 2, mini: 3, dhe: 3, kol: 3, zar: 3, dro: 3, vos: 3, mas: 4, lob: 4, bmb: 4 };
/** Deployment points a unit of a tier takes in the standing order (RT.maxQueue of them). The score of a breakthrough goes by TIER. */
export const TIER_PLACES = [0, 1, 3, 5, 7];
/** Other tiers in the new "Classic" (Bene 28.12.2026): the Ochotnik comes first, the Scorcher with Tier II. `alt`: b.alt or the `spot` of a research. */
export const TIER_ALT = { snk: 1, flame: 2 };
export const tierIn = (key, alt) => (alt ? TIER_ALT[key] : undefined) ?? TIER[key];
export const placesOf = (key, alt) => TIER_PLACES[tierIn(key, alt) ?? 1];
/** Every unit card belongs to exactly one faction and only that faction can order it (and only it sees it): card -> faction id (factions.js). [Ben 17.12.2026: Westliche Armee = aegis / Terra Firma, Rebellen = freedom, Kartell = cartel, Geheimdienst = aurora]
 *  Sniper: Terra Firma has the `snp` (more range), Krasny Vektor the `snk` Ochotnik (more damage). */
export const UNIT_FACTION = {
  uzi: 'cartel', apc: 'cartel', shm: 'cartel', hal: 'cartel', bik: 'cartel', smu: 'cartel', erp: 'cartel', nar: 'cartel', bos: 'cartel', sic: 'cartel', fco: 'cartel',
  rsn: 'freedom', pkr: 'freedom', plz: 'freedom', tec: 'freedom', gue: 'freedom', dhe: 'freedom', gur: 'freedom', grb: 'freedom', mol: 'freedom', rkt: 'freedom', vol: 'krasny', vos: 'krasny', tgr: 'krasny', eli: 'krasny', rpg: 'krasny',
  rek: 'krasny', btr: 'krasny', bab: 'krasny', zar: 'krasny', snk: 'krasny', flame: 'krasny', lob: 'krasny',
  rad: 'aurora',
  spw: 'aegis', // and one more, see ALSO_IN
  prs: 'aegis', oba: 'krasny', com: 'freedom', // the VIPs (vip.js)
  dar: 'aegis', ak: 'aegis', gl: 'aegis', snp: 'aegis', med: 'aegis', jav: 'aegis', hmr: 'aegis', mini: 'aegis', kol: 'aegis', dro: 'aegis', mas: 'aegis', bmb: 'aegis',
};
/** Cards that further factions can order, too: the spawn truck (Nunca Voltar has the large tunnel exit instead, Bene 26.12.2026; La Familia the recruiting house, Bene 27.12.2026). */
export const ALSO_IN = { spw: ['krasny'] };
export const cardIn = (key, faction) => UNIT_FACTION[key] === faction || !!ALSO_IN[key]?.includes(faction);
/** The faction whose numbers a card shows on a page of `faction`: this one if it has the card, else the unit's home. */
export const homeOf = (key, faction) => (cardIn(key, faction) ? faction : UNIT_FACTION[key]);
/** Cards only the new "Classic" (b.alt) knows. */
export const ALT_CARDS = new Set(['spw']);
/** Without a faction (tutorial, tests) the old open set stays: these cards need a faction. */
const NEEDS_FACTION = new Set(['dar', 'apc', 'shm', 'hal', 'bik', 'rek', 'btr', 'bab', 'zar', 'rsn', 'pkr', 'plz', 'med', 'lob', 'rad', 'spw', 'snk', 'gue', 'gur', 'grb', 'mol', 'rkt', 'dhe', 'rpg', 'vol', 'tgr', 'hmr', 'vos', 'eli', 'smu', 'erp', 'nar', 'sic', 'fco', ...VIP_W]);
/** May a side with this faction order this card? */
export const unitOpen = (key, faction) => !UNIT_FACTION[key] || (faction ? cardIn(key, faction) : !NEEDS_FACTION.has(key));
/** The squad of Krasny Vektor (docs/packages/spezialeinheiten-krasny-aegis-aurora.md): one card buys two poorly kitted soldiers with the AK-47 (five until 17.12.2026, three until 19.12.2026; the research 'wehr' makes it three).
 *  off: where the men stand behind the leader (forward is negative = behind, y sideways, field units). */
export const REK = { ...REKGUN, off: [[0, 0], [-30, 26]], offWehr: [[0, 0], [-30, -26], [-30, 26]] };
// card prices of the soldiers in the real-time match
const SOLDIER_PRICE = { sic: 200_000, fco: 250_000, bos: 350_000, prs: 350_000, oba: 350_000, com: 350_000, erp: 50_000, smu: 40_000, eli: 250_000, rsn: 110_000, rek: 100_000, uzi: 30_000, ak: 60_000, gue: 60_000, gur: 110_000, mol: 100_000, rkt: 200_000, rpg: 150_000, grb: 30_000, flame: 180_000, gl: 100_000, snp: 200_000, snk: 200_000, jav: 250_000 };
/** The Cartel's Tier III vehicles and artillery emplacements are only open with the research 'Narco-Junta' (Bene 19.12.2026); Pax Mafiosa is the other fork top and gives +5 order places instead. */
export const JUNTA_GATE = new Set(['apc', 'shm', 'hal', 'mor']);
export const needsJunta = (key, faction, res) => faction === 'cartel' && JUNTA_GATE.has(key) && !res?.junta && !res?.spot; // new "Classic" (res.spot): no research there, so nothing is locked behind it
/** New "Classic" (Bene 27.12.2026): a match starts with Tier I, the others are opened one after the other for money (type-levels.js tierBuy). res.tr = the highest open tier; it stands in the research of each player, next to `spot`. */
export const tierOf = (res) => (res?.spot ? res.tr ?? 1 : 4);
export const tierShut = (key, res) => !JUNTA_GATE.has(key) && (tierIn(key, res?.spot) ?? 1) > tierOf(res); // La Familia's Tier III hangs on the research 'Narco-Junta' alone, no point is needed (Bene 27.12.2026)
/** The highest tier a faction opens with points: no point can go into a tier without units (La Familia II, the Rebels III). */
export const tierTop = (faction) => Math.max(1, ...UNIT_CARDS.filter((k) => !JUNTA_GATE.has(k) && (!faction || cardIn(k, faction))).map((k) => TIER[k] ?? 1));
export const FORT_CARDS = ['mor', 'mg', 'pak', 'flak', 'camp', 'wire', 'tun', 'tex'];
/** The emplacements of a match: "Classic Alternativ" also has the field works (wall.js). */
export const fortCards = (alt) => (alt ? [...WALL_CARDS, ...FORT_CARDS] : FORT_CARDS);
/** Emplacements that only one faction can place (the Rebels' tunnel). Without a faction (tutorial, tests) they are closed. */
export const FORT_FACTION = { tun: 'freedom', tex: 'freedom' };
/** Strikes only some factions have (Bene 01.01.2027); the others are for everybody, the atom bomb again since 23.12.2026. Without a faction (tutorial, tests) everything is open. */
/** Every tactical strike, in the order of the menus. New ones only at the end. */
export const TAC_KEYS = ["strike", "emp", "gunship", "nuke", "para", "recon", "drive", "mines"];
export const TAC_FACTIONS = { para: ['aegis'], drive: ['cartel'], mines: ['freedom'] };
export const tacOpen = (key, faction) => !faction || !TAC_FACTIONS[key] || TAC_FACTIONS[key].includes(faction);
export const fortOpen = (key, faction) => !FORT_FACTION[key] || FORT_FACTION[key] === faction;
/** Which research a faction has: the trees of research-tree.js (concept 18.12.2026). Without a faction (tutorial, tests) everything is open. */
import { researchOpen, RESEARCH_KEYS } from './research-tree.js';
import { XP } from './xp.js';
import { fitFx } from './fits.js';
export { researchOpen };
const FACS = ['aegis', 'cartel', 'krasny', 'freedom', 'aurora'];
/** key -> the factions that have it, for the keys that not every faction has (the unit overview). */
export const RESEARCH_FACTIONS = Object.fromEntries(RESEARCH_KEYS.map((k) => [k, FACS.filter((f) => researchOpen(k, f))]).filter(([, l]) => l.length < FACS.length));

/** The strikes of tac-new.js, in every mode. Parachute drop and drive-by: Bene 01.01.2027; radar scan and minefield chosen by the AI. */
const TAC_NEW_PRICE = { para: 50_000, recon: 40_000, drive: 50_000, mines: 40_000 };
/** Price of one card: soldier + weapon for ak/pzf/sg; otherwise the machine plus its crew at the soldier price (A8). */
export function cardPrice(key) {
  if (key === 'strike') return 150_000;
  if (key === 'emp') return 100_000;
  if (key === 'gunship') return 1_500_000;
  if (key === 'nuke') return 1_000_000;
  if (TAC_NEW_PRICE[key]) return TAC_NEW_PRICE[key];
  if (SOLDIER_PRICE[key]) return SOLDIER_PRICE[key];
  if (WEAPONS[key]) return UNITS.sol.c + WEAPONS[key].c;
  const u = UNITS[key];
  if (!u) throw new Error(`unknown card ${key}`);
  return u.c + (u.crew ?? 0) * UNITS.sol.c;
}

/** New "Classic": the own price of emplacements (level 1) and tactical strikes; the atom bomb stays (Bene 26.12.2026); elsewhere the card price stays. */
export const ALT_PRICE = { mg: 50_000, pak: 50_000, flak: 60_000, mor: 75_000, camp: 25_000, wire: 5_000, strike: 100_000, emp: 50_000, gunship: 500_000 };
export const priceIn = (key, alt) => (alt ? ALT_PRICE[key] : undefined) ?? cardPrice(key);
/** From the cheapest to the dearest, in the bar and in the wiki (Bene 27.12.2026); the same price keeps the order of the list. */
export const byPrice = (keys, alt) => [...keys].sort((a, b) => priceIn(a, alt) - priceIn(b, alt));

/** Microchips a card costs on top of its price in money (Ben 16.12.2026, docs/packages/mikrochips.md). Set per unit, not derived from the tier: ask the human before giving or taking a chip price. Paid once when the card is ordered, 90 % back when it is taken out. */
export const CHIP_PRICE = { jav: 10, mini: 40, kol: 40, zar: 20, vol: 100, vos: 30, dro: 50, btr: 20, mas: 125, lob: 150, bmb: 150, dar: 200 };
/** A chip price only one faction pays: the spawn truck costs Terra Magnum 50 chips in the new Classic (a fifth of 250), the other two none (Bene 26.12.2026). */
const CHIP_PRICE_OF = { aegis: { spw: 250 } };
export const chipPrice = (key, fac) => CHIP_PRICE_OF[fac]?.[key] ?? CHIP_PRICE[key] ?? 0;
/** Scrap a card costs on top of its price in money: only the Rebels' improvised vehicles (Ben 17.12.2026). Ben 17.12.2026: Panzerkarre 1000, Planierpanzer 1200. A wreck holds 1 scrap per 10 hit points of the vehicle (`scrapOf` in sim.js). */
export const SCRAP_PRICE = { pkr: 1000, plz: 1200, dhe: 800, tec: 400 };
export const scrapPrice = (key) => SCRAP_PRICE[key] ?? 0;
/** What a side pays for a unit card: its faction can give a discount (a faction mod or the Rebels' research: 20 %, money and chips). The base price stays in cardPrice/chipPrice. */
export const RECRUIT = 0.85; // the Rebels' research 'recruit': every unit card 15 % cheaper, in money, chips and scrap (concept 18.12.2026: was 20 % for 300,000, now 15 % for 500,000)
const cut = (key, res) => (res?.recruit ? RECRUIT : 1);
/** Vehicle factory (res.fd = its level): every ground vehicle card (not infantry, not air) costs 5 % less per level; airfield (res.ad = its level): every air unit (planes, helicopters) 5 % less per level; no tiers (Bene 19.12.2026 later); money, chips and scrap alike (Ben 19.12.2026: first money only). */
const factCut = (key, res) => (UNITS[key] && !UNITS[key].air && res?.fd ? 1 - 0.05 * res.fd : 1) * (UNITS[key] && !UNITS[key].air && res?.hf ? 1 - res.hf : 1) * (UNITS[key]?.air && res?.ad ? 1 - 0.05 * res.ad : 1);
/** The discount of the vehicle factory and the airfield on a card, in whole percent (0, 5, 10, 15 ...): shown green next to the price. */
export const buildDiscount = (key, res) => Math.round((1 - factCut(key, res)) * 100);
/** New "Classic": the part of the card price a unit costs (squad.js). */
export const SPOT = 0.2;
/** New "Classic": units with a price of their own instead of a fifth of the card price (Bene 27.12.2026). */
export const ALT_UNIT = { uzi: 10_000, smu: 15_000, kol: 120_000, dro: 150_000, dar: 250_000, gue: 10_000, gur: 25_000, rsn: 20_000, grb: 5_000, dhe: 75_000, snk: 30_000, snp: 30_000, mol: 15_000, flame: 40_000, tgr: 80_000, ak: 10_000, rek: 10_000, eli: 40_000, jav: 40_000 }; // the last four: 29.12.2026
/** The price of a unit card before every discount: the card price, in a match with `res.spot` its part or the own price above (the bazaar lowers both). */
export const spotBase = (key, res) => (res?.spot ? (ALT_UNIT[key] !== undefined ? ALT_UNIT[key] / SPOT : cardPrice(key)) * res.spot : cardPrice(key));
/** `res.spot`: the part of every price a match without a standing order asks for (squad.js); it stands in the research of each player, like fd and ad. */
export const unitPrice = (key, fac, res) => wholeK(res, spotBase(key, res) * facMods(fac).disc * cut(key, res) * factCut(key, res) * (res?.ul ? XP.mark[(res.ul[key] ?? 1) - 1] : 1) * (res?.fit?.[key] ? fitFx(res.fit[key]).price : 1)); // ul: the level of each unit type (type-levels.js), a higher one costs more; fit: the modules of the workshop (fits.js) add to the price or take from it
// Classic Alternativ: unit prices are whole thousands, so that no card shows a comma (Bene 26.12.2026: the bazaar's 10 % made 10,8 K)
const wholeK = (res, v) => (res?.spot ? Math.max(1, Math.round(v / 1000)) * 1000 : Math.round(v));
export const unitScrap = (key, fac, res) => fac !== 'freedom' ? 0 : spotOf(res, scrapPrice(key) * facMods(fac).disc * cut(key, res) * factCut(key, res) * (res?.koenige && SCRAP_VEH.has(key) ? 0.75 : 1)); // 'koenige' (Schrottkönige): vehicle cards 25 % less scrap
const spotOf = (res, v) => (res?.spot ? Math.max(0, Math.ceil(v * res.spot - 1e-9)) : Math.round(v)); // never free
const SCRAP_VEH = new Set(['tec', 'pkr', 'plz', 'dhe']);
export const unitChips = (key, fac, res) => facMods(fac).noChips ? 0 : spotOf(res, chipPrice(key, fac) * facMods(fac).disc * cut(key, res) * factCut(key, res) * (res?.liefer ? 0.85 : 1)); // 'liefer' (Lieferverträge): all chip prices −15 %

const VIP_NAME = Object.fromEntries(Object.values(VIP).map((v) => [v.w, v]));
const OWN = { de: { flak: 'Luft\u00adabwehr\u00adsystem', spr: 'Spreng\u00adläufer', bku: 'Uzi-Biker', nin: 'Ninja', ak: 'Sturm\u00adsoldat', uzi: 'Hoodlum', pzf: 'Stinger', gl: 'Grena\u00addier', jav: 'Javelin', tec: 'Technical', bik: 'Macheten-Biker', snk: 'Ochotnik', gue: 'Guerillero', dhe: 'DIY-Helikopter', gur: 'Berittener Guerillero', mol: 'Molotow-Werfer', rkt: 'Panzerfaust', rpg: 'RPG-Schütze', vol: 'K2-Volga', dar: 'DARIA', tgr: 'Tigr', hmr: 'HUM-R', apc: 'B\u00fafalo', shm: 'Matador', hal: 'Halc\u00f3n', eli: 'Elitesoldat', sic: 'Sicario', smu: 'Schmuggler', erp: 'Erpresser', nar: 'Narco-Pickup', bos: 'Kartellboss', bsv: 'Boss-SUV', bun: 'Boss-Unterschlupf', wrb: 'Rekrutierungshaus', vos: 'Vostok-7', grb: 'Tunnelgräber', tun: 'Tunnel', tex: 'Großer Tunnelausgang', tux: 'Tunnelausgang', rek: 'Rekruten-Trupp', lob: 'Lobster', btr: 'BTR-97', bab: 'Babushka', zar: 'Zar', rsn: 'Heckenschütze', fco: 'Franco\u00adtirador', pkr: 'Panzerkarre', plz: 'Planierpanzer', med: 'Sanitäts-LKW', rad: 'Radar-LKW', spw: 'Spawn-LKW', sg: 'Schrot', bmb: 'Nordstar', dro: 'Cobra', mini: 'Mosquito', pak: 'Panzer\u00adabwehr', strike: 'Luft\u00adschlag', emp: 'EMP', gunship: 'Gunship', nuke: 'Atom\u00adbombe', para: 'Fall\u00adschirm\u00adabwurf', recon: 'Radar\u00adauf\u00adklärung', drive: 'Drive-by-\u00adÜberfall', mines: 'Minen\u00adfeld', flame: 'Scorcher', snp: 'Scharf\u00adschütze', mgx: 'Befestigtes MG-Nest', camp: 'Sammellager', wire: 'Stacheldraht', bag: 'Sandsäcke', hes: 'HESCO-Bastion' }, en: { flak: 'Air defense system', spr: 'Bomb runner', bku: 'Uzi biker', nin: 'Ninja',  bag: 'Sandbags', hes: 'HESCO bastion', wire: 'Barbed wire', nuke: 'Atom bomb', para: 'Para\u00adchute drop', recon: 'Radar scan', drive: 'Drive-by', mines: 'Mine\u00adfield', gunship: 'Gunship', emp: 'EMP', mgx: 'Fortified MG nest', ak: 'Assault trooper', uzi: 'Hoodlum', pzf: 'Stinger', gl: 'Grenadier', bmb: 'Nordstar', dro: 'Cobra', mini: 'Mosquito', jav: 'Javelin', tec: 'Technical', bik: 'Machete Biker', snk: 'Ochotnik', gue: 'Guerrillero', dhe: 'DIY helicopter', gur: 'Mounted Guerrillero', mol: 'Molotov thrower', rkt: 'Panzerfaust', rpg: 'RPG trooper', vol: 'K2-Volga', dar: 'DARIA', tgr: 'Tigr', hmr: 'HUM-R', apc: 'B\u00fafalo', shm: 'Matador', hal: 'Halc\u00f3n', eli: 'Elite soldier', sic: 'Sicario', smu: 'Smuggler', erp: 'Racketeer', nar: 'Narco pickup', bos: 'Cartel boss', bsv: 'Boss SUV', bun: 'Boss hideout', wrb: 'Recruiting house', vos: 'Vostok-7', grb: 'Tunnel digger', tun: 'Tunnel', tex: 'Large tunnel exit', tux: 'Tunnel exit', rek: 'Recruit squad', btr: 'BTR-97', bab: 'Babushka', zar: 'Zar', rsn: 'Hedge sniper', fco: 'Franco\u00adtirador', pkr: 'Armoured jalopy', plz: 'Dozer tank', med: 'Field ambulance', rad: 'Radar truck', spw: 'Spawn truck', sg: 'Shotgun', strike: 'Air strike', flame: 'Scorcher', snp: 'Sniper', camp: 'Rally camp' } };

/** The look a unit is drawn with: what `buildUnit` gets as weapon. The recruits are Hoodlum soldiers in four different outfits (by id). */
const lvOf = (u) => ((u.xl ?? u.tl) > 1 ? '~' + (u.xl ?? u.tl) : ''); // tl: the level of a card in "Tauziehen" // the look of level II and III of the new "Classic" (model-level.js, model-level-veh.js)
export const skinOf = (u) => (u.ft ? (skin0(u) || '') + '#' + u.ft : skin0(u)); // '#long.heavy': the modules of the workshop (fits.js), seen on the model
const skin0 = (u) => (u.vf ? '@' + u.vf /* the car of a VIP (vip.js) */ : u.card === 'rek' ? 'rek' + (u.id % 4) + lvOf(u) : (u.roof !== undefined || u.safe ? 'roof' : '') /* u.safe: on a head quarters of Tauziehen */ + (u.lv > 1 ? 'L' + u.lv : '') || (u.xl > 1 ? (u.w || '') + lvOf(u) : u.w)); // 'roof': the compact model of an emplacement on a house

/** Display name (de/en only). */
/** What stands over a unit one clicks: like its card, but the men of the recruit squad are "Rekruten", not assault troopers with the same rifle (Bene 01.01.2027). */
export const unitName = (u, lang) => (u.vf ? vipText(u.vf, lang)[u.t === 'bun' ? 'hide' : 'car'] /* the car and the hideout of a VIP (vip.js) */ : u.card === 'rek' ? (lang === 'de' ? 'Rekruten' : 'Recruits') : cardName(u.w || u.t, lang));
export function cardName(key, lang) {
  const l = lang === 'de' ? 'de' : 'en';
  if (OWN[l][key]) return OWN[l][key];
  if (VIP_NAME[key]) return VIP_NAME[key][l].who;
  const t = TEXT[l];
  const v = t.u?.[key] ?? t[key];
  return Array.isArray(v) ? v[0] : String(v ?? key);
}

/** Card key -> icon name of tablet-icons.js. */
export const CARD_ICON = { dar: 'artillery', apc: 'tank', shm: 'tank', hal: 'helicopter', bos: 'uzi', nar: 'tank', erp: 'uzi', smu: 'uzi', eli: 'ak47', sic: 'ak47', bab: 'artillery', snk: 'sniper', rsn: 'sniper', fco: 'sniper', pkr: 'tank', plz: 'tank', gue: 'ak47', dhe: 'helicopter', gur: 'ak47', grb: 'uzi', mol: 'grenade', rkt: 'javelin', rpg: 'javelin', vol: 'tank', vos: 'helicopter', tgr: 'tank', hmr: 'tank', tun: 'bunker', tex: 'bunker', btr: 'tank', lob: 'flame', wire: 'bunker', ak: 'ak47', pzf: 'pzf', sg: 'shotgun', uzi: 'uzi', gl: 'grenade', jav: 'javelin', flame: 'flame', strike: 'airstrike', emp: 'emp', gunship: 'gunship', nuke: 'nuke', para: 'para', recon: 'recon', drive: 'motorbike', mines: 'mines', snp: 'sniper', kol: 'tank', zar: 'tank', mas: 'mastodon', dro: 'helicopter', bmb: 'airstrike', mini: 'minigun_tank', tec: 'technical', bik: 'motorbike', rek: 'recruit', pio: 'pioneer', med: 'ambulance', rad: 'radar_truck', spw: 'technical', mor: 'artillery', mgx: 'mgnest', mg: 'mgnest', pak: 'atgun', camp: 'camp' };
