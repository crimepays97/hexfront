// situation-ui.js - what the player sees of the situation cards (situation.js) and the veterans (probe-army.js): the three cards under the score, both cards
// turned over, the small pictures of what is running, short picture notes, the star over a veteran. Pictures, symbols and numbers; words only on hover.
import { SIT, redrawOk, orderSeen } from './situation.js';
import { pointsMult } from './probe.js';
import { RT } from './rt.js';
import { CARD_ICON, cardName } from './rt-cards.js';
import { icon } from './tablet-icons.js';
import { statIcon } from './stat-icons.js';
import { sceneArt } from './hotbar.js';

export const CUP = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5.500a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.500 4.600 3.800 4.900M16 6h3.500c0 3-1.500 4.600-3.800 4.900M12 13.500v3.500M8.500 20h7M10 20l.500-3h3l.500 3"/></svg>';
const C = SIT.cards, loc = (l) => (l === 'de' ? 'de-DE' : 'en-US');
const num = (n, l) => Math.round(n).toLocaleString(loc(l)), cash = (n, l) => (l === 'de' ? num(n, l) + ' $' : '$' + num(n, l));
export const clock = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const NAME = {
  de: { rearm: 'Umrüsten', twice: 'Doppelte Welle', post: 'Vorposten', grab: 'Zwangsräumung', red: 'Alles auf Rot', bounty: 'Kopfgeld', market: 'Schwarzmarkt', third: 'Dritter Schlag', last: 'Letzter Mann', roof: 'Dachkommando', hush: 'Funkstille', salvage: 'Bergung' },
  en: { rearm: 'Re-equip', twice: 'Double Wave', post: 'Outpost', grab: 'Eviction', red: 'All on Red', bounty: 'Bounty', market: 'Black Market', third: 'Third Strike', last: 'Last Man', roof: 'Roof Command', hush: 'Radio Silence', salvage: 'Salvage' },
};
/** One sentence per card for the hover; every number comes from SIT. */
const SAY = {
  de: {
    rearm: () => 'Deine ganze Dauerbestellung kommt einmal zum vollen Preis zurück. Bestelle neu.',
    twice: () => `Deine nächste Welle erscheint ${C.twice.after} s später ein zweites Mal.`,
    post: () => `Deine nächsten ${C.post.waves} Wellen erscheinen am Rand der Stadt.`,
    grab: (p) => `${C.grab.secs} s lang bringt dir jedes neu eingenommene Haus ${p(C.grab.points)} Punkte.`,
    red: () => `Die nächsten ${C.red.pays} Häuser-Auszahlungen zählen × ${C.red.mult}, für beide Seiten.`,
    bounty: (p) => `Jedes zerstörte gegnerische Fahrzeug ab Tier III bringt dir ${p(C.bounty.points)} Punkte, bis zum Ende.`,
    market: () => `Du bekommst ${cash(C.market.money, 'de')}. Der Gegner sieht ${clock(C.market.secs)} min deine Bestellung.`,
    third: (p, s) => `Du darfst zusätzlich diesen Schlag einsetzen: ${s}.`,
    last: () => `Deine Einheiten bleiben ${C.last.waves} statt ${RT.lifeCycles} Wellen, dafür hast du ${C.last.places} Bestellplätze weniger.`,
    roof: () => 'Alle deine Dachstellungen steigen sofort eine Stufe auf.',
    hush: () => `${C.hush.secs} s lang sieht der Gegner nur noch das Nächste um seine Einheiten.`,
    salvage: () => `${clock(C.salvage.secs)} min lang bekommst du ${C.salvage.share * 100} % vom Preis jedes verlorenen Fahrzeugs zurück.`,
  },
  en: {
    rearm: () => 'Your whole standing order comes back at the full price, once. Order anew.',
    twice: () => `Your next wave appears a second time ${C.twice.after} s later.`,
    post: () => `Your next ${C.post.waves} waves appear at the edge of the town.`,
    grab: (p) => `For ${C.grab.secs} s every house you newly take is worth ${p(C.grab.points)} points.`,
    red: () => `The next ${C.red.pays} house payouts count × ${C.red.mult}, for both sides.`,
    bounty: (p) => `Every enemy vehicle of tier III or higher you destroy is worth ${p(C.bounty.points)} points, to the end.`,
    market: () => `You get ${cash(C.market.money, 'en')}. The enemy sees your order for ${clock(C.market.secs)} min.`,
    third: (p, s) => `You may also use this strike: ${s}.`,
    last: () => `Your units stay ${C.last.waves} waves instead of ${RT.lifeCycles}, but you have ${C.last.places} fewer places in the order.`,
    roof: () => 'All your roof emplacements go up one level at once.',
    hush: () => `For ${C.hush.secs} s the enemy only sees what is next to its units.`,
    salvage: () => `For ${clock(C.salvage.secs)} min you get back ${C.salvage.share * 100} % of the price of every vehicle you lose.`,
  },
};
const T = { de: { sit: 'Lagekarten', again: 'Neue Karten ziehen (nur im Rückstand, einmal je Spiel)', me: 'Du', foe: 'Gegner', order: 'Bestellung des Gegners' }, en: { sit: 'Situation cards', again: 'Draw new cards (only when behind, once a match)', me: 'You', foe: 'Enemy', order: "The enemy's order" } };
const tx = (l) => (l === 'de' ? 'de' : 'en'), ic = (n, s = 15) => icon(n, { size: s });
/** Symbols and numbers of a card. */
const MARK = {
  rearm: () => `${ic('repeat')}<b>100 %</b>${ic('coin')}`,
  twice: () => `${ic('speed')}<b>× 2</b>`,
  post: () => `${ic('flag')}<b>${C.post.waves} ×</b>`,
  grab: (p) => `${statIcon('house')}<b>+${p(C.grab.points)}</b>${CUP}<i>${clock(C.grab.secs)}</i>`,
  red: () => `${CUP}<b>× ${C.red.mult}</b><i>${C.red.pays} ×</i>`,
  bounty: (p) => `${ic('tank')}<b>+${p(C.bounty.points)}</b>${CUP}`,
  market: (p, s, l) => `<b>+${cash(C.market.money, l)}</b>${ic('scope')}<i>${clock(C.market.secs)}</i>`,
  third: (p, s) => `${ic(CARD_ICON[s] ?? 'rocket')}<b>+1</b>`,
  last: () => `${statIcon('life')}<b>× ${C.last.waves / RT.lifeCycles}</b>${statIcon('men')}<b>−${C.last.places}</b>`,
  roof: () => `${ic('mg')}<b>+1</b>`,
  hush: () => `<s>${statIcon('radar')}</s><i>${clock(C.hush.secs)}</i>`,
  salvage: () => `${ic('wrench')}<b>${C.salvage.share * 100} %</b>${ic('coin')}<i>${clock(C.salvage.secs)}</i>`,
};
export const sitName = (key, lang) => NAME[tx(lang)][key];
export const sitSay = (key, lang, mult = 1, strike = 'strike') => SAY[tx(lang)][key]((n) => num(n * mult, tx(lang)), cardName(strike, tx(lang)));
const pic = (k) => `background-image:url(/img/sit/${k}.webp)`;
const face = (b, key, t, lang) => { const l = tx(lang), m = pointsMult(b), s = b.sit.third[t] ?? 'strike'; return `<span class="sk-n">${NAME[l][key]}</span><span class="sk-s">${MARK[key]((n) => num(n * m, l), s, l)}</span>`; };

