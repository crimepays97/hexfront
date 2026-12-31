// tug-hud.js - the controls of a match of "Tauziehen": clock and 20 s bar on top; money, workers, the eleven cards and the three emplacements at the bottom; pause and end.
// It reads the match as it will be once the orders still on their way have arrived (rtPreview) and orders only through M.act (the way of the real match).
import { TUG, TUG_TIER, TUG_TAGS, TUG_LVL, TUG_STRIKES, STRIKE_PIC, lvlPrice, tugRules } from './tug-cards.js';
import { tugRate, tugNextUp, tugCheck, tugPrice, tugTakt, tugBanned } from './tug.js';
import { tugStats } from './tug-stats.js';
import { statsOf, UNITS } from './sim.js';
import { rtPreview } from './rt.js';
import { tugName, tagWords, cardTip, KEEP_WORDS, keepName, keepWhat, STRIKE_WORDS } from './tug-labels.js';
import { KEEP_DIRS, fortKey } from './tug-keep.js';
import { sceneUrl } from './hotbar.js';
import { buyOrder, cardOfKey, createHold, keyLabel, refundOf } from './tug-buy.js';
import { SHOW } from './unit-stage.js';
import { current } from './colors.js';

const FORTS = Object.keys(TUG.forts);
/** The target choice (new rules): the keys Q W E R. */
const FOCUS = { std: ['KeyQ', 'Standard', 'Standard'], inf: ['KeyW', 'Infanterie', 'Infantry'], arm: ['KeyE', 'Panzer', 'Tanks'], air: ['KeyR', 'Luft', 'Air'] };
/** The words of the fortifications (new rules). */
const K = {
  de: { stage: (n) => `Stufe ${n}`, pick: 'Richtung wählen (fest für die ganze Partie)', building: (s) => `Bau ${s} s`, top: 'Voll ausgebaut', breaker: 'Mauerbrecher', seal: 'Versiegeln', sealed: (s) => `Versiegelt ${s} s`, ready: (s) => `bereit in ${s} s`, soon: 'kommt mit der Lieferung', secs: 'Bauzeit 8 s', close: 'Schließen (Esc)',
    foe: (name) => `Gegner baut: ${name}`, breakerTip: 'Fährt bis vor die Reichweite der Dachwaffen und schießt nur aufs Haus: 1.000 Schaden alle 5 s, legt Dachaufbauten 2 s lahm. Greift keine Einheiten an.', sealTip: '8 s nimmt dein Haus keinen Schaden (Mauerbrecher: halben).',
    rule: 'Wallwerk (B): vier Ausbaustufen am Haus. Ab Stufe 2 wählst du eine Richtung (J, K, L). Gegen ein Haus ab Stufe 2 hilft der Mauerbrecher (N). Die Eisenfeste kann versiegeln (M).',
    no: { building: 'Wird noch gebaut', keeptier: 'Erst eine höhere Einheitenstufe freikaufen', nokeep: 'Erst wenn das gegnerische Haus Stufe 2 hat', ordered: 'Schon bestellt', brkmax: 'Höchstens 2 Mauerbrecher', brkcool: 'Noch nicht wieder bestellbar', noseal: 'Nur mit der Eisenfeste', sealcool: 'Versiegeln lädt noch' } },
  en: { stage: (n) => `Stage ${n}`, pick: 'Choose a direction (fixed for the whole match)', building: (s) => `Building ${s} s`, top: 'Fully built', breaker: 'Wall breaker', seal: 'Seal', sealed: (s) => `Sealed ${s} s`, ready: (s) => `ready in ${s} s`, soon: 'comes with the delivery', secs: 'Builds in 8 s', close: 'Close (Esc)',
    foe: (name) => `Enemy is building: ${name}`, breakerTip: 'Drives up to just beyond the roof guns and shoots only at the house: 1,000 damage every 5 s, stuns the roof works for 2 s. Attacks no units.', sealTip: 'Your house takes no damage for 8 s (wall breakers: half).',
    rule: 'Ramparts (B): four stages on your house. At stage 2 you pick a direction (J, K, L). The wall breaker (N) counters a house of stage 2 or more. The iron keep can seal (M).',
    no: { building: 'Still building', keeptier: 'Unlock a higher unit tier first', nokeep: 'Only once the enemy house has stage 2', ordered: 'Already ordered', brkmax: '2 wall breakers at most', brkcool: 'Not yet available again', noseal: 'Only with the iron keep', sealcool: 'Seal still recharging' } },
};
/** The levels of a card (test system). */
const L = {
  de: { up: (n) => `▲${n}`, max: 'Stufe 3', tip: (n, name) => `${name} auf Stufe ${n}: +${TUG_LVL.boost * 100} % Leben und Schaden, auch für die laufenden Einheiten`, rule: `Jede Karte lässt sich für Geld auf Stufe 2 und 3 heben: je +${TUG_LVL.boost * 100} % Leben und Schaden, auch für schon laufende Einheiten (Knopf unter der Karte).`, maxlvl: 'Höchste Stufe erreicht', level: 'Stärke ändern' },
  en: { up: (n) => `▲${n}`, max: 'Level 3', tip: (n, name) => `${name} to level ${n}: +${TUG_LVL.boost * 100}% health and damage, running units too`, rule: `Every card can be raised to level 2 and 3 for money: +${TUG_LVL.boost * 100}% health and damage each, running units too (button under the card).`, maxlvl: 'Highest level reached', level: 'Change strength' },
};
/** The keys of the two tactical strikes. */
const BLAST_KEYS = ['KeyX', 'KeyC'];
const BREAKS = /^(Kampf|Panzer|Sturm|Scharf|Grena|Hecken|Franco|Guerril|Elite|Molotow|Sanitäts|Planier|Mosqu|Scor)(?=\p{L}{3})/u; // where a long name may break on a narrow card
const T = {
  de: { money: '$', next: 'Nächste Lieferung', goal: 'Zerstöre das gegnerische Haus. Deine Bestellung kommt alle 20 s wieder. Arbeiter bringen Geld, jedes Level verdoppelt.', max: 'max.', time: 'Dauer', own: 'Dein Haus', foe: 'Gegner', worker: 'Arbeiter', up: (n) => `Arbeiter auf Lv ${n}`, upNone: 'Arbeiter-Level', level: (n) => `Level ${n}! Stufe ${n} frei · Arbeiter bis Lv ${n}`, unlock: (n) => `Stufe ${n} freikaufen`, built: 'steht', build: 'Bauen?', less: 'Abbestellen', back: (p) => `${p} % zurück`, keys: (k) => `Taste ${k} · Umschalt: 5 · Alt: 1 zurück · halten wiederholt`, pause: 'Pause', on: 'Weiter', give: 'Aufgeben', sure: 'Wirklich aufgeben?', over: 'Verlängerung', win: 'Sieg', lose: 'Niederlage', draw: 'Unentschieden', again: 'Nochmal', cards: 'Karten ändern', menu: 'Zum Hauptmenü', help: 'Regeln', close: 'Weiter spielen', front: 'Tauzieh-Balken: wo die Front steht', g: 'G',
    resign: 'Aufgeben', rematch: 'Revanche', rematchWait: 'Warte auf den Gegner …', rematchOffer: 'Revanche annehmen', foeLeft: 'Gegner ist weg',
    workerTip: (price, gain) => `Neuer Arbeiter: ${price} $, bringt +${gain} $ je Sekunde`, upTip: (gain) => `Ein Arbeiter-Level verdoppelt, was dieser Arbeiter bringt (+${gain} $/s). Höchstens so hoch wie die freigeschaltete Stufe.`, unlockTip: (n) => `Stufe ${n} freikaufen: ihre Karten werden bestellbar, Arbeiter dürfen bis Lv ${n}.`, late: 'Verlängerung: beide Häuser verlieren jede Sekunde 1 % ihrer Lebenspunkte.', lateSoon: (m) => `Ab ${m}:00 läuft die Verlängerung: beide Häuser verlieren dann Leben.`,
    rules: [`Zerstöre das gegnerische Haus. Alle 20 s geht deine Bestellung los und kommt dann immer wieder.`, 'Geld fließt von selbst. Arbeiter bringen mehr; jedes Level verdoppelt ihren Ertrag.', 'Stufe 2 bis 4 werden freigekauft. Höhere Stufen sind teurer und stärker.', 'MG-Nest, Panzerabwehr und Mörser auf dem Haus: erster Klick zeigt die Reichweite, zweiter baut.', 'Der Brandgraben in deiner Hälfte (Knopf über dem Tank oder Taste G) brennt 4 s und trifft gegnerische Bodeneinheiten; 75 s nach dem Zünden ist er wieder bereit.', 'Zurücknehmen mit „−“ oder Rechtsklick gibt 30 % zurück. Umschalt: 5 auf einmal.'], lateRule: (m) => `Ab ${m}:00 ist Verlängerung: beide Häuser verlieren jede Sekunde 1 % Leben. Wer mehr zerstört hat, gewinnt bei Gleichstand.`,
    no: { money: 'Zu wenig Geld', tier: 'Stufe noch gesperrt', level: 'Erst die nächste Stufe freikaufen', noworker: 'Erst einen Arbeiter bauen', none: 'Nichts bestellt', card: 'Nicht in deinen Karten', workers: `Höchstens ${TUG.maxWorkers} Arbeiter`, top: 'Höchste Stufe erreicht', built: 'Steht schon', cool: 'Brandgraben lädt noch', nofly: 'Flugverbot: keine Hubschrauber', focuswait: 'Ziel gerade erst gewechselt', same: 'Schon gewählt', over: 'Das Spiel ist vorbei', bad: 'Geht nicht' } },
  en: { money: '$', next: 'Next delivery', goal: 'Destroy the enemy house. Your order comes again every 20 s. Workers earn money, every level doubles it.', max: 'max.', time: 'Time', own: 'Your house', foe: 'Enemy', worker: 'Workers', up: (n) => `Worker to lv ${n}`, upNone: 'Worker level', level: (n) => `Level ${n}! Tier ${n} unlocked · workers up to lv ${n}`, unlock: (n) => `Unlock tier ${n}`, built: 'built', build: 'Build?', less: 'Cancel one', back: (p) => `${p}% back`, keys: (k) => `Key ${k} · Shift: 5 · Alt: 1 back · hold to repeat`, pause: 'Pause', on: 'Resume', give: 'Give up', sure: 'Really give up?', over: 'Overtime', win: 'Victory', lose: 'Defeat', draw: 'Draw', again: 'Again', cards: 'Change cards', menu: 'Main menu', help: 'Rules', close: 'Keep playing', front: 'Tug bar: where the front stands', g: 'G',
    resign: 'Give up', rematch: 'Rematch', rematchWait: 'Waiting for your opponent …', rematchOffer: 'Accept rematch', foeLeft: 'Opponent has left',
    workerTip: (price, gain) => `New worker: ${price} $, earns +${gain} $ per second`, upTip: (gain) => `A worker level doubles what this worker earns (+${gain} $/s). Never above the unlocked tier.`, unlockTip: (n) => `Unlock tier ${n}: its cards can be ordered, workers may reach lv ${n}.`, late: 'Overtime: both houses lose 1% of their health every second.', lateSoon: (m) => `Overtime starts at ${m}:00: both houses then lose health.`,
    rules: ['Destroy the enemy house. Your order leaves every 20 s and then keeps coming.', 'Money flows by itself. Workers bring more; every level doubles their earnings.', 'Tiers 2 to 4 are unlocked for money. Higher tiers are dearer and stronger.', 'MG nest, anti-tank gun and mortar on the house: first click shows the range, the second builds.', 'The fire trench in your half (button over the tank or key G) burns for 4 s and hits enemy ground units; it is ready again 75 s after you light it.', 'Taking an order back with “−” or right click returns 30%. Shift: five at once.'], lateRule: (m) => `From ${m}:00 it is overtime: both houses lose 1% health every second. If both fall, whoever destroyed more wins.`,
    no: { money: 'Not enough money', tier: 'Tier still locked', level: 'Unlock the next tier first', noworker: 'Build a worker first', none: 'Nothing ordered', card: 'Not in your cards', workers: `${TUG.maxWorkers} workers at most`, top: 'Highest tier reached', built: 'Already built', cool: 'Fire trench still recharging', nofly: 'No-fly zone: no helicopters', focuswait: 'Target choice just changed', same: 'Already chosen', over: 'The match is over', bad: 'Not possible' } },
};

