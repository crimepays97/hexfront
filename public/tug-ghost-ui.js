// tug-ghost-ui.js - "Tauziehen": the list of saved matches to play against (/api/tug/games), with the privacy note, the switch "do not show my matches"
// and "delete my matches". Playing a ghost is not built here: openGhosts({ lang, onPlay }) calls onPlay(id, ghostSeat) (start.js -> startGhost); false: not playable. Without onPlay no play button is shown.
import { TUG } from './tug-cards.js';
import { tugName } from './tug-labels.js';
import { draftPic } from './tug-draft-ui.js';
import { loadMe } from './account.js';
import { api, esc, openPage } from './tug-stats-ui.js';
import { PRIVACY } from './tug-privacy.js';

const W = {
  de: { title: 'Gegen einen Geist spielen', back: '✕ Zurück', wait: 'Wird geladen …', err: 'Konnte nicht geladen werden.', signed: 'Melde dich an, um gegen Geister zu spielen.',
    intro: 'Ein Geist spielt eine alte Partie nach: Er schickt, was damals geschickt wurde, und reagiert nicht auf dich. Du nimmst die andere Seite mit deren Karten. Zählt nicht für die Rangliste.',
    none: 'Noch keine gespeicherten Partien.', nope: 'Diese Partie lässt sich nicht mehr spielen.', won: 'hat gewonnen', lost: 'hat verloren', draw: 'unentschieden', vs: 'gegen', play: (n) => `▶ Gegen ${n} spielen`, old: 'Aus einer älteren Spielversion', today: 'Heute', yesterday: 'Gestern', min: (m) => `${m} ${m === 1 ? 'Minute' : 'Minuten'}`,
    priv: 'Datenschutz:', privText: 'Wir speichern deine Partien: deinen Namen, deine Karten, was du wann geschickt hast und wer gewonnen hat. Das sehen nur Angemeldete. Höchstens 90 Tage und höchstens 30 Partien je Konto.', more: 'Mehr lesen', less: 'Weniger',
    hide: 'Meine Partien nicht zeigen', del: 'Meine Partien löschen', sure: 'Endgültig löschen?', yes: 'Ja, löschen', no: 'Abbrechen', gone: (n) => `${n} ${n === 1 ? 'Partie' : 'Partien'} gelöscht.`, fail: 'Das hat nicht geklappt.' },
  en: { title: 'Play against a ghost', back: '✕ Back', wait: 'Loading …', err: 'Could not be loaded.', signed: 'Sign in to play against ghosts.',
    intro: 'A ghost replays an old match: it sends what was sent back then and does not react to you. You take the other side with its cards. Does not count for the leaderboard.',
    none: 'No saved matches yet.', nope: 'This match can no longer be played.', won: 'won', lost: 'lost', draw: 'draw', vs: 'vs', play: (n) => `▶ Play against ${n}`, old: 'From an older game version', today: 'Today', yesterday: 'Yesterday', min: (m) => `${m} ${m === 1 ? 'minute' : 'minutes'}`,
    priv: 'Privacy:', privText: 'We save your matches: your name, your cards, what you sent when and who won. Only signed-in players see this. At most 90 days and at most 30 matches per account.', more: 'Read more', less: 'Show less',
    hide: 'Do not show my matches', del: 'Delete my matches', sure: 'Delete for good?', yes: 'Yes, delete', no: 'Cancel', gone: (n) => `${n} ${n === 1 ? 'match' : 'matches'} deleted.`, fail: 'That did not work.' },
};

/** "Today", "Yesterday", the weekday within a week, else the date. */
export function dayLabel(at, l, now = Date.now()) {
  const day = (x) => { const d = new Date(x); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000; }, ago = day(now) - day(at);
  if (ago <= 0) return W[l].today;
  if (ago === 1) return W[l].yesterday;
  return new Date(at).toLocaleDateString(l, ago < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'numeric' });
}

/** One saved match; `play`: with the two buttons; `current`: { rules } of this page - matches of other rules cannot be replayed. */
export function rowHtml(g, l, { play = false, current = null, now = Date.now() } = {}) {
  const t = W[l], old = !!current && g.rules !== current.rules;
  const side = (seat) => {
    const name = g.names[seat] === 'Gast' && l === 'en' ? 'Guest' : g.names[seat], result = g.winner === null ? t.draw : g.winner === seat ? t.won : t.lost;
    return `<div class="tm-side" data-seat="${seat}"><p><b>${esc(name)}</b> <span class="tm-tag${g.winner === seat ? ' tm-on' : ''}">${result}</span></p><div class="tm-cards"></div>`
      + (play ? `<button type="button" class="tm-b" data-play="${seat}"${old ? ` disabled title="${t.old}"` : ''}>${esc(t.play(name))}</button>` : '') + '</div>';
  };
  return `<li class="tm-game" data-id="${esc(g.id)}"><div class="tm-when">${esc(dayLabel(g.at, l, now))}<br>${t.min(Math.max(1, Math.round(g.dur / 60)))}</div>${side(0)}<i>${t.vs}</i>${side(1)}</li>`;
}

