// tug-tutorial.js - the tutorial of "Tauziehen" (docs/packages/tutorial-tauziehen.md): eleven steps on the page of tug-view.js, in the look of tutorial.css.
// 'info' steps hold the match ("Next"), 'task' steps let it run and go on by themselves; they can be skipped. The match is local, is counted nowhere and cannot be lost:
// both houses keep at least half of their hit points, the enemy gives one small order. It plays the rules of a real match with fixed cards and without an event.
// All numbers of the texts come from the constants of the game.
import { TUG, TUG_TIER, TUG_LVL, DRAFT_SLOTS, lvlPrice, tugRules, TUG_STRIKES } from './tug-cards.js';
import { DRAFT_MS, DRAFT_ROUNDS } from './tug-draft.js';
import { newTugMatch } from './tug-match.js';
import { rtPreview } from './rt.js';
import { BULK, keyLabel } from './tug-buy.js';
import { tugName, STRIKE_WORDS } from './tug-labels.js';

const R = tugRules(true);
/** The fixed cards of the tutorial, in the shape of a drafted deck, and its two tactical strikes (keys X and C). */
export const DECK = ['uzi', 'ak', 'gl', 'flame', 'rpg', 'mol', 'snp', 'tgr', 'rkt', 'med', 'kol', 'dro', 'apc', 'bab', 'mas', 'vol'];
export const STRIKES = ['salvo', 'airstrike'];
/** The card the tutorial works with: the first one on the bar (tier I). */
export const CARD = DECK.find((k) => TUG_TIER[k] === 1);
export const FLOOR = 0.5; // share of its hit points a house never falls below
const PRICE = TUG.price[1], LVL = lvlPrice(CARD, 2), BLAST = TUG_STRIKES[STRIKES[0]].price;
const SHOWN = 2500; // a task stays at least this long before it goes on by itself
const OWN_HALF = 2800; // where the camera looks for the traps: they lie between 1100 and 4500 from the own end

/** The match of the tutorial: the computer does nothing but one standing order of one card; neither house falls. */
export function tutorialMatch(seed = 1) {
  const M = newTugMatch({ seed, loadouts: [DECK, DECK], bot: [], v2: true, strikes: [STRIKES, STRIKES], event: null });
  M.b.tug.crateAt = Number.MAX_SAFE_INTEGER; // no crate here: the steps do not explain it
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
const struck = (M) => (view(M).tug.blastAt[0][STRIKES[0]] ?? 0) > 0 || (view(M).tug.blastAt[0][STRIKES[1]] ?? 0) > 0;
const someCard = (M) => { if (!queued(M, CARD)) give(M, { type: 'queue', key: CARD, d: 1 }, PRICE); };

/** The numbers of the texts ({name} in STEPS). */
export function numbers(lang) {
  const tenth = (v) => Math.round(v * 10) / 10;
  return {
    hp: TUG.hqHp, secs: R.takt / 60, price: PRICE, back: Math.round(TUG.refund * 100), bulk: BULK,
    income: tenth(TUG.income * R.pay), worker: R.workerPrice, wpay: tenth(TUG.workerIncome * R.pay), wmax: TUG.maxWorkers, tier2: R.tierPrice[2],
    lvl: LVL, boost: TUG_LVL.boost * 100, lvmax: TUG_LVL.max, fort: TUG.fortPrice, breaker: TUG.breaker.price,
    rounds: DRAFT_ROUNDS, dsecs: DRAFT_MS / 1000, units: DRAFT_SLOTS.reduce((a, c) => a + c, 0), strikes: STRIKES.length,
    mines: R.mineField.reload / 60, dam: R.damBreak.damage, burn: R.trench.burn / 60, cool: R.trench.cool / 60,
    full: `${Math.floor(R.ramp.ticks / 3600)}:${String((R.ramp.ticks / 60) % 60).padStart(2, '0')}`, share: R.ramp.from * 100,
    over: `${Math.floor(TUG.overtime / 3600)}:${String((TUG.overtime / 60) % 60).padStart(2, '0')}`,
    card: tugName(CARD, lang), key: keyLabel(0, lang), mg: tugName('mg', lang), pak: tugName('pak', lang), mor: tugName('mor', lang),
    strike: STRIKE_WORDS[lang === 'de' ? 'de' : 'en'][STRIKES[0]][0], blast: BLAST,
  };
}
export function fill(text, lang) {
  const n = numbers(lang), loc = lang === 'de' ? 'de-DE' : 'en-US';
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in n ? (typeof n[k] === 'number' ? n[k].toLocaleString(loc) : n[k]) : m));
}

