// tug-hud.js - the controls of a match of "Tauziehen": clock and 20 s bar on top; money, workers, the eleven cards and the three emplacements at the bottom; pause and end.
// It reads the match as it will be once the orders still on their way have arrived (rtPreview) and orders only through M.act (the way of the real match).
import { TUG, TUG_TIER, TUG_TAGS, TUG_LVL, TUG_STRIKES, TUG_BONUS, lvlPrice, tugRules } from './tug-cards.js';
import { statIcon } from './stat-icons.js';
import { tugRate, tugNextUp, tugCheck, tugPrice, tugTakt, tugDue, tugBanned, tugLoadout } from './tug.js';
import { reel, still, comboView, bonusStep, strikeView } from './tug-reel.js';
import { tugStats, TUG_ROLE } from './tug-stats.js';
import { statsOf, UNITS, WEAPONS, EMP } from './sim.js';
import { rtPreview } from './rt.js';
import { tugName, cardTip, KEEP_WORDS, keepName, keepWhat, STRIKE_WORDS } from './tug-labels.js';
import { createInfo, setTip, barsOf, cardNumbers, momentView, momentTips, ICONS, chip, pips, mini, statBars, infoWin as win, unitWindow } from './tug-info.js';
import { defaults, bindings, lookup, loadOwn, codeName } from './tug-keys.js';
import { createKeyTab } from './tug-keymap.js';
import { metres } from './metres.js';
import { KEEP_DIRS, fortKey } from './tug-keep.js';
import { draftPic, SHOTS } from './tug-draft-ui.js';
import { buyOrder, cardOfKey, createHold, refundOf } from './tug-buy.js';
import { SHOW } from './unit-stage.js';
import { createPlates } from './tug-plates.js';
import { createTugPc } from './tug-hud-pc.js';
import { pairLine, recapHtml } from './tug-recap.js';
import { current } from './colors.js';

