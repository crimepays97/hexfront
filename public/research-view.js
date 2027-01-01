// research-view.js - the research tree of the head quarters: a big window that opens when the own head quarters (or the research centre) is clicked.
// Pure HTML-string functions plus the line drawing (SVG over the tree), like yard.js. ctx = { lang, faction, research, study, money, live, lab, airLv, radar }.
import { pinBtn } from './trade-win.js';
import { kmh, metres } from './metres.js';
import { FACTIONS, logoSvg } from './factions.js';
import { statIcon } from './stat-icons.js';
import { rangeUp, speedAlt, statSources, statsFor, WEAPONS, UNITS, SCRAP, MINE, NAR, NARK, LAZ, SANIS } from './sim.js';
import { TUN } from './tunnel.js';
import { RT, hpFactor, chipRate, extortPer, oilMul, researchIncome } from './rt.js';
import { cardName, unitChips, RECRUIT, REK } from './rt-cards.js';
import { detailHtml, mountModel } from './research-detail.js';
export { mountModel };

import { BRANCHES, MAX_STUDY, NEEDS_BUILD, bonusHtml, plainBonus, whOf, buildBlock, nodesOf, nodeOf, researchBlock, forkOther, researchCost, researchTime, PACK_NAMES, packOf, orderKeys, studyCount } from './research-tree.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n, lang) => `${Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} $`;
const T = {
  de: { bld: { head: 'Gebäude', fact: (n) => `Fahrzeugfabrik Stufe ${n}`, airf: (n) => `Flugplatz Stufe ${n}`, meth: () => 'Drogenlabor', sat: () => 'Satellitenstation' }, title: 'Forschung', hq: 'Hauptgebäude', close: 'Schließen', done: 'erforscht', req: 'braucht', fork: 'Weiche', or: 'oder', lock: 'gesperrt', noAir: 'Flugplatz Stufe 3 fehlt (Gebäude-Menü)', noSat: 'Satellitenstation fehlt (Gebäude-Menü)', wait: 'Schon zwei Forschungen laufen', forkTitle: 'Entscheidung', forkSub: 'Nur EINE dieser beiden Forschungen ist möglich. Wer eine erforscht, sperrt die andere für immer.', forkOr: 'ODER', forkNeeds: 'Voraussetzung', branchHint: 'Von oben nach unten erforschen: jede Stufe baut auf der vorigen auf.', allHint: 'Für alle Fraktionen', tierSub: ['Grundlagen', 'Aufbauend', 'Spitze'], legend: { ready: 'bereit', done: 'erforscht', locked: 'noch gesperrt' }, noMeth: 'Drogenlabor fehlt (Gebäude-Menü, 2.000.000 $)', noFact: (n) => (n > 1 ? `Fahrzeugfabrik Stufe ${n} nötig (Gebäude-Menü)` : 'Fahrzeugfabrik fehlt (Gebäude-Menü, 250.000 $)'), air: 'braucht 3 Landeplätze am Flugplatz', poor: 'zu wenig Geld', go: 'Erforschen', sec: 's', tier: ['Stufe I', 'Stufe I', 'Stufe II'], // the two upper rows count as one tier, the decision below as the second (Bene 23.12.2026)
    radio: 'Funkaufklärung: Taktiken des Gegners', none: 'noch nichts bekannt', cd: 's Abklingzeit', ready: 'bereit', used: 'verbraucht', tact: { strike: 'Luftschlag', emp: 'EMP', gunship: 'Gunship', nuke: 'Atombombe', para: 'Fallschirmabwurf', recon: 'Radaraufklärung', drive: 'Drive-by', mines: 'Minenfeld' } },
  en: { bld: { head: 'Building', fact: (n) => `Vehicle factory level ${n}`, airf: (n) => `Airfield level ${n}`, meth: () => 'Drug lab', sat: () => 'Satellite station' }, title: 'Research', hq: 'Head quarters', close: 'Close', done: 'researched', req: 'needs', fork: 'Fork', or: 'or', lock: 'locked', noAir: 'Airfield level 3 missing (building menu)', noSat: 'Satellite station missing (building menu)', wait: 'Two researches are already running', forkTitle: 'Decision', forkSub: 'Only ONE of these two researches is possible. Researching one locks the other for good.', forkOr: 'OR', forkNeeds: 'Requires', branchHint: 'Research from top to bottom: every tier builds on the one before.', allHint: 'For every faction', tierSub: ['Basics', 'Advanced', 'Top'], legend: { ready: 'ready', done: 'researched', locked: 'still locked' }, noMeth: 'Drug lab missing (building menu, 2,000,000 $)', noFact: (n) => (n > 1 ? `Vehicle factory level ${n} needed (building menu)` : 'Vehicle factory missing (building menu, $400,000)'), air: 'needs 3 landing places at the airfield', poor: 'not enough money', go: 'Research', sec: 's', tier: ['Tier I', 'Tier I', 'Tier II'],
    radio: 'Signals intelligence: enemy tactics', none: 'nothing known yet', cd: 's cooldown', ready: 'ready', used: 'used up', tact: { strike: 'Air strike', emp: 'EMP', gunship: 'Gunship', nuke: 'Nuke', para: 'Parachute drop', recon: 'Radar scan', drive: 'Drive-by', mines: 'Minefield' } },
};
export const researchText = (lang) => (lang === 'de' ? T.de : T.en);