let root = null, strip = null, note = null, mode = '', html = '', timer = 0, noteT = 0;
const FADE = 200, SHOWN = 240; // ticks both cards stay in the middle after they were turned over
function below() { const s = document.getElementById('scorebox')?.getBoundingClientRect(); return Math.round((s?.bottom ?? 110) + 12); }
/** Changes what the panel shows: the old fades out, the new fades in; a choice within the same table changes at once. */
function show(next, h) {
  if (next === mode) { if (h !== html && !timer) { html = h; paint(h); } return; }
  mode = next; html = h; clearTimeout(timer);
  root.classList.remove('sk-in');
  timer = setTimeout(() => { timer = 0; if (!mode) { root.hidden = true; root.innerHTML = ''; return; } root.hidden = false; root.innerHTML = html; void root.offsetWidth; root.classList.add('sk-in'); }, root.hidden ? 0 : FADE);
}
/** Only the classes of the cards change with a choice: the pictures stay where they are. */
function paint(h) { const t = document.createElement('div'); t.innerHTML = h; const a = root.querySelectorAll('.sk'), n = t.querySelectorAll('.sk'); if (a.length !== n.length) { root.innerHTML = h; return; } a.forEach((el, i) => { if (el.className !== n[i].className) el.className = n[i].className; el.setAttribute('aria-pressed', n[i].getAttribute('aria-pressed') ?? 'false'); }); root.querySelector('.sk-new')?.toggleAttribute('hidden', !t.querySelector('.sk-new:not([hidden])')); }