const thumbs = (deck) => (deck ?? []).map((k) => { const p = draftPic(k); return `<i class="${p.cls}" title="${esc(tugName(k, document.documentElement.lang === 'en' ? 'en' : 'de'))}" style="background-image:url(${p.url})${p.cls ? ',url(/img/tug/bg.webp)' : ''}"></i>`; }).join('');

export async function openGhosts({ lang, onPlay } = {}) {
  const l = lang === 'de' ? 'de' : 'en', t = W[l];
  let seen = null;
  const page = openPage(t.title, t.back, () => seen?.disconnect());
  page.el.classList.add('tm-ghosts');
  page.body.textContent = t.wait;
  const signedOut = () => { page.body.innerHTML = `<p class="tm-empty">${t.signed}</p>`; };
  let me, hidden, games;
  try {
    me = await loadMe(true);
    if (!me.user) return signedOut();
    [{ hidden }, { games }] = await Promise.all([api('/api/tug/optout'), api('/api/tug/games')]);
  } catch (e) { if (e.status === 401) return signedOut(); page.body.innerHTML = `<p class="tm-empty">${t.err}</p>`; return; }

  page.body.innerHTML = `<p class="tm-intro">${t.intro}</p><ul class="tm-games"></ul>`
    + `<section class="tm-privacy"><p><b>${t.priv}</b> ${t.privText} <button type="button" class="tm-link" data-more aria-expanded="false">${t.more}</button></p><div class="tm-long" hidden>${PRIVACY[l]}</div>`
    + `<div class="tm-actions"><button type="button" class="tm-switch" role="switch" data-hide><i></i>${t.hide}</button><button type="button" class="tm-b" data-del>${t.del}</button>`
    + `<span class="tm-ask" hidden><b>${t.sure}</b><button type="button" class="tm-b tm-danger" data-yes>${t.yes}</button><button type="button" class="tm-b" data-no>${t.no}</button></span><span class="tm-msg" role="status"></span></div></section>`;
  const $ = (s) => page.body.querySelector(s), list = $('.tm-games'), msg = $('.tm-msg');
  const version = { rules: TUG.v2?.rules ?? 0 };
  // the cards of a match come with the match itself: fetched when its row is scrolled into view
  seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      api(`/api/tug/game?id=${encodeURIComponent(e.target.dataset.id)}`).then((g) => e.target.querySelectorAll('.tm-cards').forEach((box, seat) => { box.innerHTML = thumbs(g.loadouts?.[seat]); }), () => {});
    }
  }, { root: page.el, rootMargin: '200px' });
  const paint = () => {
    seen.disconnect();
    list.innerHTML = games.length ? games.map((g) => rowHtml(g, l, { play: !!onPlay, current: version })).join('') : `<li class="tm-empty">${t.none}</li>`;
    list.querySelectorAll('.tm-game').forEach((row) => seen.observe(row));
  };
  paint();
  const toggle = $('[data-hide]'), mark = () => toggle.setAttribute('aria-checked', String(hidden));
  mark();
  const ask = (on) => { $('.tm-ask').hidden = !on; $('[data-del]').hidden = on; $(on ? '[data-no]' : '[data-del]').focus(); };
  page.body.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.play !== undefined) {
      b.disabled = true;
      if (await onPlay(b.closest('.tm-game').dataset.id, Number(b.dataset.play)) === false) { msg.textContent = t.nope; b.disabled = false; } else page.close();
    }
    else if (b.hasAttribute('data-more')) { const long = $('.tm-long'); long.hidden = !long.hidden; b.textContent = long.hidden ? t.more : t.less; b.setAttribute('aria-expanded', String(!long.hidden)); }
    else if (b.hasAttribute('data-del')) { msg.textContent = ''; ask(true); }
    else if (b.hasAttribute('data-no')) ask(false);
    else try {
      if (b.hasAttribute('data-hide')) { await api('/api/tug/optout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hidden: !hidden }) }); hidden = !hidden; mark(); msg.textContent = ''; }
      else if (b.hasAttribute('data-yes')) { b.disabled = true; const { deleted } = await api('/api/tug/games', { method: 'DELETE' }); ({ games } = await api('/api/tug/games')); paint(); ask(false); msg.textContent = t.gone(deleted); b.disabled = false; }
    } catch (err) { b.disabled = false; msg.textContent = t.fail; }
  });
}