/** hi: selectors, the first one that can be seen is highlighted. need: money of the task. prep(M): what it takes first. already(M): done before it begins (shown as an explanation with `had`).
 *  base(M): what done() compares with. hold: the match stands still. draft: the screen of the card draft lies over the page. look: where the camera looks (from the own end). */
export const STEPS = [
  { id: 'goal', kind: 'info', hi: ['.tug-life[data-team="1"]'], t: { de: 'So gewinnst du', en: 'How you win' }, x: { de: 'Eine Bahn, zwei Häuser. Zerstöre das gegnerische ({hp} Leben). Deine Leute laufen und kämpfen von selbst, du bestellst nur. Ab {over} verlieren beide Häuser Leben. Im Tutorial fällt keines.', en: 'One lane, two houses. Destroy the enemy one ({hp} hit points). Your troops walk and fight on their own, you only order. From {over} on both houses lose health. In the tutorial none falls.' } },
  { id: 'draft', kind: 'task', hold: true, draft: true, hi: ['.tg-draft .tgr-pair'], t: { de: 'Kartenwahl', en: 'Card draft' }, x: { de: 'Jede Partie beginnt mit {rounds} Wahlen zu je {dsecs} s: Du nimmst eine Karte, die andere bekommt der Gegner. So bekommst du {units} Einheiten und {strikes} Taktikschläge. Dazu wird ein Ereignis gezogen.', en: 'Every match starts with {rounds} picks of {dsecs} s: you take one card, your opponent gets the other one. That gives you {units} units and {strikes} tactical strikes. An event is drawn as well.' }, hint: { de: 'Nimm eine Karte, zur Probe. Gespielt wird hier mit festen Karten.', en: 'Take a card, just to try. The tutorial plays with fixed cards.' }, base: () => ({ picked: false }), done: (M, b) => b.picked },
  { id: 'order', kind: 'task', hi: [`[data-buy="${CARD}"]`], t: { de: 'Bestellen', en: 'Order' }, x: { de: 'Klick auf eine Karte bestellt sie: {card} für {price} $ (Taste {key}). Umschalt bestellt {bulk} auf einmal. Abbestellen: Rechtsklick oder der Knopf oben im Info-Fenster, du bekommst {back} %.', en: 'Click a card to order it: {card} for ${price} (key {key}). Shift orders {bulk} at once. To cancel: right click, or the button in the info window above; you get {back}%.' }, hint: { de: 'Bestelle {card}.', en: 'Order {card}.' }, need: PRICE, done: (M) => queued(M) >= 1 },
  { id: 'delivery', kind: 'task', hi: ['.tg-takt'], t: { de: 'Die Lieferung', en: 'The delivery' }, x: { de: 'Alle {secs} s kommt deine ganze Bestellung aus dem Haus, immer wieder, ohne neu zu bezahlen. Gekaufte Einheiten bleiben nicht ewig: ⏳ zählt ihre letzten 10 s.', en: 'Every {secs} s your whole order comes out of your house, again and again, without paying again. Bought units do not stay for ever: ⏳ counts their last 10 s.' }, hint: { de: 'Warte auf die erste Lieferung. Alles abbestellt? Klick wieder auf {card}.', en: 'Wait for the first delivery. Cancelled everything? Click {card} again.' }, prep: someCard, already: (M) => spawned(M) > 0, had: { de: 'Die erste Lieferung ist schon draußen.', en: 'The first delivery is already out.' }, done: (M) => spawned(M) > 0 },
  { id: 'worker', kind: 'task', hi: ['.tg-worker:not(.tg-up)'], t: { de: 'Geld und Arbeiter', en: 'Money and workers' }, x: { de: 'Geld kommt von selbst: {income} $ je Sekunde. Jeder Arbeiter ({worker} $, höchstens {wmax}) bringt {wpay} $ dazu. Sind alle da, verbessert derselbe Knopf sie (ab Stufe 2). Alle Einnahmen laufen an: am Anfang {share} %, ab {full} voll (die Zahlen hier).', en: 'Money comes by itself: ${income} per second. Each worker (${worker}, at most {wmax}) adds ${wpay}. Once all are there, the same button upgrades them (from tier 2). All income runs up: {share}% at the start, full from {full} (the numbers here).' }, hint: { de: 'Baue einen Arbeiter. Fehlendes Geld schenken wir dir.', en: 'Build a worker. We give you the money you lack.' }, need: R.workerPrice, already: (M) => view(M).workers[0] >= 1, had: { de: 'Du hast schon einen Arbeiter.', en: 'You already have a worker.' }, done: (M) => view(M).workers[0] >= 1 },
  { id: 'tier', kind: 'task', hi: ['[data-tier="2"] .tg-unlock', '[data-tier="2"]'], t: { de: 'Stufe freischalten', en: 'Unlock a tier' }, x: { de: 'Am Anfang gehen nur die Karten der Stufe 1. Die Stufen 2 bis 4 kaufst du nacheinander frei (Stufe 2: {tier2} $). Dort warten stärkere Einheiten. Alle Karten siehst du schon jetzt, gesperrte sind grau.', en: 'At first only tier 1 cards work. You unlock tiers 2 to 4 one after the other (tier 2: ${tier2}). Stronger units wait there. You see all cards already, locked ones are grey.' }, hint: { de: 'Schalte Stufe 2 frei: das Schloss „II“ über den Karten.', en: 'Unlock tier 2: the lock “II” above the cards.' }, need: R.tierPrice[2], already: (M) => view(M).tug.tier[0] >= 2, had: { de: 'Stufe 2 ist schon frei.', en: 'Tier 2 is already unlocked.' }, done: (M) => view(M).tug.tier[0] >= 2 },
  { id: 'level', kind: 'task', hi: [`[data-lvl="${CARD}"]`, '[data-tier="1"]'], t: { de: 'Karte verstärken', en: 'Level up a card' }, x: { de: '▲ unter der Karte („Stärker“) hebt die Einheit bis Level {lvmax}: je +{boost} % Leben und Schaden, auch für die schon laufenden ({card}: {lvl} $).', en: '▲ under the card (“Stronger”) raises the unit up to level {lvmax}: +{boost}% health and damage each, also for those already walking ({card}: ${lvl}).' }, hint: { de: 'Klick auf ▲ unter {card}.', en: 'Click ▲ under {card}.' }, need: LVL, already: (M) => (view(M).tug.lvl[0][CARD] ?? 1) >= 2, had: { de: '{card} ist schon verstärkt.', en: '{card} is already levelled up.' }, done: (M) => (view(M).tug.lvl[0][CARD] ?? 1) >= 2 },
  { id: 'fort', kind: 'task', hi: ['[data-fort="mg"]', '[data-more]'], t: { de: 'Dein Haus', en: 'Your house' }, x: { de: '{mg}, {pak} und {mor} kommen aufs Haus (je {fort} $), du findest sie unter „Abwehr“. Erster Klick zeigt die Reichweite, der zweite baut. „Ausbauen“ (B) baut das Haus in vier Stufen aus. Gegen ein starkes Haus hilft der Mauerbrecher (N, {breaker} $).', en: '{mg}, {pak} and {mor} go on your house (${fort} each), you find them under “Defence”. The first click shows the range, the second builds. “Upgrade” (B) builds the house up in four stages. The wall breaker (N, ${breaker}) counters a strong house.' }, hint: { de: '„Abwehr“ öffnen, dann das {mg} zweimal klicken.', en: 'Open “Defence”, then click the {mg} twice.' }, need: TUG.fortPrice, already: (M) => !!view(M).tug.forts[0].mg, had: { de: 'Das MG steht schon.', en: 'The MG is already built.' }, done: (M) => !!view(M).tug.forts[0].mg },
  { id: 'strike', kind: 'task', hi: [`[data-blast="${STRIKES[0]}"]`], t: { de: 'Taktikschlag', en: 'Tactical strike' }, x: { de: 'Deine zwei Schläge treffen eine Stelle deiner Wahl: Knopf oder Taste X/C, dann Klick aufs Feld. Danach lädt der Schlag neu ({strike}: {blast} $).', en: 'Your two strikes hit a spot you choose: button or key X/C, then click on the field. Then the strike recharges ({strike}: ${blast}).' }, hint: { de: '{strike} wählen (X), dann auf die Gegner klicken.', en: 'Pick {strike} (X), then click on the enemies.' }, need: BLAST, already: (M) => struck(M), had: { de: 'Du hast schon einen Schlag gerufen.', en: 'You have already called a strike.' }, done: (M) => struck(M) },
  { id: 'lines', kind: 'info', look: OWN_HALF, hi: [], t: { de: 'Deine Linien', en: 'Your lines' }, x: { de: 'Vor deinem Haus: Stacheldraht bremst, die MG-Stellung schießt (zerstörbar), das Minenfeld zündet von selbst und liegt nach {mines} s neu. Der Gegner hat dasselbe.', en: 'In front of your house: barbed wire slows, the MG post shoots (can be destroyed), the minefield goes off by itself and is laid again after {mines} s. The enemy has the same.' } },
  { id: 'dam', kind: 'task', look: 0, stay: 6000, hi: ['[data-dam]'], t: { de: 'Damm und Brandgraben', en: 'Dam and fire trench' }, x: { de: 'Der Damm (H) bricht einmal je Partie: {dam} Schaden, die Welle wirft Gegner zurück. Der Brandgraben (G) brennt {burn} s und ist nach {cool} s wieder bereit.', en: 'The dam (H) breaks once a match: {dam} damage, the wave throws enemies back. The fire trench (G) burns for {burn} s and is ready again after {cool} s.' }, hint: { de: 'Brich den Damm: Knopf am Feld oder Taste H.', en: 'Break the dam: button on the field or key H.' }, already: (M) => view(M).tug.dam[0].at !== null, had: { de: 'Der Damm ist schon gebrochen.', en: 'The dam is already broken.' }, done: (M) => view(M).tug.dam[0].at !== null },
];

