// leaderboard.js - Rangliste (Kampfkraft) im Hauptmenue. Daten: /api/leaderboard (src/stats.ts leaderboard()). Rechnung: rank.js.
import { RANK, shownRating } from './rank.js';
const TXT = {
  de: { title: 'Rangliste', close: 'Schließen', loading: 'Lade …', fail: 'Die Rangliste konnte nicht geladen werden.', place: 'Platz', player: 'Spieler', power: 'Kampfkraft', wl: 'Siege : Niederlagen', games: 'Spiele', empty: 'Noch niemand in der Rangliste.',
    me: 'Du', placing: (n, t) => `Platzierung: noch ${n} von ${t} Ranked-Spielen, dann stehst du in der Rangliste.`, you: (r, p, g) => `Deine Kampfkraft: ${r} · Platz ${p} · ${g} Ranked-Spiele`,
    rules: `Nur Ranked-Spiele Mensch gegen Mensch zählen, mit Discord-Anmeldung. Einladungslink, Bot und Tutorial sind immer Unranked. Dasselbe Paar: kein Tageslimit, aber jedes weitere Ranked-Spiel innerhalb von 24 Stunden zählt nur halb so viel wie das vorige. Pro Sieg gibt es anfangs viele Punkte, mit jedem Spiel weniger.`, total: (n) => `${n} in der Rangliste` },
  en: { title: 'Leaderboard', close: 'Close', loading: 'Loading …', fail: 'The leaderboard could not be loaded.', place: 'Place', player: 'Player', power: 'Combat power', wl: 'Wins : losses', games: 'Matches', empty: 'Nobody on the leaderboard yet.',
    me: 'You', placing: (n, t) => `Placement: ${n} of ${t} ranked matches still to play, then you are on the leaderboard.`, you: (r, p, g) => `Your combat power: ${r} · place ${p} · ${g} ranked matches`,
    rules: `Only ranked matches, human against human, signed in with Discord count. Invite link, bot and tutorial are always unranked. The same pair: no daily limit, but every further ranked match within 24 hours counts half as much as the one before. A win gives many points at first, fewer with every match.`, total: (n) => `${n} on the leaderboard` },
};
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let page = null;
export function closeBoard() { if (page) { page.remove(); page = null; } }
/** Opens the leaderboard over the menu. */
export async function openBoard(lang) {
  closeBoard();
  const t = TXT[lang === 'de' ? 'de' : 'en'];
  page = document.createElement('div');
  page.id = 'lbPage';
  page.className = 'sv-over';
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.innerHTML = `<div class="sv-wrap"><header><button type="button" class="sv-x" id="lbClose">✕ ${esc(t.close)}</button><h1>${esc(t.title)}</h1></header><p class="lb-rules" role="note">${esc(t.rules)}</p><div class="sv-body" id="lbBody"><p class="sv-none">${esc(t.loading)}</p></div></div>`;
  document.body.appendChild(page);
  page.querySelector('#lbClose').onclick = closeBoard;
  page.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBoard(); });
  page.querySelector('#lbClose').focus();
  const body = page.querySelector('#lbBody');
  try {
    const r = await fetch('/api/leaderboard', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    if (!page) return;
    const me = d.me;
    const mine = !me ? '' : me.place == null ? `<p class="lb-me">${esc(t.placing(me.need, RANK.placement))}</p>` : `<p class="lb-me">${esc(t.you(shownRating(me.rating), me.place, me.games))}</p>`;
    const rows = d.rows.map((x) => `<tr class="${x.uid === d.uid ? 'lb-self' : ''}"><td>${x.place}</td><td>${x.avatar ? `<img src="${esc(x.avatar)}" alt="" width="20" height="20"> ` : ''}${esc(x.name)}${x.uid === d.uid ? ` <small>(${esc(t.me)})</small>` : ''}</td><td><b>${shownRating(x.rating)}</b></td><td>${x.wins} : ${x.losses}</td><td>${x.games}</td></tr>`).join('');
    body.innerHTML = mine + (rows
      ? `<div class="sv-scroll"><table class="sv-t lb-t"><thead><tr><th>${esc(t.place)}</th><th>${esc(t.player)}</th><th>${esc(t.power)}</th><th>${esc(t.wl)}</th><th>${esc(t.games)}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="lb-n">${esc(t.total(d.total))}</p>`
      : `<p class="sv-none">${esc(t.empty)}</p>`);
  } catch (e) {
    if (page) body.innerHTML = `<p class="sv-none">${esc(t.fail)}</p>`;
  }
}
