// fits.js - the workshop "Werkstatt" (Bene 31.12.2026, docs/features/werkstatt.md): what a player bolts onto his unit types before a match of the new "Classic".
// Pure data and rules without imports (sim.js, rt.js, the server and the menu all read it). A fit is a code: the ids of its modules joined by '.', in the order of the slots.
// Every unit type has places (slots); in each one stands the standard or one module. A module changes numbers AND the price of the unit in the match (Bene: "Preis im Match").
// Tech modules only fit into a unit type that got one of the TECH_SLOTS of the army (Bene: "Armee-Budget"). One fit per type is taken into the match.
// All numbers chosen by the AI (the sheet lists them); the picking happens on the model in the show room (unit-stage-view.js), the looks are in model-fit.js and model-level-veh.js.

/** Tech slots of one faction's army: so many unit types can carry a tech module. */
export const TECH_SLOTS = 6;
/** The places of a class, in the order they are shown and written into a code. t = the tech slot. */
export const FIT_SLOTS = { inf: ['w', 'a', 'p', 'e', 't'], veh: ['w', 'b', 'e', 't'], air: ['w', 'b', 't'] };
const INF = new Set(['uzi', 'ak', 'flame', 'rpg', 'gl', 'snp', 'snk', 'rsn', 'gue', 'gur', 'grb', 'mol', 'rkt', 'smu', 'erp', 'sic', 'eli', 'fco', 'jav', 'rek']);
const AIR = new Set(['dhe', 'hal', 'dro', 'vos']);
const VEH = new Set(['tec', 'tgr', 'nar', 'hmr', 'bik', 'btr', 'pkr', 'mini', 'apc', 'shm', 'kol', 'zar', 'plz', 'bab', 'dar', 'mas', 'lob', 'vol']);
/** 'inf', 'veh', 'air', or null for a card the workshop does not know (the boss, the trucks without a weapon, the bomber: it always flies and drops the same). */
export const fitClass = (key) => (INF.has(key) ? 'inf' : AIR.has(key) ? 'air' : VEH.has(key) ? 'veh' : null);
/** How an infantry weapon works: the names of the weapon modules follow it, and not every module fits every kind. */
const LAUNCH = new Set(['rpg', 'rkt', 'jav', 'gl']), FIRE = new Set(['flame', 'mol']);
export const gunKind = (key) => (LAUNCH.has(key) ? 'launcher' : FIRE.has(key) ? 'fire' : 'gun');
/** Cards without the weapon place: the weapon does not follow the numbers a module changes (the biker's blade; the rockets of the three launch vehicles keep their own clock and load). */
const NO_WEAPON = new Set(['bik', 'bab', 'vol', 'dar']);

/** The modules. s: slot, c: classes, fx: what it changes, price: part of the unit's price it adds (negative: cheaper), only: the kinds of infantry weapon it fits.
 *  fx: dm damage x, rof shots per time x, rm range x, sm speed x, hp health x, pz armour +, pen penetration +, sight sight x, hide: seen only from this part of the distance,
 *  fuel oil x, regen: part of the full health per second while nobody has hit it for FIT.calm seconds. */
