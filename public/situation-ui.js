// situation-ui.js - what the player sees of the situation cards (situation.js) and the veterans (probe-army.js): the three cards under the score (new "Classic": in the middle of the screen), both cards
// turned over, the small pictures of what is running, short picture notes, the star over a veteran. Pictures, symbols and numbers; words only on hover.
import { sitClock } from './sit-clock.js';
import { LOAN, SIT, handOf, redrawOk, orderSeen, sitNow, sitSquare } from './situation.js';
import { PLAZA } from './plaza.js';
import { BOONS as HOUSE_BOONS, boonPic, boonRow, boonTitle } from './boons.js';
import { BOSS } from './sim.js';
import { pointsMult } from './probe.js';
import { RT } from './rt.js';
import { CARD_ICON, cardName } from './rt-cards.js';
import { icon } from './tablet-icons.js';
import { statIcon } from './stat-icons.js';
import { sceneArt } from './hotbar.js';
import { vipText } from './vip.js';

export const CUP = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5.500a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.500 4.600 3.800 4.900M16 6h3.500c0 3-1.500 4.600-3.800 4.900M12 13.500v3.500M8.500 20h7M10 20l.500-3h3l.500 3"/></svg>';
const C = SIT.cards, loc = (l) => (l === 'de' ? 'de-DE' : 'en-US');
const num = (n, l) => Math.round(n).toLocaleString(loc(l)), cash = (n, l) => (l === 'de' ? num(n, l) + ' $' : '$' + num(n, l));
export const clock = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const pc = (v) => Math.round(v * 100);
const loanText = (f, l) => Object.entries(LOAN[f] ?? LOAN.aegis).map(([k, n]) => `${n}× ${cardName(k, l)}`).join(', ');
const NAME = {
  de: { rearm: 'Umrüsten', twice: 'Doppelte Welle', post: 'Vorposten', grab: 'Zwangsräumung', red: 'Alles auf Rot', bounty: 'Kopfgeld', market: 'Schwarzmarkt', third: 'Dritter Schlag', last: 'Letzter Mann', roof: 'Dachkommando', hush: 'Funkstille', salvage: 'Bergung',
    chef: 'Chefsache', falle: 'Sprengfalle', einzug: 'Einberufung', keil: 'Panzerkeil', wette: 'Wette', steuer: 'Stadtsteuer', pipe: 'Pipeline-Klau', knacker: 'Panzerknacker', adler: 'Adlerauge', tunnel: 'Katakomben', leih: 'Leihgabe', trommel: 'Trommelfeuer', platz: 'Platzkönig', rache: 'Blutrache' },
  en: { rearm: 'Re-equip', twice: 'Double Wave', post: 'Outpost', grab: 'Eviction', red: 'All on Red', bounty: 'Bounty', market: 'Black Market', third: 'Third Strike', last: 'Last Man', roof: 'Roof Command', hush: 'Radio Silence', salvage: 'Salvage',
    chef: 'Top Priority', falle: 'Booby Trap', einzug: 'Conscription', keil: 'Armoured Wedge', wette: 'The Bet', steuer: 'City Tax', pipe: 'Pipeline Tap', knacker: 'Tank Buster', adler: 'Eagle Eye', tunnel: 'Catacombs', leih: 'On Loan', trommel: 'Drumfire', platz: 'King of Square', rache: 'Blood Feud' },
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
    chef: () => `Sofort ${C.chef.points} Commander-Punkt. Dafür ${C.chef.secs} s lang kein Einkommen.`,
    falle: () => `Die nächsten ${C.falle.houses} Häuser, die der Gegner dir abnimmt, explodieren: ${C.falle.dmg} Schaden.`,
    einzug: () => `Bis zu ${C.einzug.men} deiner Arbeiter werden sofort zu einfachen Infanteristen.`,
    keil: () => `${C.keil.secs} s lang: Fahrzeuge ab ${C.keil.n} im Verband fahren ${pc(C.keil.speed)} % schneller, +${C.keil.armor} Panzerung.`,
    wette: () => `Einsatz ${cash(C.wette.stake, 'de')}. Hältst du in ${clock(C.wette.secs)} min mehr Häuser, bekommst du ${cash(C.wette.win, 'de')}.`,
    steuer: () => `${C.steuer.secs} s lang zahlt jedes deiner Häuser ${C.steuer.pay} $ pro Sekunde, höchstens ${cash(C.steuer.max, 'de')}.`,
    pipe: () => `${C.pipe.secs} s lang fließen ${pc(C.pipe.share)} % der gegnerischen Ölförderung zu dir.`,
    knacker: () => `${C.knacker.secs} s lang hat deine Infanterie +${C.knacker.pen} Durchschlag gegen Panzerung.`,
    adler: () => `${C.adler.secs} s lang schießt deine Infanterie im Stand ${pc(C.adler.range)} % weiter.`,
    tunnel: () => `Deine nächsten ${C.tunnel.men} gekauften Infanteristen kommen aus einem deiner Häuser nahe der Spawn-Linie.`,
    leih: (p, s, f) => `${loanText(f, 'de')} für ${C.leih.secs} s, ohne Ölverbrauch. Du klickst ins Feld, dort landen sie am Fallschirm.`,
    trommel: () => `In ${C.trommel.warn} s fallen ${C.trommel.secs - C.trommel.warn} s lang Granaten auf die Stadt. Sie treffen beide Seiten.`,
    platz: () => `${clock(C.platz.secs)} min lang bringt der Stadtplatz ${pc(C.platz.bonus)} % Einkommen, für wen immer er gehört.`,
    rache: () => `${C.rache.secs} s lang: je eigenem Verlust ${pc(C.rache.step)} % mehr Schaden, höchstens ${pc(C.rache.max)} %.`,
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
    chef: () => `${C.chef.points} commander point at once. In return no income for ${C.chef.secs} s.`,
    falle: () => `The next ${C.falle.houses} houses the enemy takes from you blow up: ${C.falle.dmg} damage.`,
    einzug: () => `Up to ${C.einzug.men} of your workers become simple foot soldiers at once.`,
    keil: () => `For ${C.keil.secs} s vehicles in groups of ${C.keil.n} or more: ${pc(C.keil.speed)} % faster, +${C.keil.armor} armour.`,
    wette: () => `Stake ${cash(C.wette.stake, 'en')}. Hold more houses in ${clock(C.wette.secs)} min and you get ${cash(C.wette.win, 'en')}.`,
    steuer: () => `For ${C.steuer.secs} s each of your houses pays $${C.steuer.pay} per second, at most ${cash(C.steuer.max, 'en')}.`,
    pipe: () => `For ${C.pipe.secs} s ${pc(C.pipe.share)} % of the enemy's oil production flows to you.`,
    knacker: () => `For ${C.knacker.secs} s your infantry has +${C.knacker.pen} penetration against armour.`,
    adler: () => `For ${C.adler.secs} s your infantry shoots ${pc(C.adler.range)} % further while standing.`,
    tunnel: () => `Your next ${C.tunnel.men} bought foot soldiers come out of one of your houses near the spawn line.`,
    leih: (p, s, f) => `${loanText(f, 'en')} for ${C.leih.secs} s, without using oil. Click the field and they come down there by parachute.`,
    trommel: () => `In ${C.trommel.warn} s shells fall on the town for ${C.trommel.secs - C.trommel.warn} s. They hit both sides.`,
    platz: () => `For ${clock(C.platz.secs)} min the town square gives ${pc(C.platz.bonus)} % income to whoever holds it.`,
    rache: () => `For ${C.rache.secs} s: ${pc(C.rache.step)} % more damage for each unit you lose, at most ${pc(C.rache.max)} %.`,
  },
};
const T = { de: { sit: 'Lagekarten', again: 'Neue Karten ziehen (nur im Rückstand, einmal je Spiel)', me: 'Du', foe: 'Gegner', own: 'Für deine Lage', order: 'Bestellung des Gegners', call: 'Spiel pausiert: Lagekarte wählen', done: 'Festgelegt. Warten auf den Gegner', locked: 'Festgelegt', foeLocked: 'Gegner hat festgelegt', both: 'Beide festgelegt', look: 'Spiel pausiert: Lagekarten werden gewählt', show: 'Die Karten sind aufgedeckt' }, en: { sit: 'Situation cards', again: 'Draw new cards (only when behind, once a match)', me: 'You', foe: 'Enemy', own: 'For your situation', order: "The enemy's order", call: 'Match paused: choose a situation card', done: 'Locked in. Waiting for the enemy', locked: 'Locked', foeLocked: 'Enemy has locked in', both: 'Both locked in', look: 'Match paused: situation cards are being chosen', show: 'The cards are on the table' } };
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
  chef: () => `<b>+${C.chef.points} ★</b><s>${ic('coin')}</s><i>${clock(C.chef.secs)}</i>`,
  falle: () => `${statIcon('house')}<b>${C.falle.houses} ×</b>${statIcon('splash')}<b>${C.falle.dmg}</b>`,
  einzug: () => `${ic('wrench')}<b>→</b>${statIcon('men')}<b>${C.einzug.men}</b>`,
  keil: () => `${statIcon('speed')}<b>+${pc(C.keil.speed)} %</b>${statIcon('armor')}<b>+${C.keil.armor}</b><i>${clock(C.keil.secs)}</i>`,
  wette: (p, s, l) => `<b>${cash(C.wette.win, l)}</b>${statIcon('house')}<i>${clock(C.wette.secs)}</i>`,
  steuer: () => `${statIcon('house')}<b>+${C.steuer.pay} $/s</b><i>${clock(C.steuer.secs)}</i>`,
  pipe: () => `${statIcon('oil')}<b>${pc(C.pipe.share)} %</b><i>${clock(C.pipe.secs)}</i>`,
  knacker: () => `${statIcon('men')}${statIcon('pen')}<b>+${C.knacker.pen}</b><i>${clock(C.knacker.secs)}</i>`,
  adler: () => `${statIcon('men')}${statIcon('range')}<b>+${pc(C.adler.range)} %</b><i>${clock(C.adler.secs)}</i>`,
  tunnel: () => `${statIcon('men')}<b>${C.tunnel.men} ×</b>${statIcon('house')}`,
  leih: () => `${ic('tank')}<i>${clock(C.leih.secs)}</i>`,
  trommel: () => `${statIcon('splash')}<b>${C.trommel.dmg}</b><i>${clock(C.trommel.secs)}</i>`,
  platz: () => `${ic('flag')}<b>+${pc(C.platz.bonus)} %</b>${ic('coin')}<i>${clock(C.platz.secs)}</i>`,
  rache: () => `${statIcon('dmg')}<b>+${pc(C.rache.max)} %</b><i>${clock(C.rache.secs)}</i>`,
};
export const sitName = (key, lang) => NAME[tx(lang)][key];
export const sitSay = (key, lang, mult = 1, strike = 'strike', fac = 'aegis') => SAY[tx(lang)][key]((n) => num(n * mult, tx(lang)), cardName(strike, tx(lang)), fac);
/** The symbols and numbers of a card as they stand on it in the match (also in the wiki, sit-wiki.js). */
export const sitMark = (key, lang) => MARK[key]((n) => num(n, tx(lang)), 'strike', tx(lang));
const pic = (k) => `background-image:url(/img/sit/${k}.webp)`;
const face = (b, key, t, lang) => { const l = tx(lang), m = pointsMult(b), s = b.sit.third[t] ?? 'strike'; return `<span class="sk-n">${NAME[l][key]}</span><span class="sk-s">${MARK[key]((n) => num(n * m, l), s, l)}</span>`; };

