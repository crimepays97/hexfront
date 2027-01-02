// house-win.js - the small window of a clicked house: health, who holds it, and the upgrades (house-up.js). Same look as the building windows (yard.css).
import { esc, num, priceK } from './hotbar.js';
import { metres } from './metres.js';
import { boonKey, boonLine, boonPic, boonTitle } from './boons.js';
import { icon } from './tablet-icons.js';
import { CAMERA_ICON } from './unit-stats.js';
import { CARD_ICON, cardName } from './rt-cards.js';
import { bossBonusText, bossGain } from './houses.js';
import { UNITS } from './sim.js';
import { vipText } from './vip.js';
import { UP, upPrice, upsOf, complexOf, depotOf } from './house-up.js';
import { RT } from './rt.js';
import { recAt, recCheck } from './recruit-house.js';

const T = {
  de: { house: 'Haus', floors: (n) => `${n} Stockwerk${n > 1 ? 'e' : ''}`, hp: 'HP', mine: 'Gehört dir', foe: 'Gehört dem Gegner', free: 'Niemand hält es', wreck: 'Eingestürzt', close: 'Schließen',
    boss: (v) => `${v.who} aktiv`, evac: 'Evakuieren', evacTip: (v) => `Der ${v.who} zieht aus, fährt mit seiner Wache zu einem anderen Haus von dir und zieht dort ein. Unterwegs gibt es keine Boni.`, up: 'Ausbau', locked: 'Nur ein Haus, das du hältst, lässt sich ausbauen.', garrison: 'Besatzung', bunker: 'Bunker', built: 'gebaut', off: 'nicht im Kampf', need: 'zu teuer',
    hint: { mor: 'Artillerie auf dem Dach', mg: 'MG-Nest auf dem Dach', pak: 'Panzerabwehr auf dem Dach', bunker: 'Stahlplatten: doppelte HP', pool: 'Ein Pool. Nur für den Flex.', wrb: 'Neuer Spawn-Punkt für alle Einheiten' }, pool: 'Pool', roof: 'Dach · nur eine Stellung', fort: 'Befestigung', one: 'Es steht schon eine Stellung auf dem Dach.', limit: 'Limit der Befestigungen erreicht.',
    note: `Alles auf dem Dach hat ${metres(UP.roofRange, 'de')} mehr Reichweite. Bodeneinheiten schießen nicht aufs Dach, nur Luftfahrzeuge.`,
    wrb: 'Rekrutierungs\u00adhaus', recHead: 'Rekrutierung', recMove: 'Dein jetziges Rekrutierungshaus wird dafür aufgegeben.', recBar: 'Hier nicht möglich: Dachstellung, Lager, VIP oder Bonus-Haus.', recNote: (hp) => `Alle neuen Einheiten kommen hier heraus statt in der Basis. ${hp} HP. Solange es steht, kann der Gegner das Haus nicht einnehmen. Ist es zerstört, ist der Spawn-Punkt weg.`,
    depot: 'Schmuggler-Lager', depotHead: 'Schmuggel', depotElse: 'Du hast schon ein Lager.', giveUp: 'Lager aufgeben', depotHint: 'Schmuggler bringen Diamantensplitter hierher',
    depotNote: (n, v) => `Jeder Schmuggler nimmt an deiner Linie bis zu ${n} Splitter mit, bringt sie ins Lager, läuft zurück und kassiert ${v} $ je Splitter. Nur ein Lager. Nimmt der Gegner das Haus oder stürzt es ein, ist das Lager weg.`,
    giveUpTip: (v) => `Du bekommst ${v} $ zurück. Splitter, die noch unterwegs sind, kommen zurück in den Vorrat.` },
  en: { house: 'House', floors: (n) => `${n} floor${n > 1 ? 's' : ''}`, hp: 'HP', mine: 'You hold it', foe: 'The enemy holds it', free: 'Nobody holds it', wreck: 'Collapsed', close: 'Close',
    boss: (v) => `${v.who} active`, evac: 'Evacuate', evacTip: (v) => `The ${v.who} moves out, drives with his guards to another house of yours and moves in there. No bonuses on the way.`, up: 'Upgrades', locked: 'Only a house you hold can be upgraded.', garrison: 'Garrison', bunker: 'Bunker', built: 'built', off: 'not in battle', need: 'too expensive',
    hint: { mor: 'Artillery on the roof', mg: 'Machine gun nest on the roof', pak: 'Anti-tank on the roof', bunker: 'Steel plates: double HP', pool: 'A pool. Only for the flex.', wrb: 'New spawn point for all units' }, pool: 'Pool', roof: 'Roof · one emplacement only', fort: 'Fortification', one: 'A roof emplacement is already built.', limit: 'Fortification limit reached.',
    note: `Everything on the roof has ${metres(UP.roofRange, 'en')} more range. Ground units do not shoot at the roof, only aircraft do.`,
    wrb: 'Recruiting house', recHead: 'Recruiting', recMove: 'Your present recruiting house is given up for it.', recBar: 'Not possible here: roof emplacement, warehouse, VIP or bonus house.', recNote: (hp) => `All new units come out here instead of at the base. ${hp} HP. While it stands the enemy cannot take the house. Once it is destroyed the spawn point is gone.`,
    depot: 'Smuggler warehouse', depotHead: 'Smuggling', depotElse: 'You already have a warehouse.', giveUp: 'Give up warehouse', depotHint: 'Smugglers carry diamond shards here',
    depotNote: (n, v) => `Every smuggler takes up to ${n} shards at your line, carries them into the warehouse, walks back and collects $${v} per shard. One warehouse only. If the enemy takes the house or it collapses, the warehouse is gone.`,
    giveUpTip: (v) => `You get $${v} back. Shards still on the way return to your store.` },
};
/** A bonus house of the new "Classic" (boons.js): { pic, de: [name, bonus], en }, or null. */
const boonHouse = (b, c) => { const key = b.boon && boonKey(c); return key ? { pic: boonPic(key, c.boon), de: [boonTitle(key, 'de'), boonLine(key, 'de')], en: [boonTitle(key, 'en'), boonLine(key, 'en')] } : null; };
const ORDER = ['mor', 'mg', 'pak', 'bunker', 'pool', 'depot', 'undepot', 'wrb'];
const OWN_ICON = ['bunker', 'pool', 'depot', 'wrb']; // no unit card behind them: an icon of their own
const ROOF = ['mor', 'mg', 'pak'];

