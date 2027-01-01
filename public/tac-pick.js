// tac-pick.js - Taktik-Wahl nach der Fraktionswahl (Server-Phase "tac"): die Schläge dieser Fraktion, zwei davon gelten im ganzen Spiel, 15 s Zeit.
// Wer bis dahin nicht bestätigt hat, bekommt vom Server zwei zufällige; dann beginnt das Spiel.
import { TACTICS, RT } from './rt.js';
import { cardName, priceIn, CARD_ICON, tacOpen } from './rt-cards.js';
import { isTacNew, TAC_NEW } from './tac-new.js';
import { tacNewText } from './tac-new-text.js';
import { icon } from './tablet-icons.js';

export const TAC_SECONDS = 15;
const TAC_LOW = 5; // the last seconds without a choice
const T = {
  de: { head: 'Wähle zwei Taktikschläge', sub: 'Nur diese beiden stehen dir im ganzen Spiel zur Verfügung.', ok: 'Bestätigen', left: (n) => `Noch ${n} wählen`, wait: 'Gewählt. Warte auf den Gegner …', rnd: 'Ohne Bestätigung entscheidet das Los.', price: 'Preis', cool: 'Abklingzeit', once: 'Einsätze je Spiel', s: 's' },
  en: { head: 'Choose two tactical strikes', sub: 'Only these two are available to you for the whole match.', ok: 'Confirm', left: (n) => `Choose ${n} more`, wait: 'Chosen. Waiting for the opponent …', rnd: 'Without a confirmation, lots are drawn.', price: 'Price', cool: 'Cooldown', once: 'Uses per match', s: 's' },
};
const DESC = {
  de: { strike: 'Jet wirft eine schwere Bombe: 300 Schaden für alles im angeklickten Kreis. Im Classic markierst du zwei Ziele, zwei Jets kommen kurz nacheinander.', emp: 'Störimpuls im Kreis: alle Einheiten 15 s lang 75 % langsamer, Javelins feuern nicht.', gunship: 'Du steuerst 30 s lang ein Kampfflugzeug und siehst das ganze Feld von oben.', nuke: 'Zerstört nach 5 s alles im großen Radius, auch Eigenes; die Druckwelle reißt weithin Häuser ein. Nur einmal je Spiel.' },
  en: { strike: 'A jet drops one heavy bomb: 300 damage to everything in the clicked circle. In Classic you mark two targets, two jets come in quick succession.', emp: 'Pulse in a circle: every unit 75 % slower for 15 s, Javelins cannot fire.', gunship: 'You steer a gunship for 30 s and see the whole field from above.', nuke: 'After 5 s it destroys everything in a wide radius, your own units too; the blast wave brings down houses far around. Only once per match.' },
};
/** What a strike does, in one or two sentences (also for the units overview and the duel simulator). */
export const tacText = (key, lang) => DESC[lang === 'de' ? 'de' : 'en'][key] ?? tacNewText(key, lang);
const COOL = { strike: RT.strikeCool, emp: RT.empCool, gunship: RT.gunCool }, coolTicks = (k) => COOL[k] ?? (isTacNew(k) ? TAC_NEW[k].cool * 60 : 0);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n, lang) => Math.round(n).toLocaleString(lang === 'de' ? 'de' : 'en');
let el = null, timer = 0, last = null, sel = [], list = TACTICS; // list: the strikes this faction can choose from

function close() { if (el) el.remove(); el = null; clearInterval(timer); timer = 0; last = null; sel = []; }

/** o: { show, lang, alt (the new Classic: its own prices), endAt (local ms), chosen: [key,key] | null, onPick([key,key]) } */
export function tacUpdate(o) {
  if (!o.show) { close(); return; }
  last = o;
  const lang = o.lang === 'en' ? 'en' : 'de', x = T[lang];
  if (!el) {
    list = TACTICS.filter((k) => tacOpen(k, o.faction));
    if (navigator.webdriver && !/[?&]pick\b/.test(location.search)) { if (!o.chosen) o.onPick(TACTICS.slice(0, 2)); return; } // automated browsers choose at once
    el = document.createElement('div');
    el.id = 'tacpick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', x.head);
    const cards = list.map((k, i) => `<button type="button" class="tp-c" role="checkbox" data-tac="${k}" aria-checked="false"><span class="tp-i">${icon(CARD_ICON[k], { size: 72 })}</span><span class="tp-n">${esc(cardName(k, lang))}</span><span class="tp-d">${esc(tacText(k, lang))}</span><span class="tp-m"><span>${x.price} <b>${fmt(priceIn(k, o.alt), lang)} $</b></span>${coolTicks(k) ? `<span>${x.cool} <b>${Math.round(coolTicks(k) / 60)} ${x.s}</b></span>` : `<span>${x.once} <b>1</b></span>`}</span><kbd>${i + 1}</kbd></button>`).join('');
    el.innerHTML = `<div class="tp-top"><div class="tp-h"><b>${x.head}</b><span>${x.sub}</span></div><div class="tp-bar"><i></i></div><div class="tp-s">${TAC_SECONDS}</div></div><div class="tp-row" style="--n:${list.length}" role="group" aria-label="${x.head}">${cards}</div><button type="button" class="tp-ok" disabled></button><div class="tp-w"></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (last.chosen) return;
      const c = e.target.closest('[data-tac]'); if (c) { toggle(c.dataset.tac); return; }
      if (e.target.closest('.tp-ok') && sel.length === 2) last.onPick([...sel]);
    });
    let sec = 0;
    const tick = () => {
      const left = Math.max(0, (last.endAt - Date.now()) / 1000), s = Math.ceil(left);
      if (s !== sec) { sec = s; if (s > 0 && s <= TAC_LOW && !last.chosen) last.onLow?.(); } // the clock ticks as the number jumps
      el.querySelector('.tp-s').textContent = Math.ceil(left) + ' ' + T[lang].s;
      el.querySelector('.tp-bar i').style.transform = `scaleX(${Math.min(1, left / TAC_SECONDS)})`;
    };
    timer = setInterval(tick, 100); tick();
    addEventListener('keydown', onKey);
    paint();
  }
  paint();
}
function toggle(k) { sel = sel.includes(k) ? sel.filter((v) => v !== k) : sel.length < 2 ? [...sel, k] : [sel[1], k]; paint(); }
function paint() {
  if (!el) return;
  const lang = last.lang === 'en' ? 'en' : 'de', x = T[lang], shown = last.chosen || sel;
  el.querySelectorAll('[data-tac]').forEach((b) => { b.setAttribute('aria-checked', String(shown.includes(b.dataset.tac))); b.disabled = !!last.chosen; });
  const ok = el.querySelector('.tp-ok');
  ok.textContent = last.chosen ? '✓' : sel.length === 2 ? x.ok : x.left(2 - sel.length);
  ok.disabled = !!last.chosen || sel.length !== 2;
  el.querySelector('.tp-w').textContent = last.chosen ? x.wait : x.rnd;
}
function onKey(e) {
  if (!el) { removeEventListener('keydown', onKey); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || last.chosen) return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < list.length) { e.preventDefault(); e.stopPropagation(); toggle(list[i]); }
  else if (e.key === 'Enter' && sel.length === 2) { e.preventDefault(); last.onPick([...sel]); }
}