/** The small sign of a card alone, for the cards at the sides in the new "Classic": picture and sign, everything else is in the info window (Bene 27.12.2026). */
export const sitIcon = (key) => `<i class="sd-i">${/<svg[\s\S]*?<\/svg>/.exec(sitMark(key, 'de'))?.[0] ?? ''}</i>`;

let veil = null; // blurs and darkens everything behind the cards while the match stands still (Bene 28.12.2026)
function dim(on) { if (!veil) { if (!on) return; veil = document.createElement('div'); veil.id = 'sitveil'; document.body.append(veil); void veil.offsetWidth; } veil.classList.toggle('on', on); }
let root = null, strip = null, note = null, mode = '', html = '', timer = 0, noteT = 0;
const FADE = 200, SHOWN = 240; // ticks both cards stay in the middle after they were turned over
function below() { const s = (document.querySelector('#dropCard:not([hidden])') ?? document.getElementById('scorebox'))?.getBoundingClientRect(); /* the timer of the crate hangs under the score box */ return Math.round((s?.bottom ?? 110) + 12); }
/** The new "Classic": the middle of the free screen between the score box and the bars at the bottom, never over either of them. */
export const midTop = (top, low, h) => Math.round(Math.max(top, Math.min(low - h, top + (low - top - h) * 0.45)));
function middle() { const bar = document.getElementById('hotbar')?.getBoundingClientRect(); return midTop(below(), (bar?.height ? bar.top : innerHeight) - 12, root.offsetHeight); }
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="sk-bow" d="M7.5 11V7.5a4.500 4.500 0 0 1 9 0V11"/><rect x="5" y="11" width="14" height="10" rx="1.500" fill="currentColor"/></svg>';
let heard = ''; // the table for which the lock of the enemy has been heard
const HURRY = 5; let called = -1, line = null; // the last seconds without a choice: red, with a louder tick
/** Both cards still lie in the middle of the screen: in the new "Classic" as long as the match stands still for them. */
const inMid = (b, s) => !!s?.shown && (b.alt ? !!b.hold && !s.open : b.tick - s.shown.at < SHOWN && b.tick >= s.shown.at);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); // names are written by players
const HEAD = '<div class="sk-h"><span></span><b></b></div>';
/** The line over the cards: what is going on and the seconds left (none: without a number). */
const CLOCK = sitClock((left, frac) => { if (!line) return; const { say, ask, over } = line, hurry = !!ask && (over || left <= HURRY); head(say, left); root.classList.toggle('sk-hurry', hurry); if (left !== called && line.beat) root.ctx.clock?.(left % 2, hurry); called = left; const u = root.querySelector('.sk-t u'); if (u && line.bar) u.style.transform = `scaleX(${frac})`; }, () => root?.ctx.again?.()); // the seconds run by the watch, not by the drawings
function head(say, left) { const h = root.querySelector('.sk-h'); if (!h) return; if (h.firstChild.textContent !== say) h.firstChild.textContent = say; const n = left === null ? '' : String(left); if (h.lastChild.textContent !== n) h.lastChild.textContent = n; h.lastChild.hidden = !n; }
/** Changes what the panel shows: the old fades out, the new fades in; a choice within the same table changes at once. */
function show(next, h) {
  if (next === mode) { if (h !== html && !timer) { html = h; paint(h); } return; }
  mode = next; html = h; clearTimeout(timer);
  root.classList.remove('sk-in');
  timer = setTimeout(() => { timer = 0; if (!mode) { root.hidden = true; root.innerHTML = ''; return; } root.hidden = false; root.innerHTML = html; root.ctx?.again?.(); void root.offsetWidth; root.classList.add('sk-in'); }, root.hidden ? 0 : FADE);
}
/** Only the classes of the cards change with a choice: the pictures stay where they are. */
function paint(h) { const t = document.createElement('div'); t.innerHTML = h; const a = root.querySelectorAll('.sk'), n = t.querySelectorAll('.sk'); if (a.length !== n.length) { root.innerHTML = h; return; } a.forEach((el, i) => { if (el.className !== n[i].className) el.className = n[i].className; el.setAttribute('aria-pressed', n[i].getAttribute('aria-pressed') ?? 'false'); }); root.querySelector('.sk-new')?.toggleAttribute('hidden', !t.querySelector('.sk-new:not([hidden])')); }

