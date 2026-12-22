// start.js - Startbildschirm vor dem Spiel (nur ohne Einladungs-Hash; game.js boot() ruft window.HFStart()).
// Antwort: {mode:'match'} | {mode:'invite'} | {mode:'bot', level:'easy'|'medium'|'hard'|'veryhard'}. Nur Deutsch und Englisch.
import { loadMe, login, fakeLogin, logout } from './account.js';
import { openProfile } from './stats-view.js';
import { changelogText } from './changelog-menu.js';
import { openBoard } from './leaderboard.js';
import './online.js'; // starts the heartbeat that counts the browsers on the page
const DISCORD_INVITE = 'https://discord.gg/axMF5CEep'; // the community server (an invite that never expires)
const TEXT = {
  de: { findS: 'Zufälliger Spieler', invS: 'Freunde einladen', duoS: 'Zu zweit in einer Basis', botS: 'Allein spielen', accG: 'Profil · Rangliste', accN: 'Anmelden', menu: 'Hauptmenü', news: 'Nachricht der Entwickler', duo: '2 gegen 2', duoD: 'Zu zweit in einer Basis: mit Freunden oder Bots', flags: 'Flaggen-Designer', flagsD: 'Gestalte dein eigenes Logo für Fahnen und Häuser', note: 'Hi, danke dass du No Man\'s Table spielst und für uns testest. Falls das dein erstes Mal ist, empfehlen wir dir, das Tutorial zu absolvieren und anschließend gegen einen leichten Bot einzusteigen, um dich mit den Spielmechaniken vertraut zu machen. Wir hoffen, du hast Spaß!', sign: 'LG, Ben & Benedict', pre: 'Winning Son Studios presents', find: 'Gegner suchen', findD: 'Zufälliger Spieler', inv: 'Einladungslink', invD: 'Link an Freunde schicken · immer Unranked', board: 'Rangliste', rkT: 'Wie möchtest du spielen?', rkR: 'Ranked', rkRD: 'Zählt für Kampfkraft und Rangliste. Nur mit Discord-Anmeldung. Gegen dasselbe Gegnerkonto zählt jedes weitere Ranked-Spiel am Tag nur halb so viel wie das vorige.', rkRoff: 'Nur mit Discord-Anmeldung', rkU: 'Unranked', rkUD: 'Zufälliger Gegner, zählt nicht für die Rangliste.', rkX: 'Abbrechen', bot: 'Gegen Bot', botD: 'Allein spielen und testen', easy: 'leicht', medium: 'mittel', hard: 'schwer', veryhard: 'sehr schwer', soon: 'bald', units: 'Einheiten', unitsD: 'Alle Einheiten mit Preisen und Werten', tut: 'Tutorial', tutD: 'Schritt für Schritt lernen, gegen einen festen Gegner', dc: 'Discord-Server beitreten', dcD: 'Mitspielen, Rückmeldung geben, Gegner finden', skin: 'Design', holo: 'Hologramm', desert: 'Wüste', name: 'Dein Name', nameH: 'Name eingeben, dann geht es los', discord: 'Mit Discord anmelden', as: 'Angemeldet als', out: 'Abmelden', stats: 'Statistik', wins: 'Siege', losses: 'Niederlagen', vsBot: 'gegen Bot', none: 'Noch keine Spiele. Angemeldet zählen deine Spiele hier.', won: 'Sieg', lost: 'Niederlage', test: 'Test-Anmeldung', recent: 'Letzte Spiele', guest: 'Ohne Anmeldung zählt nichts in der Statistik.' },
  en: { findS: 'Random player', invS: 'Invite friends', duoS: 'Two share one base', botS: 'Play alone', accG: 'Profile · Leaderboard', accN: 'Sign in', menu: 'Main menu', news: 'Message from the developers', duo: '2 vs 2', duoD: 'Two players share one base: with friends or bots', flags: 'Flag designer', flagsD: 'Design your own emblem for your flags and houses', note: 'Hi, thanks for playing No Man\'s Table and testing it for us. If this is your first time, we recommend doing the tutorial and then starting out against an easy bot to get familiar with the game mechanics. We hope you have fun!', sign: 'Best, Ben & Benedict', pre: 'Winning Son Studios presents', find: 'Find opponent', findD: 'Random player', inv: 'Invite link', invD: 'Send a link to a friend · always unranked', board: 'Leaderboard', rkT: 'How do you want to play?', rkR: 'Ranked', rkRD: 'Counts for combat power and the leaderboard. Needs a Discord sign-in. Against the same opponent account every further ranked match in a day counts half as much as the one before.', rkRoff: 'Needs a Discord sign-in', rkU: 'Unranked', rkUD: 'Random opponent, does not count for the leaderboard.', rkX: 'Cancel', bot: 'Versus bot', botD: 'Play alone and test', easy: 'easy', medium: 'medium', hard: 'hard', veryhard: 'very hard', soon: 'soon', units: 'Units', unitsD: 'Every unit with price and numbers', tut: 'Tutorial', tutD: 'Learn step by step against a fixed opponent', dc: 'Join our Discord server', dcD: 'Play along, give feedback, find opponents', skin: 'Design', holo: 'Hologram', desert: 'Desert', name: 'Your name', nameH: 'Enter a name to start', discord: 'Sign in with Discord', as: 'Signed in as', out: 'Sign out', stats: 'Statistics', wins: 'Wins', losses: 'Losses', vsBot: 'vs bot', none: 'No matches yet. When signed in, your matches count here.', won: 'Win', lost: 'Loss', test: 'Test sign-in', recent: 'Recent matches', guest: 'Without signing in nothing is counted.' },
};
const lang = () => {
  try { const v = localStorage.getItem('wf_lang'); if (v === 'de' || v === 'en') return v; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
};
// pixel pictures (seit 17.12.2026): drawn square by square, like the letters of the menu; '#' = filled
const ICON = {
  find: ['...#####.....', '..#.....#....', '.#...#...#...', '.#...#...#...', '.#.#####.#...', '.#...#...#...', '.#...#...#...', '..#.....#....', '...#####.....', '........##...', '.........##..', '..........##.', '...........##'],
  inv: ['..#####...#####..', '.#.....#.#.....#.', '#.......#.......#', '#...#########...#', '#.......#.......#', '.#.....#.#.....#.', '..#####...#####..'],
  duo: ['..##..##...##..##..', '.####.####.####.###', '.####.####.####.###', '..##..##...##..##..', '...................', '.#######...#######.', '#########.#########', '#########.#########', '#########.#########'],
  bot: ['......#......', '......#......', '..#########..', '.#.........#.', '.#..##.##..#.', '##..##.##..##', '##.........##', '.#..#####..#.', '.#.........#.', '..#########..'],
};
const svg = (k) => {
  const rows = ICON[k];
  let r = '';
  rows.forEach((row, y) => { for (const m of row.matchAll(/#+/g)) r += `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"/>`; });
  return `<svg class="st-i" viewBox="0 0 ${rows[0].length} ${rows.length}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
// V592: the menu is a bar at the top and a line at the bottom, the pictures stay free (styles: menu-bar.css)
const LINE = {
  news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 12h6M7.5 15h4"/></svg>',
  units: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/></svg>',
  flags: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 5h12l-2 4 2 4H5"/></svg>',
  tut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  dc: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
};
const TITLE_KEY = 'nmt_title'; // sessionStorage: the big title comes once per visit

let startPromise = null;
window.HFStart = function () { return startPromise || (startPromise = buildStart()); };
// Menu comes up at once, before the heavy game modules have loaded (game.js boot() gets the same promise).
if (!/^[a-z0-9]{6,32}$/.test(location.hash.slice(1).toLowerCase()) && !(navigator.webdriver && !/[?&]start\b/.test(location.search))) { document.body.classList.add('menu'); window.HFStart(); }
function buildStart() {
  // Automated browsers (webdriver) go straight to a new game, as before, unless the URL has ?start.
  if (navigator.webdriver && !/[?&]start\b/.test(location.search)) return Promise.resolve({ mode: 'invite' });
  const L = TEXT[lang()], CL = changelogText(lang());
  return new Promise((resolve) => {
    let big = true;
    try { big = !sessionStorage.getItem(TITLE_KEY); sessionStorage.setItem(TITLE_KEY, '1'); } catch (e) {}
    const tab = (attr, ic, head, sub, tip, cls = '') => `<button type="button" class="mb-t${cls}" ${attr} title="${tip}">${svg(ic)}<span class="mb-x"><b>${head}</b><small>${sub}</small></span></button>`;
    const el = document.createElement('div');
    el.id = 'start';
    el.className = 'st-wait'; // writing and buttons stay hidden until menuIn below
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', "No Man's Table");
    el.innerHTML =
      '<svg class="st-defs" width="0" height="0" aria-hidden="true"><filter id="st-rough" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.045 0.09" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.3" result="holes"/><feComposite in="d" in2="holes" operator="in"/></filter></svg>' +
      (big ? `<div class="st-h" aria-hidden="true"><div class="st-pre">${L.pre}</div><h1 class="st-t">No Man’s <span class="st-t2">Table</span></h1></div>` : '') +
      `<header class="mb"><div class="mb-brand" role="heading" aria-level="1">No Man’s <i>Table</i></div><nav class="mb-nav" aria-label="${L.menu}">` +
      tab('data-mode="match"', 'find', L.find, L.findS, L.findD, ' mb-go') + tab('data-mode="invite"', 'inv', L.inv, L.invS, L.invD) + tab('data-mode="duo"', 'duo', L.duo, L.duoS, L.duoD) +
      `<div class="mb-w">${tab('data-drop="bot" aria-expanded="false" aria-controls="mbBot"', 'bot', L.bot, L.botS, L.botD)}<div class="mb-drop" id="mbBot" hidden>` +
      ['easy', 'medium', 'hard', 'veryhard'].map((v) => `<button type="button" class="mb-i" data-mode="bot" data-level="${v}">${L[v]}</button>`).join('') + '</div></div></nav>' +
      `<div class="mb-w mb-aw"><button type="button" class="mb-t mb-acc" data-drop="acc" aria-expanded="false" aria-controls="mbAcc"><span class="mb-av" id="stAv"></span><span class="mb-x"><b id="stWho"></b><small id="stAs"></small></span></button>` +
      `<div class="mb-drop mb-ad" id="mbAcc" hidden><label class="mb-nl" for="stName">${L.name}</label><input id="stName" type="text" maxlength="16" autocomplete="nickname" spellcheck="false" placeholder="${L.name}"><span class="mb-nh" id="stNh">${L.nameH}</span><span id="stBtns"></span></div></div></header>` +
      '<footer class="mb-foot"><div class="mb-fl">' +
      `<button type="button" class="mb-f" data-changes="1">${LINE.news}${CL.btn}<span class="cl-new" hidden>${CL.neu}</span></button>` +
      `<button type="button" class="mb-f" data-units="1" title="${L.unitsD}">${LINE.units}${L.units}</button>` +
      `<button type="button" class="mb-f" data-flags="1" title="${L.flagsD}">${LINE.flags}${L.flags}</button>` +
      `<button type="button" class="mb-f" data-mode="tutorial" title="${L.tutD}">${LINE.tut}${L.tut}</button></div><div class="mb-fr">` +
      `<div class="mb-w"><button type="button" class="mb-f mb-s" data-drop="note" aria-expanded="false" aria-controls="mbNote">${LINE.note}${L.news}</button><div class="mb-drop mb-note" id="mbNote" hidden><p>${L.note}</p><b>${L.sign.replace('&', '&amp;')}</b></div></div>` +
      `<a class="mb-f mb-dc" href="${DISCORD_INVITE}" target="_blank" rel="noopener noreferrer" title="${L.dc}">${LINE.dc}Discord</a></div></footer>`;
    document.body.appendChild(el);
    import('./menu-show.js').then((m) => m.mountShow(el)); // the slideshow of action scenes behind the menu (V544)
    import('./benchmark.js').then((m) => m.mountBenchButton(el)); // "Grafik testen" (AAA graphics point 19)
    const nm = el.querySelector('#stName');
    el.querySelector('.st-h')?.addEventListener('animationend', (e) => { if (e.animationName === 'mb-title') e.currentTarget.remove(); });
    // the bar gets higher on small screens: the buttons top right (#tools) stay below it
    const bar = el.querySelector('.mb'), size = () => document.body.style.setProperty('--mb-h', bar.offsetHeight + 'px');
    size(); new ResizeObserver(size).observe(bar);
    // one menu open at a time: bot levels, account, note of the developers
    const drop = (id, focus = true) => {
      el.querySelectorAll('[data-drop]').forEach((b) => { const on = b.dataset.drop === id; b.setAttribute('aria-expanded', String(on)); el.querySelector('#' + b.getAttribute('aria-controls')).hidden = !on; });
      el.classList.toggle('mb-open', id === 'bot' || id === 'acc');
      if (id && focus) (id === 'acc' ? nm : el.querySelector(`[data-drop="${id}"]`).nextElementSibling.querySelector('button'))?.focus();
    };
    const opened = () => el.querySelector('[data-drop][aria-expanded="true"]');
    el.addEventListener('pointerdown', (e) => { if (opened() && !e.target.closest('.mb-w')) drop(null); });
    const getName = () => nm.value.trim().slice(0, 16);
    const modes = () => [...el.querySelectorAll('[data-mode]')];
    let me0 = null;
    const who = () => { // the account button: the name, below it what the menu behind it holds
      const n = getName();
      el.querySelector('#stWho').textContent = n || L.name;
      el.querySelector('#stAs').textContent = signedIn ? L.accG : L.accN;
      const av = el.querySelector('#stAv'), pic = signedIn && me0.user.avatar;
      av.innerHTML = pic ? `<img src="${esc(pic)}" alt="" width="64" height="64">` : esc([...(n || '?')][0].toUpperCase());
      el.querySelector('#stNh').hidden = !!n;
    };
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let signedIn = false;
    try { nm.value = (localStorage.getItem('wf_name') || '').slice(0, 16); } catch (e) {}
    nm.addEventListener('input', () => { nm.dataset.auto = '0'; who(); });
    who();
    const keys = () => [...el.querySelectorAll('button:not(:disabled),a.mb-f')].filter((b) => b.offsetParent);
    if (getName()) keys()[0].focus();
    const btns = el.querySelector('#stBtns');
    const paintMe = (me) => {
      signedIn = !!me.user; me0 = me;
      if (me.user && (!getName() || nm.dataset.auto === '1')) { nm.value = me.user.name; nm.dataset.auto = '1'; }
      btns.innerHTML = me.user
        ? `<button type="button" class="mb-i" data-acc="stats">${L.stats}</button><button type="button" class="mb-i" data-acc="board">${L.board}</button><button type="button" class="mb-i mb-out" data-acc="out">${L.out}</button><span class="mb-g">${L.as} ${esc(me.user.name)}</span>`
        : (me.discord ? `<button type="button" class="mb-i mb-in" data-acc="in">${L.discord}</button>` : '') + (me.fake && !me.discord ? `<button type="button" class="mb-i" data-acc="fake">${L.test}</button>` : '') + `<button type="button" class="mb-i" data-acc="board">${L.board}</button><span class="mb-g">${L.guest}</span>`;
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
    nm.addEventListener('keydown', (e) => { if (e.key === 'Enter' && getName()) { e.preventDefault(); drop(null); keys().find((b) => b.dataset.mode)?.focus(); } if (e.key === 'Escape') { drop(null); el.querySelector('[data-drop="acc"]').focus(); } if (e.key !== 'Tab') e.stopPropagation(); });
    const choose = () => { // after "find opponent": ranked or unranked
      const c = document.createElement('div');
      c.className = 'st-rk';
      c.setAttribute('role', 'dialog');
      c.innerHTML = `<div class="st-rkb"><h2>${L.rkT}</h2><button type="button" class="st-c" data-mode="match" data-ranked="1"${signedIn ? '' : ' disabled'}><span class="st-n">${L.rkR}</span><span class="st-d">${signedIn ? L.rkRD : L.rkRoff}</span></button><button type="button" class="st-c" data-mode="match" data-ranked="0"><span class="st-n">${L.rkU}</span><span class="st-d">${L.rkUD}</span></button><button type="button" class="st-b" data-rkx="1">${L.rkX}</button></div>`;
      el.appendChild(c);
      c.querySelector('button:not(:disabled)').focus();
    };
    const pick = (b) => {
      const name = getName();
      if (!name && b.dataset.mode !== 'tutorial') { drop('acc'); return; }
      if (b.dataset.mode === 'match' && b.dataset.ranked === undefined) { drop(null); choose(); return; }
      try { if (name) localStorage.setItem('wf_name', name); } catch (e) {}
      el.removeEventListener('keydown', onKey);
      el.remove();
      resolve({ mode: b.dataset.mode, level: b.dataset.level, name, ranked: b.dataset.ranked === '1' });
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button:not(:disabled)');
      if (b && b.dataset.drop) drop(b.getAttribute('aria-expanded') === 'true' ? null : b.dataset.drop);
      else if (b && b.dataset.acc === 'in') login();
      else if (b && b.dataset.acc === 'fake') fakeLogin(getName());
      else if (b && b.dataset.acc === 'out') logout().then(() => loadMe(true).then(paintMe));
      else if (b && b.dataset.acc === 'stats') openProfile(lang());
      else if (b && b.dataset.acc === 'board') openBoard(lang());
      else if (b && b.dataset.rkx) el.querySelector('.st-rk')?.remove();
      else if (b && b.dataset.changes) import('./changelog-menu.js').then((m) => m.openChangelog(lang(), el.dataset.test === '1'));
      else if (b && b.dataset.flags) import('./flag-designer.js').then((m) => m.openFlagDesigner(lang()));
      else if (b && b.dataset.units) import('./units-menu.js').then((m) => m.openUnits(lang(), b));
      else if (b && b.dataset.mode) pick(b);
    });
    function onKey(e) {
      if (e.target === nm && e.key !== 'Tab') return;
      if (el.querySelector('.st-rk')) { if (e.key === 'Escape') el.querySelector('.st-rk').remove(); return; } // the ranked/unranked box is open
      if (e.key === 'Escape' && opened()) { const b = opened(); drop(null); b.focus(); return; }
      const k = keys();
      const i = k.indexOf(document.activeElement);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { k[(i + 1) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { k[(i - 1 + k.length) % k.length].focus(); e.preventDefault(); }
      else if (e.key === 'Tab') { // keep focus inside
        k[(i + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus(); e.preventDefault();
      } else if (e.key >= '1' && e.key <= '3' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const b = modes().filter((x) => x.dataset.mode !== 'duo')[Number(e.key) - 1]; // 1 search, 2 invite, 3 bot (easy)
        if (b && !b.disabled) pick(b);
      }
    }
    el.addEventListener('keydown', onKey);
  });
};