/** Short cards (Bene 23.12.2026, V659; every tree since V672): the unit or building the research changes and its changes as symbols, the words only on hover. Research -> picture in /img/card/. */
export const SYMBOL_CARDS = {
  fabrik: 'chip-aegis', liefer: 'mas', lazarett: 'med', sanis: 'ak', combat: 'ak', javblock: 'jav',
  schmier: 'hq-cartel', erpresserring: 'erp', konto: 'hq-cartel', fracht: 'smu', diy: 'uzi', westen: 'uzi', kuh: 'nar', killer: 'nar',
  opec: 'oil-krasny', gazprom: 'oil-krasny', napalm: 'lob', thermo: 'lob', wehr: 'rek', speznas: 'eli',
  schule: 'rsn', kav: 'gur', drill: 'gue', recruit: 'gue', recycling: 'gue', stuetz: 'tun', spreng: 'pkr',
};
/** More than one unit is meant: four small pictures, or two, one beside each of its two values. */
const SYMBOL_PICS = { recruit: ['gue', 'rkt', 'tec', 'dhe'], liefer: ['jav', 'kol', 'mas', 'dar'], sanis: ['ak', 'gl', 'snp', 'jav'], westen: ['uzi', 'smu', 'erp', 'bik'], kuh: ['nar', 'bik'], napalm: ['flame', 'lob'], speznas: ['eli', 'snk'] };
const SYMBOL_TITLE = {
  recruit: ['Alle Einheitenkarten', 'All unit cards'], recycling: ['Infanterie und Wracks', 'Infantry and wrecks'], spreng: ['Fahrzeugwracks', 'Vehicle wrecks'],
  fabrik: ['Chipfabrik', 'Chip factory'], liefer: ['Karten mit Mikrochips', 'Cards with microchips'], sanis: ['Infanterie', 'Infantry'],
  schmier: ['Je gehaltenem Haus', 'Per held house'], konto: ['Zins auf den Kontostand', 'Interest on the balance'], westen: ['Hoodlum, Schmuggler, Erpresser, Biker', 'Hoodlum, smuggler, racketeer, biker'], kuh: ['Narco-Pickup und Biker', 'Narco pickup and biker'],
  opec: ['Bohrturm', 'Oil derrick'], gazprom: ['Bohrturm', 'Oil derrick'], napalm: ['Scorcher und Lobster', 'Scorcher and Lobster'], speznas: ['Elitesoldat und Ochotnik', 'Elite soldier and Ochotnik'],
};
const STAT_NAME = { men: ['Mann je Karte', 'Men per card'], range: ['Reichweite', 'Range'], dmg: ['Schaden', 'Damage'], hp: ['Leben', 'Health'], speed: ['Tempo', 'Speed'], rate: ['Schüsse je Sekunde', 'Shots per second'] };

