// site-info.js - the buildings of the game in words and numbers for the wiki and its show room (Bene 27.12.2026). All numbers come from the rules, of the new "Classic". The models: site-model.js.
import { buildPrice, oilCostOf, oilRatesOf, oilSellOf, RT } from './rt.js';
import { facMods } from './factions.js';
import { vipText } from './vip.js';
import { BOON } from './plaza.js';
import { boonRow, boonTitle } from './boons.js';
import { HOUSE } from './houses.js';
import { POST } from './outpost.js';
import { postGift, postName } from './post-mark.js';
import { UNITS } from './sim.js';
import { cardName } from './rt-cards.js';
import { yardText } from './yard.js';
import { REC } from './recruit-house.js';

/** Everything on the field that can be taken, and the building of the map editor that shows it (site-model.js): houses by what they pay, the posts, then every bonus house of boons.js. A new bonus house needs its line here (test/site-info.test.ts). */
const PLAIN = { home: [1, 'Kleines Haus', 'Small house'], block: [HOUSE.value.big, 'Großes Haus', 'Large house'], works: [HOUSE.value.industry, 'Industrie', 'Industry'] };
const POSTS = { fuel: POST.secs, mast: POST.mastSecs, tower: POST.towerSecs };
const TOWN = { home: 'house22', block: 'tower', works: 'sawHall', fuel: 'fuelStation', mast: 'radioMast', tower: 'bigMast', citadel: 'citadel', hospital: 'hospital', bazaar: 'bazaar', cafe: 'paloma', shop: 'eastShop', factory: 'eastFactory', boiler: 'eastBoiler', school: 'eastSchool', garage: 'eastGarages', sub: 'eastSub' };
export const townAsset = (key) => TOWN[key];
export const TOWN_SITES = Object.keys(TOWN), isTown = (key) => key in TOWN;
export const SITE_KEYS = ['hq', 'oil', 'chip', 'sat', 'fact', 'air', 'meth', 'bun', 'wrb', ...TOWN_SITES];
export const isSite = (key) => SITE_KEYS.includes(key);
/** The buildings in the yard of a faction, in the order of the building bar (yard.js yardCards). */
export const sitesOf = (fac) => SITE_KEYS.slice(0, 7).filter((k) => (RT.fog || k !== 'sat') && (k !== 'meth' || fac === 'cartel') && (k !== 'chip' || !['cartel', 'krasny', 'freedom'].includes(fac)));
/** How many levels a building has; 1 = none to choose. */
export const siteLevels = (key, fac) => ({ oil: facMods(fac).oilMax, chip: RT.chipCost.length, fact: RT.factMax, air: 1 + RT.airMax, meth: RT.methMax })[key] ?? 1;