/** ctx: { lang, me, show, seat (may choose), mine (the own choice in the preview), pick(i), redraw(), tick (smooth) } - called with every drawing of the bars. */
export function sitPanel(b, ctx) {
  const s = b?.probe && ctx.show ? b.sit : null;
  if (!root) {
    if (!s) return;
    root = document.createElement('div'); root.id = 'sitpick'; root.hidden = true; root.setAttribute('role', 'group'); document.body.append(root);
    root.addEventListener('click', (e) => { if (!mode.startsWith('open')) return; const c = e.target.closest('[data-i]'); if (c) root.ctx.pick(Number(c.dataset.i)); else if (e.target.closest('.sk-new')) root.ctx.redraw(); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); e.target.click(); } }); // plain boxes, not <button>: the skins of the game restyle every button
    root.addEventListener('mouseover', (e) => { const c = e.target.closest('[data-say]'), w = root.querySelector('.sk-w'); if (w) { if (c) w.textContent = c.dataset.say; w.classList.toggle('on', !!c); } });
    root.addEventListener('mouseleave', () => root.querySelector('.sk-w')?.classList.remove('on'));
  }
  root.ctx = ctx; const l = tx(ctx.lang), t = T[l], o = s?.open, m = b ? pointsMult(b) : 1;
  if (o && ctx.seat) {
    root.setAttribute('aria-label', t.sit);
    const mine = ctx.mine ?? o.picks[ctx.me]; // the own click shows at once, like every order
    show('open' + o.cards.join(), `<div class="sk-row${mine === null ? '' : ' sk-done'}">` + o.cards.map((k, i) => { const say = sitSay(k, l, m, s.third[ctx.me] ?? 'strike'); return `<div role="button" tabindex="0" class="sk${mine === i ? ' sk-on' : ''}" data-i="${i}" aria-pressed="${mine === i}" data-say="${say}" aria-label="${NAME[l][k]}: ${say}" style="${pic(k)};--n:${i}">${face(b, k, ctx.me, l)}</div>`; }).join('') +
      `<div role="button" tabindex="0" class="sk-new"${redrawOk(b, ctx.me) ? '' : ' hidden'} data-say="${t.again}" aria-label="${t.again}">${ic('repeat', 20)}</div></div><div class="sk-t"><u></u></div><div class="sk-w"></div>`);
    root.querySelector('.sk-row')?.classList.toggle('sk-done', mine !== null);
    const u = root.querySelector('.sk-t u'); if (u) u.style.transform = `scaleX(${Math.max(0, (o.end - b.tick) / (o.end - o.at))})`;
  } else if (s?.shown && b.tick - s.shown.at < SHOWN && b.tick >= s.shown.at) {
    const { keys, at } = s.shown, side = (p, c) => `<span class="sk sk-${c}" title="${t[c]}: ${sitSay(keys[p], l, m, s.third[p] ?? 'strike')}" style="${pic(keys[p])}">${face(b, keys[p], p, l)}</span>`;
    show('shown' + at, `<div class="sk-row sk-two">${side(ctx.me, 'me')}${side(1 - ctx.me, 'foe')}</div>`);
  } else if (mode.startsWith('shown') && s) { running(b, s, ctx, l, t, m); clearTimeout(timer); timer = 0; mode = html = ''; root.classList.remove('sk-in'); root.hidden = true; root.innerHTML = ''; // the two cards themselves go to the sides
  } else show('', '');
  if (!root.hidden || mode) root.style.top = below() + 'px';
  running(b, s, ctx, l, t, m);
}