export const MODULES = {
  // --- infantry: weapon
  long: { s: 'w', c: ['inf'], fx: { rm: 1.2, rof: 0.85 }, price: 0.05 },
  short: { s: 'w', c: ['inf'], fx: { rof: 1.25, rm: 0.8 }, price: 0 },
  ap: { s: 'w', c: ['inf'], fx: { pen: 5, dm: 0.9 }, price: 0.05, only: ['gun'] },
  // --- infantry: attachment
  scope: { s: 'a', c: ['inf'], fx: { sight: 1.3 }, price: 0.05 },
  drum: { s: 'a', c: ['inf'], fx: { rof: 1.15, sm: 0.95 }, price: 0.05, only: ['gun'] },
  // --- infantry: armour
  light: { s: 'p', c: ['inf'], fx: { sm: 1.15, hp: 0.8 }, price: -0.1 },
  heavy: { s: 'p', c: ['inf'], fx: { hp: 1.3, pz: 1, sm: 0.85 }, price: 0.2 },
  // --- infantry: equipment
  medkit: { s: 'e', c: ['inf'], fx: { regen: 0.03 }, price: 0.1 },
  ghillie: { s: 'e', c: ['inf'], fx: { hide: 0.65, sm: 0.95 }, price: 0.1 },
  // --- infantry: tech
  exo: { s: 't', c: ['inf'], fx: { sm: 1.2, hp: 1.2 }, price: 0.15 },
  smart: { s: 't', c: ['inf'], fx: { rof: 1.15, rm: 1.1 }, price: 0.15 },
  drone: { s: 't', c: ['inf'], fx: { sight: 1.6 }, price: 0.1 },
  // --- vehicles and aircraft: weapon
  longgun: { s: 'w', c: ['veh', 'air'], fx: { rm: 1.15, rof: 0.9 }, price: 0.05 },
  bigcal: { s: 'w', c: ['veh', 'air'], fx: { dm: 1.25, pen: 5, rof: 0.8 }, price: 0.1 },
  autoload: { s: 'w', c: ['veh', 'air'], fx: { rof: 1.2, rm: 0.9 }, price: 0.05 },
  // --- vehicles and aircraft: build
  lite: { s: 'b', c: ['veh', 'air'], fx: { sm: 1.2, hp: 0.8, fuel: 0.8 }, price: -0.1 },
  plated: { s: 'b', c: ['veh', 'air'], fx: { hp: 1.25, pz: 3, sm: 0.85, fuel: 1.2 }, price: 0.2 },
  // --- vehicles: equipment
  tools: { s: 'e', c: ['veh'], fx: { regen: 0.015 }, price: 0.1 },
  net: { s: 'e', c: ['veh'], fx: { hide: 0.65, sm: 0.95 }, price: 0.1 },
  // --- vehicles and aircraft: tech
  aps: { s: 't', c: ['veh', 'air'], fx: { pz: 5, hp: 1.1 }, price: 0.2 },
  fcs: { s: 't', c: ['veh', 'air'], fx: { rof: 1.15, rm: 1.1 }, price: 0.15 },
  thermal: { s: 't', c: ['veh', 'air'], fx: { sight: 1.6 }, price: 0.1 },
  turbo: { s: 't', c: ['veh', 'air'], fx: { sm: 1.25, fuel: 1.25 }, price: 0.1 },
};
export const FIT = { calm: 5, every: 30 }; // regen: seconds without a hit before it starts, and every so many ticks it is added

/** The modules a card can take into `slot`, in the order of MODULES. */
export function slotMods(key, slot) {
  const cls = fitClass(key); if (!cls || !FIT_SLOTS[cls].includes(slot) || (slot === 'w' && NO_WEAPON.has(key))) return [];
  const kind = cls === 'inf' ? gunKind(key) : null;
  return Object.keys(MODULES).filter((id) => { const m = MODULES[id]; return m.s === slot && m.c.includes(cls) && (!m.only || m.only.includes(kind)); });
}
/** The places of a card that hold at least one module: [slot, ...]. Empty: the card has no workshop. */
export const slotsOf = (key) => (FIT_SLOTS[fitClass(key)] ?? []).filter((s) => slotMods(key, s).length);
export const fitable = (key) => slotsOf(key).length > 0;

/** A fit as { slot: id }, from its code; what does not belong to the card is left out. */
export function fitParts(key, code) {
  const out = {};
  if (typeof code !== 'string' || code.length > 64) return out;
  for (const id of code.split('.')) { const m = Object.hasOwn(MODULES, id) ? MODULES[id] : null; if (m && out[m.s] === undefined && slotMods(key, m.s).includes(id)) out[m.s] = id; }
  return out;
}
/** The code of { slot: id }: the ids in the order of the slots; '' is the standard. */
export const fitCode = (key, parts) => slotsOf(key).map((s) => parts[s]).filter(Boolean).join('.');
/** The clean code of a card: only modules that fit, one per slot, in order. */
export const cleanFit = (key, code) => fitCode(key, fitParts(key, code));
export const hasTech = (code) => typeof code === 'string' && code.split('.').some((id) => MODULES[id]?.s === 't');

