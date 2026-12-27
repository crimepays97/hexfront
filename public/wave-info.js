// wave-info.js - what the info window shows in the new "Classic" while the mouse is over the symbol of a wave (Bene 27.12.2026): every kind of unit in it with its picture, how many still live, and what the wave has done.
// Same kind of sheet as match-info.js. The record of a wave (b.waves, rt.js squadsOut and foldStat): u = men per card at the start, h = through to the enemy's end per card, k and d = kills and damage of those who have left the match.
import { own } from './estate.js';
import { cardName } from './rt-cards.js';
import { ORDER } from './squad.js';
import { sceneUrl } from './hotbar.js';
import { statIcon } from './stat-icons.js';
import { stratName } from './tactic-bar.js';

const T = {
  de: { wave: 'Welle', live: 'Am Leben', lost: 'Gefallen', home: 'Durchgebrochen', kills: 'Abschüsse', dmg: 'Schaden', strat: 'Strategie', mixed: 'gemischt', none: 'keine' },
  en: { wave: 'Wave', live: 'Alive', lost: 'Fallen', home: 'Broke through', kills: 'Kills', dmg: 'Damage', strat: 'Strategy', mixed: 'mixed', none: 'none' },
};
/** The state of wave t of player p: { cards: [{ key, all, live, home, lost, hp (0..1 of all that came out) }], all, live, home, lost, kills, dmg }, or null. */
export function waveState(b, p, t) {
  const w = b.waves?.[p]?.find((x) => x.t === t); if (!w?.u) return null;
  const c = {}; let kills = w.k ?? 0, dmg = w.d ?? 0;
  for (const key of Object.keys(w.u)) c[key] = { key, all: w.u[key], live: 0, home: w.h?.[key] ?? 0, lost: 0, hp: 0 };
  for (const u of [...b.units, ...(b.tun ?? []).map((m) => m.u)]) { // men in a tunnel stand in b.tun
    if (u.wv !== t || own(u) !== p || !c[u.card]) continue;
    const s = b.stat[u.id]; if (s) { kills += s.kills; dmg += s.dmg; }
    if (u.dead) continue;
    if (u.home) c[u.card].home++; else { c[u.card].live++; c[u.card].hp += Math.max(0, u.hp / u.mh); }
  }
  const cards = Object.values(c).sort((x, y) => ORDER.indexOf(x.key) - ORDER.indexOf(y.key)), sum = (k) => cards.reduce((n, x) => n + x[k], 0);
  for (const x of cards) { x.hp /= x.all; x.lost = Math.max(0, x.all - x.live - x.home); }
  return { cards, all: sum('all'), live: sum('live'), home: sum('home'), lost: sum('lost'), kills, dmg: Math.round(dmg) };
}
export function waveInfo(b, p, wave, lang) {
  const s = waveState(b, p, wave.t); if (!s) return null;
  const l = lang === 'de' ? 'de' : 'en', t = T[l], num = (v) => v.toLocaleString(l === 'de' ? 'de-DE' : 'en-US'), row = (ic, k, v, c = '') => `<div class="ct-row${c}"><span>${ic ? statIcon(ic) : ''}${k}</span><b>${v}</b></div>`;
  const tile = (x) => `<div class="wi-u${x.live ? '' : ' wi-out'}" aria-label="${cardName(x.key, l)}"><i style="background-image:url(${sceneUrl(x.key, b.factions?.[p])})"></i><b>${x.live}<s>/${x.all}</s></b><u><em style="width:${Math.round(x.hp * 100)}%;background:hsl(${Math.round(x.hp * 110)} 70% 46%)"></em></u></div>`;
  return { card: 'wave' + wave.t, title: `${t.wave} ${wave.num}`, lang, sheet: `<div class="wi-g${s.cards.length > 4 ? ' wi-many' : ''}">${s.cards.map(tile).join('')}</div>` + row('hp', t.live, `${s.live} / ${s.all}`) + row('', t.lost, num(s.lost), s.lost ? ' wi-bad' : '') + (s.home ? row('', t.home, num(s.home), ' wi-good') : '') +
    row('kills', t.kills, num(s.kills)) + row('dmg', t.dmg, num(s.dmg)) + row('', t.strat, wave.mode === null ? t.mixed : wave.mode < 0 ? t.none : stratName(wave.mode, l)) };
}
