// tutorial.js - Tutorial der Classic-Partie (Drehbuch docs/packages/tutorial-classic.md, Paket docs/packages/oberflaeche-texte-tutorial.md).
// Ein Spiel gegen die Bot-Stufe "tutorial" mit den Classic-Regeln (b.alt): der Browser des Spielers spielt den Gegner aus dem Zeitplan ENEMY (immer derselbe Ablauf, kein Zufall).
// Die Schritte zeigen Hervorhebung und Pop-up. Info-Schritte pausieren das Spiel, Aufgaben-Schritte laufen weiter und gehen von selbst
// weiter, wenn die Bedingung erfuellt ist. Nur Deutsch und Englisch, Zahlen kommen aus den Spielwerten. Kein Netz hier: game.js reicht ueber ctx den Zugriff auf das Spiel.
import { RT, workerPrice } from './rt.js';
import { ALT_PRICE, tierOf, unitPrice, placesOf } from './rt-cards.js';
import { SQUAD, ALT_RES } from './squad.js';
import { HOUSE } from './houses.js';
import { KO } from './ko.js';
import { XP } from './xp.js';
import { POST } from './outpost.js';
import { BOON, PLAZA } from './plaza.js';
import { SPW } from './spawn-truck.js';
import { PROBE } from './probe.js';
import { botCard } from './situation.js';
import { cityBox } from './city.js';
import { ui2Reveal } from './ui2.js';

export const TUTORIAL_LEVEL = 'tutorial';
/** The last step: at least this many houses at once, and this many more than at its beginning (goals of the tutorial, not values of the game). */
export const WIN_HOUSES = 5;
const WIN_MORE = 5;
/** A task stays on the screen at least this long before it can go on by itself, so that it is never skipped unseen. */
const SHOWN = 3000;

/** The enemy: orders at fixed match ticks (60 per second). Nothing random, so every tutorial plays the same. No standing order in Classic: he deploys. */
export const ENEMY = [
  { tick: 1500, a: { type: 'deploy', units: { ak: 2 } } }, // 0:25
  { tick: 4200, a: { type: 'deploy', units: { ak: 3 } } }, // 1:10
  { tick: 7200, a: { type: 'deploy', units: { gl: 2, ak: 2 } } }, // 2:00
  { tick: 10800, a: { type: 'deploy', units: { ak: 4 } } }, // 3:00
  { tick: 14400, a: { type: 'deploy', units: { ak: 4, gl: 1 } } }, // 4:00
];

/** Orders of the enemy that are due at this tick and have not been given yet (`done`: Set of indices, kept by the caller). */
export function enemyDue(tick, done) {
  const out = [];
  ENEMY.forEach((e, i) => { if (tick >= e.tick && !done.has(i)) { done.add(i); out.push(e.a); } });
  return out;
}

const akPrice = () => unitPrice('ak', 'aegis', ALT_RES);
/** The numbers of the texts ({name} in STEPS), from the constants of the game. */
export function numbers() {
  return {
    goal: HOUSE.targetAlt, mins: RT.timeLimit / 3600, pts: HOUSE.pts * HOUSE.every, every: HOUSE.every, secs: HOUSE.secs, boon: BOON.secs, through: HOUSE.through.slice(1).join(', '), ko: KO.secs,
    start: RT.altStart, income: RT.altIncome.aegis, bonus: Math.round(RT.bonus * 100), ak: akPrice(), queue: SQUAD.queue, cap: SQUAD.cap,
    p1: placesOf('ak', true), p2: placeOfTier(2), p3: placeOfTier(3), p4: placeOfTier(4), tier2: XP.tier[2], tier3: XP.tier[3], tier4: XP.tier[4],
    w1: RT.altWorkerCost, wpay: RT.altWorkerPay.aegis, wstep: Math.round((RT.workerStep - 1) * 1000) / 10, wmax: RT.maxWorkers,
    oil: RT.altOilCost.all[0], chip: RT.chipCost[0], sat: RT.altBuildCost.sat, gnss: RT.gnssCost, mg: ALT_PRICE.mg, forts: RT.maxForts, kind: RT.maxPerFort,
    strike: ALT_PRICE.strike, emp: ALT_PRICE.emp, cool: RT.strikeCool / 60, post: POST.secs, mast: POST.mastSecs, poil: POST.oil, plaza: PLAZA.secs,
    spwN: SPW.places, spwT: SPW.every / 60, crate: PROBE.drop.first, next: PROBE.drop.every, house: WIN_HOUSES,
  };
}
/** Deployment points of a unit of this tier (through a card of that tier). */
function placeOfTier(tier) { return placesOf({ 2: 'jav', 3: 'kol', 4: 'mas' }[tier], true); }

