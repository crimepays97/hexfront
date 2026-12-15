// start.js - Startbildschirm vor dem Spiel (nur ohne Einladungs-Hash; game.js boot() ruft window.HFStart()).
// Antwort: {mode:'match'} | {mode:'invite'} | {mode:'bot', level:'easy'|'medium'|'hard'|'veryhard'}. Nur Deutsch und Englisch.
import { skin, setSkin } from './skin.js';
import { loadMe, login, fakeLogin, logout } from './account.js';
import { openProfile } from './stats-view.js';
import { FACTION_IDS, FACTIONS, logoSvg, cleanFaction } from './factions.js';
const FT = {
  de: { head: 'Fraktion wählen', perks: 'Vorteile', units: 'Spezialeinheiten', res: 'Eigene Ressource', bld: 'Eigene Gebäude' },
  en: { head: 'Choose your faction', perks: 'Advantages', units: 'Special units', res: 'Own resource', bld: 'Own buildings' },
};
const TEXT = {
  de: { pre: 'Winning Son Studios presents', find: 'Gegner suchen', findD: 'Zufälliger Spieler', inv: 'Einladungslink', invD: 'Link an Freunde schicken', bot: 'Gegen Bot', botD: 'Allein spielen und testen', easy: 'leicht', medium: 'mittel', hard: 'schwer', veryhard: 'sehr schwer', soon: 'bald', tut: 'Tutorial', tutD: 'Schritt für Schritt lernen, gegen einen festen Gegner', skin: 'Design', holo: 'Hologramm', desert: 'Wüste', name: 'Dein Name', nameH: 'Name eingeben, dann geht es los', discord: 'Mit Discord anmelden', as: 'Angemeldet als', out: 'Abmelden', stats: 'Statistik', wins: 'Siege', losses: 'Niederlagen', vsBot: 'gegen Bot', none: 'Noch keine Spiele. Angemeldet zählen deine Spiele hier.', won: 'Sieg', lost: 'Niederlage', test: 'Test-Anmeldung', recent: 'Letzte Spiele', guest: 'Ohne Anmeldung zählt nichts in der Statistik.' },
  en: { pre: 'Winning Son Studios presents', find: 'Find opponent', findD: 'Random player', inv: 'Invite link', invD: 'Send a link to a friend', bot: 'Versus bot', botD: 'Play alone and test', easy: 'easy', medium: 'medium', hard: 'hard', veryhard: 'very hard', soon: 'soon', tut: 'Tutorial', tutD: 'Learn step by step against a fixed opponent', skin: 'Design', holo: 'Hologram', desert: 'Desert', name: 'Your name', nameH: 'Enter a name to start', discord: 'Sign in with Discord', as: 'Signed in as', out: 'Sign out', stats: 'Statistics', wins: 'Wins', losses: 'Losses', vsBot: 'vs bot', none: 'No matches yet. When signed in, your matches count here.', won: 'Win', lost: 'Loss', test: 'Test sign-in', recent: 'Recent matches', guest: 'Without signing in nothing is counted.' },
};
const lang = () => {
  try { const v = localStorage.getItem('wf_lang'); if (v === 'de' || v === 'en') return v; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
};
const ICON = {
  find: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21M11 7v8M7 11h8"/>',
  inv: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="1"/><path d="M12 8V4M9 13h.01M15 13h.01M9 16h6M3 12v3M21 12v3"/>',
};
const svg = (k) => `<svg class="st-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" aria-hidden="true">${ICON[k]}</svg>`;
const corners = '<i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i>';

window.HFStart = function () {
  // Automated browsers (webdriver) go straight to a new game, as before, unless the URL has ?start.
  if (navigator.webdriver && !/[?&]start\b/.test(location.search)) return Promise.resolve({ mode: 'invite' });
  const L = TEXT[lang()];
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'start';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', "No Man's Table");
    el.innerHTML =
      '' +
      `<div class="st-h"><div class="st-pre">${L.pre}</div><h1 class="st-t">No Man's Table</h1></div>` +
      `<div class="st-id"><input id="stName" type="text" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="${L.name}" aria-label="${L.name}"><span class="st-nh" id="stNh">${L.nameH}</span><div class="st-acc" id="stAcc"></div></div>` +
      `<div class="fc-h">${FT[lang()].head}</div><div class="fc-row" role="radiogroup" aria-label="${FT[lang()].head}">${FACTION_IDS.map((id) => `<button type="button" class="fc-b" role="radio" data-fac="${id}" style="--fc:${FACTIONS[id].color}">${logoSvg(id)}<span class="fc-n">${FACTIONS[id][lang()].name}</span><span class="fc-t">${FACTIONS[id][lang()].tag}</span></button>`).join('')}</div><div class="fc-d" id="fcD" aria-live="polite"></div>` +
      '<div class="st-g">' +
      `<button type="button" class="st-c" data-mode="match">${corners}${svg('find')}<span class="st-n">${L.find}</span><span class="st-d">${L.findD}</span></button>` +
      `<button type="button" class="st-c" data-mode="invite">${corners}${svg('inv')}<span class="st-n">${L.inv}</span><span class="st-d">${L.invD}</span></button>` +
      `<div class="st-c st-box">${corners}${svg('bot')}<span class="st-n">${L.bot}</span><span class="st-d">${L.botD}</span>` +
      `<div class="st-l"><button type="button" class="st-b" data-mode="bot" data-level="easy">${L.easy}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="medium">${L.medium}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="hard">${L.hard}</button>` +
      `<button type="button" class="st-b" data-mode="bot" data-level="veryhard">${L.veryhard}</button></div></div>` +
      `<button type="button" class="st-tut" data-mode="tutorial"><span class="st-n">${L.tut}</span><span class="st-d">${L.tutD}</span></button>` +
      '</div>';
    document.body.appendChild(el);
    let fac = cleanFaction((() => { try { return localStorage.getItem('wf_faction'); } catch (e) { return null; } })());
    const paintFac = () => {
      const F = FACTIONS[fac], T = F[lang()], X = FT[lang()];
      el.querySelectorAll('[data-fac]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.fac === fac)));
      el.querySelector('#fcD').style.setProperty('--fc', F.color);
      el.querySelector('#fcD').innerHTML = `${logoSvg(fac)}<div class="fc-x"><b>${T.name}</b><p>${T.desc}</p></div><dl><dt>${X.perks}</dt><dd><ul>${T.perks.map((p) => `<li>${p}</li>`).join('')}</ul></dd><dt>${X.units}</dt><dd>${T.units}</dd><dt>${X.res}</dt><dd>${T.res}</dd><dt>${X.bld}</dt><dd>${T.bld}</dd></dl>`;
    };
    paintFac();
    const paintSkin = () => el.querySelectorAll('[data-skin]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skin === skin())));
    paintSkin();
    const nm = el.querySelector('#stName');
    const getName = () => nm.value.trim().slice(0, 16);
    const modes = () => [...el.querySelectorAll('[data-mode]')];
    const gate = () => { const ok = !!getName(); modes().forEach((b) => { b.disabled = !ok && b.dataset.mode !== 'tutorial'; }); el.querySelector('#stNh').hidden = ok; };
    try { nm.value = (localStorage.getItem('wf_name') || '').slice(0, 16); } catch (e) {}
    nm.addEventListener('input', gate);
    gate();
    const keys = () => [...el.querySelectorAll('button:not(:disabled)')];
    (getName() ? keys()[0] : nm).focus();
    const acc = el.querySelector('#stAcc');
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const paintMe = (me) => {
      if (me.user) {
        if (!getName() || nm.dataset.auto === '1') { nm.value = me.user.name; nm.dataset.auto = '1'; gate(); }
        acc.innerHTML = `<span class="st-who">${me.user.avatar ? `<img src="${esc(me.user.avatar)}" alt="" width="22" height="22">` : ''}${L.as} <b>${esc(me.user.name)}</b></span><button type="button" class="st-b" data-acc="stats">${L.stats}</button><button type="button" class="st-b" data-acc="out">${L.out}</button>`;
      } else {
        acc.innerHTML = (me.discord ? `<button type="button" class="st-b st-dc" data-acc="in">${L.discord}</button>` : '') + (me.fake && !me.discord ? `<button type="button" class="st-b" data-acc="fake">${L.test}</button>` : '') + (me.discord || me.fake ? '' : '') + `<span class="st-g0">${L.guest}</span>`;
      }
    };
    loadMe().then(paintMe);
    nm.addEventListener('keydown', (e) => { if (e.key === 'Enter' && getName()) { e.preventDefault(); keys().find((b) => b.dataset.mode)?.focus(); } e.stopPropagation(); });
    nm.addEventListener('input', () => { nm.dataset.auto = '0'; });
    const pick = (b) => {
      const name = getName();
      if (!name && b.dataset.mode !== 'tutorial') { nm.focus(); return; }
      try { if (name) localStorage.setItem('wf_name', name); localStorage.setItem('wf_faction', fac); } catch (e) {}
      el.removeEventListener('keydown', onKey);
      el.remove();
      resolve({ mode: b.dataset.mode, level: b.dataset.level, name });
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button:not(:disabled)');
      if (b && b.dataset.acc === 'in') login();
      else if (b && b.dataset.acc === 'fake') fakeLogin(getName());
      else if (b && b.dataset.acc === 'out') logout().then(() => loadMe(true).then(paintMe));
      else if (b && b.dataset.acc === 'stats') openProfile(lang());
      else if (b && b.dataset.fac) { fac = b.dataset.fac; try { localStorage.setItem('wf_faction', fac); } catch (e) {} paintFac(); }
      else if (b && b.dataset.skin) { setSkin(b.dataset.skin); paintSkin(); }
      else if (b && b.dataset.mode) pick(b);
    });
    function onKey(e) {
      if (e.target === nm) return;
      const k = keys();
      const i = k.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { k[(i + 1) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { k[(i - 1 + k.length) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'Tab') { // keep focus inside
        k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); e.preventDefault();
      } else if (e.key >= '1' && e.key <= '3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const b = modes()[Number(e.key) - 1]; // 1 search, 2 invite, 3 bot (easy)
        if (b && !b.disabled) pick(b);
      }
    }
    el.addEventListener('keydown', onKey);
  });
};
