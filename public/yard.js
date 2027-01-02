// yard.js - buildings in the yard behind the barracks: the two cards in the right menu and the window of a built building.
// Pure HTML-string functions plus click functions, like hotbar.js. ctx = { lang, money, live, oil, oilLv, chip, rate, demand }.
import { facMods } from './factions.js';
import { RT, oilCostOf, workerPrice, BASE_GUN } from './rt.js';
import { researchOpen } from './rt-cards.js';
import { plainBonus, RESEARCH_KEYS, nodeOf, bonusHtml } from './research-tree.js';
import { esc, num, priceK, sceneArt, sceneUrl, usdMark, breakable } from './hotbar.js';
import { tradeTitle, tradeWindow, pctOf, sellPlan, pinBtn } from './trade-win.js';

const T = {
  de: { gun: 'Basis-Artillerie', hqName: 'Hauptgebäude', hqSub: 'Forschung', res: { kevlar: ['Kevlar-Weste', 'Infanterie +20 % HP'], diy: ['Handfeuerwaffen DIY Workshop', 'Hoodlum +20 % Feuerrate'], napalm: ['Napalm', 'Feuer-Einheiten +25 % Schaden'], stim: ['Doping', 'Arbeiter +25 % Einkommen'], armor: ['Aktivpanzerung', 'Fahrzeuge +20 % HP'], combat: ['Taktisches Training', 'Sturmsoldat +2,9 m Reichweite, +1,1 km/h Tempo'], opec: ['OPEC-Deal', 'Ölförderung +50 %'], gazprom: ['Gazprom-Aktien', '+800 $/s je Bohrturmstufe'], recruit: ['Anwerbekampagne', 'Alle Einheiten 20 % billiger (Geld und Mikrochips)'], koks: ['Auf Koks', 'Alle Einheiten 20 % schneller'], warhead: ['Nuklearer Sprengkopf', 'K2-Volga: Atomsprengkopf, verseucht das Zielgebiet 12 s'], fort2: ['Befestigung Stufe 2', 'Alle Stellungen: +35 % HP, +20 % Schaden, +8 % Reichweite, Betonblöcke und Schilde'], fort3: ['Befestigung Stufe 3', 'Alle Stellungen: +80 % HP, +45 % Schaden, +16 % Reichweite, +11 % Feuerrate, Tarndach und Funkmast'] }, tabs: { yard: 'Hinterhof', units: 'Einheiten', forts: 'Befestigung', tactics: 'Taktik' }, noTactics: 'Noch keine Taktik-Upgrades.', needLv2: 'Braucht Stufe 2', title: 'Gebäude', lab: 'Forschungs\u00adzentrum', sat: 'Satelliten\u00adstation', meth: 'Drogenlabor', fact: 'Fahrzeugfabrik', factLv: (n, m) => `Stufe ${n}/${m}`, factUp: (n) => `Ausbau auf Stufe ${n}`, factWhat: (pct) => `Aktueller Rabatt: ${pct} % auf alle Bodenfahrzeuge (5 % je Stufe).`, methWhat: (lv, per, up, store, carry) => `Stufe ${lv}/3: alle ${per} s ein Diamantensplitter, Unterhalt ${up} $/s. Vorrat: ${store}. Mit einem Schmuggler-Lager (ein Haus von dir) bringt jeder Schmuggler bis zu ${carry} dorthin und kassiert zurück an deiner Linie 10.000 $ je Splitter.`, methUp: (n) => `Ausbau auf Stufe ${n}`, shard: 'Diamantensplitter', worker: 'Arbeiter', hire: (n) => `Einstellen: +${n} $/s`, full: 'Höchstzahl erreicht', oil: 'Ölbohrturm', chip: 'Chipfabrik', level: (n) => `Stufe ${n}`, need: 'zu teuer', off: 'nicht im Kampf', build: 'Im Hof bauen', open: 'Öffnen',
    out: (n) => `Förderung ${n} Öl/s`, use: (n) => `Verbrauch ${n} Öl/s`, up: (n) => `Ausbau auf Stufe ${n}`, chipOut: (n) => `Produktion ${n} Mikrochips/s`, chipHave: (n) => `Lager ${n}`, max: 'Voll ausgebaut', sell: (n) => `${n} Öl verkaufen`, all: 'Alles verkaufen', close: 'Schließen', later: 'Die Funktion folgt.',
    air: 'Flugplatz', airWhat: 'Lufteinheiten 5 % billiger je Stufe. Der Nordstar landet hier zum Nachladen. Ohne freien Platz kreist er, bis einer frei wird.', places: (n, m) => `${n} von ${m} Landeplätzen`, place: 'Landeplatz bauen', gnss: 'GNSS-Satellitenlizenz', gnssWhat: 'Hebt den Kriegsnebel über der gegnerischen Hälfte auf, solange sie läuft.', gnssBuy: (n) => `Lizenz kaufen · ${n} $/s`, gnssStop: 'Lizenz kündigen', gnssOn: 'Aktiv: Die gegnerische Hälfte ist aufgeklärt.' },
  en: { gun: 'Base artillery', hqName: 'Head quarters', hqSub: 'Research', res: { kevlar: ['Kevlar vest', 'Infantry +20 % HP'], diy: ['DIY firearms workshop', 'Hoodlum fire rate +20 %'], napalm: ['Napalm', 'Fire units +25 % damage'], stim: ['Stimulants', 'Workers +25 % income'], armor: ['Active armor', 'Vehicles +20 % HP'], combat: ['Combat training', 'Assault trooper +2.9 m range, +1.1 km/h speed'], opec: ['Deals with OPEC', 'Oil output +50 %'], gazprom: ['Gazprom shares', '+800 $/s per oil tower level'], recruit: ['Recruitment drive', 'All units 20 % cheaper (money and microchips)'], koks: ['On coke', 'All units 20 % faster'], warhead: ['Nuclear warhead', 'K2-Volga: atomic warhead, contaminates the target area for 12 s'], fort2: ['Fortification level 2', 'All emplacements: +35 % HP, +20 % damage, +8 % range, concrete blocks and shields'], fort3: ['Fortification level 3', 'All emplacements: +80 % HP, +45 % damage, +16 % range, +11 % fire rate, camo canopy and radio mast'] }, tabs: { yard: 'Backyard', units: 'Units', forts: 'Fortifications', tactics: 'Tactics' }, noTactics: 'No tactics upgrades yet.', needLv2: 'Needs level 2', title: 'Buildings', lab: 'Research center', sat: 'Satellite station', meth: 'Drug lab', fact: 'Vehicle factory', factLv: (n, m) => `Level ${n}/${m}`, factUp: (n) => `Upgrade to level ${n}`, factWhat: (pct) => `Current discount: ${pct} % on all ground vehicles (5 % per level).`, methWhat: (lv, per, up, store, carry) => `Level ${lv}/3: one diamond shard every ${per} s, upkeep ${up} $/s. In store: ${store}. With a smuggler warehouse (a house of yours) every smuggler carries up to ${carry} there and collects $10,000 per shard back at your line.`, methUp: (n) => `Upgrade to level ${n}`, shard: 'Diamond shards', worker: 'Worker', hire: (n) => `Hire: +${n} $/s`, full: 'limit reached', oil: 'Oil tower', chip: 'Chip factory', level: (n) => `Level ${n}`, need: 'too expensive', off: 'not in battle', build: 'Build in the yard', open: 'Open',
    out: (n) => `Output ${n} oil/s`, use: (n) => `Demand ${n} oil/s`, up: (n) => `Upgrade to level ${n}`, chipOut: (n) => `Output ${n} microchips/s`, chipHave: (n) => `Stock ${n}`, max: 'Fully upgraded', sell: (n) => `Sell ${n} oil`, all: 'Sell all', close: 'Close', later: 'What it does comes later.',
    air: 'Airfield', airWhat: 'Air units 5 % cheaper per level. The Nordstar lands here to reload. Without a free place it circles until one is free.', places: (n, m) => `${n} of ${m} landing places`, place: 'Build a landing place', gnss: 'GNSS satellite licence', gnssWhat: 'Lifts the fog of war over the enemy half while it runs.', gnssBuy: (n) => `Buy licence · ${n} $/s`, gnssStop: 'Cancel licence', gnssOn: 'Active: the enemy half is revealed.' },
};
for (const k of RESEARCH_KEYS) { const nd = nodeOf(k, undefined); T.de.res[k] = [nd.nm[0], plainBonus(nd.wh[0])]; T.en.res[k] = [nd.nm[1], plainBonus(nd.wh[1])]; } // the names and texts of every research come from the trees (research-tree.js)
export const yardText = (lang) => (lang === 'de' ? T.de : T.en);
const dec2 = (v, lang) => (Math.round(v * 100) / 100).toLocaleString(lang === 'de' ? 'de' : 'en');
const dec = (v, lang) => (Math.round(v * 10) / 10).toLocaleString(lang === 'de' ? 'de' : 'en');
export const BUILDINGS = ['oil', 'chip', 'sat', 'meth', 'fact', 'air'].filter((k) => RT.fog || k !== 'sat'); // 'fact' and 'air': vehicle factory and airfield, bought first except by the Cartel and the Rebels (the research centre is gone, Bene 18.12.2026)
const built = (c, key) => (key === 'oil' ? c.oilLv > 0 : !!c[key]);
const price = (key, ctx) => (key === 'oil' ? oilCostOf(ctx?.faction, ctx?.alt)[0] : ctx?.prices?.[key] ?? RT.buildCost[key]);

