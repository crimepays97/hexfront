// units-pc.js - on a PC the unit overview of units-menu.js is a soft layer over the start screen: a list of everything, then for a faction an almost full-screen window with a head row, tiers and large cards (styles: units-pc.css).
import { UI } from './ui-scale.js';

const W = 1196, H = 694; // the layer as drawn; a larger window scales it as a whole
const EDGE = 20; // free rim right of and below an open page
const line = (d) => `<svg class="fc-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const STRIKE = line('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>');
const DUEL = line('<path d="M4 4l12 12M20 4L8 16M13.5 18.5l5-5M5.5 13.5l5 5M16.5 16.5l3.5 3.5M7.5 16.5L4 20"/>');
const FLAG = line('<path d="M5 21V4M5 5h13l-3 4 3 4H5"/>');

/** The first view on a PC: the factions, what to look up and the tools as one list; replaces the tiles in `land`. */
function list(land, o, de) {
  const row = (attr, icon, name, sub = '', color = '') => `<button type="button" class="um-row" ${attr}${color ? ` style="--ic:${color}"` : ''}>${icon}<span>${name}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  const page = (p, color) => row(`data-go="${p}"`, o.logo(p), o.label(p), '', color);
  const facs = o.pages.filter(o.isFac).map((p) => page(p, o.colorOf(p))).join('');
  const know = row('data-go="common"', o.logo('common'), de ? 'Allgemein' : 'General', de ? 'Befestigungen, Häuser der Stadt' : 'Emplacements, houses of the town')
    + row('data-go="common" data-at="tac"', STRIKE, de ? 'Taktikschläge' : 'Tactical strikes', o.strikes)
    + page('cards');
  const tools = page('shop') + row('data-do="duel"', DUEL, de ? 'Duell-Simulator' : 'Duel simulator') + row('data-do="flag"', FLAG, de ? 'Flaggen-Designer' : 'Flag designer');
  land.innerHTML = `<h3>${de ? 'Fraktionen' : 'Factions'}</h3>${facs}<h3>${de ? 'Nachschlagen' : 'Reference'}</h3>${know}<h3>${de ? 'Werkzeuge' : 'Tools'}</h3>${tools}`;
}

const SECS = [['units', 'Einheiten', 'Units'], ['sites', 'Gebäude', 'Buildings'], ['own', 'Befestigungen', 'Defences'], ['research']];

/** Turns the full-screen view `el` into the layer over `start`. Returns { page(faction or page id or null, section element), close() }. */
export function dressUnitsPc(el, start, o) {
  const de = o.lang === 'de';
  el.classList.add('um-pc');
  el.removeAttribute('aria-modal'); // the list on the left stays usable
  start.classList.add('um-open');
  const head = el.querySelector('header'), back = head.querySelector('.um-back'), tabs = head.querySelector('.um-tabs');
  back.textContent = '‹ ' + (de ? 'Übersicht' : 'Overview');
  const mark = document.createElement('span'), name = document.createElement('div'), secs = document.createElement('div');
  mark.className = 'pc-logo'; name.className = 'pc-nm'; secs.className = 'pc-secs';
  for (const [id, german, english] of SECS) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.sec = id;
    b.textContent = id === 'research' ? o.research : de ? german : english;
    secs.append(b);
  }
  head.append(mark, name, tabs, secs); // no X (Bene 01.01.2027): Esc, "Übersicht" and the list lead away
  const land = el.querySelector('.um-land');
  list(land, o, de);
  land.addEventListener('keydown', (e) => { // up and down walk through the list
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, rows = [...land.querySelectorAll('.um-row')];
    if (!d) return;
    e.preventDefault();
    rows[(rows.indexOf(document.activeElement) + d + rows.length) % rows.length].focus();
  });
  let sec = 'units', shown = null;
  const apply = () => {
    if (!shown) return;
    if (!shown.querySelector(`:scope > [data-sec="${sec}"]`)) sec = 'units';
    for (const c of shown.children) if (c.dataset.sec) c.classList.toggle('pc-off', c.dataset.sec !== sec);
    for (const b of secs.children) b.classList.toggle('on', b.dataset.sec === sec);
    const rt = sec === 'research' && shown.querySelector('.um-rtree');
    if (rt) requestAnimationFrame(() => o.draw(rt)); // its lines need a visible tree
    shown.scrollTop = 0;
  };
  secs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { sec = b.dataset.sec; apply(); } });
  const fit = () => {
    const list = start.querySelector('#stLst .st-main').getBoundingClientRect(), title = start.querySelector('#stLst .mb-brand').getBoundingClientRect();
    const left = list.right + 32, top = title.bottom + 26;
    let z = Math.min(1.4, Math.max(0.8, Math.min((innerWidth - left - 32) / W, (innerHeight - top - 18) / H)));
    z = UI.k > 1 ? Math.max(z, Math.min(z * UI.k, (innerHeight - top - 18) / H)) : Math.max(0.6, z * UI.k); // the size the player chose; larger only as long as the whole list fits
    if (Math.abs(z - 1) < 0.02) z = 1; // keeps the 2 px frames sharp
    // a page beside the list: from the line under the title to the right and lower edge, the list stays where it was
    if (el.classList.contains('um-panel')) {
      const y = title.bottom + 8;
      el.style.setProperty('--lift', (top - y) / z + 'px');
      el.classList.toggle('um-narrow', (innerWidth - left - EDGE) / z - 397 < 1000); // the section buttons get a line of their own
      Object.assign(el.style, { zoom: z, left: left / z + 'px', top: y / z + 'px', width: (innerWidth - left - EDGE) / z + 'px', height: (innerHeight - y - EDGE) / z + 'px' });
      return;
    }
    Object.assign(el.style, { zoom: z, left: left / z + 'px', top: top / z + 'px', width: Math.min(W, (innerWidth - left - 12) / z) + 'px', height: Math.min(H, (innerHeight - top - 12) / z) + 'px' });
  };
  fit();
  addEventListener('resize', fit);
  const view = {
    page(p, pg) {
      const fac = p && o.isFac(p);
      shown = fac ? pg : null;
      el.classList.toggle('um-full', !!fac);
      el.classList.toggle('um-panel', !!p);
      for (const r of land.querySelectorAll('.um-row[data-go]')) if (r.dataset.go === p && !r.dataset.at) r.setAttribute('aria-current', 'true'); else r.removeAttribute('aria-current');
      fit();
      el.style.setProperty('--fc', p ? o.colorOf(p) : '#4fb35c');
      mark.hidden = !p; secs.hidden = !fac; tabs.hidden = !fac;
      mark.innerHTML = p ? o.logo(p) : '';
      if (!p) name.innerHTML = '';
      else if (!fac) name.innerHTML = `<b>${o.label(p)}</b>`;
      else {
        const facts = o.props(p).filter((x) => !o.tags.some((tag) => x.includes(tag)));
        name.innerHTML = `<b>${o.label(p)}${o.diff(p)}</b><small>${o.tagOf(p)}</small><small class="pc-facts">${facts.map((x) => `<span>${x}</span>`).join('<i> · </i>')}</small>`;
        let key = '';
        let n = 0;
        for (const c of pg.children) { if (c.tagName === 'H3') key = SECS[n++]?.[0] ?? key; if (key) c.dataset.sec = key; }
        secs.querySelector('[data-sec="research"]').hidden = !pg.querySelector(':scope > [data-sec="research"]');
        apply();
      }
    },
    close() { removeEventListener('resize', fit); start.classList.remove('um-open'); },
  };
  view.page(null); // the overview is shown first
  return view;
}
