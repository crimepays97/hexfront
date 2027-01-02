// boons.js - what a house of the town gives the side that holds it, besides its points (Bene 26.12. and 30.12.2026). One table for the rules (plaza.js) and for every display
// (house-win.js, sit-info.js, situation-ui.js, post-mark.js, goal-pick.js, money-info.js): a new bonus house is a line here and `boon: '<key>'` at its building in the map.
// Pure data, no DOM. Rules read: heal (HP per second for every unit), cheap (share off every unit price), veh (share off every ground vehicle), oil (per second), xp (more commander XP),
// cash ($ per second), guard (seconds longer that the enemy needs for each house the side holds). Several houses of one kind add up, only guard does not. small: no arrow, no warning. n: the German article (m, f, n), for the sentences.
const P = {
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', hall: '<path d="M3 9l2-5h14l2 5a3 3 0 0 1-3 2 3 3 0 0 1-3-2 3 3 0 0 1-6 0 3 3 0 0 1-3 2 3 3 0 0 1-3-2zm2 4h14v8h-5v-5h-4v5H5z"/>',
  works: '<path d="M3 21V10l5 3v-3l5 3v-3l3 2V3h3l1 9v9zm3-3h3v-2H6zm5 0h3v-2h-3zm5 0h2v-2h-2z"/>', heat: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>',
  book: '<path d="M12 3l11 5-11 5L1 8zm-6 9.500l6 2.700 6-2.700V17c-3 3-9 3-12 0zM21 10h1.500v7H21z"/>', gate: '<path d="M2 9l10-6 10 6v12h-3v-9H5v9H2zm5 5h10v2H7zm0 4h10v3H7z"/>', fort: '<path d="M3 21V4h3v3h3V4h2v3h2V4h2v3h3V4h3v17h-7v-5a2 2 0 0 0-4 0v5z"/>', bolt: '<path d="M13 2L5 14h6l-1 8 9-13h-6z"/>', cup: '<path d="M4 8h13v2h2a3 3 0 0 1 0 6h-2.300A6.500 6.500 0 0 1 4 14zm13 4v2h2a1 1 0 0 0 0-2zM3 20h15v2H3zM8 2c1.500 1.500-1 2.500.500 4.500M12 2c1.500 1.500-1 2.500.500 4.500"/>',
};
export const BOONS = {
  hospital: { heal: 1, n: 'n', icon: P.cross, pic: 'hospital', dock: 'hosp', de: 'Krankenhaus', en: 'Hospital' },
  bazaar: { cheap: 0.1, n: 'f', icon: P.hall, pic: 'market', de: 'Basarhalle', en: 'Bazaar' },
  shop: { cheap: 0.1, n: 'n', icon: P.hall, de: 'Kaufhaus', en: 'Department store' },
  factory: { veh: 0.1, n: 'f', icon: P.works, de: 'Fabrik', en: 'Factory' },
  boiler: { oil: 2, n: 'n', icon: P.heat, de: 'Kesselhaus', en: 'Boiler house' },
  school: { xp: 0.1, n: 'f', icon: P.book, de: 'Schule', en: 'School' },
  garage: { cash: 50, small: 1, n: 'f', icon: P.gate, de: 'Garagenreihe', en: 'Row of garages' },
  sub: { cash: 100, small: 1, n: 'n', icon: P.bolt, de: 'Trafohaus', en: 'Transformer house' },
  cafe: { cash: 500, n: 'n', icon: P.cup, de: 'Café La Paloma', en: 'Café La Paloma' }, // Bene 02.01.2027, docs/features/cafe-la-paloma.md
  citadel: { guard: 3, n: 'f', icon: P.fort, pic: 'citadel', de: 'Zitadelle', en: 'Citadel' }, // the garrison (Bene 01.01.2027), docs/features/citadel-garnison.md
  // pick: what the map editor offers for any building that is taken but no home (Bene 01.01.2027; map-town.js pickable). Tied to no building, so the name says what the place is good for (names and the 100 $ chosen by the AI).
  gHeal: { heal: 1, pick: 1, n: 'n', icon: P.cross, de: 'Lazarett', en: 'Field hospital' },
  gCheap: { cheap: 0.1, pick: 1, n: 'm', icon: P.hall, de: 'Markt', en: 'Market' },
  gVeh: { veh: 0.1, pick: 1, n: 'f', icon: P.works, de: 'Werkstatt', en: 'Workshop' },
  gOil: { oil: 2, pick: 1, n: 'n', icon: P.heat, de: 'Öllager', en: 'Oil store' },
  gXp: { xp: 0.1, pick: 1, n: 'f', icon: P.book, de: 'Akademie', en: 'Academy' },
  gCash: { cash: 100, pick: 1, n: 'f', icon: P.bolt, de: 'Geldquelle', en: 'Source of money' },
};
/** The lines the map editor offers, and the word for "gives nothing". */
export const PICKS = Object.keys(BOONS).filter((k) => BOONS[k].pick), NO_BOON = 'none';
/** A map may hold many such places: prices fall by no more than this share (chosen by the AI), or units would be free. */
export const MAX_OFF = 0.5;
const FIELDS = ['heal', 'cheap', 'veh', 'oil', 'xp', 'cash', 'guard'];
/** The picture of such a house: on the map Vostokgorod (ost) a view of the house that stands there. No bazaar and no citadel stand there, so they have no such view. */
export const boonPic = (key, ost) => (BOONS[key].pick ? null : ost && key !== 'bazaar' && key !== 'citadel' ? `/img/op/ost-${key}.webp` : BOONS[key].pic ? `/img/op/${BOONS[key].pic}.webp` : null);
/** The bonus of a building (a line of BOONS), or null (also when its map takes it away: NO_BOON). The maps before Vostokgorod name their two by the model. */
export const boonKey = (c) => c?.boon === NO_BOON ? null : c?.boon ?? (c?.model === 'hospital' || c?.model === 'bazaar' ? c.model : null);
/** What a side holds, added up: { heal, cheap, veh, oil, xp, cash, guard, n: { key: how many } }. */
export function boonSum(keys) {
  const out = { heal: 0, cheap: 0, veh: 0, oil: 0, xp: 0, cash: 0, guard: 0, n: {} };
  for (const k of keys) { out.n[k] = (out.n[k] ?? 0) + 1; for (const f of FIELDS) out[f] = f === 'guard' ? Math.max(out[f], BOONS[k][f] ?? 0) : out[f] + (BOONS[k][f] ?? 0); }
  out.cheap = Math.min(MAX_OFF, out.cheap); out.veh = Math.min(MAX_OFF, out.veh);
  return out;
}
export const boonTitle = (key, lang) => BOONS[key][lang === 'de' ? 'de' : 'en'];
const W = {
  de: { heal: ['Einheiten heilen', 'HP/s'], cheap: ['Alle Einheiten kosten'], veh: ['Bodenfahrzeuge kosten'], oil: ['Ölförderung', 'Öl/s'], xp: ['Commander-XP'], cash: ['Einkommen', '$/s'], guard: ['Gegner brauchen je Haus', 's'] },
  en: { heal: ['Units heal', 'HP/s'], cheap: ['All units cost'], veh: ['Ground vehicles cost'], oil: ['Oil output', 'oil/s'], xp: ['Commander XP'], cash: ['Income', '$/s'], guard: ['Enemies need per house', 's'] },
};
/** The gift of one such house as [what, number] for a row of a window. times: how many of them. */
export function boonRow(key, lang, times = 1) {
  const f = FIELDS.find((x) => BOONS[key][x]), v = f === 'cheap' || f === 'veh' ? Math.min(MAX_OFF, BOONS[key][f] * times) : BOONS[key][f] * (f === 'guard' ? 1 : times), w = W[lang === 'de' ? 'de' : 'en'][f];
  return [w[0], f === 'cheap' || f === 'veh' ? `−${Math.round(v * 100)} %` : f === 'xp' ? `+${Math.round(v * 100)} %` : `+${v} ${w[1]}`];
}
/** The same as one line: "Wer es hält: Einheiten heilen +1 HP/s". */
export const boonLine = (key, lang) => `${lang === 'de' ? `Wer ${{ m: 'ihn', f: 'sie', n: 'es' }[BOONS[key].n]} hält` : 'Holder'}: ${boonRow(key, lang).join(' ')}`;
