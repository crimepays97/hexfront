// start.js - Startbildschirm vor dem Spiel (nur ohne Einladungs-Hash; game.js boot() ruft window.HFStart()).
// Gegner finden und Gegen Bot fragen zuerst nach dem Spielmodus (Bene 24.12.2026): MODES.
// Antwort: {mode:'match'} | {mode:'invite'} | {mode:'bot', level:'easy'|'medium'|'hard'|'veryhard'}. Nur Deutsch und Englisch.
import { loadMe, login, fakeLogin, logout } from './account.js';
import { avatarUrl, ownAvatar, ownZoom, zoomed, zoomStyle } from './avatars.js';
import { openProfile } from './stats-view.js';
import { startCursors } from './cursor.js';
startCursors();
import { changelogText } from './changelog-menu.js';
import { openBoard } from './leaderboard.js';
import { oneAtATime, MENU_ENTRIES } from './menu-one.js';
import { dressStart } from './start-pc.js';
import { MAPS, mapName, noteName } from './maps/list.js';
import { mapArt } from './map-loading.js';
import { openSeek } from './seek.js';
import './online.js'; // starts the heartbeat that counts the browsers on the page
/** The game modes in the window before a match. `test`: only where the server allows the test cheats (never on live), `bot`: only against the computer. `hide`: not even the empty place where the mode may not be played. Without `name` the place is still empty (COMING SOON). `tut`: the tutorial of this mode is ready; all other modes show COMING SOON in the tutorial window; `tut: 'own'`: the mode has its own guided match and its window shows the tile although the mode is hidden elsewhere (a new mode is one line here). Names since 26.12.2026 (Bene): key 'alt' is shown as "Classic" (squad.js), key 'classic' as "Endless Spawn 20s" = the rules of probe.js, which the server gives every match one against one (game-room.ts begin). */
const MODES = [{ key: 'alt', name: 'Classic', pic: 'aegis34', tut: false /* locked until it fits the new surface (issue #1) */ }, { key: 'tug', name: 'Tauziehen', en: 'Tug of war', pic: 'aegis22', hide: true, tut: 'own' }];
const DISCORD_INVITE = 'https://discord.gg/axMF5CEep'; // the community server (an invite that never expires)
const TEXT = {
  de: { tutSoon: 'Coming soon – wird noch gemacht', tutT: 'Tutorial: Spielmodus wählen', gmT: 'Spielmodus wählen', altD: 'Einheiten und Trupps direkt kaufen und setzen', lvT: 'Wie stark soll der Bot sein?', back: 'Zurück', opt: 'Optionen', findS: 'Zufälliger Spieler', invS: 'Freunde einladen', duoS: 'Zu zweit in einer Basis', botS: 'Allein spielen', accG: 'Profil · Rangliste', accN: 'Profil · Anmelden', prof: 'Profil', menu: 'Hauptmenü', news: 'Nachricht der Entwickler', note: 'Hi, danke dass du No Man\'s Table spielst und für uns testest. Falls das dein erstes Mal ist, empfehlen wir dir, das Tutorial zu absolvieren und anschließend gegen einen leichten Bot einzusteigen, um dich mit den Spielmechaniken vertraut zu machen. Wir hoffen, du hast Spaß!', sign: 'LG, Ben & Benedict', find: 'Gegner finden', findD: '1 gegen 1 oder per Einladungslink', one: '1 gegen 1', inv: 'per Einladungslink', invD: 'Link an Freunde schicken · immer Unranked', board: 'Rangliste', rkT: 'Wie möchtest du spielen?', rkR: 'Ranked', rkRD: 'Zählt für Kampfkraft und Rangliste. Nur mit Discord-Anmeldung. Gegen dasselbe Gegnerkonto zählt jedes weitere Ranked-Spiel am Tag nur halb so viel wie das vorige.', rkRoff: 'Nur mit Discord-Anmeldung', rkU: 'Unranked', rkUD: 'Zufälliger Gegner, zählt nicht für die Rangliste.', rkX: 'Abbrechen', bot: 'Gegen Bot', botD: 'Allein spielen und testen', easy: 'leicht', medium: 'mittel', hard: 'schwer', veryhard: 'sehr schwer', soon: 'bald', units: 'Kommandozentrale', editor: 'Map-Editor', editorD: 'Eigene Karten bauen und Gefechte darauf testen', unitsD: 'Fraktionen, Einheiten, Duell-Simulator und Flaggen-Designer', tut: 'Tutorial', tutD: 'Schritt für Schritt lernen, gegen einen festen Gegner', dc: 'Discord-Server beitreten', dcD: 'Mitspielen, Rückmeldung geben, Gegner finden', skin: 'Design', holo: 'Hologramm', desert: 'Wüste', name: 'Dein Name', nameH: 'Name eingeben, dann geht es los', discord: 'Mit Discord anmelden', as: 'Angemeldet als', out: 'Abmelden', stats: 'Statistik', wins: 'Siege', losses: 'Niederlagen', vsBot: 'gegen Bot', none: 'Noch keine Spiele. Angemeldet zählen deine Spiele hier.', won: 'Sieg', lost: 'Niederlage', test: 'Test-Anmeldung', recent: 'Letzte Spiele', guest: 'Ohne Anmeldung zählt nichts in der Statistik.', mapT: 'Karte wählen', mapC: 'Community-Karten', mapNone: 'Noch keine Karten veröffentlicht.', mapWait: 'Wird geladen …', mapErr: 'Die Liste konnte nicht geladen werden.', map: 'Karte', rkMap: 'Rangliste nur auf der heutigen Karte', srch: "Gegnersuche", invN: "Einladungslink", tugStats: "Statistik Tauziehen", ghost: "Gegen einen Geist spielen", ghostD: "Alte Partien nachspielen · zählt nicht", tugD: "Eine Bahn, zwei Häuser: bestelle Einheiten und reiß das andere ein" },
  en: { tutSoon: 'Coming soon – still in the works', tutT: 'Tutorial: choose a game mode', gmT: 'Choose a game mode', altD: 'Buy and place units and squads directly', lvT: 'How strong should the bot be?', back: 'Back', opt: 'Options', findS: 'Random player', invS: 'Invite friends', duoS: 'Two share one base', botS: 'Play alone', accG: 'Profile · Leaderboard', accN: 'Profile · Sign in', prof: 'Profile', menu: 'Main menu', news: 'Message from the developers', note: 'Hi, thanks for playing No Man\'s Table and testing it for us. If this is your first time, we recommend doing the tutorial and then starting out against an easy bot to get familiar with the game mechanics. We hope you have fun!', sign: 'Best, Ben & Benedict', find: 'Find opponent', findD: '1 vs 1 or by invite link', one: '1 vs 1', inv: 'via invite link', invD: 'Send a link to a friend · always unranked', board: 'Leaderboard', rkT: 'How do you want to play?', rkR: 'Ranked', rkRD: 'Counts for combat power and the leaderboard. Needs a Discord sign-in. Against the same opponent account every further ranked match in a day counts half as much as the one before.', rkRoff: 'Needs a Discord sign-in', rkU: 'Unranked', rkUD: 'Random opponent, does not count for the leaderboard.', rkX: 'Cancel', bot: 'Versus bot', botD: 'Play alone and test', easy: 'easy', medium: 'medium', hard: 'hard', veryhard: 'very hard', soon: 'soon', units: 'Command center', editor: 'Map editor', editorD: 'Build maps and test fights on them', unitsD: 'Factions, units, duel simulator and flag designer', tut: 'Tutorial', tutD: 'Learn step by step against a fixed opponent', dc: 'Join our Discord server', dcD: 'Play along, give feedback, find opponents', skin: 'Design', holo: 'Hologram', desert: 'Desert', name: 'Your name', nameH: 'Enter a name to start', discord: 'Sign in with Discord', as: 'Signed in as', out: 'Sign out', stats: 'Statistics', wins: 'Wins', losses: 'Losses', vsBot: 'vs bot', none: 'No matches yet. When signed in, your matches count here.', won: 'Win', lost: 'Loss', test: 'Test sign-in', recent: 'Recent matches', guest: 'Without signing in nothing is counted.', mapT: 'Choose a map', mapC: 'Community maps', mapNone: 'No maps published yet.', mapWait: 'Loading …', mapErr: 'The list could not be loaded.', map: 'Map', rkMap: 'Ranked only on the current map', srch: "Matchmaking", invN: "Invite link", tugStats: "Tug of war stats", ghost: "Play against a ghost", ghostD: "Replay old matches · does not count", tugD: "One lane, two houses: order units and tear the other one down" },
};
const lang = () => {
  try { const v = localStorage.getItem('wf_lang'); if (v === 'de' || v === 'en') return v; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
};
// V592: the menu is a bar at the top and a line at the bottom, the pictures stay free (styles: menu-bar.css)
// line pictures, all drawn alike: 24 x 24, one stroke, round ends (V595: also the buttons of the bar, before that squares)
const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LINE = {
  find: line('<circle cx="10.5" cy="10.5" r="7.5"/><path d="M16 16l5 5"/><circle cx="10.5" cy="8.6" r="1.9"/><path d="M7 14.2a3.6 3.6 0 0 1 7 0"/>'), // a player under the magnifying glass
  inv: line('<path d="M10 14a4.3 4.3 0 0 0 6.1 0l3.3-3.3a4.3 4.3 0 0 0-6.1-6.1L11.7 6.2M14 10a4.3 4.3 0 0 0-6.1 0l-3.3 3.3a4.3 4.3 0 0 0 6.1 6.1l1.6-1.6"/>'), // two links of a chain
  duo: line('<circle cx="7.2" cy="8" r="2.9"/><circle cx="16.8" cy="8" r="2.9"/><path d="M2.4 19v-.7a4.8 4.8 0 0 1 9.6 0 4.8 4.8 0 0 1 9.6 0v.7M12 18.3v.7"/>'), // two shoulder to shoulder
  bot: line('<rect x="5" y="1.8" width="14" height="11.6" rx="1.4"/><rect x="7.4" y="4.1" width="9.2" height="7" rx=".5"/><path d="M9.4 6l1.6 1.5L9.4 9M12.4 9.1h2.4M9.5 13.4v1.4M14.5 13.4v1.4"/><rect x="3" y="14.8" width="18" height="4.1" rx=".8"/><path d="M13 16.9h5M5.8 16.9h.01M5 20.5h14l1.6 2.1H3.4z"/>'),
  gear: line('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
  news: line('<path d="M6 2.5h8.5L19 7v13a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5zM14.5 2.5V7H19M7.5 11h3.4M9.2 9.3v3.4M13 11h3M7.5 16.5h3.4M13 16.5h3"/>'),
  units: line('<path d="M3 21.2h18M5 21.2v-6.7h14v6.7M8.2 14.5v-3.6h7.6v3.6M8.6 17.9h6.8M12 10.9V6.8"/><circle cx="12" cy="5.5" r="1.3"/><path d="M9.2 7.9a3.7 3.7 0 0 1 0-4.8M14.8 7.9a3.7 3.7 0 0 0 0-4.8M6.7 9.7a6.6 6.6 0 0 1 0-8.4M17.3 9.7a6.6 6.6 0 0 0 0-8.4"/>'), // the command centre: a bunker with a transmitting mast
  map: line('<path d="M3 5.5l6-2.5 6 2.5 6-2.5v15.5l-6 2.5-6-2.5-6 2.5zM9 3v15.5M15 5.5V21"/>'), // a folded map
  tut: line('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'),
  note: line('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
  dc: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
};

let startPromise = null;
window.HFStart = function () { return startPromise || (startPromise = buildStart()); };
// Menu comes up at once, before the heavy game modules have loaded (game.js boot() gets the same promise).
if (!/^[a-z0-9]{6,32}$/.test(location.hash.slice(1).toLowerCase()) && !(navigator.webdriver && !/[?&]start\b/.test(location.search))) { document.body.classList.add('menu'); window.HFStart(); }
function buildStart() {
  // Automated browsers (webdriver) go straight to a new game, as before, unless the URL has ?start.
  if (navigator.webdriver && !/[?&]start\b/.test(location.search)) return Promise.resolve({ mode: 'invite' });
  const L = TEXT[lang()], CL = changelogText(lang());
  return new Promise((resolve) => {
    const tab = (attr, ic, head, sub, tip, cls = '') => `<button type="button" class="mb-t${cls}" ${attr} title="${tip}">${LINE[ic]}<span class="mb-x"><b>${head}</b></span></button>`; // no line under the headings (Bene 22.12.2026)
    const el = document.createElement('div');
    el.id = 'start';
    el.className = 'st-wait'; // writing and buttons stay hidden until menuIn below
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', "No Man's Table");
    el.innerHTML =
      `<header class="mb"><nav class="mb-nav" aria-label="${L.menu}">` +
      tab('data-go="match"', 'find', L.find, L.findS, L.findD, ' mb-go') +
      tab('data-go="bot"', 'bot', L.bot, L.botS, L.botD) + tab('data-units="1"', 'units', L.units, '', L.unitsD) + tab('data-editor="1"', 'map', L.editor, '', L.editorD) + '</nav>' +
      `<div class="mb-w mb-aw"><button type="button" class="mb-t mb-acc" data-drop="acc" aria-expanded="false" aria-controls="mbAcc"><span class="mb-av" id="stAv"></span><span class="mb-x"><b id="stWho"></b></span></button>` +
      `<div class="mb-drop mb-ad" id="mbAcc" hidden><label class="mb-nl" for="stName">${L.name}</label><input id="stName" type="text" maxlength="20" autocomplete="nickname" spellcheck="false" placeholder="${L.name}"><span class="mb-nh" id="stNh">${L.nameH}</span><span id="stBtns"></span></div></div></header>` +
      '<footer class="mb-foot"><div class="mb-brand" role="heading" aria-level="1">No Man’s <i>Table</i></div><div class="mb-fl">' +
      `<button type="button" class="mb-f mb-opt" data-options="1">${LINE.gear}${L.opt}</button>` +
      `<button type="button" class="mb-f" data-changes="1">${LINE.news}${CL.btn}<span class="cl-new" hidden>${CL.neu}</span></button>` +
      `<button type="button" class="mb-f" data-tut="1" title="${L.tutD}">${LINE.tut}${L.tut}</button></div><div class="mb-fr">` +
      `<div class="mb-w"><button type="button" class="mb-f mb-s" data-drop="note" aria-expanded="false" aria-controls="mbNote">${LINE.note}${L.news}</button><div class="mb-drop mb-note" id="mbNote" hidden><p>${L.note}</p><b>${L.sign.replace('&', '&amp;')}</b></div></div>` +
      `<a class="mb-f mb-dc" href="${DISCORD_INVITE}" target="_blank" rel="noopener noreferrer" title="${L.dc}">${LINE.dc}Discord</a></div></footer>`;
    document.body.appendChild(el);
    dressStart(el, lang());
    import('./menu-show.js').then((m) => m.mountShow(el)); // the slideshow of action scenes behind the menu (V544)
    const nm = el.querySelector('#stName');
    // the bar gets higher on small screens: the buttons top right (#tools) stay below it
    const bar = el.querySelector('.mb'), size = () => document.body.style.setProperty('--mb-h', bar.offsetHeight + 'px');
    size(); new ResizeObserver(size).observe(bar);
    // how much of the picture the title and the bar at the foot take: the map window ends above them (Bene 01.01.2027)
    const brand = el.querySelector('.mb-brand'), low = () => el.style.setProperty('--mb-low', Math.max(0, Math.round(innerHeight - brand.getBoundingClientRect().top)) + 'px'), lowO = new ResizeObserver(low);
    lowO.observe(brand); lowO.observe(el);
    // one menu open at a time: account, note of the developers
    const drop = (id, focus = true) => {
      el.querySelectorAll('[data-drop]').forEach((b) => { const on = b.dataset.drop === id; b.setAttribute('aria-expanded', String(on)); el.querySelector('#' + b.getAttribute('aria-controls')).hidden = !on; });
      el.classList.toggle('mb-open', id === 'acc');
      if (id && focus) (id === 'acc' ? nm : el.querySelector(`[data-drop="${id}"]`).nextElementSibling.querySelector('button'))?.focus();
    };
    const opened = () => el.querySelector('[data-drop][aria-expanded="true"]');
    el.addEventListener('pointerdown', (e) => { if (opened() && !e.target.closest('.mb-w')) drop(null); });
    const getName = () => nm.value.trim().slice(0, 20);
    let me0 = null;
    const who = () => { // the account button: the name, below it what the menu behind it holds
      const n = getName();
      el.querySelector('#stWho').textContent = n || L.name;
      el.querySelector('[data-drop="acc"]').title = signedIn ? L.accG : L.accN;
      const av = el.querySelector('#stAv'), pic = ownAvatar() ? avatarUrl(ownAvatar()) : signedIn && me0.user.avatar;
      av.innerHTML = `<span>${pic ? `<img src="${esc(pic)}" alt="" width="64" height="64" style="${zoomStyle(zoomed(pic, ownZoom()))}">` : esc([...(n || '?')][0].toUpperCase())}</span>`;
      el.querySelector('#stNh').hidden = !!n;
    };
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let signedIn = false;
    try { nm.value = (localStorage.getItem('wf_name') || '').slice(0, 20); } catch (e) {}
    nm.addEventListener('input', () => { nm.dataset.auto = '0'; who(); });
    who();
    const keys = () => [...el.querySelectorAll('button:not(:disabled),a.mb-f')].filter((b) => b.offsetParent);
    if (getName()) keys()[0].focus();
    const btns = el.querySelector('#stBtns');
    const paintMe = (me) => {
      signedIn = !!me.user; me0 = me;
      if (me.user && (!getName() || nm.dataset.auto === '1')) { nm.value = me.user.name; nm.dataset.auto = '1'; }
      btns.innerHTML = `<button type="button" class="mb-i" data-acc="prof">${L.prof}</button>` + (me.user
        ? `<button type="button" class="mb-i" data-acc="stats">${L.stats}</button><button type="button" class="mb-i" data-acc="board">${L.board}</button><button type="button" class="mb-i" data-acc="tugstats">${L.tugStats}</button><button type="button" class="mb-i mb-out" data-acc="out">${L.out}</button><span class="mb-g">${L.as} ${esc(me.user.name)}</span>`
        : (me.discord ? `<button type="button" class="mb-i mb-in" data-acc="in">${L.discord}</button>` : '') + (me.fake && !me.discord ? `<button type="button" class="mb-i" data-acc="fake">${L.test}</button>` : '') + `<button type="button" class="mb-i" data-acc="board">${L.board}</button><span class="mb-g">${L.guest}</span>`);
      who();
    };
    loadMe().then(paintMe).then(() => { if (!getName() && !opened()) drop('acc'); else if (document.activeElement === document.body) keys()[0].focus(); }); // a new player: the field for the name is open
    // account and fonts first (at most `wait` ms), then everything fades in together; the heavy game code (index.html) waits for menuIn, otherwise it freezes the fade
    const wait = 300, fade = 200; // ms; fade like the animation at the end of start.css
    void el.offsetWidth; // the fonts start loading
    globalThis.menuIn = Promise.race([Promise.all([loadMe(), document.fonts?.ready]).catch(() => {}), new Promise((r) => setTimeout(r, wait))])
      .then(() => new Promise((r) => { el.classList.remove('st-wait'); setTimeout(r, fade + 30); }));
    loadMe().then(async (me) => { // the changes button: newest version of this system in the line below, a marker while the player has not opened it
      const m = await import('./changelog-menu.js'), rel = m.visibleReleases(await m.loadChangelog(), !!me?.cheats), b = el.querySelector('[data-changes]');
      el.dataset.test = me?.cheats ? '1' : '';
      if (!b) return;
      const last = m.realReleases(rel)[0];
      if (last) b.title = CL.btnD(last.v);
      b.querySelector('.cl-new').hidden = !m.hasNew(rel);
    });
    loadMe().then((m) => { if (m?.version) { const v = document.createElement('div'); v.className = 'mb-ver'; v.textContent = 'v' + m.version; v.title = L.ver || 'Version'; el.querySelector('.mb-fl').prepend(v); } }); // the rules version, bottom left of the main menu (Bene 18.12.2026)
    nm.addEventListener('keydown', (e) => { if (e.key === 'Enter' && getName()) { e.preventDefault(); drop(null); keys().find((b) => b.dataset.go)?.focus(); } if (e.key === 'Escape') { drop(null); el.querySelector('[data-drop="acc"]').focus(); } if (e.key !== 'Tab') e.stopPropagation(); });
    // the window before a match, in two steps: the game mode, then the opponent ("find opponent": ranked or not, two against two, invite link; "versus bot": how strong)
    const box = (title, body, cls = '') => {
      const had = el.querySelector('.st-rk'), c = had || document.createElement('div');
      c.className = 'st-rk';
      c.dataset.step = '';
      c.setAttribute('role', 'dialog');
      c.setAttribute('aria-label', title);
      c.innerHTML = `<div class="st-rkb${cls}"><h2>${title}</h2>${body}</div>`;
      if (!had) el.appendChild(c);
      c.querySelector('button:not(:disabled)').focus();
      return c;
    };
    const shut = () => { const c = el.querySelector('.st-rk'), go = c?.dataset.go; c?.remove(); el.querySelector(go === 'tut' ? '[data-tut]' : `[data-go="${go}"]`)?.focus(); };
    const tutorials = () => { // the same window as for a match; only modes with a tutorial can be clicked
      box(L.tutT, '<div class="st-gms">' + MODES.filter((m) => !m.hide || !!m.tut).map((m) => `<button type="button" class="st-gm"${m.tut ? ` data-tutgame="${m.key}"` : ' disabled'}><i style="background-image:url(/img/show/${m.pic}.avif)"></i><b>${(lang() === 'en' && m.en) || m.name}</b><span>${m.tut ? L.tutD : m.key === 'alt' ? L.tutSoon : 'COMING SOON'}</span></button>`).join('') + `</div><button type="button" class="st-b" data-rkx="1">${L.rkX}</button>`, ' st-gmb').dataset.go = 'tut';
    };
    const offered = (go) => { const may = (m) => !(m.test && !(el.dataset.test === '1' && (go === 'bot' || !m.bot))) && !(m.bot && go !== 'bot' && !(m.key === 'tug' && el.dataset.test === '1')); return MODES.filter((m) => !m.hide || may(m)); };
    const modes = (go) => {
      if (offered(go).length === 1) { game = offered(go)[0].key; map = ''; maps(); el.querySelector('.st-rk').dataset.go = go; return; } // nothing to choose: straight to the map
      const may = (m) => !(m.test && !(el.dataset.test === '1' && (go === 'bot' || !m.bot))) && !(m.bot && go !== 'bot' && !(m.key === 'tug' && el.dataset.test === '1'));
      box(L.gmT, '<div class="st-gms">' + MODES.filter((m) => !m.hide || may(m)).map((m) => (may(m) ? m : { pic: m.pic })).map((m) => `<button type="button" class="st-gm"${m.name ? ` data-game="${m.key}"` : ' disabled'}><i style="background-image:url(/img/show/${m.pic}.avif)"></i>${m.name ? `<b>${(lang() === 'en' && m.en) || m.name}</b><span>${{ alt: L.altD, tug: L.tugD }[m.key] ?? ''}</span>` : '<b>COMING SOON</b>'}</button>`).join('') + `</div><button type="button" class="st-b" data-rkx="1">${L.rkX}</button>`, ' st-gmb').dataset.go = go;
    };
    const card = (attr, name, text = '') => `<button type="button" class="st-c" ${attr}><span class="st-n">${name}</span>${text && `<span class="st-d">${text}</span>`}</button>`;
    const back = `<button type="button" class="st-b" data-back="1">${L.back}</button>`;
    let game = 'alt'; // the mode chosen in the first step
    // Classic only: the map, before the opponent window and before the bot strength
    let map = '', label = ''; // the id and the shown name of the chosen map
    const official = () => MAPS.filter((m) => !m.off).filter((m) => !m.test || el.dataset.test === '1'), choosable = () => true;
    const chosen = () => (game === 'alt' && map ? `<p class="st-mapn">${L.map}: ${esc(label)}</p>` : '');
    let cmQuery = ''; // what was searched for among the community maps
    let cmMaps = []; // their entries, for the window of one map
    // the window beside the list (Bene 31.12.2026): the map that was clicked, large from above, with its numbers and the button that takes it
    let shown = null; // the id of the map in it, kept while the menu is open; null: nothing clicked yet, then the first map
    const showMap = (id) => {
      const c = el.querySelector('.st-rk'), info = id.startsWith('c:') ? cmMaps.find((m) => 'c:' + m.id === id) : null; if (c?.dataset.step !== 'maps' || (id.startsWith('c:') && !info)) return;
      let side = c.querySelector('.st-side'); if (!side) { side = document.createElement('section'); side.className = 'st-rkb st-side'; c.appendChild(side); }
      shown = id;
      for (const b of c.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === id));
      side.innerHTML = `<h2>${esc(info ? info.name : mapName(id, lang()))}</h2><div class="mc-d"></div>`; side.scrollTop = 0; side.setAttribute('aria-label', side.firstChild.textContent);
      const host = side.lastChild;
      import('./map-community.js').then((m) => (info ? m.mapDetail(host, info, { lang: lang(), signedIn }) : m.officialDetail(host, id, { lang: lang() })));
    };
    const maps = () => {
      const c = box(L.mapT, `<div class="st-maps">${official().map((m) => `<button type="button" class="st-c st-map" data-pick="${m.id}" aria-pressed="false"><img src="${mapArt(m.id)}" alt="" width="1920" height="1080" decoding="async"><span class="st-n">${esc(mapName(m.id, lang()))}</span></button>`).join('')}</div><details class="st-cm"><summary>${L.mapC}</summary><div class="st-cml"></div></details>` + back, ' st-mapb');
      c.dataset.step = 'maps';
      const d = c.querySelector('.st-cm'), list = c.querySelector('.st-cml');
      d?.addEventListener('toggle', async () => {
        if (!d.open || list.dataset.got) return;
        list.dataset.got = '1'; list.innerHTML = `<p>${L.mapWait}</p>`;
        try {
          const r = await fetch('/api/maps');
          if (!r.ok) throw new Error(r.status);
          const found = (await r.json()).maps.filter((m) => /^[a-z0-9]{10}$/.test(m.id));
          cmMaps = found;
          if (found.length) (await import('./map-community.js')).communityList(list, found, { lang: lang(), query: cmQuery, onQuery: (q) => { cmQuery = q; }, shown: () => shown });
          else list.innerHTML = `<p>${L.mapNone}</p>`;
          if (shown?.startsWith('c:')) showMap(shown);
        } catch (e) { list.dataset.got = ''; list.innerHTML = `<p>${L.mapErr}</p>`; }
      });
      if (shown?.startsWith('c:')) d.open = true; else showMap(official().some((m) => m.id === shown) ? shown : official()[0].id); // both windows at once (Bene 01.01.2027); back from the next step: the same map again
    };
    const opponents = () => { next[el.querySelector('.st-rk').dataset.go](); if (game === 'alt' && choosable()) el.querySelector('.st-rk').dataset.step = 'next'; };
    const next = {
      // Classic: search (ranked, unranked) or invite link, no two against two (Ben 29.12.2026)
      match: () => box(L.rkT, chosen() + card(`data-mode="match" data-ranked="1"${signedIn && !map ? '' : ' disabled'}`, `${L.srch} ${L.rkR}`, map ? L.rkMap : signedIn ? L.rkRD : L.rkRoff) + card('data-mode="match" data-ranked="0"', `${L.srch} ${L.rkU}`, L.rkUD) + card('data-mode="invite"', L.invN, `${L.one}: ${L.invD}`) + back),
      tug: () => box(L.rkT, card('data-mode="tug"', L.invN, `${L.one}: ${L.invD}`) + card('data-ghost="1"', L.ghost, L.ghostD) + back),
      bot: () => box(L.lvT, chosen() + ['easy', 'medium', 'hard', 'veryhard'].map((v) => card(`data-mode="bot" data-level="${v}"`, L[v])).join('') + back),
    };
    const pick = (b) => {
      const name = getName();
      if (!name && b.dataset.mode !== 'tutorial') { drop('acc'); return; }
      try { if (name) localStorage.setItem('wf_name', name); } catch (e) {}
      el.removeEventListener('keydown', onKey);
      const look = ['match', 'invite', 'bot'].includes(b.dataset.mode); // the menu stays as a blurred slideshow behind the window of the search (seek.js) until an opponent is there
      if (look) searchSnd(); else el.remove();
      const seek = look ? openSeek(el, { mode: b.dataset.mode, ranked: b.dataset.ranked === '1', level: L[b.dataset.level], map: label, lang: lang() }) : null;
      noteName(map, label); // a map of the community: the loading screen shows its name before the map is fetched
      resolve({ seek, mode: b.dataset.mode, level: b.dataset.level, name, ranked: b.dataset.ranked === '1', alt: game === 'alt', map: game === 'alt' && b.dataset.mode !== 'tutorial' ? map : '' });
    };
    // one section at a time: taking an entry of the menu closes what is open and drops a section that is still loading
    const menu = oneAtATime(() => {
      el.querySelector('.st-rk')?.remove();
      for (const v of document.querySelectorAll('#units, #changes, .pt-back')) v.dispatchEvent(new Event('hf-close'));
      window.hfOptions?.close();
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button:not(:disabled)');
      if (b?.matches(MENU_ENTRIES)) { menu.leave(); if (!b.dataset.drop) drop(null); }
      if (b && b.dataset.drop) drop(b.getAttribute('aria-expanded') === 'true' ? null : b.dataset.drop);
      else if (b && b.dataset.acc === 'in') login();
      else if (b && b.dataset.acc === 'fake') fakeLogin(getName());
      else if (b && b.dataset.acc === 'out') logout().then(() => loadMe(true).then(paintMe));
      else if (b && b.dataset.acc === 'prof') import('./profile-menu.js').then((m) => { drop(null); m.openProfileMenu({ box, lang: lang(), discord: signedIn ? me0.user.avatar : null, changed: who }); });
      else if (b && b.dataset.acc === 'stats') (drop(null), openProfile(lang()));
      else if (b && b.dataset.acc === 'board') { drop(null); openBoard(lang()); }
      else if (b && b.dataset.acc === 'tugstats') import('./tug-stats-ui.js').then((m) => { drop(null); m.openTugStats({ lang: lang() }); });
      else if (b && b.dataset.ghost) import('./tug-ghost-ui.js').then((m) => m.openGhosts({ lang: lang(), onPlay: async (id, seat) => {
        const ok = await (await import('./tug-ghost.js')).startGhost(lang(), id, seat, () => el.querySelector('[data-go="bot"]')?.focus());
        if (ok) shut();
        return ok;
      } }));
      else if (b && b.dataset.rkx) shut();
      else if (b && b.dataset.go) { if (!getName()) return drop('acc'); drop(null); modes(b.dataset.go); }
      else if (b && b.dataset.tut) { drop(null); tutorials(); }
      else if (b && b.dataset.tutgame === 'tug') { b.disabled = true; import('./tug-view.js').then((m) => { shut(); m.openTug(lang(), () => el.querySelector('[data-tut]')?.focus(), { tutorial: true }); }).finally(() => { b.disabled = false; }); }
      else if (b && b.dataset.tutgame) { game = b.dataset.tutgame; pick({ dataset: { mode: 'tutorial' } }); }
      else if (b && b.dataset.back) { const c = el.querySelector('.st-rk'); if (c.dataset.step === 'next' && game === 'alt' && choosable()) maps(); else if (c.dataset.step === 'maps' && offered(c.dataset.go).length === 1) shut(); else modes(c.dataset.go); }
      else if (b && b.dataset.pick !== undefined) { showMap(b.dataset.pick); if (innerWidth <= 900) { const s = el.querySelector('.st-side'); s.parentNode.scrollTop = s.offsetTop - 12; } }
      else if (b && b.dataset.map !== undefined) { map = b.dataset.map; label = b.dataset.label ?? mapName(map, lang()); opponents(); }
      else if (b && b.dataset.game === 'tug' && el.querySelector('.st-rk').dataset.go === 'match') { game = 'tug'; next.tug(); }
      else if (b && b.dataset.mode === 'tug') { try { localStorage.setItem('wf_name', getName()); } catch (e) {} b.disabled = true; import('./tug-view.js').then((m) => { shut(); m.openTug(lang(), () => {}, { online: true }); }).finally(() => { b.disabled = false; }); }
      else if (b && b.dataset.game === 'tug') { try { localStorage.setItem('wf_name', getName()); } catch (e) {} b.disabled = true; import('./tug-view.js').then((m) => { shut(); m.openTug(lang(), () => el.querySelector('[data-go="bot"]')?.focus()); }).finally(() => { b.disabled = false; }); }
      else if (b && b.dataset.game) { game = b.dataset.game; map = ''; if (game === 'alt' && choosable()) maps(); else opponents(); }
      else if (b && b.dataset.options) menu.take(import('./options-menu.js'), (m, wanted) => m.openOptions('gfx', wanted));
      else if (b && b.dataset.changes) menu.take(import('./changelog-menu.js'), (m, wanted) => m.openChangelog(lang(), el.dataset.test === '1', wanted));
      else if (b && b.dataset.units) menu.take(import('./units-menu.js'), (m) => m.openUnits(lang(), b));
      else if (b && b.dataset.editor) { b.disabled = true; menu.take(import('./map-editor.js'), (m) => m.openMapEditor(lang(), () => b.focus(), true)).finally(() => { b.disabled = false; }); }
      else if (b && b.dataset.pt) b.dispatchEvent(new Event('hf-open')); // the notebook of the playtests (playtest.js, test system)
      else if (b && b.dataset.mode) pick(b);
    });
    function onKey(e) {
      if (e.target === nm && e.key !== 'Tab') return;
      if (el.querySelector('.st-rk')) { if (e.key === 'Escape') shut(); return; } // the window before a match is open
      if (e.key === 'Escape' && opened()) { const b = opened(); drop(null); b.focus(); return; }
      const k = keys();
      const i = k.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { k[(i + 1) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { k[(i - 1 + k.length) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'Tab') { // keep focus inside
        k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); e.preventDefault();
      } else if (e.key >= '1' && e.key <= '3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '2') { game = 'alt'; map = ''; pick({ dataset: { mode: 'invite' } }); } else el.querySelector(`[data-go="${e.key === '1' ? 'match' : 'bot'}"]`).click(); // 1 search, 2 invite, 3 bot
      }
    }
    el.addEventListener('keydown', onKey);
    // recordings of Bene's (31.12.2026): the mouse moves onto "find opponent", onto the other tabs, onto the buttons bottom left, and a click anywhere in the menu;
    // quiet until the browser lets the page sound (a first click or key)
    const clip = (file, vol) => {
      const a = new Audio('/audio/' + file); a.preload = 'auto';
      return () => {
        let v = 1; try { const x = localStorage.getItem('wf_vol_fx'); if (x !== null && !Number.isNaN(+x)) v = Math.max(0, Math.min(1, +x)); } catch (e) {}
        if (!v) return;
        a.volume = vol * v; a.currentTime = 0; a.play().catch(() => {});
      };
    };
    const hover = (list, play) => el.querySelectorAll(list).forEach((n) => n.addEventListener('mouseenter', play));
    hover('[data-go="match"]', clip('find-hover.mp3', 0.5));
    hover('[data-go="bot"], [data-units], [data-editor]', clip('menu-hover.mp3', 0.2));
    // heard at the menu itself: on a PC these entries stand in the list on the left (start-pc.js), and some come later (playtest)
    const foot = clip('menu-hover-foot.mp3', 0.5);
    el.addEventListener('mouseover', (e) => { const f = e.target.closest('.mb-fl .mb-f, .st-side2 :is(.mb-f, .mb-dc)'); if (f && !f.contains(e.relatedTarget)) foot(); });
    const searchSnd = clip('search-start.mp3', 0.5); // Bene 02.01.2027: the search begins (ranked, unranked, invite link, bot), instead of the click
    const click = clip('menu-click.mp3', 0.25); // (the volumes even out how loud the recordings are: all about as loud as "find opponent")
    el.addEventListener('click', (e) => { if (e.target.closest('[data-mode]:not([data-mode="tug"])')) return; if (e.target.closest('button, a[href], [role="button"], label, select, input[type="checkbox"]')) click(); }, true);
  });
};
