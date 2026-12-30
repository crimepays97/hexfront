// tug-hud.js - the controls of a match of "Tauziehen": clock and 20 s bar on top; money, workers, the eleven cards and the three emplacements at the bottom; pause and end.
// It reads the match as it will be once the orders still on their way have arrived (rtPreview) and orders only through M.act (the way of the real match).
import { TUG, TUG_TIER, TUG_TAGS } from './tug-cards.js';
import { tugRate, tugNextUp } from './tug.js';
import { tugStats } from './tug-stats.js';
import { statsOf } from './sim.js';
import { rtPreview } from './rt.js';
import { tugName, tagWords } from './tug-labels.js';
import { sceneUrl } from './hotbar.js';
import { buyOrder, cardOfKey, createHold, keyLabel, refundOf } from './tug-buy.js';
import { SHOW } from './unit-stage.js';

const FORTS = Object.keys(TUG.forts);
const BREAKS = /^(Kampf|Panzer|Sturm|Scharf|Grena|Hecken|Franco|Guerril|Elite|Molotow|Sanitäts|Planier|Mosqu|Scor)(?=\p{L}{3})/u; // where a long name may break on a narrow card
const T = {
  de: { money: '$', next: 'Nächste Lieferung', goal: 'Zerstöre das gegnerische Haus. Deine Bestellung kommt alle 20 s wieder. Arbeiter bringen Geld, jedes Level verdoppelt.', max: 'max.', time: 'Dauer', own: 'Dein Haus', foe: 'Gegner', worker: 'Arbeiter', up: (n) => `Arbeiter auf Lv ${n}`, upNone: 'Arbeiter-Level', level: (n) => `Level ${n}! Stufe ${n} frei · Arbeiter bis Lv ${n}`, unlock: (n) => `Stufe ${n} freikaufen`, built: 'steht', build: 'Bauen?', less: 'Abbestellen', back: (p) => `${p} % zurück`, keys: (k) => `Taste ${k} · Umschalt: 5 · Alt: 1 zurück · halten wiederholt`, pause: 'Pause', on: 'Weiter', give: 'Aufgeben', sure: 'Wirklich aufgeben?', over: 'Verlängerung', win: 'Sieg', lose: 'Niederlage', draw: 'Unentschieden', again: 'Nochmal', menu: 'Zum Hauptmenü',
    no: { money: 'Zu wenig Geld', tier: 'Stufe noch gesperrt', level: 'Erst die nächste Stufe freikaufen', noworker: 'Erst einen Arbeiter bauen', none: 'Nichts bestellt', card: 'Nicht in deinen Karten', workers: `Höchstens ${TUG.maxWorkers} Arbeiter`, top: 'Höchste Stufe erreicht', built: 'Steht schon', over: 'Das Spiel ist vorbei', bad: 'Geht nicht' } },
  en: { money: '$', next: 'Next delivery', goal: 'Destroy the enemy house. Your order comes again every 20 s. Workers earn money, every level doubles it.', max: 'max.', time: 'Time', own: 'Your house', foe: 'Enemy', worker: 'Workers', up: (n) => `Worker to lv ${n}`, upNone: 'Worker level', level: (n) => `Level ${n}! Tier ${n} unlocked · workers up to lv ${n}`, unlock: (n) => `Unlock tier ${n}`, built: 'built', build: 'Build?', less: 'Cancel one', back: (p) => `${p}% back`, keys: (k) => `Key ${k} · Shift: 5 · Alt: 1 back · hold to repeat`, pause: 'Pause', on: 'Resume', give: 'Give up', sure: 'Really give up?', over: 'Overtime', win: 'Victory', lose: 'Defeat', draw: 'Draw', again: 'Again', menu: 'Main menu',
    no: { money: 'Not enough money', tier: 'Tier still locked', level: 'Unlock the next tier first', noworker: 'Build a worker first', none: 'Nothing ordered', card: 'Not in your cards', workers: `${TUG.maxWorkers} workers at most`, top: 'Highest tier reached', built: 'Already built', over: 'The match is over', bad: 'Not possible' } },
};

