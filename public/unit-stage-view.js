// unit-stage-view.js - the frame round the firing demonstration (unit-stage.js): name, short text, close, previous and next unit. The picture itself is the canvas of the game behind it.
import { SHOW } from './unit-stage.js';
import { FORT_CARDS, cardName, cardPrice, priceIn, tierIn, homeOf, WIKI_CARDS, unitPrice, unitChips, unitScrap } from './rt-cards.js';
import { ALT_RES } from './squad.js';
import { statIcon } from './stat-icons.js';
import { yardText } from './yard.js';
import { facMods } from './factions.js';
import { buildTip, cardTip, statRank, fortPrice, levelSwitch, unitLevels, levelMark, levelNote } from './card-tip.js';
import { RT, TACTICS, workerPrice } from './rt.js';
import { FORT_KINDS } from './sim.js';
import { EMP, GUNSHIP, NUKE, STRIKE } from './sim.js';
import { tacText } from './tac-pick.js';
import { isSite, siteLevels, siteSwitch, siteText } from './site-info.js';

const T = {
  de: { close: 'Schließen', prev: 'Vorherige Einheit', next: 'Nächste Einheit', tier: 'Tier', stats: 'Werte', best: 'Balken: Platz unter allen Einheiten, voll = Bestwert', chips: 'Chips', scrap: 'Schrott', boss: 'Von Beginn an dabei', total: 'gesamt' },
  en: { close: 'Close', prev: 'Previous unit', next: 'Next unit', tier: 'Tier', stats: 'Stats', best: 'Bars: rank among all units, full = best', chips: 'chips', scrap: 'scrap', boss: 'There from the start', total: 'total' },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
/** The big stats of `key`, read from the card window (card-tip.js), so that both always say the same: the main numbers with a bar, the rest as small rows below. */
function statsHtml(key, tip, t, lang, level, fac) { // level: 1 to 3 for an emplacement with upgrades or a unit that collects XP, else 0
  const rows = [...tip.querySelectorAll('.ct-row')].filter((r) => !['chips', 'scrap'].includes(r.dataset.i)), big = rows.filter((r) => r.dataset.s && !(r.dataset.s === 'speed' && !r.querySelector('b').textContent)), rest = rows.filter((r) => !r.dataset.s);
  const n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), unit = WIKI_CARDS.includes(key), chips = unit ? unitChips(key, homeOf(key, fac), ALT_RES) : 0, scrap = unit ? unitScrap(key, homeOf(key, fac), ALT_RES) : 0, // units as in "Classic Alternativ"; emplacements cost the same in every mode
     lab = (r) => r.querySelector('span').textContent, val = (r) => r.querySelector('b').textContent;
  const up = level > 1 && !unit ? fortPrice(key, level) : null;
  return (level ? levelSwitch(level, lang, unitLevels(key)) : '') + `<div class="sg-pr">${key === 'bos' ? `<b>${t.boss}</b>` : up ? `<b>+${n(up.up)} $</b><span>${t.total} ${n(up.total)} $</span>` : `<b>${n(unit ? unitPrice(key, homeOf(key, fac), { ...ALT_RES, ul: { [key]: level || 1 } }) : priceIn(key, true))} $</b>`}${chips ? `<span title="${t.chips}">${statIcon('chips', 18)}${n(chips)}</span>` : ''}${scrap ? `<span>${statIcon('scrap', 18)}${n(scrap)} ${t.scrap}</span>` : ''}</div>${level > 1 && unit ? `<p class="lv-note">${levelNote(level, lang, key, homeOf(key, fac))}</p>` : ''}`
    + big.map((r, i) => `<div class="sg-r">${statIcon(r.dataset.i, 26)}<span>${lab(r)}</span><b>${val(r)}</b><i style="--v:${(statRank(key, r.dataset.s, level || 1) * 100).toFixed(1)}%;--d:${i * 60}ms"></i></div>`).join('')
    + `<div class="sg-m">${rest.map((r) => `<div>${r.dataset.i ? statIcon(r.dataset.i, 17) : ''}<span>${lab(r)}</span><b>${val(r)}</b></div>`).join('')}</div><small>${t.best}</small>`;
}
/** The numbers of a tactical strike, straight from the rules. */
function tacHtml(key, lang) {
  const de = lang === 'de', n = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US'), s = (v) => n(Math.round(v * 10) / 10) + ' s', L = (a, b) => (de ? a : b), G = GUNSHIP.guns, cool = { strike: RT.strikeCool, emp: RT.empCool, gunship: RT.gunCool }[key] / 60;
  const big = { strike: [[L('Schaden', 'Damage'), n(STRIKE.dmg)], [L('Radius', 'Radius'), n(STRIKE.r)]],
    emp: [[L('Tempo der Gegner', 'Enemy speed'), '−' + Math.round((1 - EMP.slow) * 100) + ' %'], [L('Dauer', 'Duration'), s(EMP.secs)], [L('Radius', 'Radius'), n(EMP.r)]],
    gunship: [[L('Dauer', 'Duration'), s(GUNSHIP.secs)], [L('Leichtes Geschütz', 'Light gun'), `${G[0].rounds} × ${n(G[0].dmg)}`], [L('Schweres Geschütz', 'Heavy gun'), n(G[1].dmg)]],
    nuke: [[L('Schaden', 'Damage'), n(NUKE.dmg)], [L('Radius', 'Radius'), n(NUKE.r)], [L('Druckwelle', 'Blast wave'), n(NUKE.wave.r)]] }[key];
  const rest = { strike: [[L('Einschlag nach', 'Impact after'), s(STRIKE.from)]], emp: [[L('Wirkt nach', 'Works after'), s(EMP.delay)]], gunship: [[L('Radius leicht / schwer', 'Radius light / heavy'), `${G[0].r} / ${G[1].r}`]],
    nuke: [[L('Einschlag nach', 'Impact after'), s(NUKE.delay)], [L('Schaden der Druckwelle', 'Blast wave damage'), n(NUKE.wave.dmg)], [L('Strahlung', 'Radiation'), `${Math.round(NUKE.hurt * 100)} % HP/s, ${s(NUKE.secs)}`], [L('Trifft auch eigene', 'Hits your own too'), L('ja', 'yes')]] }[key];
  if (key === 'gunship') rest.push([L('Jeder weitere Einsatz', 'Every further use'), '+' + Math.round((RT.tacGrow - 1) * 100) + ' %']);
  rest.push(...(cool ? [[L('Abklingzeit', 'Cooldown'), s(cool)]] : [[L('Einsätze je Spiel', 'Uses per match'), 1]]));
  return `<div class="sg-pr"><b>${n(priceIn(key, true))} $</b></div>${big.map(([a, b]) => `<div class="sg-r sg-tc"><span>${a}</span><b>${b}</b></div>`).join('')}<div class="sg-m">${rest.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
}
/** The numbers of the worker, from the window of his card in the unit bar. */
function workerHtml(fac, lang) {
  const d = document.createElement('div'), own = facMods(fac).startWorkers; d.innerHTML = buildTip('worker', lang, { alt: true, faction: fac, workers: own, free: own });
  return `<div class="sg-pr"><b>${workerPrice(0, fac, true).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} $</b></div><div class="sg-m">${[...d.querySelectorAll('.ct-row')].map((r) => `<div><span>${r.children[0].textContent}</span><b>${r.children[1].textContent}</b></div>`).join('')}</div>`;
}
const DIG = { de: ['Wirtschaft', 'Arbeitet im Hof hinter der Kaserne und bringt laufend Geld.', 'Arbeitet im Hof hinter der Kaserne und steigert die Ölförderung.'], en: ['Economy', 'Works in the yard behind the barracks and earns money all the time.', 'Works in the yard behind the barracks and raises the oil output.'] };
let leaving = null; // the show that is fading out: taken down at once if another one is opened
/** Opens the show for `key`; `list`: the units of the same page to leaf through; `done(key)` after closing. */
export function openStage(key, list, lang, color, done, fac = null, level = 1) { // fac: whose emplacements the show builds, level: their upgrade, or the XP level of a unit
  leaving?.();
  SHOW.fac = fac; SHOW.lv = level;
  const t = T[lang] ?? T.en, el = document.createElement('div');
  el.id = 'stage'; el.tabIndex = -1; el.style.setProperty('--fc', color || '#ffcc55');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button type="button" class="sg-x" aria-label="${t.close}" title="${t.close}">✕</button><button type="button" class="sg-a sg-p" aria-label="${t.prev}">‹</button><button type="button" class="sg-a sg-n" aria-label="${t.next}">›</button><div class="sg-t"><small></small><h2></h2><p></p></div><aside class="sg-s" aria-label="${t.stats}"></aside>`;
  const $ = (s) => el.querySelector(s), view = SHOW.view;
  const show = (k, keep = false) => { // keep: the camera stays (another level of the same emplacement)
    key = k;
    if (k === 'worker') { const x = DIG[lang] ?? DIG.en; $('h2').textContent = yardText(lang).worker; el.setAttribute('aria-label', yardText(lang).worker); $('small').textContent = x[0]; $('p').textContent = x[facMods(fac).workerOil ? 2 : 1]; $('.sg-s').innerHTML = workerHtml(fac, lang); $('.sg-s').scrollTop = 0; SHOW.resetView(k); SHOW.start(k); return; }
    if (isSite(k)) { // a building: it stands there and works
      const lv = SHOW.lv = Math.min(SHOW.lv || 1, siteLevels(k, fac)), x = siteText(k, fac, lang, lv), n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
      $('h2').textContent = x.name; el.setAttribute('aria-label', x.name); $('small').textContent = x.sub; $('p').textContent = x.what;
      $('.sg-s').innerHTML = `${siteSwitch(k, fac, lv, lang)}${x.price ? `<div class="sg-pr"><b>${x.first ? '' : '+'}${n(x.price)} $</b></div>` : ''}<div class="sg-m">${x.rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`; $('.sg-s').scrollTop = 0;
      if (!keep) { SHOW.resetView(k); Object.assign(view, { yaw: 1.05, pitch: 0.42 }); } SHOW.start(k); return;
    }
    const tac = TACTICS.includes(k), name = cardName(k, lang).replace(/\u00ad/g, ''), tmp = document.createElement('div'); const lv = FORT_KINDS.has(k) || unitLevels(k) ? SHOW.lv : 0; if (!tac) tmp.innerHTML = cardTip(k, lang, WIKI_CARDS.includes(k) || FORT_CARDS.includes(k) ? ALT_RES : {}, WIKI_CARDS.includes(k) ? homeOf(k, fac) : fac && FORT_CARDS.includes(k) ? fac : undefined, false, lv || undefined);
    $('h2').innerHTML = (unitLevels(k) && lv > 1 ? `<i class="lv-mark">${levelMark(lv)}</i> ` : '') + name; el.setAttribute('aria-label', name); $('small').textContent = tac ? (lang === 'de' ? 'Taktik' : 'Tactics') : tierIn(k, true) ? `${t.tier} ${ROMAN[tierIn(k, true)]}` : ''; $('p').textContent = tac ? tacText(k, lang) : tmp.querySelector('.ct-desc')?.textContent ?? '';
    $('.sg-s').innerHTML = tac ? tacHtml(k, lang) : statsHtml(k, tmp, t, lang, lv, fac); $('.sg-s').scrollTop = 0;
    if (!keep) SHOW.resetView(k); SHOW.start(k);
  };
  const step = (d) => { if (list.length > 1) show(list[(list.indexOf(key) + d + list.length) % list.length]); };
  // in the main menu it hangs below the bar, which stays usable; it fades in and out in 0.2 s and the wiki under it the other way round (start.css)
  const wiki = document.getElementById('units'); if (wiki) wiki.inert = true;
  const onBar = (e) => { if (e.target.closest?.('.mb button') && el.isConnected) close(true); };
  document.addEventListener('click', onBar, true);
  let gone = false;
  const close = (fromBar = false) => {
    if (gone) return; gone = true; document.removeEventListener('click', onBar, true);
    el.classList.add('sg-gone'); el.inert = true; document.body.classList.add('stage-out');
    if (wiki && !wiki.classList.contains('um-gone')) wiki.inert = false;
    const down = () => { if (leaving !== down) return; leaving = null; clearTimeout(timer); SHOW.stop(); document.body.classList.remove('stage', 'stage-out'); el.remove(); }; // the show plays on while it fades
    leaving = down; const timer = setTimeout(down, 200);
    if (!fromBar) done?.(key);
  };
  $('.sg-s').addEventListener('click', (e) => { const b = e.target.closest('.lv-sw button'); if (!b) return; SHOW.lv = +b.dataset.lv; show(key, true); $(`.lv-sw button[data-lv="${SHOW.lv}"]`).focus({ preventScroll: true }); });
  $('.sg-x').onclick = () => close(); $('.sg-p').onclick = () => step(-1); $('.sg-n').onclick = () => step(1);
  $('.sg-p').hidden = $('.sg-n').hidden = list.length < 2;
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key !== 'Tab') return;
    if (e.key === 'Tab') { const b = [...el.querySelectorAll('button:not([hidden])')], i = b.indexOf(document.activeElement); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
    e.preventDefault(); e.stopPropagation();
  });
  el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { el.setPointerCapture(e.pointerId); view.held = true; } });
  el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) { view.yaw -= e.movementX * 0.008; view.pitch = Math.max(0.03, Math.min(1.4, view.pitch + e.movementY * 0.006)); } });
  el.addEventListener('wheel', (e) => { const s = e.target.closest('.sg-s'); if (s && s.scrollHeight > s.clientHeight + 1) return; e.preventDefault(); view.zoom = Math.max(0.35, Math.min(2.5, view.zoom * (e.deltaY > 0 ? 0.9 : 1.1))); }, { passive: false });
  document.body.append(el); document.body.classList.add('stage');
  show(key); $('.sg-x').focus({ preventScroll: true });
}
