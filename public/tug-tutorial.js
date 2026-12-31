// tug-tutorial.js - the tutorial of "Tauziehen" (docs/packages/tutorial-tauziehen.md): ten steps on the page of tug-view.js, in the look of tutorial.css.
// 'info' steps hold the match ("Next"), 'task' steps let it run and go on by themselves; they can be skipped. The match is local, is counted nowhere and cannot be lost:
// both houses keep at least half of their hit points, the enemy gives one small order. All numbers of the texts come from the constants of the game.
import { TUG, TUG_TIER, TUG_LOADOUT } from './tug-cards.js';
import { newTugMatch } from './tug-match.js';
import { rtPreview } from './rt.js';
import { BULK, keyLabel } from './tug-buy.js';
import { tugName } from './tug-labels.js';

/** The card the tutorial works with: the first one on the bar (tier I). */
export const CARD = TUG_LOADOUT.find((k) => TUG_TIER[k] === 1);
export const FLOOR = 0.5; // share of its hit points a house never falls below
const PRICE = TUG.price[1];
const SHOWN = 2500; // a task stays at least this long before it goes on by itself

/** The match of the tutorial: the computer does nothing but one standing order of one card; neither house falls. */
export function tutorialMatch(seed = 1) {
  const M = newTugMatch({ seed, loadouts: [TUG_LOADOUT, TUG_LOADOUT], bot: [] });
  M.act(1, { type: 'queue', key: CARD, d: 1 });
  const step = M.f.step, houses = M.b.tug.hq;
  M.f.step = (fight, ev) => {
    step(fight, ev);
    for (const u of M.b.units) if (houses.includes(u.id)) u.hp = Math.max(u.hp, u.mh * FLOOR);
  };
  return M;
}

const view = (M) => rtPreview(M.b, 0);
export const queued = (M, key) => Object.entries(view(M).queue[0]).reduce((s, [k, n]) => s + (!key || k === key ? n : 0), 0);
const spawned = (M) => Object.values(M.b.st.spawned[0]).reduce((s, n) => s + n, 0);
/** Money a task takes; whoever has not got it, gets it (only here, in the local match). */
export function top(M, need) {
  const have = view(M).money[0];
  if (need > have) M.b.money[0] += Math.ceil(need - have);
}
/** An order the tutorial gives itself, for a step that needs what an earlier, skipped step would have brought. */
function give(M, a, price) { top(M, price); M.act(0, a); }
const worker = (M) => { if (!view(M).workers[0]) give(M, { type: 'worker' }, TUG.workerPrice); };
const someCard = (M) => { if (!queued(M, CARD)) give(M, { type: 'queue', key: CARD, d: 1 }, PRICE); };

/** The numbers of the texts ({name} in STEPS). */
export function numbers(lang) {
  return {
    hp: TUG.hqHp, secs: TUG.takt / 60, price: PRICE, back: Math.round(TUG.refund * 100), backMoney: Math.round(PRICE * TUG.refund * 100) / 100,
    income: TUG.income, worker: TUG.workerPrice, wpay: TUG.workerIncome, wmax: TUG.maxWorkers, tier2: TUG.tierPrice[2], up2: TUG.workerUp[2], fort: TUG.fortPrice,
    bulk: BULK, over: `${Math.floor(TUG.overtime / 3600)}:${String((TUG.overtime / 60) % 60).padStart(2, '0')}`, drain: TUG.drain * 100,
    card: tugName(CARD, lang), key: keyLabel(0, lang), mg: tugName('mg', lang), pak: tugName('pak', lang), mor: tugName('mor', lang),
  };
}
export function fill(text, lang) {
  const n = numbers(lang), loc = lang === 'de' ? 'de-DE' : 'en-US';
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in n ? (typeof n[k] === 'number' ? n[k].toLocaleString(loc) : n[k]) : m));
}

/** hi: selectors, the first one that can be seen is highlighted. need: money of the task. prep(M): what it takes first. already(M): done before it begins (shown as an explanation with `had`).
 *  base(M): what done() compares with. */
