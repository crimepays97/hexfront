// pick.js - Fraktionswahl nach "Bereit" (Server-Phase "pick"): ein Overlay über dem sichtbaren Spielfeld, 20 s Zeit.
// Wer bis dahin nicht gewählt hat, bekommt vom Server eine zufällige Fraktion; dann beginnt das Spiel.
import { FACTION_IDS, FACTIONS, logoSvg } from './factions.js';

const T = {
  de: { head: 'Fraktion wählen', perks: 'Vorteile', units: 'Spezialeinheiten', res: 'Eigene Ressource', bld: 'Eigene Gebäude', wait: 'Gewählt. Warte auf den Gegner …', rnd: 'Ohne Wahl entscheidet das Los.', s: 's' },
  en: { head: 'Choose your faction', perks: 'Advantages', units: 'Special units', res: 'Own resource', bld: 'Own buildings', wait: 'Chosen. Waiting for the opponent …', rnd: 'Without a choice, lots are drawn.', s: 's' },
};
export const PICK_SECONDS = 20;
let el = null, timer = 0, shown = '', hover = FACTION_IDS[0], last = null;

const detail = (id, lang) => {
  const F = FACTIONS[id], t = F[lang], x = T[lang];
  return `${logoSvg(id)}<div class="fc-x"><b>${t.name}</b><p>${t.desc}</p></div><dl><dt>${x.perks}</dt><dd><ul>${t.perks.map((p) => `<li>${p}</li>`).join('')}</ul></dd><dt>${x.units}</dt><dd>${t.units}</dd><dt>${x.res}</dt><dd>${t.res}</dd><dt>${x.bld}</dt><dd>${t.bld}</dd></dl>`;
};

function close() {
  if (el) el.remove();
  el = null; clearInterval(timer); timer = 0; shown = ''; last = null;
}

/** o: { show, lang, endAt (local ms), chosen: id | null, onPick(id) } */
export function pickUpdate(o) {
  if (!o.show) { close(); return; }
  last = o;
  const lang = o.lang === 'en' ? 'en' : 'de', x = T[lang];
  if (!el) {
    if (navigator.webdriver && !/[?&]pick\b/.test(location.search)) { if (!o.chosen) o.onPick(FACTION_IDS[0]); return; } // automated browsers choose at once
    el = document.createElement('div');
    el.id = 'pick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', x.head);
    el.innerHTML =
      `<div class="pk-top"><div class="fc-h">${x.head}</div><div class="pk-bar"><i></i></div><div class="pk-s">${PICK_SECONDS}</div></div>` +
      `<div class="fc-row" role="radiogroup" aria-label="${x.head}">${FACTION_IDS.map((id, i) => `<button type="button" class="fc-b" role="radio" data-fac="${id}" style="--fc:${FACTIONS[id].color}">${logoSvg(id)}<span class="fc-n">${FACTIONS[id][lang].name}</span><span class="fc-t">${FACTIONS[id][lang].tag}</span></button>`).join('')}</div>` +
      '<div class="fc-d"></div><div class="pk-w"></div>';
    document.body.appendChild(el);
    const show = (id) => { hover = id; el.querySelector('.fc-d').style.setProperty('--fc', FACTIONS[id].color); el.querySelector('.fc-d').innerHTML = detail(id, lang); };
    el.addEventListener('mouseover', (e) => { const b = e.target.closest('[data-fac]'); if (b && !last.chosen) show(b.dataset.fac); });
    el.addEventListener('focusin', (e) => { const b = e.target.closest('[data-fac]'); if (b && !last.chosen) show(b.dataset.fac); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-fac]:not(:disabled)'); if (b && !last.chosen) { show(b.dataset.fac); last.onPick(b.dataset.fac); } });
    el.show = show;
    show(hover);
    const tick = () => {
      const left = Math.max(0, (last.endAt - Date.now()) / 1000);
      el.querySelector('.pk-s').textContent = Math.ceil(left) + ' ' + x.s;
      el.querySelector('.pk-bar i').style.transform = `scaleX(${Math.min(1, left / PICK_SECONDS)})`;
    };
    timer = setInterval(tick, 100); tick();
    addEventListener('keydown', onKey);
  }
  const k = (o.chosen || '') + '|' + lang;
  if (k !== shown) {
    shown = k;
    el.querySelectorAll('[data-fac]').forEach((b) => { b.setAttribute('aria-checked', String(b.dataset.fac === o.chosen)); b.disabled = !!o.chosen; });
    if (o.chosen) el.show(o.chosen);
    el.querySelector('.pk-w').textContent = o.chosen ? x.wait : x.rnd;
  }
}

function onKey(e) {
  if (!el) { removeEventListener('keydown', onKey); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || last.chosen) return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < FACTION_IDS.length) { e.preventDefault(); e.stopPropagation(); last.onPick(FACTION_IDS[i]); }
}
