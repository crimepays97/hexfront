// tutorial.js - Tutorial gegen einen festen, vorprogrammierten Gegner (Paket docs/packages/tutorial.md).
// Ein Spiel gegen die Bot-Stufe "tutorial": der Browser des Spielers spielt den Gegner aus dem Zeitplan ENEMY (immer derselbe Ablauf, kein Zufall).
// Die Schritte zeigen Hervorhebung und Pop-up. Info-Schritte pausieren das Spiel, Aufgaben-Schritte laufen weiter und gehen von selbst
// weiter, wenn die Bedingung erfuellt ist. Nur Deutsch und Englisch. Kein Netz hier: game.js reicht ueber ctx den Zugriff auf das Spiel.
import { RT } from './rt.js';
import { flatStats } from './match-stats.js';
import { ui2Reveal } from './ui2.js';

export const TUTORIAL_LEVEL = 'tutorial';

/** The enemy: orders at fixed match ticks (60 per second). Nothing random, so every tutorial plays the same. */
export const ENEMY = [
  { tick: 1500, a: { type: 'queue', key: 'ak', d: 1, n: 1 } }, // 25 s: one assault trooper every wave
  { tick: 3600, a: { type: 'worker' } },
  { tick: 4200, a: { type: 'build', key: 'oil' } },
  { tick: 6000, a: { type: 'queue', key: 'ak', d: 1, n: 1 } },
  { tick: 9000, a: { type: 'queue', key: 'ak', d: 1, n: 1 } },
  { tick: 12000, a: { type: 'queue', key: 'tec', d: 1, n: 1 } }, // 200 s: one technical (no microchips needed)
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

/** Points (from houses and breakthroughs) that finish the tutorial. */
export const WIN_POINTS = 200;
const card = (sel) => () => document.querySelector(`#hotbar .hb-open ${sel}`) ?? document.querySelector('#hotbar [data-tier="1"]');
const houses = (c) => c.B()?.hz?.n[c.ME()] ?? 0;
const town = (c) => c.world(RT.w * 0.37, 0, RT.w * 0.63, RT.h);

/** Steps. kind 'info': game paused, "Weiter". kind 'task': game runs, `done(ctx)` goes on, "Überspringen" is always there. hi: selector, or (ctx) -> rect. */
export const STEPS = [
  { id: 'welcome', kind: 'info', t: { de: 'Willkommen bei No Man\'s Table', en: 'Welcome to No Man\'s Table' }, x: { de: 'Du lernst jetzt Schritt für Schritt, wie das Spiel funktioniert, gegen einen Gegner, der immer gleich spielt. Das Spiel läuft in Echtzeit; während einer Erklärung hält es an.', en: 'You will learn how the game works step by step, against an opponent who always plays the same way. The game runs in real time; it stops while something is explained.' } },
  { id: 'goal', kind: 'info', t: { de: 'Das Ziel: Häuser und Punkte', en: 'The goal: houses and points' }, x: { de: 'In der Mitte liegt die Stadt. Wer ein Haus 3 Sekunden lang allein besetzt, nimmt es ein. Jedes gehaltene Haus bringt bei jedem Tick 1 Punkt. Wer zuerst 5.000 Punkte hat, gewinnt; nach 30 Minuten gewinnt der höhere Punktestand. Wer mehr Häuser hält, bekommt außerdem 10 % mehr Geld.', en: 'The town lies in the middle. A side that stands alone at a house for 3 seconds takes it. Every house you hold earns 1 point at each tick. The first to 5,000 points wins; after 30 minutes the higher score wins. The side holding more houses also gets 10 % more money.' }, hi: town },
  { id: 'through', kind: 'info', t: { de: 'Durchbruch', en: 'Breaking through' }, x: { de: 'Eine Bodeneinheit, die den Zielstreifen des Gegners erreicht, ist verbraucht und bringt je nach Stufe 10, 30, 60 oder 100 Punkte. Lufteinheiten dürfen nicht hinein.', en: 'A ground unit that reaches the enemy end strip is used up and scores 10, 30, 60 or 100 points by its tier. Air units cannot enter.' }, hi: (c) => c.world(RT.w - RT.zone, 0, RT.w, RT.h) },
  { id: 'factions', kind: 'info', t: { de: 'Fraktionen', en: 'Factions' }, x: { de: 'In einem echten Spiel wählst du vor dem Start deine Farbe und eine von fünf Fraktionen: Terra Firma (mehr HP, Sanitäts-LKW), La Familia (mehr Tempo, Hoodlum und Macheten-Biker), AURORA (halber Preis für Satellitenstation und Lizenz, Radar-LKW), Krasny Vektor (Start mit Ölbohrturm, Rekruten-Trupp) oder Nunca Voltar (zwei Arbeiter von Anfang an, Pionier). Spezialeinheiten haben eine goldene Karte. Im Tutorial spielst du ohne Fraktion.', en: 'In a real match you pick your colour and one of five factions before the start: Terra Firma (more HP, medic truck), the Drug Cartel (more speed, Hoodlum and guerrilla biker), AURORA (satellite station and licence at half price, radar truck), Krasny Vektor (starts with an oil tower, recruit squad) or Nunca Voltar (two workers from the start, pioneer). Special units have a gold card. In the tutorial you play without a faction.' } },
  { id: 'camera', kind: 'info', t: { de: 'Die Kamera', en: 'The camera' }, x: { de: 'Mit W A S D schiebst du die Ansicht, mit Q und E drehst du sie, mit dem Mausrad zoomst du. Mit gedrückter rechter Maustaste kippst und drehst du das Feld.', en: 'Move the view with W A S D, turn it with Q and E, zoom with the mouse wheel. Hold the right mouse button to tilt and turn the field.' } },
  { id: 'money', kind: 'info', t: { de: 'Geld', en: 'Money' }, x: { de: 'Alles kostet Geld. Du bekommst es laufend (1.500 $ pro Sekunde, dazu mehr durch Arbeiter und 10 % mehr, wenn du mehr Häuser hältst). Die Zahl darunter zeigt deine Einnahmen pro Sekunde.', en: 'Everything costs money. It comes in all the time ($1,500 per second, more with workers and 10 % more when you hold more houses). The figure below shows your income per second.' }, hi: '#console' },
  { id: 'tick', kind: 'info', t: { de: 'Der Ticker', en: 'The ticker' }, x: { de: 'Alle 20 Sekunden ist ein Tick, mit einem kurzen Signalton. Bei jedem Tick erscheinen alle bestellten Einheiten an deiner Kaserne und laufen von selbst los. Eine Einheit bleibt 140 Sekunden, dann verschwindet sie.', en: 'Every 20 seconds is one tick, with a short chime. At each tick all ordered units appear at your barracks and set off by themselves. A unit stays for 140 seconds, then it is gone.' }, hi: '#scTick' },
  { id: 'order', kind: 'task', t: { de: 'Einheiten bestellen', en: 'Order units' }, x: { de: 'Unten im Reiter „Einheiten“ stehen die Karten, nach Stufen geordnet. Die Karten bestellen Einheiten als Dauerbestellung: Der Preis wird einmal bezahlt, danach kommt die Einheit bei jedem Tick wieder.', en: 'Down in the “Units” tab the cards stand in rows by tier. The cards order units as a standing order: you pay the price once, then the unit comes again at every tick.' }, hint: { de: 'Klicke zweimal auf den Sturmsoldaten.', en: 'Click the Assault trooper twice.' }, hi: card('[data-card="ak"]'), done: (c) => (c.view().q.ak ?? 0) >= 2 },
  { id: 'order2', kind: 'info', t: { de: 'Mehr Bedienung', en: 'More controls' }, x: { de: 'Rechtsklick nimmt eine Einheit wieder aus der Bestellung (du bekommst 70 % des Preises zurück). Shift + Klick bestellt fünf auf einmal, die Taste 2 bestellt einen Sturmsoldaten. Die Bestellung hat 30 Plätze: Einheiten der Stufe I belegen 1, Stufe II 3, Stufe III 5, Stufe IV 10. Arbeiter belegen keinen (+0).', en: 'Right-click takes a unit out of the order (you get 70 % of the price back). Shift + click orders five at once, key 2 orders an assault trooper. The order has 30 places: tier I units take 1, tier II 3, tier III 5, tier IV 10. Workers take none (+0).' }, hi: '#hotbar' },
  { id: 'wait', kind: 'task', t: { de: 'Warten auf den Tick', en: 'Wait for the tick' }, x: { de: 'Beobachte die Leiste unter der Punkteanzeige. Gleich erscheinen deine Sturmsoldaten an der Kaserne.', en: 'Watch the bar under the score. Your assault troopers will appear at the barracks any moment.' }, hint: { de: 'Warte, bis deine ersten Einheiten erscheinen.', en: 'Wait until your first units appear.' }, hi: '#scTick', done: (c) => own(c).length > 0, skip: false },
  { id: 'select', kind: 'task', t: { de: 'Einheiten ansehen', en: 'Look at a unit' }, x: { de: 'Ein Klick auf eine Einheit zeigt ihre Reichweite, ihren Schaden, ihre Abschüsse und wie lange sie noch lebt.', en: 'Clicking a unit shows its range, damage, kills and how long it has left.' }, hint: { de: 'Klicke auf eine deiner Einheiten auf dem Feld.', en: 'Click one of your units on the field.' }, hi: (c) => c.unitRect(), done: (c) => c.selected() !== null },
  { id: 'arrow', kind: 'task', t: { de: 'Der Spawn-Pfeil', en: 'The spawn arrow' }, x: { de: 'An deinem Ende zeigt ein Pfeil, wo die nächste Welle herauskommt. Du kannst ihn mit der Maus ziehen oder einfach in deinen Zielstreifen klicken.', en: 'At your end an arrow shows where the next wave comes out. Drag it with the mouse or just click into your end strip.' }, hint: { de: 'Setze den Pfeil weiter nach oben oder unten.', en: 'Move the arrow up or down.' }, hi: (c) => c.world(0, c.spawnY() - RT.spawnHalf, 360, c.spawnY() + RT.spawnHalf), done: (c) => Math.abs((c.B()?.spawnY[c.ME()] ?? RT.h / 2) - RT.h / 2) > 60 },
  { id: 'house', kind: 'task', t: { de: 'Ein Haus einnehmen', en: 'Take a house' }, x: { de: 'Deine Männer laufen von selbst in die Stadt. Steht deine Seite 3 Sekunden allein an einem Haus, gehört es dir: Ein Ladekreis läuft, dann weht deine Flagge. Oben siehst du, wie viele Häuser wer hält.', en: 'Your men walk into town by themselves. When your side stands alone at a house for 3 seconds it is yours: a ring fills, then your flag flies. At the top you see how many houses each side holds.' }, hint: { de: 'Warte, bis du dein erstes Haus hältst. Das dauert etwa eine halbe Minute.', en: 'Wait until you hold your first house. It takes about half a minute.' }, hi: town, done: (c) => houses(c) >= 1 },
  { id: 'types', kind: 'info', t: { de: 'Jede Einheit hat ihre Aufgabe', en: 'Every unit has a job' }, x: { de: 'Fahre mit der Maus über eine Karte: Dort steht, was die Einheit kann. Der Grenadier schießt nur auf den Boden, die Javelin (Stufe II) auf Fahrzeuge, Stellungen und Hubschrauber. In Stufe III stehen Mosquito, Kampfpanzer und Cobra, in Stufe IV das Mastodon.', en: 'Hover a card to see what the unit can do. The Grenadier only shoots ground units, the Javelin (tier II) vehicles, emplacements and helicopters. Tier III holds Mosquito, Battle tank and Cobra, tier IV the Mastodon.' }, hi: '#hotbar' },
  { id: 'fort', kind: 'task', t: { de: 'Befestigungen', en: 'Emplacements' }, x: { de: 'Artillerie, MG-Nest, Panzerabwehr und Sammellager stehen fest auf dem Feld. Du setzt sie auf deine Hälfte, höchstens bis zu deiner vordersten Einheit. Höchstens fünf, je Art zwei. Abreißen bringt die Hälfte zurück.', en: 'Artillery, MG nest, anti-tank and rally camp stand fixed on the field. Place them on your half, no further than your front-most unit. At most five, two of each kind. Tearing one down returns half its price.' }, hint: { de: 'Klicke das MG-Nest bei den Befestigungen, dann auf deine Hälfte. (Das Geld schenken wir dir.)', en: 'Click the MG nest among the emplacements, then on your half. (We give you the money.)' }, hi: '#fortbar', enter: (c) => MONEY(c, 260000), done: (c) => c.B()?.units.some((u) => u.team === c.ME() && u.card === 'mg') ?? false },
  { id: 'worker', kind: 'task', t: { de: 'Arbeiter', en: 'Workers' }, x: { de: 'Der Arbeiter ist die erste Karte in der Reihe von Stufe I. Jeder bringt dir zusätzlich 400 $ pro Sekunde, wird aber mit jedem teurer.', en: 'The worker is the first card in the tier I row. Each one earns you $400 more per second, but gets more expensive every time.' }, hint: { de: 'Stelle einen Arbeiter ein.', en: 'Hire a worker.' }, hi: card('[data-build="worker"]'), enter: (c) => MONEY(c, 60000), done: (c) => (c.B()?.workers[c.ME()] ?? 0) >= 1 },
  { id: 'oil', kind: 'task', t: { de: 'Öl', en: 'Oil' }, x: { de: 'Fahrzeuge und Hubschrauber verbrauchen Öl. Ein Ölbohrturm fördert es. Ohne Öl stehen Fahrzeuge still und Hubschrauber stürzen ab.', en: 'Vehicles and helicopters burn oil. An oil tower produces it. Without oil vehicles stand still and helicopters crash.' }, hint: { de: 'Baue den Ölbohrturm bei den Gebäuden.', en: 'Build the oil tower among the buildings.' }, hi: '#yardbar [data-build="oil"]', enter: (c) => MONEY(c, 260000), done: (c) => (c.B()?.oilLv[c.ME()] ?? 0) >= 1 },
  { id: 'oilbox', kind: 'info', t: { de: 'Öl-Anzeige und Verkauf', en: 'Oil display and selling' }, x: { de: 'Bei deinem Geld siehst du Öl und Mikrochips, jeweils mit Vorrat und Zuwachs pro Sekunde. Überschüssiges Öl kannst du im Ölbohrturm-Fenster verkaufen: 2.500 $ je 100 Öl.', en: 'Next to your money you see oil and microchips, each with its store and gain per second. Surplus oil can be sold in the oil tower window: $2,500 per 100 oil.' }, hi: '#oilbox' },
  { id: 'chip', kind: 'task', t: { de: 'Mikrochips', en: 'Microchips' }, x: { de: 'Javelin, Mosquito, Kampfpanzer, Cobra und Mastodon kosten außer Geld auch Mikrochips. Die Chips macht die Chipfabrik, die du mehrfach ausbauen kannst. Sie werden wie das Geld einmal beim Bestellen bezahlt.', en: 'Javelin, Mosquito, Battle tank, Cobra and Mastodon cost microchips as well as money. The chip factory makes them and can be upgraded several times. Chips are paid once when you order, like money.' }, hint: { de: 'Baue die Chipfabrik.', en: 'Build the chip factory.' }, hi: '#yardbar [data-build="chip"]', enter: (c) => MONEY(c, 200000), done: (c) => (c.B()?.chipLv[c.ME()] ?? 0) >= 1 },
  { id: 'research', kind: 'info', t: { de: 'Forschung und Satellit', en: 'Research and satellite' }, x: { de: 'Im Forschungsbaum des Hauptgebäudes (Klick darauf) kaufst du dauerhafte Verbesserungen, zum Beispiel mehr HP für Infanterie; Panzer- und Luft-Forschungen brauchen Fahrzeugfabrik bzw. Flugplatz. Eine Forschung dauert 20 Sekunden; der Balken über dem Einheitenmenü zeigt den Stand. Die Satellitenstation verkauft die GNSS-Lizenz.', en: 'The research tree of the head quarters (click it) sells lasting upgrades, such as more health for infantry; armour and air research need the vehicle factory or the airfield. A research takes 20 seconds; the bar over the unit menu shows how far it is. The satellite station sells the GNSS licence.' }, hi: '#yardbar' },
  { id: 'tactic', kind: 'info', t: { de: 'Taktik', en: 'Tactics' }, x: { de: 'Im Taktik-Menü stehen Schläge, die viel kosten und danach warten müssen: Luftschlag (150.000 $), EMP (100.000 $), Atombombe (1 Mio $) und Gunship (1,5 Mio $). Das Gunship wird mit jedem Einsatz 50 % teurer. Die Atombombe haben nur Terra Firma und Krasny Vektor: Sie braucht ein Raketensilo (500.000 $), geht einmal je Spiel und trifft auch deine eigenen Einheiten.', en: 'The tactics menu holds strikes that cost a lot and then need to recharge: air strike ($250,000), EMP ($250,000), nuke ($1m) and gunship ($1.5m). The gunship gets 50 % dearer with every use. Only Terra Firma and Krasny Vektor have the nuke: it needs a missile silo ($500,000), works once per match and also hits your own units.' }, hi: '#tacbar' },
  { id: 'fog', kind: 'info', t: { de: 'Der Nebel', en: 'The fog' }, x: { de: 'Die gegnerische Seite ist „klassifiziert“: Du siehst dort nur, was deine Einheiten sehen, und Häuser versperren die Sicht. Eine GNSS-Lizenz hebt den Nebel auf, kostet aber laufend Geld.', en: 'The enemy side is "classified": you only see what your units see, and houses block the view. A GNSS licence lifts the fog but costs money all the time.' }, hi: (c) => c.world(RT.w / 2, 0, RT.w, RT.h) },
  { id: 'pause', kind: 'info', t: { de: 'Pause und Tempo', en: 'Pause and speed' }, x: { de: 'Mit P hältst du das Spiel an (gegen den Bot ohne Limit). Der Knopf oben rechts schaltet auf zweifaches und dreifaches Tempo.', en: 'P pauses the game (without limit against the bot). The button at the top right switches to double and triple speed.' }, hi: '#spd' },
  { id: 'fight', kind: 'task', t: { de: 'Der Gegner greift an', en: 'The enemy attacks' }, x: { de: 'Der Gegner schickt Wellen. Bestelle mehr Einheiten, setze Befestigungen davor und schalte mindestens drei Gegner aus.', en: 'The enemy sends waves. Order more units, put emplacements in front and take out at least three enemies.' }, hint: { de: 'Schalte drei Gegner aus.', en: 'Take out three enemies.' }, hi: '#hotbar', done: (c) => (c.B() ? flatStats(c.B(), c.ME())['g.kills'] ?? 0 : 0) >= 3 },
  { id: 'win', kind: 'task', t: { de: 'Jetzt die Stadt erobern', en: 'Now take the town' }, x: { de: `Schick viele Einheiten in die Stadt und halte so viele Häuser wie möglich. Bei ${WIN_POINTS} Punkten ist das Tutorial geschafft.`, en: `Send many units into town and hold as many houses as you can. At ${WIN_POINTS} points the tutorial is complete.` }, hint: { de: `Sammle ${WIN_POINTS} Punkte.`, en: `Collect ${WIN_POINTS} points.` }, hi: '#scorebox', done: (c) => (c.B()?.town[c.ME()] ?? 0) >= WIN_POINTS, skip: false },
];

const TXT = {
  de: { next: 'Weiter', skip: 'Überspringen', quit: 'Tutorial beenden', step: 'Schritt', of: 'von', doNow: 'Jetzt du', won: 'Geschafft!', wonX: 'Du hast das Tutorial abgeschlossen. Jetzt kennst du alles, was du zum Spielen brauchst. Such dir einen Gegner oder spiel gegen einen Bot.', lost: 'Knapp daneben', lostX: 'Der Gegner war schneller. Versuch es gleich noch einmal: Der Gegner spielt jedes Mal gleich.', again: 'Nochmal', menu: 'Hauptmenü' },
  en: { next: 'Next', skip: 'Skip', quit: 'Quit tutorial', step: 'Step', of: 'of', doNow: 'Your turn', won: 'Well done!', wonX: 'You completed the tutorial. Now you know everything you need to play. Find an opponent or play a bot.', lost: 'So close', lostX: 'The enemy was faster. Try again right away: the enemy plays the same way every time.', again: 'Again', menu: 'Main menu' },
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
      let r = e.getBoundingClientRect(); if (!r.width && ui2Reveal(e)) r = e.getBoundingClientRect(); // new order: the menu of a closed tab is opened for the highlight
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
    render();
    // info steps stop the game, task steps let it run
    if (step.kind === 'info' && !ctx.pausedAt()) ctx.send({ type: 'pause' });
    if (step.kind === 'task' && ctx.pausedAt()) ctx.send({ type: 'resume' });
    if (entered !== i) { entered = i; step.enter?.(ctx); } // after the resume: money cannot be given to a paused match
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
      if (step?.kind !== 'task' || !step.done(ctx)) return;
      if (i + 1 < STEPS.length) return next();
      if (!ctx.pausedAt()) ctx.send({ type: 'pause' }); // the last task is done: the tutorial is over, the match need not be played out
      this.finish(true);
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
