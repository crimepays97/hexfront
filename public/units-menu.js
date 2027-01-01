// units-menu.js - "Einheiten" in the main menu: every card of the game with its picture, price and numbers. Everything comes from the game's own data
// (rt-cards.js, card-tip.js), so a new unit or a changed number shows up here by itself. German and English.
import { cardIn, homeOf, WIKI_CARDS, FORT_CARDS, FORT_FACTION, tierIn, TIER_PLACES, RESEARCH_FACTIONS, TAC_FACTIONS, spotBase, byPrice, priceIn, chipPrice, scrapPrice, cardName, unitPrice, unitChips, unitScrap } from './rt-cards.js';
import { kmh, metres } from './metres.js';
import { ALT_RES } from './squad.js';
import { WALL_CARDS, isWall } from './wall.js';
import { RT, workerPrice, oilSellOf } from './rt.js';
import { FACTION_IDS, FACTION_SOON, FACTIONS, LORE, DIFF_TXT, facMods, logoSvg } from './factions.js';
import { researchTree, researchClick, drawLines, mountModel } from './research-view.js';
import { createCardModel } from './card-model.js';
import { cardTip, cardStats, fortPrice, levelSwitch, buildTip, unitLevels, levelMark } from './card-tip.js';
import { FORT_KINDS } from './sim.js';
import { statTag, initStatHint, statIcon } from './stat-icons.js';
import { GUNSHIP, NUKE, UNITS, BOSS, speedAlt } from './sim.js';
import { bossShare } from './houses.js';
import { VIP_W, vipText } from './vip.js';
import { MONEY_UNITS, picOf, usdMark } from './hotbar.js';
import { yardText } from './yard.js';
import { stageable } from './unit-stage.js';
import { isSite, siteSwitch, sitesOf, siteText, townAsset, TOWN_SITES } from './site-info.js';
import { SIT_GROUPS, sitHead, sitText } from './sit-wiki.js';
import { openStage } from './unit-stage-view.js';
import { openDuel } from './duel-view.js';
import { fitable, fitParts, modName, TECH_SLOTS } from './fits.js';
import { loadFits, activeOf, techUsed } from './fit-store.js';
import { PC_QUERY } from './start-pc.js';
import { dressUnitsPc, STRIKE } from './units-pc.js';
import { postIcon } from './post-mark.js';
import { ASSETS } from './map-assets.js';
import { eastReady, whenEast } from './east-assets.js';

const TEXT = {
  de: { back: 'Übersicht', common: 'Befestigungen', strikes: 'Taktikschläge', take: 'Einnehmbare Gebäude', units: 'Einheiten', unit1: 'Einheit', allRes: 'Forschung für alle Fraktionen', title: 'Kommandozentrale', lock: 'Bald verfügbar', research: 'Forschung', resAll: 'Für alle Fraktionen', resOwn: 'Nur diese Fraktion', close: 'Schließen', tier: 'Tier', overview: 'Einheiten je Fraktion', soon: 'folgt', nothing: 'noch keine Einheit', openAll: 'Alles aufklappen', closeAll: 'Alles zuklappen', hover: 'Tier-Überschrift oder Fraktion anklicken: zu-/aufklappen. Mit der Maus auf eine Karte zeigen: alle Werte. Zahlen auf den Karten: Leben, Panzerung, Schaden pro Schuss, Reichweite.', hp: 'Leben', armor: 'Panzerung', dmg: 'Schaden', range: 'Reichw.', place: (n) => `belegt ${n} ${n === 1 ? 'Platz' : 'Plätze'}`, forts: 'Befestigungen', tac: 'Taktik', chips: 'Chips', scrap: 'Schrott',
    gunship: () => `Flugzeug mit Bordwaffen: du steuerst ${GUNSHIP.secs ?? 30} s lang selbst das Feuer von oben. Jeder Einsatz macht den nächsten 50 % teurer.`,
    nuke: () => `Schlägt nach 5 s ein: ${NUKE.dmg.toLocaleString('de')} Schaden im Radius ${metres(NUKE.r, 'de')}, auch an eigenen Einheiten. Die Druckwelle läuft ${metres(NUKE.wave.r, 'de')} weit: Häuser stürzen ein, jede Einheit darin nimmt ${NUKE.wave.dmg.toLocaleString('de')} Schaden. Danach verstrahlt. Nur einmal je Spiel.` },
  en: { back: 'Overview', common: 'Emplacements', strikes: 'Tactical strikes', take: 'Buildings to take', units: 'units', unit1: 'unit', allRes: 'Research for every faction', title: 'Command center', lock: 'Coming soon', research: 'Research', resAll: 'For every faction', resOwn: 'This faction only', close: 'Close', tier: 'Tier', overview: 'Units per faction', soon: 'to come', nothing: 'no unit yet', openAll: 'Expand all', closeAll: 'Collapse all', hover: 'Click a tier heading or a faction to fold it. Point at a card for all numbers. Figures on the cards: health, armor, damage per shot, range.', hp: 'Health', armor: 'Armor', dmg: 'Damage', range: 'Range', place: (n) => `takes ${n} ${n === 1 ? 'place' : 'places'}`, forts: 'Emplacements', tac: 'Tactics', chips: 'chips', scrap: 'scrap',
    gunship: () => `An armed plane: you aim its fire from above for ${GUNSHIP.secs ?? 30} s. Every use makes the next one 50% dearer.`,
    nuke: () => `Hits after 5 s: ${NUKE.dmg.toLocaleString('en')} damage within ${metres(NUKE.r, 'en')}, your own units too. The blast wave runs ${metres(NUKE.wave.r, 'en')} far: houses collapse, every unit in it takes ${NUKE.wave.dmg.toLocaleString('en')} damage. The ground stays irradiated. Only once per match.` },
};
/** Every faction page has the same four blocks in the same order (Ben 19.12.2026): properties, units, own emplacements and buildings, research. The own block holds
 *  what only this faction can place: the emplacements of FORT_FACTION (Rebels: tunnel) plus EXTRA, buildings and helper units that have no unit card (Cartel: drug lab, boss SUV, boss hideout). */
