// units-menu.js - "Einheiten" in the main menu: every card of the game with its picture, price and numbers. Everything comes from the game's own data
// (rt-cards.js, card-tip.js, card-model.js), so a new unit or a changed number shows up here by itself. German and English.
import { UNIT_CARDS, UNIT_FACTION, FORT_CARDS, TIER, TIER_PLACES, RESEARCH_FACTIONS, cardPrice, chipPrice, scrapPrice, cardName } from './rt-cards.js';
import { RT } from './rt.js';
import { yardText } from './yard.js';
import { icon } from './tablet-icons.js';
import { FACTION_IDS, FACTION_SOON, FACTIONS, LORE, DIFF_TXT, loreHtml, logoSvg } from './factions.js';
import { cardTip, cardStats } from './card-tip.js';
import { createCardModel } from './card-model.js';
import { GUNSHIP, NUKE } from './sim.js';

const TEXT = {
  de: { title: 'Alle Einheiten', lock: 'Bald verfügbar', research: 'Forschung', resAll: 'Für alle Fraktionen', resOwn: 'Nur diese Fraktion', close: 'Schließen', tier: 'Tier', overview: 'Einheiten je Fraktion', soon: 'folgt', nothing: 'noch keine Einheit', openAll: 'Alles aufklappen', closeAll: 'Alles zuklappen', hover: 'Tier-Überschrift oder Fraktion anklicken: zu-/aufklappen. Mit der Maus auf eine Karte zeigen: alle Werte. Zahlen auf den Karten: Leben, Schaden pro Schuss, Reichweite.', hp: 'Leben', dmg: 'Schaden', range: 'Reichw.', place: (n) => `belegt ${n} ${n === 1 ? 'Platz' : 'Plätze'}`, forts: 'Befestigungen', tac: 'Taktik', chips: 'Chips', scrap: 'Schrott',
    gunship: () => `Flugzeug mit Bordwaffen: du steuerst ${GUNSHIP.secs ?? 30} s lang selbst das Feuer von oben. Jeder Einsatz macht den nächsten 50 % teurer.`,
    nuke: () => `Schlägt nach 5 s ein: ${NUKE.dmg.toLocaleString('de')} Schaden im Radius ${NUKE.r}, auch an eigenen Einheiten. Danach verstrahlt. Jeder Einsatz macht den nächsten 50 % teurer.` },
  en: { title: 'All units', lock: 'Coming soon', research: 'Research', resAll: 'For every faction', resOwn: 'This faction only', close: 'Close', tier: 'Tier', overview: 'Units per faction', soon: 'to come', nothing: 'no unit yet', openAll: 'Expand all', closeAll: 'Collapse all', hover: 'Click a tier heading or a faction to fold it. Point at a card for all numbers. Figures on the cards: health, damage per shot, range.', hp: 'Health', dmg: 'Damage', range: 'Range', place: (n) => `takes ${n} ${n === 1 ? 'place' : 'places'}`, forts: 'Emplacements', tac: 'Tactics', chips: 'chips', scrap: 'scrap',
    gunship: () => `An armed plane: you aim its fire from above for ${GUNSHIP.secs ?? 30} s. Every use makes the next one 50% dearer.`,
    nuke: () => `Hits after 5 s: ${NUKE.dmg.toLocaleString('en')} damage within ${NUKE.r}, your own units too. The ground stays irradiated. Every use makes the next one 50% dearer.` },
};
const TACTICS = ['strike', 'emp', 'gunship', 'nuke'];
let models = null;
const pictures = new Map();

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
    tone(CASCADE.wait - 0.05, 0.28, 140, 260, 0.5, 'sine'); // the shutter goes up
    times.forEach((at, i) => {
      if (i % 2 && n > 28) return; // with many cards only every second one sounds, otherwise it turns into a buzz
      const k = Math.floor((i / Math.max(1, n - 1)) * 15), deg = SCALE[k % 5] + 12 * Math.floor(k / 5);
      tone(at, 0.11, 523.25 * 2 ** (deg / 12), 523.25 * 2 ** (deg / 12), 0.22, 'triangle');
    });
    tone(last + 0.08, 0.5, 1046.5, 1046.5, 0.3, 'sine'); tone(last + 0.08, 0.6, 1568, 1568, 0.16, 'sine'); // settles
  } catch { /* no audio: the picture alone is fine */ }
}