/** The worker card: it stands first in the Tier I row of the unit bar (hotbar.js `ctx.lead`), bought once like before. */
export function workerCard(ctx) {
  const t = yardText(ctx.lang), n = ctx.workers || 0, full = n >= RT.maxWorkers, cost = workerPrice(n - (ctx.free || 0), ctx.faction, !!ctx.alt);
  const off = !ctx.live || full || ctx.money < cost;
  const why = !ctx.live ? t.off : full ? t.full : ctx.money < cost ? t.need : facMods(ctx.faction).workerOil ? `+${Math.round(facMods(ctx.faction).workerOil * 100)} % ${ctx.lang === 'de' ? 'Öl' : 'oil'}` : t.hire(num(RT.workerPay, ctx.lang));
  const worker = `<button type="button" class="hb-card hb-u hb-money${off ? ' hb-off' : ''}${n ? ' hb-on' : ''}" data-build="worker" aria-disabled="${off}" aria-label="${esc(`${t.worker} · ${num(cost, ctx.lang)} $ · ${why}`)}">` +
    `${sceneArt('worker', ctx.faction)}<span class="hb-price">${full ? '✓' : priceK(cost, ctx.lang)}</span><span class="hb-cu-name">${t.worker}</span>${usdMark}${n ? `<b class="hb-count">${n}</b>` : ''}</button>`;
  return worker;
}