const FX = new Map([['', null]]);
/** Everything a code changes, added up: { dm, rof, rm, sm, hp, sight, hide, fuel (factors, 1 when untouched), pz, pen, regen (sums), price (factor on the unit's price) }, or null for the standard. */
export function fitFx(code) {
  if (!code) return null;
  let o = FX.get(code); if (o !== undefined) return o;
  o = { dm: 1, rof: 1, rm: 1, sm: 1, hp: 1, sight: 1, hide: 1, fuel: 1, pz: 0, pen: 0, regen: 0, price: 1 };
  let any = false, add = 0;
  for (const id of code.split('.')) {
    const m = Object.hasOwn(MODULES, id) ? MODULES[id] : null; if (!m) continue; any = true; add += m.price;
    for (const k in m.fx) { if (k === 'pz' || k === 'pen' || k === 'regen') o[k] += m.fx[k]; else o[k] *= m.fx[k]; }
  }
  o.price = Math.max(0.5, 1 + add); // the parts are added, not multiplied: what the windows show adds up to the price
  if (!any) o = null;
  if (FX.size < 4096) FX.set(code, o);
  return o;
}
/** The fits a side takes into a match: { card: code } of clean codes for the cards in `cards` (the faction's, in a fixed order), with at most TECH_SLOTS tech modules: the first ones in that order keep theirs. */
export function matchFits(raw, cards) {
  const out = {}; let tech = 0;
  if (!raw || typeof raw !== 'object') return out;
  for (const key of cards) {
    if (!Object.hasOwn(raw, key)) continue;
    const p = fitParts(key, raw[key]);
    if (p.t && ++tech > TECH_SLOTS) delete p.t;
    const code = fitCode(key, p); if (code) out[key] = code;
  }
  return out;
}
/** What a browser may send (server): { faction: { card: code } } with known shapes and bounded sizes; the rules clean the rest when the match is made (matchFits). */
export function cleanFits(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {}; let n = 0;
  for (const fac of Object.keys(raw).slice(0, 8)) {
    const set = raw[fac]; if (!/^[a-z]{1,12}$/.test(fac) || !set || typeof set !== 'object' || Array.isArray(set)) continue;
    const one = {};
    for (const key of Object.keys(set).slice(0, 64)) { if (!fitClass(key)) continue; const code = cleanFit(key, set[key]); if (code) { one[key] = code; n++; } }
    if (Object.keys(one).length) out[fac] = one;
  }
  return n ? out : null;
}

