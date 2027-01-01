// unit-stage-view.js - the frame round the firing demonstration (unit-stage.js): name, short text, close, previous and next unit. The picture itself is the canvas of the game behind it.
import { SHOW } from './unit-stage.js';
import { FORT_CARDS, cardName, cardPrice, priceIn, tierIn, homeOf, WIKI_CARDS, unitPrice, unitChips, unitScrap } from './rt-cards.js';
import { ALT_RES } from './squad.js';
import { statIcon } from './stat-icons.js';
import { yardText } from './yard.js';
import { facMods } from './factions.js';
import { VIP_W } from './vip.js';
import { buildTip, cardTip, statRank, fortPrice, levelSwitch, unitLevels, levelMark, levelNote } from './card-tip.js';
import { RT, TACTICS, workerPrice } from './rt.js';
import { FORT_KINDS } from './sim.js';
import { EMP, GUNSHIP, NUKE, STRIKE } from './sim.js';
import { tacText } from './tac-pick.js';
import { isTacNew } from './tac-new.js';
import { tacNewRows } from './tac-new-text.js';
import { isSite, siteLevels, siteSwitch, siteText } from './site-info.js';
import { slotsOf, slotMods, slotName, modName, modRows, modLine, statName, fitParts, hasTech, TECH_SLOTS } from './fits.js';
import { loadFits, entryOf, activeOf, setSlot, pickVariant, techUsed, VARIANTS } from './fit-store.js';

