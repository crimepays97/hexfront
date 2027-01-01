// tug-loadout.js - the choice of the eleven cards before a match of "Tauziehen": 5 / 3 / 2 / 1 over the four tiers, from all factions; preselected and kept in this browser.
import { TUG, TUG_TIER, TUG_TAGS, TUG_SLOTS, TUG_LOADOUT, TUG_NEW, loadoutOk } from './tug-cards.js';
import { tugName, tagWords, cardTip } from './tug-labels.js';
import { draftPic } from './tug-draft-ui.js';
import { createInfo } from './tug-info.js';

const KEY = 'wf_tug', LEVEL_KEY = 'wf_tug_level';
const ORDER = Object.keys(TUG_TIER).filter((k) => !TUG_NEW.includes(k)); // the cards of a loadout are delivered in this order
const LEVELS = ['easy', 'medium', 'hard'];
const T = {
  de: { draftHead: 'Kartenwahl vor der Runde', draftNote: 'Ihr wählt gleichzeitig: du nimmst eine Karte, die andere bekommt der Gegner.', head: 'Deine 11 Karten', note: 'Nur diese Karten kannst du im Spiel bestellen. Stufe 2 bis 4 schaltest du dort frei.', tier: 'Stufe', back: 'Zurück', std: 'Standard', go: 'Los', chosen: 'Gewählt', free: 'frei', drop: 'abwählen', swap: (a, b) => `${a} ersetzt ${b} (Stufe voll)`, cpu: 'Computer', easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', tip: { easy: 'Der Computer verdient 30 % weniger und lässt seinen Brandgraben aus.', medium: 'Beide Seiten verdienen gleich.', hard: 'Der Computer verdient 30 % mehr.' } },
  en: { draftHead: 'Draft before the round', draftNote: 'You both choose at once: you take one card, your opponent gets the other.', head: 'Your 11 cards', note: 'Only these cards can be ordered in the match. Tiers 2 to 4 are unlocked there.', tier: 'Tier', back: 'Back', std: 'Default', go: 'Start', chosen: 'Chosen', free: 'free', drop: 'remove', swap: (a, b) => `${a} replaces ${b} (tier full)`, cpu: 'Computer', easy: 'Easy', medium: 'Medium', hard: 'Hard', tip: { easy: 'The computer earns 30% less and leaves its fire trench cold.', medium: 'Both sides earn alike.', hard: 'The computer earns 30% more.' } },
};
const stored = () => {
  try { const l = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(l) && l.length <= 11 && l.every((k) => Object.hasOwn(TUG_TIER, k))) return l; } catch { /* private window or broken */ } // an unfinished choice is kept too
  return TUG_LOADOUT;
};
const storedLevel = () => {
  try { const l = localStorage.getItem(LEVEL_KEY); if (LEVELS.includes(l)) return l; } catch { /* private window */ }
  return 'medium';
};

/** The card draft (test system): only the strength of the computer is chosen here. Resolves with the level, or null when the player leaves. */
export function chooseLevel(el, lang) {
  const t = T[lang];
  return new Promise((resolve) => {
    let level = storedLevel(), info = null;
    const box = document.createElement('div'); box.className = 'tg-screen';
    box.innerHTML = `<div class="tg-box tg-lo"><h2>${t.draftHead}</h2><p>${t.draftNote}</p><footer><span class="tg-levels" role="radiogroup" aria-label="${t.cpu}"><b>${t.cpu}</b>${LEVELS.map((v) => `<button type="button" role="radio" data-level="${v}" data-tip="${t[v]} · ${t.tip[v]}" aria-label="${t[v]}: ${t.tip[v]}">${t[v]}</button>`).join('')}</span>`
      + `<button type="button" data-lo="back">${t.back}</button><button type="button" class="tg-hot" data-lo="go">${t.go}</button></footer></div>`;
    const paint = () => { for (const b of box.querySelectorAll('[data-level]')) b.setAttribute('aria-checked', b.dataset.level === level); try { localStorage.setItem(LEVEL_KEY, level); } catch { /* private window */ } };
    const done = (out) => { el.removeEventListener('keydown', key); info.dispose(); box.remove(); resolve(out); };
    const key = (e) => { if (e.key === 'Escape') done(null); };
    el.addEventListener('keydown', key);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.level) { level = b.dataset.level; paint(); } else done(b.dataset.lo === 'go' ? level : null);
    });
    paint();
    el.append(box);
    info = createInfo(el);
    box.querySelector('[data-lo="go"]').focus();
  });
}