export function createHud(el, M, { lang, pause, again, cards: change, close }) {
  const t = T[lang], team = M.seat ?? 0, online = !!M.online, lo = M.b.tug.lo[team];
  const k_ = K[lang === 'de' ? 'de' : 'en'], words = KEEP_WORDS[lang === 'de' ? 'de' : 'en'], keeps = !!M.b.tug.keep; // the fortifications: new rules only
  const lvls = !!M.b.tug.lvl, l_ = L[lang === 'de' ? 'de' : 'en']; // levels of the cards: new rules only
  const takt_ = tugTakt(M.b), secs = (text) => text.replace('20 s', `${takt_ / 60} s`); // the texts name the 20 s of the old rules
  const state = () => rtPreview(M.b, team, M.pending?.() ?? []);
  const root = document.createElement('div'); root.className = 'tg-hud';
  const art = (key) => `<i style="background-image:url(${sceneUrl(key, 'aegis')})"></i>`;
  const price = (n) => `<em>${n}</em>`;
  const cards = [1, 2, 3, 4].flatMap((n) => lo.filter((k) => TUG_TIER[k] === n)); // as they stand on the bar: the number keys
  const strikes = M.b.tug.strikes?.[team] ?? [], sw = (k) => STRIKE_WORDS[lang === 'de' ? 'de' : 'en'][k];
  const backTip = (k) => `${t.back(Math.round(TUG.refund * 100))} (+${refundOf(tugPrice(M.b, k)).toLocaleString(lang)} ${t.money})`;
  root.innerHTML = `<div class="tg-top">` + (online ? `<button type="button" data-hud="quit" title="${t.resign}" aria-label="${t.resign}">⚑</button>` : `<button type="button" data-hud="pause" title="${t.pause} (P)" aria-label="${t.pause}">❚❚</button>`) + `<b class="tg-clock"></b><span class="tg-takt"><i></i><s></s></span><button type="button" data-hud="help" title="${t.help}" aria-label="${t.help}">?</button></div>`
    + `<div class="tg-front" role="img" aria-label="${t.front}" title="${t.front}"><i></i><b></b></div>`
    + `<p class="tg-goal">${secs(t.goal)}</p>`
    + '<p class="tg-say" role="status" hidden></p><p class="tg-levelup" role="status" hidden></p>'
    + `<div class="tg-bottom"><div class="tg-eco"><b class="tg-money"></b><small class="tg-rate"></small><button type="button" class="tg-worker" data-worker="1">${art('worker')}<span></span>${price(TUG.workerPrice)}</button><button type="button" class="tg-worker tg-up" data-workerup="1"><i class="tg-arrow">▲</i><span></span>${price(0)}</button></div>`
    + `<div class="tg-cards">${[1, 2, 3, 4].map((n) => `<div class="tg-tier" data-tier="${n}">${lo.filter((k) => TUG_TIER[k] === n).map((k) => `<div class="tg-card"><button type="button" class="tg-buy" data-buy="${k}" title="${cardTip(k, lang)}">${art(k)}<kbd>${keyLabel(cards.indexOf(k), lang)}</kbd><b hidden></b><span>${tugName(k, lang).replace(BREAKS, '$&\u00ad')}</span>${tagWords(TUG_TAGS[k], lang)}<div>${price(tugPrice(M.b, k))}${TUG.alive[k] ? `<u>${t.max} ${TUG.alive[k]}</u>` : ''}</div></button>` + (lvls ? `<s class="tg-rank" hidden></s><button type="button" class="tg-lvl" data-lvl="${k}"></button>` : '')
      + `<button type="button" class="tg-less" data-less="${k}" title="${t.less} · ${backTip(k)}" aria-label="${t.less}: ${tugName(k, lang)} · ${backTip(k)}">−<small>+${refundOf(tugPrice(M.b, k)).toLocaleString(lang)} ${t.money}</small></button></div>`).join('')}`
      + (n > 1 ? `<button type="button" class="tg-unlock" data-up="1"><span>${t.unlock(n)}</span>${price(TUG.tierPrice[n])}</button>` : '') + '</div>').join('')}</div>`
    + (strikes.length ? `<div class="tg-blasts">${strikes.map((k, i) => `<button type="button" class="tg-blast" data-blast="${k}" title="${sw(k)[0]} (${BLAST_KEYS[i].slice(3)}) · ${sw(k)[1]}">${art(STRIKE_PIC[k])}<kbd>${BLAST_KEYS[i].slice(3)}</kbd><span>${sw(k)[0]}</span>${price(TUG_STRIKES[k].price)}<b hidden></b></button>`).join('')}</div>` : '')
    + `<div class="tg-forts">${FORTS.map((k) => `<div class="tg-card"><button type="button" class="tg-buy" data-fort="${k}" title="${cardTip(k, lang)}">${art(k)}<span>${tugName(k, lang)}</span>${tagWords(TUG_TAGS[k], lang)}${price(TUG.fortPrice)}</button></div>`).join('')}</div>`
    + (keeps ? `<div class="tg-keep"><button type="button" data-keep="1"><kbd>B</kbd><b></b><small></small><em></em></button><button type="button" data-breaker="1"><kbd>N</kbd><b>${k_.breaker}</b><small></small><em>${TUG.breaker.price}</em></button><button type="button" data-seal="1" hidden><kbd>M</kbd><b>${k_.seal}</b><small></small></button></div>` : '')
    + (keeps ? `<div class="tg-focus" role="radiogroup" aria-label="${lang === 'de' ? 'Ziel zuerst' : 'Shoot first'}"><b>${lang === 'de' ? 'Ziel zuerst' : 'Shoot first'}</b>${Object.entries(FOCUS).map(([k, [code, de, en]]) => `<button type="button" role="radio" data-focus="${k}" title="${lang === 'de' ? de : en} (${code.slice(3)})"><kbd>${code.slice(3)}</kbd>${lang === 'de' ? de : en}</button>`).join('')}</div>` : '') + '</div>'
    + (keeps ? `<div class="tg-choose" role="dialog" aria-label="${k_.pick}" hidden><h3>${k_.pick}</h3><div>${KEEP_DIRS.map((d, i) => `<button type="button" data-dir="${d}" class="tg-dir-${d}"><kbd>${'JKL'[i]}</kbd><b>${words[d][0]}</b><span>${[2, 3, 4].map((n) => `<u>${keepName(n, d, lang)}: ${keepWhat(n, d, lang)}</u>`).join('')}</span></button>`).join('')}</div><footer><em>${TUG.keep.price[2]}</em> · ${k_.secs} <button type="button" data-shut="1">${k_.close}</button></footer></div>` : '')
    + '<div class="tg-screen" hidden><div class="tg-box"><h2></h2><p></p><ul hidden></ul><footer></footer></div></div>';
  el.append(root);
  const $ = (q) => root.querySelector(q);
  const clock = $('.tg-clock'), takt = $('.tg-takt i'), left = $('.tg-takt s'), screen = $('.tg-screen'), say = $('.tg-say');
  const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const mark = (node, why) => { node.classList.toggle('tg-no', !!why); node.setAttribute('aria-disabled', !!why); node.dataset.why = why ? t.no[why] ?? k_.no[why] ?? l_[why] : ''; };

  // the colours of the tug bar follow the seat: its left end is the left end of the lane (upright: always the own end)
  const flip = () => team === 1 && innerHeight <= innerWidth;
  let armed = null, sayT = 0, endAt = 0, shown = '', tierSeen = 1, upT = 0, warned = false, at = 0.5;
  /** The tug bar: the middle between the two foremost ground units, from the own end (left) to the enemy's. */
  const front = () => {
    let own = -Infinity, foe = Infinity;
    for (const u of M.b.units) {
      if (u.dead || u.born === undefined || UNITS[u.t].air) continue;
      if (u.team === 0) own = Math.max(own, u.x); else foe = Math.min(foe, u.x); // by the lane: side 0 on the left
    }
    if (own === -Infinity && foe === Infinity) return;
    const x = ((own === -Infinity ? 0 : own) + (foe === Infinity ? M.b.w : foe)) / 2 / M.b.w;
    at += (Math.max(0, Math.min(1, x)) - at) * 0.08; // glides, one death does not make it jump
    const mirror = team === 1 && !flip(), p = mirror ? 1 - at : at, bar = $('.tg-front');
    if (team === 1) { bar.style.setProperty('--tg-own', mirror ? current.own : current.enemy); bar.style.setProperty('--tg-foe', mirror ? current.enemy : current.own); }
    $('.tg-front i').style.transform = `scaleX(${p})`; $('.tg-front b').style.left = `${p * 100}%`;
  };
  const sound = (k) => window.hexfront?.sound?.ui?.(k); // the interface sounds of the game (game.js)
  const tell = (why) => { if (!why) return; sound('lack'); say.textContent = t.no[why] ?? k_.no[why] ?? l_[why]; say.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, 1600); };
  const order = (a, quiet) => { // quiet: a repeat of a held button says nothing when it is refused
    const why = M.act(team, a, quiet);
    if (why) { if (!quiet) tell(why); } else sound(a.type === 'queue' ? (a.d < 0 ? 'unorder' : 'order') : a.type === 'worker' || a.type === 'breaker' ? 'order' : a.type === 'keep' || a.type === 'seal' ? 'build' : a.type === 'fort' ? 'build' : a.type === 'focus' ? 'order' : 'research');
  };
  const aim = (key) => {
    armed = key;
    if (!SHOW.duel) return;
    const p = key && TUG.forts[key];
    SHOW.duel.aim = p ? { x: team ? M.b.w - TUG.hqX - p.x : TUG.hqX + p.x, y: TUG.ch / 2 + p.y, r: tugStats(statsOf(key), fortKey(key, M.b.tug.keep?.[team])).r } : null;
  };

  // the tactical strikes: button or key, then a click on the lane (Esc or right click: not after all)
  let blast = null, pointer = null;
  const spot = (e) => window.hexfront?.fieldAt?.(e.clientX, e.clientY) ?? null;
  const ring = () => { if (SHOW.duel && blast) SHOW.duel.aim = pointer ? { x: pointer[0], y: pointer[1], r: TUG_STRIKES[blast].r } : null; };
  function take(k) {
    aim(null);
    blast = blast === k ? null : k;
    el.classList.toggle('tg-aiming', !!blast);
    for (const b of root.querySelectorAll('[data-blast]')) b.classList.toggle('tg-armed', b.dataset.blast === blast);
    if (SHOW.duel) SHOW.duel.aim = null;
    ring();
  }
  const aimMove = (e) => { if (blast) { pointer = e.target === el ? spot(e) : null; ring(); } };
  const aimDown = (e) => {
    if (!blast || e.target !== el) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.button !== 0) { take(blast); return; }
    const p = spot(e); if (!p) return;
    const k = blast;
    order({ type: 'blast', key: k, x: Math.round(Math.max(0, Math.min(M.b.w, p[0]))), y: Math.round(Math.max(0, Math.min(TUG.ch, p[1]))) });
    take(k);
  };
  el.addEventListener('pointermove', aimMove);
  el.addEventListener('pointerdown', aimDown, true);

  // the fortifications: the next stage, the choice of the direction, the wall breaker, the seal
  const choose = (on) => { const c = $('.tg-choose'); if (c) c.hidden = !on; };
  const choosing = () => keeps && !$('.tg-choose').hidden;
  const keepNext = () => {
    const k = state().tug.keep?.[team];
    if (!k || shown || M.f.over) return;
    if (k.level !== 1 || k.done) { order({ type: 'keep' }); return; }
    const why = tugCheck(state(), team, { type: 'keep', dir: 'wall' });
    if (why && why !== 'money') tell(why); else { aim(null); choose(!choosing()); }
  };
  const pickDir = (dir) => { choose(false); order({ type: 'keep', dir }); };
  let foeSeen = 0;
  const focusOn = (key) => { if (!shown && !M.f.over && (state().tug.focus[team] ?? 'std') !== key) order({ type: 'focus', key }); };
  /** Draws the three buttons and tells when the enemy builds. */
  function keepFrame(b, why) {
    if (!keeps) return;
    const me_ = b.tug.keep[team], foe = b.tug.keep[1 - team], money = b.money[team], secs_ = (to) => Math.ceil((to - b.tick) / 60);
    const main = $('[data-keep]'), next = me_.level + 1, full = me_.level >= 4;
    set(main.querySelector('b'), full ? k_.top : me_.level === 1 && !me_.done ? words.title + ' ▸' : keepName(next, me_.dir, lang));
    set(main.querySelector('small'), me_.done ? k_.building(secs_(me_.done)) : full ? keepName(4, me_.dir, lang) : me_.level === 1 ? `${k_.stage(2)}: ${words.wall[0]} · ${words.guns[0]} · ${words.spark[0]}` : `${k_.stage(next)}: ${keepWhat(next, me_.dir, lang)}`);
    set(main.querySelector('em'), full || me_.done ? '–' : String(TUG.keep.price[next]));
    mark(main, b.over ? 'over' : me_.done ? 'building' : full ? 'top' : b.tug.tier[team] < TUG.keep.tierNeed[next] ? 'keeptier' : why(TUG.keep.price[next]));
    main.title = [full ? '' : `${k_.stage(next)} · ${k_.secs}`, main.dataset.why].filter(Boolean).join(' · ');
    const brk = $('[data-breaker]'), no = tugCheck(b, team, { type: 'breaker' });
    set(brk.querySelector('small'), me_.brk ? k_.soon : no === 'brkcool' ? k_.ready(secs_(me_.brkAt)) : no && no !== 'money' ? k_.no[no] ?? '' : '');
    mark(brk, no); brk.title = [k_.breakerTip, brk.dataset.why].filter(Boolean).join(' · ');
    const seal = $('[data-seal]');
    seal.hidden = !(me_.dir === 'wall' && me_.level >= 4);
    set(seal.querySelector('small'), me_.seal > b.tick ? k_.sealed(secs_(me_.seal)) : b.tick < me_.sealAt ? k_.ready(secs_(me_.sealAt)) : '');
    mark(seal, tugCheck(b, team, { type: 'seal' })); seal.title = [k_.sealTip, seal.dataset.why].filter(Boolean).join(' · ');
    if (me_.level !== 1 || me_.done || shown) choose(false);
    else for (const d of root.querySelectorAll('[data-dir]')) d.classList.toggle('tg-no', money < TUG.keep.price[2]);
    const building = foe.done ? foe.level + 1 : 0;
    if (building > foeSeen) { // an announcement for what the other side builds
      foeSeen = building;
      const up = $('.tg-levelup'); up.textContent = k_.foe(keepName(building, foe.dir, lang)); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 2600);
    }
  }

  function window_(kind, title, buttons) {
    shown = kind; screen.hidden = !kind; if (!kind) return;
    screen.querySelector('h2').textContent = title;
    screen.querySelector('p').textContent = '';
    screen.querySelector('ul').hidden = kind !== 'help';
    screen.querySelector('footer').innerHTML = buttons.map(([act, label, hot]) => `<button type="button" data-hud="${act}"${hot ? ' class="tg-hot"' : ''}>${label}</button>`).join('');
    screen.querySelector(buttons[0][0] ? 'button' : 'h2')?.focus();
  }
  // held mouse button or key: the same order again and again
  const hold = createHold();
  let repeated = false; // the held button has repeated: the click that follows the release is not one more order
  const buy = (k, back, bulk, quiet) => { if (shown || M.f.over) hold.stop(); else order(buyOrder(k, back, bulk), quiet); };
  const press = (e) => {
    repeated = false;
    const b = e.target.closest('button'), k = b?.dataset.buy ?? b?.dataset.less;
    if (!k || (e.button !== 0 && e.button !== 2)) return;
    const back = !!b.dataset.less || e.button === 2, bulk = e.shiftKey;
    hold.start('pointer', () => { repeated = true; aim(null); buy(k, back, bulk, true); });
  };
  const release = () => hold.stop('pointer');
  const keyUp = (e) => hold.stop(e.code);
  const letGo = () => hold.stop();
  root.addEventListener('pointerdown', press);
  root.addEventListener('pointerout', (e) => { const b = e.target.closest('button'); if (b && !b.contains(e.relatedTarget)) release(); });
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('keyup', keyUp); addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);

  const halt = (on) => {
    if (M.f.over || shown === 'end') return;
    letGo(); aim(null); pause(on);
    window_(on ? 'pause' : '', t.pause, [['on', t.on, true], ['give', t.give]]);
    if (!on) el.focus({ preventScroll: true });
  };
  const quit = () => { // online: no pause, only giving up
    if (M.f.over || shown === 'end') return;
    letGo(); aim(null); window_('quit', t.resign, [['on', t.close, true], ['give', t.resign]]);
  };
  const late = TUG.overtime / 3600;
  const help = (on) => {
    if (M.f.over || shown === 'end') return;
    letGo(); aim(null); pause(on);
    window_(on ? 'help' : '', t.help, [['on', t.close, true]]);
    if (on) screen.querySelector('ul').innerHTML = [...t.rules.map(secs), ...(lvls ? [l_.rule] : []), ...(keeps ? [k_.rule, lang === 'de' ? 'Zielwahl (Q W E R): Deine Einheiten und Stellungen beschießen zuerst Infanterie, Panzer oder Luft, soweit in Reichweite und ihre Waffe es kann.' : 'Target choice (Q W E R): your units and emplacements shoot infantry, tanks or aircraft first, where in range and their weapon can.'] : []), t.lateRule(late)].map((r) => `<li>${r}</li>`).join('');
    else el.focus({ preventScroll: true });
  };
  const end = (title) => {
    letGo(); aim(null); window_('end', title, online ? [['again', t.rematch, true], ['menu', t.menu]] : [['again', t.again, true], ['cards', lvls ? l_.level : t.cards], ['menu', t.menu]]);
    const sec = Math.floor(M.b.tick / 60), hp = M.b.tug.hq.map((id) => Math.max(0, Math.ceil(M.b.units.find((u) => u.id === id).hp)).toLocaleString(lang));
    screen.querySelector('p').textContent = `${t.time} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${t.own} ${hp[team]} · ${t.foe} ${hp[1 - team]}`;
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (!d.fort) aim(null);
    if (d.keep) keepNext();
    else if (d.breaker) order({ type: 'breaker' });
    else if (d.focus) focusOn(d.focus);
    else if (d.seal) order({ type: 'seal' });
    else if (d.dir) pickDir(d.dir);
    else if (d.shut) choose(false);
    else if (d.lvl) order({ type: 'lvl', key: d.lvl });
    else if (d.blast) take(d.blast);
    else if (d.buy || d.less) { if (!repeated || !e.detail) order(buyOrder(d.buy ?? d.less, !!d.less, e.shiftKey)); repeated = false; }
    else if (d.worker) order({ type: 'worker' });
    else if (d.workerup) order({ type: 'workerup' });
    else if (d.up) order({ type: 'tierup' });
    else if (d.fort) { // first tap shows the range, the second one builds
      if (armed === d.fort && !state().tug.forts[team][d.fort]) { order({ type: 'fort', key: d.fort, x: 0, y: 0 }); aim(null); }
      else aim(armed === d.fort ? null : d.fort);
    } else if (d.hud === 'pause') halt(true);
    else if (d.hud === 'on') { if (shown === 'help') help(false); else if (shown === 'quit') { window_(''); el.focus({ preventScroll: true }); } else halt(false); }
    else if (d.hud === 'quit') quit();
    else if (d.hud === 'help') help(true);
    else if (d.hud === 'cards') change();
    else if (d.hud === 'give') { if (!d.sure) { d.sure = 1; b.textContent = t.sure; } else if (online) { M.resign(); window_(''); el.focus({ preventScroll: true }); } else { M.leave?.(true); end(t.lose); } }
    else if (d.hud === 'again') { if (online) M.restart(); else again(); }
    else if (d.hud === 'menu') close();
  });
  root.addEventListener('contextmenu', (e) => { // the right click takes an order back
    const k = !e.target.closest('[data-lvl]') && e.target.closest('.tg-card')?.querySelector('[data-buy]')?.dataset.buy;
    if (k && !repeated) order(buyOrder(k, true, e.shiftKey));
    repeated = false;
  });
  const off = (e) => { if (armed && e.target === el) aim(null); };
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = cardOfKey(e.code, cards);
    if (k) {
      e.preventDefault();
      if (e.repeat || shown || M.f.over) return; // our own repeat, not the one of the keyboard
      const back = e.altKey, bulk = e.shiftKey;
      aim(null); buy(k, back, bulk);
      hold.start(e.code, () => buy(k, back, bulk, true));
      return;
    }
    if (e.altKey) return;
    const at = BLAST_KEYS.indexOf(e.code);
    if (at >= 0 && strikes[at]) { e.preventDefault(); if (!e.repeat && !shown && !M.f.over) take(strikes[at]); return; }
    if (blast && e.key === 'Escape') { e.preventDefault(); take(blast); return; }
    if (keeps && !shown && !M.f.over) {
      const c = e.key.toLowerCase(), dir = KEEP_DIRS['jkl'.indexOf(c)];
      const want = keeps && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && Object.keys(FOCUS).find((k) => FOCUS[k][0] === e.code);
      if (want) { e.preventDefault(); if (!e.repeat) focusOn(want); return; }
      if (c === 'escape' && choosing()) { e.preventDefault(); choose(false); return; }
      if (c === 'b' || c === 'n' || c === 'm' || (dir && choosing())) {
        e.preventDefault();
        if (e.repeat) return;
        aim(null);
        if (c === 'b') keepNext(); else if (c === 'n') order({ type: 'breaker' }); else if (c === 'm') order({ type: 'seal' }); else pickDir(dir);
        return;
      }
    }
    if (online) { if (e.key === 'Escape') { if (armed) aim(null); else if (shown === 'help') help(false); else if (shown === 'quit') window_(''); else quit(); } return; }
    if (e.key.toLowerCase() === 'p' || e.key === 'Escape') { if (armed && e.key === 'Escape') aim(null); else if (shown === 'help') help(false); else halt(shown !== 'pause'); }
  };
  el.addEventListener('pointerdown', off);
  el.addEventListener('keydown', key);

  return {
    frame() {
      const b = state(), money = b.money[team], tier = b.tug.tier[team];
      const sec = Math.floor(M.b.tick / 60), over = M.b.tick >= TUG.overtime;
      set(clock, `${over ? t.over + ' ' : ''}${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      clock.classList.toggle('tg-late', over);
      clock.title = over ? t.late : t.lateSoon(late);
      if (over && !warned) { warned = true; const up = $('.tg-levelup'); up.textContent = t.late; up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 5000); }
      front();
      const rest = takt_ - (M.b.tick % takt_);
      takt.style.transform = `scaleX(${1 - rest / takt_})`;
      set(left, `${t.next} ${Math.ceil(rest / 60)} s`);
      $('.tg-goal').hidden = M.b.tick >= takt_ || M.b.over; // the goal of the match, until the first delivery
      if (tier > tierSeen) { // a tier is a level up: a banner over the lane
        tierSeen = tier;
        const up = $('.tg-levelup'); up.textContent = t.level(tier); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 2600);
      }
      // a button that hid itself lets the focus fall on the body: the keys would be lost
      if (!shown && document.activeElement === document.body) el.focus({ preventScroll: true });
      set($('.tg-money'), `${Math.floor(money)} ${t.money}`);
      set($('.tg-rate'), `+${tugRate(b, team).toLocaleString(lang, { maximumFractionDigits: 1 })}/s`);
      const workers = b.workers[team], next = tugNextUp(b, team), levels = b.tug.wl[team];
      set($('.tg-worker span'), `${t.worker} ${workers}/${TUG.maxWorkers}`);
      const upBtn = $('.tg-up');
      set(upBtn.querySelector('span'), `${next ? t.up(next.level) : t.upNone}${levels.length ? ` · ${levels.join(' ')}` : ''}`);
      set(upBtn.querySelector('em'), next ? String(next.price) : '–');
      mark(upBtn, b.over ? 'over' : next ? (money < next.price ? 'money' : null) : workers ? 'level' : 'noworker');
      const why = (need, max) => (b.over ? 'over' : max || (money < need ? 'money' : null));
      mark($('.tg-worker'), why(TUG.workerPrice, workers >= TUG.maxWorkers ? 'workers' : null));
      for (const box of root.querySelectorAll('.tg-tier')) {
        const n = +box.dataset.tier, up = box.querySelector('.tg-unlock');
        box.classList.toggle('tg-shut', n > tier);
        if (up) { up.hidden = n !== tier + 1; mark(up, why(TUG.tierPrice[n])); }
      }
      for (const buy of root.querySelectorAll('[data-buy]')) {
        const k = buy.dataset.buy, n = b.queue[team][k] ?? 0, badge = buy.querySelector('b');
        set(badge, String(n)); badge.hidden = !n;
        buy.parentNode.querySelector('.tg-less').hidden = !n;
        mark(buy, why(tugPrice(b, k), TUG_TIER[k] > tier ? 'tier' : tugBanned(b, k)));
        buy.title = [cardTip(k, lang), tagWords(TUG_TAGS[k], lang, true), t.keys(keyLabel(cards.indexOf(k), lang)), buy.dataset.why].filter(Boolean).join(' · ');
      }
      for (const node of root.querySelectorAll('[data-blast]')) {
        const k = node.dataset.blast, left = Math.ceil(((b.tug.blastAt[team][k] ?? 0) - b.tick) / 60), wait = node.querySelector('b');
        wait.hidden = left <= 0; if (left > 0) set(wait, `${left} s`);
        mark(node, b.over ? 'over' : left > 0 ? 'cool' : money < TUG_STRIKES[k].price ? 'money' : null);
      }
      for (const up of root.querySelectorAll('[data-lvl]')) {
        const k = up.dataset.lvl, lv = b.tug.lvl[team][k] ?? 1, rank = up.previousElementSibling;
        const text = lv >= TUG_LVL.max ? l_.max : `${l_.up(lv + 1)} <em>${lvlPrice(k, lv + 1)}</em>`;
        if (up.dataset.text !== text) { up.dataset.text = text; up.innerHTML = text; }
        set(rank, ['', '', 'II', 'III'][lv]); rank.hidden = lv < 2;
        mark(up, b.over ? 'over' : lv >= TUG_LVL.max ? 'maxlvl' : TUG_TIER[k] > tier ? 'tier' : b.money[team] < lvlPrice(k, lv + 1) ? 'money' : null);
        up.title = [lv >= TUG_LVL.max ? l_.max : l_.tip(lv + 1, tugName(k, lang)), up.dataset.why].filter(Boolean).join(' · ');
      }
      for (const f of root.querySelectorAll('[data-fort]')) {
        const k = f.dataset.fort, built = !!b.tug.forts[team][k];
        set(f.querySelector('em'), built ? t.built : armed === k ? t.build : String(TUG.fortPrice));
        f.classList.toggle('tg-built', built); f.classList.toggle('tg-armed', armed === k);
        if (!built) mark(f, why(TUG.fortPrice)); else { f.classList.remove('tg-no'); f.removeAttribute('aria-disabled'); f.dataset.why = t.no.built; }
        f.title = [cardTip(k, lang), f.dataset.why].filter(Boolean).join(' · ');
      }
      keepFrame(b, why);
      if (keeps) for (const n of root.querySelectorAll('[data-focus]')) { const on = (b.tug.focus[team] ?? 'std') === n.dataset.focus; n.classList.toggle('tg-on', on); n.setAttribute('aria-checked', on); }
      const gain = (lv) => (TUG.workerIncome * 2 ** (lv - 1) * b.tug.pay[team]).toLocaleString(lang, { maximumFractionDigits: 1 }), say_ = (node, text) => { node.title = [text, node.dataset.why].filter(Boolean).join(' · '); };
      say_($('.tg-worker'), t.workerTip(TUG.workerPrice, gain(1)));
      say_(upBtn, t.upTip(gain(next ? next.level - 1 : 1)));
      for (const n of root.querySelectorAll('.tg-unlock')) say_(n, t.unlockTip(+n.closest('.tg-tier').dataset.tier));
      if (M.f.over) letGo();
      if (M.f.over && shown !== 'end') { // a moment to see the house fall
        endAt ||= performance.now() + 1800;
        if (performance.now() >= endAt) end(M.f.over.winner === null ? t.draw : M.f.over.winner === team ? t.win : t.lose);
        else if (shown === 'pause' || shown === 'quit') window_('');
      }
      if (online && shown === 'end') { // the rematch needs both
        const s = M.session, btn = screen.querySelector('[data-hud="again"]'), gone = s.online[1 - team] === false;
        set(btn, gone ? t.foeLeft : s.again[team] ? t.rematchWait : s.again[1 - team] ? t.rematchOffer : t.rematch);
        btn.disabled = gone || !!s.again[team];
      }
    },
    dispose() {
      el.removeEventListener('pointermove', aimMove); el.removeEventListener('pointerdown', aimDown, true); el.classList.remove('tg-aiming');
      clearTimeout(sayT); clearTimeout(upT);
      el.removeEventListener('pointerdown', off);
      el.removeEventListener('keydown', key);
      letGo();
      removeEventListener('pointerup', release); removeEventListener('pointercancel', release);
      removeEventListener('keyup', keyUp); removeEventListener('blur', letGo); document.removeEventListener('visibilitychange', letGo);
      if (SHOW.duel) SHOW.duel.aim = null;
      root.remove();
    },
  };
}