/** How much of a played card is left, 1 to 0. What has no end (roof, third strike) stays; what only happens once is shown for a moment. */
function leftOf(b, s, p, k) {
  const v = s.on[p][k], now = b.tick;
  if (k === 'roof' || k === 'third') return 1;
  if (k === 'rearm') return s.shown?.keys[p] === k && now < s.shown.at + SHOWN + 240 ? 1 : 0;
  if (!v) return 0;
  return k === 'red' ? v / C.red.pays : k === 'post' ? v / C.post.waves : k === 'twice' ? (v + C.twice.after * 60 - now) / (1200 + C.twice.after * 60) : C[k].secs ? (v - now) / (C[k].secs * 60) : 1;
}
/** The played cards at the sides of the screen, the own ones on the left, the enemy's on the right: they slide there when both have been turned over, and go when their effect is over. */
const dock = [null, null];
/** The bonus houses of Classic Alternativ, shown with the cards of the side that holds them: [drawing, number, German, English]. */
const BOONS = {
  hosp: ['<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', '+1 HP/s', 'Krankenhaus gehalten: alle Einheiten heilen 1 HP je Sekunde', 'Hospital held: all units heal 1 HP per second'],
  bazaar: ['<path d="M3 9l2-5h14l2 5a3 3 0 0 1-3 2 3 3 0 0 1-3-2 3 3 0 0 1-6 0 3 3 0 0 1-3 2 3 3 0 0 1-3-2zm2 4h14v8h-5v-5h-4v5H5z"/>', '−10 %', 'Basarhalle gehalten: alle Einheiten kosten 10 % weniger', 'Bazaar held: all units cost 10 % less'],
};
const boons = (b, p) => { const h = b.boon?.[p & 1]; return h ? [h.heal && ['hosp', 1], h.cheap && ['bazaar', 1]].filter(Boolean) : []; };
function running(b, s, ctx, l, t, m) {
  for (const i of [0, 1]) {
    const p = i ? 1 - ctx.me : ctx.me;
    if (!dock[i]) { if (!s) continue; dock[i] = document.createElement('div'); dock[i].className = 'sitdock sd-' + (i ? 'foe' : 'me'); dock[i].setAttribute('role', 'group'); document.body.append(dock[i]); }
    const box = dock[i]; box.setAttribute('aria-label', `${t.sit}: ${t[i ? 'foe' : 'me']}`);
    const open = s?.shown && b.tick >= s.shown.at && b.tick < s.shown.at + SHOWN; // still in the middle of the screen
    const list = !s ? [] : (s.got?.[p] ?? []).filter((k) => !(open && s.shown.keys[p] === k)).map((k) => [k, leftOf(b, s, p, k)]).filter(([, q]) => q > 0).concat(s ? boons(b, p) : []), have = new Map([...box.children].filter((e) => !e.dataset.gone).map((e) => [e.dataset.k, e]));
    for (const [k, e] of have) if (!list.some(([q]) => q === k)) { e.dataset.gone = 1; e.classList.add('sd-out'); setTimeout(() => e.remove(), s ? FADE : 0); }
    for (const [k, q] of list) {
      let e = have.get(k);
      if (BOONS[k]) { // a house of Classic Alternativ that the side holds (plaza.js)
        const [icon, value, de, en] = BOONS[k];
        if (!e) { e = document.createElement('div'); e.className = 'sd sd-boon'; e.dataset.k = k; e.innerHTML = `<span><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><b>${value}</b></span>`; box.append(e); }
        const say = l === 'de' ? de : en; if (e.title !== say) e.title = say;
        continue;
      }
      const h = face(b, k, p, l), say = `${NAME[l][k]}: ${sitSay(k, l, m, s.third[p] ?? 'strike')}`;
      if (!e) {
        e = document.createElement('div'); e.className = 'sd'; e.dataset.k = k; e.style.cssText = pic(k); e.innerHTML = '<span></span><u></u>'; box.append(e);
        const from = s.shown?.keys[p] === k ? root.querySelector(i ? '.sk-foe' : '.sk-me')?.getBoundingClientRect() : null, to = e.getBoundingClientRect();
        if (from?.width && to.width && !matchMedia('(prefers-reduced-motion:reduce)').matches) e.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
        else e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE });
      }
      if (e.dataset.h !== h) { e.firstChild.innerHTML = h; e.dataset.h = h; }
      if (e.title !== say) e.title = say;
      e.lastChild.style.transform = `scaleX(${Math.min(1, q)})`;
    }
  }
  // under the score: the standing order of an enemy who has gone to the black market
  if (!strip) { if (!s) return; const box = document.getElementById('scorebox'); if (!box) return; strip = document.createElement('div'); strip.id = 'scSit'; strip.innerHTML = '<div></div><div></div>'; box.append(strip); }
  const seen = s && ctx.seat && orderSeen(b, 1 - ctx.me) ? Object.entries(b.queue[1 - ctx.me]).filter(([, n]) => n > 0) : [], el = strip.children[1];
  const h = seen.length ? `<span class="ss-q" title="${t.order}">${seen.map(([k, n]) => `<span class="ss-u" title="${cardName(k, l)}">${sceneArt(k, b.factions?.[1 - ctx.me])}<b>${n}</b></span>`).join('')}</span>` : '';
  if ((el.dataset.h ?? '') !== h) { el.innerHTML = h; el.dataset.h = h; }
  strip.classList.toggle('on', !!seen.length);
}