/** The building menu. */
export function yardbar(ctx) {
  const t = yardText(ctx.lang);
  return `<div class="hb-tick"><span class="hb-tl">${esc(t.title)}</span></div><div class="hb-cards" role="group" aria-label="${esc(t.title)}">${yardCards(ctx)}</div>`;
}

/** The two building cards. Built ones open their window, the others are bought with one click. */
const oilNext = (ctx) => (ctx.oilLv > 0 && ctx.oilLv < facMods(ctx.faction).oilMax ? oilCostOf(ctx.faction, ctx.alt)[ctx.oilLv] : undefined);
export function yardCards(ctx) {
  const t = yardText(ctx.lang);
  const hq = `<button type="button" class="hb-card hb-u hb-hq hb-on" data-hq="1" aria-label="${esc(t.hqName + ' · ' + t.hqSub)}">${sceneArt('hq', ctx.faction)}<span class="hb-cu-name">${esc(breakable(t.hqName))}</span><span class="hb-price">${esc(t.hqSub)}</span></button>`; // the head quarters stands first, set apart: opens the research (Ben 19.12.2026)
  return hq + BUILDINGS.filter((key) => (key !== 'meth' || ctx.faction === 'cartel') && (key !== 'chip' || (ctx.faction !== 'cartel' && ctx.faction !== 'krasny' && ctx.faction !== 'freedom'))).map((key) => { // the drug lab belongs to the Cartel alone
    const has = built(ctx, key), left = ctx.works?.[key], off = !ctx.live || !!left || (!has && ctx.money < price(key, ctx));
    const under = left ? `${Math.round(100 * (1 - left / RT.buildTicks))} %` : key === 'air' && has ? `${1 + (ctx.airLv || 0)}/${1 + RT.airMax}` : key === 'fact' && has ? `${ctx.factLv || 1}/${RT.factMax}` : key === 'meth' && has ? `${ctx.methLv || 1}/${RT.methMax}` : has ? (key === 'oil' ? t.level(ctx.oilLv) : key === 'chip' ? t.level(ctx.chipLv) : key === 'sat' && ctx.gnss ? 'GNSS' : '✓') : priceK(price(key, ctx), ctx.lang);
    const up = key === 'oil' && has && !left ? oilNext(ctx) : undefined, why = !ctx.live ? t.off : up !== undefined && ctx.money >= up ? t.up(ctx.oilLv + 1) + ' · ' + priceK(up, ctx.lang) + ' $' : has ? t.open : ctx.money < price(key, ctx) ? t.need : t.build;
    return `<button type="button" class="hb-card hb-u${off ? ' hb-off' : ''}${has ? ' hb-on' : ''}" data-build="${key}" aria-disabled="${off}" aria-label="${esc(`${t[key]} · ${under} · ${why}`)}">` +
      `${sceneArt(key, ctx.faction)}<span class="hb-cu-name">${esc(breakable(t[key]))}</span><span class="hb-price">${up === undefined ? under : `<b class="hb-rig${ctx.money < up ? ' no' : ''}">▲ ${priceK(up, ctx.lang)}</b>`}</span></button>`;
  }).join('') + (ctx.alt ? gunCard(ctx) : '');
}
function gunCard(ctx) {
  const n = ctx.guns || 0, full = n >= BASE_GUN.max, off = !ctx.live || full || ctx.money < BASE_GUN.cost, name = yardText(ctx.lang).gun, under = `${n}/${BASE_GUN.max}`;
  return `<button type="button" class="hb-card hb-u${off ? ' hb-off' : ''}${n ? ' hb-on' : ''}" data-build="gun" aria-disabled="${off}" aria-label="${esc(`${name} · ${under}${full ? '' : ` · ${priceK(BASE_GUN.cost, ctx.lang)} $`}`)}">` +
    `${sceneArt('mor', ctx.faction)}<span class="hb-cu-name">${esc(breakable(name))}</span><span class="hb-price">${under}${full ? '' : ` <b class="hb-rig${ctx.money < BASE_GUN.cost ? ' no' : ''}">${priceK(BASE_GUN.cost, ctx.lang)}</b>`}</span></button>`;
}