const T = {
  de: { close: 'Schließen', prev: 'Vorherige Einheit', next: 'Nächste Einheit', tier: 'Tier', stats: 'Werte', best: 'Balken: Platz unter allen Einheiten, voll = Bestwert', chips: 'Chips', scrap: 'Schrott', boss: 'Von Beginn an dabei', total: 'gesamt' },
  en: { close: 'Close', prev: 'Previous unit', next: 'Next unit', tier: 'Tier', stats: 'Stats', best: 'Bars: rank among all units, full = best', chips: 'chips', scrap: 'scrap', boss: 'There from the start', total: 'total' },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
/** The big stats of `key`, read from the card window (card-tip.js), so that both always say the same: the main numbers with a bar, the rest as small rows below. */
function statsHtml(key, tip, t, lang, level, fac, fit = '') { // level: 1 to 3 for an emplacement with upgrades or a unit that collects XP, else 0; fit: its modules in the workshop
  const rows = [...tip.querySelectorAll('.ct-row')].filter((r) => !['chips', 'scrap'].includes(r.dataset.i)), big = rows.filter((r) => r.dataset.s && !(r.dataset.s === 'speed' && !r.querySelector('b').textContent)), rest = rows.filter((r) => !r.dataset.s);
  const n = (v) => v.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US'), unit = WIKI_CARDS.includes(key), chips = unit ? unitChips(key, homeOf(key, fac), ALT_RES) : 0, scrap = unit ? unitScrap(key, homeOf(key, fac), ALT_RES) : 0, // units as in "Classic Alternativ"; emplacements cost the same in every mode
     lab = (r) => r.querySelector('span').textContent, val = (r) => r.querySelector('b').textContent,
     bOf = (r) => { const q = r.querySelector('b'); return q.classList.contains('ct-up') ? `<b class="ct-up">${q.innerHTML.replace(/<i class="ct-base">(.*?)<\/i>/, '<em>$1</em>')}</b>` : `<b>${val(r)}</b>`; }; // a changed number yellow, what it was in brackets
  const up = level > 1 && !unit ? fortPrice(key, level) : null;
  return (level ? levelSwitch(level, lang, unitLevels(key)) : '') + `<div class="sg-pr">${VIP_W.has(key) ? `<b>${t.boss}</b>` : up ? `<b>+${n(up.up)} $</b><span>${t.total} ${n(up.total)} $</span>` : `<b>${n(unit ? unitPrice(key, homeOf(key, fac), { ...ALT_RES, ul: { [key]: level || 1 }, ...(fit ? { fit: { [key]: fit } } : {}) }) : priceIn(key, true))} $</b>${fit && unit ? `<em>(${n(unitPrice(key, homeOf(key, fac), { ...ALT_RES, ul: { [key]: level || 1 } }))} $)</em>` : ''}`}${chips ? `<span title="${t.chips}">${statIcon('chips', 18)}${n(chips)}</span>` : ''}${scrap ? `<span>${statIcon('scrap', 18)}${n(scrap)} ${t.scrap}</span>` : ''}</div>${level > 1 && unit ? `<p class="lv-note">${levelNote(level, lang, key, homeOf(key, fac))}</p>` : ''}`
    + big.map((r, i) => `<div class="sg-r">${statIcon(r.dataset.i, 26)}<span>${lab(r)}</span>${bOf(r)}<i style="--v:${(statRank(key, r.dataset.s, level || 1, fit) * 100).toFixed(1)}%;--d:${fit ? 0 : i * 60}ms"></i></div>`).join('')
    + `<div class="sg-m">${rest.map((r) => `<div>${r.dataset.i ? statIcon(r.dataset.i, 17) : ''}<span>${lab(r)}</span>${bOf(r)}</div>`).join('')}</div><small>${t.best}</small>`;
}
/** The numbers of a tactical strike, straight from the rules. */
function tacHtml(key, lang) {
  const de = lang === 'de', n = (v) => v.toLocaleString(de ? 'de-DE' : 'en-US'), s = (v) => n(Math.round(v * 10) / 10) + ' s', L = (a, b) => (de ? a : b), G = GUNSHIP.guns, cool = { strike: RT.strikeCool, emp: RT.empCool, gunship: RT.gunCool }[key] / 60, own = isTacNew(key) ? tacNewRows(key, lang) : null;
  const big = { strike: [[L('Schaden', 'Damage'), n(STRIKE.dmg)], [L('Radius', 'Radius'), n(STRIKE.r)]],
    emp: [[L('Tempo der Gegner', 'Enemy speed'), '−' + Math.round((1 - EMP.slow) * 100) + ' %'], [L('Dauer', 'Duration'), s(EMP.secs)], [L('Radius', 'Radius'), n(EMP.r)]],
    gunship: [[L('Dauer', 'Duration'), s(GUNSHIP.secs)], [L('Leichtes Geschütz', 'Light gun'), `${G[0].rounds} × ${n(G[0].dmg)}`], [L('Schweres Geschütz', 'Heavy gun'), n(G[1].dmg)]],
    nuke: [[L('Schaden', 'Damage'), n(NUKE.dmg)], [L('Radius', 'Radius'), n(NUKE.r)], [L('Druckwelle', 'Blast wave'), n(NUKE.wave.r)]] }[key] ?? own.big;
  const rest = { strike: [[L('Einschlag nach', 'Impact after'), s(STRIKE.from)]], emp: [[L('Wirkt nach', 'Works after'), s(EMP.delay)]], gunship: [[L('Radius leicht / schwer', 'Radius light / heavy'), `${G[0].r} / ${G[1].r}`]],
    nuke: [[L('Einschlag nach', 'Impact after'), s(NUKE.delay)], [L('Schaden der Druckwelle', 'Blast wave damage'), n(NUKE.wave.dmg)], [L('Strahlung', 'Radiation'), `${Math.round(NUKE.hurt * 100)} % HP/s, ${s(NUKE.secs)}`], [L('Trifft auch eigene', 'Hits your own too'), L('ja', 'yes')]] }[key] ?? own.rest;
  if (key === 'gunship') rest.push([L('Jeder weitere Einsatz', 'Every further use'), '+' + Math.round((RT.tacGrow - 1) * 100) + ' %']);
  if (!own) rest.push(...(cool ? [[L('Abklingzeit', 'Cooldown'), s(cool)]] : [[L('Einsätze je Spiel', 'Uses per match'), 1]]));
  return `<div class="sg-pr"><b>${n(priceIn(key, true))} $</b></div>${big.map(([a, b]) => `<div class="sg-r sg-tc"><span>${a}</span><b>${b}</b></div>`).join('')}<div class="sg-m">${rest.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
}
/** The numbers of the worker, from the window of his card in the unit bar. */
function workerHtml(fac, lang) {
  const d = document.createElement('div'), own = facMods(fac).startWorkers; d.innerHTML = buildTip('worker', lang, { alt: true, faction: fac, workers: own, free: own });
  return `<div class="sg-pr"><b>${workerPrice(0, fac, true).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')} $</b></div><div class="sg-m">${[...d.querySelectorAll('.ct-row')].map((r) => `<div><span>${r.children[0].textContent}</span><b>${r.children[1].textContent}</b></div>`).join('')}</div>`;
}
const DIG = { de: ['Wirtschaft', 'Arbeitet im Hof hinter der Kaserne und bringt laufend Geld.', 'Arbeitet im Hof hinter der Kaserne und steigert die Ölförderung.'], en: ['Economy', 'Works in the yard behind the barracks and earns money all the time.', 'Works in the yard behind the barracks and raises the oil output.'] };
// ---- the workshop (fits.js, Bene 31.12.2026): the same room, with the slots of the unit on the left ----
const FIT_ICON = { armorVal: 'armor', penVal: 'pen', fuel: 'oil', price: 'money' };
const FT = {
  de: { shop: 'Werkstatt', std: 'Standard', tech: 'Tech-Slots der Armee', full: 'Alle Tech-Slots der Armee sind vergeben', vars: 'Variante', on: 'geht ins Match', fac: 'Fraktion' },
  en: { shop: 'Workshop', std: 'Standard', tech: 'Tech slots of the army', full: 'All tech slots of the army are taken', vars: 'Variant', on: 'goes into the match', fac: 'Faction' },
};
const chipOf = (lang) => ([stat, text, good]) => `<i class="${stat === 'price' ? 'p' : good ? 'g' : 'r'}" title="${statName(stat, lang)}">${statIcon(FIT_ICON[stat] ?? stat, 14)}${text}</i>`;
const pipsOf = (used, x) => `<span class="sw-pips" title="${x.tech}">${Array.from({ length: TECH_SLOTS }, (_, i) => `<i${i < used ? ' class="on"' : ''}></i>`).join('')}<b>${used}/${TECH_SLOTS}</b></span>`;
/** What the unit carries, slot by slot (only shown here: the choice is made on the model, Bene 31.12.2026), above it the variants and the factions. */
function shopHtml(key, fac, lang, store, shop) {
  const x = FT[lang] ?? FT.en, e = entryOf(store, fac, key), parts = fitParts(key, e.v[e.on]), used = techUsed(store, fac), left = TECH_SLOTS - techUsed(store, fac, key), chip = chipOf(lang);
  const vars = Array.from({ length: VARIANTS }, (_, i) => `<button type="button" class="sw-var${e.v[i] ? ' sw-full' : ''}" data-var="${i}" aria-pressed="${i === e.on}"${hasTech(e.v[i]) && !hasTech(e.v[e.on]) && left <= 0 ? ` disabled title="${x.full}"` : ` title="${x.vars} ${ROMAN[i + 1]}${i === e.on ? ' · ' + x.on : ''}"`}>${ROMAN[i + 1]}</button>`).join('');
  const facs = shop.facs.length > 1 ? `<div class="sw-facs" role="group" aria-label="${x.fac}">${shop.facs.map((f) => `<button type="button" class="sw-fac" data-fac="${f}" aria-pressed="${f === fac}" style="--c:${shop.color(f)}" title="${shop.name(f)}" aria-label="${shop.name(f)}">${shop.logo(f)}</button>`).join('')}</div>` : '';
  return `<div class="sw-top">${facs}<div class="sw-vars" role="group" aria-label="${x.vars}">${vars}</div></div>`
    + shopSlots(key).map((sl) => `<div class="sw-row${parts[sl] ? '' : ' sw-none'}" data-slot="${sl}"><span>${slotName(sl, lang)}${sl === 't' ? pipsOf(used, x) : ''}</span><b>${parts[sl] ? modName(parts[sl], lang, key) : x.std}</b>${parts[sl] ? `<em>${modRows(parts[sl]).map(chip).join('')}</em>` : ''}</div>`).join('');
}
const shopSlots = (key) => slotsOf(key).filter((sl) => slotMods(key, sl).length);
/** The marks on the model: one per slot, the name of what sits there under it. */
function spotsHtml(key, fac, lang, store) {
  const x = FT[lang] ?? FT.en, parts = fitParts(key, activeOf(store, fac, key));
  return shopSlots(key).map((sl) => `<button type="button" class="sw-spot${parts[sl] ? ' sw-set' : ''}" data-slot="${sl}" aria-expanded="false" aria-label="${slotName(sl, lang)}: ${parts[sl] ? modName(parts[sl], lang, key) : x.std}"><i></i><span>${parts[sl] ? modName(parts[sl], lang, key) : slotName(sl, lang)}</span></button>`).join('');
}
/** The choice of one slot, opened beside its mark: standard and the modules, each with what it gives (green), takes (red) and costs (gold). */
function pickHtml(key, fac, lang, store, slot) {
  const x = FT[lang] ?? FT.en, parts = fitParts(key, activeOf(store, fac, key)), used = techUsed(store, fac), left = TECH_SLOTS - techUsed(store, fac, key), chip = chipOf(lang);
  const mod = (id) => {
    const on = (parts[slot] ?? '') === id, no = slot === 't' && id && !parts.t && left <= 0;
    return `<button type="button" class="sw-mod${id ? '' : ' sw-std'}" data-slot="${slot}" data-id="${id}" aria-pressed="${on}"${no ? ` disabled title="${x.full}"` : id ? '' : ` title="${x.std}" aria-label="${x.std}"`}><b>${id ? modName(id, lang, key) : "∅"}</b>${id ? `<span>${modRows(id).map(chip).join('')}</span>` : ''}</button>`;
  };
  return `<h4>${slotName(slot, lang)}${slot === 't' ? pipsOf(used, x) : ''}</h4><div class="sw-mods">${mod('')}${slotMods(key, slot).map(mod).join('')}</div>`;
}
let leaving = null; // the show that is fading out: taken down at once if another one is opened
/** Opens the show for `key`; `list`: the units of the same page to leaf through; `done(key)` after closing. */
export function openStage(key, list, lang, color, done, fac = null, level = 1, shop = null) { // fac: whose emplacements the show builds, level: their upgrade, or the XP level of a unit; shop: the workshop { facs, lists: { faction: cards }, color(f), name(f), logo(f) }
  leaving?.();
  SHOW.fac = fac; SHOW.lv = level; SHOW.fit = null; SHOW.view.mid = !!shop;
  const store = shop ? loadFits() : null;
  const t = T[lang] ?? T.en, el = document.createElement('div');
  el.id = 'stage'; el.tabIndex = -1; el.style.setProperty('--fc', color || '#ffcc55');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button type="button" class="sg-x" aria-label="${t.close}" title="${t.close}">✕</button><button type="button" class="sg-a sg-p" aria-label="${t.prev}">‹</button><button type="button" class="sg-a sg-n" aria-label="${t.next}">›</button><div class="sg-t"><small></small><h2></h2><p></p></div>${shop ? `<aside class="sg-w" aria-label="${(FT[lang] ?? FT.en).shop}"></aside><div class="sw-spots"></div><div class="sw-pick" hidden></div>` : ''}<aside class="sg-s" aria-label="${t.stats}"></aside>`;
  if (shop) el.classList.add('sg-shop');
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
    const fit = shop ? activeOf(store, fac, k) : ''; if (shop) { SHOW.fit = fit ? { [k]: fit } : null; const w = $('.sg-w'), top = keep ? w.scrollTop : 0; w.innerHTML = shopHtml(k, fac, lang, store, shop); w.scrollTop = top; if (!keep) pick(null); $('.sw-spots').innerHTML = spotsHtml(k, fac, lang, store); if (open) { $('.sw-pick').innerHTML = pickHtml(k, fac, lang, store, open); $(`.sw-spot[data-slot="${open}"]`)?.setAttribute('aria-expanded', 'true'); } }
    const tac = TACTICS.includes(k), name = cardName(k, lang).replace(/\u00ad/g, ''), tmp = document.createElement('div'); const lv = FORT_KINDS.has(k) || unitLevels(k) ? SHOW.lv : 0; if (!tac) tmp.innerHTML = cardTip(k, lang, WIKI_CARDS.includes(k) || FORT_CARDS.includes(k) ? (fit ? { ...ALT_RES, fit: { [k]: fit } } : ALT_RES) : {}, WIKI_CARDS.includes(k) ? homeOf(k, fac) : fac && FORT_CARDS.includes(k) ? fac : undefined, false, lv || undefined);
    $('h2').innerHTML = (unitLevels(k) && lv > 1 ? `<i class="lv-mark">${levelMark(lv)}</i> ` : '') + name; el.setAttribute('aria-label', name); $('small').textContent = (shop ? (FT[lang] ?? FT.en).shop + ' · ' : '') + (tac ? (lang === 'de' ? 'Taktik' : 'Tactics') : VIP_W.has(k) ? 'VIP' : tierIn(k, true) ? `${t.tier} ${ROMAN[tierIn(k, true)]}` : ''); $('p').textContent = tac ? tacText(k, lang) : tmp.querySelector('.ct-desc')?.textContent ?? '';
    { const s = $('.sg-s'), top = keep && shop ? s.scrollTop : 0; s.innerHTML = tac ? tacHtml(k, lang) : statsHtml(k, tmp, t, lang, lv, fac, fit); s.scrollTop = top; }
    if (!keep) SHOW.resetView(k); SHOW.start(k);
  };
  const step = (d) => { if (list.length > 1) show(list[(list.indexOf(key) + d + list.length) % list.length]); };
  // in the main menu it hangs below the bar, which stays usable; it fades in and out in 0.2 s and the wiki under it the other way round (start.css)
  const wiki = document.getElementById('units'); if (wiki) wiki.inert = true;
  const onBar = (e) => { if (e.target.closest?.('.mb button') && el.isConnected) close(true); };
  document.addEventListener('click', onBar, true);
  let gone = false;
  const close = (fromBar = false) => {
    if (gone) return; gone = true; document.removeEventListener('click', onBar, true); cancelAnimationFrame(raf);
    el.classList.add('sg-gone'); el.inert = true; document.body.classList.add('stage-out');
    if (wiki && !wiki.classList.contains('um-gone')) wiki.inert = false;
    const down = () => { if (leaving !== down) return; leaving = null; clearTimeout(timer); SHOW.stop(); SHOW.fit = null; SHOW.view.mid = false; document.body.classList.remove('stage', 'stage-out'); el.remove(); }; // the show plays on while it fades
    leaving = down; const timer = setTimeout(down, 200);
    if (!fromBar) done?.(key);
  };
  $('.sg-s').addEventListener('click', (e) => { const b = e.target.closest('.lv-sw button'); if (!b) return; SHOW.lv = +b.dataset.lv; show(key, true); $(`.lv-sw button[data-lv="${SHOW.lv}"]`).focus({ preventScroll: true }); });
  let open = null, raf = 0, down = null; // open: the slot whose choice stands beside its mark
  const pick = (slot) => { // opens the choice of a slot (null: closes it); the camera stops swaying while it is open
    open = slot; const p = $('.sw-pick'); if (!p) return;
    for (const b of el.querySelectorAll('.sw-spot')) b.setAttribute('aria-expanded', String(b.dataset.slot === slot));
    if (slot) { p.innerHTML = pickHtml(key, fac, lang, store, slot); p.hidden = false; p.classList.remove('sw-in'); void p.offsetWidth; p.classList.add('sw-in'); view.held = true; } else p.hidden = true;
  };
  if (shop) {
    const place = () => { // the marks follow the model (the choice has its fixed place under it, so it never covers the unit)
      raf = requestAnimationFrame(place); const at = SHOW.spots?.(), box = el.getBoundingClientRect(), layer = $('.sw-spots'); layer.classList.toggle('sw-off', !at); if (!at) return;
      for (const b of layer.children) { const q = at[b.dataset.slot]; if (!q) { b.hidden = true; continue; } b.hidden = false; b.style.transform = `translate(${(q[0] - box.left).toFixed(1)}px,${(q[1] - box.top).toFixed(1)}px)`; b._at = q; }
    };
    place();
    el.addEventListener('click', (e) => { // a mark on the model, a module of its choice, a variant or another faction: saved at once (fit-store.js), the unit in the room is fitted out anew
      const spot = e.target.closest('.sw-spot'), m = e.target.closest('.sw-mod'), v = e.target.closest('.sw-var'), f = e.target.closest('.sw-fac'), again = (sel) => { show(key, true); $(sel)?.focus({ preventScroll: true }); };
      if (spot) pick(open === spot.dataset.slot ? null : spot.dataset.slot);
      else if (m && !m.disabled) { if (m.getAttribute('aria-pressed') !== 'true' && setSlot(store, fac, key, m.dataset.slot, m.dataset.id)) again(`.sw-mod[data-slot="${m.dataset.slot}"][data-id="${m.dataset.id}"]`); }
      else if (v && !v.disabled) { if (pickVariant(store, fac, key, +v.dataset.var)) again(`.sw-var[data-var="${v.dataset.var}"]`); }
      else if (f && f.dataset.fac !== fac) { fac = SHOW.fac = f.dataset.fac; shop.picked?.(fac); list = shop.lists[fac]; el.style.setProperty('--fc', shop.color(fac)); $('.sg-p').hidden = $('.sg-n').hidden = list.length < 2; show(list[0]); $(`.sw-fac[data-fac="${fac}"]`)?.focus({ preventScroll: true }); }
    });
    // a click on the model itself takes the nearest mark (the weapon, the chest ...); a click beside everything closes the choice
    el.addEventListener('pointerdown', (e) => { down = e.target.closest('button, .sg-w, .sg-s, .sw-pick') ? null : [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
      let best = null, far = 90; for (const b of el.querySelectorAll('.sw-spot:not([hidden])')) { const d = b._at ? Math.hypot(b._at[0] - e.clientX, b._at[1] - e.clientY) : 1e9; if (d < far) { far = d; best = b; } }
      pick(best ? best.dataset.slot : null);
    });
    $('.sg-w').addEventListener('pointerover', (e) => { const r = e.target.closest('.sw-row'); for (const b of el.querySelectorAll('.sw-spot')) b.classList.toggle('sw-hot', !!r && b.dataset.slot === r.dataset.slot); });
    $('.sg-w').addEventListener('pointerleave', () => { for (const b of el.querySelectorAll('.sw-spot')) b.classList.remove('sw-hot'); });
  }
  $('.sg-x').onclick = () => close(); $('.sg-p').onclick = () => step(-1); $('.sg-n').onclick = () => step(1);
  $('.sg-p').hidden = $('.sg-n').hidden = list.length < 2;
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (open) { const b = $(`.sw-spot[data-slot="${open}"]`); pick(null); b?.focus({ preventScroll: true }); } else close(); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key !== 'Tab') return;
    if (e.key === 'Tab') { const b = [...el.querySelectorAll('button:not([hidden])')], i = b.indexOf(document.activeElement); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); }
    e.preventDefault(); e.stopPropagation();
  });
  el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button, .sg-w')) { el.setPointerCapture(e.pointerId); view.held = true; } });
  el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) { view.yaw -= e.movementX * 0.008; view.pitch = Math.max(0.03, Math.min(1.4, view.pitch + e.movementY * 0.006)); } });
  el.addEventListener('wheel', (e) => { const s = e.target.closest('.sg-s, .sg-w'); if (s && s.scrollHeight > s.clientHeight + 1) return; e.preventDefault(); view.zoom = Math.max(0.35, Math.min(2.5, view.zoom * (e.deltaY > 0 ? 0.9 : 1.1))); }, { passive: false });
  document.body.append(el); document.body.classList.add('stage');
  show(key); $('.sg-x').focus({ preventScroll: true });
}