/** A text with its numbers, written as the language writes them. */
export function fill(text, lang, own) {
  const n = { ...numbers(), ...own }, loc = lang === 'de' ? 'de-DE' : 'en-US';
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in n ? (typeof n[k] === 'number' ? n[k].toLocaleString(loc) : n[k]) : m));
}

const mine = (c, f) => c.B()?.units.filter((u) => u.team === c.ME() && !u.dead && !u.home && f(u)) ?? [];
/** Own units bought as cards, without the emplacements (the nests at the start are 'mgx'). */
const army = (c) => mine(c, (u) => u.card && u.card !== 'mgx' && u.card !== 'mg' && u.card !== 'pak' && u.card !== 'mor' && u.card !== 'camp' && u.card !== 'wire');
const houses = (c) => c.B()?.hz?.n[c.ME()] ?? 0;
/** A task that needs men in the field gives the money for a few, if there are none. */
const men = (n) => (c) => (army(c).length ? 0 : n * akPrice());

/** The rect of an element that can be seen; the menu of a closed tab is opened for the highlight. */
function visible(selector) {
  const e = document.querySelector(selector);
  if (!e) return null;
  let r = e.getBoundingClientRect(); if (!r.width && ui2Reveal(e)) r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? r : null;
}
/** A card or button, else (hidden, not there yet) the panel around it. */
const sel = (s, fallback) => () => visible(s) ?? visible(fallback);
const town = (c) => { const b = c.B(); if (!b?.city?.length) return null; const t = cityBox(b.city); return c.world(t.x0, 0, t.x1, b.ch); };
const spawnLine = (c) => {
  const l = c.line?.(); if (c.lineRect) return c.lineRect();
  return l && c.lineX ? c.world(c.lineX() - 100, l[0], c.lineX() + 100, l[1]) : null;
};
const postsArea = (c) => {
  const b = c.B(), p = [...(b?.posts ?? []), ...(b?.plaza ? [{ x: b.plaza.x0 ?? b.plaza.x, y: b.plaza.y0 ?? b.plaza.y }, { x: b.plaza.x1 ?? b.plaza.x, y: b.plaza.y1 ?? b.plaza.y }] : [])].filter((q) => Number.isFinite(q.x) && Number.isFinite(q.y));
  if (!p.length) return null;
  const xs = p.map((q) => q.x), ys = p.map((q) => q.y);
  const r = c.world(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
  return r && { left: r.left, top: r.top - 36, width: r.width, height: r.height + 36 }; // the signs stand above the ground
};

/** Steps. kind 'info': game paused, "Weiter". kind 'task': game runs, `done(ctx, base)` goes on, "Überspringen" is there unless skip:false. hi: selector, or (ctx) -> rect.
 *  base(ctx): what the step compares with, taken when it begins. need(ctx): money the task takes; missing money is given.
 *  already(ctx): the task is done before it begins; the step is then shown like an info step, with the hint `had`. vars(base): numbers of its texts. */
export const STEPS = [
  { id: 'welcome', kind: 'info', t: { de: 'Willkommen in Classic', en: 'Welcome to Classic' }, x: { de: 'Willkommen in Classic: Hier lernst du die Regeln und Handgriffe, gegen einen Gegner, der immer gleich spielt. Während einer Erklärung hält das Spiel an.', en: 'Welcome to Classic: you learn the rules and moves against an opponent who always plays the same way. The game stops while something is explained.' } },
  { id: 'goal', kind: 'info', t: { de: 'Das Ziel', en: 'The goal' }, x: { de: 'Ziel: {goal} Punkte. Jedes gehaltene Haus bringt alle {every} s {pts} Punkt, eine Bodeneinheit am gegnerischen Ende {through} je nach Tier. Nach {mins} min gewinnt der höhere Stand. Alle Häuser {ko} s lang: K.O.', en: 'Goal: {goal} points. Each house you hold earns {pts} point every {every} s; a ground unit reaching the enemy end earns {through} by tier. After {mins} min the higher score wins. Hold all houses for {ko} s: K.O.' }, hi: town },
  { id: 'camera', kind: 'task', t: { de: 'Die Kamera', en: 'The camera' }, x: { de: 'Bring die Stadt ins Bild: W A S D schieben, Mausrad zoomen.', en: 'Bring the town into view: W A S D to move, mouse wheel to zoom.' }, hint: { de: 'Verschiebe oder zoome die Ansicht.', en: 'Move or zoom the view.' }, hi: (c) => c.world(c.B().w * 0.35, c.B().ch * 0.3, c.B().w * 0.65, c.B().ch * 0.7), base: (c) => c.camera?.(), done: (c, a) => { const n = c.camera?.(); return !!(a && n) && (Math.abs(n.px - a.px) + Math.abs(n.py - a.py) > 1.5 || Math.abs(n.zoom / a.zoom - 1) > 0.1 || Math.abs(n.yaw - a.yaw) > 0.15); } },
  { id: 'money', kind: 'info', t: { de: 'Geld', en: 'Money' }, x: { de: 'Du startest mit {start} $ und bekommst {income} $ je Sekunde. Wer mehr Häuser hält, bekommt {bonus} % mehr. Jede Einheit bezahlst du einzeln, sie erscheint einmal und bleibt, bis sie fällt.', en: 'You start with ${start} and get ${income} per second. Holding more houses pays {bonus} % more. You pay for each unit once; it appears once and stays until it falls.' }, hi: '#console' },
  { id: 'queue', kind: 'task', t: { de: 'Die Warteschlange', en: 'The queue' }, x: { de: 'Klicke eine Karte, um Einheiten in die Warteschlange zu legen ({ak} $ je Sturmsoldat). Rechtsklick nimmt eine weg, Shift legt fünf. Bezahlt wird erst beim Spawnen.', en: 'Click a card to put units into the queue (${ak} per Assault trooper). Right click removes one, Shift adds five. You pay only when they spawn.' }, hint: { de: 'Lege zwei Sturmsoldaten in die Warteschlange.', en: 'Queue two Assault troopers.' }, hi: sel('#hotbar [data-card="ak"]', '#hotbar'), need: men(2), done: (c) => (c.squad?.().ak ?? 0) >= 2 || army(c).length >= 2 },
  { id: 'spawn', kind: 'task', t: { de: 'Spawnen', en: 'Spawn' }, x: { de: 'Der gelbe Spawn-Knopf, die Leertaste oder Enter schickt die Warteschlange aufs Feld. Höchstens {queue} Punkte passen hinein, {cap} Punkte dürfen leben (Tier I: {p1}, II: {p2}, III: {p3}, IV: {p4}).', en: 'The yellow spawn button, the space bar or Enter sends the queue into the field. It holds at most {queue} points; {cap} points may live (tier I: {p1}, II: {p2}, III: {p3}, IV: {p4}).' }, hint: { de: 'Drücke Spawn.', en: 'Press Spawn.' }, hi: sel('#spawnbtn', '#hotbar'), need: men(2), done: (c) => army(c).length >= 2 },
  { id: 'line', kind: 'task', t: { de: 'Die Spawn-Linie', en: 'The spawn line' }, x: { de: 'Deine Spawn-Linie bestimmt, wo Einheiten erscheinen und wie breit. Zieh sie an der Mitte oder an den Enden, oder klick in deinen Randstreifen. Mit dem Mausrad über der Linie wird sie breiter oder schmaler.', en: 'Your spawn line decides where units appear and how wide. Drag it by its middle or ends, or click into your end strip. The mouse wheel over the line makes it wider or narrower.' }, hint: { de: 'Verschiebe die Linie oder ändere ihre Breite.', en: 'Move the line or change its width.' }, hi: spawnLine, base: (c) => c.line?.(), done: (c, a) => { const n = c.line?.(); return !!(a && n) && (Math.abs(n[0] - a[0]) > 60 || Math.abs(n[1] - a[1]) > 60); } },
  { id: 'select', kind: 'task', t: { de: 'Auswählen', en: 'Select' }, x: { de: 'Wähle Einheiten aus: Zieh mit links einen Rahmen oder drücke Strg + A für alle. Ein Klick auf eine Einheit zeigt ihre Werte.', en: 'Select units: drag a box with the left button or press Ctrl + A for all. Clicking a unit shows its numbers.' }, hint: { de: 'Markiere deine Männer.', en: 'Select your men.' }, hi: (c) => c.unitRect(), need: men(3), done: (c) => (c.selection?.().size ?? 0) > 0 },
  { id: 'conquer', kind: 'task', t: { de: 'Strategien', en: 'Strategies' }, x: { de: `Strategien sagen deinen Einheiten, wie sie kämpfen (Tasten 1 bis 7). 5 „Erobern“: Ziel mit gelbem Pfeil wählen (Krankenhaus, Basar, Tankstelle${RT.fog ? ', Funkmast' : ''} oder Kiste), die Auswahl geht hin und nimmt es ein. Auch 4 Halten und 7 Rückzug sind nützlich.`, en: `Strategies tell your units how to fight (keys 1 to 7). 5 “Conquer”: pick a goal with a yellow arrow (hospital, bazaar, filling station${RT.fog ? ', radio mast' : ''} or crate), the selection goes there and takes it. 4 Hold and 7 Retreat are useful too.` }, hint: { de: 'Drücke 5 und klicke ein Ziel mit gelbem Pfeil (z. B. eine Tankstelle).', en: 'Press 5 and click a goal with a yellow arrow (for example a filling station).' }, hi: '#tmbar', need: men(3), done: (c) => army(c).some((u) => u.tac === 5) || !!c.B()?.tacTo?.[c.ME()] },
  { id: 'house', kind: 'task', t: { de: 'Ein Haus einnehmen', en: 'Take a house' }, x: { de: 'Steht deine Seite {secs} s allein an einem Haus, gehört es dir: Ringe füllen sich, deine Flagge weht. Krankenhaus und Basar brauchen {boon} s. Jedes Haus zählt für Punkte.', en: 'When your side stands alone at a house for {secs} s it is yours: a ring fills and your flag flies. The hospital and the bazaar take {boon} s. Every house counts for points.' }, hint: { de: 'Nimm dein erstes Haus ein. Schick notfalls mehr Männer.', en: 'Take your first house. Send more men if needed.' }, hi: town, need: men(3), already: (c) => houses(c) >= 1, had: { de: 'Dein erstes Haus hältst du schon.', en: 'You already hold your first house.' }, done: (c) => houses(c) >= 1 },
  { id: 'tier', kind: 'task', t: { de: 'Neue Tiers', en: 'New tiers' }, x: { de: 'Am Anfang ist nur Tier I offen. Tier II, III und IV schaltest du nacheinander für Geld frei ({tier2} / {tier3} / {tier4} $). Dann gibt es Scharfschützen, Panzer und mehr.', en: 'At first only tier I is open. Unlock tiers II, III and IV one after the other with money (${tier2} / ${tier3} / ${tier4}). Then come snipers, tanks and more.' }, hint: { de: 'Schalte Tier II frei. (Das Geld schenken wir dir.)', en: 'Unlock tier II. (We give you the money.)' }, hi: sel('#hotbar [data-tierup]', '#hotbar'), need: () => XP.tier[2], done: (c) => tierOf(c.B()?.research?.[c.ME()]) >= 2 },
  { id: 'commander', kind: 'info', t: { de: 'Commander', en: 'Commander' }, x: { de: 'Zerstörte Gegner, eigene Verluste und Häuser füllen deinen Commander-Balken. Jede Stufe gibt einen Punkt: Er hebt einen Einheitentyp auf Stufe II, später III (mehr Leben, Schaden, Tempo).', en: 'Destroyed enemies, your own losses and houses fill your commander bar. Each level gives a point: it lifts one unit type to level II, later III (more health, damage and speed).' }, hi: sel('#scCmd .cm-b.me', '#scCmd') },
  { id: 'worker', kind: 'task', t: { de: 'Arbeiter', en: 'Workers' }, x: { de: 'Ein Arbeiter kostet {w1} $ und bringt {wpay} $ mehr je Sekunde. Jeder weitere ist {wstep} % teurer, höchstens {wmax}. Rechtsklick verkauft ihn.', en: 'A worker costs ${w1} and earns ${wpay} more per second. Each further one costs {wstep} % more, at most {wmax}. Right click sells him.' }, hint: { de: 'Stelle einen Arbeiter ein.', en: 'Hire a worker.' }, hi: sel('#hotbar [data-build="worker"]', '#hotbar'), need: (c) => workerPrice((c.B()?.workers[c.ME()] ?? 0), 'aegis', true), done: (c) => (c.B()?.workers[c.ME()] ?? 0) >= 1 },
  { id: 'oil', kind: 'task', t: { de: 'Öl', en: 'Oil' }, x: { de: 'Fahrzeuge und Hubschrauber verbrauchen Öl; ohne Öl stehen sie, Hubschrauber stürzen ab. Der Ölbohrturm ({oil} $) fördert es. Überschuss verkaufst du im Bohrturm-Fenster.', en: 'Vehicles and helicopters burn oil; without it they stand still and helicopters crash. The oil tower (${oil}) produces it. Sell surplus in the oil tower window.' }, hint: { de: 'Baue den Ölbohrturm.', en: 'Build the oil tower.' }, hi: sel('#yardbar [data-build="oil"]', '#yardbar'), need: () => RT.altOilCost.all[0], done: (c) => (c.B()?.oilLv[c.ME()] ?? 0) >= 1 },
  { id: 'buildings', kind: 'info', t: { de: 'Weitere Gebäude', en: 'More buildings' }, x: { de: 'Die Chipfabrik ({chip} $) macht Mikrochips für Panzer und Javelin. Das Hauptgebäude öffnet die Forschung.' + (RT.fog ? ' Die Satellitenstation ({sat} $) verkauft die GNSS-Lizenz gegen den Nebel ({gnss} $/s).' : ''), en: 'The chip factory (${chip}) makes microchips for tanks and Javelin. The head quarters opens research.' + (RT.fog ? ' The satellite station (${sat}) sells the GNSS licence against the fog (${gnss}/s).' : '') }, hi: '#yardbar' },
  { id: 'fort', kind: 'task', t: { de: 'Befestigungen', en: 'Emplacements' }, x: { de: 'Befestigungen stehen fest im Feld, zwischen deinem Ende und deiner vordersten Bodeneinheit. Höchstens {forts}, je Art {kind}. Sandsäcke zählen extra. MG-Nest: {mg} $.', en: 'Emplacements stand fixed on the field, between your end and your foremost ground unit. At most {forts}, {kind} of each kind; sandbags count separately. MG nest: ${mg}.' }, hint: { de: 'Wähle das MG-Nest und klicke auf deine Hälfte. Du brauchst Männer im Feld.', en: 'Pick the MG nest and click on your half. You need men in the field.' }, hi: sel('#fortbar [data-card="mg"]', '#fortbar'), need: (c) => ALT_PRICE.mg + men(3)(c), done: (c) => mine(c, (u) => u.card === 'mg').length > 0 },
  { id: 'strike', kind: 'task', t: { de: 'Taktikschläge', en: 'Tactical strikes' }, x: { de: 'Taktikschläge treffen auf Befehl ein Gebiet: Luftschlag {strike} $, EMP {emp} $. Danach {cool} s Pause. Karte anklicken, dann das Ziel.', en: 'Tactical strikes hit an area on your command: air strike ${strike}, EMP ${emp}. Then {cool} s to reload. Click the card, then the target.' }, hint: { de: 'Rufe einen Luftschlag auf die Gegner.', en: 'Call an air strike on the enemy.' }, hi: sel('#tacbar [data-card="strike"]', '#tacbar'), need: () => ALT_PRICE.strike, done: (c) => (c.B()?.st?.placed?.[c.ME()]?.strike ?? 0) >= 1 },
  { id: 'posts', kind: 'info', t: { de: 'Außenposten', en: 'Outposts' }, x: { de: 'Tankstelle ({poil} Öl/s)' + (RT.fog ? ' und Funkmast (deckt im Umkreis auf)' : '') + ' gehören, wer allein dort steht: {post} s' + (RT.fog ? ' (Funkmast {mast} s). Wer den Großen Funkturm in der Mitte 120 s hält, sieht die ganze Karte' : '') + '. Der Spawn-LKW ist ein zweiter Spawn-Punkt.', en: 'Filling station ({poil} oil/s)' + (RT.fog ? ' and radio mast (uncovers round it)' : '') + ' go to whoever stands there alone: {post} s' + (RT.fog ? ' (radio mast {mast} s). Hold the great radio tower in the middle for 120 s and you see the whole map' : '') + '. The spawn truck adds a second spawn point.' }, hi: postsArea },
  { id: 'events', kind: 'info', t: { de: 'Ereignisse', en: 'Events' }, x: { de: 'Manchmal kommen Lagekarten: Das Spiel steht, du wählst eine. Ab Minute {crate} fallen Kisten, dann alle {next} min. P hält an, der Knopf oben ändert das Tempo.', en: 'Situation cards appear now and then: the game stops and you pick one. From minute {crate} crates drop, then every {next} min. P pauses, the button above changes speed.' }, hi: '#spd' },
  { id: 'win', kind: 'task', t: { de: 'Jetzt alles zusammen', en: 'Now put it together' }, x: { de: 'Jetzt alles zusammen: Spawne Trupps, nutze Befestigungen und Strategien, halte {house} Häuser zugleich. Dann ist das Tutorial geschafft.', en: 'Now put it together: spawn squads, use emplacements and strategies and hold {house} houses at once. Then the tutorial is complete.' }, hint: { de: 'Halte {house} Häuser.', en: 'Hold {house} houses.' }, hi: '#scorebox', aside: true, need: men(5), base: (c) => Math.min(c.B()?.hz?.ids?.length || Infinity, Math.max(WIN_HOUSES, houses(c) + WIN_MORE)), vars: (goal) => (goal ? { house: goal } : undefined), done: (c, goal) => !!goal && houses(c) >= goal, skip: false },
];

const TXT = {
  de: { next: 'Weiter', skip: 'Überspringen', quit: 'Tutorial beenden', step: 'Schritt', of: 'von', doNow: 'Jetzt du', won: 'Geschafft!', wonX: 'Du hast das Tutorial abgeschlossen. Such dir einen Gegner oder spiel gegen einen Bot.', lost: 'Knapp daneben', lostX: 'Der Gegner war schneller. Versuch es gleich noch einmal: Der Gegner spielt jedes Mal gleich.', again: 'Nochmal', menu: 'Hauptmenü' },
  en: { next: 'Next', skip: 'Skip', quit: 'Quit tutorial', step: 'Step', of: 'of', doNow: 'Your turn', won: 'Well done!', wonX: 'You completed the tutorial. Find an opponent or play a bot.', lost: 'So close', lostX: 'The enemy was faster. Try again right away: the enemy plays the same way every time.', again: 'Again', menu: 'Main menu' },
};

/** Money on top of the price of a task, so that a second try does not stall; a gift takes a moment to arrive, so it is not repeated at once. */
const SPARE = 20000, GIFT_WAIT = 3000;

/**
 * ctx: { B(), ME(), view(), lang(), send(m), pausedAt(), countdown(), give(n), world(x0,y0,x1,y1), unitRect(), squad(), line(), lineX(), lineRect(), selection(), camera(), onQuit(), onAgain() }
 */
export function createTutorial(ctx) {
  let i = -1, active = false, ended = false, enemyDone = new Set(), hi = null, box = null, raf = 0, base, kind = 'info', since = 0, gifted = 0, picked = 0;
  const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; document.body.appendChild(d); return d; };
  const lang = () => (ctx.lang() === 'de' ? 'de' : 'en');
  const tx = () => TXT[lang()];
  const pick = (o) => fill(o[lang()], lang(), STEPS[i]?.vars?.(base));
  /** While the game stands still for an explanation, its own pause window stays away (tutorial.css). */
  const explaining = (on) => document.body.classList.toggle('tu-info', on);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** The match stands still while the situation cards are chosen: the tutorial steps aside. */
  const away = () => { const b = ctx.B(); return !!(b?.hold || b?.sit?.open); };

  function rectOf(step) {
    if (!step?.hi) return null;
    try {
      if (typeof step.hi === 'function') return step.hi(ctx) || null;
      return visible(step.hi);
    } catch (e) { return null; }
  }

  function place() {
    raf = requestAnimationFrame(place);
    if (!active || !box) return;
    const step = STEPS[i], aside = !ended && away();
    box.style.visibility = aside ? 'hidden' : '';
    const r = step && !ended && !aside ? rectOf(step) : null;
    if (r && kind === 'info') hi.classList.add('dim'); else hi.classList.remove('dim');
    hi.hidden = !r;
    const vw = innerWidth, vh = innerHeight, pad = 6;
    if (r) {
      hi.style.left = r.left - pad + 'px'; hi.style.top = r.top - pad + 'px'; hi.style.width = r.width + 2 * pad + 'px'; hi.style.height = r.height + 2 * pad + 'px';
    }
    const z = +getComputedStyle(box).zoom || 1, bw = box.offsetWidth * z, bh = box.offsetHeight * z;
    let x = (vw - bw) / 2, y = (vh - bh) / 2;
    if (r) {
      const cx = r.left + r.width / 2;
      x = Math.max(10, Math.min(vw - bw - 10, cx - bw / 2));
      const below = r.top + r.height + 18, above = r.top - bh - 18;
      y = above >= 10 ? above : below + bh <= vh - 10 ? below : Math.max(10, Math.min(vh - bh - 10, r.top + 20));
      if (r.height > vh * 0.5 && r.width > vw * 0.5) y = 16; // a huge area: the box sits at the top
    }
    if (step?.aside && !ended) { x = Math.max(10, vw - bw - 10); y = 60; } // out of the way: the town below the score board is where one plays now
    box.style.left = x / z + 'px'; box.style.top = y / z + 'px';
  }

  function render() {
    const step = STEPS[i], t = tx();
    if (!step) return;
    const info = kind === 'info', hint = info && step.had ? step.had : step.hint;
    box.innerHTML = `<div class="tu-n">${t.step} ${i + 1} ${t.of} ${STEPS.length}${info ? '' : ` · ${t.doNow}`}</div><h2>${esc(pick(step.t))}</h2><p>${esc(pick(step.x))}</p>` +
      (hint ? `<p class="tu-h">${esc(pick(hint))}</p>` : '') +
      `<div class="tu-b">${info ? `<button type="button" class="tu-go" data-a="next">${t.next}</button>` : (step.skip === false ? '' : `<button type="button" data-a="skip">${t.skip}</button>`)}<button type="button" class="tu-q" data-a="quit">${t.quit}</button></div>`;
    box.className = `tu-box ${info ? 'info' : 'task'}`;
    if (info) box.querySelector('.tu-go')?.focus();
  }

  /** A task that costs money: whoever has not got it, gets it (the match runs: a paused one takes no money). */
  function top(step) {
    const n = step.need?.(ctx) ?? 0, m = ctx.view().money;
    if (n > 0 && m < n && !ctx.pausedAt() && Date.now() - gifted > GIFT_WAIT) { gifted = Date.now(); ctx.give(Math.ceil(n - m + SPARE)); }
  }

  function enter(n) {
    i = n;
    const step = STEPS[i];
    if (!step) return;
    kind = step.already?.(ctx) ? 'info' : step.kind;
    base = undefined; gifted = 0; since = Date.now();
    render();
    explaining(kind === 'info');
    // info steps stop the game, task steps let it run
    if (kind === 'info' && !ctx.pausedAt()) ctx.send({ type: 'pause' });
    if (kind === 'task' && ctx.pausedAt()) ctx.send({ type: 'resume' });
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
    if (!active || ended || away() || e.target.tagName === 'INPUT') return;
    if (e.key === 'Enter' && kind === 'info') { e.preventDefault(); next(); }
  };

  return {
    /** A tutorial match starts (also after "Nochmal"). */
    start() {
      this.stop();
      active = true; ended = false; enemyDone = new Set(); i = -1; picked = 0;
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
      if (typeof document !== 'undefined') explaining(false);
    },
    get active() { return active; },
    get ended() { return active && ended; },
    /** Called a few times per second by game.js. */
    update() {
      if (!active || ended) return;
      if (i === -1) { if (ctx.countdown() === null && ctx.B()) enter(0); return; }
      const step = STEPS[i];
      if (!step || kind !== 'task' || away()) return;
      // what the step compares with, and the money for it, only once the match runs again (the pause of the info step before ends a moment later)
      if (!ctx.pausedAt()) { if (base === undefined && step.base) { base = step.base(ctx) ?? undefined; if (step.vars) render(); } top(step); }
      if (Date.now() - since < SHOWN || !step.done(ctx, base)) return;
      if (i + 1 < STEPS.length) return next();
      if (!ctx.pausedAt()) ctx.send({ type: 'pause' }); // the last task is done: the tutorial is over, the match need not be played out
      this.finish(true);
    },
    /** The orders of the fixed enemy that are due now, and his choice of a situation card (the match waits for both). */
    enemy(b) {
      const out = enemyDue(b.tick, enemyDone), foe = 1 - ctx.ME();
      if (b.sit?.open && b.sit.open.picks[foe] === null && Date.now() - picked > 1500) { const a = botCard(b, foe, () => 0); if (a) { picked = Date.now(); out.push(a); } }
      return out;
    },
    /** The match is over: show the result instead of the statistics page. */
    finish(won) {
      if (!active) return;
      ended = true;
      explaining(true);
      const t = tx();
      hi.hidden = true;
      box.style.visibility = '';
      box.className = 'tu-box info end ' + (won ? 'won' : 'lost');
      box.innerHTML = `<h2>${won ? t.won : t.lost}</h2><p>${won ? t.wonX : t.lostX}</p><div class="tu-b"><button type="button" class="tu-go" data-a="again">${t.again}</button><button type="button" data-a="quit">${t.menu}</button></div>`;
      try { if (won) localStorage.setItem('wf_tut', '1'); } catch (e) {}
    },
  };
}