const FORTS = Object.keys(TUG.forts);
/** The three kinds of the troop block: who walks, who drives, who flies. */
const kindOf = (k) => (UNITS[k]?.air ? 'air' : WEAPONS[k] || UNITS[k]?.foot || k === 'rek' ? 'foot' : 'veh');
/** The words of the bar: the blocks, the kinds, the tiers, the parts of the house and the buttons in them. */
const G = {
  de: { blocks: ['Geld', 'Haus', 'Schläge', 'Moment'], build: 'Ausbauen', defence: 'Abwehr', voll: 'Fertig', foeTag: 'Gegner', send: 'Schick dagegen:', coming: 'Kommt auf dich zu.', kinds: { foot: ['Fußtruppen', 'Fußtruppe'], veh: ['Fahrzeuge', 'Fahrzeug'], air: ['Luft', 'Luft'] }, word: ['billig', 'Spezialisten', 'Panzer, Luft', 'die Stärksten'],
    chosen: 'gewählt ▶', open: 'freigeschaltet', lock: 'Frei\u00adschalten', ordered: (n) => `bestellt: ${n}`, badge: (n) => `${n} bestellt`, buyWorker: 'Arbeiter kaufen', upWorker: 'Arbeiter verbessern', of: (n, m) => `${n} von ${m}`, from: (n) => `ab Stufe ${n}`, done: 'alle fertig',
    stronger: 'Stärker', maxed: 'Stärkste Stufe',
    less: 'Abbestellen', tier: 'Stufe', show: 'Zeigt die Truppen dieser Stufe.',
    house: 'Haus ausbauen', more: 'Mehr Abwehr', life: 'mehr Leben', parts: 'Alle Abwehrteile für dein Haus', count: (n) => `${n} Teile`, openIt: 'öffnen ▸', opened: 'geöffnet ◀', back: 'Zurück zu den Truppen', moreText: 'Zeigt alle Abwehrteile dort, wo sonst die Truppen stehen.',
    wireOff: 'Draht ent\u00adfernen', wireOn: 'Draht ziehen', ready: 'jetzt möglich', blocked: 'noch nicht' },
  en: { blocks: ['Money', 'House', 'Strikes', 'Moment'], build: 'Upgrade', defence: 'Defence', voll: 'Done', foeTag: 'Enemy', send: 'Send against it:', coming: 'Coming your way.', kinds: { foot: ['Foot troops', 'Foot troop'], veh: ['Vehicles', 'Vehicle'], air: ['Air', 'Aircraft'] }, word: ['cheap', 'Specialists', 'Tanks, air', 'Strongest'],
    chosen: 'chosen ▶', open: 'unlocked', lock: 'Unlock', ordered: (n) => `ordered: ${n}`, badge: (n) => `${n} ordered`, buyWorker: 'Buy worker', upWorker: 'Upgrade worker', of: (n, m) => `${n} of ${m}`, from: (n) => `from tier ${n}`, done: 'all done',
    stronger: 'Stronger', maxed: 'Top level',
    less: 'Cancel one', tier: 'Tier', show: 'Shows the troops of this tier.',
    house: 'Upgrade house', more: 'More defence', life: 'more health', parts: 'All defences for your house', count: (n) => `${n} parts`, openIt: 'open ▸', opened: 'open ◀', back: 'Back to the troops', moreText: 'Shows all defences where the troops stand.',
    wireOff: 'Remove wire', wireOn: 'Put up wire', ready: 'ready now', blocked: 'not yet' },
};
/** The words of the fortifications (new rules). */
const K = {
  de: { stage: (n) => `Stufe ${n}`, pick: 'Richtung wählen (fest für die ganze Partie)', building: (s) => `Bau ${s} s`, top: 'Voll ausgebaut', breaker: 'Mauerbrecher', seal: 'Versiegeln', sealed: (s) => `Versiegelt ${s} s`, ready: (s) => `bereit in ${s} s`, soon: 'kommt mit der Lieferung', secs: 'Bauzeit 8 s', close: 'Schließen (Esc)',
    foe: (name) => `Gegner baut: ${name}`, breakerTip: 'Fährt bis vor die Reichweite der Dachwaffen und schießt nur aufs Haus: 2.800 Schaden alle 5 s, legt Dachaufbauten 2 s lahm. Greift keine Einheiten an.', sealTip: '8 s nimmt dein Haus keinen Schaden (Mauerbrecher: halben).',
    rule: 'Wallwerk (B): vier Ausbaustufen am Haus. Ab Stufe 2 wählst du eine Richtung (J, K, L). Gegen ein Haus ab Stufe 2 hilft der Mauerbrecher (N). Die Eisenfeste kann versiegeln (M).',
    no: { building: 'Wird noch gebaut', keeptier: 'Erst höhere Stufe freikaufen', nokeep: 'Erst ab Gegnerhaus Stufe 2', ordered: 'Schon bestellt', brkmax: 'Höchstens 2 Mauerbrecher', brkcool: 'Noch nicht wieder bestellbar', noseal: 'Nur mit der Eisenfeste', sealcool: 'Versiegeln lädt noch' } },
  en: { stage: (n) => `Stage ${n}`, pick: 'Choose a direction (fixed for the whole match)', building: (s) => `Building ${s} s`, top: 'Fully built', breaker: 'Wall breaker', seal: 'Seal', sealed: (s) => `Sealed ${s} s`, ready: (s) => `ready in ${s} s`, soon: 'comes with the delivery', secs: 'Builds in 8 s', close: 'Close (Esc)',
    foe: (name) => `Enemy is building: ${name}`, breakerTip: 'Drives up to just beyond the roof guns and shoots only at the house: 2,800 damage every 5 s, stuns the roof works for 2 s. Attacks no units.', sealTip: 'Your house takes no damage for 8 s (wall breakers: half).',
    rule: 'Ramparts (B): four stages on your house. At stage 2 you pick a direction (J, K, L). The wall breaker (N) counters a house of stage 2 or more. The iron keep can seal (M).',
    no: { building: 'Still building', keeptier: 'Unlock a higher tier first', nokeep: 'Enemy house needs stage 2', ordered: 'Already ordered', brkmax: '2 wall breakers at most', brkcool: 'Not yet available again', noseal: 'Only with the iron keep', sealcool: 'Seal still recharging' } },
};
/** The levels of a card (test system). */
const L = {
  de: { max: 'max', tip: (n, name) => `${name} auf Stufe ${n}: +${TUG_LVL.boost * 100} % Leben und Schaden, auch für die laufenden Einheiten`, rule: `Jede Karte lässt sich für Geld auf Stufe 2 und 3 heben: je +${TUG_LVL.boost * 100} % Leben und Schaden, auch für schon laufende Einheiten (▲ auf der Kachel).`, maxlvl: 'Höchste Stufe erreicht', level: 'Stärke ändern' },
  en: { max: 'max', tip: (n, name) => `${name} to level ${n}: +${TUG_LVL.boost * 100}% health and damage, running units too`, rule: `Every card can be raised to level 2 and 3 for money: +${TUG_LVL.boost * 100}% health and damage each, running units too (▲ on the tile).`, maxlvl: 'Highest level reached', level: 'Change strength' },
};
/** The words of bonus and boons; the names of the bonus draws are those of TUG_BONUS. */
const B = {
  de: { bonus: 'Bonus', foe: 'Gegner', speed: 'Tempo', free: 'gratis', you: 'Du' },
  en: { bonus: 'Bonus', foe: 'Enemy', speed: 'Speed', free: 'free', you: 'You' },
};
/** The words on the two buttons of "Dein Moment" (the explanation: momentTips in tug-info.js). */
const MO = {
  de: { hold: 'Aufsparen', holdLine: 'nächste Lieferung zurück\u00adhalten', go: 'Alles los!', goLine: 'nochmal klicken', slot: 'gespart', free: 'frei', rush: 'Sturm', rushLine: 'füllt sich beim Kämpfen', ready: 'Sturm los!', readyLine: 'deine Truppen stürmen vor', running: 'Sturm läuft', runLine: 'Truppen sind schneller', filling: 'lädt noch', full: 'bereit', left: (s) => `noch ${s} s`, notFull: 'Leiste noch nicht voll' },
  en: { hold: 'Save up', holdLine: 'hold back the next delivery', go: 'Send all!', goLine: 'click again', slot: 'saved', free: 'free', rush: 'Assault', rushLine: 'fills as you fight', ready: 'Charge!', readyLine: 'your troops storm ahead', running: 'Charging', runLine: 'troops are faster', filling: 'filling', full: 'ready', left: (s) => `${s} s left`, notFull: 'Bar not full yet' },
};
const SWORDS = '<i class="tg-swords"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l13 13M21 3L8 16M5 13l6 6M19 13l-6 6M6.500 17.500L3 21M17.500 17.500L21 21"/></svg></i>';
const BONUS_ICONS = { crate: '💰', double: '×2', strike: '☄', rage: '⚔' };
/** The keys of the two tactical strikes. */
const BLAST_KEYS = ['KeyX', 'KeyC'];
/** The own barbed wire: put up or taken away with key R, then locked for a while (b.tug.fence[team] = { up, lockUntil }). */
const WIRE_LOCK = TUG.v2.wire.cool;
const W = {
  de: { down: 'Draht weg', up: 'Draht ziehen', isUp: 'Draht steht', isDown: 'Draht ist weg', hint: 'bremst auch eigene Einheiten', cool: 'Draht noch gesperrt' },
  en: { down: 'Remove wire', up: 'Put up wire', isUp: 'Wire is up', isDown: 'Wire is down', hint: 'slows your own units too', cool: 'Wire still locked' },
};
/** The words of the info window (tug-info.js). */
const I = {
  de: { strong: 'Stark gegen', tags: { armor: 'Panzer', air: 'Luft', group: 'Masse' }, hp: 'Leben', dmg: 'Schaden', range: 'Weite', tiers: ['I', 'II', 'III', 'IV'] },
  en: { strong: 'Strong against', tags: { armor: 'Tanks', air: 'Air', group: 'Groups' }, hp: 'Health', dmg: 'Damage', range: 'Range', tiers: ['I', 'II', 'III', 'IV'] },
};
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SPLITS = ['Hood|lum', 'Sturm|soldat', 'Gueril|lero', 'Guerril|lero', 'Rekru|ten', 'Grena|dier', 'Scor|cher', 'Schüt|ze', 'Molo|tow', 'Werf|er', 'Mache|ten', 'Spreng|läufer', 'Scharf|schütze', 'Ochot|nik', 'Hecken|schütze', 'Franco|tirador', 'Elite|soldat', 'Jave|lin', 'Panzer|faust', 'Beritte|ner', 'Techni|cal', 'Pick|up', 'Sica|rio', 'Sani|täts', 'Kampf|panzer', 'Mata|dor', 'Planier|panzer', 'Babu|shka', 'Panzer|karre', 'Mosqu|ito', 'Vos|tok', 'Masto|don', 'Lob|ster', 'As|sault', 'Gren|adier', 'throw|er', 'Mount|ed', 'ambu|lance', 'Arbei|ter', 'work|er', 'Dou|ble', 'Mauer|brecher', 'brea|ker', 'Versie|geln', 'Brand|schlag', 'Sperr|feuer', 'Luft|schlag', 'Bar|rage', 'Mör|ser', 'Mor|tar'];
/** A word of a tile may break where SPLITS says (soft hyphen). */
const ROMAN = ['I', 'II', 'III', 'IV'];
const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 017 0v2H13v8H3V7h1.500zm1.8 0h3.400V5a1.7 1.7 0 00-3.400 0z"/></svg>';
/** Which tag of a card (tug-cards.js TUG_TAGS) answers which kind of enemy. */
const COUNTER = { veh: 'armor', air: 'air', foot: 'group' };
/** The cut-out pictures have wide empty margins: cut to the figure, so that the whole of it fills its tile as large as possible. */
const trimmed = new Map(); // url -> promise of the url of the cut picture (the same url when it cannot be read)
function trim(url) {
  if (!trimmed.has(url)) trimmed.set(url, new Promise((done) => {
    const img = new Image();
    img.onerror = () => done(url);
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < 0) return done(url);
      const out = document.createElement('canvas'); out.width = x1 - x0 + 3; out.height = y1 - y0 + 3;
      out.getContext('2d').drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 1, 1, x1 - x0 + 1, y1 - y0 + 1);
      done(out.toDataURL('image/png'));
    };
    img.src = url;
  }));
  return trimmed.get(url);
}
/** Gives every cut-out under `node` its trimmed picture. */
const fitArt = (node) => {
  for (const i of node.querySelectorAll('i.tg-cut[data-cut]')) {
    const url = i.dataset.cut; delete i.dataset.cut;
    trim(url).then((cut) => { i.style.backgroundImage = `url("${cut}"),url(/img/tug/bg.webp)`; });
  }
};
const soft = (text) => SPLITS.reduce((out, w) => out.split(w.replace('|', '')).join(w.replace('|', '\u00ad')), String(text));
const T = {
  de: { money: '$', one: '+1 Arbeiter', twice: 'Arbeiter doppelt ▲', keyWord: 'Taste', forever: (g) => `+${g} $/s für immer`, more: (g) => `+${g} $/s mehr`, blasts: 'Schläge', house: 'Haus', pick: 'Richtung ▸', short: { mg: 'MG', pak: 'PaK', mor: 'Mörser' }, next: 'Neue Truppen in', goal: 'Zerstöre das gegnerische Haus. Deine Bestellung kommt alle 20 s wieder. Arbeiter bringen Geld, jedes Level verdoppelt.', max: 'max.', cpu: 'Computer', ghost: 'Geist', time: 'Dauer', own: 'Dein Haus', foe: 'Gegner', worker: 'Arbeiter', up: (n) => `Arbeiter auf Lv ${n}`, upNone: 'Arbeiter-Level', level: (n) => `Level ${n}! Stufe ${n} frei · Arbeiter bis Lv ${n}`, unlock: (n) => `Stufe ${n} freikaufen`, built: 'steht', build: 'Bauen?', less: 'Abbestellen', back: (p) => `${p} % zurück`, keys: (k) => `Taste ${k} · Umschalt: 5 · Alt: 1 zurück · halten wiederholt`, pause: 'Pause', on: 'Weiter', give: 'Aufgeben', sure: 'Wirklich aufgeben?', over: 'Verlängerung', win: 'Sieg', lose: 'Niederlage', draw: 'Unentschieden', again: 'Nochmal', cards: 'Karten ändern', menu: 'Zum Hauptmenü', help: 'Regeln', close: 'Weiter spielen', front: 'Tauzieh-Balken: wo die Front steht', g: 'G',
    resign: 'Aufgeben', rematch: 'Revanche', rematchWait: 'Warte auf den Gegner …', rematchOffer: 'Revanche annehmen', once: 'Nochmal!', wants: (n) => `${n} will Revanche`, foeLeft: 'Gegner ist weg',
    workerTip: (price, gain) => `Neuer Arbeiter: ${price} $, bringt +${gain} $ je Sekunde`, upTip: (gain) => `Ein Arbeiter-Level verdoppelt, was dieser Arbeiter bringt (+${gain} $/s). Höchstens so hoch wie die freigeschaltete Stufe.`, unlockTip: (n) => `Stufe ${n} freikaufen: ihre Karten werden bestellbar, Arbeiter dürfen bis Lv ${n}.`, late: 'Verlängerung: beide Häuser verlieren jede Sekunde 1 % ihrer Lebenspunkte.', lateSoon: (m) => `Ab ${m}:00 läuft die Verlängerung: beide Häuser verlieren dann Leben.`,
    rules: [`Zerstöre das gegnerische Haus. Alle 20 s geht deine Bestellung los und kommt dann immer wieder.`, 'Geld fließt von selbst. Arbeiter bringen mehr; jedes Level verdoppelt ihren Ertrag.', 'Stufe 2 bis 4 werden freigekauft. Höhere Stufen sind teurer und stärker.', 'MG-Nest, Panzerabwehr und Mörser auf dem Haus: erster Klick zeigt die Reichweite, zweiter baut.', 'Der Brandgraben in deiner Hälfte (Knopf über dem Tank oder Taste G) brennt 4 s und trifft gegnerische Bodeneinheiten; 75 s nach dem Zünden ist er wieder bereit.', 'Zurücknehmen mit „−“ oder Rechtsklick gibt 30 % zurück. Umschalt: 5 auf einmal.'], lateRule: (m) => `Ab ${m}:00 ist Verlängerung: beide Häuser verlieren jede Sekunde 1 % Leben. Wer mehr zerstört hat, gewinnt bei Gleichstand.`,
    no: { money: 'Zu wenig Geld', tier: 'Stufe noch gesperrt', level: 'Erst die nächste Stufe freikaufen', noworker: 'Erst einen Arbeiter bauen', none: 'Nichts bestellt', card: 'Nicht in deinen Karten', workers: `Höchstens ${TUG.maxWorkers} Arbeiter`, top: 'Höchste Stufe erreicht', built: 'Steht schon', cool: 'Brandgraben lädt noch', nofly: 'Flugverbot: keine Hubschrauber', over: 'Das Spiel ist vorbei', bad: 'Geht nicht' } },
  en: { money: '$', one: '+1 worker', twice: 'Double a worker ▲', keyWord: 'Key', forever: (g) => `+${g} $/s for good`, more: (g) => `+${g} $/s more`, blasts: 'Strikes', house: 'House', pick: 'Path ▸', short: { mg: 'MG', pak: 'AT gun', mor: 'Mortar' }, next: 'New troops in', goal: 'Destroy the enemy house. Your order comes again every 20 s. Workers earn money, every level doubles it.', max: 'max.', cpu: 'Computer', ghost: 'Ghost', time: 'Time', own: 'Your house', foe: 'Enemy', worker: 'Workers', up: (n) => `Worker to lv ${n}`, upNone: 'Worker level', level: (n) => `Level ${n}! Tier ${n} unlocked · workers up to lv ${n}`, unlock: (n) => `Unlock tier ${n}`, built: 'built', build: 'Build?', less: 'Cancel one', back: (p) => `${p}% back`, keys: (k) => `Key ${k} · Shift: 5 · Alt: 1 back · hold to repeat`, pause: 'Pause', on: 'Resume', give: 'Give up', sure: 'Really give up?', over: 'Overtime', win: 'Victory', lose: 'Defeat', draw: 'Draw', again: 'Again', cards: 'Change cards', menu: 'Main menu', help: 'Rules', close: 'Keep playing', front: 'Tug bar: where the front stands', g: 'G',
    resign: 'Give up', rematch: 'Rematch', rematchWait: 'Waiting for your opponent …', rematchOffer: 'Accept rematch', once: 'Again!', wants: (n) => `${n} wants a rematch`, foeLeft: 'Opponent has left',
    workerTip: (price, gain) => `New worker: ${price} $, earns +${gain} $ per second`, upTip: (gain) => `A worker level doubles what this worker earns (+${gain} $/s). Never above the unlocked tier.`, unlockTip: (n) => `Unlock tier ${n}: its cards can be ordered, workers may reach lv ${n}.`, late: 'Overtime: both houses lose 1% of their health every second.', lateSoon: (m) => `Overtime starts at ${m}:00: both houses then lose health.`,
    rules: ['Destroy the enemy house. Your order leaves every 20 s and then keeps coming.', 'Money flows by itself. Workers bring more; every level doubles their earnings.', 'Tiers 2 to 4 are unlocked for money. Higher tiers are dearer and stronger.', 'MG nest, anti-tank gun and mortar on the house: first click shows the range, the second builds.', 'The fire trench in your half (button over the tank or key G) burns for 4 s and hits enemy ground units; it is ready again 75 s after you light it.', 'Taking an order back with “−” or right click returns 30%. Shift: five at once.'], lateRule: (m) => `From ${m}:00 it is overtime: both houses lose 1% health every second. If both fall, whoever destroyed more wins.`,
    no: { money: 'Not enough money', tier: 'Tier still locked', level: 'Unlock the next tier first', noworker: 'Build a worker first', none: 'Nothing ordered', card: 'Not in your cards', workers: `${TUG.maxWorkers} workers at most`, top: 'Highest tier reached', built: 'Already built', cool: 'Fire trench still recharging', nofly: 'No-fly zone: no helicopters', over: 'The match is over', bad: 'Not possible' } },
};