const EXTRA = ['bsv'];
const OWN = {
  de: { props: 'Eigenschaften', units: 'Einheiten', own: 'Eigene Befestigungen', none: 'Keine eigenen. Diese Fraktion setzt die Befestigungen unter „Befestigungen“.', noCard: 'keine Karte', price: 'Preis', build: 'Bauzeit', level: 'Stufe', upg: 'Ausbau', shardUp: 'Splitter', tempo: 'Tempo', s: 's',
    meth: (v) => `Nur La Familia kann es bauen. Stellt Diamantensplitter her. Schmuggler bringen die Splitter ins Schmuggler-Lager; zurück an deiner Linie gibt es ${v} $ je Splitter.`,
    bsv: (v) => `${v} und Leibwache fahren darin zu dem Haus, das du wählst. Hat keine Karte: Der Wagen steht von Beginn an in der Basis und fährt auf deinen Befehl los. Im Hausbereich steigen alle aus.`,
    hp: (p) => `${p} Leben aller Einheiten`, spd: (p) => `${p} Tempo aller Einheiten`, income: (n) => `+${n} $/s Grundeinkommen`, noWorkers: 'Keine Arbeiter', noIncome: 'Kein Geld pro Sekunde, nur Öl', workerOil: (n, m) => `Jeder Arbeiter: +${n} % Öl (höchstens +${m} %)`, oilSell: (n) => `${n}-facher Ölverkaufspreis`, noChips: 'Keine Mikrochips', oilMax: (n) => `Eine Bohrturmstufe mehr (${n} statt 6)`, scrap: 'Fahrzeuge kosten Schrott aus Fahrzeugwracks', tech: 'Technologisierte Kriegsführung', oilco: 'Ölkonglomerat', derrick: (n) => `Exklusiv: Bohrturmstufe ${n}`, pumps: 'Arbeiter fördern Öl', firepower: 'Rohe Feuerkraft, hoher Verbrauch', asym: 'Asymmetrische Kriegsführung', digger: 'Exklusive Einheit: Tunnelgräber', onlyChips: (icon) => `Exklusive Ressource: ${icon} Mikrochips`, allround: 'Allrounder', runners: 'Einkommen durch Schmuggler und Erpresser', boss: (i, f, v) => `${v} aktiv: <i class="um-cash" title="Einkommen">${statIcon('money', 16)} +${i} %</i> <i>+${f} % Commander-XP</i>`, hoard: 'Geld horten' },
  en: { props: 'Properties', units: 'Units', own: 'Own emplacements', none: 'None of its own. This faction places the emplacements under “Emplacements”.', noCard: 'no card', price: 'Price', build: 'Build time', level: 'Level', upg: 'Upgrade', shardUp: 'shard', tempo: 'Speed', s: 's',
    meth: (v) => `Only La Familia can build it. Makes diamond shards. Smugglers carry the shards to the smuggler warehouse; back at your line each one pays ${v} $.`,
    bsv: () => `Takes the VIP and his bodyguard to the house you choose. It has no card: it stands in the base from the start and drives off on your order. Everyone gets out in the house area.`,
    hp: (p) => `${p} health for all units`, spd: (p) => `${p} speed for all units`, income: (n) => `+${n} $/s base income`, noWorkers: 'No workers', noIncome: 'No money per second, only oil', workerOil: (n, m) => `Every worker: +${n} % oil (up to +${m} %)`, oilSell: (n) => `${n} times the oil sale price`, noChips: 'No microchips', oilMax: (n) => `One more oil tower level (${n} instead of 6)`, scrap: 'Vehicles cost scrap from vehicle wrecks', tech: 'Technology-driven warfare', oilco: 'Oil conglomerate', derrick: (n) => `Exclusive: oil tower level ${n}`, pumps: 'Workers pump oil', firepower: 'Raw firepower, heavy fuel use', asym: 'Asymmetric warfare', digger: 'Exclusive unit: tunnel digger', onlyChips: (icon) => `Exclusive resource: ${icon} microchips`, allround: 'All-rounder', runners: 'Income from smugglers and extortionists', boss: (i, f, v) => `${v} active: <i class="um-cash" title="Income">${statIcon('money', 16)} +${i}%</i> <i>+${f}% commander XP</i>`, hoard: 'Hoard money' },
};
const TACTICS = ['strike', 'emp', 'gunship', 'nuke', 'para', 'recon', 'drive', 'mines'];
// fortification and building cards whose picture differs by faction (img/wiki/build/<key>-<faction>[-<level>].webp)
const PER_FAC = new Set(['mor', 'mg', 'pak', 'flak', 'camp']);

const CASCADE = { wait: 0.5, total: 1.7, step: 0.045, rise: 22 }; // seconds; the step shrinks when there are many cards so that the whole rain lasts at most `total`
let sndCtx = null;

/** A soft rain of ticks: pitch climbs with the diagonal position, the notes come from a pentatonic scale; a low sweep at the start and a bright one when it settles. */
function cascadeSound(times) {
  let vol = 1;
  try { const v = localStorage.getItem('wf_vol_fx'); if (v !== null && !Number.isNaN(+v)) vol = Math.max(0, Math.min(1, +v)); } catch { /* private mode */ }
  if (!vol) return;
  try {
    sndCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const ac = sndCtx; if (ac.state === 'suspended') ac.resume();
    const out = ac.createGain(); out.gain.value = 0.16 * vol; out.connect(ac.destination);
    const t0 = ac.currentTime, SCALE = [0, 2, 4, 7, 9]; // major pentatonic
    const tone = (at, dur, f0, f1, g, type) => {
      const o = ac.createOscillator(), e = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0 + at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + at + dur);
      e.gain.setValueAtTime(0.0001, t0 + at); e.gain.exponentialRampToValueAtTime(g, t0 + at + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(e); e.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
    };
    const n = times.length, first = times[0] ?? CASCADE.wait, last = times[n - 1] ?? first;
    tone(0.05, 0.28, 140, 260, 0.5, 'sine'); // the shutter goes up
    times.forEach((at, i) => {
      if (i % 2 && n > 28) return; // with many cards only every second one sounds, otherwise it turns into a buzz
      const k = Math.floor((i / Math.max(1, n - 1)) * 15), deg = SCALE[k % 5] + 12 * Math.floor(k / 5);
      tone(at, 0.11, 523.25 * 2 ** (deg / 12), 523.25 * 2 ** (deg / 12), 0.22, 'triangle');
    });
    tone(last + 0.08, 0.5, 1046.5, 1046.5, 0.3, 'sine'); tone(last + 0.08, 0.6, 1568, 1568, 0.16, 'sine'); // settles
  } catch { /* no audio: the picture alone is fine */ }
}

// quiet recordings of Bene's (31.12.2026) when the mouse moves onto a faction, or onto "Für alle", "Lagekarten" or "Werkstatt" (the sound of the buttons bottom left in the main menu, start.js)
const hoverBufs = {};
function hoverClip(file, level) {
  let vol = 1;
  try { const v = localStorage.getItem('wf_vol_fx'); if (v !== null && !Number.isNaN(+v)) vol = Math.max(0, Math.min(1, +v)); } catch { /* private mode */ }
  if (!vol) return;
  try {
    sndCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const ac = sndCtx; if (ac.state === 'suspended') ac.resume();
    const play = (buf) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = level * vol; s.connect(g); g.connect(ac.destination); s.start(); };
    (hoverBufs[file] ??= fetch(file).then((r) => r.arrayBuffer()).then((a) => ac.decodeAudioData(a))).then(play).catch(() => { delete hoverBufs[file]; });
  } catch { /* no audio */ }
}