export function createHud(el, M, { lang, pause, again, close }) {
  const t = T[lang], team = 0, lo = M.b.tug.lo[team];
  const root = document.createElement('div'); root.className = 'tg-hud';
  const art = (key) => `<i style="background-image:url(${sceneUrl(key, 'aegis')})"></i>`;
  const price = (n) => `<em>${n}</em>`;
  const cards = [1, 2, 3, 4].flatMap((n) => lo.filter((k) => TUG_TIER[k] === n)); // as they stand on the bar: the number keys
  const backTip = (k) => `${t.back(Math.round(TUG.refund * 100))} (+${refundOf(TUG.price[TUG_TIER[k]]).toLocaleString(lang)} ${t.money})`;
  root.innerHTML = `<div class="tg-top"><button type="button" data-hud="pause" title="${t.pause} (P)" aria-label="${t.pause}">❚❚</button><b class="tg-clock"></b><span class="tg-takt"><i></i><s></s></span></div>`
    + `<p class="tg-goal">${t.goal}</p>`
    + '<p class="tg-say" role="status" hidden></p><p class="tg-levelup" role="status" hidden></p>'
    + `<div class="tg-bottom"><div class="tg-eco"><b class="tg-money"></b><small class="tg-rate"></small><button type="button" class="tg-worker" data-worker="1">${art('worker')}<span></span>${price(TUG.workerPrice)}</button><button type="button" class="tg-worker tg-up" data-workerup="1"><i class="tg-arrow">▲</i><span></span>${price(0)}</button></div>`
    + `<div class="tg-cards">${[1, 2, 3, 4].map((n) => `<div class="tg-tier" data-tier="${n}">${lo.filter((k) => TUG_TIER[k] === n).map((k) => `<div class="tg-card"><button type="button" class="tg-buy" data-buy="${k}" title="${tugName(k, lang)}">${art(k)}<kbd>${keyLabel(cards.indexOf(k), lang)}</kbd><b hidden></b><span>${tugName(k, lang).replace(BREAKS, '$&\u00ad')}</span>${tagWords(TUG_TAGS[k], lang)}<div>${price(TUG.price[n])}${TUG.alive[k] ? `<u>${t.max} ${TUG.alive[k]}</u>` : ''}</div></button>`
      + `<button type="button" class="tg-less" data-less="${k}" title="${t.less} · ${backTip(k)}" aria-label="${t.less}: ${tugName(k, lang)} · ${backTip(k)}">−<small>+${refundOf(TUG.price[TUG_TIER[k]]).toLocaleString(lang)} ${t.money}</small></button></div>`).join('')}`
      + (n > 1 ? `<button type="button" class="tg-unlock" data-up="1"><span>${t.unlock(n)}</span>${price(TUG.tierPrice[n])}</button>` : '') + '</div>').join('')}</div>`
    + `<div class="tg-forts">${FORTS.map((k) => `<div class="tg-card"><button type="button" class="tg-buy" data-fort="${k}" title="${tugName(k, lang)}">${art(k)}<span>${tugName(k, lang)}</span>${tagWords(TUG_TAGS[k], lang)}${price(TUG.fortPrice)}</button></div>`).join('')}</div></div>`
    + '<div class="tg-screen" hidden><div class="tg-box"><h2></h2><p></p><footer></footer></div></div>';
  el.append(root);
  const $ = (q) => root.querySelector(q);
  const clock = $('.tg-clock'), takt = $('.tg-takt i'), left = $('.tg-takt s'), screen = $('.tg-screen'), say = $('.tg-say');
  const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const mark = (node, why) => { node.classList.toggle('tg-no', !!why); node.setAttribute('aria-disabled', !!why); node.dataset.why = why ? t.no[why] : ''; };

  let armed = null, sayT = 0, endAt = 0, shown = '', tierSeen = 1, upT = 0;
  const sound = (k) => window.hexfront?.sound?.ui?.(k); // the interface sounds of the game (game.js)
  const tell = (why) => { if (!why) return; sound('lack'); say.textContent = t.no[why]; say.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, 1600); };
  const order = (a, quiet) => { // quiet: a repeat of a held button says nothing when it is refused
    const why = M.act(team, a);
    if (why) { if (!quiet) tell(why); } else sound(a.type === 'queue' ? (a.d < 0 ? 'unorder' : 'order') : a.type === 'worker' ? 'order' : a.type === 'fort' ? 'build' : 'research');
  };
  const aim = (key) => {
    armed = key;
    if (!SHOW.duel) return;
    const p = key && TUG.forts[key];
    SHOW.duel.aim = p ? { x: TUG.hqX + p.x, y: TUG.ch / 2 + p.y, r: tugStats(statsOf(key), key).r } : null;
  };

  function window_(kind, title, buttons) {
    shown = kind; screen.hidden = !kind; if (!kind) return;
    screen.querySelector('h2').textContent = title;
    screen.querySelector('p').textContent = '';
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
  const end = (title) => {
    letGo(); aim(null); window_('end', title, [['again', t.again, true], ['menu', t.menu]]);
    const sec = Math.floor(M.b.tick / 60), hp = M.b.tug.hq.map((id) => Math.max(0, Math.ceil(M.b.units.find((u) => u.id === id).hp)).toLocaleString(lang));
    screen.querySelector('p').textContent = `${t.time} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${t.own} ${hp[team]} · ${t.foe} ${hp[1 - team]}`;
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (!d.fort) aim(null);
    if (d.buy || d.less) { if (!repeated || !e.detail) order(buyOrder(d.buy ?? d.less, !!d.less, e.shiftKey)); repeated = false; }
    else if (d.worker) order({ type: 'worker' });
    else if (d.workerup) order({ type: 'workerup' });
    else if (d.up) order({ type: 'tierup' });
    else if (d.fort) { // first tap shows the range, the second one builds
      if (armed === d.fort && !rtPreview(M.b, team).tug.forts[team][d.fort]) { order({ type: 'fort', key: d.fort, x: 0, y: 0 }); aim(null); }
      else aim(armed === d.fort ? null : d.fort);
    } else if (d.hud === 'pause') halt(true);
    else if (d.hud === 'on') halt(false);
    else if (d.hud === 'give') { if (d.sure) end(t.lose); else { d.sure = 1; b.textContent = t.sure; } }
    else if (d.hud === 'again') again();
    else if (d.hud === 'menu') close();
  });
  root.addEventListener('contextmenu', (e) => { // the right click takes an order back
    const k = e.target.closest('.tg-card')?.querySelector('[data-buy]')?.dataset.buy;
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
    if (e.key.toLowerCase() === 'p' || e.key === 'Escape') { if (armed && e.key === 'Escape') aim(null); else halt(shown !== 'pause'); }
  };
  el.addEventListener('pointerdown', off);
  el.addEventListener('keydown', key);

  return {
    frame() {
      const b = rtPreview(M.b, team), money = b.money[team], tier = b.tug.tier[team];
      const sec = Math.floor(M.b.tick / 60), over = M.b.tick >= TUG.overtime;
      set(clock, `${over ? t.over + ' ' : ''}${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      clock.classList.toggle('tg-late', over);
      const rest = TUG.takt - (M.b.tick % TUG.takt);
      takt.style.transform = `scaleX(${1 - rest / TUG.takt})`;
      set(left, `${t.next} ${Math.ceil(rest / 60)} s`);
      $('.tg-goal').hidden = M.b.tick >= TUG.takt || M.b.over; // the goal of the match, until the first delivery
      if (tier > tierSeen) { // a tier is a level up: a banner over the lane
        tierSeen = tier;
        const up = $('.tg-levelup'); up.textContent = t.level(tier); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 2600);
      }
      // a button that hid itself lets the focus fall on the body: the keys would be lost
      if (!shown && document.activeElement === document.body) el.focus({ preventScroll: true });
      set($('.tg-money'), `${Math.floor(money)} ${t.money}`);
      set($('.tg-rate'), `+${tugRate(b, team).toLocaleString(lang)}/s`);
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
        buy.nextElementSibling.hidden = !n;
        mark(buy, why(TUG.price[TUG_TIER[k]], TUG_TIER[k] > tier ? 'tier' : null));
        buy.title = [tugName(k, lang), tagWords(TUG_TAGS[k], lang, true), t.keys(keyLabel(cards.indexOf(k), lang)), buy.dataset.why].filter(Boolean).join(' · ');
      }
      for (const f of root.querySelectorAll('[data-fort]')) {
        const k = f.dataset.fort, built = !!b.tug.forts[team][k];
        set(f.querySelector('em'), built ? t.built : armed === k ? t.build : String(TUG.fortPrice));
        f.classList.toggle('tg-built', built); f.classList.toggle('tg-armed', armed === k);
        if (!built) mark(f, why(TUG.fortPrice)); else { f.classList.remove('tg-no'); f.removeAttribute('aria-disabled'); f.dataset.why = t.no.built; }
        f.title = [tugName(k, lang), f.dataset.why].filter(Boolean).join(' · ');
      }
      for (const n of root.querySelectorAll('.tg-worker,.tg-unlock')) n.title = n.dataset.why;
      if (M.f.over) letGo();
      if (M.f.over && shown !== 'end') { // a moment to see the house fall
        endAt ||= performance.now() + 1800;
        if (performance.now() >= endAt) end(M.f.over.winner === null ? t.draw : M.f.over.winner === team ? t.win : t.lose);
        else if (shown === 'pause') window_('');
      }
    },
    dispose() {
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