/** A short note under the score: o = { key (picture; without one a plain dark plate), mark (html), side: 'me' | 'foe' | '', say, ms }. Waits for nobody; the cards go first. */
export function sitNote({ key, mark, side = '', say = '', ms = 2600 }) {
  if (mode) return;
  if (!note) { note = document.createElement('div'); note.id = 'sitnote'; note.setAttribute('role', 'status'); document.body.append(note); }
  clearTimeout(noteT); note.className = (side ? 'sk-' + side : '') + (key ? '' : ' sk-plain'); note.style.cssText = key ? pic(key) : ''; note.style.top = below() + 'px';
  note.innerHTML = `<span class="sk-s">${mark}</span>`; note.setAttribute('aria-label', say); void note.offsetWidth; note.classList.add('sk-in');
  noteT = setTimeout(() => note.classList.remove('sk-in'), ms);
}

// ---- veterans ----
const NAMES = {
  aegis: ['Hayes', 'Miller', 'Brandt', 'Collins', 'Novak', 'Lindgren', 'Foster', 'Keller', 'Dawson', 'Reyes', 'Walsh', 'Petersen'], krasny: ['Wolkow', 'Sokolow', 'Orlow', 'Morosow', 'Lebedew', 'Gromow', 'Kusnezow', 'Below', 'Sawin', 'Baranow', 'Titow', 'Jermak'],
  cartel: ['Vega', 'Rojas', 'Salazar', 'Cortez', 'Mendoza', 'Luna', 'Delgado', 'Ríos', 'Navarro', 'Campos', 'Soto', 'Valdez'], freedom: ['Fuentes', 'Ibarra', 'Quispe', 'Moreno', 'Zapata', 'Aguilar', 'Paredes', 'Castro', 'Huerta', 'Tapia', 'Robles', 'Cruz'],
};
/** The name of a veteran: always the same one for the same unit of a match. */
export const vetName = (b, u) => { const l = NAMES[b.factions?.[u.own ?? u.team]] ?? NAMES.aegis; return l[u.id * 7 % l.length]; };
/** The star over the head, with the name when the camera is near. o: { me, proj, air(u), zoom, w, h } */
export function vetDraw(ox, b, units, o) {
  let on = false; const taken = []; // places of the names already written: of men standing on top of each other only one is named
  for (const u of units) {
    const own = o.name?.(u) ?? null; // the player's own name for it (unit-names.js): shown without a star on a unit that is no veteran
    const top = u.vet || u.xl >= 3, named = u.vet || u.nm; // the star: level III of its type (new "Classic"), else a veteran; a name: a veteran, or 5 own kills (type-levels.js)
    if ((!top && !named && !own) || u.dead || u.home) continue;
    const p = o.proj(u.x, u.y, o.air(u) ? 138 : 91); if (p[0] < -40 || p[0] > o.w + 40 || p[1] < 0 || p[1] > o.h) continue;
    if (!on) { on = true; ox.save(); ox.lineJoin = 'round'; ox.textBaseline = 'middle'; }
    const r = Math.max(4, Math.min(8, 4 * o.zoom)), x = p[0] - (u.tac ? r + 7 : 0), y = p[1] - r - 5; ox.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.44 : r; ox.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ox.closePath(); ox.strokeStyle = 'rgba(12,13,15,.9)'; ox.lineWidth = 3; if (top) { ox.stroke(); ox.fillStyle = u.xl >= 3 ? '#ffd24a' : u.team === o.me ? '#f4f1e6' : '#ff9a8e'; ox.fill(); } ox.fillStyle = u.team === o.me ? '#f4f1e6' : '#ff9a8e';
    if ((own || named) && (o.zoom >= 1.5 || u.nm) && !taken.some(([a, c]) => Math.abs(a - x) < 74 && Math.abs(c - y) < 15)) { taken.push([x, y]); ox.font = "600 12px Bahnschrift,'Segoe UI',system-ui,sans-serif"; const n = own ?? vetName(b, u); ox.strokeText(n, x + r + 4, y); ox.fillText(n, x + r + 4, y); }
  }
  if (on) ox.restore();
}