/** ctx: { lang, me, show, seat (may choose), mine (the own choice in the preview), pick(i), redraw(), tick (smooth) } - called with every drawing of the bars. */
export function sitPanel(b, ctx) {
  const s = b?.probe && ctx.show ? b.sit : null, now = b ? sitNow(b) : 0, sec = 60 * (b?.spd ?? 1); dim(!!s && !!b.alt && !!b.hold);
  if (!root) {
    if (!s) return;
    root = document.createElement('div'); root.id = 'sitpick'; root.hidden = true; root.setAttribute('role', 'group'); document.body.append(root);
    root.addEventListener('click', (e) => { if (!mode.startsWith('open')) return; const c = e.target.closest('[data-i]'); if (c) { if (!root.querySelector('.sk-row.sk-done')) root.ctx.pick(Number(c.dataset.i)); } else if (e.target.closest('.sk-new')) root.ctx.redraw(); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); e.target.click(); } }); // plain boxes, not <button>: the skins of the game restyle every button
    root.addEventListener('mouseover', (e) => { const c = e.target.closest('[data-say]'), w = root.querySelector('.sk-w'); if (w) { if (c) w.textContent = c.dataset.say; w.classList.toggle('on', !!c); } });
    root.addEventListener('mouseleave', () => root.querySelector('.sk-w')?.classList.remove('on'));
  }
  root.ctx = ctx; const l = tx(ctx.lang), t = T[l], o = s?.open, m = b ? pointsMult(b) : 1;
  if (o && ctx.seat) {
    root.setAttribute('aria-label', t.sit);
    const mine = ctx.mine ?? o.picks[ctx.me]; // the own click shows at once, like every order
    const hand = handOf(o, ctx.me);
    show('open' + hand.join(), (b.alt ? HEAD : '') + `<div class="sk-row${mine === null ? '' : ' sk-done'}">` + hand.map((k, i) => { const say = sitSay(k, l, m, s.third[ctx.me] ?? 'strike', b.factions?.[ctx.me]); return `<div role="button" tabindex="0" class="sk${mine === i ? ' sk-on' : ''}" data-i="${i}" aria-pressed="${mine === i}" data-say="${say}" aria-label="${NAME[l][k]}: ${say}" style="${pic(k)};--n:${i}">${face(b, k, ctx.me, l)}${o.hands && i === 2 ? `<span class="sk-own">${t.own}</span>` : ''}<span class="sk-lk">${LOCK}<b>${t.locked}</b></span></div>`; }).join('') +
      `<div role="button" tabindex="0" class="sk-new"${redrawOk(b, ctx.me) ? '' : ' hidden'} data-say="${t.again}" aria-label="${t.again}">${ic('repeat', 20)}</div></div><div class="sk-t"><u></u></div><div class="sk-opp">${LOCK}<span>${t.foeLocked}</span></div><div class="sk-w"></div>`);
    const foe = o.picks[1 - ctx.me] !== null, both = foe && mine !== null;
    root.classList.toggle('sk-foelock', foe); root.classList.toggle('sk-both', both);
    if (foe && heard !== o.at + ':' + ctx.me) { heard = o.at + ':' + ctx.me; ctx.foeLock?.(); }
    root.querySelector('.sk-row')?.classList.toggle('sk-done', mine !== null);
    if (b.alt) {
      line = { say: mine === null ? t.call : t.done, ask: mine === null, beat: true, bar: true }; // the clock ticks as long as the match stands still
      root.classList.toggle('sk-call', mine === null);
      if (both) { CLOCK.stop(); line = null; root.classList.remove('sk-hurry'); head(t.both, null); } // nothing left to count: the cards are turned over at once
      else CLOCK.see('open' + o.at, ((o.end - now) / sec) * 1000, ((o.end - o.at) / sec) * 1000, ctx.paused);
    }
    const u = root.querySelector('.sk-t u'); if (u && !b.alt) u.style.transform = `scaleX(${Math.max(0, (o.end - now) / (o.end - o.at))})`;
  } else if (o && b.alt) { // who only watches sees why nothing moves
    show('wait', HEAD); line = { say: t.look }; CLOCK.see('look' + o.end, ((o.end - now) / sec) * 1000, ((o.end - o.at) / sec) * 1000, ctx.paused);
  } else if (inMid(b, s)) {
    const { keys, at } = s.shown, side = (p, c) => `<span class="sk sk-${c}" ${b.alt ? 'aria-label' : 'title'}="${t[c]}: ${sitSay(keys[p], l, m, s.third[p] ?? 'strike', b.factions?.[p])}" style="${pic(keys[p])}">${face(b, keys[p], p, l)}</span>`;
    if (!b.alt) show('shown' + at, `<div class="sk-row sk-two">${side(ctx.me, 'me')}${side(1 - ctx.me, 'foe')}</div>`);
    else { // who has which card: name, picture and what it does
      const col = (p, c) => `<div class="sk-p sk-p-${c}"><strong>${esc(ctx.names?.[p] || t[c])}</strong>${side(p, c)}<p>${sitSay(keys[p], l, m, s.third[p] ?? 'strike', b.factions?.[p])}</p></div>`;
      show('shown' + s.shown.from, HEAD + `<div class="sk-row sk-two">${col(ctx.me, 'me')}<i class="sk-vs">VS</i>${col(1 - ctx.me, 'foe')}</div>`); line = { say: t.show }; CLOCK.see('shown' + s.shown.from, ((s.shown.till - now) / sec) * 1000, ((s.shown.till - s.shown.from) / sec) * 1000, ctx.paused);
    }
  } else if (mode.startsWith('shown') && s) { running(b, s, ctx, l, t, m); clearTimeout(timer); timer = 0; mode = html = ''; root.classList.remove('sk-in'); root.hidden = true; root.innerHTML = ''; // the two cards themselves go to the sides
  } else show('', '');
  if (!(b?.alt && b.hold && s && (o || inMid(b, s)))) { CLOCK.stop(); line = null; called = -1; }
  root.classList.toggle('sk-mid', !!b?.alt); root.classList.toggle('sk-still', !!b?.alt && !!b.hold); if (!mode.startsWith('open')) root.classList.remove('sk-call', 'sk-hurry', 'sk-foelock', 'sk-both');
  if (!root.hidden || mode) root.style.top = (b?.alt ? middle() : below()) / (+getComputedStyle(root).zoom || 1) + 'px';
  running(b, s, ctx, l, t, m);
}