/** -> { name, sub, what, rows: [[label, value]], price: $ of this level (0 = none to pay), first: is it the price of the building itself }. */
export function siteText(key, fac, lang, lv = 1) {
  const de = lang === 'de', L = (a, b) => (de ? a : b), n = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US', { maximumFractionDigits: 3 }), y = yardText(lang), rows = [];
  const own = { alt: true, factions: [fac], fac: [facMods(fac)] }, build = () => buildPrice(own, 0, key), up = (first, list) => (lv > 1 ? list[lv - 1] : first), secs = [L('Bauzeit', 'Build time'), `${n(RT.buildTicks / 60)} s`], every = L('je Sekunde', 'per second');
  const vip = vipText(fac, lang);
  let what = '', price = 0, name = key === 'bun' ? vip.hide : isTown(key) ? (PLAIN[key] ? PLAIN[key][de ? 1 : 2] : POSTS[key] ? postName(key, lang) : boonTitle(key, lang)) : key === 'hq' ? y.hqName : UNITS[key] ? cardName(key, lang) : y[key];
  if (key === 'hq') what = L('Steht von Beginn an in deiner Basis. Hier läuft die Forschung deiner Fraktion.', "Stands in your base from the start. Your faction's research runs here.");
  if (key === 'oil') { price = oilCostOf(fac, true)[lv - 1]; what = L('Fördert Öl. Fahrzeuge verbrauchen es, den Rest kannst du verkaufen.', 'Pumps oil. Vehicles burn it, the rest can be sold.'); rows.push([L('Förderung', 'Output'), `${n(oilRatesOf(fac, true)[lv])} ${L('Öl', 'oil')} ${every}`], [L('Verkaufspreis', 'Sale price'), `${n(RT.oilPrice * oilSellOf(fac, true))} $ ${L('je Öl', 'per oil')}`]); }
  if (key === 'chip') { price = RT.chipCost[lv - 1]; what = L('Stellt Mikrochips her. Viele Fahrzeuge brauchen sie.', 'Makes microchips. Many vehicles need them.'); rows.push([L('Produktion', 'Output'), `${n(RT.chipRate[lv] * facMods(fac).chipMul)} ${every}`]); }
  if (key === 'sat') { price = build(); what = L('Hier kaufst du die GNSS-Lizenz: Solange sie läuft, liegt kein Kriegsnebel über der gegnerischen Hälfte.', 'Buy the GNSS licence here: while it runs there is no fog of war over the enemy half.'); rows.push([L('GNSS-Lizenz', 'GNSS licence'), `${n(RT.gnssCost * (facMods(fac).gnss ?? 1))} $ ${every}`], secs); }
  if (key === 'fact') { price = up(build(), RT.factCost); what = L('Macht alle Bodenfahrzeuge billiger.', 'Makes all ground vehicles cheaper.'); rows.push([L('Rabatt', 'Discount'), `${5 * lv} %`], secs); }
  if (key === 'air') { price = lv > 1 ? RT.airCost : build(); what = L('Macht alle Lufteinheiten billiger. Bomber landen hier zum Nachladen.', 'Makes all air units cheaper. Bombers land here to reload.'); rows.push([L('Rabatt', 'Discount'), `${5 * lv} %`], [L('Landeplätze', 'Landing places'), lv], secs); }
  if (key === 'meth') { price = up(build(), RT.methCost); what = L(`Stellt Diamantensplitter her. Schmuggler bringen sie ins Schmuggler-Lager; zurück an deiner Linie gibt es ${n(RT.shardValue)} $ je Splitter.`, `Makes diamond shards. Smugglers carry them to the smuggler warehouse; back at your line each one pays $${n(RT.shardValue)}.`); rows.push([L('Ein Splitter alle', 'One shard every'), `${n(RT.shardTicks[lv] / 60)} s`], [L('Unterhalt', 'Upkeep'), `${n(RT.methUpkeep[lv])} $ ${every}`], secs); }
  if (key === 'bun') { what = L(`Entsteht auf dem Haus, das der ${vip.who} betritt. Der ${vip.who} stirbt nur, wenn das Versteck fällt. Gegner sehen und beschießen ihn auch über Häuser hinweg.`, `Rises on the house the VIP steps into. He only dies when the hideout falls. Enemies see it and shoot at it across houses.`); rows.push([L('Leben', 'Health'), n(UNITS.bun.hp)]); }
  if (key === 'wrb') { price = REC.price; what = L('Umbau eines gehaltenen Hauses. Alle neuen Einheiten kommen dort heraus statt in der Basis. Solange es steht, kann der Gegner das Haus nicht einnehmen. Ist es zerstört, fällt der Spawn-Punkt weg. Du kannst es beliebig oft neu bauen, aber nur eines steht gleichzeitig.', 'Conversion of a held house. All new units come out there instead of at the base. While it stands the enemy cannot take the house. Once it is destroyed the spawn point is gone. You can build it as often as you like, but only one stands at a time.'); rows.push([L('Leben', 'Health'), n(UNITS.wrb.hp)], [L('Bauzeit', 'Build time'), `${n(REC.build / 60)} s`]); }
  if (isTown(key)) {
    const pts = PLAIN[key]?.[0];
    what = pts ? L('Jedes gehaltene Haus bringt Punkte. Wer zuerst genug hat, gewinnt.', 'Every house you hold pays points. Whoever has enough first wins.') : POSTS[key] ? L('Den Bonus hat, wer es hält. Punkte bringt es nicht.', 'Whoever holds it has the bonus. It pays no points.') : L('Steht in der Stadt. Den Bonus hat, wer das Haus hält. Punkte bringt es wie jedes andere Haus.', 'Stands in the town. Whoever holds the house has the bonus. It pays points like any other house.');
    rows.push(pts ? [L(`Alle ${HOUSE.every} s`, `Every ${HOUSE.every} s`), pts === 1 ? L('+1 Punkt', '+1 point') : L(`+${pts} Punkte`, `+${pts} points`)] : POSTS[key] ? postGift(key, lang) : boonRow(key, lang), [L('Einnehmen', 'Taking it'), `${pts ? HOUSE.secs : POSTS[key] ?? BOON.secs} s`]);
  }
  return { name: name.replace(/\u00ad/g, ''), sub: isTown(key) ? L('Einnehmbares Gebäude', 'Building to take') : L('Gebäude', 'Building'), what, rows, price, first: lv === 1 };
}
/** The switch for the levels of a building, in the look of the one of the emplacements (.lv-sw). */
export const siteSwitch = (key, fac, lv, lang) => { const m = siteLevels(key, fac); return m < 2 ? '' : `<div class="lv-sw" role="group" aria-label="${lang === 'de' ? 'Ausbaustufe' : 'Upgrade level'}">${Array.from({ length: m }, (_, i) => `<button type="button" data-lv="${i + 1}" aria-pressed="${i + 1 === lv}" aria-label="${lang === 'de' ? 'Stufe' : 'Level'} ${i + 1}">${m > 3 ? i + 1 : `${lang === 'de' ? 'Stufe' : 'Level'} ${i + 1}`}</button>`).join('')}</div>`; };
