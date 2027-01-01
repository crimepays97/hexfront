// sit-info.js - what the info window shows while the mouse is over a situation card to choose from or over a running bonus at the side of the screen (Bene 27.12.2026):
// whose it is, what it does (told from the side of the player, also for the enemy's), how long it still runs and how it stands. Same kind of sheet as money-info.js.
import { SIT, sitSquare, sitTax } from './situation.js';
import { COMEBACK } from './sit-look.js';
import { RT, oilRate } from './rt.js';
import { BOON, PLAZA } from './plaza.js';
import { boonPic, boonRow, boonTitle } from './boons.js';
import { BOSS } from './sim.js';
import { HOUSE, bossShare, bossSite } from './houses.js';
import { vipOf } from './vip.js';
import { pointsMult } from './probe.js';
import { boonHouseKey, boonName, clock, sitName, sitSay } from './situation-ui.js';

const C = SIT.cards, pc = (v) => Math.round(v * 100);
/** The enemy's card in words for the player: "you" is always the one who reads. n = number format, m = factor of the act. */
const FOE = {
  de: {
    grab: (n, m) => `${C.grab.secs} s lang bekommt der Gegner ${n(C.grab.points * m)} Punkte für jedes Haus, das er neu einnimmt.`,
    red: () => `Die nächsten ${C.red.pays} Häuser-Auszahlungen zählen × ${C.red.mult}, für beide Seiten.`,
    bounty: (n, m) => `Jedes Fahrzeug ab Tier III, das du verlierst, bringt dem Gegner ${n(C.bounty.points * m)} Punkte, bis zum Ende.`,
    third: () => 'Der Gegner darf einen Taktikschlag mehr einsetzen, als er vor dem Match gewählt hat.',
    roof: () => 'Alle Dachstellungen des Gegners sind eine Stufe aufgestiegen.',
    salvage: () => `Der Gegner bekommt ${pc(C.salvage.share)} % vom Preis jedes Fahrzeugs zurück, das er verliert.`,
    chef: () => `Der Gegner hat einen Commander-Punkt mehr, bekommt aber ${C.chef.secs} s lang kein Einkommen.`,
    falle: () => `Die nächsten ${C.falle.houses} Häuser, die du dem Gegner abnimmst, explodieren: ${C.falle.dmg} Schaden an deinen Einheiten dort.`,
    einzug: () => `Bis zu ${C.einzug.men} Arbeiter des Gegners sind zu Infanteristen geworden.`,
    keil: () => `Gegnerische Fahrzeuge ab ${C.keil.n} im Verband fahren ${pc(C.keil.speed)} % schneller und haben +${C.keil.armor} Panzerung.`,
    wette: (n) => `Der Gegner hat ${n(C.wette.stake)} $ gesetzt. Hält er am Ende mehr Häuser als du, bekommt er ${n(C.wette.win)} $.`,
    steuer: (n) => `Jedes Haus des Gegners zahlt ihm ${C.steuer.pay} $ pro Sekunde, höchstens ${n(C.steuer.max)} $.`,
    pipe: () => `${pc(C.pipe.share)} % deiner Ölförderung fließen zum Gegner.`,
    knacker: () => `Die Infanterie des Gegners hat +${C.knacker.pen} Durchschlag gegen deine Panzerung.`,
    adler: () => `Die Infanterie des Gegners schießt im Stand ${pc(C.adler.range)} % weiter.`,
    tunnel: () => `Die nächsten ${C.tunnel.men} gekauften Infanteristen des Gegners kommen aus einem seiner Häuser.`,
    leih: () => `Der Gegner hat für ${C.leih.secs} s seine stärksten Fahrzeuge geliehen.`,
    trommel: () => 'Granaten fallen auf die Stadt. Sie treffen beide Seiten.',
    platz: () => `Der Stadtplatz bringt ${pc(C.platz.bonus)} % Einkommen, für wen immer er gehört, also auch für dich.`,
    rache: () => `Der Gegner macht für jeden eigenen Verlust ${pc(C.rache.step)} % mehr Schaden, höchstens ${pc(C.rache.max)} %.`,
  },
  en: {
    grab: (n, m) => `For ${C.grab.secs} s the enemy gets ${n(C.grab.points * m)} points for every house newly taken.`,
    red: () => `The next ${C.red.pays} house payouts count × ${C.red.mult}, for both sides.`,
    bounty: (n, m) => `Every vehicle of tier III or higher you lose is worth ${n(C.bounty.points * m)} points to the enemy, to the end.`,
    third: () => 'The enemy may use one tactic strike more than was chosen before the match.',
    roof: () => "All the enemy's roof emplacements went up one level.",
    salvage: () => `The enemy gets back ${pc(C.salvage.share)} % of the price of every vehicle lost.`,
    chef: () => `The enemy has one commander point more, but no income for ${C.chef.secs} s.`,
    falle: () => `The next ${C.falle.houses} houses you take from the enemy blow up: ${C.falle.dmg} damage to your units there.`,
    einzug: () => `Up to ${C.einzug.men} of the enemy's workers have become foot soldiers.`,
    keil: () => `Enemy vehicles in groups of ${C.keil.n} or more are ${pc(C.keil.speed)} % faster and have +${C.keil.armor} armour.`,
    wette: (n) => `The enemy has staked $${n(C.wette.stake)}. Holding more houses than you at the end pays $${n(C.wette.win)}.`,
    steuer: (n) => `Every house of the enemy pays $${C.steuer.pay} per second, at most $${n(C.steuer.max)}.`,
    pipe: () => `${pc(C.pipe.share)} % of your oil production flows to the enemy.`,
    knacker: () => `The enemy's infantry has +${C.knacker.pen} penetration against your armour.`,
    adler: () => `The enemy's infantry shoots ${pc(C.adler.range)} % further while standing.`,
    tunnel: () => `The enemy's next ${C.tunnel.men} bought foot soldiers come out of one of the enemy's houses.`,
    leih: () => `The enemy has borrowed the strongest vehicles for ${C.leih.secs} s.`,
    trommel: () => 'Shells fall on the town. They hit both sides.',
    platz: () => `The town square gives ${pc(C.platz.bonus)} % income to whoever holds it, so to you as well.`,
    rache: () => `The enemy deals ${pc(C.rache.step)} % more damage for each unit lost, at most ${pc(C.rache.max)} %.`,
  },
};
const T = {
  de: { mine: 'Gehört dir', foe: 'Gehört dem Gegner', pick: 'Karte zur Wahl', own: 'Für deine Lage, nur du siehst sie', both: 'Liegt auch beim Gegner', help: 'Aufholkarte', secs: 'Dauer', left: 'Noch', end: 'bis zum Ende', hold: 'solange gehalten', falle: 'Fallen übrig', tunnel: 'Infanteristen übrig', red: 'Auszahlungen übrig', houses: 'Häuser (du : Gegner)', now: 'Bringt gerade', loss: 'Verluste seitdem', dmg: 'Schaden gerade', sq: 'Stadtplatz gehört', me: 'dir', them: 'dem Gegner', no: 'niemandem', fire: 'Einschlag in', firing: 'Beschuss läuft',
    inc: ['Dein Einkommen', 'Einkommen des Gegners'], lock: 'Gesperrt noch', nobody: 'Gehört niemandem', squareFree: 'Stell dich allein auf den Platz, dann gehört er dir. Mit mehr Einheiten geht es schneller.', take: 'Einnehmen mit einer Einheit', taking: ['Du nimmst ihn ein', 'Der Gegner nimmt ihn ein'], squareSay: ['Dir gehört der Platz mitten in der Stadt.', 'Dem Gegner gehört der Platz mitten in der Stadt. Nimm ihn ein, dann bekommst du den Bonus.'],
    takeH: 'Einnehmen', house: 'Haus', block: 'Häuserblock', houses: 'Häuser', yours: 'Davon deine', pays: 'Punkte', heals: ['Eigene Einheiten heilen', 'Gegner heilen', 'Einheiten des Halters heilen'], cheaper: ['Eigene Einheiten kosten', 'Gegner zahlen', 'Einheiten kosten den Halter'], ps: 'HP/s', bossIn: 'Boni beginnen in', rate: ['Deine Feuerrate', 'Feuerrate des Gegners'], cxp: ['Deine Commander-XP', 'Commander-XP des Gegners'], bossHp: 'HP des Verstecks', bossSay: ['Fällt sein Versteck, stirbt er und die Boni enden.', 'Zerstöre sein Versteck, dann enden die Boni.'] },
  en: { mine: 'Yours', foe: "The enemy's", pick: 'Card to choose', own: 'For your situation, only you see it', both: 'The enemy may choose it, too', help: 'Comeback card', secs: 'Duration', left: 'Left', end: 'to the end', hold: 'while held', falle: 'Traps left', tunnel: 'Foot soldiers left', red: 'Payouts left', houses: 'Houses (you : enemy)', now: 'Pays right now', loss: 'Losses since', dmg: 'Damage right now', sq: 'Town square held by', me: 'you', them: 'the enemy', no: 'nobody', fire: 'Impact in', firing: 'Shelling',
    inc: ['Your income', "The enemy's income"], lock: 'Locked for', nobody: 'Belongs to nobody', squareFree: 'Stand on the square alone and it is yours. More units take it faster.', take: 'Taking it with one unit', taking: ['You are taking it', 'The enemy is taking it'], squareSay: ['You hold the square in the middle of the town.', 'The enemy holds the square in the middle of the town. Take it and the bonus is yours.'],
    takeH: 'Taking it', house: 'House', block: 'City block', houses: 'Houses', yours: 'Yours', pays: 'Points', heals: ['Your units heal', 'Enemy units heal', "The holder's units heal"], cheaper: ['Your units cost', 'Enemy units cost', 'Units cost the holder'], ps: 'HP/s', bossIn: 'Bonuses begin in', rate: ['Your rate of fire', "The enemy's rate of fire"], cxp: ['Your commander XP', "The enemy's commander XP"], bossHp: 'HP of the hideout', bossSay: ['If his hideout falls he dies and the bonuses end.', 'Destroy his hideout and the bonuses end.'] },
};
/** What the mouse is over (sitHover in situation-ui.js): { key, owner: a side, or null for a card to choose, own: the third card } -> the sheet for unit-stats.js. */
export function sitInfo(b, me, { key, owner, own, goal }, lang) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v, d = 0) => v.toLocaleString(l === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: d }), foe = owner !== null && owner !== me, S = 60, rows = [], add = (k, v) => rows.push(`<div class="ct-row"><span>${k}</span><b>${v}</b></div>`);
  const free = owner !== null && owner < 0 && key !== 'square', who = free ? `<div class="mi-who mi-free">${t.nobody}</div>` : owner === null ? `<div class="mi-who">${t.pick}</div>` : `<div class="mi-who ${foe ? 'mi-foe' : 'mi-me'}">${foe ? t.foe : t.mine}</div>`, sheet = (pic, say, title) => ({ card: 'sit', title, lang, sheet: `${pic}${who}<p class="mi-p">${say}</p>${rows.join('')}` });
  if ((key === 'hosp' || key === 'bazaar') && b.boon) { // a house: its model turns in the window (site-model.js), in the view of the cards of the buildings
    add(...(key === 'hosp' ? [t.heals[free ? 2 : foe ? 1 : 0], `${BOON.heal} ${t.ps}`] : [t.cheaper[free ? 2 : foe ? 1 : 0], `−${pc(BOON.cheap)} %`])); add(t.secs, t.hold);
    if (goal?.k !== undefined && foe) { const h = b.hz, by = h.ct[goal.k]; add(t.takeH, `${h.need?.[goal.k] ?? HOUSE.secs} s`); if (by >= 0 && h.cs[goal.k] > 0) add(t.taking[by === me ? 0 : 1], `${Math.floor(Math.min(1, h.cs[goal.k] / (h.need?.[goal.k] ?? HOUSE.secs)) * 100)} %`); } // chosen as a goal (goal-pick.js)
    const model = { key: key === 'hosp' ? 'hospital' : key, fac: null, level: 1, foe: false };
    return { card: key, site: true, build: true, lang, model, title: boonName(key, l), html: `<div class="ct-name">${boonName(key, l)}</div>${who}${rows.join('')}` };
  }
  const bk = boonHouseKey(key), hk = goal?.k ?? -1;
  if (bk) { // another bonus house (boons.js): what it gives, how many of them the side holds, how long it takes
    const n = owner >= 0 && owner !== null ? Math.max(1, b.boon?.[owner]?.n?.[bk] ?? 1) : 1, h = b.hz, k = hk >= 0 ? hk : h.bon.indexOf(bk), need = h.need?.[k] ?? HOUSE.secs, by = h.ct[k];
    add(...boonRow(bk, l, n)); if (n > 1) add(t.houses.split(' ')[0], n); if (foe) { add(t.takeH, `${need} s`); if (by >= 0 && h.cs[k] > 0) add(t.taking[by === me ? 0 : 1], `${Math.floor(Math.min(1, h.cs[k] / need) * 100)} %`); } add(t.secs, t.hold);
    return { card: 'sit', title: boonTitle(bk, l), lang, sheet: `${boonPic(bk, true) ? `<div class="mi-pic" style="background-image:url(${boonPic(bk, true)})"></div>` : ''}${who}${rows.join('')}` };
  }
  if (key === 'block') { // a block of houses as the goal of "conquer" (blocks.js): how many, how many are yours, what they pay together
    const h = b.hz, ks = goal.ks; add(t.houses, `${ks.length}`); add(t.yours, `${ks.filter((k) => h.own[k] === me).length} / ${ks.length}`); add(t.pays, `${num(ks.reduce((a, k) => a + h.val[k], 0))} / ${HOUSE.every} s`);
    return { card: 'sit', title: t.block, lang, sheet: `${who}${rows.join('')}` };
  }
  if (key === 'house') { // an ordinary house as the goal of "conquer" (conquer.js): what it pays and how long it takes
    const h = b.hz, k = goal.k, by = h.ct[k], need = h.need?.[k] ?? HOUSE.secs, gift = h.bon?.[k]; if (gift) add(...boonRow(gift, l)); add(t.pays, `${num(h.val[k])} / ${HOUSE.every} s`); add(t.takeH, `${need} s`); if (by >= 0 && h.cs[k] > 0) add(t.taking[by === me ? 0 : 1], `${Math.floor(Math.min(1, h.cs[k] / need) * 100)} %`);
    return { card: 'sit', title: gift ? boonTitle(gift, l) : t.house, lang, sheet: `${who}${rows.join('')}` };
  }
  if (key === 'square' && owner < 0) { // nobody holds it: how to take it
    const z = b.plaza; add(t.inc[0], `+${pc(sitSquare(b, RT.bonus))} %`); add(t.take, `${PLAZA.secs} s`); if (z.take >= 0) add(t.taking[z.take === me ? 0 : 1], `${Math.floor(z.p * 100)} %`);
    return { card: 'sit', title: boonName(key, l), lang, sheet: `<div class="mi-pic" style="background-image:url(/img/sit/square.webp)"></div><div class="mi-who">${t.nobody}</div><p class="mi-p">${t.squareFree}</p>${rows.join('')}` };
  }
  if (key === 'boss') { // La Familia: the boss in his hideout; the bonuses begin ten seconds after he moved in
    const ins = b.hz.inside?.[owner], sh = ins && b.units.find((u) => u.id === ins.sid), on = !!b.hz.boss?.[owner];
    if (ins && !on) add(t.bossIn, `${Math.max(1, Math.ceil(BOSS.secs - (b.tick - ins.at) / S))} s`);
    const f = foe && b.alt ? 'any' : ins ? bossSite(b, owner & 1, ins.k) : 1; // of the enemy's boss only the span: the exact figure would tell how far forward he sits
    add(t.inc[foe ? 1 : 0], `+${bossShare(BOSS.income, lang, f)} %`); add(t[b.cxp ? 'cxp' : 'rate'][foe ? 1 : 0], `+${bossShare(b.cxp ? BOSS.xp : BOSS.fire, lang, f)} %`); if (sh && !foe) add(t.bossHp, `${num(Math.max(0, sh.hp))} / ${num(sh.mh)}`);
    return sheet(`<div class="mi-pic" style="background-image:url(${vipOf(b.factions?.[owner]).w === 'bos' ? '/img/card/bos.webp' : `/img/wiki/${b.factions[owner]}.webp`});background-position:center 6%"></div>`, t.bossSay[foe ? 1 : 0], boonName(key, l, b.factions?.[owner]));
  }
  if (key === 'square') { // the big square: who holds it, what it pays, how long nobody can take it
    add(t.inc[foe ? 1 : 0], `+${pc(sitSquare(b, RT.bonus))} %`); if (b.plaza.lock > b.tick) add(t.lock, clock((b.plaza.lock - b.tick) / S)); if (goal) add(t.take, `${PLAZA.secs} s`); add(t.secs, t.hold);
    return sheet('<div class="mi-pic" style="background-image:url(/img/sit/square.webp)"></div>', t.squareSay[foe ? 1 : 0], boonName(key, l));
  }
  const c = C[key], m = pointsMult(b), on = owner === null ? null : b.sit.on[owner], v = on?.[key];
  if (owner === null) { rows.push(`<div class="mi-sub"><span>${own ? t.own : t.both}</span></div>`); if (COMEBACK.has(key)) rows.push(`<div class="mi-sub"><span>${t.help}</span></div>`); if (c.secs) add(t.secs, clock(c.secs)); }
  else {
    if (key === 'falle' || key === 'tunnel') add(t[key], v || 0);
    else if (key === 'red') add(t.red, v || 0);
    else if (key === 'bounty' || key === 'third') add(t.left, t.end);
    else if (c.secs && v > b.tick) add(t.left, clock((v - b.tick) / S));
    if (key === 'wette' || key === 'steuer') add(t.houses, `${b.hz?.n[me] ?? 0} : ${b.hz?.n[1 - me] ?? 0}`);
    if (key === 'steuer') add(t.now, `${num(sitTax(b, owner))} $/s`);
    if (key === 'pipe' && v > b.tick) add(t.now, `${num(oilRate(b, 1 - owner) * (c.share / (1 - c.share)), 1)} ${l === 'de' ? 'Öl/s' : 'oil/s'}`); // the enemy's rate is what is left to him
    if (key === 'rache') { const n = on.rage ?? 0; add(t.loss, n); add(t.dmg, `+${pc(Math.min(c.max, n * c.step))} %`); }
    if (key === 'platz') add(t.sq, b.plaza?.own === me ? t.me : b.plaza?.own === 1 - me ? t.them : t.no);
    if (key === 'trommel' && v > b.tick) { const s = c.warn - (c.secs - (v - b.tick) / S); add(s > 0 ? t.fire : t.firing, s > 0 ? `${Math.ceil(s)} s` : clock((v - b.tick) / S)); }
  }
  return sheet(`<div class="mi-pic" style="background-image:url(/img/sit/${key}.webp)"></div>`, foe ? FOE[l][key]?.(num, m) ?? sitSay(key, l, m) : sitSay(key, l, m, b.sit.third[me] ?? 'strike', b.factions?.[me]), sitName(key, l));
}