/** What the research `k` changes on the soldier `unit`, from the values of the game: [symbol, short, before, after]. */
export function symbolStats(k, unit, lang = 'de', spot) { // spot: Classic Alternativ (research.spot), where the racketeer collects less
  const len = (v) => metres(v, lang), num = (n) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), off = Math.round((1 - RECRUIT) * 100), pct = (n) => `${num(n)} %`;
  // researches that change no soldier: [symbol, short, before (null = new), after, [name de, en]]
  if (k === 'recruit') return [['money', `−${off} %`, pct(100), pct(100 - off), ['Geld je Karte', 'Money per card']], ['scrap', `−${off} %`, pct(100), pct(100 - off), ['Schrott je Karte', 'Scrap per card']]];
  if (k === 'recycling') return [['scrap', `+${num(SCRAP.passive)}/s`, `${num(SCRAP.passive)}/s`, `${num(SCRAP.passive * 2)}/s`, ['Schrott je Infanterist', 'Scrap per infantryman']], ['veh', '+25 %', pct(100), pct(125), ['Schrott aus Wracks', 'Scrap from wrecks']]];
  if (k === 'stuetz') { const hp = UNITS.tun.hp, up = Math.round(hp * hpFactor({ stuetz: 1 }, { t: 'tun', card: 'tun' })); return [['hp', `+${num(up - hp)}`, hp, up, ['Leben Eingang', 'Entrance health']], ['speed', '+50 %', len(TUN.dig), len(TUN.dig * 1.5), ['Graben je Sekunde', 'Dug per second']]]; }
  if (k === 'spreng') return [['dmg', num(MINE.dm), null, MINE.dm, ['Schaden, einmal je Wrack', 'Damage, once per wreck']], ['splash', len(MINE.r), null, len(MINE.r), ['Auslöser und Radius', 'Trigger and radius']]];
  // what stands for itself: read from the same functions the game plays by
  const res = { research: [{ [k]: true }] }, more = (x) => `+${pct(Math.round((x - 1) * 100))}`, plus = (n) => `+${num(n)}`;
  const rise = (key, x, name, label) => [key, label ?? more(x), pct(100), pct(Math.round(x * 100)), name];
  if (k === 'fabrik') { const b = { chipLv: [1], factions: ['aegis'] }; return [rise('chips', chipRate({ ...b, ...res }, 0) / chipRate({ ...b, research: [{}] }, 0), ['Chips je Sekunde', 'Chips per second'])]; }
  if (k === 'liefer') { const x = unitChips('bmb', 'aegis', res.research[0]) / unitChips('bmb', 'aegis', {}), off = Math.round((1 - x) * 100); return [['chips', `−${pct(off)}`, pct(100), pct(100 - off), ['Chips je Karte', 'Chips per card']]]; }
  if (k === 'lazarett') { const d = { ...UNITS.med, r: UNITS.med.r + (spot ? rangeUp({ t: 'med' }) : 0) }; return [['heal', `+${num(d.heal * (LAZ.heal - 1))}/s`, `${num(d.heal)}/s`, `${num(d.heal * LAZ.heal)}/s`, ['Heilung', 'Healing']], ['range', `+${len(LAZ.range)}`, len(d.r), len(d.r + LAZ.range)]]; }
  if (k === 'sanis') return [['heal', `+${num(SANIS.hp)}/s`, null, `${num(SANIS.hp)}/s`, ['Leben zurück', 'Health back']], ['cd', `${num(SANIS.ticks / 60)} s`, null, `${num(SANIS.ticks / 60)} s`, ['ohne Treffer', 'without a hit']]];
  if (k === 'schmier') { const at = (n) => researchIncome({ ...res, hz: { n: [n, 0] }, money: [0] }, 0); return [['house', `+${num(at(1))}/s`, null, `${num(at(1))} $/s`, ['Je gehaltenem Haus', 'Per held house']], ['cap', `${num(at(1e4))}/s`, null, `${num(at(1e4))} $/s`, ['Höchstens', 'At most']]]; }
  if (k === 'konto') { const at = (m) => researchIncome({ ...res, money: [m] }, 0), share = `${num(at(1e4) / 100)} %`; return [['money', `+${share}`, null, `${share}/s`, ['Zins je Sekunde', 'Interest per second']], ['cap', `${num(at(1e12))}/s`, null, `${num(at(1e12))} $/s`, ['Höchstens', 'At most']]]; }
  if (k === 'erpresserring') { const was = extortPer({ research: [{ spot }] }, 0), now = extortPer({ research: [{ [k]: true, spot }] }, 0); return [['money', `+${num(now - was)}/s`, `${num(was)} $/s`, `${num(now)} $/s`, ['Je Erpresser', 'Per racketeer']]]; }
  if (k === 'fracht') { const now = RT.shardValue * 1.5, whole = spot ? speedAlt : (x) => x, s = whole(WEAPONS.smu.s), up = whole(statSources().RSTAT.smu.find(([r]) => r === k)[1].s); return [rise('money', now / RT.shardValue, ['Wert je Splitter', 'Value per shard']), ['speed', `+${kmh(up, lang)}`, kmh(s, lang), kmh(s + up, lang)]]; }
  if (k === 'westen') return [rise('hp', hpFactor({ westen: 1 }, { card: 'uzi' }), ['Leben', 'Health'])];
  if (k === 'kuh') return ['nar', 'bik'].map((u) => { const hp = u === 'nar' ? UNITS.nar.hp : UNITS.bik.hp, x = hpFactor({ kuh: 1 }, { card: u }); return ['hp', more(x), hp, Math.round(hp * x), [`Leben ${cardName(u, 'de')}`, `Health ${cardName(u, 'en')}`]]; });
  if (k === 'killer') { const x = (NARK.d / NARK.cd) / (NAR.d / NAR.cd); return [['dmg', more(x), pct(100), pct(Math.round(x * 100)), ['Feuerkraft (Sicarios an Bord)', 'Firepower (Sicarios aboard)']], ['range', `+${len(NARK.r - NAR.r)}`, ...[NAR.r, NARK.r].map((r) => len(r + (spot ? rangeUp({ t: 'nar' }) : 0)))]]; }
  if (k === 'opec') { const b = { workers: [0], fac: [{}] }; return [rise('oil', oilMul({ ...b, ...res }, 0), ['Ölförderung', 'Oil output'])]; }
  if (k === 'gazprom') { const n = researchIncome({ ...res, oilLv: [1], money: [0] }, 0); return [['money', `+${num(n)}/s`, null, `${num(n)} $/s`, ['Je Bohrturmstufe', 'Per derrick level']]]; }
  if (k === 'napalm') return [rise('dmg', statsFor(res, { t: 'lob', team: 0 }).d / UNITS.lob.d, ['Schaden', 'Damage'])];
  if (k === 'thermo') { const a = UNITS.lob, b = statsFor(res, { t: 'lob', team: 0 }); return [['splash', `+${len(b.blast - a.blast)}`, len(a.blast), len(b.blast), ['Splash-Radius', 'Splash radius']]]; }
  if (k === 'wehr') return [['men', plus(REK.offWehr.length - REK.off.length), REK.off.length, REK.offWehr.length]];
  if (k === 'speznas') {
    const row = (u) => statSources().RSTAT[u].find(([r]) => r === k)[1].set, salvo = row('eli').salvo, cd = row('snk').cd, secs = (n) => `${num(n)} s`;
    return [['rate', more(salvo / WEAPONS.eli.salvo), WEAPONS.eli.salvo, salvo, ['Schüsse je Salve (Elite)', 'Shots per burst (elite)']], ['reload', `−${secs(WEAPONS.snk.cd - cd)}`, secs(WEAPONS.snk.cd), secs(cd), ['Nachladen (Ochotnik)', 'Reload (Ochotnik)']]];
  }
  const up = spot && WEAPONS[unit] ? rangeUp({ t: 'sol', w: unit }) : 0, base = WEAPONS[unit], sp = spot ? speedAlt : (x) => x, rs = statSources().RSTAT[unit]?.find(([r]) => r === k)?.[1] ?? {}, hp = hpFactor({ [k]: 1 }, { card: unit }), out = [];
  const add = (key, after, was, pct) => out.push([key, pct ? `+${Math.round((after / was - 1) * 100)} %` : `+${Math.round(after - was)}`, Math.round(was), Math.round(after)]);
  if (hp > 1) add('hp', base.hp * hp, base.hp, false);
  if (rs.r) out.push(['range', `+${len(rs.r)}`, len(base.r + up), len(base.r + up + rs.r)]);
  if (rs.dm) add('dmg', base.d * rs.dm, base.d, true);
  if (rs.sm) out.push(['speed', `+${Math.round((rs.sm - 1) * 100)} %`, kmh(sp(base.s), lang), kmh(sp(base.s) * rs.sm, lang)]);
  if (rs.s) out.push(['speed', `+${kmh(sp(rs.s), lang)}`, kmh(sp(base.s), lang), kmh(sp(base.s) + sp(rs.s), lang)]);
  if (rs.cdm) out.push(['rate', `+${Math.round((1 / rs.cdm - 1) * 100)} %`, Math.round(10 / base.cd) / 10, Math.round(10 / (base.cd * rs.cdm)) / 10]); // fire rate: shots per second, one decimal
  return out;
}