/** Resolves with { list: 11 card keys, level }, or null when the player leaves. */
export function chooseLoadout(el, lang) {
  const t = T[lang];
  return new Promise((resolve) => {
    let picked = [...stored()]; // in the order of choosing: a full tier gives up its oldest card
    let level = storedLevel(), tab = 1, info = null;
    const pic = (k) => `<i style="background-image:url(${draftPic(k).url})"></i>`;
    const box = document.createElement('div'); box.className = 'tg-screen';
    box.innerHTML = `<div class="tg-box tg-lo"><h2>${t.head}</h2><p>${t.note}</p><div class="tg-chosen" role="group" aria-label="${t.chosen}"></div><p class="tg-swap" role="status"></p>`
      + `<div class="tg-tabs" role="tablist">${[1, 2, 3, 4].map((n) => `<button type="button" role="tab" data-tab="${n}"></button>`).join('')}</div>`
      + `<div class="tg-tiers">${[1, 2, 3, 4].map((n) => `<section data-tier="${n}"><div>${ORDER.filter((k) => TUG_TIER[k] === n)
        .map((k) => `<button type="button" class="tg-pick" data-pick="${k}" data-tip="${cardTip(k, lang)}">${pic(k)}<span>${tugName(k, lang)}</span>${tagWords(TUG_TAGS[k], lang)}</button>`).join('')}</div></section>`).join('')}</div>`
      + `<footer><span class="tg-levels" role="radiogroup" aria-label="${t.cpu}"><b>${t.cpu}</b>${LEVELS.map((v) => `<button type="button" role="radio" data-level="${v}" data-tip="${t[v]} · ${t.tip[v]}" aria-label="${t[v]}: ${t.tip[v]}">${t[v]}</button>`).join('')}</span>`
      + `<button type="button" data-lo="back">${t.back}</button><button type="button" data-lo="std">${t.std}</button><button type="button" class="tg-hot" data-lo="go">${t.go}</button></footer></div>`;
    const of = (n) => picked.filter((k) => TUG_TIER[k] === n);
    const paint = () => {
      for (const b of box.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', picked.includes(b.dataset.pick));
      for (const s of box.querySelectorAll('section[data-tier]')) s.hidden = +s.dataset.tier !== tab;
      for (const b of box.querySelectorAll('[data-tab]')) {
        const n = +b.dataset.tab;
        b.textContent = `${t.tier} ${n} · ${of(n).length}/${TUG_SLOTS[n]} · ${TUG.price[n]} $`; b.setAttribute('aria-selected', n === tab);
      }
      box.querySelector('.tg-chosen').innerHTML = [1, 2, 3, 4].map((n) => `<span>${Array.from({ length: TUG_SLOTS[n] }, (_, i) => {
        const k = of(n)[i];
        return k ? `<button type="button" data-drop="${k}" data-tip="${tugName(k, lang)} · ${t.drop}">${pic(k)}<small>${tugName(k, lang)}</small></button>` : `<button type="button" data-tab="${n}" class="tg-gap"><small>${t.tier} ${n} ${t.free}</small></button>`;
      }).join('')}</span>`).join('');
      for (const b of box.querySelectorAll('[data-level]')) b.setAttribute('aria-checked', b.dataset.level === level);
      box.querySelector('[data-lo="go"]').disabled = !loadoutOk(picked);
      try { localStorage.setItem(KEY, JSON.stringify(picked)); localStorage.setItem(LEVEL_KEY, level); } catch { /* private window */ } // "back" and Escape keep the choice
    };
    const done = (out) => { el.removeEventListener('keydown', key); info.dispose(); box.remove(); resolve(out); };
    const key = (e) => { if (e.key === 'Escape') done(null); };
    el.addEventListener('keydown', key);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset, k = d.pick, note = box.querySelector('.tg-swap');
      note.textContent = '';
      if (k) {
        if (picked.includes(k)) picked = picked.filter((x) => x !== k);
        else {
          const same = of(TUG_TIER[k]);
          if (same.length >= TUG_SLOTS[TUG_TIER[k]]) { picked = picked.filter((x) => x !== same[0]); note.textContent = t.swap(tugName(k, lang), tugName(same[0], lang)); }
          picked.push(k);
        }
      } else if (d.drop) { picked = picked.filter((x) => x !== d.drop); tab = TUG_TIER[d.drop]; }
      else if (d.tab) tab = +d.tab;
      else if (d.level) level = d.level;
      else if (d.lo === 'std') picked = [...TUG_LOADOUT];
      else if (d.lo === 'back') return done(null);
      else if (d.lo === 'go' && loadoutOk(picked)) return done({ list: ORDER.filter((x) => picked.includes(x)), level });
      paint();
    });
    paint();
    el.append(box);
    info = createInfo(el);
    box.querySelector('[data-lo="go"]').focus();
  });
}
