// tug-keymap.js - the page of the key bindings of "Tauziehen" in the options window of the game (options-menu.js, window.hfKeyTab), in the look of its mapper (options.css).
import { TUG_TIER } from './tug-cards.js';
import { tugName, STRIKE_WORDS } from './tug-labels.js';
import { draftPic } from './tug-draft-ui.js';
import { defaults, bindings, bind, bindable, loadOwn, saveOwn, codeName } from './tug-keys.js';

const T = {
  de: { tier: (n) => `Stufe ${n}`, blasts: 'Schläge', house: 'Haus', key: 'Taste', none: 'keine', record: 'Taste zuweisen', press: 'Jetzt eine Taste drücken … (Esc bricht ab)', remove: 'Taste entfernen', reset: 'Standardtasten', pick: 'Klick auf eine Karte oder Aktion, dann die neue Taste drücken.', saved: 'Änderungen werden sofort gespeichert.', fixed: (k) => `${k} ist fest belegt.`, taken: (n, k) => `${k} war auf „${n}“ und liegt jetzt hier.`, fix: 'Fest belegt: A, D und Pfeile (Kamera), F, V (Ansicht), J, K, L (Richtung), Umschalt (5), Alt (1 zurück), Esc.',
    act: { keep: 'Haus ausbauen', wire: 'Stacheldraht', breaker: 'Mauerbrecher', seal: 'Versiegeln', flood: 'Brandgraben', dam: 'Damm brechen', hold: 'Aufsparen', rush: 'Sturm', pause: 'Pause' } },
  en: { tier: (n) => `Tier ${n}`, blasts: 'Strikes', house: 'House', key: 'Key', none: 'none', record: 'Assign key', press: 'Press a key now … (Esc cancels)', remove: 'Remove key', reset: 'Default keys', pick: 'Click a card or an action, then press the new key.', saved: 'Changes are saved at once.', fixed: (k) => `${k} is fixed.`, taken: (n, k) => `${k} was on “${n}” and is here now.`, fix: 'Fixed: A, D and arrows (camera), F, V (view), J, K, L (direction), Shift (5), Alt (1 back), Esc.',
    act: { keep: 'Build up the house', wire: 'Barbed wire', breaker: 'Wall breaker', seal: 'Seal', flood: 'Fire trench', dam: 'Break the dam', hold: 'Save up', rush: 'Assault', pause: 'Pause' } },
};

/** cards: the own cards as they stand on the bar; strikes: the own strikes; changed: called after every change. Returns { mount(host), key(event) }. */
export function createKeyTab({ cards, strikes, lang, changed, moments }) {
  const l = lang === 'de' ? 'de' : 'en', t = T[l], std = defaults(cards, strikes);
  let box = null, sel = null, rec = false, note = '';
  const name = (id) => {
    const [kind, k] = id.split(':');
    return kind === 'card' ? tugName(k, lang) : kind === 'blast' ? STRIKE_WORDS[l][k][0] : t.act[id];
  };
  const art = (id) => (/^(card|blast):/.test(id) ? ` style="background-image:url(${draftPic(id.split(':')[1]).url})"` : '');
  function paint() {
    const s = loadOwn(), now = bindings(std, s.own), cap = (id) => codeName(now[id], l, s.names);
    const tile = (id) => `<button type="button" class="km-card${sel === id ? ' on' : ''}" data-tk="sel" data-v="${id}" aria-label="${name(id)}, ${t.key}: ${cap(id) || t.none}"${art(id)}>${now[id] ? `<kbd>${cap(id)}</kbd>` : ''}<span>${name(id)}</span></button>`;
    const row = (title, ids, cls) => (ids.length ? `<div class="km-bar"><b class="km-cat ${cls}">${title}</b><div class="km-row">${ids.map(tile).join('')}</div></div>` : '');
    box.innerHTML = `<div class="km-set${rec ? ' rec' : ''}" aria-live="polite">`
      + (sel ? `<b>${name(sel)}</b><span>${t.key}: <kbd>${cap(sel) || t.none}</kbd></span><button type="button" class="ow-btn" data-tk="rec">${rec ? t.press : t.record}</button><button type="button" class="ow-btn" data-tk="remove"${now[sel] ? '' : ' disabled'}>${t.remove}</button>` : `<span>${t.pick}</span>`)
      + `<button type="button" class="ow-btn" data-tk="reset">${t.reset}</button><em>${note || t.saved}</em></div>`
      + `<div class="km-hud">${[1, 2, 3, 4].map((n) => row(t.tier(n), cards.filter((k) => TUG_TIER[k] === n).map((k) => 'card:' + k), 'tg-kt' + n)).join('')}`
      + row(t.blasts, strikes.map((k) => 'blast:' + k), 'tg-ktx') + row(t.house, Object.keys(t.act).filter((id) => moments || (id !== 'hold' && id !== 'rush')), 'tg-kth') + `</div><p class="km-help">${t.fix}</p>`;
  }
  function click(e) {
    const b = e.target.closest('[data-tk]'); if (!b) return;
    const k = b.dataset.tk; note = '';
    if (k === 'sel') { sel = b.dataset.v; rec = true; }
    else if (k === 'rec') rec = !rec;
    else if (k === 'remove') { const s = loadOwn(); s.own[sel] = ''; saveOwn(s); rec = false; changed?.(); }
    else { saveOwn({ own: {}, names: {} }); rec = false; changed?.(); }
    paint();
    box.querySelector(k === 'sel' ? `[data-v="${sel}"]` : `[data-tk="${k}"]`)?.focus();
  }
  return {
    mount(host) {
      if (!box || box.parentNode !== host) { box = document.createElement('div'); box.addEventListener('click', click); host.replaceChildren(box); }
      rec = false; note = ''; paint();
    },
    /** A key while the tab is open: true if it was taken. */
    key(e) {
      if (!rec || !sel) return false;
      if (/^(Shift|Control|Alt|Meta|OS|Tab)/.test(e.code)) return false;
      e.preventDefault();
      if (e.code !== 'Escape') {
        if (!bindable(e.code)) { note = t.fixed(codeName(e.code, l)); paint(); return true; }
        const s = loadOwn();
        if (e.key?.length === 1 && e.key !== ' ') s.names[e.code] = e.key.toUpperCase();
        const r = bind(std, s.own, sel, e.code);
        saveOwn({ own: r.own, names: s.names });
        note = r.old ? t.taken(name(r.old), codeName(e.code, l, s.names)) : '';
        changed?.();
      }
      rec = false; paint();
      return true;
    },
    dispose() { box?.remove(); box = null; },
  };
}