function symbolHtml(nd, ctx, t, st, note) {
  const l = ctx.lang === 'de' ? 0 : 1, unit = SYMBOL_CARDS[nd.k], stats = symbolStats(nd.k, unit, ctx.lang, ctx.research?.spot), num = (n) => (typeof n === 'string' ? n : n.toLocaleString(l ? 'en-US' : 'de-DE')), secs = researchTime(nd.k, ctx.faction) / 60;
  const pics = SYMBOL_PICS[nd.k], pic = (u) => `background-image:url(/img/card/${u}.webp)`;
  const face = pics ? `<span class="rv-unit rv-unit${pics.length}">${pics.map((u) => `<i style="${pic(u)}"></i>`).join('')}</span>` : `<span class="rv-unit" style="${pic(unit)}"></span>`;
  const card = `<span class="rv-sym">${face}<span class="rv-stats">${stats.map(([key, short]) => `<span class="rv-stat">${statIcon(key, 21)}<em>${short}</em></span>`).join('')}</span></span>`;
  const more = `<span class="rv-more" aria-hidden="true"><strong>${esc(SYMBOL_TITLE[nd.k]?.[l] ?? cardName(unit, l ? 'en' : 'de'))}</strong>${stats.map(([key, , was, now, name]) => `<span>${statIcon(key, 14)}${(name ?? STAT_NAME[key])[l]}<em>${was === null ? num(now) : `${num(was)} → ${num(now)}`}</em></span>`).join('')}<span>${l ? 'Research time' : 'Forschungszeit'}<em>${secs} s</em></span>${note ? `<small>${esc(note)}</small>` : ''}</span>`;
  return { card, more, label: `${nd.nm[l]}: ${plainBonus(whOf(nd, l, ctx.research?.spot)).replace(/\n/g, ', ')}` };
}

/** State of one node: done | busy | fork | req | air | nolab | poor | ready. */
export function nodeState(nd, ctx) {
  const keys = orderKeys(nd.k, ctx.faction); // a package counts as one research
  if (keys.every((k) => ctx.research?.[k])) return 'done';
  if (keys.some((k) => ctx.study?.[k] !== undefined)) return 'busy';
  const why = researchBlock(nd.k, ctx.faction, ctx.research, ctx.study);
  if (why) return why;
  if (ctx.study && studyCount(ctx.study, ctx.faction) >= MAX_STUDY) return 'wait'; // two at a time (Bene 23.12.2026)
  const bb = buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }); // the vehicle factory / the airfield must stand
  if (bb) return bb;
  if (ctx.money < researchCost(nd.k, ctx.faction)) return 'poor';
  return 'ready';
}