/** How much of a played card is left, 1 to 0. What has no end (roof, third strike) stays; what only happens once is shown for a moment. */
function leftOf(b, s, p, k) {
  const v = s.on[p][k], now = b.tick;
  if (k === 'roof' || k === 'third') return 1;
  if (k === 'rearm' || k === 'einzug') return s.shown?.keys[p] === k && now < s.shown.at + (b.alt ? 0 : SHOWN) + 240 ? 1 : 0;
  if (!v) return 0;
  if (k === 'falle') return v / C.falle.houses;
  if (k === 'tunnel') return v / C.tunnel.men;
  return k === 'red' ? v / C.red.pays : k === 'post' ? v / C.post.waves : k === 'twice' ? (v + C.twice.after * 60 - now) / (1200 + C.twice.after * 60) : C[k].secs ? (v - now) / (C[k].secs * 60) : 1;
}
/** The played cards at the sides of the screen, the own ones on the left, the enemy's on the right: they slide there when both have been turned over, and go when their effect is over. */
const dock = [null, null];
/** The bonuses of the new "Classic", shown with the cards of the side that holds them: [drawing, number, German, English]. */
const HOUSE_OF = Object.fromEntries(Object.entries(HOUSE_BOONS).map(([k, q]) => [q.dock ?? k, k])), dockOf = (k) => HOUSE_BOONS[k].dock ?? k; // name here -> key in boons.js, and back
export const boonHouseKey = (k) => HOUSE_OF[k] ?? null;
const BOONS = {
  ...Object.fromEntries(Object.entries(HOUSE_OF).map(([k, key]) => [k, [HOUSE_BOONS[key].icon, '', `${boonTitle(key, 'de')}: ${boonRow(key, 'de').join(' ')}`, `${boonTitle(key, 'en')}: ${boonRow(key, 'en').join(' ')}`]])),
  boss: ['<path d="M4 8l4 4 4-7 4 7 4-4-2 11H6z"/>', '', 'sitzt in einem Haus: mehr Einkommen und Commander-XP', 'sits in a house: more income and commander XP'], // the VIP of the side in his hideout (Bene 27.12.2026; who: vip.js)
  square: ['<path d="M6 2h2v2h11l-3 4 3 4H8v10H6z"/>', '+10 %', 'Der Platz gehört dieser Seite: mehr Einkommen', 'This side holds the square: more income'], // the big square itself, with its picture (Bene 27.12.2026)
};
export const boonName = (k, l, fac) => k === 'boss' ? vipText(fac, l).who : HOUSE_OF[k] ? boonTitle(HOUSE_OF[k], l) : ({ square: ['Stadtplatz', 'Town square'], })[k][l === 'de' ? 0 : 1];
/** The card or bonus under the mouse, for the info window (sit-info.js): { key, owner (side, or null: to choose from), own (the side's own third card) } or null. */
export function sitHover(b, me) {
  const e = b?.sit ? document.querySelector('.sitdock .sd:hover,#sitpick.sk-in .sk:hover') : null; if (!e) return null;
  if (e.dataset.k) return { key: e.dataset.k, owner: e.closest('.sd-foe') ? 1 - me : me };
  if (e.dataset.i !== undefined) { const i = Number(e.dataset.i), key = b.sit.open && handOf(b.sit.open, me)[i]; return key ? { key, owner: null, own: !!b.sit.open.hands && i === 2 } : null; }
  const p = e.classList.contains('sk-foe') ? 1 - me : me, key = b.sit.shown?.keys[p]; return key ? { key, owner: p } : null;
}
/** How much of the lock on the square is left, 1 to 0 (nobody can take it so long). */
const lockLeft = (b) => Math.max(0, (b.plaza.lock - b.tick) / (PLAZA.lock * 60));
/** The time until the bonuses of the boss who has just moved in begin, 1 to 0. */
const bossWait = (b, p) => Math.max(0, 1 - (b.tick - b.hz.inside[p].at) / (BOSS.secs * 60));
const boons = (b, p) => { const h = b.boon?.[p & 1], boss = b.hz?.inside?.[p] ? [['boss', 1]] : []; return h ? [...boss, b.plaza?.own === (p & 1) && ['square', 1], ...Object.keys(h.n ?? {}).filter((k) => !HOUSE_BOONS[k].small /* a little money: the income window names it */).map((k) => [dockOf(k), 1])].filter(Boolean) : boss; };
function running(b, s, ctx, l, t, m) {
  for (const i of [0, 1]) {
    const p = i ? 1 - ctx.me : ctx.me;
    if (!dock[i]) { if (!s) continue; dock[i] = document.createElement('div'); dock[i].className = 'sitdock sd-' + (i ? 'foe' : 'me'); dock[i].setAttribute('role', 'group'); document.body.append(dock[i]); }
    const box = dock[i]; box.setAttribute('aria-label', `${t.sit}: ${t[i ? 'foe' : 'me']}`);
    const open = inMid(b, s); // still in the middle of the screen
    const list = !s ? [] : (s.got?.[p] ?? []).filter((k) => !(open && s.shown.keys[p] === k)).map((k) => [k, leftOf(b, s, p, k)]).filter(([, q]) => q > 0).concat(s ? boons(b, p) : []), have = new Map([...box.children].filter((e) => !e.dataset.gone).map((e) => [e.dataset.k, e]));
    box.classList.toggle('sd-many', list.length > 3); // two columns of half the size: the panel of the money stays free
    for (const [k, e] of have) if (!list.some(([q]) => q === k)) { e.dataset.gone = 1; e.classList.add('sd-out'); setTimeout(() => e.remove(), s ? FADE : 0); }
    for (const [k, q] of list) {
      let e = have.get(k);
      if (BOONS[k]) { // a house of Classic Alternativ that the side holds (plaza.js)
        const [icon, , de, en] = BOONS[k], bar = k === 'square' || k === 'boss';
        if (!e) { e = document.createElement('div'); e.className = 'sd sd-boon'; e.dataset.k = k; if (HOUSE_OF[k] && !b.plaza && boonPic(HOUSE_OF[k], true)) e.style.backgroundImage = `url(${boonPic(HOUSE_OF[k], true)})`; e.innerHTML = `<i class="sd-i"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></i>${bar ? '<u></u>' : ''}`; box.append(e); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE }); }
        if (k === 'square') { e.lastChild.style.transform = `scaleX(${lockLeft(b)})`; }
        if (k === 'boss') { e.lastChild.style.transform = `scaleX(${b.hz.boss?.[p] ? 0 : bossWait(b, p)})`; }
        const say = (k === 'boss' ? `${boonName(k, l, b.factions?.[p])} ` : '') + (l === 'de' ? de : en); if (e.getAttribute('aria-label') !== say) e.setAttribute('aria-label', say); // the info window says it (sit-info.js)
        continue;
      }
      const h = b.alt ? sitIcon(k) : face(b, k, p, l), say = `${NAME[l][k]}: ${sitSay(k, l, m, s.third[p] ?? 'strike', b.factions?.[p])}`;
      if (!e) {
        e = document.createElement('div'); e.className = 'sd'; e.dataset.k = k; e.style.cssText = pic(k); e.innerHTML = '<span></span><u></u>'; box.append(e);
        const from = s.shown?.keys[p] === k ? root.querySelector(i ? '.sk-foe' : '.sk-me')?.getBoundingClientRect() : null, to = e.getBoundingClientRect();
        if (from?.width && to.width && !matchMedia('(prefers-reduced-motion:reduce)').matches) e.animate([{ transform: `translate(${(from.left - to.left) / (+getComputedStyle(box).zoom || 1)}px,${(from.top - to.top) / (+getComputedStyle(box).zoom || 1)}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
        else e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE });
      }
      if (e.dataset.h !== h) { e.firstChild.innerHTML = h; e.dataset.h = h; }
      if (b.alt) { if (e.getAttribute('aria-label') !== say) e.setAttribute('aria-label', say); } else if (e.title !== say) e.title = say; // the new "Classic": the info window says it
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
  clearTimeout(noteT); note.className = (side ? 'sk-' + side : '') + (key ? '' : ' sk-plain'); note.style.cssText = key ? pic(key) : ''; note.style.top = below() / (+getComputedStyle(note).zoom || 1) + 'px';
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
    const top = u.vet || u.xl >= 3, named = u.vet; // the star: level III of its type (new "Classic"), else a veteran; a name of the game: only a veteran (Endless Spawn)
    if ((!top && !named && !own) || u.dead || u.home) continue;
    const p = o.proj(u.x, u.y, o.air(u) ? 138 : 91); if (p[0] < -40 || p[0] > o.w + 40 || p[1] < 0 || p[1] > o.h) continue;
    if (!on) { on = true; ox.save(); ox.lineJoin = 'round'; ox.textBaseline = 'middle'; }
    const r = Math.max(4, Math.min(8, 4 * o.zoom)), x = p[0] - (u.tac ? r + 7 : 0), y = p[1] - r - 5; ox.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.44 : r; ox.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ox.closePath(); ox.strokeStyle = 'rgba(12,13,15,.9)'; ox.lineWidth = 3; if (top) { ox.stroke(); ox.fillStyle = u.xl >= 3 ? '#ffd24a' : u.team === o.me ? '#f4f1e6' : '#ff9a8e'; ox.fill(); } ox.fillStyle = u.team === o.me ? '#f4f1e6' : '#ff9a8e';
    if ((own || named) && o.zoom >= 1.5 && !taken.some(([a, c]) => Math.abs(a - x) < 74 && Math.abs(c - y) < 15)) { taken.push([x, y]); ox.font = "600 12px Bahnschrift,'Segoe UI',system-ui,sans-serif"; const n = own ?? vetName(b, u); ox.strokeText(n, x + r + 4, y); ox.fillText(n, x + r + 4, y); }
  }
  if (on) ox.restore();
}