export const TXT = {
  de: { next: 'Weiter', skip: 'Überspringen', quit: 'Tutorial beenden', step: 'Schritt', of: 'von', doNow: 'Jetzt du', done: 'Geschafft!', doneX: 'Du kennst jetzt Tauziehen. Starte über „Gegen Bot“ eine echte Partie.', again: 'Nochmal', menu: 'Hauptmenü' },
  en: { next: 'Next', skip: 'Skip', quit: 'Quit tutorial', step: 'Step', of: 'of', doNow: 'Your turn', done: 'Well done!', doneX: 'You know Tug of war now. Start a real match with “Versus bot”.', again: 'Again', menu: 'Main menu' },
};

/** The tutorial on the page `el` of the mode. frame() is called once per picture and returns true while the match has to stand still. */
export function createTugTutorial(el, M, { lang, again, close, draft, look }) { // draft(onPick): the draft screen of the page; look(x|null): move the camera, null = follow again
  const t = TXT[lang], text = (o) => fill(o[lang], lang);
  let i = -1, kind = 'info', base, since = 0, ended = false, pick = null; // pick: the draft screen of its step
  const hi = document.createElement('div'), box = document.createElement('div');
  hi.className = 'tu-hi'; hi.hidden = true; box.className = 'tu-box';
  el.classList.add('tu-on');
  el.append(hi, box);

  const dropDraft = () => { pick?.dispose(); pick = null; };
  function enter(n) {
    dropDraft();
    i = n;
    const s = STEPS[i];
    look?.(s.look ?? null);
    s.prep?.(M);
    kind = s.already?.(M) ? 'info' : s.kind;
    base = s.base?.(M); since = performance.now();
    const info = kind === 'info', hint = info && s.had ? s.had : s.hint;
    box.className = `tu-box ${info ? 'info' : 'task'}`;
    box.innerHTML = `<div class="tu-n">${t.step} ${i + 1} ${t.of} ${STEPS.length}${info ? '' : ` · ${t.doNow}`}</div><h2>${text(s.t)}</h2><p>${text(s.x)}</p>`
      + (hint ? `<p class="tu-h">${text(hint)}</p>` : '')
      + `<div class="tu-b"><button type="button" ${info ? 'class="tu-go" data-a="next"' : 'data-a="skip"'}>${info ? t.next : t.skip}</button><button type="button" class="tu-q" data-a="quit">${t.quit}</button></div>`;
    if (info) box.querySelector('.tu-go').focus();
    if (s.draft && draft) { // one pick to try; the screen is the one of a real match
      const state = base, show = (mine) => pick?.update({ picks: [], mine, left: DRAFT_MS / 1000 });
      pick = draft((round, k) => { state.picked = true; show(k); });
      show(null);
    }
  }
  function finish() {
    ended = true; hi.hidden = true; dropDraft(); look?.(null);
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
      const covered = !!el.querySelector('.tg-screen:not([hidden]):not(.tg-draftwin)');
      box.style.visibility = covered ? 'hidden' : '';
      if (covered) { hi.hidden = true; return false; }
      if (ended) return true;
      const s = STEPS[i];
      if (kind === 'task') {
        const done = s.done(M, base);
        if (!done && s.need) top(M, s.need);
        if (done && performance.now() - since >= (s.stay ?? SHOWN)) next();
      }
      if (!ended) highlight();
      return kind === 'info' || ended || !!s.hold;
    },
    dispose() {
      el.removeEventListener('keydown', enterKey);
      el.classList.remove('tu-on');
      dropDraft();
      hi.remove(); box.remove();
    },
  };
}