const met = (ctx, k) => !!ctx.research?.[k];
/** Name of what is ordered with a research: the package's name, else its own. */
const orderName = (k, faction, l) => (packOf(k, faction) ? PACK_NAMES[faction][nodeOf(k, faction).br][l] : nodesOf(faction).find((o) => o.k === k)?.nm[l] ?? k);
/** The preconditions of a research as orders: a package appears once, under its first key. */
const needKeys = (nd, faction) => [...new Set(nd.req.map((k) => orderKeys(k, faction)[0]))];
const noteOf = (nd, ctx, t, st, l) => (st === 'req' ? `${t.req}: ${needKeys(nd, ctx.faction).filter((k) => !met(ctx, k)).map((k) => orderName(k, ctx.faction, l)).join(', ')}` : st === 'fork' ? `${t.lock}: ${forkOther(nd.k, ctx.faction)?.nm[l] ?? ''}` : st === 'air' ? t.air : st === 'poor' ? t.poor : st === 'wait' ? t.wait : '');
const texture = (faction, br) => `/textures/research/${faction === 'freedom' ? '' : faction}${br}.jpg`;
const costLine = (st, ctx, t, left, secs, cost) => (st === 'done' ? `<i class="rv-cost">✓ ${t.done}</i>` : st === 'busy' ? `<i class="rv-cost">${Math.ceil(left / 60)} ${t.sec}</i><u style="width:${Math.round(100 * (1 - left / (secs * 60)))}%"></u>` : `<i class="rv-cost">${money(cost, ctx.lang)}</i>`);

/** The card of a package (Bene 31.12.2026): one picture per part, its name large, one price; on hover a panel slides in that says what it does. */
function packHtml(parts, ctx, t) {
  const l = ctx.lang === 'de' ? 0 : 1, nd = parts[0], st = nodeState(nd, ctx), name = orderName(nd.k, ctx.faction, l), secs = researchTime(nd.k, ctx.faction) / 60;
  const left = parts.map((p) => ctx.study?.[p.k]).find((v) => v !== undefined), note = noteOf(nd, ctx, t, st, l);
  const pics = [...new Set(parts.flatMap((p) => SYMBOL_PICS[p.k] ?? [SYMBOL_CARDS[p.k]]))].slice(0, 4).map((u) => `<span class="rv-unit" style="background-image:url(/img/card/${u}.webp)"></span>`).join('');
  const what = parts.map((p) => `<span class="rv-part"><strong>${esc(p.nm[l])}</strong><span class="rv-what">${bonusHtml(whOf(p, l, ctx.research?.spot))}</span></span>`).join('');
  return `<button type="button" class="rv-n rv-${st} rv-pack" style="--bg:url(${texture(ctx.faction, nd.br)})" data-act="open:${nd.k}" data-k="${nd.k}" data-req="" data-fork="" aria-label="${esc(`${name}: ${parts.map((p) => `${p.nm[l]}, ${plainBonus(whOf(p, l, ctx.research?.spot)).replace(/\n/g, ', ')}`).join('. ')}`)}">` +
    `<b>${esc(name)}</b><span class="rv-picks">${pics}</span>${costLine(st, ctx, t, left, secs, researchCost(nd.k, ctx.faction))}` +
    `<span class="rv-slide" aria-hidden="true">${what}<span class="rv-time">${l ? 'Research time' : 'Forschungszeit'} ${secs} s · ${money(researchCost(nd.k, ctx.faction), ctx.lang)}</span>${note ? `<small>${esc(note)}</small>` : ''}</span></button>`;
}

function nodeHtml(nd, ctx, t) {
  const l = ctx.lang === 'de' ? 0 : 1, st = nodeState(nd, ctx), cost = researchCost(nd.k, ctx.faction), secs = researchTime(nd.k, ctx.faction) / 60;
  const left = ctx.study?.[nd.k], pct = left !== undefined ? Math.round(100 * (1 - left / (secs * 60))) : 0;
  const other = nd.fork ? forkOther(nd.k, ctx.faction) : null;
  const note = noteOf(nd, ctx, t, st, l);
  const sym = SYMBOL_CARDS[nd.k] ? symbolHtml(nd, ctx, t, st, note) : null;
  const bk = ctx.noBuild ? '' : buildBlock(nd.k, ctx.faction, { fact: 0, air: 0, meth: 0, sat: 0 }); // which building the research needs at all ('' none); met: it stands in a match (the main menu has no match: no mark)
  const bm = bk && (!ctx.live ? '' : buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }) ? 'no' : 'ok');
  const bi = bk ? `<i class="${bm === 'ok' ? 'ok' : ''}">${bm === 'ok' ? '✓ ' : bm === 'no' ? '○ ' : ''}${esc(t.bld[bk](NEEDS_BUILD[nd.k][1]))}</i>` : '';
  return `<button type="button" class="rv-n rv-${st}${nd.fork ? ' rv-top' : ''}${sym ? ' rv-symc' : ''}" ${nd.fork ? ` style="--bg:url(/textures/research/fork-${nd.k}.jpg)"` : ''} data-act="open:${nd.k}" data-k="${nd.k}" data-req="${needKeys(nd, ctx.faction).join(',')}" data-fork="${other ? other.k : ''}" ${sym ? `aria-label="${esc(sym.label)}"` : `title="${esc(whOf(nd, l, ctx.research?.spot))}"`}>` +
    `${nd.fork ? `<span class="rv-tier"><em>${t.tier[nd.t - 1]}</em></span>` : ''}` +
    `<b>${esc(nd.nm[l])}</b>${sym ? sym.card : nd.fork ? '' : `<span class="rv-what">${bonusHtml(whOf(nd, l, ctx.research?.spot))}</span>`}` +
    (st === 'done' ? `<i class="rv-cost">✓ ${t.done}</i>` : st === 'busy' ? `<i class="rv-cost">${Math.ceil(left / 60)} ${t.sec}</i><u style="width:${pct}%"></u>` : `<i class="rv-cost">${money(cost, ctx.lang)}</i>`) +
    (nd.fork && st !== 'done' ? `<span class="rv-needs"><small>${t.forkNeeds}:</small>${nd.req.length ? needKeys(nd, ctx.faction).map((k) => `<i class="${met(ctx, k) ? 'ok' : ''}">${met(ctx, k) ? '✓' : '○'} ${esc(orderName(k, ctx.faction, l))}</i>`).join('') : `<i class="ok">–</i>`}${bi}</span>` : '') +
    (bk && !nd.fork && st !== 'done' ? `<span class="rv-needs"><small>${t.bld.head}:</small>${bi}</span>` : '') +
    (sym ? sym.more : nd.fork ? `<span class="rv-slide" aria-hidden="true"><span class="rv-part"><strong>${esc(nd.nm[l])}</strong><span class="rv-what">${bonusHtml(whOf(nd, l, ctx.research?.spot))}</span></span><span class="rv-time">${l ? 'Research time' : 'Forschungszeit'} ${secs} s · ${money(cost, ctx.lang)}</span>${note ? `<small>${esc(note)}</small>` : ''}</span>` : note ? `<small class="rv-note">${esc(note)}</small>` : '') + `</button>`;
}

