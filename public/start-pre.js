// start-pre.js - the window before a match on a PC: steps line, back line and the chosen entry of the list (styles: start-pre.css).
const STEPS = { de: ['Spielmodus', 'Karte', 'Gegner', 'Botstärke', 'Esc: Abbrechen'], en: ['Game mode', 'Map', 'Opponent', 'Bot strength', 'Esc: Cancel'] };

/** Watches the menu of start.js and dresses its window each time it is filled anew. */
export function dressWindow(el, lang) {
  const [mode, map, foe, bot, esc] = STEPS[lang] ?? STEPS.en;
  let picked = ''; // name of the map taken in the map window; the rules leave it out for the standard map
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-map]');
    if (b) picked = b.dataset.label || b.closest('.st-side')?.querySelector('h2')?.textContent || '';
    else if (e.target.closest('[data-go], [data-game]')) picked = '';
  }, true);
  // the window starts level with the list, which moves down with a larger title
  const level = () => {
    const list = el.querySelector('#stLst .st-main');
    if (list) el.style.setProperty('--sp-y', Math.round(list.getBoundingClientRect().top) + 'px');
  };
  const onSize = () => (el.isConnected ? level() : removeEventListener('resize', onSize));
  addEventListener('resize', onSize);
  const dress = () => {
    const win = el.querySelector('.st-rk'), go = win?.dataset.go ?? '';
    if (el.dataset.sel !== go) el.dataset.sel = go;
    // profile and tutorial choice are .st-rk windows too, with their own look (start-win.css)
    const own = go === 'tut' || !!win?.querySelector('.pf-box');
    win?.classList.toggle('sp', !own);
    if (own) return;
    const box = win?.querySelector('.st-rkb:not(.st-side)');
    if (!box || box.querySelector('.sp-foot')) return;
    const title = box.querySelector('h2'), leave = box.querySelector(':scope > [data-back], :scope > [data-rkx]');
    if (!leave) return;
    level();
    const at = box.matches('.st-mapb') ? 1 : box.querySelector('.st-gms') ? 0 : 2;
    {
      const steps = [mode, map, box.querySelector('[data-level]') ? bot : foe];
      const line = document.createElement('p');
      line.className = 'sp-steps';
      line.innerHTML = steps.map((s, i) => (i === at ? `<b aria-current="step">${s}</b>` : `<span>${s}</span>`)).join('<i aria-hidden="true">›</i>');
      title.before(line);
    }
    if (picked && at === 2 && !box.querySelector('.st-mapn') && box.querySelector('[data-mode="bot"], [data-mode="match"]')) {
      const note = document.createElement('p');
      note.className = 'st-mapn';
      note.textContent = `${map}: ${picked}`;
      title.after(note);
    }
    const foot = document.createElement('div'), hint = document.createElement('span');
    foot.className = 'sp-foot';
    hint.textContent = esc;
    leave.before(foot);
    foot.append(leave, hint);
    box.querySelector('.st-gm:not(:disabled), .st-c:not(:disabled)')?.focus();
  };
  new MutationObserver(dress).observe(el, { childList: true, subtree: true });
}