/** The cards of the table (units, research) fall in one after the other along the diagonal from the top left; frames, headings and columns stay put. */
function cascade(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tab = el.querySelector('.um-tab'), cards = [...el.querySelectorAll('.um-k, .um-r, .um-c')].filter((c) => c.offsetWidth > 0);
  if (!cards.length || !tab.animate) return;
  const o = tab.getBoundingClientRect(), W = Math.max(1, o.width), H = Math.max(1, o.height);
  const ranked = cards.map((c) => { const r = c.getBoundingClientRect(); return { c, d: (r.left - o.left) / W + (r.top - o.top) / H * 1.4 }; }).sort((a, b) => a.d - b.d);
  const step = Math.min(CASCADE.step, CASCADE.total / ranked.length), times = [];
  ranked.forEach(({ c }, i) => {
    const delay = CASCADE.wait + i * step; times.push(delay);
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
  const card = (key, places) => {
    const info = key === 'gunship' || key === 'nuke' ? `<div class="ct-name">${cardName(key, l)}</div><div class="ct-desc">${t[key]()}</div>` : cardTip(key, l);
    const chips = chipPrice(key), scrap = scrapPrice(key);
    return `<article class="um-c" data-k="${key}"><div class="um-pic"></div>${info}<div class="um-foot"><b>${cardPrice(key).toLocaleString(l)} $</b>${chips ? `<b class="um-chips">${chips} ${t.chips}</b>` : ''}${scrap ? `<b class="um-chips">${scrap} ${t.scrap}</b>` : ''}${places ? `<span>${t.place(places)}</span>` : ''}</div></article>`;
  };
  const section = (title, keys, places) => `<h3>${title}</h3><div class="um-g">${keys.map((k) => card(k, places)).join('')}</div>`;
  // one table: a row per faction, the tiers from left to right, small cards; the full numbers come up when the pointer rests on a card
  const ROMAN = ['I', 'II', 'III', 'IV'];
  const of = (f, tier) => UNIT_CARDS.filter((k) => UNIT_FACTION[k] === f && TIER[k] === tier).sort((a, b) => cardPrice(a) - cardPrice(b));
  const kc = (key) => {
    const st = cardStats(key), K = (n) => (n >= 1000 ? Math.round(n / 100) / 10 + ' K' : String(n)), ch = chipPrice(key), sc = scrapPrice(key);
    const row = (lab, v) => `<span><em>${lab}</em><b>${v}</b></span>`;
    return `<article class="um-k" data-k="${key}" tabindex="0"><div class="um-pic"></div><div class="um-kn">${cardName(key, l).replace(/\u00ad/g, '')}</div><div class="um-kp">${(cardPrice(key) / 1000).toLocaleString(l)} K${ch ? `<i>${ch} ${t.chips}</i>` : ''}${sc ? `<i>${sc} ${t.scrap}</i>` : ''}</div>${st ? row(t.hp, K(Math.round(st.hp))) + (st.dmg ? row(t.dmg, K(Math.round(st.dmg))) : '') + (st.range ? row(t.range, K(Math.round(st.range))) : '') : ''}</article>`;
  };
  // columns = the factions in the order of the faction choice at the start of a match, rows = the tiers from top to bottom
  const head = `<span class="um-corner"></span>${FACTION_IDS.map((f) => `<div class="um-tf um-f-${f}" data-fac="${f}" role="button" tabindex="0" aria-expanded="true" style="--fc:${FACTIONS[f].color}"><i>▾</i>${logoSvg(f)}<b>${FACTIONS[f][l].name}</b><small>${FACTIONS[f][l].tag}</small>${LORE[f].diff ? `<span class="um-diff" title="${DIFF_TXT[l][LORE[f].diff]}">${[1, 2, 3].map((n) => `<i class="${n <= LORE[f].diff ? 'on' : ''}"></i>`).join('')}<em>${DIFF_TXT[l][LORE[f].diff]}</em></span>` : ''}<p class="um-lore">${loreHtml(LORE[f][l])}</p>${FACTION_SOON.includes(f) ? `<em class="um-soon">${t.lock}</em>` : ''}</div>`).join('')}`;
  const rows = ROMAN.map((r, i) => `<button type="button" class="um-tg" data-tier="${i + 1}" aria-expanded="true"><i>▾</i><span>${t.tier} ${r}<small>${t.place(TIER_PLACES[i + 1])}</small></span></button>` + FACTION_IDS.map((f) => { const ks = of(f, i + 1); return `<div class="um-tc um-f-${f}" data-tier="${i + 1}" data-fac="${f}" style="--fc:${FACTIONS[f].color}"><b class="um-sum">${ks.length || '–'}</b>${ks.length ? ks.map(kc).join('') : `<em>${t.soon}</em>`}</div>`; }).join('')).join('');
  // research: what every faction can do (one band over all columns) and what only one faction can (under its column), prices from the game's own data
  const RES = yardText(l).res, price = (k) => (RT.research[k] / 1000).toLocaleString(l) + ' K';
  const rcard = (k) => `<div class="um-r">${icon('r_' + k, { size: 22 })}<b>${RES[k]?.[0] ?? k}</b><em>${price(k)}</em><small>${RES[k]?.[1] ?? ''}</small></div>`;
  const keys = Object.keys(RT.research), allKeys = keys.filter((k) => !RESEARCH_FACTIONS[k]);
  const resRows = `<div class="um-rl">${t.research}<small>${t.resAll}</small></div><div class="um-tc um-ra" data-tier="0">${allKeys.map(rcard).join('')}</div>` +
    `<div class="um-rl">${t.research}<small>${t.resOwn}</small></div>` + FACTION_IDS.map((f) => { const ks = keys.filter((k) => RESEARCH_FACTIONS[k]?.includes(f)); return `<div class="um-tc um-f-${f}" data-tier="0" data-fac="${f}" style="--fc:${FACTIONS[f].color}"><b class="um-sum">${ks.length || '–'}</b>${ks.length ? ks.map(rcard).join('') : '<em class="um-none">–</em>'}</div>`; }).join('');
  el.innerHTML = `<header><h2>${t.title}</h2><button type="button" class="um-x">${t.close} ✕</button></header><div class="um-body"><div class="um-tab">${head}${rows}${resRows}</div><div class="um-hint"><button type="button" class="um-all" data-all="1">${t.openAll}</button><button type="button" class="um-all" data-all="0">${t.closeAll}</button><span>${t.hover}</span></div>${section(t.forts, FORT_CARDS)}${section(t.tac, TACTICS)}</div><div id="um-tip" hidden></div>`;
  // fold: click a tier heading (whole column) or a faction (whole row); kept between visits
  const tab = el.querySelector('.um-tab');
  let fold = { t: [], f: [] };
  try { fold = { ...fold, ...JSON.parse(localStorage.um_fold || '{}') }; } catch { /* keep default */ }
  const applyFold = () => {
    tab.style.gridTemplateColumns = '104px ' + FACTION_IDS.map((f) => (fold.f.includes(f) ? '56px' : 'minmax(168px,1fr)')).join(' ');
    for (const c of tab.querySelectorAll('.um-tc')) c.classList.toggle('off', fold.t.includes(+c.dataset.tier) || fold.f.includes(c.dataset.fac));
    for (const f of tab.querySelectorAll('.um-tf')) {
      const o = fold.f.includes(f.dataset.fac);
      f.classList.toggle('off', o); f.setAttribute('aria-expanded', String(!o)); f.querySelector('i').textContent = o ? '▸' : '▾';
    }
    for (const g of tab.querySelectorAll('.um-tg')) {
      const o = fold.t.includes(+g.dataset.tier);
      g.classList.toggle('off', o); g.setAttribute('aria-expanded', String(!o)); g.querySelector('i').textContent = o ? '▸' : '▾';
    }
    try { localStorage.um_fold = JSON.stringify(fold); } catch { /* private mode */ }
  };
  const flip = (a, v) => { const i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); applyFold(); };
  tab.addEventListener('click', (e) => {
    const g = e.target.closest('.um-tg'), f = e.target.closest('.um-tf');
    if (g) flip(fold.t, +g.dataset.tier); else if (f) flip(fold.f, f.dataset.fac);
  });
  tab.addEventListener('keydown', (e) => { const f = e.target.closest('.um-tf'); if (f && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(fold.f, f.dataset.fac); } });
  for (const b of el.querySelectorAll('.um-all')) b.addEventListener('click', () => { fold = b.dataset.all === '1' ? { t: [], f: [] } : { t: [1, 2, 3, 4], f: [...FACTION_IDS] }; applyFold(); });
  applyFold();
  const tip = el.querySelector('#um-tip');
  const showTip = (k) => {
    tip.innerHTML = cardTip(k.dataset.k, l); tip.hidden = false;
    const r = k.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.bottom + 8 + h > innerHeight ? Math.max(8, r.top - h - 8) : r.bottom + 8) + 'px';
  };
  el.addEventListener('mouseover', (e) => { const k = e.target.closest('.um-k'); if (k) showTip(k); else if (!e.target.closest('#um-tip')) tip.hidden = true; });
  el.addEventListener('focusin', (e) => { const k = e.target.closest('.um-k'); if (k) showTip(k); });
  el.addEventListener('mouseleave', () => { tip.hidden = true; });
  el.querySelector('.um-body').addEventListener('scroll', () => { tip.hidden = true; });
  document.body.appendChild(el);
  const close = () => { el.remove(); back?.focus(); };
  el.querySelector('.um-x').addEventListener('click', close);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  el.querySelector('.um-x').focus();
  cascade(el); // the empty table first, after half a second the cards rain down from the top left to the bottom right (Ben 17.12.2026)
  // the pictures one per frame, so that the menu opens at once
  const todo = [...el.querySelectorAll('.um-c, .um-k')];
  const paint = () => {
    const c = todo.shift();
    if (!c || !el.isConnected) return;
    const k = c.dataset.k;
    try {
      if (!pictures.has(k)) pictures.set(k, (models ??= createCardModel()).portrait(k));
      if (pictures.get(k)) c.querySelector('.um-pic').style.backgroundImage = `url(${pictures.get(k)})`;
    } catch (err) { console.warn('unit picture', k, err); }
    requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
}