/** Click on a building card -> { type:'build', key } | { type:'open', key } | null. */
export function yardClick(ctx, key) {
  if (!ctx.live) return null;
  if (key === 'worker') return (ctx.workers || 0) < RT.maxWorkers && ctx.money >= workerPrice((ctx.workers || 0) - (ctx.free || 0), ctx.faction, !!ctx.alt) ? { type: 'worker' } : null;
  if (key === 'gun') return ctx.alt && (ctx.guns || 0) < BASE_GUN.max && ctx.money >= BASE_GUN.cost ? { type: 'basegun' } : null;
  if (!BUILDINGS.includes(key) || ctx.works?.[key]) return null;
  // the drill rig is upgraded right on its card (Bene 02.01.2027); without the money or at the last level the card opens the window as before (selling oil)
  if (key === 'oil' && built(ctx, key)) { const next = oilNext(ctx); return next !== undefined && ctx.money >= next ? { type: 'upgrade' } : { type: 'open', key }; }
  if (built(ctx, key)) return { type: 'open', key };
  return ctx.money >= price(key, ctx) ? { type: 'build', key } : null;
}

const button = (act, label, off) => `<button type="button" data-act="${act}"${off ? ' disabled' : ''}>${esc(label)}</button>`;

/** The same window for the info window of the new Classic: { title, html }, without a head of its own, the other buildings with their picture (Bene 27.12.2026). */
export function yardMenu(ctx, key) {
  const html = yardWindow({ ...ctx, bare: true }, key), trade = key === 'oil' || key === 'chip';
  return { title: esc(trade ? tradeTitle(ctx, key) : yardText(ctx.lang)[key]), html: trade ? html : `<div class="im-pic" style="background-image:url(${sceneUrl(key, ctx.faction)})"></div>${html}` };
}
/** Window of a built building. */
export function yardWindow(ctx, key) {
  const t = yardText(ctx.lang);
  const head = ctx.bare ? '' : `<div class="yw-head"><b>${esc(t[key])}${key === 'oil' ? ` · ${esc(t.level(ctx.oilLv))}` : key === 'chip' ? ` · ${esc(t.level(ctx.chipLv))}` : ''}</b><span class="yw-hbtn">${ctx.canPin === false ? '' : pinBtn(ctx)}${button('close', '×', false)}</span></div>`;
  const wait = ctx.gnssWait ? ` (${ctx.gnssWait} s)` : ''; // the licence cannot be switched for RT.gnssLock after the last switch
  if (key === 'air') {
    const lv = ctx.airLv || 0;
    return `${head}<p><b>${esc(t.places(1 + lv, 1 + RT.airMax))}</b></p><p>${esc(t.airWhat)}</p>` +
      (lv >= RT.airMax ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.place} · ${num(RT.airCost, ctx.lang)} $`, !ctx.live || ctx.money < RT.airCost));
  }
  if (key === 'fact') {
    const lv = ctx.factLv || 1;
    return `${head}<p><b>${esc(t.factLv(lv, RT.factMax))}</b></p><p>${esc(t.factWhat(5 * lv))}</p>` +
      (lv >= RT.factMax ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.factUp(lv + 1)} · ${num(RT.factCost[lv], ctx.lang)} $`, !ctx.live || ctx.money < RT.factCost[lv]));
  }
  if (key === 'meth') {
    const lv = ctx.methLv || 1, per = (RT.shardTicks[lv] / 60).toLocaleString(ctx.lang === 'de' ? 'de-DE' : 'en-US');
    return `${head}<p><b>${esc(t.level(lv))} · ${esc(t.shard)}: ${num(ctx.shards || 0, ctx.lang)}</b></p><p>${esc(t.methWhat(lv, per, num(RT.methUpkeep[lv], ctx.lang), num(ctx.shards || 0, ctx.lang), RT.shardCarry))}</p>` +
      (lv >= RT.methMax ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.methUp(lv + 1)} · ${num(RT.methCost[lv], ctx.lang)} $`, !ctx.live || ctx.money < RT.methCost[lv]));
  }
  if (key === 'sat') return `${head}<p><b>${esc(t.gnss)}</b></p><p>${esc(ctx.gnss ? t.gnssOn : t.gnssWhat)}</p>` +
    (ctx.gnss ? button('gnssOff', t.gnssStop + wait, !!ctx.gnssWait) : button('gnssOn', t.gnssBuy(num(ctx.gnssCost ?? RT.gnssCost, ctx.lang)) + wait, !!ctx.gnssWait || ctx.money < (ctx.gnssCost ?? RT.gnssCost))) +
    `<h4 class="yw-sub">${esc(t.res.radio[0])}</h4>` + labGrid(ctx, t, [['radio', RT.research.radio]]); // signals intelligence is researched here (Bene 19.12.2026)
  if (key === 'lab') {
    const tab = ctx.labTab || 'yard', tabs = `<div class="yw-tabs">${LAB_TABS.map((k) => `<button type="button" class="yw-tab${k === tab ? ' on' : ''}" data-act="tab:${k}">${esc(t.tabs[k])}</button>`).join('')}</div>`;
    const list = Object.entries(RT.research).filter(([k]) => LAB_OF[k] === tab && researchOpen(k, ctx.faction));
    if (!list.length) return head + tabs + `<p>${esc(t.noTactics)}</p>`;
    return head + tabs + labGrid(ctx, t, list);
  }
  if (key === 'labOld') return head + `<div class="yw-lab">` + Object.entries(RT.research).map(([k, cost]) => {
    const done = !!ctx.research?.[k], left = ctx.study?.[k], off = done || !!left || !ctx.live || ctx.money < cost, [name, what] = t.res[k];
    return `<button type="button" class="yw-res${done ? ' yw-done' : left ? ' yw-busy' : ''}" data-act="res:${k}"${off ? ' disabled' : ''}><span class="res-art" data-res="${k}" aria-hidden="true"></span><b>${esc(name)}</b><span>${bonusHtml(what)}</span><i>${done ? '✓' : left ? `${Math.ceil(left / 60)} s` : priceK(cost, ctx.lang)}</i></button>`;
  }).join('') + '</div>';
  if (key === 'oil' || key === 'chip') return tradeWindow(ctx, key); // one layout for both (trade-win.js, Ben 19.12.2026)
  if (key === 'chipOld') {
    const next = RT.chipCost[ctx.chipLv], lv = ctx.chipLv;
    return `${head}<p>${esc(t.chipOut(dec2(RT.chipRate[lv] * facMods(ctx.faction).chipMul, ctx.lang)))} · ${esc(t.chipHave(Math.floor(ctx.chips ?? 0)))}</p>` +
      (next === undefined ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.up(lv + 1)} (+${dec2((RT.chipRate[lv + 1] - RT.chipRate[lv]) * facMods(ctx.faction).chipMul, ctx.lang)} ${ctx.lang === 'de' ? 'Chips/s' : 'chips/s'}) · ${num(next, ctx.lang)} $`, ctx.money < next || !ctx.live)) +
      `<div class="yw-row">${button('sell', `${ctx.lang === 'de' ? `${RT.sellLot} Chips verkaufen` : `Sell ${RT.sellLot} chips`} · +${num(RT.sellLot * RT.chipPrice, ctx.lang)} $`, Math.floor(ctx.chips ?? 0) < RT.sellLot)}${button('sellAll', t.all, Math.floor(ctx.chips ?? 0) < 1)}</div>`;
  }
  if (key !== 'oil') return `${head}<p>${esc(t.later)}</p>`;
  const mul = ctx.research?.opec ? 1.5 : 1, next = ctx.oilLv < facMods(ctx.faction).oilMax ? oilCostOf(ctx.faction, ctx.alt)[ctx.oilLv] : undefined, have = Math.floor(ctx.oil);
  return `${head}<p>${esc(t.out(dec(RT.oilRate[ctx.oilLv] * mul, ctx.lang)))} · ${esc(t.use(dec(ctx.demand, ctx.lang)))}</p>` +
    (next === undefined ? `<p>${esc(t.max)}</p>` : button('upgrade', `${t.up(ctx.oilLv + 1)} (+${(RT.oilRate[ctx.oilLv + 1] - RT.oilRate[ctx.oilLv]) * mul} Öl/s) · ${num(next, ctx.lang)} $`.replace('Öl', ctx.lang === 'de' ? 'Öl' : 'oil'), ctx.money < next)) +
    `<div class="yw-row">${button('sell', `${t.sell(RT.sellLot)} · +${num(RT.sellLot * RT.oilPrice, ctx.lang)} $`, have < RT.sellLot)}${button('sellAll', t.all, have < 1)}</div>`;
}

