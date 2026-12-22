// tac-pick.js - Taktik-Wahl nach der Fraktionswahl (Server-Phase "tac"): vier Schläge, zwei davon gelten im ganzen Spiel, 15 s Zeit.
// Wer bis dahin nicht bestätigt hat, bekommt vom Server zwei zufällige; dann beginnt das Spiel.
import { TACTICS, RT } from './rt.js';
import { cardName, cardPrice, CARD_ICON, tacOpen } from './rt-cards.js';
import { icon } from './tablet-icons.js';

export const TAC_SECONDS = 15;
const T = {
  de: { head: 'Wähle zwei Taktikschläge', sub: 'Nur diese beiden stehen dir im ganzen Spiel zur Verfügung.', ok: 'Bestätigen', left: (n) => `Noch ${n} wählen`, wait: 'Gewählt. Warte auf den Gegner …', rnd: 'Ohne Bestätigung entscheidet das Los.', price: 'Preis', cool: 'Abklingzeit', silo: 'Raketensilo', s: 's' },
  en: { head: 'Choose two tactical strikes', sub: 'Only these two are available to you for the whole match.', ok: 'Confirm', left: (n) => `Choose ${n} more`, wait: 'Chosen. Waiting for the opponent …', rnd: 'Without a confirmation, lots are drawn.', price: 'Price', cool: 'Cooldown', silo: 'Missile silo', s: 's' },
};
const DESC = {
  de: { strike: 'Jet wirft 40 Bomben auf das angeklickte Gebiet. Verheerend gegen Ungepanzertes.', emp: 'Störimpuls im Kreis: alle Einheiten 15 s lang 75 % langsamer, Javelins feuern nicht.', gunship: 'Du steuerst 30 s lang ein Kampfflugzeug und siehst das ganze Feld ohne Nebel.', nuke: 'Zerstört nach 5 s alles im großen Radius, auch Eigenes; die Druckwelle reißt weithin Häuser ein. Braucht ein Raketensilo, einmal je Spiel.' },
  en: { strike: 'A jet drops 40 bombs on the clicked area. Devastating against anything unarmored.', emp: 'Pulse in a circle: every unit 75 % slower for 15 s, Javelins cannot fire.', gunship: 'You steer a gunship for 30 s and see the whole field without fog.', nuke: 'After 5 s it destroys everything in a wide radius, your own units too; the blast wave brings down houses far around. Needs a missile silo, once per match.' },
};
/** What a strike does, in one or two sentences (also for the units overview and the duel simulator). */
export const tacText = (key, lang) => DESC[lang === 'de' ? 'de' : 'en'][key];
const COOL = { strike: RT.strikeCool, emp: RT.empCool, gunship: RT.gunCool };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n, lang) => Math.round(n).toLocaleString(lang === 'de' ? 'de' : 'en');
let el = null, timer = 0, last = null, sel = [], list = TACTICS; // list: the strikes this faction can choose from

function close() { if (el) el.remove(); el = null; clearInterval(timer); timer = 0; last = null; sel = []; }

/** o: { show, lang, endAt (local ms), chosen: [key,key] | null, onPick([key,key]) } */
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
    const cards = list.map((k, i) => `<button type="button" class="tp-c" role="checkbox" data-tac="${k}" aria-checked="false"><span class="tp-i">${icon(CARD_ICON[k], { size: 72 })}</span><span class="tp-n">${esc(cardName(k, lang))}</span><span class="tp-d">${esc(DESC[lang][k])}</span><span class="tp-m"><span>${x.price} <b>${fmt(cardPrice(k), lang)} $</b></span>${COOL[k] ? `<span>${x.cool} <b>${Math.round(COOL[k] / 60)} ${x.s}</b></span>` : `<span>${x.silo} <b>${fmt(RT.buildCost.silo, lang)} $</b></span>`}</span><kbd>${i + 1}</kbd></button>`).join('');
    el.innerHTML = `<div class="tp-top"><div class="tp-h"><b>${x.head}</b><span>${x.sub}</span></div><div class="tp-bar"><i></i></div><div class="tp-s">${TAC_SECONDS}</div></div><div class="tp-row" style="--n:${list.length}" role="group" aria-label="${x.head}">${cards}</div><button type="button" class="tp-ok" disabled></button><div class="tp-w"></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (last.chosen) return;
      const c = e.target.closest('[data-tac]'); if (c) { toggle(c.dataset.tac); return; }
      if (e.target.closest('.tp-ok') && sel.length === 2) last.onPick([...sel]);
    });
    const tick = () => {
      const left = Math.max(0, (last.endAt - Date.now()) / 1000);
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
