// units-menu.js - "Einheiten" in the main menu: every card of the game with its picture, price and numbers. Everything comes from the game's own data
// (rt-cards.js, card-tip.js, card-model.js), so a new unit or a changed number shows up here by itself. German and English.
import { UNIT_CARDS, FORT_CARDS, TIER, TIER_PLACES, cardPrice, chipPrice, cardName } from './rt-cards.js';
import { cardTip } from './card-tip.js';
import { createCardModel } from './card-model.js';
import { GUNSHIP, NUKE } from './sim.js';

const TEXT = {
  de: { title: 'Alle Einheiten', close: 'Schließen', tier: 'Tier', place: (n) => `belegt ${n} ${n === 1 ? 'Platz' : 'Plätze'}`, forts: 'Befestigungen', tac: 'Taktik', chips: 'Chips',
    gunship: () => `Flugzeug mit Bordwaffen: du steuerst ${GUNSHIP.secs ?? 30} s lang selbst das Feuer von oben. Jeder Einsatz macht den nächsten 50 % teurer.`,
    nuke: () => `Schlägt nach 5 s ein: ${NUKE.dmg.toLocaleString('de')} Schaden im Radius ${NUKE.r}, auch an eigenen Einheiten. Danach verstrahlt. Jeder Einsatz macht den nächsten 50 % teurer.` },
  en: { title: 'All units', close: 'Close', tier: 'Tier', place: (n) => `takes ${n} ${n === 1 ? 'place' : 'places'}`, forts: 'Emplacements', tac: 'Tactics', chips: 'chips',
    gunship: () => `An armed plane: you aim its fire from above for ${GUNSHIP.secs ?? 30} s. Every use makes the next one 50% dearer.`,
    nuke: () => `Hits after 5 s: ${NUKE.dmg.toLocaleString('en')} damage within ${NUKE.r}, your own units too. The ground stays irradiated. Every use makes the next one 50% dearer.` },
};
const TACTICS = ['strike', 'emp', 'gunship', 'nuke'];
let models = null;
const pictures = new Map();

export function openUnits(lang, back) {
  const l = lang === 'de' ? 'de' : 'en', t = TEXT[l];
  const el = document.createElement('div');
  el.id = 'units';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', t.title);
  const card = (key, places) => {
    const info = key === 'gunship' || key === 'nuke' ? `<div class="ct-name">${cardName(key, l)}</div><div class="ct-desc">${t[key]()}</div>` : cardTip(key, l);
    const chips = chipPrice(key);
    return `<article class="um-c" data-k="${key}"><div class="um-pic"></div>${info}<div class="um-foot"><b>${cardPrice(key).toLocaleString(l)} $</b>${chips ? `<b class="um-chips">${chips} ${t.chips}</b>` : ''}${places ? `<span>${t.place(places)}</span>` : ''}</div></article>`;
  };
  const section = (title, keys, places) => `<h3>${title}</h3><div class="um-g">${keys.map((k) => card(k, places)).join('')}</div>`;
  const tiers = ['I', 'II', 'III', 'IV'].map((name, i) => section(`${t.tier} ${name}`, UNIT_CARDS.filter((k) => TIER[k] === i + 1).sort((a, b) => cardPrice(a) - cardPrice(b)), TIER_PLACES[i + 1])).join('');
  el.innerHTML = `<header><h2>${t.title}</h2><button type="button" class="um-x">${t.close} ✕</button></header><div class="um-body">${tiers}${section(t.forts, FORT_CARDS)}${section(t.tac, TACTICS)}</div>`;
  document.body.appendChild(el);
  const close = () => { el.remove(); back?.focus(); };
  el.querySelector('.um-x').addEventListener('click', close);
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  el.querySelector('.um-x').focus();
  // the pictures one per frame, so that the menu opens at once
  const todo = [...el.querySelectorAll('.um-c')];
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