/** The detail view of the open research (ctx.open), placed over its column or, for the decision, over the two cards. */
function openHtml(nd, ctx, t, brs, style, cls) {
  const l = ctx.lang === 'de' ? 0 : 1, st = nodeState(nd, ctx), all = nodesOf(ctx.faction), name = (k) => all.find((o) => o.k === k)?.nm[l] ?? k;
  const other = nd.fork ? forkOther(nd.k, ctx.faction) : null, bk = ctx.noBuild ? '' : buildBlock(nd.k, ctx.faction, { fact: 0, air: 0, meth: 0, sat: 0 });
  const needs = needKeys(nd, ctx.faction).map((k) => [met(ctx, k), orderName(k, ctx.faction, l)]), parts = packOf(nd.k, ctx.faction);
  const shown = parts ? { ...nd, nm: PACK_NAMES[ctx.faction][nd.br], wh: [0, 1].map((i) => parts.map((p) => whOf(p, i, ctx.research?.spot)).join('\n')) } : nd;
  if (parts) needs.length = 0; // what a package needs comes with it
  if (bk) needs.push([!buildBlock(nd.k, ctx.faction, { fact: ctx.factLv || 0, air: ctx.air ? 1 + (ctx.airLv || 0) : 0, meth: ctx.meth ? 1 : 0, sat: ctx.sat ? 1 : 0 }), t.bld[bk](NEEDS_BUILD[nd.k][1])]);
  const note = st === 'req' || st === 'air' || st === 'fact' || st === 'airf' || st === 'meth' || st === 'sat' ? '' : st === 'fork' ? `${t.lock}: ${other?.nm[l] ?? ''}` : st === 'poor' ? t.poor : st === 'wait' ? t.wait : '';
  const br = brs.find(([id]) => id === nd.br);
  return detailHtml(shown, ctx, { st, note, needs, keys: orderKeys(nd.k, ctx.faction), opens: all.filter((o) => !o.hide && (!parts || o.fork) && o.req.some((k) => orderKeys(nd.k, ctx.faction).includes(k))).map((o) => o.nm[l]), locks: other && st !== 'fork' && st !== 'done' ? other.nm[l] : '',
    cost: money(researchCost(nd.k, ctx.faction), ctx.lang), secs: researchTime(nd.k, ctx.faction) / 60, left: orderKeys(nd.k, ctx.faction).map((k) => ctx.study?.[k]).find((v) => v !== undefined), tier: t.tier[nd.t - 1], branch: nd.fork ? t.forkTitle : br ? br[l + 1] : '', style, cls });
}