/** ctx: { b (state with the pending orders), i (building index), team, live, money, lang } -> HTML of the window, or '' when there is no such house. */
export function houseWindow(ctx) {
  const t = T[ctx.lang === 'de' ? 'de' : 'en'], b = ctx.b, c = b?.city?.[ctx.i], vip = vipText(b?.factions?.[ctx.team], ctx.lang);
  if (!c || c.stall) return '';
  const k = complexOf(b, ctx.i), own = k < 0 ? -1 : b.hz.own[k], mine = own === ctx.team, has = upsOf(b, ctx.i);
  const pct = Math.max(0, Math.min(100, Math.round((100 * Math.max(0, c.hp)) / c.mh)));
  const q = boonHouse(b, c), [name, gift] = q ? q[ctx.lang === 'de' ? 'de' : 'en'] : [];
  const head = `<div class="yw-head"><b>${q ? esc(name) : `${esc(t.house)} · ${esc(t.floors(c.fl))}`}</b><button type="button" data-act="close">×</button></div>` +
    (q && !c.dead ? `<div class="hw-boon"${q.pic ? ` style="background-image:url(${q.pic})"` : ''}><b>${esc(gift)}</b></div>` : '');
  const state = c.dead ? t.wreck : own < 0 ? t.free : mine ? t.mine : t.foe;
  const hp = `<div class="hw-hp${pct < 35 ? ' low' : ''}" role="img" aria-label="${esc(t.hp)} ${pct} %"><i style="width:${pct}%"></i></div><p class="hw-line"><span>${esc(t.hp)}</span><b>${num(Math.max(0, c.hp), ctx.lang)} / ${num(c.mh, ctx.lang)}</b></p><p class="hw-line"><span>${esc(state)}</span></p>`;
  const boss = !c.dead && k >= 0 && b.hz.boss?.[ctx.team]?.k === k && mine ? `<p class="hw-boss"><b>${esc(t.boss(vip))}</b><span>${esc(bossBonusText(ctx.lang, !!b.cxp, bossGain(b, ctx.team)))}</span></p>` : '';
  const evac = !c.dead && mine && k >= 0 && b.hz.inside?.[ctx.team]?.k === k && ctx.live ? `<button type="button" class="hb-card hb-u hw-up" data-act="evac" title="${esc(t.evacTip(vip))}"><span class="hb-name">${esc(t.evac)}</span></button><p class="hw-note">${esc(t.evacTip(vip))}</p>` : '';
  if (c.dead) return head + hp;
  if (!mine) return head + hp + boss + `<p class="hw-note">${esc(t.locked)}</p>`;
  const rec = recAt(b, k), recBar = !rec && recCheck(b, ctx.team, ctx.i, k, has) === 'recplace', roofTaken = rec || ROOF.some((k) => has[k]);
  const card = (key, elsewhere = false) => {
    const taken = (ROOF.includes(key) && roofTaken && !has[key]) || (key === 'depot' && (elsewhere || rec) && !has[key]) || (key === 'wrb' && recBar), done = !!has[key], price = upPrice(key, b.alt), full = ROOF.includes(key) && !done && ((ctx.forts ?? 0) >= (ctx.maxForts ?? 99) || ((ctx.kinds?.[key]) ?? 0) >= (ctx.maxPerFort ?? 99)), off = !ctx.live || done || taken || full || ctx.money < price;
    const name = OWN_ICON.includes(key) ? t[key] : cardName(key, ctx.lang === 'de' ? 'de' : 'en');
    const why = !ctx.live ? t.off : done ? t.built : taken ? (rec || key === 'wrb' ? t.recBar : key === 'depot' ? t.depotElse : t.one) : full ? t.limit : ctx.money < price ? t.need + ' (' + (ctx.lang === 'en' ? 'missing ' : 'es fehlen ') + num(Math.ceil(price - ctx.money), ctx.lang) + ' $)' : t.hint[key];
    return `<button type="button" class="hb-card hb-u hw-up${key === 'bunker' ? ' hw-bunker' : ''}${off ? ' hb-off' : ''}${done ? ' hb-on' : ''}" data-act="up:${key}"${off ? ' disabled' : ''} title="${esc(t.hint[key])}" aria-label="${esc(`${name} · ${num(price, ctx.lang)} $ · ${why}`)}">` +
      `<span class="hb-img">${icon(OWN_ICON.includes(key) ? key : CARD_ICON[key], { size: 26 })}</span><span class="hb-name">${esc(name)}</span><span class="hb-price">${done ? '✓' : priceK(price, ctx.lang)}</span></button>`;
  };
  const pool = !c.dead && k >= 0 && b.hz.inside?.[ctx.team]?.k === k ? `<p class="hw-line hw-sep"><b>${esc(vip.hide)}</b></p><div class="hw-ups hw-ups1">${card('pool')}</div><p class="hw-note">${esc(t.hint.pool)}</p>` : ''; // the pool: only on the house that carries the boss's hideout (house-up.js)
  let smuggle = ''; // La Familia: the smugglers' warehouse, one per player
  if (b.factions?.[ctx.team] === 'cartel') {
    const at = depotOf(b, ctx.team), elsewhere = at >= 0 ? at !== ctx.i : !!b.hup?.some((o) => o.key === 'depot' && (o.own ?? o.team) === ctx.team && o.i !== ctx.i);
    const back = num(UP.depotPrice * UP.depotBack, ctx.lang);
    smuggle = `<p class="hw-line hw-sep"><b>${esc(t.depotHead)}</b></p><div class="hw-ups hw-ups1">${card('depot', elsewhere)}</div>` +
      (c.dp === ctx.team ? `<button type="button" class="hw-follow" data-act="up:undepot" title="${esc(t.giveUpTip(back))}"${ctx.live && !has.undepot ? '' : ' disabled'}><span>${esc(t.giveUp)}</span></button>` : '') +
      `<p class="hw-note">${esc(elsewhere ? t.depotElse : t.depotNote(RT.shardCarry, num(RT.shardValue, ctx.lang)))}</p>`;
  }
  const recruit = b.alt && b.factions?.[ctx.team] === 'cartel' ? `<p class="hw-line hw-sep"><b>${esc(t.recHead)}</b></p><div class="hw-ups hw-ups1">${card('wrb')}</div><p class="hw-note">${esc(recBar ? t.recBar : t.recNote(num(UNITS.wrb.hp, ctx.lang)) + (!rec && b.rec?.[ctx.team] ? ' ' + t.recMove : ''))}</p>` : ''; // La Familia: the recruiting house
  const rf = b.units?.find((u) => u.roof === ctx.i && !u.dead && ROOF.includes(u.t)), follow = rf ? `<button type="button" class="hw-follow" data-act="follow:${rf.id}">${CAMERA_ICON}<span>${ctx.lang === 'de' ? 'Folgen' : 'Follow'}</span></button>` : ''; // the emplacement on this roof: the camera rides in it
  return head + hp + boss + evac + `<p class="hw-line"><b>${esc(t.roof)}</b></p><div class="hw-ups">${ROOF.map((key) => card(key)).join('')}</div>${follow}<p class="hw-line hw-sep"><b>${esc(t.fort)}</b></p><div class="hw-ups hw-ups1">${card('bunker')}</div>${recruit}${smuggle}${pool}<p class="hw-note">${esc(t.note)}</p>`;
}

