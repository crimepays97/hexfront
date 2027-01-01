// units-pc.js - on a PC the unit overview of units-menu.js is a soft layer over the start screen: head row with faction switch and sections (styles: units-pc.css).
const W = 1196, H = 694; // the layer as drawn; a larger window scales it as a whole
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
  head.append(mark, name, tabs, secs);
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
    if (Math.abs(z - 1) < 0.02) z = 1; // keeps the 2 px frames sharp
    Object.assign(el.style, { zoom: z, left: left / z + 'px', top: top / z + 'px', width: Math.min(W, (innerWidth - left - 12) / z) + 'px', height: Math.min(H, (innerHeight - top - 12) / z) + 'px' });
  };
  fit();
  addEventListener('resize', fit);
  const view = {
    page(p, pg) {
      const fac = p && o.isFac(p);
      shown = fac ? pg : null;
      el.style.setProperty('--fc', p ? o.colorOf(p) : '#4fb35c');
      mark.hidden = !p; secs.hidden = !fac; tabs.hidden = !fac;
      mark.innerHTML = p ? o.logo(p) : '';
      if (!p) name.innerHTML = `<b>${de ? 'Kommandozentrale' : 'Command centre'}</b>`;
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