/** The whole tree of the faction as HTML. */
export function researchTree(ctx) {
  const t = researchText(ctx.lang), l = ctx.lang === 'de' ? 0 : 1, all = nodesOf(ctx.faction).filter((nd) => !nd.hide), nodes = all.filter((nd) => !nd.fork), forks = all.filter((nd) => nd.fork), f = FACTIONS[ctx.faction];
  const fname = f ? (f[ctx.lang === 'de' ? 'de' : 'en']?.name ?? ctx.faction) : '';
  const brs = (BRANCHES[ctx.faction] ?? []).filter(([id]) => nodes.some((nd) => nd.br === id));
  const heads = brs.map(([, de, en], i) => `<h4 style="grid-column:${i + 2};grid-row:1"><b>${esc(l ? en : de)}</b></h4>`).join('');
  const tiers = [1, 2, 3].filter((tier) => nodes.some((nd) => nd.t === tier && nd.br !== 'all'));
  const packed = brs.every(([id]) => PACK_NAMES[ctx.faction]?.[id]);
  const packCells = brs.map(([id], i) => { const parts = nodes.filter((nd) => nd.br === id).sort((a, b) => a.t - b.t); return `<div class="rv-cell rv-cell-${id}" style="grid-column:${i + 2};grid-row:2">${packHtml(parts, ctx, t)}</div>`; }).join('');
  const tierCells = packed ? `<div class="rv-tl" style="grid-column:1;grid-row:2"><b>${t.tier[0]}</b></div>${packCells}` : tiers.map((tier, ti) => (ti ? '' : `<div class="rv-tl" style="grid-column:1;grid-row:2 / span ${tiers.length}"><b>${t.tier[tier - 1]}</b></div>`) + brs.map(([id], i) => `<div class="rv-cell rv-cell-${id}" style="grid-column:${i + 2};grid-row:${ti + 2}">${nodes.filter((nd) => nd.br === id && nd.t === tier).map((nd) => nodeHtml(nd, ctx, t)).join('')}</div>`).join('')).join('');
  const nTiers = packed ? 1 : [1, 2, 3].filter((tier) => nodes.some((nd) => nd.t === tier && nd.br !== 'all')).length, colBg = packed ? '' : brs.map((_, i) => `<div class="rv-colbg rv-colbg${i % 2} rv-bg-${brs[i][0]}" style="grid-column:${i + 2};grid-row:1 / span ${nTiers + 1}${packed ? '' : `;--bg:url(${texture(ctx.faction, brs[i][0])})`}"></div>`).join('');
  const open = ctx.open ? all.find((nd) => nd.k === ctx.open) : null, col = open && !open.fork ? brs.findIndex(([id]) => id === open.br) : -1;
  const inCol = col >= 0 ? openHtml(open, ctx, t, brs, `grid-column:${col + 2};grid-row:1 / span ${nTiers + 1}`, '') : '';
  const rows = `<section class="rv-tree${packed ? ' rv-packed' : ''}${inCol ? ' rv-open' : ''}" data-fac="${ctx.faction}" style="grid-template-columns:120px repeat(${brs.length},minmax(0,1fr))"><div class="rv-corner"></div>${colBg}${heads}${tierCells}${inCol}</section>`;
  const common = nodes.filter((nd) => nd.br === 'all');
  const forkTier = t.tier[Math.max(...forks.map((nd) => nd.t || 3)) - 1];
  const inFork = open?.fork ? openHtml(open, ctx, t, brs, '', ' rv-d-fork') : '';
  const forkBox = forks.length ? `<div class="rv-fork-wrap${inFork ? ' rv-open' : ''}" data-fac="${ctx.faction}"><div class="rv-tl rv-fork-tl"><b>${forkTier}</b><small>${t.forkTitle}</small></div><section class="rv-fork-box" style="--bg:url(/textures/research/fork-${ctx.faction}.jpg)"><h3><span>⚖</span> ${forkTier} · ${t.forkTitle}<small>${t.forkSub}</small></h3><div class="rv-fork-row">${forks.map((nd, i) => (i ? `<div class="rv-or"><b>${t.forkOr}</b></div>` : '') + nodeHtml(nd, ctx, t)).join('')}</div></section>${inFork}</div>` : '';
  const radar = ctx.research?.radio && ctx.radar ? `<div class="rv-radio"><b>${t.radio}</b>${ctx.radar.length ? ctx.radar.map((r) => `<span>${esc(t.tact[r.key] ?? r.key)} · ${r.no ? t[r.no] : r.cd > 0 ? `${r.cd} ${t.cd}` : t.ready}</span>`).join('') : `<span>${t.none}</span>`}</div>` : '';
  return `<div class="rv-head">${logoSvg(ctx.faction)}<div><b>${esc(fname)}</b><span>${t.hq} · ${t.title}</span></div><i class="rv-money">${money(ctx.money, ctx.lang)}</i>${ctx.canPin ? pinBtn(ctx) : ''}<button type="button" class="rv-x" data-act="close" aria-label="${t.close}">×</button></div>` +
    `<div class="rv-body" id="rvBody"><svg class="rv-lines" aria-hidden="true"></svg>${common.length ? `<section class="rv-all"><h4><b>${l ? 'General' : 'Allgemein'}</b><small>${t.allHint}</small></h4><div class="rv-strip" style="grid-template-columns:repeat(${Math.max(1, common.length)},minmax(0,1fr))">${common.map((nd) => nodeHtml(nd, ctx, t)).join('')}</div></section>` : ''}${rows}${forkBox}</div>` +
    `<div class="rv-foot"><span class="rv-leg"><i class="lg-ready"></i>${t.legend.ready}<i class="lg-done"></i>${t.legend.done}<i class="lg-lock"></i>${t.legend.locked}</span>${radar}</div>`;
}

