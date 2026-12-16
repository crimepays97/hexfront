// tutorial.js - Tutorial gegen einen festen, vorprogrammierten Gegner (Paket docs/packages/tutorial.md).
// Ein Spiel gegen die Bot-Stufe "tutorial": der Browser des Spielers spielt den Gegner aus dem Zeitplan ENEMY (immer derselbe Ablauf, kein Zufall).
// Die Schritte zeigen Hervorhebung und Pop-up. Info-Schritte pausieren das Spiel, Aufgaben-Schritte laufen weiter und gehen von selbst
// weiter, wenn die Bedingung erfuellt ist. Nur Deutsch und Englisch. Kein Netz hier: game.js reicht ueber ctx den Zugriff auf das Spiel.
import { RT } from './rt.js';
import { flatStats } from './match-stats.js';

export const TUTORIAL_LEVEL = 'tutorial';

/** The enemy: orders at fixed match ticks (60 per second). Nothing random, so every tutorial plays the same. */
export const ENEMY = [
  { tick: 1500, a: { type: 'queue', key: 'uzi', d: 1, n: 2 } }, // 25 s: two Hoodlums every wave
  { tick: 3600, a: { type: 'worker' } },
  { tick: 4200, a: { type: 'build', key: 'oil' } },
  { tick: 6000, a: { type: 'queue', key: 'ak', d: 1, n: 2 } }, // 100 s: assault rifles join
  { tick: 9000, a: { type: 'queue', key: 'uzi', d: 1, n: 1 } },
  { tick: 12000, a: { type: 'queue', key: 'kol', d: 1, n: 1 } }, // 200 s: one tank
  { tick: 16000, a: { type: 'queue', key: 'ak', d: 1, n: 2 } },
];

/** Orders of the enemy that are due at this tick and have not been given yet (`done`: Set of indices, kept by the caller). */
export function enemyDue(tick, done) {
  const out = [];
  ENEMY.forEach((e, i) => { if (tick >= e.tick && !done.has(i)) { done.add(i); out.push(e.a); } });
  return out;
}

const own = (ctx) => ctx.B()?.units.filter((u) => u.team === ctx.ME() && !u.dead && u.card && u.card !== 'mgx') ?? [];
const MONEY = (ctx, n) => { const m = ctx.view().money; if (m < n) ctx.give(Math.ceil(n - m + 20000)); };