const M = {
  de: { mor: `Auf dem Dach, +${metres(UP.roofRange, 'de')} Reichweite`, mg: `Auf dem Dach, +${metres(UP.roofRange, 'de')} Reichweite`, pak: `Auf dem Dach, +${metres(UP.roofRange, 'de')} Reichweite`, bunker: 'Stahlplatten: doppelte HP', pool: 'Nur für den Flex', wrb: (hp) => `Neuer Spawn-Punkt mit ${hp} HP`, wrbMove: 'Ersetzt dein jetziges Rekrutierungshaus', depot: (v) => `${v} $ je Diamantensplitter`, evac: 'Umzug, unterwegs keine Boni', undepot: (v) => `Du bekommst ${v} $ zurück`,
    one: 'Das Dach ist schon belegt', elsewhere: 'Du hast schon ein Lager', bar: 'Hier nicht: Haus schon belegt', limit: 'Limit der Befestigungen erreicht', built: 'Gebaut', ride: 'Gebaut. Klick: Kamera fährt mit', roofNote: 'Dachstellungen trifft nur, was fliegt.' },
  en: { mor: `On the roof, +${metres(UP.roofRange, 'en')} range`, mg: `On the roof, +${metres(UP.roofRange, 'en')} range`, pak: `On the roof, +${metres(UP.roofRange, 'en')} range`, bunker: 'Steel plates: double HP', pool: 'Only for the flex', wrb: (hp) => `New spawn point with ${hp} HP`, wrbMove: 'Replaces your present recruiting house', depot: (v) => `$${v} per diamond shard`, evac: 'He moves, no bonuses on the way', undepot: (v) => `You get $${v} back`,
    one: 'The roof is already taken', elsewhere: 'You already have a warehouse', bar: 'Not here: house already in use', limit: 'Fortification limit reached', built: 'Built', ride: 'Built. Click: ride along', roofNote: 'Only aircraft can hit roof emplacements.' },
};
/** The same for the info window of the new Classic (Bene 27.12.2026): { title, html }, one line per upgrade with what it does and its price; null when there is no such house. The clicks are those of houseWindow. */
export function houseMenu(ctx) {
  const l = ctx.lang === 'de' ? 'de' : 'en', t = T[l], m = M[l], b = ctx.b, c = b?.city?.[ctx.i];
  if (!c || c.stall) return null;
  const k = complexOf(b, ctx.i), own = k < 0 ? -1 : b.hz.own[k], mine = !c.dead && own === (ctx.team & 1), has = upsOf(b, ctx.i), q = boonHouse(b, c), inside = mine && b.hz.inside?.[ctx.team]?.k === k;
  const pct = Math.max(0, Math.min(100, Math.round((100 * Math.max(0, c.hp)) / c.mh))), state = c.dead ? t.wreck : own < 0 ? t.free : mine ? t.mine : t.foe;
  let html = `<div class="im-top"><b class="${mine ? 'im-me' : own >= 0 && !c.dead ? 'im-foe' : ''}">${esc(state)}</b><b>${num(Math.max(0, c.hp), l)} / ${num(c.mh, l)} HP</b></div><div class="im-hp${pct < 35 ? ' low' : ''}"><i style="width:${pct}%"></i></div>`;
  if (q && !c.dead) html += `<p class="im-gift">${esc(q[l][1])}</p>`;
  if (inside && b.hz.boss?.[ctx.team]?.k === k) html += `<p class="im-gift">${esc(t.boss(vipText(b.factions?.[ctx.team], l)))}: ${esc(bossBonusText(l, !!b.cxp, bossGain(b, ctx.team)))}</p>`;
  if (!mine) return { title: esc(q ? q[l][0] : `${t.house} · ${t.floors(c.fl)}`), html: html + (c.dead ? '' : `<p class="im-say">${esc(t.locked)}</p>`) };
  const cartel = b.factions?.[ctx.team] === 'cartel', rec = recAt(b, k), roof = ROOF.find((r) => has[r]), gun = b.units?.find((u) => u.roof === ctx.i && !u.dead && ROOF.includes(u.t));
  const at = cartel ? depotOf(b, ctx.team) : -1, elsewhere = at >= 0 ? at !== ctx.i : !!b.hup?.some((o) => o.key === 'depot' && (o.own ?? o.team) === ctx.team && o.i !== ctx.i);
  const line = (act, pic, name, say, right, o = {}) => `<button type="button" class="im-r${o.on ? ' on' : ''}${o.poor ? ' poor' : ''}" data-act="${act}"${o.off ? ' disabled' : ''}><i>${icon(pic, { size: 20 })}</i><span><b>${esc(name.replace(/\u00ad/g, ''))}</b><small>${esc(say)}</small></span><em>${right}</em></button>`;
  const row = (key) => {
    const own1 = OWN_ICON.includes(key), name = own1 ? t[key] : cardName(key, l), price = upPrice(key, b.alt), roofy = ROOF.includes(key), pic = own1 ? key : CARD_ICON[key];
    if (has[key]) return roofy && gun ? line(`follow:${gun.id}`, pic, name, m.ride, '✓', { on: true }) : line('', pic, name, m.built, '✓', { on: true, off: true });
    const no = roofy && (roof || rec) ? m.one : roofy && ((ctx.forts ?? 0) >= (ctx.maxForts ?? 99) || (ctx.kinds?.[key] ?? 0) >= (ctx.maxPerFort ?? 99)) ? m.limit : key === 'depot' && elsewhere ? m.elsewhere
      : (key === 'depot' && rec) || (key === 'wrb' && recCheck(b, ctx.team, ctx.i, k, has) === 'recplace') ? m.bar : null;
    const say = no ?? (key === 'wrb' ? (b.rec?.[ctx.team] ? m.wrbMove : m.wrb(num(UNITS.wrb.hp, l))) : key === 'depot' ? m.depot(num(RT.shardValue, l)) : m[key]), poor = ctx.money < price;
    return line(`up:${key}`, pic, name, say, `${num(price, l)} $`, { off: !ctx.live || !!no || poor, poor: poor && !no });
  };
  html += '<div class="im-list">' + ROOF.map(row).join('') + row('bunker') + (cartel && b.alt && !inside ? row('wrb') : '') + (cartel && !(inside && elsewhere) ? row('depot') : '') + // the boss's house: what is not possible there anyway makes room
    (c.dp === ctx.team ? line('up:undepot', 'depot', t.giveUp, m.undepot(num(UP.depotPrice * UP.depotBack, l)), '↩', { off: !ctx.live || !!has.undepot }) : '') +
    (inside ? row('pool') + (ctx.live ? line('evac', 'depot', l === 'de' ? vipText(b.factions?.[ctx.team], l).who + ' evakuieren' : 'Evacuate the ' + vipText(b.factions?.[ctx.team], l).who.toLowerCase(), m.evac, '→') : '') : '') + '</div>';
  return { title: esc(q ? q[l][0] : `${t.house} · ${t.floors(c.fl)}`), html: html + (roof || inside ? '' : `<p class="im-say">${esc(m.roofNote)}</p>`) };
}

/** Click in the window -> { type:'close' } | { type:'houseup', i, key } | null. */
export function houseWindowClick(ctx, act) {
  if (act === 'close') return { type: 'close' };
  if (act === 'evac' && ctx.live) return { type: 'evac' };
  if (act?.startsWith('follow:')) return { type: 'follow', id: Number(act.slice(7)) };
  if (!ctx.live || !act?.startsWith('up:')) return null;
  const key = act.slice(3);
  return ORDER.includes(key) ? { type: 'houseup', i: ctx.i, key } : null;
}