/** The research center sorts its research into four tabs (Ben 17.12.2026); tactics stays empty for now. */
export const LAB_TABS = ['yard', 'units', 'forts', 'tactics'];
const LAB_OF = { opec: 'yard', gazprom: 'yard', recruit: 'units', koks: 'units', warhead: 'units', stim: 'yard', kevlar: 'units', diy: 'units', napalm: 'units', armor: 'units', combat: 'units', fort2: 'forts', fort3: 'forts' };
function labGrid(ctx, t, list) {
  return `<div class="yw-lab">` + list.map(([k, cost]) => {
    const done = !!ctx.research?.[k], left = ctx.study?.[k], locked = k === 'fort3' && !ctx.research?.fort2, off = done || !!left || locked || !ctx.live || ctx.money < cost, [name, what] = t.res[k];
    return `<button type="button" class="yw-res${done ? ' yw-done' : left ? ' yw-busy' : ''}" data-act="res:${k}"${off ? ' disabled' : ''}><span class="res-art" data-res="${k}" aria-hidden="true"></span><b>${esc(name)}</b><span>${bonusHtml(what)}</span><i>${done ? '✓' : left ? `${Math.ceil(left / 60)} s` : locked ? t.needLv2 : priceK(cost, ctx.lang)}</i></button>`;
  }).join('') + '</div>';
}