/** The words. Names by infantry weapon kind where they differ; the numbers are never written here, the windows read them from MODULES. */
const NAMES = {
  de: { long: { gun: 'Langer Lauf', launcher: 'Weitschuss-Treibsatz', fire: 'Druckdüse' }, short: { gun: 'Kurzer Lauf', launcher: 'Schnelllader', fire: 'Breitdüse' }, ap: 'Hartkern-Munition', scope: 'Zielfernrohr', drum: 'Trommelmagazin', light: 'Leichte Weste', heavy: 'Schwere Panzerung', medkit: 'Verbandszeug', ghillie: 'Tarnumhang',
    exo: 'Exoskelett', smart: 'Smart-Visier', drone: 'Aufklärungsdrohne', longgun: 'Langrohr', bigcal: 'Schweres Kaliber', autoload: 'Schnelllader', lite: 'Leichtbau', plated: 'Zusatzpanzerung', tools: 'Bordwerkzeug', net: 'Tarnnetz', aps: 'Aktivschutz', fcs: 'Feuerleitrechner', thermal: 'Wärmebildgerät', turbo: 'Turbolader' },
  en: { long: { gun: 'Long barrel', launcher: 'Long-range charge', fire: 'Pressure nozzle' }, short: { gun: 'Short barrel', launcher: 'Quick loader', fire: 'Wide nozzle' }, ap: 'Hard-core rounds', scope: 'Scope', drum: 'Drum magazine', light: 'Light vest', heavy: 'Heavy armor', medkit: 'First-aid kit', ghillie: 'Ghillie cloak',
    exo: 'Exoskeleton', smart: 'Smart sight', drone: 'Scout drone', longgun: 'Long gun', bigcal: 'Heavy caliber', autoload: 'Autoloader', lite: 'Light build', plated: 'Add-on armor', tools: 'Tool kit', net: 'Camouflage net', aps: 'Active protection', fcs: 'Fire control', thermal: 'Thermal sight', turbo: 'Turbocharger' },
};
const SLOT_NAMES = { de: { w: 'Bewaffnung', a: 'Aufsatz', p: 'Panzerung', b: 'Bauart', e: 'Ausrüstung', t: 'Tech', std: 'Standard' }, en: { w: 'Weapon', a: 'Attachment', p: 'Armor', b: 'Build', e: 'Equipment', t: 'Tech', std: 'Standard' } };
export function modName(id, lang, key) { const n = (NAMES[lang] ?? NAMES.en)[id]; return typeof n === 'string' ? n : n?.[fitClass(key) === 'inf' ? gunKind(key) : 'gun'] ?? id; }
export const slotName = (slot, lang) => (SLOT_NAMES[lang] ?? SLOT_NAMES.en)[slot] ?? slot;
/** The changes of a module as rows for a window: [stat, text, good] with stat = dmg | cd | range | speed | hp | armorVal | penVal | sight | hide | fuel | regen | price. `good`: is it in the player's favour. */
export function modRows(id) {
  const m = MODULES[id], f = m.fx, pct = (v) => (v > 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + ' %', rows = [];
  if (f.dm) rows.push(['dmg', pct(f.dm), f.dm > 1]);
  if (f.rof) rows.push(['cd', pct(f.rof), f.rof > 1]);
  if (f.rm) rows.push(['range', pct(f.rm), f.rm > 1]);
  if (f.sm) rows.push(['speed', pct(f.sm), f.sm > 1]);
  if (f.hp) rows.push(['hp', pct(f.hp), f.hp > 1]);
  if (f.pz) rows.push(['armorVal', '+' + f.pz, true]);
  if (f.pen) rows.push(['penVal', '+' + f.pen, true]);
  if (f.sight) rows.push(['sight', pct(f.sight), true]);
  if (f.hide) rows.push(['hide', '−' + Math.round((1 - f.hide) * 100) + ' %', true]);
  if (f.regen) rows.push(['regen', '+' + (f.regen * 100).toLocaleString('en', { maximumFractionDigits: 1 }) + ' %/s', true]);
  if (f.fuel) rows.push(['fuel', pct(f.fuel), f.fuel < 1]);
  if (m.price) rows.push(['price', (m.price > 0 ? '+' : '−') + Math.round(Math.abs(m.price) * 100) + ' %', m.price < 0]);
  return rows;
}
const STAT_NAMES = {
  de: { dmg: 'Schaden', cd: 'Feuerrate', range: 'Reichweite', speed: 'Tempo', hp: 'Leben', armorVal: 'Panzerung', penVal: 'Durchschlag', sight: 'Sicht', hide: 'Sichtbarkeit', regen: 'Regeneration', fuel: 'Ölverbrauch', price: 'Preis' },
  en: { dmg: 'Damage', cd: 'Rate of fire', range: 'Range', speed: 'Speed', hp: 'Health', armorVal: 'Armor', penVal: 'Penetration', sight: 'Sight', hide: 'Visibility', regen: 'Regeneration', fuel: 'Oil use', price: 'Price' },
};
export const statName = (stat, lang) => (STAT_NAMES[lang] ?? STAT_NAMES.en)[stat] ?? stat;
/** One module in words, for the unit window: "+20 % Reichweite, −15 % Feuerrate". */
export const modLine = (id, lang) => modRows(id).map(([k, v]) => `${v} ${statName(k, lang)}`).join(', ');
/** The rows of a whole fit that no main number of the card shows (sight, visibility, regeneration): [stat, text]. */
export function fitExtras(code) {
  const f = fitFx(code), out = []; if (!f) return out;
  const pct = (v) => (v > 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + ' %';
  if (f.sight !== 1) out.push(['sight', pct(f.sight)]);
  if (f.hide !== 1) out.push(['hide', pct(f.hide)]);
  if (f.regen) out.push(['regen', '+' + (f.regen * 100).toLocaleString('en', { maximumFractionDigits: 1 }) + ' %/s']);
  return out;
}