/** Steps. kind 'info': game paused, "Weiter". kind 'task': game runs, `done(ctx)` goes on, "Überspringen" is always there. hi: selector, or (ctx) -> rect. */
export const STEPS = [
  { id: 'welcome', kind: 'info', t: { de: 'Willkommen bei No Man\'s Table', en: 'Welcome to No Man\'s Table' }, x: { de: 'Du lernst jetzt Schritt für Schritt, wie das Spiel funktioniert, und spielst am Ende gegen einen Gegner, der immer gleich spielt. Das Spiel läuft in Echtzeit; während einer Erklärung hält es an.', en: 'You will learn how the game works step by step and finish with a match against an opponent who always plays the same way. The game runs in real time; it stops while something is explained.' } },
  { id: 'goal', kind: 'info', t: { de: 'Das Ziel', en: 'The goal' }, x: { de: 'Du stehst links, der Gegner rechts. Wer als Erster mit einer Bodeneinheit in den Zielstreifen des anderen kommt, gewinnt sofort. Lufteinheiten dürfen nicht hinein. Nach 20 Minuten gewinnt, wer mehr Stadt-Punkte hat (die Stadt liegt in der Mitte); bei Gleichstand zählt die vorderste Bodeneinheit.', en: 'You are on the left, the opponent on the right. Whoever first gets a ground unit into the other\'s end strip wins at once. Air units cannot enter. After 20 minutes, whoever has more town points wins (the town is in the middle); on a tie the foremost ground unit counts.' }, hi: (c) => c.world(RT.w - RT.zone, 0, RT.w, RT.h) },
  { id: 'factions', kind: 'info', t: { de: 'Fraktionen', en: 'Factions' }, x: { de: 'In einem echten Spiel wählst du vor dem Start eine von vier Fraktionen: Aegis (mehr HP), Kartell (mehr Tempo), AURORA (günstige Satellitenstation) oder Krasny Vektor (Start mit Ölbohrturm). Jede hat zusätzlich eine eigene Spezialeinheit mit goldener Karte. Im Tutorial spielst du ohne Fraktion.', en: 'In a real match you pick one of four factions before the start: Aegis (more HP), Cartel (more speed), AURORA (cheap satellite station) or Krasny Vektor (starts with an oil tower). Each also has its own special unit with a gold card. In the tutorial you play without a faction.' } },
  { id: 'camera', kind: 'info', t: { de: 'Die Kamera', en: 'The camera' }, x: { de: 'Mit W A S D schiebst du die Ansicht, mit Q und E drehst du sie, mit dem Mausrad zoomst du. Mit gedrückter rechter Maustaste kippst und drehst du das Feld.', en: 'Move the view with W A S D, turn it with Q and E, zoom with the mouse wheel. Hold the right mouse button to tilt and turn the field.' } },
  { id: 'money', kind: 'info', t: { de: 'Geld', en: 'Money' }, x: { de: 'Alles kostet Geld. Du bekommst es laufend (1.500 $ pro Sekunde, dazu mehr durch Arbeiter und 10 % mehr, wenn du die Stadt in der Mitte hältst). Die Zahl darunter zeigt deine Einnahmen pro Sekunde.', en: 'Everything costs money. It comes in all the time ($1,500 per second, more with workers and when you hold the middle). The figure below shows your income per second.' }, hi: '#console' },
  { id: 'tick', kind: 'info', t: { de: 'Der Ticker', en: 'The ticker' }, x: { de: 'Alle 20 Sekunden ist ein Tick. Bei jedem Tick erscheinen alle bestellten Einheiten an deiner Kaserne und laufen von selbst zum Gegner. Eine Einheit bleibt 160 Sekunden, dann verschwindet sie.', en: 'Every 20 seconds is one tick. At each tick all ordered units appear at your barracks and walk to the enemy by themselves. A unit stays for 160 seconds, then it is gone.' }, hi: '#scTick' },
  { id: 'order', kind: 'task', t: { de: 'Einheiten bestellen', en: 'Order units' }, x: { de: 'Öffne unten links ein Tier: Seine Karten rollen nach rechts heraus und bestellen Einheiten als Dauerbestellung: Der Preis wird einmal bezahlt, danach kommt die Einheit bei jedem Tick wieder.', en: 'Open a tier at the bottom left: its cards roll out to the right and order units as a standing order: you pay the price once, then the unit comes again at every tick.' }, hint: { de: 'Klicke zweimal auf den Hoodlum (ganz links).', en: 'Click the Hoodlum (far left) twice.' }, hi: () => document.querySelector('#hotbar .hb-open [data-card="uzi"]') ?? document.querySelector('#hotbar [data-tier="1"]'), done: (c) => (c.view().q.uzi ?? 0) >= 2 },
  { id: 'order2', kind: 'info', t: { de: 'Mehr Bedienung', en: 'More controls' }, x: { de: 'Rechtsklick nimmt eine Einheit wieder aus der Bestellung (du bekommst 80 % des Preises zurück). Shift + Klick bestellt fünf auf einmal. Die Zifferntasten 1 und 2 gehen auch. Die Bestellung hat 30 Plätze: Einheiten der Stufe I belegen 1, Stufe II 3, Stufe III 5, Stufe IV 7.', en: 'Right-click takes a unit out of the order (you get 80 % of the price back). Shift + click orders five at once. The number keys 1 and 2 work too. The order has 30 places: tier I units take 1, tier II 3, tier III 5, tier IV 7.' }, hi: '#hotbar' },
  { id: 'wait', kind: 'task', t: { de: 'Warten auf den Tick', en: 'Wait for the tick' }, x: { de: 'Beobachte die Leiste unter der Punkteanzeige. Gleich erscheinen deine Hoodlums an der Kaserne.', en: 'Watch the bar under the score. Your Hoodlums will appear at the barracks any moment.' }, hint: { de: 'Warte, bis deine ersten Einheiten erscheinen.', en: 'Wait until your first units appear.' }, hi: '#scTick', done: (c) => own(c).length > 0, skip: false },
  { id: 'select', kind: 'task', t: { de: 'Einheiten ansehen', en: 'Look at a unit' }, x: { de: 'Ein Klick auf eine Einheit zeigt ihre Reichweite, ihren Schaden, ihre Abschüsse und wie lange sie noch lebt.', en: 'Clicking a unit shows its range, damage, kills and how long it has left.' }, hint: { de: 'Klicke auf eine deiner Einheiten auf dem Feld.', en: 'Click one of your units on the field.' }, hi: (c) => c.unitRect(), done: (c) => c.selected() !== null },
  { id: 'arrow', kind: 'task', t: { de: 'Der Spawn-Pfeil', en: 'The spawn arrow' }, x: { de: 'An deinem Ende zeigt ein Pfeil, wo die nächste Welle herauskommt. Du kannst ihn mit der Maus ziehen oder einfach in deinen Zielstreifen klicken.', en: 'At your end an arrow shows where the next wave comes out. Drag it with the mouse or just click into your end strip.' }, hint: { de: 'Setze den Pfeil weiter nach oben oder unten.', en: 'Move the arrow up or down.' }, hi: (c) => c.world(0, c.spawnY() - RT.spawnHalf, 360, c.spawnY() + RT.spawnHalf), done: (c) => Math.abs((c.B()?.spawnY[c.ME()] ?? RT.h / 2) - RT.h / 2) > 60 },
  { id: 'types', kind: 'info', t: { de: 'Jede Einheit hat ihre Aufgabe', en: 'Every unit has a job' }, x: { de: 'Fahre mit der Maus über eine Karte: Dort steht, was die Einheit kann. Der Grenadier schießt nur auf den Boden, die Javelin auf Fahrzeuge, Stellungen und Hubschrauber. Die stärkeren Fahrzeuge (ab Stufe III) brauchen Öl und Mikrochips, die Javelin braucht auch Chips.', en: 'Hover a card to see what the unit can do. The Grenadier only shoots ground units, the Javelin vehicles, emplacements and helicopters. The stronger vehicles (tier III and IV) need oil and microchips, and the Javelin needs chips too.' }, hi: '#hotbar' },
  { id: 'fort', kind: 'task', t: { de: 'Befestigungen', en: 'Emplacements' }, x: { de: 'Artillerie, MG-Nest und Panzerabwehr stehen fest auf dem Feld. Du setzt sie auf deine Hälfte, vor deine vorderste Einheit. Höchstens fünf, je Art zwei.', en: 'Artillery, MG nest and anti-tank stand fixed on the field. Place them on your half, behind your front-most unit. At most five, two of each kind.' }, hint: { de: 'Klicke „MG-Nest“ rechts, dann auf deine Hälfte. (Das Geld schenken wir dir.)', en: 'Click "MG nest" on the right, then on your half. (We give you the money.)' }, hi: '#fortbar', enter: (c) => MONEY(c, 260000), done: (c) => c.B()?.units.some((u) => u.team === c.ME() && u.card === 'mg') ?? false },
  { id: 'worker', kind: 'task', t: { de: 'Arbeiter', en: 'Workers' }, x: { de: 'Im Menü „Gebäude“ stellst du Arbeiter ein. Jeder bringt dir zusätzlich 500 $ pro Sekunde, wird aber mit jedem teurer.', en: 'In the "Buildings" menu you hire workers. Each one earns you $500 more per second, but gets more expensive every time.' }, hint: { de: 'Stelle einen Arbeiter ein.', en: 'Hire a worker.' }, hi: '#yardbar [data-build="worker"]', enter: (c) => MONEY(c, 60000), done: (c) => (c.B()?.workers[c.ME()] ?? 0) >= 1 },
  { id: 'oil', kind: 'task', t: { de: 'Öl', en: 'Oil' }, x: { de: 'Fahrzeuge und Hubschrauber verbrauchen Öl. Ein Ölbohrturm fördert es. Ohne Öl stehen Fahrzeuge still und Hubschrauber stürzen ab.', en: 'Vehicles and helicopters burn oil. An oil tower produces it. Without oil vehicles stand still and helicopters crash.' }, hint: { de: 'Baue den Ölbohrturm.', en: 'Build the oil tower.' }, hi: '#yardbar [data-build="oil"]', enter: (c) => MONEY(c, 200000), done: (c) => (c.B()?.oilLv[c.ME()] ?? 0) >= 1 },
  { id: 'oilbox', kind: 'info', t: { de: 'Öl-Anzeige und Verkauf', en: 'Oil display and selling' }, x: { de: 'Über deinem Geld siehst du Öl und Mikrochips, jeweils mit Vorrat und Zuwachs pro Sekunde. Überschüssiges Öl kannst du im Ölbohrturm-Fenster verkaufen: 2.500 $ je 100 Öl.', en: 'Above your money you see oil and microchips, each with its store and gain per second. Surplus oil can be sold in the oil tower window: $2,500 per 100 oil.' }, hi: '#oilbox' },
  { id: 'chip', kind: 'task', t: { de: 'Mikrochips', en: 'Microchips' }, x: { de: 'Fahrzeuge ab Stufe III kosten außer Geld auch Mikrochips (Mosquito, Kampfpanzer, Cobra, Mastodon). Chips macht die Chipfabrik, die du später mehrfach ausbauen kannst. Die Chips werden wie das Geld einmal beim Bestellen bezahlt.', en: 'Vehicles from tier III up cost microchips as well as money (Mosquito, Battle tank, Cobra, Mastodon). The chip factory makes them and can be upgraded several times. Chips are paid once when you order, like money.' }, hint: { de: 'Baue die Chipfabrik.', en: 'Build the chip factory.' }, hi: '#yardbar [data-build="chip"]', enter: (c) => MONEY(c, 200000), done: (c) => (c.B()?.chipLv[c.ME()] ?? 0) >= 1 },
  { id: 'tactic', kind: 'info', t: { de: 'Taktik: der Luftschlag', en: 'Tactics: the air strike' }, x: { de: 'Im Taktik-Menü stehen Schläge, die viel Geld kosten und danach warten müssen. Der Luftschlag wirft 40 Bomben auf eine Stelle deiner Wahl und trifft nur den Gegner (250.000 $, danach 60 Sekunden Pause). Dazu gibt es EMP, Gunship und Atombombe; Karte anfahren zeigt, was sie tun. Die Atombombe trifft auch deine eigenen Einheiten.', en: 'The tactics menu holds strikes that cost a lot and then need to recharge. The air strike drops 40 bombs on a spot of your choice and only hits the enemy ($250,000, then a 60 second pause). There are also EMP, Gunship and Nuke; hover a card to see what it does. The nuke also hits your own units.' }, hi: '#tacbar' },
  { id: 'fog', kind: 'info', t: { de: 'Der Nebel', en: 'The fog' }, x: { de: 'Die gegnerische Hälfte ist „klassifiziert“: Du siehst dort nur, was deine Einheiten sehen. Eine GNSS-Lizenz aus der Satellitenstation hebt den Nebel auf, kostet aber laufend Geld.', en: 'The enemy half is "classified": you only see what your units see. A GNSS licence from the satellite station lifts the fog but costs money all the time.' }, hi: (c) => c.world(RT.w / 2, 0, RT.w, RT.h) },
  { id: 'pause', kind: 'info', t: { de: 'Pause und Tempo', en: 'Pause and speed' }, x: { de: 'Mit P hältst du das Spiel an (gegen den Bot ohne Limit). Der Knopf oben rechts schaltet auf zweifaches und dreifaches Tempo.', en: 'P pauses the game (without limit against the bot). The button at the top right switches to double and triple speed.' }, hi: '#spd' },
  { id: 'fight', kind: 'task', t: { de: 'Der Gegner greift an', en: 'The enemy attacks' }, x: { de: 'Der Gegner schickt jetzt Wellen. Bestelle mehr Einheiten, setze Befestigungen davor und schalte mindestens drei Gegner aus.', en: 'The enemy now sends waves. Order more units, put emplacements in front and take out at least three enemies.' }, hint: { de: 'Schalte drei Gegner aus (Abschüsse zählen oben in der Statistik).', en: 'Take out three enemies.' }, hi: '#hotbar', done: (c) => (c.B() ? flatStats(c.B(), c.ME())['g.kills'] ?? 0 : 0) >= 3 },
  { id: 'win', kind: 'task', t: { de: 'Jetzt gewinnen', en: 'Now win' }, x: { de: 'Schick so viele Einheiten los, dass eine Bodeneinheit den Zielstreifen des Gegners erreicht. Bestelle ruhig viel: Je mehr du hast, desto eher kommt eine durch.', en: 'Send enough units that one ground unit reaches the enemy end strip. Order plenty: the more you have the sooner one gets through.' }, hint: { de: 'Bringe eine Bodeneinheit in den rechten Zielstreifen.', en: 'Get a ground unit into the right end strip.' }, hi: (c) => c.world(RT.w - RT.zone, 0, RT.w, RT.h), done: () => false, skip: false },
];