/** Draws the lines from every node to its preconditions (SVG over the tree). Call after the HTML is in the page. */
export function drawLines(root) {
  const body = root.querySelector('.rv-body'), svg = root.querySelector('.rv-lines');
  if (!body || !svg) return;
  const b = body.getBoundingClientRect(), sx = body.scrollLeft, sy = body.scrollTop;
  const at = (el, side) => { const r = el.getBoundingClientRect(); return [(side === 'r' ? r.right : r.left) - b.left + sx, r.top + r.height / 2 - b.top + sy]; };
  const el = (k) => body.querySelector(`.rv-n[data-k="${k}"]`);
  let d = '', fk = '';
  const fcards = [...body.querySelectorAll('.rv-fork-box .rv-n')], stacked = fcards.length > 1 && Math.abs(fcards[0].getBoundingClientRect().left - fcards[1].getBoundingClientRect().left) < 4;
  for (const n of body.querySelectorAll('.rv-n')) {
    for (const k of (n.dataset.req || '').split(',').filter(Boolean)) {
      const from = el(k); if (!from) continue;
      const fr = from.getBoundingClientRect(), tr = n.getBoundingClientRect(), done = from.classList.contains('rv-done');
      if (n.closest('.rv-fork-box')) { /* tier III decision: from the bottom of each precondition, along the gap under the tree, down to the top edge of the decision box above its card (the card lists the same needs as text) */
        const tb = (body.querySelector('.rv-tree')?.getBoundingClientRect().bottom ?? fr.bottom) - b.top + sy, bt = n.closest('.rv-fork-box').getBoundingClientRect().top - b.top + sy;
        const ci = [...n.parentElement.querySelectorAll('.rv-n')].indexOf(n), req = (n.dataset.req || '').split(',').filter(Boolean), ri = req.indexOf(k);
        const fx0 = fr.left + fr.width / 2 - b.left + sx, fy0 = fr.bottom - b.top + sy, fx1 = tr.left + tr.width / 2 - b.left + sx + (stacked ? (ci ? 90 : -90) : 0), ym = tb + (bt - tb) * (0.3 + 0.4 * ci);
        const cls = `${done ? 'on' : ''} fkreq`;
        d += `<path d="M${fx0},${fy0} L${fx0},${ym} L${fx1},${ym} L${fx1},${bt}" class="${cls}" data-to="${n.dataset.k}" stroke-linejoin="round"/><circle cx="${fx1}" cy="${bt}" r="4" class="${cls}" data-to="${n.dataset.k}"/>`;
        continue;
      }
      const x0 = fr.left + fr.width / 2 - b.left + sx, y0 = fr.bottom - b.top + sy, x1 = tr.left + tr.width / 2 - b.left + sx, y1 = tr.top - b.top + sy, my = (y0 + y1) / 2;
      const gy = (from.closest('.rv-cell')?.getBoundingClientRect().bottom ?? fr.bottom) - b.top + sy + 8; /* other column: along the gap under the source row, then straight down in the target column */
      if (y1 < y0 + 4) { /* same row: side to side */ const [a0, b0] = at(from, fr.left < tr.left ? 'r' : 'l'), [a1, b1] = at(n, fr.left < tr.left ? 'l' : 'r'), mx = (a0 + a1) / 2; d += `<path d="M${a0},${b0} C${mx},${b0} ${mx},${b1} ${a1},${b1}" class="${done ? 'on' : ''}"/>`; continue; }
      d += Math.abs(x0 - x1) < 6 ? `<path d="M${x0},${y0} L${x1},${y1}" class="${done ? 'on' : ''}"/>` : `<path d="M${x0},${y0} L${x0},${gy} L${x1},${gy} L${x1},${y1}" class="${done ? 'on' : ''}" stroke-linejoin="round"/>`;
    }
    if (n.dataset.fork && n.dataset.k < n.dataset.fork) { const o = el(n.dataset.fork); if (o) { const nr = n.getBoundingClientRect(), orr = o.getBoundingClientRect(); if (Math.abs(nr.left - orr.left) < 4) { const [x0, y0] = at(n, 'l'), [x1, y1] = at(o, 'l'); fk += `<path d="M${x0},${y0} C${x0 - 30},${y0} ${x1 - 30},${y1} ${x1},${y1}" class="fk"/>`; } else { const [a, c] = nr.left < orr.left ? [n, o] : [o, n], [x0, y0] = at(a, 'r'), [x1, y1] = at(c, 'l'), mx = (x0 + x1) / 2; fk += `<path d="M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}" class="fk"/>`; } } }
  }
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); /* measure without the old lines; one px less, or a fractional width keeps a sideways scrollbar alive */
  svg.setAttribute('width', body.scrollWidth - 1); svg.setAttribute('height', body.scrollHeight);
  svg.innerHTML = d + fk;
  /* hovering a decision card lights up the lines that lead to it */
  for (const n of body.querySelectorAll('.rv-fork-box .rv-n')) {
    const set = (on) => svg.querySelectorAll(`[data-to="${n.dataset.k}"]`).forEach((p) => p.classList.toggle('hl', on));
    n.onmouseenter = () => set(true); n.onmouseleave = () => set(false);
  }
}

/** Click inside the tree -> action for the server, { type: 'close' } or null. */
export function researchClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (act?.startsWith('open:')) return { type: 'open', key: act.slice(5) };
  if (act?.startsWith('unit:')) return { type: 'unit', key: act.slice(5) };
  if (!ctx.live || !act?.startsWith('res:')) return null;
  const nd = nodesOf(ctx.faction).find((n) => n.k === act.slice(4));
  return nd && nodeState(nd, ctx) === 'ready' ? { type: 'research', key: nd.k } : null;
}