export function createHud(el, M, { lang, pause, again, cards: change, close }) {
  const t = T[lang], team = M.seat ?? 0, online = !!M.online, lo = M.b.tug.lo[team];
  const k_ = K[lang === 'de' ? 'de' : 'en'], words = KEEP_WORDS[lang === 'de' ? 'de' : 'en'], keeps = !!M.b.tug.keep; // the fortifications: new rules only
  const wires = !!M.b.tug.fence, w_ = W[lang === 'de' ? 'de' : 'en']; // the own barbed wire: only if the rules have it
  const lvls = !!M.b.tug.lvl, l_ = L[lang === 'de' ? 'de' : 'en']; // levels of the cards: new rules only
  const moments = !!M.b.tug.hold && !!M.b.tug.meter, mo = MO[lang === 'de' ? 'de' : 'en'], tips = momentTips(lang === 'de' ? 'de' : 'en'); // saving and assault: new rules only
  const takt_ = tugTakt(M.b), secs = (text) => text.replace('20 s', `${takt_ / 60} s`); // the texts name the 20 s of the old rules
  const state = () => rtPreview(M.b, team, M.pending?.() ?? []);
  const root = document.createElement('div'); root.className = 'tg-hud';
  // the new pictures have a wide margin: the tiles and the info window zoom in (tug.css), wide vehicles less
  // cut-out figures and vehicles over one common background fill the tile (tug.css .tg-cut); the rest keeps its card picture
  const art = (key) => {
    const dir = SHOTS.strike.has(key) ? 'strike' : SHOTS.unit.has(key) ? 'unit' : null;
    return dir ? `<i class="tg-cut tg-${dir === 'strike' ? 'hit' : kindOf(key)}" data-cut="/img/tug/cut/${dir}/${key}.webp" style="background-image:url(/img/tug/cut/${dir}/${key}.webp),url(/img/tug/bg.webp)"></i>`
      : `<i class="tg-pic" style="background-image:url(${key === 'wire' ? '/img/card/wire.webp' : key === 'hq' ? '/img/card/hq-aegis.webp' : draftPic(key).url})"></i>`;
  };
  const g_ = G[lang === 'de' ? 'de' : 'en'];
  const price = (n) => `<em>${n}</em>`;
  const b_ = B[lang === 'de' ? 'de' : 'en'];
  const cards = [1, 2, 3, 4].flatMap((n) => lo.filter((k) => TUG_TIER[k] === n)); // as they stand on the bar: the number keys
  const strikes = M.b.tug.strikes?.[team] ?? [], sw = (k) => STRIKE_WORDS[lang === 'de' ? 'de' : 'en'][k];
  const backTip = (k) => `${t.back(Math.round(TUG.refund * 100))} (+${refundOf(tugPrice(M.b, k)).toLocaleString(lang)} ${t.money})`;
    const R = tugRules(M.b.tug.v2); // the prices of this match (new rules differ)
  const head = (n) => `<b class="tg-head">${g_.blocks[n - 1]}</b>`;
  const SHIELD = '<i class="tg-shield"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l9 3v7c0 5-4 9-9 10-5-1-9-5-9-10V5z"/></svg></i>';
  const part = (attr, pic, name, value = '') => `<button type="button" class="tg-part${attr.includes('data-fort') ? ' tg-buy' : attr.includes('data-wire') ? ' tg-wire' : attr.includes('data-seal') ? ' tg-seal' : ' tg-breaker'}" ${attr}><kbd></kbd>${pic}<span>${name}</span><small></small><em>${value}</em></button>`;
  const parts = FORTS.map((k) => part(`data-fort="${k}"`, art(k), soft(t.short[k]), TUG.fortPrice)).join('')
    + (keeps ? part('data-breaker="1"', art('plz'), soft(k_.breaker), TUG.breaker.price) + part('data-seal="1"', SHIELD, soft(k_.seal)) : '')
    + (wires ? part('data-wire="1"', art('wire'), lang === 'de' ? 'Draht' : 'Wire') : '');
  const partCount = (parts.match(/<button/g) ?? []).length;
  root.innerHTML = `<div class="tg-top">` + (online ? `<button type="button" data-hud="quit" data-tip="${t.resign}" aria-label="${t.resign}">⚑</button>` : `<button type="button" data-hud="pause" data-tip="${t.pause}" aria-label="${t.pause}">❚❚</button>`) + `<b class="tg-clock"></b><span class="tg-takt"><i></i><s></s></span><button type="button" data-hud="help" data-tip="${t.help}" aria-label="${t.help}">?</button></div>`
    + `<div class="tg-front" role="img" aria-label="${t.front}" data-tip="${t.front}"><i></i><b></b></div>`
    + `<p class="tg-goal">${secs(t.goal)}</p>`
    + '<p class="tg-say" role="status" hidden></p><p class="tg-levelup" role="status" hidden></p>'
    + `<div class="tg-bottom"><div class="tg-guide"></div><div class="tg-blocks">`
    + `<div class="tg-bk tg-eco">${head(1)}<div class="tg-bkrow"><p class="tg-purse"><b class="tg-money"></b><small class="tg-rate"></small><s class="tg-boon tg-twice" hidden></s><s class="tg-boon tg-rage" hidden></s><s class="tg-boon tg-speed" hidden></s></p>`
    + `<button type="button" class="tg-worker" data-worker="1">${art('worker')}<span></span>${price(R.workerPrice)}</button></div></div>`
    + `<div class="tg-bk tg-troops"><b class="tg-head tg-partshead" hidden>${g_.parts}</b><div class="tg-sets">${[1, 2, 3, 4].map((n) => {
      const list = cards.filter((k) => TUG_TIER[k] === n), cols = Math.ceil(list.length / 2);
      return list.length ? `<div class="tg-set tg-tier${cols === 1 ? ' tg-one' : ''}" data-tier="${n}" style="--cols:${cols}"><button type="button" class="tg-stufe" data-n="${n}"><b></b><em></em></button><div class="tg-row">${list.map((k) => `<div class="tg-card"><button type="button" class="tg-buy" data-buy="${k}">${art(k)}<kbd></kbd><b hidden></b><div>${price(tugPrice(M.b, k))}</div></button>`
        + (lvls ? `<button type="button" class="tg-lvl" data-lvl="${k}"></button>` : '') + `<button type="button" class="tg-less" data-less="${k}">−</button></div>`).join('')}</div></div>` : '';
    }).join('')}</div>`
    + `<div class="tg-parts" hidden><button type="button" class="tg-part tg-back" data-back="1"><i class="tg-arrow">←</i><span>${g_.back}</span></button>${parts}</div></div>`
    + `<div class="tg-bk tg-house">${head(2)}<div class="tg-bkrow">` + (keeps ? `<button type="button" class="tg-keep" data-keep="1"><kbd></kbd>${art('hq')}<b>${g_.build}</b><em></em></button>` : '')
    + `<button type="button" class="tg-more" data-more="1">${art('mg')}<b>${g_.defence}</b><s></s></button></div></div>`
    + (strikes.length ? `<div class="tg-bk tg-blasts">${head(3)}<div class="tg-bkrow">${strikes.map((k) => `<button type="button" class="tg-blast" data-blast="${k}"><kbd></kbd>${art(k)}<span>${soft(sw(k)[0])}</span>${price(TUG_STRIKES[k].price)}<b hidden></b></button>`).join('')}</div></div>` : '')
    + (moments ? `<div class="tg-bk tg-moment">${head(4)}<div class="tg-bkrow">`
      + `<button type="button" class="tg-hold" data-hold="1"><kbd></kbd><span class="tg-slots">${'<s></s>'.repeat(TUG.v2.hold.max)}</span><b></b></button>`
      + `<button type="button" class="tg-rush" data-rush="1"><kbd></kbd>${SWORDS}<b></b><span class="tg-meter"><u></u></span></button></div></div>` : '')
    + `</div></div>`
    + (keeps ? `<div class="tg-choose" role="dialog" aria-label="${k_.pick}" hidden><h3>${k_.pick}</h3><div>${KEEP_DIRS.map((d, i) => `<button type="button" data-dir="${d}" class="tg-dir-${d}"><kbd>${'JKL'[i]}</kbd><b>${words[d][0]}</b><span>${[2, 3, 4].map((n) => `<u>${keepName(n, d, lang)}: ${keepWhat(n, d, lang)}</u>`).join('')}</span></button>`).join('')}</div><footer><em>${TUG.keep.price[2]}</em> · ${k_.secs} <button type="button" data-shut="1">${k_.close}</button></footer></div>` : '')
    + `<p class="tg-soon" role="timer" hidden><var>🎰</var><b></b><small>${b_.bonus}</small></p><div class="tg-bonus" role="status" hidden></div>`
    + '<div class="tg-screen" hidden><div class="tg-box"><h2></h2><p></p><ul hidden></ul><footer></footer><div class="tg-recap"></div></div></div>';
  el.append(root);
  fitArt(root);
  const $ = (q) => root.querySelector(q);
  const clock = $('.tg-clock'), takt = $('.tg-takt i'), left = $('.tg-takt s'), screen = $('.tg-screen'), say = $('.tg-say');
  const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const mark = (node, why, have = 0) => { // have: money / price, drawn as a gold fill while the money is missing
    node.classList.toggle('tg-no', !!why); node.classList.toggle('tg-blocked', !!why && why !== 'money' && why !== 'wirecool' && why !== 'rushcool'); node.setAttribute('aria-disabled', !!why); node.dataset.code = why ?? ''; node.dataset.why = why ? (why === 'wirecool' ? w_.cool : why === 'rushcool' ? mo.notFull : t.no[why] ?? k_.no[why] ?? l_[why]) : '';
    const fill = why === 'money' || (why === 'level' && node.classList.contains('tg-unlock')) ? String(Math.round(Math.max(0, Math.min(1, have)) * 50) / 50) : '0';
    if (node.dataset.have !== fill) { node.dataset.have = fill; node.style.setProperty('--have', fill); }
  };

  // the colours of the tug bar follow the seat: its left end is the left end of the lane (upright: always the own end)
  const flip = () => team === 1 && innerHeight <= innerWidth;
  // own key bindings (tug-keys.js): what is bound now and what is printed on the buttons
  const strikeList = M.b.tug.strikes?.[team] ?? [], std = defaults(cards, strikeList);
  let own = loadOwn();
  const cap = (id) => codeName(bindings(std, own.own)[id], lang, own.names);
  function paintCaps() {
    const put = (q, id) => { const n = root.querySelector(q); if (n) n.textContent = cap(id); };
    for (const k of cards) put(`[data-buy="${k}"] kbd`, 'card:' + k);
    for (const k of strikeList) put(`[data-blast="${k}"] kbd`, 'blast:' + k);
    for (const id of ['keep', 'breaker', 'seal', 'wire', 'hold', 'rush']) put(`[data-${id}] kbd`, id);
  }
  paintCaps();
  const keyTab = createKeyTab({ cards, strikes: strikeList, lang, moments, changed: () => { own = loadOwn(); paintCaps(); } });
  window.hfKeyTab = keyTab; // options-menu.js shows it in place of the mapper of the game
  const plates = createPlates(root, el, { team, lang: lang === 'de' ? 'de' : 'en', key: () => cap('wire'), wire: () => { if (!shown && !M.f.over) { aim(null); order({ type: 'fence' }); } } }); // wire and mines on the field
  const infoWin = createInfo(el, describe, root.querySelector('.tg-guide'), () => foeWindow(), fitArt);
  let partsOpen = false;
  let optOpen = false, optPaused = false;
  /** The strip on top of the bar: one window per kind of button (tug-info.js infoWin / unitWindow), every number from the rules of the match. */
  const lg = lang === 'de' ? 'de' : 'en', de = lg === 'de';
  const num = (v) => v.toLocaleString(lang, { maximumFractionDigits: 1 }), secsOf = (ticks) => num(ticks / 60);
  const roman = (n) => ROMAN[n - 1];
  const STRONG_PIC = { armor: 'kol', air: 'dhe', group: 'uzi' }; // a unit that stands for the kind
  const strongPics = (k) => (TUG_TAGS[k] ?? []).map((x) => ({ art: art(STRONG_PIC[x]), label: I[lg].tags[x] ?? x }));
  const strongGroup = (k) => { const list = strongPics(k); return list.length ? `<div class="tg-grp" role="group" aria-label="${I[lg].strong}">${list.map((x) => mini(x.art, x.label)).join('')}</div>` : ''; };
  const rows = (k, v2) => { const n = cardNumbers(k, v2); return ['hp', 'dmg', 'range'].map((stat) => ({ stat, on: barsOf(k, stat, v2), label: I[lg][stat], value: !n[stat] ? '' : stat === 'range' ? metres(n.range, lang) : Math.round(n[stat]).toLocaleString(lang) })); };
  const keyChip = (id) => (cap(id) ? chip(`<i>${t.keyWord} </i>${esc(cap(id))}`, 'tg-keychip', `${t.keyWord} ${cap(id)}`) : '');
  const timeChip = (ticks, label) => chip(`${ICONS.clock}${secsOf(ticks)} s`, '', `${label}: ${secsOf(ticks)} s`);
  /** The one short line under the heading: why it cannot be done (not for missing money, the price says that), else `text`. */
  const lineOf = (node, text = '') => (node.dataset.why && node.dataset.code !== 'money' ? { line: esc(node.dataset.why), warn: true } : { line: esc(text) });
  const ROLE_WORDS = { de: ['Nahkampf', 'Mittlere Reichweite', 'Weitschuss'], en: ['Close fighter', 'Medium range', 'Long range'] };
  const SHORT = { de: { spr: 'Läuft rein und explodiert', bku: 'Schießt im Vorbeifahren', nin: 'Getarnt, nur gegen Infanterie', med: 'Heilt deine Leute' }, en: { spr: 'Runs in and blows up', bku: 'Shoots while driving past', nin: 'Cloaked, infantry only', med: 'Heals your troops' } };
  const roleOf = (k, v2) => SHORT[lg][k] ?? cardTip(k, lang, v2).split(' · ').find((x) => ROLE_WORDS[lg].includes(x)) ?? g_.kinds[kindOf(k)][1];
  function unitInfo(k, node, b) {
    const v2 = !!b.tug.v2, lv = b.tug.lvl?.[team]?.[k] ?? 1, cost = tugPrice(b, k), heal = UNITS[k]?.heal;
    const gears = (tugLoadout(M.b, k) ?? []).map((x) => ({ plus: x.plus, label: x.label[lg], svg: statIcon(x.icon) }));
    const card = node.closest('.tg-card')?.querySelector('[data-buy]') ?? node;
    const html = unitWindow(k, {
      art: art(k), title: tugName(k, lang), ...lineOf(card, roleOf(k, v2)), stats: rows(k, v2), strong: strongPics(k), gear: gears,
      upPrice: lvls ? (lv < TUG_LVL.max ? lvlPrice(k, lv + 1) : null) : undefined, boost: TUG_LVL.boost * 100, max: TUG.alive[k], men: TUG.men[k],
      tier: roman(TUG_TIER[k]), key: cap('card:' + k), price: cost, poor: b.money[team] < cost, queued: b.queue[team][k] ?? 0,
    }, lg);
    return heal ? html.replace('<div class="tg-gvis">', `<div class="tg-gvis">${chip(`${ICONS.hp}+${heal}/s`, 'tg-good')}`) : html;
  }
  function lvlInfo(k, node, b) {
    const lv = b.tug.lvl?.[team]?.[k] ?? 1, full = lv >= TUG_LVL.max, cost = full ? '' : lvlPrice(k, lv + 1), boost = `+${TUG_LVL.boost * 100}&nbsp;%`;
    return win({
      pic: art(k), title: g_.stronger, ...lineOf(node, full ? g_.maxed : de ? '↻ Auch für laufende' : '↻ Running ones too'),
      vis: mini(art(k), tugName(k, lang)) + `<span class="tg-good tg-arrow">${ICONS.arrow}</span>` + chip(`${ICONS.hp}${boost}`, 'tg-good') + chip(`${ICONS.dmg}${boost}`, 'tg-good') + pips(lv, TUG_LVL.max, `${lv}/${TUG_LVL.max}`),
      price: cost === '' ? '' : `${cost} $`, poor: b.money[team] < cost || TUG_TIER[k] > b.tug.tier[team],
    });
  }
  function workerInfo(node, b) {
    const workers = b.workers[team], full = workers >= TUG.maxWorkers, next = tugNextUp(b, team), levels = b.tug.wl[team], rate = (TUG.workerIncome * 2 ** ((full && next ? next.level - 1 : 1) - 1) * b.tug.pay[team]);
    const count = !full ? workers : next ? levels.filter((l) => l >= next.level).length : TUG.maxWorkers, cost = node.dataset.price;
    return win({
      pic: art('worker'), title: full ? g_.upWorker : g_.buyWorker, ...lineOf(node, full ? (de ? 'Bringt doppelt' : 'Earns double') : de ? 'Bringt Geld' : 'Earns money'),
      vis: chip(`+${num(rate)} $ / s`, 'tg-good') + pips(count, TUG.maxWorkers, g_.of(count, TUG.maxWorkers)) + `<span class="tg-lbl">${count}/${TUG.maxWorkers}</span>` + (full && next ? chip(`Lv ${next.level}`) : ''),
      price: cost ? `${cost} $` : '', poor: b.money[team] < +cost,
    });
  }
  function tierInfo(n, node, b) {
    const tier = b.tug.tier[team], open = n <= tier, cost = R.tierPrice[n];
    const line = open ? { line: g_.open } : n > tier + 1 ? { line: `${de ? 'Erst Stufe' : 'First tier'} ${roman(tier + 1)}`, warn: true } : lineOf(node, de ? 'Neue Einheiten' : 'New units');
    return win({
      pic: `<i class="tg-glyph">${open ? '' : ICONS.lock}</i>`, title: `${g_.tier} ${roman(n)}`, ...line,
      vis: `<div class="tg-grp">${lo.filter((k) => TUG_TIER[k] === n).map((k) => mini(art(k), tugName(k, lang))).join('')}</div><div class="tg-grp">${mini(art('worker'), t.worker)}${chip(`${de ? 'bis' : 'to'} ${roman(n)}`)}</div>`,
      price: open ? '' : `${cost} $`, poor: b.money[team] < cost || n > tier + 1,
    });
  }
  function strikeInfo(k, node, b) {
    const S = TUG_STRIKES[k], free = (b.tug.boon?.[team].free ?? 0) > 0, chips = [];
    if (S.shots) chips.push(chip(`${ICONS.dmg}${S.shots}× ${S.dmg}`, '', `${S.shots}× ${S.dmg} ${I[lg].dmg}`));
    if (k === 'emp') chips.push(chip(`${ICONS.speed}×${num(EMP.slow)}`, '', de ? 'Tempo in der Fläche' : 'Speed in the area'), chip(`${ICONS.clock}${EMP.secs} s`, '', `${de ? 'Bremst' : 'Slows'} ${EMP.secs} s`));
    if (k === 'fire') chips.push(chip(`${ICONS.clock}${num(S.shots * 0.5)} s`, '', `${de ? 'Brennt' : 'Burns'} ${num(S.shots * 0.5)} s`));
    chips.push(chip(`${ICONS.range}${metres(S.r, lang)}`, '', `Radius ${metres(S.r, lang)}`), chip(`${ICONS.arrow}${num(S.delay)} s`, '', `${de ? 'Einschlag nach' : 'Lands after'} ${num(S.delay)} s`), chip(`${ICONS.again}${num(S.cool)} s`, '', `${de ? 'Lädt neu' : 'Recharges'} ${num(S.cool)} s`), keyChip('blast:' + k));
    return win({ pic: art(k), title: sw(k)[0], ...lineOf(node, de ? 'Klick, dann aufs Feld' : 'Click, then the field'), vis: chips.join(''), price: free ? b_.free : `${S.price} $`, poor: !free && b.money[team] < S.price });
  }
  function keepInfo(node, b) {
    const me_ = b.tug.keep[team], K = TUG.keep, full = me_.level >= 4, next = me_.level + 1, choose = me_.level === 1, dir = me_.dir, chips = [];
    const life = (hp) => hp && chips.push(chip(`${ICONS.hp}+${hp.toLocaleString(lang)}`, 'tg-good', `+${hp.toLocaleString(lang)} ${I[lg].hp}`));
    const roof = (x) => chips.push(chip(`${ICONS.dmg}${de ? 'Dach' : 'Roof'} ×${num(x)}`, 'tg-good', `${de ? 'Dachwaffen Schaden' : 'Roof guns damage'} ×${num(x)}`));
    if (choose) for (const d of KEEP_DIRS) chips.push(chip(words[d][0]));
    else if (!full && next === 1) { life(K.hp.base); roof(K.dmg); }
    else if (!full) {
      life(K.hp[dir][next]);
      if (dir === 'wall') {
        if (next === 2) chips.push(chip(`${ICONS.again}+${K.repair.rate[next]}/s`, 'tg-good', de ? 'repariert sich' : 'repairs itself'));
        if (next === 3) chips.push(chip(`${ICONS.men}${K.towers.n}× ${de ? 'Turm' : 'tower'}`, 'tg-good'));
        if (next === 4) chips.push(chip(`${ICONS.clock}${secsOf(K.seal.ticks)} s ${de ? 'unverwundbar' : 'untouchable'}`, 'tg-good'));
      } else if (dir === 'guns') {
        roof(K.guns.dmg[next]);
        if (next === 2) chips.push(chip(de ? 'Dachwaffen gratis' : 'roof guns free', 'tg-good'));
        if (next === 3) chips.push(chip(`${ICONS.range}+`, 'tg-good', de ? 'mehr Reichweite' : 'more range'));
        if (next === 4) chips.push(chip(`${ICONS.dmg}${K.salvo.damage} / ${secsOf(K.salvo.every)} s`, 'tg-good', de ? 'Granatsalve' : 'shell salvo'));
      } else {
        if (next === 2) chips.push(chip(`${ICONS.speed}−${Math.round((1 - K.mast.factor) * 100)}&nbsp;%`, 'tg-good', de ? 'Gegner am Boden langsamer' : 'slows ground enemies'));
        if (next === 3) chips.push(chip(`${ICONS.dmg}${K.arc.n}× ${K.arc.damage}`, 'tg-good', de ? 'Blitze' : 'arcs'), chip(`+${num(K.pay * b.tug.pay[team])} $ / s`, 'tg-good'));
        if (next === 4) chips.push(chip(`${ICONS.dmg}${K.coil.n}× ${K.coil.damage}`, 'tg-good', de ? 'Gewitter' : 'storm'), chip(`${ICONS.clock}${secsOf(K.coil.hold)} s ${de ? 'Halt' : 'hold'}`, 'tg-good', de ? 'Fahrzeuge stehen' : 'vehicles freeze'));
      }
    }
    if (!full) chips.push(timeChip(K.build, de ? 'Bauzeit' : 'Build time'));
    chips.push(keyChip('keep'));
    const title = full ? keepName(4, dir, lang) : choose ? (de ? 'Richtung wählen' : 'Choose a direction') : keepName(next, dir, lang);
    const text = full ? k_.top : me_.done ? k_.building(Math.ceil((me_.done - b.tick) / 60)) : choose ? (de ? 'Fest für die Partie' : 'Fixed for the match') : de ? 'Stärkt dein Haus' : 'Strengthens your house';
    const cost = full || me_.done ? 0 : K.price[next];
    return win({ pic: art('hq'), title, ...(me_.done ? { line: esc(text) } : lineOf(node, text)), vis: chips.join(''), price: cost ? `${cost} $` : '', poor: b.money[team] < cost });
  }
  function breakerInfo(node, b) {
    const me_ = b.tug.keep[team], B_ = TUG.breaker, wait = me_.brkAt - b.tick;
    return win({
      pic: art('plz'), title: k_.breaker, ...(me_.brk ? { line: k_.soon } : lineOf(node, wait > 0 ? k_.ready(Math.ceil(wait / 60)) : de ? 'Schießt nur aufs Haus' : 'Shoots only at the house')),
      vis: chip(`${ICONS.dmg}${B_.damage.toLocaleString(lang)} / ${secsOf(B_.every)} s`, 'tg-good') + chip(`${ICONS.lock}${de ? 'Dach' : 'Roof'} ${secsOf(B_.stun)} s`, '', de ? `legt Dachaufbauten ${secsOf(B_.stun)} s lahm` : `stuns the roof works for ${secsOf(B_.stun)} s`) + chip(`${ICONS.men}${de ? 'max.' : 'max'} ${B_.alive}`) + keyChip('breaker'),
      price: `${B_.price} $`, poor: b.money[team] < B_.price,
    });
  }
  function sealInfo(node, b) {
    const me_ = b.tug.keep[team], S = TUG.keep.seal;
    return win({
      pic: SHIELD, title: k_.seal, ...lineOf(node, me_.seal > b.tick ? k_.sealed(Math.ceil((me_.seal - b.tick) / 60)) : de ? 'Haus nimmt keinen Schaden' : 'Your house takes no damage'),
      vis: timeChip(S.ticks, de ? 'Dauer' : 'Duration') + chip(`${ICONS.again}${secsOf(S.cool)} s`, '', `${de ? 'Lädt neu' : 'Recharges'} ${secsOf(S.cool)} s`) + chip(`${ICONS.dmg}${k_.breaker} ½`, '', de ? 'Mauerbrecher: halber Schaden' : 'Wall breakers: half damage') + keyChip('seal'),
    });
  }
  function wireInfo(node, b) {
    const s = b.tug.fence[team], rest = Math.max(0, s.lockUntil - b.tick), W_ = TUG.v2.wire;
    return win({
      pic: art('wire'), title: s.up ? w_.down : w_.up, ...lineOf(node, de ? 'Bremst auch deine' : 'Slows your own too'),
      vis: chip(`${ICONS.speed}×${num(W_.factor)}`, '', de ? 'Tempo im Draht' : 'Speed in the wire') + (rest ? chip(`${ICONS.lock}${Math.ceil(rest / 60)} s`, 'tg-bad') : timeChip(W_.cool, de ? 'danach gesperrt' : 'then locked')) + chip(s.up ? w_.isUp : w_.isDown) + keyChip('wire'),
    });
  }
  function fortInfo(k, node, b) {
    const built = !!b.tug.forts[team][k], n = cardNumbers(k, !!b.tug.v2), chips = [];
    if (n.hp) chips.push(chip(`${ICONS.dmg}${Math.round(n.dmg).toLocaleString(lang)} /s`, '', `${I[lg].dmg} ${Math.round(n.dmg)} /s`));
    if (n.range) chips.push(chip(`${ICONS.range}${metres(n.range, lang)}`, '', `${I[lg].range} ${metres(n.range, lang)}`));
    return win({
      pic: art(k), title: tugName(k, lang), ...lineOf(node, built ? t.built : armed === k ? t.build : de ? '2. Klick baut' : '2nd click builds'),
      vis: chips.join('') + strongGroup(k), price: built ? '' : `${TUG.fortPrice} $`, poor: b.money[team] < TUG.fortPrice,
    });
  }
  function moreInfo() {
    const list = [...FORTS.map((k) => [art(k), tugName(k, lang)]), ...(keeps ? [[art('plz'), k_.breaker], [SHIELD, k_.seal]] : []), ...(wires ? [[art('wire'), w_.up]] : [])];
    return win({ pic: art('mg'), title: g_.more, line: `${list.length} ${de ? 'Teile fürs Haus' : 'parts for your house'}`, vis: `<div class="tg-grp">${list.map(([a, n]) => mini(a, n)).join('')}</div>` });
  }
  function holdInfo(node, b) {
    const v = momentView(b, team), max = TUG.v2.hold.max, k = cards[0];
    return win({
      pic: art(k), title: v.on ? mo.go : mo.hold, ...lineOf(node, v.on ? (de ? 'Klick: alle los' : 'Click: send all') : de ? '2. Klick: alle los' : '2nd click: send all'),
      vis: pips(v.stored, max, `${v.stored} ${mo.slot}`) + `<span class="tg-lbl">${de ? 'höchstens' : 'max'} ${max}</span><span class="tg-good tg-arrow">${ICONS.arrow}</span><div class="tg-grp">${Array.from({ length: max + 1 }, () => mini(art(k), tugName(k, lang))).join('')}</div>` + keyChip('hold'),
    });
  }
  function rushInfo(node, b) {
    const v = momentView(b, team), R_ = TUG.v2.rush, part = Math.round(Math.max(0, Math.min(1, v.meter)) * 50) * 2;
    return win({
      pic: `<i class="tg-glyph">${ICONS.swords}</i>`, title: v.rushLeft ? mo.running : mo.rush, ...(v.rushLeft ? { line: mo.left(v.rushLeft) } : { line: v.full ? mo.full : de ? 'Lädt durch Siege' : 'Fills with kills' }),
      vis: `<span class="tg-bar" role="img" aria-label="${part} %"><span style="width:${part}%"></span></span>` + chip(`${ICONS.speed}${de ? 'Lauf' : 'Walk'} ×${num(R_.factor)}`, 'tg-good') + chip(`${ICONS.rate}${de ? 'Feuer' : 'Fire'} ×${num(R_.factor)}`, 'tg-good') + timeChip(R_.ticks, de ? 'Dauer' : 'Duration') + keyChip('rush'),
    });
  }
  function describe(node) {
    const d = node.dataset, b = state(), unit = d.buy ?? d.less ?? d.lvl;
    const shown_ = unit ? root.querySelector(`[data-buy="${unit}"]`)?.parentNode : null; // the tile the window speaks of is framed
    for (const c of root.querySelectorAll('.tg-card.tg-shown')) if (c !== shown_) c.classList.remove('tg-shown');
    shown_?.classList.add('tg-shown');
    if (d.buy || d.less) return unitInfo(unit, node, b);
    if (d.lvl) return lvlInfo(d.lvl, node, b);
    if (node.classList.contains('tg-worker')) return workerInfo(node, b);
    if (node.classList.contains('tg-stufe')) return tierInfo(+d.n, node, b);
    if (d.blast) return strikeInfo(d.blast, node, b);
    if (d.keep) return keepInfo(node, b);
    if (d.breaker) return breakerInfo(node, b);
    if (d.seal) return sealInfo(node, b);
    if (d.wire && node.classList.contains('tg-part')) return wireInfo(node, b);
    if (d.fort) return fortInfo(d.fort, node, b);
    if (d.more) return moreInfo();
    if (d.back) return win({ pic: `<i class="tg-glyph tg-to-left">${ICONS.arrow}</i>`, title: de ? 'Zurück' : 'Back', line: de ? 'zu den Truppen' : 'to the troops' });
    if (d.hold) return holdInfo(node, b);
    if (d.rush) return rushInfo(node, b);
    return null;
  }
  // the name at the pointer over a card (the numbers stand in the window above the bar)
  const pop = document.createElement('div'); pop.className = 'tg-pop'; pop.hidden = true; el.append(pop);
  let popKey = null;
  const popHide = () => { popKey = null; pop.hidden = true; };
  function popMove(e) {
    const node = e.pointerType === 'touch' ? null : e.target.closest?.('[data-buy]');
    if (!node) return popHide();
    const k = node.dataset.buy;
    if (popKey !== k) { popKey = k; pop.textContent = tugName(k, lang); }
    pop.hidden = false;
    const w = pop.offsetWidth, h = pop.offsetHeight, box = el.getBoundingClientRect(), at = node.getBoundingClientRect();
    pop.style.left = `${Math.max(4, Math.min(box.width - w - 4, at.left + at.width / 2 - box.left - w / 2))}px`;
    pop.style.top = `${Math.max(4, at.top - box.top - h - 2)}px`;
  }
  root.addEventListener('pointermove', popMove);
  root.addEventListener('pointerleave', popHide);
  root.addEventListener('pointerout', (e) => { if (!e.relatedTarget?.closest?.('[data-buy]')) popHide(); });

  // an enemy clicked on the field: the info window shows it until the next click on the field (or its end)
  let foe = null, downAt = null;
  function pickFoe(x, y) {
    const project = window.hexfront?.project;
    let best = null, near = 46;
    if (project) for (const u of M.b.units) {
      if (u.dead || u.born === undefined || u.team === team) continue;
      const p = project(u.x, u.y, UNITS[u.t].air ? 90 : 14), d = Math.hypot(p[0] - x, p[1] - y);
      if (d < near) { near = d; best = u.id; }
    }
    return best;
  }
  const foeDown = (e) => { downAt = e.button === 0 && e.target === el && !blast && !armed ? [e.clientX, e.clientY] : null; };
  const foeUp = (e) => {
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6) foe = pickFoe(e.clientX, e.clientY);
    downAt = null;
  };
  el.addEventListener('pointerdown', foeDown, true);
  el.addEventListener('pointerup', foeUp);
  function foeWindow() {
    if (foe === null) return null;
    const u = M.b.units.find((x) => x.id === foe);
    if (!u || u.dead) { foe = null; return null; }
    const k = u.w || u.t, kind = kindOf(k), known = TUG_TIER[k] !== undefined, v2 = !!M.b.tug.v2;
    const send = cards.filter((c) => (TUG_TAGS[c] ?? []).includes(COUNTER[kind])).slice(0, 3);
    const hp = Math.max(0, Math.ceil(u.hp)), max = Math.max(1, Math.ceil(u.mh));
    return win({
      pic: art(k), title: tugName(k, lang), tag: g_.foeTag,
      line: `<span class="tg-ghp"><i style="width:${Math.min(100, (100 * hp) / max)}%"></i></span>${hp.toLocaleString(lang)}`,
      vis: (known ? statBars(rows(k, v2)) : '') + (send.length ? `<div class="tg-grp" role="group" aria-label="${g_.send}"><span class="tg-lbl">${g_.send.replace(/ /, '<br>').replace(':', '')}</span>${send.map((c) => mini(art(c), tugName(c, lang))).join('')}</div>` : '')
        + (known ? chip(ROMAN[TUG_TIER[k] - 1], 'tg-tierchip', `${g_.tier} ${ROMAN[TUG_TIER[k] - 1]}`) : ''),
    });
  }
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
  const tell = (why) => { if (!why) return; sound('lack'); say.textContent = why === 'wirecool' ? w_.cool : why === 'rushcool' ? mo.notFull : t.no[why] ?? k_.no[why] ?? l_[why]; say.hidden = false; clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, 1600); };
  const order = (a, quiet) => { // quiet: a repeat of a held button says nothing when it is refused
    const why = M.act(team, a, quiet);
    if (why) { if (!quiet) tell(a.type === 'fence' && why === 'cool' ? 'wirecool' : a.type === 'rush' && why === 'cool' ? 'rushcool' : why); } else sound(a.type === 'queue' ? (a.d < 0 ? 'unorder' : 'order') : a.type === 'hold' || a.type === 'rush' || a.type === 'worker' || a.type === 'breaker' ? 'order' : a.type === 'keep' || a.type === 'seal' || a.type === 'fence' ? 'build' : a.type === 'fort' ? 'build' : 'research');
  };
  const aim = (key) => {
    armed = key;
    if (!SHOW.duel) return;
    const p = key && TUG.forts[key];
    SHOW.duel.aim = p ? { x: team ? M.b.w - TUG.hqX - p.x : TUG.hqX + p.x, y: M.b.ch / 2 + p.y, r: tugStats(statsOf(key), fortKey(key, M.b.tug.keep?.[team])).r } : null;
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
    order({ type: 'blast', key: k, x: Math.round(Math.max(0, Math.min(M.b.w, p[0]))), y: Math.round(Math.max(0, Math.min(M.b.ch, p[1]))) });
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
  /** Draws the three buttons and tells when the enemy builds. */
  function keepFrame(b, why) {
    if (!keeps) return;
    const me_ = b.tug.keep[team], foe = b.tug.keep[1 - team], money = b.money[team], secs_ = (to) => Math.ceil((to - b.tick) / 60);
    const main = $('[data-keep]'), next = me_.level + 1, full = me_.level >= 4;
    set(main.querySelector('b'), full ? g_.voll : me_.done ? k_.building(secs_(me_.done)) : me_.level === 1 ? t.pick : g_.build);
    set(main.querySelector('em'), full || me_.done ? '' : String(TUG.keep.price[next]));
    main.dataset.price = full || me_.done ? '' : String(TUG.keep.price[next]);
    mark(main, b.over ? 'over' : me_.done ? 'building' : full ? 'top' : b.tug.tier[team] < TUG.keep.tierNeed[next] ? 'keeptier' : why(TUG.keep.price[next]), money / TUG.keep.price[next]);
    setTip(main, [full ? keepName(4, me_.dir, lang) : me_.level === 1 ? `${k_.stage(2)}: ${words.wall[0]} · ${words.guns[0]} · ${words.spark[0]}` : `${keepName(next, me_.dir, lang)}: ${keepWhat(next, me_.dir, lang)}`, full ? '' : k_.secs, main.dataset.why].filter(Boolean).join(' · '));
    const brk = $('[data-breaker]'), no = tugCheck(b, team, { type: 'breaker' });
    set(brk.querySelector('small'), me_.brk ? k_.soon : no === 'brkcool' ? k_.ready(secs_(me_.brkAt)) : '');
    brk.dataset.price = String(TUG.breaker.price);
    mark(brk, no, money / TUG.breaker.price); setTip(brk, [k_.breaker, k_.breakerTip, brk.dataset.why].filter(Boolean).join(' · '));
    const seal = $('[data-seal]'), sealNo = tugCheck(b, team, { type: 'seal' });
    set(seal.querySelector('small'), me_.seal > b.tick ? k_.sealed(secs_(me_.seal)) : b.tick < me_.sealAt ? k_.ready(secs_(me_.sealAt)) : '');
    set(seal.querySelector('em'), sealNo ? g_.blocked : g_.ready);
    mark(seal, sealNo); setTip(seal, [k_.seal, k_.sealTip, seal.dataset.why].filter(Boolean).join(' · '));
    if (me_.level !== 1 || me_.done || shown) choose(false);
    else for (const d of root.querySelectorAll('[data-dir]')) d.classList.toggle('tg-no', money < TUG.keep.price[2]);
    const building = foe.done ? foe.level + 1 : 0;
    if (building > foeSeen) { // an announcement for what the other side builds
      foeSeen = building;
      const up = $('.tg-levelup'); up.textContent = k_.foe(keepName(building, foe.dir, lang)); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 2600);
    }
  }

  /** "Dein Moment": save up the deliveries (a second press sends them all), and the assault. */
  const momentOrder = (id) => {
    if (!moments || shown || M.f.over) return;
    order(id === 'hold' ? { type: 'hold', on: !state().tug.hold[team].on } : { type: 'rush' });
  };
  function momentFrame(b) {
    if (!moments) return;
    const v = momentView(b, team), keyLine = (id) => (cap(id) ? `${t.keyWord} ${cap(id)}` : '');
    const save = $('[data-hold]'), storm = $('[data-rush]');
    set(save.querySelector('b'), v.on ? mo.go : mo.hold);
    save.querySelectorAll('.tg-slots s').forEach((s, i) => { s.classList.toggle('tg-full', i < v.stored); });
    save.classList.toggle('tg-on', v.on);
    mark(save, b.over ? 'over' : null);
    save.dataset.kind = keyLine('hold');
    setTip(save, [...tips.hold, save.dataset.why].filter(Boolean).join(' · '));
    set(storm.querySelector('b'), v.rushLeft ? mo.running : v.full ? mo.ready : mo.rush);
    storm.querySelector('.tg-meter u').style.transform = `scaleX(${Math.max(0, Math.min(1, v.meter)).toFixed(3)})`;
    storm.classList.toggle('tg-go', v.full && !b.over);
    storm.classList.toggle('tg-running', !!v.rushLeft);
    mark(storm, b.over ? 'over' : v.full || v.rushLeft ? null : 'rushcool');
    storm.dataset.kind = keyLine('rush');
    setTip(storm, [...tips.rush, v.rushLeft ? mo.left(v.rushLeft) : '', storm.dataset.why].filter(Boolean).join(' · '));
  }

  /** The wire button: what a press does, and the seconds it is still locked. */
  function wireFrame(b) {
    const node = wires && $('[data-wire]'), s = node && b.tug.fence?.[team];
    if (!s) return;
    const rest = Math.max(0, s.lockUntil - b.tick), why = tugCheck(b, team, { type: 'fence' }), secs_ = `${Math.ceil(rest / 60)} s`;
    set(node.querySelector('em'), rest ? secs_ : s.up ? g_.wireOff : g_.wireOn);
    node.classList.toggle('tg-strung', !!s.up);
    mark(node, why === 'cool' ? 'wirecool' : why);
    if (rest) node.style.setProperty('--left', Math.min(1, rest / WIRE_LOCK).toFixed(3));
    node.classList.toggle('tg-locked', !!rest);
    setTip(node, [s.up ? w_.down : w_.up, s.up ? w_.isUp : w_.isDown, w_.hint, rest ? secs_ : '', cap('wire') ? `${t.keyWord} ${cap('wire')}` : '', node.dataset.why].filter(Boolean).join(' · '));
  }

  // the bonus draw: a countdown, then the reels; it takes no clicks and no keys and goes by itself
  const soon = $('.tg-soon'), prize = $('.tg-bonus'), memo = {};
  let bonusT = [];
  const info = (k) => ({ icon: BONUS_ICONS[k] ?? '🎁', label: TUG_BONUS.pool[k]?.[lang === 'de' ? 'de' : 'en'] ?? String(k) });
  const symbol = (k) => `<s><var>${info(k).icon}</var></s>`;
  function drawBonus(keys) {
    bonusT.forEach(clearTimeout); bonusT = [];
    const sides = [team, 1 - team].filter((s) => keys[s]);
    if (!sides.length) return;
    prize.innerHTML = `<strong>${b_.bonus}</strong>` + sides.map((s) => `<figure class="${s === team ? 'tg-own' : 'tg-theirs'}"><em>${s === team ? b_.you : b_.foe}</em><div>${symbol(keys[s])}</div><figcaption>${info(keys[s]).label}</figcaption></figure>`).join('');
    prize.hidden = false;
    prize.querySelectorAll('figure').forEach((fig, i) => {
      const land = () => { fig.classList.remove('tgr-spin'); fig.classList.add('tgr-land'); };
      if (still()) return;
      const ms = 1600 + i * 600, k = keys[sides[i]], pool = Object.keys(TUG_BONUS.pool);
      fig.classList.add('tgr-spin');
      const off = reel(fig.querySelector('div'), [k, ...Array.from({ length: 11 }, (_, n) => pool[(n + i) % pool.length])].map(symbol), ms);
      bonusT.push(setTimeout(() => { off(); land(); if (sides[i] === team) sound('sitshow'); }, ms));
    });
    bonusT.push(setTimeout(() => { prize.hidden = true; }, 6000));
  }
  function bonusFrame() {
    const { count, drawn } = bonusStep(memo, M.b.tug.bonus, M.b.tick);
    if (drawn && !M.f.over) drawBonus(drawn);
    const on = count > 0 && !M.f.over;
    if (soon.hidden === on) soon.hidden = !on;
    if (on) set(soon.querySelector('b'), String(count));
  }

  /** What runs for the own side: the next delivery doubled, more damage for a while (bonus draw), the speed of the own kill run. */
  function boonFrame(b) {
    const boon = b.tug.boon?.[team], rage = boon ? Math.ceil((boon.rage - b.tick) / 60) : 0;
    const twice = $('.tg-twice'), more = $('.tg-rage'), name = (k) => info(k).label;
    const combo = b.tug.combo?.[team], fast = $('.tg-speed'), pct = combo?.level > 0 && b.tick < combo.until ? comboView(combo, b.tick).pct : 0;
    fast.hidden = !pct;
    if (pct) { set(fast, `» +${pct} %`); fast.setAttribute('aria-label', `${b_.speed} +${pct} %`); }
    twice.hidden = !boon?.double; more.hidden = !(rage > 0);
    if (!twice.hidden) { set(twice, BONUS_ICONS.double); setTip(twice, name('double')); }
    if (rage > 0) { set(more, `${BONUS_ICONS.rage} ${rage} s`); setTip(more, name('rage')); }
  }

  function window_(kind, title, buttons) {
    shown = kind; screen.hidden = !kind; if (!kind) return;
    screen.querySelector('.tg-recap').innerHTML = ''; screen.classList.remove('tg-end');
    screen.querySelector('h2').textContent = title;
    screen.querySelector('p').textContent = '';
    screen.querySelector('ul').hidden = kind !== 'help';
    screen.querySelector('footer').innerHTML = buttons.map(([act, label, hot]) => `<button type="button" data-hud="${act}"${hot ? ' class="tg-hot"' : ''}>${label}</button>`).join('');
    screen.querySelector(buttons[0][0] ? 'button' : 'h2')?.focus();
  }
  // held mouse button or key: the same order again and again
  const hold = createHold();
  let repeated = false; // the held button has repeated: the click that follows the release is not one more order
  const buy = (k, back, bulk, quiet) => { if (shown || M.f.over) return hold.stop(); order(buyOrder(k, back, bulk), quiet); };
  const fromKey = () => { partsOpen = false; }; // a card key closes the parts of the house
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
    if (on) screen.querySelector('ul').innerHTML = [...t.rules.map(secs), ...(lvls ? [l_.rule] : []), ...(keeps ? [k_.rule] : []), t.lateRule(late), ...(M.b.tug.v2 ? [lang === 'de' ? 'In der Verlängerung sind Minen, Brandgraben und Damm für beide aus.' : 'In overtime mines, fire trench and dam are off for both.'] : [])].map((r) => `<li>${r}</li>`).join('');
    else el.focus({ preventScroll: true });
  };
  const end = (title) => {
    letGo(); aim(null); const v2 = !!M.b.tug.v2;
    window_('end', title, online ? [['again', v2 ? t.once : t.rematch, true], ['menu', t.menu]] : [['again', v2 ? t.once : t.again, true], ...(M.ghost ? [] : [['cards', lvls ? l_.level : t.cards]]), ['menu', t.menu]]);
    const sec = Math.floor(M.b.tick / 60), hp = M.b.tug.hq.map((id) => Math.max(0, Math.ceil(M.b.units.find((u) => u.id === id).hp)).toLocaleString(lang));
    screen.querySelector('p').textContent = `${t.time} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${t.own} ${hp[team]} · ${t.foe} ${hp[1 - team]}`;
    if (!v2) return;
    screen.classList.add('tg-end');
    screen.querySelector('.tg-recap').innerHTML = '<p class="tg-pair" hidden></p>' + recapHtml(M.b, { team, winner: M.f.over ? M.f.over.winner : 1 - team, foe: foeName(), lang: lang === 'de' ? 'de' : 'en', name: (k) => tugName(k, lang), colors: [current.own, current.enemy] });
    pairFrame();
  };
  const foeName = () => (online ? M.session.names[1 - team] || t.foe : M.ghost ? t.ghost : t.cpu);
  const pcView = createTugPc(el, root, M, { own: (online && M.session.names[team]) || localStorage.getItem('wf_name') || t.own, foe: foeName(), name: (k) => tugName(k, lang), art: art(lo[0]), fit: fitArt });
  /** The balance of the two accounts; it comes once the room has counted the match. */
  const pairFrame = () => {
    const node = screen.querySelector('.tg-pair'); if (!node) return;
    const text = online ? pairLine(M.pair, M.session.names, team, lang === 'de' ? 'de' : 'en') : '';
    set(node, text); node.hidden = !text;
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (!d.fort) aim(null);
    if (d.keep) keepNext();
    else if (d.breaker) order({ type: 'breaker' });
    else if (d.seal) order({ type: 'seal' });
    else if (d.wire) order({ type: 'fence' });
    else if (d.hold) momentOrder('hold');
    else if (d.rush) momentOrder('rush');
    else if (d.dir) pickDir(d.dir);
    else if (d.shut) choose(false);
    else if (d.more) partsOpen = !partsOpen;
    else if (d.back) partsOpen = false;
    else if (d.lvl) order({ type: 'lvl', key: d.lvl });
    else if (d.blast) take(d.blast);
    else if (d.buy || d.less) { if (!repeated || !e.detail) order(buyOrder(d.buy ?? d.less, !!d.less, e.shiftKey)); repeated = false; }
    else if (d.worker) order({ type: 'worker' });
    else if (d.workerup) order({ type: 'workerup' });
    else if (d.up) { if (+d.up === state().tug.tier[team] + 1) order({ type: 'tierup' }); else tell('level'); }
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
  /** The action of an own key binding; the standard keys keep their own way below. */
  function run(id, e) {
    const [kind, k] = id.split(':'), live = !shown && !M.f.over;
    if (kind === 'card') {
      if (e.repeat || !live) return;
      const back = e.altKey, bulk = e.shiftKey;
      aim(null); fromKey(); buy(k, back, bulk);
      hold.start(e.code, () => buy(k, back, bulk, true));
    } else if (e.repeat) return;
    else if (kind === 'blast') { if (live) take(k); }
    else if (id === 'pause') { if (online) quit(); else halt(shown !== 'pause'); }
    else if (!live) return;
    else if (id === 'flood') el.querySelector(`button.tg-tank[data-team="${team}"]`)?.click();
    else if (id === 'dam') el.querySelector('[data-dam]')?.click();
    else if (id === 'hold' || id === 'rush') momentOrder(id);
    else { aim(null); if (id === 'wire') { if (wires) order({ type: 'fence' }); } else if (keeps) { if (id === 'keep') keepNext(); else order({ type: id }); } }
  }
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const mine = lookup(std, own.own, e.code); // null: the standard stays
    if (mine !== null) { e.preventDefault(); e.stopImmediatePropagation(); if (mine) run(mine, e); return; }
    const k = cardOfKey(e.code, cards);
    if (k) {
      e.preventDefault();
      if (e.repeat || shown || M.f.over) return; // our own repeat, not the one of the keyboard
      const back = e.altKey, bulk = e.shiftKey;
      aim(null); fromKey(); buy(k, back, bulk);
      hold.start(e.code, () => buy(k, back, bulk, true));
      return;
    }
    if (e.altKey) return;
    const at = BLAST_KEYS.indexOf(e.code);
    if (at >= 0 && strikes[at]) { e.preventDefault(); if (!e.repeat && !shown && !M.f.over) take(strikes[at]); return; }
    if (blast && e.key === 'Escape') { e.preventDefault(); take(blast); return; }
    if (wires && e.key.toLowerCase() === 'r' && !shown && !M.f.over) { e.preventDefault(); if (!e.repeat) { aim(null); order({ type: 'fence' }); } return; }
    if (moments && (e.code === 'KeyQ' || e.code === 'KeyE') && !shown && !M.f.over) { e.preventDefault(); if (!e.repeat) { aim(null); momentOrder(e.code === 'KeyQ' ? 'hold' : 'rush'); } return; }
    if (keeps && !shown && !M.f.over) {
      const c = e.key.toLowerCase(), dir = KEEP_DIRS['jkl'.indexOf(c)];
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
  el.addEventListener('keydown', key, true); // before tug-view.js: an own binding takes the key from its standard

  return {
    frame() {
      const b = state(), money = b.money[team], tier = b.tug.tier[team];
      const sec = Math.floor(M.b.tick / 60), over = M.b.tick >= TUG.overtime;
      set(clock, `${over ? t.over + ' ' : ''}${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
      clock.classList.toggle('tg-late', over);
      setTip(clock, over ? t.late : t.lateSoon(late), `${clock.textContent}. ${over ? t.late : t.lateSoon(late)}`);
      if (over && !warned) { warned = true; const up = $('.tg-levelup'); up.textContent = t.late + (M.b.tug.v2 ? (lang === 'de' ? ' · Minen, Graben und Damm sind aus' : ' · mines, trench and dam are off') : ''); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 5000); }
      front();
      const { rest, span } = tugDue(M.b);
      takt.style.transform = `scaleX(${1 - rest / span})`;
      set(left, `${t.next} ${Math.ceil(rest / 60)} s`);
      $('.tg-goal').hidden = M.b.tick >= takt_ || M.b.over; // the goal of the match, until the first delivery
      if (tier > tierSeen) { // a tier is a level up: a banner over the lane, and its troops are shown
        tierSeen = tier;
        const up = $('.tg-levelup'); up.textContent = t.level(tier); up.hidden = false; clearTimeout(upT); upT = setTimeout(() => { up.hidden = true; }, 2600);
      }
      const win = document.getElementById('optwin'), open = !!win && !win.hidden; // the options of the game over the match
      if (open !== optOpen) {
        optOpen = open;
        if (open) { letGo(); aim(null); infoWin.hide(); if (!online && !shown && !M.f.over) { optPaused = true; pause(true); } }
        else { if (optPaused) { optPaused = false; pause(false); } el.focus({ preventScroll: true }); }
      }
      // a button that hid itself lets the focus fall on the body: the keys would be lost
      if (!shown && document.activeElement === document.body) el.focus({ preventScroll: true });
      set($('.tg-money'), `${Math.floor(money)} ${t.money}`);
      set($('.tg-rate'), `+${tugRate(b, team).toLocaleString(lang, { maximumFractionDigits: 1 })} / s`);
      const workers = b.workers[team], next = tugNextUp(b, team), levels = b.tug.wl[team];
      const gain = (lv) => (TUG.workerIncome * 2 ** (lv - 1) * b.tug.pay[team]).toLocaleString(lang, { maximumFractionDigits: 1 });
      const hire = $('.tg-worker'), full = workers >= TUG.maxWorkers, why = (need, max) => (b.over ? 'over' : max || (money < need ? 'money' : null));
      // one button for the workers: first it buys them, once all are there it improves them (from tier 2 on)
      const max = full && levels.length && Math.min(...levels) >= 4;
      hire.classList.toggle('tg-up', full);
      if (full) { delete hire.dataset.worker; hire.dataset.workerup = '1'; } else { delete hire.dataset.workerup; hire.dataset.worker = '1'; }
      hire.dataset.head = full ? g_.upWorker : g_.buyWorker;
      const have = !full ? workers : next ? levels.filter((l) => l >= next.level).length : TUG.maxWorkers, dots = pips(have, TUG.maxWorkers, g_.of(have, TUG.maxWorkers));
      if (hire.dataset.dots !== dots) { hire.dataset.dots = dots; hire.querySelector('span').innerHTML = dots; }
      const wprice = !full ? R.workerPrice : next ? next.price : 0;
      set(hire.querySelector('em'), wprice ? String(wprice) : max ? g_.done : g_.from(tier + 1));
      hire.dataset.price = wprice ? String(wprice) : '';
      mark(hire, !full ? why(R.workerPrice) : b.over ? 'over' : next ? why(next.price) : max ? 'top' : 'level', wprice ? money / wprice : 0);
      // the head of each tier: its name, or the button that unlocks it
      for (const btn of root.querySelectorAll('.tg-stufe')) {
        const n = +btn.dataset.n, open = n <= tier;
        btn.classList.toggle('tg-unlock', !open); btn.parentNode.classList.toggle('tg-locked', !open);
        if (open) { delete btn.dataset.up; btn.classList.remove('tg-no', 'tg-blocked'); btn.removeAttribute('aria-disabled'); btn.dataset.why = ''; }
        else { btn.dataset.up = String(n); mark(btn, n === tier + 1 ? why(R.tierPrice[n]) : b.over ? 'over' : 'level', money / R.tierPrice[n]); }
        const label = open ? `<span>${ROMAN[n - 1]}</span>` : `${LOCK}<span>${ROMAN[n - 1]}</span>`;
        if (btn.dataset.label !== label) { btn.dataset.label = label; btn.querySelector('b').innerHTML = label; }
        set(btn.querySelector('em'), open ? '' : String(R.tierPrice[n]));
        btn.dataset.price = open ? '' : String(R.tierPrice[n]);
        btn.dataset.head = open ? `${k_.stage(n)}: ${g_.word[n - 1]}` : t.unlock(n);
        setTip(btn, [btn.dataset.head, open ? '' : t.unlockTip(n), lo.filter((k) => TUG_TIER[k] === n).map((k) => tugName(k, lang)).join(', '), btn.dataset.why].filter(Boolean).join(' · '));
      }
      $('.tg-sets').hidden = partsOpen; $('.tg-parts').hidden = !partsOpen; $('.tg-partshead').hidden = !partsOpen;
      const more = $('.tg-more'); more.classList.toggle('tg-sel', partsOpen);
      set(more.querySelector('s'), partsOpen ? '◀' : '▸');
      setTip(more, `${g_.more} · ${g_.moreText}`); setTip($('.tg-back'), g_.back);
      for (const buy of root.querySelectorAll('[data-buy]')) {
        const k = buy.dataset.buy, n = b.queue[team][k] ?? 0, badge = buy.querySelector('b');
        set(badge, `×${n}`); badge.hidden = !n; badge.setAttribute('aria-label', g_.badge(n));
        buy.parentNode.querySelector('.tg-less').hidden = !n;
        mark(buy, why(tugPrice(b, k), TUG_TIER[k] > tier ? 'tier' : tugBanned(b, k)), money / tugPrice(b, k));
        setTip(buy, [tugName(k, lang), `${tugPrice(b, k)} ${t.money}`, buy.dataset.why].filter(Boolean).join(' · '));
        setTip(buy.parentNode.querySelector('.tg-less'), `${t.less}: ${tugName(k, lang)} · ${backTip(k)}`, `${t.less}: ${tugName(k, lang)} · ${backTip(k)}`);
      }
      for (const node of root.querySelectorAll('[data-blast]')) {
        const k = node.dataset.blast, v = strikeView(b, team, k), wait = node.querySelector('b');
        wait.hidden = v.wait <= 0; if (v.wait > 0) set(wait, `${v.wait} s`);
        node.dataset.kind = [g_.strike, cap('blast:' + k) ? `${t.keyWord} ${cap('blast:' + k)}` : ''].filter(Boolean).join(' · ');
        node.dataset.price = v.free ? '' : String(TUG_STRIKES[k].price);
        setTip(node, [sw(k)[0], g_.click, sw(k)[1], node.dataset.why].filter(Boolean).join(' · '));
        set(node.querySelector('em'), v.free ? `${b.tug.boon[team].free}× ${b_.free}` : String(TUG_STRIKES[k].price)); // one shared stock for all strikes
        node.classList.toggle('tg-free', v.free);
        mark(node, v.why, money / TUG_STRIKES[k].price);
      }
      for (const up of root.querySelectorAll('[data-lvl]')) {
        const k = up.dataset.lvl, lv = b.tug.lvl[team][k] ?? 1;
        const text = `${lv >= TUG_LVL.max ? '' : ICONS.up}${pips(lv, TUG_LVL.max)}`;
        up.dataset.price = lv >= TUG_LVL.max ? '' : String(lvlPrice(k, lv + 1));
        up.dataset.head = `${g_.stronger}: ${tugName(k, lang)}`;
        if (up.dataset.lv !== String(lv)) { up.dataset.lv = lv; up.innerHTML = text; }
        mark(up, b.over ? 'over' : lv >= TUG_LVL.max ? 'maxlvl' : TUG_TIER[k] > tier ? 'tier' : money < lvlPrice(k, lv + 1) ? 'money' : null, money / lvlPrice(k, lv + 1));
        setTip(up, [tugName(k, lang), lv >= TUG_LVL.max ? l_.max : l_.tip(lv + 1, tugName(k, lang)), up.dataset.why].filter(Boolean).join(' · '));
      }
      for (const f of root.querySelectorAll('[data-fort]')) {
        const k = f.dataset.fort, built = !!b.tug.forts[team][k];
        set(f.querySelector('em'), built ? t.built : armed === k ? t.build : String(TUG.fortPrice));
        f.classList.toggle('tg-built', built); f.classList.toggle('tg-armed', armed === k);
        if (!built) mark(f, why(TUG.fortPrice), money / TUG.fortPrice); else { f.classList.remove('tg-no'); f.removeAttribute('aria-disabled'); f.dataset.why = t.no.built; f.dataset.have = '0'; f.style.setProperty('--have', 0); }
        f.dataset.price = built ? '' : String(TUG.fortPrice);
        setTip(f, [cardTip(k, lang, !!M.b.tug.v2), (TUG_TAGS[k] ?? []).map((x) => I[lang === 'de' ? 'de' : 'en'].tags[x]).join(', '), f.dataset.why].filter(Boolean).join(' · '));
      }
      keepFrame(b, why);
      wireFrame(b);
      momentFrame(b);
      plates.frame(b, !!M.f.over);
      boonFrame(b);
      bonusFrame();
      setTip(hire, [hire.dataset.head, full ? t.upTip(gain(next ? next.level - 1 : 1)) : t.workerTip(R.workerPrice, gain(1)), hire.dataset.why].filter(Boolean).join(' · '));
      el.style.setProperty('--tg-bar', `${$('.tg-bottom').offsetHeight}px`);
      infoWin.frame();
      if (M.f.over) letGo();
      if (M.f.over && shown !== 'end') { // a moment to see the house fall
        endAt ||= performance.now() + 1800;
        if (performance.now() >= endAt) end(M.f.over.winner === null ? t.draw : M.f.over.winner === team ? t.win : t.lose);
        else if (shown === 'pause' || shown === 'quit') window_('');
      }
      if (online && shown === 'end') { // the rematch needs both
        const s = M.session, btn = screen.querySelector('[data-hud="again"]'), gone = s.online[1 - team] === false;
        const v2 = !!M.b.tug.v2, offer = !!s.again[1 - team];
        set(btn, gone ? t.foeLeft : s.again[team] ? t.rematchWait : offer ? (v2 ? t.wants(foeName()) : t.rematchOffer) : v2 ? t.once : t.rematch);
        btn.classList.toggle('tg-glow', v2 && offer && !s.again[team] && !gone);
        pairFrame();
        btn.disabled = gone || !!s.again[team];
      }
    },
    dispose() {
      el.removeEventListener('pointerdown', foeDown, true); el.removeEventListener('pointerup', foeUp); pop.remove();
      el.removeEventListener('pointermove', aimMove); el.removeEventListener('pointerdown', aimDown, true); el.classList.remove('tg-aiming');
      clearTimeout(sayT); clearTimeout(upT); bonusT.forEach(clearTimeout);
      el.removeEventListener('pointerdown', off);
      el.removeEventListener('keydown', key, true);
      pcView.dispose(); infoWin.dispose(); keyTab.dispose(); if (window.hfKeyTab === keyTab) delete window.hfKeyTab;
      letGo();
      removeEventListener('pointerup', release); removeEventListener('pointercancel', release);
      removeEventListener('keyup', keyUp); removeEventListener('blur', letGo); document.removeEventListener('visibilitychange', letGo);
      if (SHOW.duel) SHOW.duel.aim = null;
      root.remove();
    },
  };
}