const TXT = {
  de: { next: 'Weiter', skip: 'Überspringen', quit: 'Tutorial beenden', step: 'Schritt', of: 'von', doNow: 'Jetzt du', won: 'Geschafft!', wonX: 'Du hast das Tutorial gewonnen. Jetzt kennst du alles, was du zum Spielen brauchst. Such dir einen Gegner oder spiel gegen einen Bot.', lost: 'Knapp daneben', lostX: 'Der Gegner war schneller. Versuch es gleich noch einmal: Der Gegner spielt jedes Mal gleich.', again: 'Nochmal', menu: 'Hauptmenü' },
  en: { next: 'Next', skip: 'Skip', quit: 'Quit tutorial', step: 'Step', of: 'of', doNow: 'Your turn', won: 'Well done!', wonX: 'You won the tutorial. Now you know everything you need to play. Find an opponent or play a bot.', lost: 'So close', lostX: 'The enemy was faster. Try again right away: the enemy plays the same way every time.', again: 'Again', menu: 'Main menu' },
};

/**
 * ctx: { B(), ME(), view(), lang(), send(m), pausedAt(), countdown(), give(n), world(x0,y0,x1,y1), unitRect(), spawnY(), selected(), onQuit(), onAgain() }
 */
export function createTutorial(ctx) {
  let i = -1, active = false, ended = false, enemyDone = new Set(), hi = null, box = null, raf = 0, entered = -1;
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d); return d; };
  const tx = () => TXT[ctx.lang() === 'de' ? 'de' : 'en'];
  const pick = (o) => o[ctx.lang() === 'de' ? 'de' : 'en'];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function rectOf(step) {
    if (!step?.hi) return null;
    try {
      if (typeof step.hi === 'function') return step.hi(ctx) || null;
      const e = document.querySelector(step.hi);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    } catch (e) { return null; }
  }

  function place() {
    raf = requestAnimationFrame(place);
    if (!active || !box) return;
    const step = STEPS[i];
    const r = step && !ended ? rectOf(step) : null;
    if (r && step.kind === 'info') hi.classList.add('dim'); else hi.classList.remove('dim');
    hi.hidden = !r;
    const vw = innerWidth, vh = innerHeight, pad = 6;
    if (r) {
      hi.style.left = r.left - pad + 'px'; hi.style.top = r.top - pad + 'px'; hi.style.width = r.width + 2 * pad + 'px'; hi.style.height = r.height + 2 * pad + 'px';
    }
    const bw = box.offsetWidth, bh = box.offsetHeight;
    let x = (vw - bw) / 2, y = (vh - bh) / 2;
    if (r) {
      const cx = r.left + r.width / 2;
      x = Math.max(10, Math.min(vw - bw - 10, cx - bw / 2));
      const below = r.top + r.height + 18, above = r.top - bh - 18;
      y = above >= 10 ? above : below + bh <= vh - 10 ? below : Math.max(10, Math.min(vh - bh - 10, r.top + 20));
      if (r.height > vh * 0.5 && r.width > vw * 0.5) y = 16; // a huge area: the box sits at the top
    }
    box.style.left = x + 'px'; box.style.top = y + 'px';
  }

  function render() {
    const step = STEPS[i], t = tx();
    if (!step) return;
    const info = step.kind === 'info';
    box.innerHTML = `<div class="tu-n">${t.step} ${i + 1} ${t.of} ${STEPS.length}${info ? '' : ` · ${t.doNow}`}</div><h2>${esc(pick(step.t))}</h2><p>${esc(pick(step.x))}</p>` +
      (step.hint ? `<p class="tu-h">${esc(pick(step.hint))}</p>` : '') +
      `<div class="tu-b">${info ? `<button type="button" class="tu-go" data-a="next">${t.next}</button>` : (step.skip === false ? '' : `<button type="button" data-a="skip">${t.skip}</button>`)}<button type="button" class="tu-q" data-a="quit">${t.quit}</button></div>`;
    box.className = `tu-box ${info ? 'info' : 'task'}`;
    if (info) box.querySelector('.tu-go')?.focus();
  }

  function enter(n) {
    i = n;
    const step = STEPS[i];
    if (!step) return;
    if (entered !== i) { entered = i; step.enter?.(ctx); }
    render();
    // info steps stop the game, task steps let it run
    if (step.kind === 'info' && !ctx.pausedAt()) ctx.send({ type: 'pause' });
    if (step.kind === 'task' && ctx.pausedAt()) ctx.send({ type: 'resume' });
  }

  function next() { if (i + 1 < STEPS.length) enter(i + 1); }

  const onClick = (e) => {
    const a = e.target.closest?.('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'next' || a === 'skip') next();
    else if (a === 'again') ctx.onAgain();
    else if (a === 'quit') ctx.onQuit();
  };
  const onKey = (e) => {
    if (!active || ended || e.target.tagName === 'INPUT') return;
    if (e.key === 'Enter' && STEPS[i]?.kind === 'info') { e.preventDefault(); next(); }
  };

  return {
    /** A tutorial match starts (also after "Nochmal"). */
    start() {
      this.stop();
      active = true; ended = false; enemyDone = new Set(); entered = -1; i = -1;
      hi = el('tu-hi'); hi.hidden = true;
      box = el('tu-box');
      box.addEventListener('click', onClick);
      addEventListener('keydown', onKey);
      raf = requestAnimationFrame(place);
    },
    stop() {
      active = false;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey);
      hi?.remove(); box?.remove(); hi = box = null;
    },
    get active() { return active; },
    /** Called a few times per second by game.js. */
    update() {
      if (!active || ended) return;
      if (i === -1) { if (ctx.countdown() === null && ctx.B()) enter(0); return; }
      const step = STEPS[i];
      if (step?.kind === 'task' && step.done(ctx)) next();
    },
    /** The orders of the fixed enemy that are due now. */
    enemy(b) { return enemyDue(b.tick, enemyDone); },
    /** The match is over: show the result instead of the statistics page. */
    finish(won) {
      if (!active) return;
      ended = true;
      const t = tx();
      hi.hidden = true;
      box.className = 'tu-box info end ' + (won ? 'won' : 'lost');
      box.innerHTML = `<h2>${won ? t.won : t.lost}</h2><p>${won ? t.wonX : t.lostX}</p><div class="tu-b"><button type="button" class="tu-go" data-a="again">${t.again}</button><button type="button" data-a="quit">${t.menu}</button></div>`;
      try { if (won) localStorage.setItem('wf_tut', '1'); } catch (e) {}
    },
  };
}