export const STEPS = [
  { id: 'goal', kind: 'info', hi: ['.tug-life[data-team="1"]'], t: { de: 'So gewinnst du', en: 'How you win' }, x: { de: 'Eine Bahn, zwei Häuser. Wer das gegnerische Haus zerstört ({hp} Leben), gewinnt. Deine Leute laufen und kämpfen von selbst, du bestellst nur. Im Tutorial fällt kein Haus.', en: 'One lane, two houses. Destroy the enemy house ({hp} hit points) and you win. Your troops walk and fight on their own, you only order. In the tutorial no house falls.' } },
  { id: 'order', kind: 'task', hi: [`[data-buy="${CARD}"]`], t: { de: 'Bestellen', en: 'Order' }, x: { de: 'Klick auf eine Karte bestellt sie, hier {card} für {price} $ (Taste {key}). Bezahlt wird nur einmal. Die Zahl an der Karte zeigt, wie viele bestellt sind.', en: 'Clicking a card orders it, here {card} for ${price} (key {key}). You pay only once. The number on the card shows how many you have ordered.' }, hint: { de: 'Bestelle {card}.', en: 'Order {card}.' }, need: PRICE, done: (M) => queued(M) >= 1 },
  { id: 'delivery', kind: 'task', hi: ['.tg-takt'], t: { de: 'Die Lieferung', en: 'The delivery' }, x: { de: 'Alle {secs} s kommt deine ganze Bestellung aus deinem Haus, und das immer wieder, ohne neu zu bezahlen. Der Balken zeigt, wann es so weit ist.', en: 'Every {secs} s your whole order comes out of your house, again and again, without paying again. The bar shows when.' }, hint: { de: 'Warte auf die erste Lieferung. Alles abbestellt? Klick wieder auf {card}.', en: 'Wait for the first delivery. Cancelled everything? Click {card} again.' }, prep: someCard, already: (M) => spawned(M) > 0, had: { de: 'Die erste Lieferung ist schon draußen.', en: 'The first delivery is already out.' }, done: (M) => spawned(M) > 0 },
  { id: 'worker', kind: 'task', hi: ['.tg-worker:not(.tg-up)'], t: { de: 'Geld und Arbeiter', en: 'Money and workers' }, x: { de: 'Geld kommt von selbst: {income} $ je Sekunde. Jeder Arbeiter ({worker} $, höchstens {wmax}) bringt {wpay} $ je Sekunde dazu. Früh gebaut lohnt er sich mehr.', en: 'Money comes by itself: ${income} per second. Each worker (${worker}, at most {wmax}) adds ${wpay} per second. Built early, he pays off more.' }, hint: { de: 'Baue einen Arbeiter. Fehlendes Geld schenken wir dir.', en: 'Build a worker. We give you the money you lack.' }, need: TUG.workerPrice, already: (M) => view(M).workers[0] >= 1, had: { de: 'Du hast schon einen Arbeiter.', en: 'You already have a worker.' }, done: (M) => view(M).workers[0] >= 1 },
  { id: 'tier', kind: 'task', hi: ['[data-tier="2"] .tg-unlock', '[data-tier="2"]'], t: { de: 'Stufe freischalten', en: 'Unlock a tier' }, x: { de: 'Am Anfang gehen nur die Karten der Stufe 1. Die Stufen 2 bis 4 schaltest du nacheinander frei (Stufe 2: {tier2} $). Dort warten stärkere Einheiten.', en: 'At first only tier 1 cards work. You unlock tiers 2 to 4 one after the other (tier 2: ${tier2}). Stronger units wait there.' }, hint: { de: 'Schalte Stufe 2 frei.', en: 'Unlock tier 2.' }, need: TUG.tierPrice[2], already: (M) => view(M).tug.tier[0] >= 2, had: { de: 'Stufe 2 ist schon frei.', en: 'Tier 2 is already unlocked.' }, done: (M) => view(M).tug.tier[0] >= 2 },
  { id: 'level', kind: 'task', hi: ['.tg-up'], t: { de: 'Arbeiter-Level', en: 'Worker levels' }, x: { de: 'Mit freier Stufe kannst du Arbeiter aufwerten (auf Lv 2: {up2} $). Jedes Level verdoppelt, was der Arbeiter bringt. Das höchste Level ist deine freie Stufe.', en: 'With a tier unlocked you can level up workers (to lv 2: ${up2}). Every level doubles what the worker earns. The highest level is your unlocked tier.' }, hint: { de: 'Werte einen Arbeiter auf.', en: 'Level up a worker.' }, need: TUG.workerUp[2], prep: (M) => { worker(M); if (view(M).tug.tier[0] < 2) give(M, { type: 'tierup' }, TUG.tierPrice[2]); }, already: (M) => view(M).tug.wl[0].some((l) => l >= 2), had: { de: 'Ein Arbeiter ist schon aufgewertet.', en: 'A worker is already levelled up.' }, done: (M) => view(M).tug.wl[0].some((l) => l >= 2) },
  { id: 'fort', kind: 'task', hi: ['[data-fort="mg"]'], t: { de: 'Auf dem Haus', en: 'On the house' }, x: { de: '{mg}, {pak} und {mor} sitzen auf deinem Haus (je {fort} $, jedes einmal). Sie schießen von dort und sind unzerstörbar. Erster Klick zeigt die Reichweite, der zweite baut.', en: '{mg}, {pak} and {mor} sit on your house (${fort} each, one of each). They shoot from there and cannot be destroyed. The first click shows the range, the second builds.' }, hint: { de: 'Baue das {mg}: zweimal klicken.', en: 'Build the {mg}: click twice.' }, need: TUG.fortPrice, already: (M) => !!view(M).tug.forts[0].mg, had: { de: 'Das MG steht schon.', en: 'The MG is already built.' }, done: (M) => !!view(M).tug.forts[0].mg },
  { id: 'cancel', kind: 'task', hi: [`[data-less="${CARD}"]`, `[data-buy="${CARD}"]`], t: { de: 'Abbestellen', en: 'Cancel an order' }, x: { de: 'Falsch bestellt? Der Knopf „−“ über der Karte, ein Rechtsklick oder Alt + Taste nimmt eine zurück. Du bekommst {back} % wieder ({card}: {backMoney} $).', en: 'Ordered the wrong one? The “−” button above the card, a right click or Alt + key takes one back. You get {back}% back ({card}: ${backMoney}).' }, hint: { de: 'Bestelle eine Einheit ab.', en: 'Cancel one unit.' }, prep: someCard, base: (M) => ({ peak: queued(M) }), done: (M, b) => { b.peak = Math.max(b.peak, queued(M)); return queued(M) < b.peak; } },
  { id: 'bulk', kind: 'task', hi: [`[data-buy="${CARD}"]`], t: { de: 'Viele auf einmal', en: 'Many at once' }, x: { de: 'Umschalt + Klick oder Umschalt + Zahlentaste bestellt {bulk} auf einmal, so weit dein Geld reicht. Halten wiederholt. Bei diesen Karten gibt es keine Platzgrenze.', en: 'Shift + click or Shift + number key orders {bulk} at once, as far as your money goes. Holding repeats. These cards have no limit of places.' }, hint: { de: 'Bestelle {bulk} auf einmal (Umschalt + Klick auf {card}).', en: 'Order {bulk} at once (Shift + click on {card}).' }, need: PRICE * BULK, base: (M) => queued(M), done: (M, n) => queued(M) >= n + BULK },
  { id: 'overtime', kind: 'info', hi: ['.tg-clock'], t: { de: 'Verlängerung', en: 'Overtime' }, x: { de: 'Ab {over} läuft die Verlängerung: Beide Häuser verlieren je Sekunde {drain} % ihrer Leben. Spätestens dann fällt eines. Jetzt kennst du alles.', en: 'From {over} on it is overtime: both houses lose {drain}% of their hit points every second. Then one of them will fall. Now you know it all.' } },
];

