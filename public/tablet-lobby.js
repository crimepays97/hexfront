// tablet-lobby.js - Eintrittsbildschirme des Tablets: Namens-Abfrage (#gate), LOBBY (Plaetze, Einladungslink) und ZUSCHAUER.
// Die Logik (Verbinden, Kopieren) liegt in game.js; hier steht nur das DOM mit den festen Ids.
const T = {
  de: { players: 'SPIELER', invite: 'EINLADEN', gateT: 'Wie heißt du?', gateGo: 'Los geht’s', name: 'Name', you: 'Du', foe: 'Gegner', here: 'ist da', waiting: 'wartet …', offline: 'offline', link: 'Einladungslink', copy: 'Kopieren', copied: 'Kopiert ✓', hint: 'Schick den Link deinem Mitspieler – er sitzt dann dir gegenüber.', specT: 'Du schaust nur zu', specS: 'Beide Plätze sind belegt.', vs: (a, b) => `${a} gegen ${b}` },
  en: { players: 'PLAYERS', invite: 'INVITE', gateT: 'What is your name?', gateGo: 'Start', name: 'Name', you: 'You', foe: 'Enemy', here: 'is here', waiting: 'waiting …', offline: 'offline', link: 'Invite link', copy: 'Copy', copied: 'Copied ✓', hint: 'Send the link to your opponent – they take the seat opposite you.', specT: 'You are only watching', specS: 'Both seats are taken.', vs: (a, b) => `${a} vs ${b}` },
};

const $ = (id) => document.getElementById(id);
const setText = (id, text) => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; };
let copiedUntil = 0, lang = 'de';

export default {
  id: 'lobby',
  mount() {
    const body = $('tbody');
    const add = (html) => { const d = document.createElement('div'); d.innerHTML = html; body.appendChild(d.firstElementChild); };
    add('<div id="gate" class="scr"><div class="box"><div class="ft" id="gateT"></div><input id="nm" maxlength="24" autocomplete="nickname"><button id="gateGo"></button></div></div>');
    add('<div id="scrLobby" class="scr"><div class="scr-h" id="lobH1"></div><div class="seats">' +
      '<div class="seat" id="seatMe"><span class="lamp"></span><b id="seatMeL"></b><span id="seatMeN"></span></div>' +
      '<div class="seat" id="seatFoe"><span class="lamp"></span><b id="seatFoeL"></b><span id="seatFoeN"></span></div></div>' +
      '<div class="scr-h" id="lobH2"></div><div class="inv"><label for="inviteUrl" id="inviteL"></label><div class="invrow"><input id="inviteUrl" readonly spellcheck="false"><button id="invCopy"></button></div><small id="inviteH"></small></div></div>');
    add('<div id="scrSpect" class="scr"><div class="ft" id="specT"></div><div id="specVs"></div><small id="specS"></small></div>');
    $('inviteUrl').addEventListener('focus', (e) => e.target.select());
    $('invCopy').addEventListener('click', () => {
      copiedUntil = performance.now() + 1500;
      $('inv').click(); // game.js copies the link
      $('invCopy').textContent = (T[lang] || T.de).copied;
      setTimeout(() => { if (performance.now() >= copiedUntil) $('invCopy').textContent = (T[lang] || T.de).copy; }, 1600);
    });
  },
  update(m) {
    const t = T[m.lang] || T.de;
    lang = m.lang;
    $('nm').placeholder = t.name;
    setText('gateT', t.gateT);
    setText('gateGo', t.gateGo);
    setText('lobH1', t.players); setText('lobH2', t.invite);
    setText('seatMeL', t.you);
    setText('seatFoeL', t.foe);
    setText('seatMeN', (m.names[m.me] || '') + (m.seat === null ? '' : ' ✓'));
    const oppHere = !!m.names[1 - m.me];
    setText('seatFoeN', oppHere ? (m.off ? `${m.names[1 - m.me]} · ${t.offline}` : `${m.names[1 - m.me]} ✓`) : t.waiting);
    $('seatMe').className = 'seat here';
    $('seatFoe').className = 'seat ' + (oppHere ? (m.off ? 'off' : 'here') : 'wait');
    setText('inviteL', t.link);
    setText('inviteH', t.hint);
    if (performance.now() >= copiedUntil) setText('invCopy', t.copy);
    const u = $('inviteUrl');
    if (u.value !== m.inviteUrl) u.value = m.inviteUrl;
    setText('specT', t.specT);
    setText('specVs', t.vs(m.names[0] || t.you, m.names[1] || t.foe));
    setText('specS', t.specS);
  },
};