/** The cards of the table (units, research) fall in one after the other along the diagonal from the top left; frames, headings and columns stay put. */
function cascade(tab) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = [...tab.querySelectorAll('.um-k, .um-r, .um-c')].filter((c) => c.offsetWidth > 0);
  if (!cards.length || !tab.animate) return;
  const o = tab.getBoundingClientRect(), W = Math.max(1, o.width), H = Math.max(1, o.height);
  const ranked = cards.map((c) => { const r = c.getBoundingClientRect(); return { c, d: (r.left - o.left) / W + (r.top - o.top) / H * 1.4 }; }).sort((a, b) => a.d - b.d);
  const step = Math.min(CASCADE.step, CASCADE.total / ranked.length), times = [];
  ranked.forEach(({ c }, i) => {
    const delay = CASCADE.wait * 0.3 + i * step; times.push(delay);
    c.animate([{ opacity: 0, transform: `translateY(-${CASCADE.rise}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: delay * 1000, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  });
  cascadeSound(times);
}

export function openUnits(lang, back) {
  const l = lang === 'de' ? 'de' : 'en', t = TEXT[l];
  const el = document.createElement('div');
  el.id = 'units';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', t.title);
  const chipTag = (n) => `<span class="um-chip" title="${l === 'de' ? 'Mikrochips' : 'Microchips'}">${statIcon('chips', 14)}${n}</span>`; // a chip price: the symbol, then the number (Bene 23.12.2026)
  // a strike (the emplacements have the card of a unit: fortBody)
  /** The logos of the factions that can use a card (only here in the command center, Bene 01.01.2027); none given: all of them. */
  const facsOf = (list) => `<span class="um-facs">${PAGES.filter((p) => isFac(p) && (!list || list.includes(p))).map((p) => `<i style="--c:${colorOf(p)}" role="img" title="${label(p)}" aria-label="${label(p)}">${logo(p)}</i>`).join('')}</span>`;
  const cardBody = (key, fac, lv) => { // lv: 1 to 3, or 0 for a card without levels
    const info = key === 'gunship' || key === 'nuke' ? `<div class="ct-name">${cardName(key, l)}</div><div class="ct-desc">${t[key]()}</div>` : cardTip(key, l, {}, fac, true, lv || undefined);
    const chips = chipPrice(key), scrap = scrapPrice(key), up = lv > 1 ? fortPrice(key, lv) : null;
    return `<div class="um-pic">${TACTICS.includes(key) ? facsOf(TAC_FACTIONS[key]) : ''}</div>${lv ? levelSwitch(lv, l) : ''}${info}<div class="um-foot"><b>${up ? '+' : ''}${(up ? up.up : priceIn(key, true)).toLocaleString(l)} $</b>${up ? `<small>${l === 'de' ? 'gesamt' : 'total'} ${up.total.toLocaleString(l)} $</small>` : ''}${chips ? `<b class="um-chips">${chipTag(chips)}</b>` : ''}${scrap ? `<b class="um-chips">${scrap} ${t.scrap}</b>` : ''}</div>`;
  };
  const card = (key, fac) => { // fac: an emplacement in this faction's look
    if (isFort(key)) return fortCard(key, fac);
    const f = typeof fac === 'string' ? fac : undefined, lv = FORT_KINDS.has(key) ? 1 : 0;
    return `<article class="um-c${stageable(key) ? ' um-show" tabindex="0" role="button' : ''}" data-k="${key}"${f ? ` data-fac="${f}"` : ''}${lv ? ' data-lv="1"' : ''}>${cardBody(key, f, lv)}</article>`;
  };
  const ROMAN = ['I', 'II', 'III', 'IV'];
  const of = (f, tier) => WIKI_CARDS.filter((k) => cardIn(k, f) && (VIP_W.has(k) ? 'vip' : tierIn(k, true)) === tier).sort((a, b) => spotBase(a, ALT_RES) - spotBase(b, ALT_RES));
  const unitsOf = (f) => WIKI_CARDS.filter((k) => cardIn(k, f));
  // a unit type with levels has the same switch as an emplacement: mark, picture, numbers and price of level II and III
  const kcBody = (key, fac, lv) => {
    const st = cardStats(key, ALT_RES, fac, lv || 1), K = (n) => (n >= 1000 ? Math.round(n / 100) / 10 + ' K' : String(n)), ch = unitChips(key, fac, ALT_RES), // prices and numbers as in "Classic Alternativ"; Krasny Vektor needs no microchips
    sc = unitScrap(key, fac, ALT_RES);
    const row = (lab, v, ic) => `<span><em>${statTag(ic, l, lab)}</em><b>${v}</b></span>`;
    return `<div class="um-pic"></div>${MONEY_UNITS.has(key) ? usdMark : ''}${lv > 1 ? `<div class="lv-mark um-lv">${levelMark(lv)}</div>` : ''}${lv ? levelSwitch(lv, l, true) : ''}<div class="um-kn">${cardName(key, l).replace(/­/g, '')}${VIP_W.has(key) ? '<span class="um-vip">VIP</span>' : ''}</div><div class="um-kp">${VIP_W.has(key) ? (l === 'de' ? 'Von Beginn an' : 'From the start') : `${(unitPrice(key, fac, { ...ALT_RES, ul: { [key]: lv || 1 } }) / 1000).toLocaleString(l)} K`}${ch ? `<i>${chipTag(ch)}</i>` : ''}${sc ? `<i>${sc} ${t.scrap}</i>` : ''}</div>${st ? row(t.hp, K(Math.round(st.hp)), 'hp') + (st.armorVal ? row(t.armor, K(st.armorVal), 'armor') : '') /* without armour only the hover window and the show room name it (Bene 26.12.2026) */ + (st.dmg ? row(t.dmg, K(Math.round(st.dmg)), 'dmg') : '') + (st.range ? row(t.range, metres(st.range, l), 'range') : '') : ''}</article>`;
  };
  const kc = (key, fac) => { const lv = unitLevels(key) ? 1 : 0; return `<article class="um-k um-show" data-k="${key}"${fac ? ` data-fac="${fac}"` : ''}${lv ? ' data-lv="1"' : ''} tabindex="0" role="button">${kcBody(key, fac, lv)}</article>`; };
  // the worker is no unit card but leads the Tier I row, as in the unit bar; La Familia hires none (Bene 24.12.2026)
  const workerCtx = (p) => ({ alt: true, faction: p, workers: facMods(p).startWorkers, free: facMods(p).startWorkers });
  const workerKc = (p) => {
    const m = facMods(p); if (m.noWorkers) return '';
    const de = l === 'de', row = (lab, v, ic) => `<span><em>${statTag(ic, l, lab)}</em><b>${v}</b></span>`;
    return `<article class="um-k um-show" data-k="worker" data-fac="${p}" tabindex="0" role="button"><div class="um-pic"></div>${usdMark}<div class="um-kn">${yardText(l).worker}</div><div class="um-kp"><small class="um-from">${de ? 'ab' : 'from'}</small> ${(workerPrice(0, p, true) / 1000).toLocaleString(l)} K<i>${de ? 'kein Bestellplatz' : 'no order slot'}</i></div>${m.workerOil ? row(de ? 'Öl' : 'Oil', `+${Math.round(m.workerOil * 100)} %`, 'oil') : row(de ? 'Lohn' : 'Pay', `+${(RT.altWorkerPay[p] ?? RT.workerPay).toLocaleString(l)} $/s`, 'money')}${m.startWorkers ? row(de ? 'Zum Start' : 'At start', m.startWorkers, 'men') : ''}${row(de ? 'Höchstens' : 'At most', RT.maxWorkers, 'cap')}</article>`;
  };
  // an emplacement and the boss SUV: the same card as a unit, the numbers slide over the picture (Bene 29.12.2026). An emplacement with upgrades (artillery, MG nest, anti-tank) has the switch for level 1 to 3
  const isFort = (key) => FORT_CARDS.includes(key) || isWall(key) || EXTRA.includes(key);
  const fortBody = (key, fac, lv) => {
    const st = cardStats(key, ALT_RES, fac, lv || 1), K = (n) => (n >= 1000 ? Math.round(n / 100) / 10 + ' K' : String(n)), k = (n) => (n / 1000).toLocaleString(l) + ' K', up = lv > 1 ? fortPrice(key, lv) : null;
    const row = (lab, v, ic) => `<span><em>${statTag(ic, l, lab)}</em><b>${v}</b></span>`, hp = key === 'wire' || key === 'tun' ? 0 : key === 'bsv' ? UNITS.bsv.hp : st?.hp; // wire and tunnel: their length counts, it stands in the window
    return `<div class="um-pic">${FORT_FACTION[key] ? facsOf([FORT_FACTION[key]]) : ''}</div>${lv ? levelSwitch(lv, l, true) : ''}<div class="um-kn">${key === 'bsv' ? vipText(fac, l).car : cardName(key, l).replace(/\u00ad/g, '')}</div><div class="um-kp">${key === 'bsv' ? OWN[l].noCard : `${up ? '+' : ''}${k(up ? up.up : priceIn(key, true))}`}${up ? `<i>${l === 'de' ? 'gesamt' : 'total'} ${k(up.total)}</i>` : ''}</div>${hp ? row(t.hp, K(Math.round(hp)), 'hp') : ''}${st?.armorVal ? row(t.armor, K(st.armorVal), 'armor') : ''}${st?.dmg ? row(t.dmg, K(Math.round(st.dmg)), 'dmg') : ''}${st?.range ? row(t.range, metres(st.range, l), 'range') : ''}`;
  };
  const fortCard = (key, fac) => {
    const f = typeof fac === 'string' ? fac : undefined, lv = FORT_KINDS.has(key) ? 1 : 0;
    return `<article class="um-k um-fort${isWall(key) ? ' um-model' : ''}${stageable(key) ? ' um-show" role="button' : ''}" tabindex="0" data-k="${key}"${f ? ` data-fac="${f}"` : ''}${lv ? ' data-lv="1"' : ''}>${fortBody(key, f, lv)}</article>`;
  };
  const extraTip = (key, fac) => `<div class="ct-name">${vipText(fac, l).car}</div><div class="ct-desc">${OWN[l][key](vipText(fac, l).who)}</div>${row(statIcon('hp', 13) + t.hp, n(UNITS[key].hp))}${UNITS[key].s ? row(statIcon('speed', 13) + OWN[l].tempo, kmh(speedAlt(UNITS[key].s), l)) : ''}`;
  const keys = Object.keys(RT.research);
  const diff = (f) => (LORE[f].diff ? `<span class="um-diff" title="${DIFF_TXT[l][LORE[f].diff]}">${[1, 2, 3].map((n) => `<i class="${n <= LORE[f].diff ? 'on' : ''}"></i>`).join('')}<em>${DIFF_TXT[l][LORE[f].diff]}</em></span>` : '');

  // the pages: the five factions, then "for everyone" (emplacements and tactics)
  // then the situation cards (sit-wiki.js), and last the workshop (fits.js, its own tab: Bene 31.12.2026)
  const PAGES = [...FACTION_IDS.filter((f) => f !== 'aurora'), 'common', 'tac', 'cards', 'shop'], isFac = (p) => FACTION_IDS.includes(p); // AURORA is left out of the menu for now (Bene 19.12.2026)
  const label = (p) => (p === 'shop' ? (l === 'de' ? 'Werkstatt' : 'Workshop') : p === 'common' ? t.common : p === 'tac' ? t.strikes : p === 'cards' ? sitHead(l).title : FACTIONS[p][l].name);
  const logo = (p) => (p === 'tac' ? STRIKE : p === 'shop' ? '<svg class="fc-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M15.2 3.2a5.2 5.2 0 0 0-5.1 6.9l-6.5 6.6a2.2 2.2 0 0 0 3.1 3.1l6.6-6.5a5.2 5.2 0 0 0 6.9-6.3l-3.1 3.1-3.1-.8-.8-3.1 3.1-3.1a5 5 0 0 0-1.1.1z"/></svg>' : p === 'cards' ? '<svg class="fc-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M8.2 5.2 3.4 6.9a1 1 0 0 0-.6 1.3l3.7 10.4a1 1 0 0 0 1.3.6l1-.35"/><rect x="9.2" y="3" width="11.6" height="16.4" rx="1.2"/><path d="m15 7.2 1.2 2.6 2.8.35-2.05 1.95.52 2.8L15 13.55l-2.47 1.35.52-2.8L11 10.15l2.8-.35z"/></svg>' : p === 'common' ? '<svg class="fc-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5 20 6v6c0 4.6-3.2 8.2-8 9.5C7.2 20.2 4 16.6 4 12V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>' : logoSvg(p));
  const colorOf = (p) => (!isFac(p) ? '#ffcc55' : p === 'cartel' ? '#d9dbe0' : FACTIONS[p].color); // the cartel's own colour is black: a light grey on the dark menu
  const o = OWN[l], n = (x) => x.toLocaleString(l), pct = (f) => (f >= 1 ? '+' : '−') + Math.round(Math.abs(f - 1) * 100) + ' %';
  /** The numbers of a faction's rule values (MODS in factions.js) that differ from the standard, one chip each. The pages carry no description text (Bene, V669). */
  const vipLine = (p) => o.boss(bossShare(BOSS.income, l, 'any'), bossShare(BOSS.xp, l, 'any'), vipText(p, l).who); // the other factions' VIPs (vip.js) tell it on their own card: the head row of a page is full
  const propsOf = (p) => {
    if (p === 'aegis') return [o.onlyChips(statIcon('chips', 16)), o.allround]; // Terra Magnum is described in words, not in numbers (Bene, V669)
    if (p === 'cartel') return [o.runners, vipLine(p), o.hoard]; // La Familia too (Bene, V670)
    if (p === 'krasny') return [o.oilSell(oilSellOf(p, true)), o.derrick(facMods(p).oilMax), o.pumps, o.firepower]; // Krasny Vektor too (Bene, V675)
    const m = facMods(p), r = [];
    if (m.hp !== 1) r.push(o.hp(pct(m.hp)));
    if (m.spd !== 1) r.push(o.spd(pct(m.spd)));
    if (m.income) r.push(o.income(n(m.income)));
    if (m.noWorkers) r.push(o.noWorkers);
    if (m.noIncome) r.push(o.noIncome);
    if (m.workerOil) r.push(o.workerOil(Math.round(m.workerOil * 100), Math.round(m.workerOil * RT.maxWorkers * 100)));
    if (m.oilSell !== 1) r.push(o.oilSell(m.oilSell));
    if (m.noChips || p === 'cartel') r.push(o.noChips); // the chip factory is not built by the Cartel and Krasny Vektor (yard.js)
    if (m.oilMax > 6) r.push(o.oilMax(m.oilMax));
    if (unitsOf(p).some((k) => scrapPrice(k))) r.push(o.scrap);
    if (p === 'freedom') r.push(o.asym, o.digger); // (Bene, V675; the two free workers are no longer listed, the worker card shows them)
    return r;
  };
  const row = (a, b) => `<div class="ct-row"><span>${a}</span><b>${b}</b></div>`;
  // a building: its 3D model, what it is for, its numbers; a click opens it in the show room
  const siteBody = (key, fac, lv) => { const x = siteText(key, fac, l, lv || 1); return `<div class="um-pic um-site"></div>${siteSwitch(key, fac, lv || 1, l)}<div class="ct-name">${x.name}</div><div class="ct-desc">${x.what}</div><div class="um-rows">${x.rows.map(([a, b]) => row(a, b)).join('')}</div><div class="um-foot">${x.price ? `<b>${x.first ? '' : '+'}${n(x.price)} $</b>` : `<small>${isSite(key) && TOWN_SITES.includes(key) ? (l === 'de' ? 'einnehmen' : 'take it') : key === 'bun' ? (l === 'de' ? 'kommt mit dem VIP' : 'comes with the VIP') : l === 'de' ? 'von Beginn an' : 'from the start'}</small>`}</div>`; };
  const siteCard = (key, fac) => `<article class="um-c um-show" tabindex="0" role="button" data-k="${key}"${fac ? ` data-fac="${fac}"` : ''} data-lv="1">${siteBody(key, fac, 1)}</article>`;
  // a building that can be taken: its name, its bonus with the sign it has on the field, how long it takes
  const SIGN = { home: '<path d="M4 12l8-7 8 7v8h-5v-5H9v5H4z"/>', block: '<path fill-rule="evenodd" d="M5 3h14v18h-5v-4h-4v4H5zm3 3v2h2V6zm6 0v2h2V6zM8 11v2h2v-2zm6 0v2h2v-2z"/>', works: '<path d="M3 21V10l5 3v-3l5 3v-3l3 2V3h3l1 9v9z"/>' };
  const takeCard = (key) => { const x = siteText(key, null, l), [[what, value], ...rest] = x.rows; return `<article class="um-c um-show" tabindex="0" role="button" data-k="${key}" data-lv="1"><div class="um-pic um-site"></div><div class="ct-name">${x.name}</div><div class="um-gift"><i>${SIGN[key] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGN[key]}</svg>` : postIcon(key)}</i><b>${value}</b><small>${what}</small></div><div class="um-rows">${rest.map(([a, b]) => row(a, b)).join('')}</div></article>`; };
  const plainHead = (p) => `<div class="um-ph"><div class="um-pl">${logo(p)}</div><div><h2>${label(p)}</h2></div></div>`;
  const sitesHtml = (p) => `<h3>${l === 'de' ? 'Gebäude' : 'Buildings'}</h3><div class="um-og um-sites">${[...sitesOf(p), 'bun', ...(p === 'cartel' ? ['wrb'] : [])].map((k) => siteCard(k, p)).join('')}</div>`;
  const ownHtml = (p) => { const cards = [...byPrice(['mor', 'mg', 'pak', 'flak', ...FORT_CARDS.filter((k) => FORT_FACTION[k] === p)], true).map((k) => card(k, FORT_FACTION[k] ? undefined : p)), ...EXTRA.map((k) => fortCard(k, p))]; return cards.length ? `<div class="um-cards">${cards.join('')}</div>` : `<p class="um-none">${o.none}</p>`; };
  // "for everyone" belongs to no faction: its emplacements show the look of the faction chosen here, at first that of the page seen last
  let cfac = PAGES[0];
  const facPick = () => `<div class="um-facpick" role="group" aria-label="${l === 'de' ? 'Fraktion' : 'Faction'}">${PAGES.filter(isFac).map((p) => `<button type="button" class="um-fpick um-f-${p}" data-fpick="${p}" aria-pressed="${p === cfac}" style="--fc:${colorOf(p)}" title="${label(p)}" aria-label="${label(p)}">${logo(p)}</button>`).join('')}<b>${label(cfac)}</b></div>`;
  // a situation card: its picture from the match, what it does, its numbers, below the symbols it carries in the match
  const sitCard = (k) => { const x = sitText(k, l); return `<article class="um-c um-sit" data-k="${k}"><div class="um-pic"></div><div class="ct-name">${x.name}</div><div class="ct-desc">${x.what}</div>${x.rows.map(([a, b]) => row(a, b)).join('')}<div class="um-foot">${x.mark}</div></article>`; };
  // the workshop: the units of one faction as cards with what they carry into the match; a click opens the show room with the slots
  const shopList = (f) => [1, 2, 3, 4].flatMap((tier) => WIKI_CARDS.filter((k) => cardIn(k, f) && fitable(k) && tierIn(k, true) === tier).sort((a, b) => spotBase(a, ALT_RES) - spotBase(b, ALT_RES)));
  const shopCard = (k, f, store) => {
    const code = activeOf(store, f, k), ids = Object.values(fitParts(k, code)), K = (v) => (v / 1000).toLocaleString(l) + ' K', price = unitPrice(k, f, code ? { ...ALT_RES, fit: { [k]: code } } : ALT_RES), base = unitPrice(k, f, ALT_RES);
    return `<article class="um-k um-sk um-show${ids.length ? ' um-fitted' : ''}" data-k="${k}" data-fac="${f}" tabindex="0" role="button"><div class="um-pic"></div><div class="um-kn">${cardName(k, l).replace(/\u00ad/g, '')}</div><div class="um-kp">${K(price)}${price !== base ? `<s>${K(base)}</s>` : ''}</div>${ids.length ? ids.map((id) => `<span>${modName(id, l, k)}</span>`).join('') : '<span class="um-std">Standard</span>'}</article>`;
  };
  const shopHtml = () => {
    const f = cfac, store = loadFits(), used = techUsed(store, f), list = shopList(f);
    const tiers = ROMAN.map((r, i) => { const ks = list.filter((k) => tierIn(k, true) === i + 1); return ks.length ? `<div class="um-tr"><div class="um-tl"><b>${t.tier} ${r}</b></div><div class="um-cards">${ks.map((k) => shopCard(k, f, store)).join('')}</div></div>` : ''; }).join('');
    return `<div class="um-ph"><div class="um-pl">${logo('shop')}</div><div><h2>${label('shop')}</h2><p class="um-tag">${l === 'de' ? 'Neuer Classic' : 'New Classic'}</p></div></div><div class="um-shtop">${facPick()}<span class="um-slots">Tech<i>${Array.from({ length: TECH_SLOTS }, (_, i) => `<u${i < used ? ' class="on"' : ''}></u>`).join('')}</i><b>${used}/${TECH_SLOTS}</b></span></div>${tiers}`;
  };
  /** Draws the workshop page again (another faction, or after the show room), where it was scrolled to; key: the card to focus. */
  const fillShop = (key) => {
    const pg = stage.querySelector('.um-page.um-f-shop:not(.out)'); if (!pg) return;
    const top = pg.scrollTop;
    pg.style.setProperty('--fc', colorOf(cfac)); pg.innerHTML = shopHtml(); pg.scrollTop = top; paintPics(pg);
    if (key) pg.querySelector(`.um-sk[data-k="${key}"]`)?.focus({ preventScroll: true });
  };
  const openShop = (key, f) => {
    const facs = PAGES.filter((p) => isFac(p) && !FACTION_SOON.includes(p)), lists = Object.fromEntries(facs.map((x) => [x, shopList(x)]));
    info(null); openStage(key, lists[f], l, colorOf(f), (last) => { info(null); fillShop(last); }, f, 1, { facs, lists, color: colorOf, name: label, logo, picked: (x) => { cfac = x; } });
  };
  const pageHtml = (p) => {
    if (p === 'shop') return shopHtml();
    if (p === 'cards') { const h = sitHead(l); return `<div class="um-ph"><div class="um-pl">${logo(p)}</div><div><h2>${h.title}</h2><p class="um-tag">${h.sub}</p></div></div><div class="um-props">${h.facts.map((x) => `<span>${x}</span>`).join('')}</div>${SIT_GROUPS.map((g, i) => `<h3>${h.groups[i]}</h3><div class="um-g">${g.map(sitCard).join('')}</div>`).join('')}`; }
    if (p === 'common') return `${plainHead(p)}${facPick()}${[false, true].map((gun) => `<div class="um-cards">${byPrice([...WALL_CARDS, ...FORT_CARDS], true).filter((k) => FORT_KINDS.has(k) === gun).map((k) => card(k, gun || k === 'camp' ? cfac : undefined)).join('')}</div>`).join('')}<h3>${t.take}</h3><div class="um-g um-sites um-take">${TOWN_SITES.map(takeCard).join('')}</div>`;
    if (p === 'tac') return `${plainHead(p)}<div class="um-g">${TACTICS.map(card).join('')}</div>`;
    const own = keys.filter((k) => RESEARCH_FACTIONS[k]?.includes(p));
    const vip = of(p, 'vip').map((k) => kc(k, p)).join(''); // the VIP has a row of his own above Tier I, not among Tier II (Bene 01.01.2027); the rules keep his tier
    const tiers = (vip && `<div class="um-tr"><div class="um-tl"><b>VIP</b></div><div class="um-cards">${vip}</div></div>`) + ROMAN.map((r, i) => { const ks = of(p, i + 1); return ks.length ? `<div class="um-tr"><div class="um-tl"><b>${t.tier} ${r}</b><small>${t.place(TIER_PLACES[i + 1])}</small></div><div class="um-cards">${i ? '' : workerKc(p)}${ks.map((k) => kc(k, p)).join('')}</div></div>` : ''; }).join('');
    const props = propsOf(p); // every faction page: properties, units, own emplacements and buildings, research (Ben 19.12.2026)
    return `<div class="um-banner um-f-${p}"><div class="um-ph"><div class="um-pl">${logo(p)}</div><div class="um-pn"><h2>${FACTIONS[p][l].name}</h2><p class="um-tag">${{ aegis: o.tech, krasny: o.oilco }[p] ?? FACTIONS[p][l].tag}</p>${diff(p)}${FACTION_SOON.includes(p) ? `<em class="um-soon">${t.lock}</em>` : ''}</div></div>${props.length ? `<h3>${o.props}</h3><div class="um-props">${props.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}</div><h3>${o.units}</h3>${tiers || `<p class="um-empty">${t.nothing}</p>`}${sitesHtml(p)}<h3>${o.own}</h3>${ownHtml(p)}${own.length ? `<h3>${t.research}</h3><div class="um-rtree" data-fac="${p}">${researchTree(wikiTree(p))}</div>` : ''}`; // the same research tree as in the head quarters (Bene 19.12.2026)
  };
  // only logo and name (Bene 19.12.2026); the factions on big tiles with a picture of theirs, other ones than in the faction pick (Bene 23.12.2026, img/wiki/)
  const ART = ['aegis', 'cartel', 'krasny', 'freedom'];
  const tile = (p) => `<button type="button" class="um-tile${isFac(p) ? '' : ' um-wide'}${ART.includes(p) ? ' um-art' : ''} um-f-${p}" data-go="${p}" style="--fc:${colorOf(p)}${ART.includes(p) ? `;--pic:url(/img/wiki/${p}.webp)` : ''}"><span class="um-tl-logo">${logo(p)}</span><b>${label(p)}</b></button>`;
  const tab = (p) => `<button type="button" class="um-tab um-f-${p}" data-go="${p}" style="--fc:${colorOf(p)}" title="${label(p)}" aria-label="${label(p)}">${logo(p)}</button>`;
  el.innerHTML = `<header><button type="button" class="um-back" hidden>‹ ${t.back}</button><nav class="um-tabs" hidden>${PAGES.map(tab).join('')}</nav></header><div class="um-stage"><div class="um-page um-land"><div class="um-tiles">${PAGES.map(tile).join('')}</div></div><button type="button" class="um-arrow um-prev" hidden aria-label="‹"><i>‹</i><span></span></button><button type="button" class="um-arrow um-next" hidden aria-label="›"><i>›</i><span></span></button></div><div class="um-bottom"><button type="button" class="um-duel">⚔ ${l === 'de' ? 'Duell-Simulator' : 'Duel simulator'}</button><button type="button" class="um-duel um-flag" title="${l === 'de' ? 'Gestalte dein eigenes Logo für Fahnen und Häuser' : 'Design your own emblem for your flags and houses'}">⚑ ${l === 'de' ? 'Flaggen-Designer' : 'Flag designer'}</button></div>`;
  const start = matchMedia(PC_QUERY).matches && document.getElementById('stLst') ? document.getElementById('start') : null;
  const pc = start && dressUnitsPc(el, start, { lang: l, label, logo, colorOf, isFac, diff, props: propsOf, tags: [o.tech, o.oilco], tagOf: (p) => ({ aegis: o.tech, krasny: o.oilco })[p] ?? FACTIONS[p][l].tag, research: t.research, pages: PAGES, draw: (rt) => drawLines(rt) });
  const stage = el.querySelector('.um-stage');
  const $ = (s) => el.querySelector(s);
  let cur = -1, land = $('.um-land'), first = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let shot = null; // renders the model of a card that has no picture
  // the pictures one per frame, so that a page opens at once
  const paintOne = (c) => {
    const k = c.dataset.k, lv = +(c.dataset.lv || 1);
    try {
      if (c.classList.contains('um-sit')) { c.querySelector('.um-pic').style.backgroundImage = `url(/img/sit/${k}.webp)`; return; }
      if (c.classList.contains('um-k') && !isFort(k)) { c.querySelector('.um-pic').style.backgroundImage = `url(/img/wiki/card/${picOf(k, c.classList.contains('um-sk') ? c.dataset.fac : PAGES[cur])}${k === 'worker' ? '-' + c.dataset.fac : ''}${lv > 1 ? '-' + lv : ''}.webp)`; return; } // a unit card: its action picture lies over the whole face (Bene 23.12.2026), the others keep the small model
      if (isWall(k)) { shot ??= createCardModel({ w: 320, h: 190, idle: true }); c.querySelector('.um-pic').style.backgroundImage = `url(${shot.portrait(k)})`; return; } // sandbags and HESCO have no drawn picture yet: their model
      if (ASSETS[townAsset(k)]?.east && !eastReady()) { whenEast(() => { if (c.isConnected) paintOne(c); }); return; } // its model is still being loaded
      if (isSite(k)) { shot ??= createCardModel({ w: 320, h: 190, idle: true }); c.querySelector('.um-pic').style.backgroundImage = `url(${shot.portrait(k, c.dataset.fac || null, lv, [320, 300])})`; return; } // a building: its 3D model (Bene 27.12.2026)
      // fortification and strike cards: an action picture with the models of the faction of the page, on "for everyone" of the chosen one (Bene 23.12.2026)
      const page = c.closest('.um-page'), own = PAGES.find((p) => isFac(p) && page.classList.contains('um-f-' + p));
      const name = PER_FAC.has(k) ? `${k}-${c.dataset.fac || own || cfac}${lv > 1 ? '-' + lv : ''}` : EXTRA.includes(k) && c.dataset.fac !== 'cartel' ? `${k}-${c.dataset.fac}` : k;
      c.querySelector('.um-pic').style.backgroundImage = `url(/img/wiki/build/${name}.webp)`;
    } catch (err) { console.warn('unit picture', k, err); }
  };
  const redraw = (c) => { c.innerHTML = (isSite(c.dataset.k) ? siteBody : isFort(c.dataset.k) ? fortBody : c.classList.contains('um-k') ? kcBody : cardBody)(c.dataset.k, c.dataset.fac, +(c.dataset.lv || 0)); paintOne(c); }; // another level or another faction
  const paintPics = (root) => {
    const todo = [...root.querySelectorAll('.um-c, .um-k')];
    const paint = () => {
      const c = todo.shift();
      if (!c || !el.isConnected) return;
      paintOne(c);
      requestAnimationFrame(paint);
    };
    requestAnimationFrame(paint);
  };
  // all numbers of a unit slide over its picture, which blurs behind them (Bene 29.12.2026); k: the card, null closes. One card at a time
  let open = null;
  const info = (k) => {
    if (k?.classList.contains('um-sk')) k = null; // a card of the workshop says all it has on its face
    if (open !== k) { open?.classList.remove('on'); open = k; }
    if (!k) return;
    if (!k.querySelector('.um-info')) { // built at the first look, and again after another level was drawn
      const d = document.createElement('div'), sw = k.querySelector('.lv-sw'), end = k.clientHeight - parseFloat(getComputedStyle(k).paddingBottom);
      d.className = 'um-info';
      d.innerHTML = k.dataset.k === 'worker' ? buildTip('worker', l, workerCtx(k.dataset.fac)) : EXTRA.includes(k.dataset.k) ? extraTip(k.dataset.k, k.dataset.fac) : cardTip(k.dataset.k, l, ALT_RES, isFort(k.dataset.k) ? k.dataset.fac : homeOf(k.dataset.k, PAGES[cur]), false, +k.dataset.lv || undefined);
      if (k.classList.contains('um-show')) d.querySelector('.ct-desc')?.remove(); // what it does is told in the show room only (Bene 29.12.2026): more room for the numbers. Without a show room (sandbags, boss SUV) it stays here
      d.querySelector('.ct-name')?.after(k.querySelector('.um-kp').cloneNode(true));
      if (sw) { k.style.setProperty('--dn', end - sw.offsetTop - sw.offsetHeight + 'px'); d.style.bottom = sw.offsetHeight + 14 + 'px'; } // the level switch moves to the lower edge, the numbers end above it
      for (const b of d.querySelectorAll('.ct-row b')) if (b.textContent.length < 11) b.style.whiteSpace = 'nowrap'; // "6,9 km/h" stays on one line, "only ground units" may take two
      k.append(d);
      for (let f = 15; f >= 10 && (d.style.fontSize = f + 'px', d.scrollHeight > d.clientHeight || [...d.querySelectorAll('.ct-row')].some((r) => r.scrollWidth > r.clientWidth + 1)); f -= 0.5); // a long list or a wide line gets smaller letters until it fits
    }
    k.classList.add('on');
  };

  // the page shown; on a PC the list stays beside it, so the list counts only when there is no other one
  const curPage = () => stage.querySelector('.um-page:not(.out):not(.um-land)') ?? (cur === -1 ? land : null);
  /** Shows the landing page (i = -1) or the page of PAGES[i]; the new page slides in from the side it lies on. */
  const go = (i, how) => {
    const n = PAGES.length;
    if (i >= n) i = 0; else if (i < -1) i = n - 1;
    if (i === cur) return;
    const old = curPage(), dir = i === -1 ? -1 : cur === -1 ? 1 : (i > cur ? 1 : -1) * (Math.abs(i - cur) > 1 && how === 'wrap' ? -1 : 1);
    let pg;
    if (i === -1) pg = land;
    else {
      if (isFac(PAGES[i])) cfac = PAGES[i]; // "for everyone" starts with the faction seen last
      pg = document.createElement('section');
      pg.className = 'um-page um-fp um-f-' + PAGES[i];
      pg.style.setProperty('--fc', colorOf(PAGES[i] === 'shop' ? cfac : PAGES[i])); // the workshop wears the colour of the faction it shows
      pg.innerHTML = pageHtml(PAGES[i]);
      stage.append(pg);
      paintPics(pg);
      const rt = pg.querySelector('.um-rtree'); if (rt) { const draw = () => { if (rt.offsetParent) drawLines(rt); }; requestAnimationFrame(draw); setTimeout(draw, 500); setTimeout(draw, 1500); }
    }
    pg.classList.remove('out'); pg.hidden = false;
    if (old && old !== pg && !(pc && old === land)) { // on a PC the list stays beside the page
      old.classList.add('out');
      const done = () => { if (old === land) old.hidden = true; else old.remove(); };
      if (reduce || !old.animate || (pc && pg === land)) done(); // back to the list on a PC: its window closes with it, a page sliding on without it flashed up small over the list (Bene 01.01.2027)
      else old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 70}px)`, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
    }
    if (pg === land) { for (const a of land.getAnimations?.() ?? []) a.cancel(); }
    if (!reduce && pg.animate && pg !== (pc && land) && (old || pc)) pg.animate([{ transform: `translateX(${dir * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    if (i !== -1 && how === 'open' && first) { first = false; requestAnimationFrame(() => cascade(pg)); }
    cur = i; info(null); el.classList.toggle('um-home', i === -1);
    const inPage = i !== -1;
    $('.um-back').hidden = !inPage; $('.um-tabs').hidden = !inPage;
    $('.um-prev').hidden = $('.um-next').hidden = !inPage;
    if (inPage) {
      $('.um-prev span').textContent = label(PAGES[(i + n - 1) % n]); $('.um-next span').textContent = label(PAGES[(i + 1) % n]);
      for (const b of el.querySelectorAll('.um-tab')) b.classList.toggle('on', b.dataset.go === PAGES[i]);
      el.querySelector('.um-tab.on')?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
    }
    pg.scrollTop = 0;
    pc?.page(inPage ? PAGES[i] : null, pg);
    (inPage ? (pc ? $('.pc-secs button.on') ?? $('.um-back') : $('.um-next')) : land.querySelector('.um-row, .um-tile'))?.focus({ preventScroll: true, focusVisible: !pc });
  };
  const step = (d) => { const j = cur + d; go(j < 0 ? PAGES.length - 1 : j >= PAGES.length ? 0 : j, j < 0 || j >= PAGES.length ? 'wrap' : 'step'); };
  /** The big firing demonstration of a card (unit-stage.js); leafs through the units of this page. */
  const demo = (c) => {
    if (c.classList.contains('um-sk')) return openShop(c.dataset.k, c.dataset.fac);
    const pg = c.closest('.um-page'), list = [...pg.querySelectorAll('.um-show')].map((q) => q.dataset.k);
    info(null);
    const fac = isFac(PAGES[cur]) ? PAGES[cur] : cfac; // the faction of the page, also for an emplacement leafed to from a unit
    openStage(c.dataset.k, list, l, getComputedStyle(c).getPropertyValue('--fc').trim(), (k) => { pg.querySelector(`.um-show[data-k="${k}"]`)?.focus(); info(null); }, fac, +(c.dataset.lv || 1));
  };
  // the detail view of a research, as in the head quarters but without the button (Bene 23.12.2026)
  let treeModel = null;
  const wikiTree = (p, open = '', unit = '') => ({ lang: l, faction: p, research: { ...ALT_RES }, study: {}, money: 1e12, live: false, factLv: 3, air: true, meth: true, sat: true, open, unit });
  const showResearch = (rt, a) => {
    const before = rt.dataset.open;
    if (a.type === 'open') { rt.dataset.open = a.key; rt.dataset.unit = ''; } else if (a.type === 'unit') rt.dataset.unit = a.key; else return;
    rt.innerHTML = researchTree(wikiTree(rt.dataset.fac, rt.dataset.open, rt.dataset.unit));
    drawLines(rt);
    if (rt.querySelector('.rv-model')) mountModel(rt, treeModel ??= createCardModel({ w: 320, h: 190, idle: true })); else treeModel?.hide();
    const view = rt.querySelector('.rv-detail');
    if (view) { view.scrollIntoView({ block: 'nearest' }); view.querySelector(a.type === 'unit' ? '.rv-units [aria-pressed="true"]' : '.rv-back')?.focus({ preventScroll: true }); }
    else rt.querySelector(`.rv-n[data-k="${before}"]`)?.focus({ preventScroll: true });
  };
  el.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) {
      go(PAGES.indexOf(g.dataset.go), 'open'); return;
    }
    if (e.target.closest('.um-flag, [data-do="flag"]')) { info(null); const f = e.target.closest('button'); import('./flag-designer.js').then((m) => m.openFlagDesigner(l, () => f.focus())); return; } // from the main menu to here (Bene 30.12.2026)
    if (e.target.closest('.um-duel, [data-do="duel"]')) { info(null); const d = e.target.closest('button'); openDuel(l, () => { d.focus(); info(null); }); return; }
    if (e.target.closest('.lv-sw')) { // the level of an emplacement or a unit: only this card changes, the show room stays closed
      const b = e.target.closest('button'), c = e.target.closest('.um-c, .um-k'); if (!b) return;
      c.dataset.lv = b.dataset.lv; redraw(c); if (c === open) info(c); c.querySelector(`.lv-sw button[data-lv="${b.dataset.lv}"]`).focus({ preventScroll: true });
      return;
    }
    const pick = e.target.closest('[data-fpick]');
    if (pick) {
      cfac = pick.dataset.fpick;
      const pg = pick.closest('.um-page');
      if (pg.classList.contains('um-f-shop')) { // other units: the page is drawn anew and fades in
        fillShop(); if (!reduce) for (const q of pg.querySelectorAll('.um-tr')) q.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        pg.querySelector(`[data-fpick="${cfac}"]`)?.focus({ preventScroll: true }); return;
      }
      for (const b of pg.querySelectorAll('[data-fpick]')) b.setAttribute('aria-pressed', String(b === pick));
      pg.querySelector('.um-facpick b').textContent = label(cfac);
      for (const c of pg.querySelectorAll('.um-k[data-fac]')) { c.dataset.fac = cfac; redraw(c); }
      return;
    }
    const rt = e.target.closest('.um-rtree'); // the research tree: a card opens its detail view, nothing can be researched here
    if (rt) { const b = e.target.closest('[data-act]'), a = b && researchClick(wikiTree(rt.dataset.fac, rt.dataset.open, rt.dataset.unit), b.dataset.act); if (a) showResearch(rt, a); return; }
    const c = e.target.closest('.um-show'); if (c) { demo(c); return; }
    if (e.target.closest('.um-prev')) step(-1);
    else if (e.target.closest('.um-next')) step(1);
    else if (e.target.closest('.um-back')) go(-1);
  });
  el.addEventListener('mouseover', (e) => info(e.target.closest('.um-k')));
  el.addEventListener('mouseover', (e) => { const f = e.target.closest('.um-tile, .um-row, .um-tab, .um-fpick'); if (!f || f.contains(e.relatedTarget)) return; if (isFac(f.dataset.go ?? f.dataset.fpick)) hoverClip('/audio/faction-hover.mp3', 0.45); else if (['common', 'tac', 'cards', 'shop'].includes(f.dataset.go) || f.dataset.do) hoverClip('/audio/menu-hover-foot.mp3', 0.5); }); // once per entry, not for every child
  el.addEventListener('focusin', (e) => { const k = e.target.closest('.um-k'); if (k) info(k); });
  el.addEventListener('mouseleave', () => info(null));
  el.classList.add('um-home'); // the overview: the slideshow of the menu stays behind it, blurred (menu-bar.css)
  document.body.appendChild(el);
  initStatHint();
  // the menu bar stays usable above the wiki: a click there closes the wiki (the wiki button only closes it)
  const onBar = (e) => { const b = e.target.closest?.(pc ? '.mb button, #stLst :is(button, a)' : '.mb button'); if (!b || !el.isConnected) return; if (b.dataset.units) { e.stopPropagation(); e.preventDefault(); } close(); };
  document.addEventListener('click', onBar, true);
  // Esc leads back to the main menu from every page (Bene 31.12.2026), also when nothing in here has the focus; an open research card closes first, and the show room
  // and the duel lie on top and take Esc themselves
  const onEsc = (e) => {
    if (e.key !== 'Escape' || !el.isConnected || document.querySelector('#stage, #duel')) return;
    e.preventDefault(); e.stopPropagation();
    const rt = curPage()?.querySelector('.um-rtree[data-open]:not([data-open=""])'); if (rt) showResearch(rt, { type: 'open', key: '' }); else close();
  };
  document.addEventListener('keydown', onEsc, true);
  let gone = false; // it fades out like the rest of the menu (start.css), then it is taken down
  const close = () => { if (gone) return; gone = true; document.removeEventListener('click', onBar, true); document.removeEventListener('keydown', onEsc, true); el.classList.add('um-gone'); el.inert = true; info(null); pc?.close(); setTimeout(() => el.remove(), 200); back?.focus(); };
  el.addEventListener('hf-close', () => close()); // another entry of the main menu was taken (start.js)
  el.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('um-show')) { e.preventDefault(); demo(e.target); }
    else if (cur !== -1 && e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (cur !== -1 && e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    e.stopPropagation();
  });
  land.querySelector('.um-row, .um-tile').focus();
}
