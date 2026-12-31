// tug-reel.js - what the screens of "Tauziehen" share for the feeling of luck: the rolling reel (card draft, bonus draw), the plus and minus marks of a card
// and the reading of the combo, bonus and strike state of a match. No rules here: it only shows what the match holds.
import { statIcon } from './stat-icons.js';
import { COMBO } from './tug-gear.js';
import { tugCheck } from './tug.js';

/** No movement wanted (setting of the system). */
export const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

/** Rolls a strip of items over the box `host` and stops at the first one after `ms`. items: markup of <s> elements, the result first. */
export function reel(host, items, ms) {
  const strip = document.createElement('u'); strip.className = 'tgr-strip';
  strip.style.animationDuration = `${ms}ms`;
  strip.style.setProperty('--from', `-${(items.length - 1) * 100}%`);
  strip.innerHTML = items.join('');
  host.append(strip);
  return () => strip.remove();
}

/** The marks of a card (tugLoadout): [{ icon: a key of stat-icons.js, label: { de, en }, plus }] as chips. small: without the word. aria: the words as aria-label, no browser bubble (card draft). */
export const gearHtml = (list, cls, small, lang, aria) => (list?.length ? `<u class="${cls}">${list.map((g) => `<s class="${g.plus ? 'tg-plus' : 'tg-minus'}" ${aria ? `role="img" aria-label="${g.plus ? '+' : '−'} ${g.label[lang]}"` : `title="${g.label[lang]}"`}><var>${statIcon(g.icon)}</var>${small ? '' : `<small>${g.label[lang]}</small>`}</s>`).join('')}</u>` : '');

/** The combo of a side as it is shown, or null. c = b.tug.combo[team] = { n, level, until, last }: the run (n) counts while the next kill can still follow,
 *  the speed bonus (level) holds until the tick `until`. n = 0: the run is over, only the bonus runs on. left: share of the time of what is shown. */
export function comboView(c, tick) {
  if (!c) return null;
  const run = c.n >= 2 && tick - c.last <= COMBO.window, on = c.level > 0 && tick < c.until;
  if (!run && !on) return null;
  const level = on ? Math.min(3, c.level) : 0, share = run ? (c.last + COMBO.window - tick) / COMBO.window : (c.until - tick) / COMBO.ticks;
  return { n: run ? c.n : 0, level, pct: Math.round((COMBO.speed[level] - 1) * 100), left: Math.round(Math.max(0, Math.min(1, share)) * 50) / 50 };
}

/** A strike button: why it cannot be called (tugCheck), and whether the drawn extra strike makes it free. */
export function strikeView(b, team, key) {
  const why = tugCheck(b, team, { type: 'blast', key, x: 0, y: 0 }), free = (b.tug.boon?.[team].free ?? 0) > 0;
  return { why, free, wait: free ? 0 : Math.max(0, Math.ceil(((b.tug.blastAt[team][key] ?? 0) - b.tick) / 60)) };
}

/** Follows b.tug.bonus = { nextAt, last: [key0, key1] }: { count } seconds before a draw (10 and less), drawn = the keys of a draw that just happened.
 *  memo is kept by the caller; the first look only notes the time, so loading in the middle of a match shows no old draw. */
export function bonusStep(memo, bonus, tick) {
  if (!bonus) return { count: 0, drawn: null };
  const prev = memo.nextAt;
  memo.nextAt = bonus.nextAt;
  const drawn = prev !== undefined && bonus.nextAt !== prev && tick >= prev && tick - prev < 300 ? bonus.last ?? null : null;
  const secs = Math.ceil((bonus.nextAt - tick) / 60);
  return { count: secs > 0 && secs <= 10 ? secs : 0, drawn };
}
