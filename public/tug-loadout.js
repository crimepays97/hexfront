// tug-loadout.js - the choice of the eleven cards before a match of "Tauziehen": 5 / 3 / 2 / 1 over the four tiers, from all factions; preselected and kept in this browser.
import { TUG, TUG_TIER, TUG_TAGS, TUG_SLOTS, TUG_LOADOUT, loadoutOk } from './tug-cards.js';
import { tugName, tagWords } from './tug-labels.js';
import { sceneUrl } from './hotbar.js';

const KEY = 'wf_tug';
const ORDER = Object.keys(TUG_TIER); // the cards of a loadout are delivered in this order
const T = {
  de: { head: 'Deine 11 Karten', note: 'Nur diese Karten kannst du im Spiel bestellen. Stufe 2 bis 4 schaltest du dort frei.', tier: 'Stufe', back: 'Zurück', std: 'Standard', go: 'Los' },
  en: { head: 'Your 11 cards', note: 'Only these cards can be ordered in the match. Tiers 2 to 4 are unlocked there.', tier: 'Tier', back: 'Back', std: 'Default', go: 'Start' },
};
const stored = () => {
  try { const l = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(l) && l.length <= 11 && l.every((k) => Object.hasOwn(TUG_TIER, k))) return l; } catch { /* private window or broken */ } // an unfinished choice is kept too
  return TUG_LOADOUT;
};

/** Resolves with 11 card keys, or null when the player leaves. */
export function chooseLoadout(el, lang) {
  const t = T[lang];
  return new Promise((resolve) => {
    let picked = [...stored()]; // in the order of choosing: a full tier gives up its oldest card
    const box = document.createElement('div'); box.className = 'tg-screen';
    box.innerHTML = `<div class="tg-box tg-lo"><h2>${t.head}</h2><p>${t.note}</p><div class="tg-tiers">${[1, 2, 3, 4].map((n) => `<section data-tier="${n}"><h3>${t.tier} ${n} · <span></span> · ${TUG.price[n]} $</h3><div>${ORDER.filter((k) => TUG_TIER[k] === n)
      .map((k) => `<button type="button" class="tg-pick" data-pick="${k}" title="${tugName(k, lang)}"><i style="background-image:url(${sceneUrl(k)})"></i><span>${tugName(k, lang)}</span>${tagWords(TUG_TAGS[k], lang)}</button>`).join('')}</div></section>`).join('')}</div>`
      + `<footer><button type="button" data-lo="back">${t.back}</button><button type="button" data-lo="std">${t.std}</button><button type="button" class="tg-hot" data-lo="go">${t.go}</button></footer></div>`;
    const paint = () => {
      for (const b of box.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', picked.includes(b.dataset.pick));
      for (const s of box.querySelectorAll('[data-tier]')) s.querySelector('h3 span').textContent = `${picked.filter((k) => TUG_TIER[k] === +s.dataset.tier).length}/${TUG_SLOTS[s.dataset.tier]}`;
      box.querySelector('[data-lo="go"]').disabled = !loadoutOk(picked);
      try { localStorage.setItem(KEY, JSON.stringify(picked)); } catch { /* private window */ } // "back" and Escape keep the choice
    };
    const done = (list) => { el.removeEventListener('keydown', key); box.remove(); resolve(list); };
    const key = (e) => { if (e.key === 'Escape') done(null); };
    el.addEventListener('keydown', key);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const k = b.dataset.pick;
      if (k) {
        if (picked.includes(k)) picked = picked.filter((x) => x !== k);
        else {
          const same = picked.filter((x) => TUG_TIER[x] === TUG_TIER[k]);
          if (same.length >= TUG_SLOTS[TUG_TIER[k]]) picked = picked.filter((x) => x !== same[0]);
          picked.push(k);
        }
        paint();
      } else if (b.dataset.lo === 'std') { picked = [...TUG_LOADOUT]; paint(); }
      else if (b.dataset.lo === 'back') done(null);
      else if (b.dataset.lo === 'go' && loadoutOk(picked)) {
        const list = ORDER.filter((x) => picked.includes(x));
        done(list);
      }
    });
    paint();
    el.append(box);
    box.querySelector('[data-lo="go"]').focus();
  });
}