/** Click inside the window -> action for the server, { type:'close' } or null. */
export function yardWindowClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (!ctx.live) return null;
  if (act?.startsWith('res:')) return { type: 'research', key: act.slice(4) };
  if (act === 'upgrade') return ctx.yw === 'chip' || ctx.yw === 'air' || ctx.yw === 'fact' || ctx.yw === 'meth' ? { type: 'upgrade', key: ctx.yw } : { type: 'upgrade' };
  if (act === 'gnssOn' || act === 'gnssOff') return { type: 'gnss', on: act === 'gnssOn' };
  if ((ctx.yw === 'oil' || ctx.yw === 'chip') && act === 'sell') { const sp = sellPlan(ctx, ctx.yw); return sp.n >= 1 ? { type: 'sell', n: sp.n, ...(ctx.yw === 'chip' ? { res: 'chips' } : {}) } : null; }
  if (ctx.yw === 'chip' && (act === 'sell' || act === 'sellAll')) { const have = Math.floor(ctx.chips ?? 0); return act === 'sell' ? { type: 'sell', n: RT.sellLot, res: 'chips' } : have >= 1 ? { type: 'sell', n: have, res: 'chips' } : null; }
  if (act === 'sell') return { type: 'sell', n: RT.sellLot };
  if (act === 'sellAll') return Math.floor(ctx.oil) >= 1 ? { type: 'sell', n: Math.floor(ctx.oil) } : null;
  return null;
}