export const TXT = {
  de: { next: 'Weiter', skip: 'Überspringen', quit: 'Tutorial beenden', step: 'Schritt', of: 'von', doNow: 'Jetzt du', done: 'Geschafft!', doneX: 'Du kennst jetzt Tauziehen. Starte über „Gegen Bot“ eine echte Partie.', again: 'Nochmal', menu: 'Hauptmenü' },
  en: { next: 'Next', skip: 'Skip', quit: 'Quit tutorial', step: 'Step', of: 'of', doNow: 'Your turn', done: 'Well done!', doneX: 'You know Tug of war now. Start a real match with “Versus bot”.', again: 'Again', menu: 'Main menu' },
};

/** The tutorial on the page `el` of the mode. frame() is called once per picture and returns true while the match has to stand still. */
export function createTugTutorial(el, M, { lang, again, close }) {
  const t = TXT[lang], text = (o) => fill(o[lang], lang);
  let i = -1, kind = 'info', base, since = 0, ended = false;
  const hi = document.createElement('div'), box = document.createElement('div');
  hi.className = 'tu-hi'; hi.hidden = true; box.className = 'tu-box';
  el.classList.add('tu-on');
  el.append(hi, box);

  function enter(n) {
    i = n;
    const s = STEPS[i];
    s.prep?.(M);
    kind = s.already?.(M) ? 'info' : s.kind;
    base = s.base?.(M); since = performance.now();
    const info = kind === 'info', hint = info && s.had ? s.had : s.hint;
    box.className = `tu-box ${info ? 'info' : 'task'}`;
    box.innerHTML = `<div class="tu-n">${t.step} ${i + 1} ${t.of} ${STEPS.length}${info ? '' : ` · ${t.doNow}`}</div><h2>${text(s.t)}</h2><p>${text(s.x)}</p>`
      + (hint ? `<p class="tu-h">${text(hint)}</p>` : '')
      + `<div class="tu-b"><button type="button" ${info ? 'class="tu-go" data-a="next"' : 'data-a="skip"'}>${info ? t.next : t.skip}</button><button type="button" class="tu-q" data-a="quit">${t.quit}</button></div>`;
    if (info) box.querySelector('.tu-go').focus();
  }
  function finish() {
    ended = true; hi.hidden = true;
    box.className = 'tu-box info end won';
    box.innerHTML = `<h2>${t.done}</h2><p>${t.doneX}</p><div class="tu-b"><button type="button" class="tu-go" data-a="again">${t.again}</button><button type="button" data-a="quit">${t.menu}</button></div>`;
    box.querySelector('.tu-go').focus();
  }
  const next = () => (i + 1 < STEPS.length ? enter(i + 1) : finish());

  box.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'next' || a === 'skip') next();
    else if (a === 'again') again();
    else if (a === 'quit') close();
  });
  const enterKey = (e) => { if (e.key === 'Enter' && e.target === el && kind === 'info' && !ended) { e.preventDefault(); next(); } };
  el.addEventListener('keydown', enterKey);

  function highlight() {
    let r = null;
    for (const q of STEPS[i].hi) {
      const x = el.querySelector(q)?.getBoundingClientRect();
      if (x?.width && x.height) { r = x; break; }
    }
    hi.hidden = !r;
    hi.classList.toggle('dim', !!r && kind === 'info');
    if (r) Object.assign(hi.style, { left: `${r.left - 4}px`, top: `${r.top - 4}px`, width: `${r.width + 8}px`, height: `${r.height + 8}px` });
  }

  enter(0);
  return {
    get ended() { return ended; },
    frame() {
      // the windows of the mode itself (pause, giving up) lie over the tutorial
      const covered = !!el.querySelector('.tg-screen:not([hidden])');
      box.style.visibility = covered ? 'hidden' : '';
      if (covered) { hi.hidden = true; return false; }
      if (ended) return true;
      const s = STEPS[i];
      if (kind === 'task') {
        const done = s.done(M, base);
        if (!done && s.need) top(M, s.need);
        if (done && performance.now() - since >= SHOWN) next();
      }
      if (!ended) highlight();
      return kind === 'info' || ended;
    },
    dispose() {
      el.removeEventListener('keydown', enterKey);
      el.classList.remove('tu-on');
      hi.remove(); box.remove();
    },
  };
}
