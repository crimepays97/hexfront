// tally.js - the count at the end of a match: on the field, first the winner's living units, then the loser's. Every unit lights up,
// shows its tier points times the factor of the third it reached (strength() in rt.js) and goes into the running total.
// A canvas over the field (the camera may still be moved), a panel with the totals, a button to skip.
import { RT, SCORE, front, strength } from './rt.js';

const TXT = {
  de: { title: 'Kampfkraft', winner: 'Sieger', loser: 'Verlierer', front: 'Vorderste Einheit', through: 'Durchbruch', bonus: 'Siegbonus', skip: 'Überspringen' },
  en: { title: 'Combat strength', winner: 'Winner', loser: 'Loser', front: 'Front line', through: 'Breakthrough', bonus: 'Victory bonus', skip: 'Skip' },
};
const INTRO = 1.1, COUNT = 5, HOLD = 1.2, FINAL = 2.6; // seconds

/** o: { b, lang, names: [a, b], colors: [a, b], project(x, y, z) -> [sx, sy], flash(x, y, colour, big), sound(kind, k), onDone() }. */
export function runTally(o) {
  const b = o.b, t = TXT[o.lang] || TXT.en, num = (v) => v.toLocaleString(o.lang === 'de' ? 'de' : 'en');
  const s = strength(b), lead = front(b), winner = b.winner ?? 0;
  const order = [winner, 1 - winner];
  const teams = order.map((team) => {
    const units = [...s.units[team]].sort((x, y) => x.d - y.d); // from the own end forwards: the best come last
    return { team, units, step: Math.min(0.4, COUNT / Math.max(1, units.length)), done: 0, sum: 0, bonus: s.bonus[team], paid: false };
  });

  const cv = document.createElement('canvas'), box = document.createElement('div');
  cv.id = 'tallyCv'; box.id = 'tally';
  cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:45;pointer-events:none';
  box.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:46;min-width:340px;padding:10px 18px 12px;text-align:center;background:rgba(6,14,22,.92);border:1px solid #4fc3dd;color:#dff6ff;font:15px/1.4 ShareTechMono,ui-monospace,monospace';
  const side = (i) => `<div style="flex:1"><div style="color:${o.colors[teams[i].team]};font-weight:700">${i ? t.loser : t.winner}</div><div data-nm="${i}" style="font-size:12px;opacity:.8"></div><b data-sum="${i}" style="display:block;font-size:42px;line-height:1.15">0</b></div>`;
  box.innerHTML = `<div style="letter-spacing:.2em">${t.title.toUpperCase()}</div><div style="display:flex;gap:28px;margin:6px 0">${side(0)}${side(1)}</div><button type="button" style="font:inherit;color:inherit;background:transparent;border:1px solid #4fc3dd;padding:3px 14px;cursor:pointer">${t.skip}</button>`;
  teams.forEach((tm, i) => { box.querySelector(`[data-nm="${i}"]`).textContent = o.names[tm.team]; });
  document.body.append(cv, box);
  const g = cv.getContext('2d');

  let clock = 0, last = null, raf = 0, over = false, phase = 0, finalPlayed = false;
  const BONUS = 1.4; // seconds for the victory bonus after the last unit
  const span = (tm) => INTRO + tm.step * tm.units.length + HOLD + (tm.bonus ? BONUS : 0);
  const rings = [];

  function stop() {
    if (over) return;
    over = true; cancelAnimationFrame(raf); cv.remove(); box.remove(); removeEventListener('keydown', key, true);
  }
  function finish() { if (over) return; stop(); o.onDone(); }
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
  addEventListener('keydown', key, true);
  box.querySelector('button').onclick = finish;

  function line(x, colour, width, dash) {
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const p = o.project(x, (RT.h * i) / 24, 2); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  }
  function text(str, x, y, size, colour) {
    g.font = `700 ${size}px ShareTechMono, ui-monospace, monospace`; g.textAlign = 'center';
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(str, x, y); g.fillStyle = colour; g.fillText(str, x, y);
  }
  /** The thirds as that team sees them, its foremost unit as a line. */
  function field(tm) {
    const x = (d) => (tm.team === 0 ? d : RT.w - d), colour = o.colors[tm.team];
    for (const d of [RT.w / 3, (RT.w * 2) / 3]) line(x(d), 'rgba(255,255,255,.75)', 2, [10, 8]);
    SCORE.thirds.forEach((f, i) => { const p = o.project(x((RT.w * (i + 0.5)) / 3), 0, 2); text(`×${num(f)}`, p[0], p[1] - 8, 30, i === 2 ? '#ffd45a' : '#fff'); });
    if (lead[tm.team] > 0) {
      line(x(lead[tm.team]), colour, 4, []);
      const p = o.project(x(lead[tm.team]), RT.h, 2);
      text(`${t.front} · ${Math.round((100 * Math.min(1, lead[tm.team] / (RT.w - RT.zone))))} %`, p[0], p[1] + 22, 16, '#fff');
    }
  }
  function count(tm, i, now) {
    const u = tm.units[tm.done++];
    tm.sum += u.val;
    box.querySelector(`[data-sum="${i}"]`).textContent = num(tm.sum);
    rings.push({ u, at: now, colour: o.colors[tm.team], i });
    o.flash(u.x, u.y, u.through ? '#ffd45a' : o.colors[tm.team], u.through);
    o.sound(u.through ? 'through' : 'count', tm.done / tm.units.length);
  }

  function frame(ms) {
    if (over) return;
    const dt = last === null ? 0 : Math.min(0.1, (ms - last) / 1000);
    last = ms; clock += dt;
    const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    let start = 0;
    for (let i = 0; i < phase; i++) start += span(teams[i]);
    if (phase < teams.length) {
      const tm = teams[phase], at = clock - start;
      field(tm);
      while (tm.done < tm.units.length && at >= INTRO + tm.done * tm.step) count(tm, phase, clock);
      const due = INTRO + tm.step * tm.units.length + 0.4;
      if (tm.bonus && at >= due) {
        if (!tm.paid) { tm.paid = true; tm.sum += tm.bonus; box.querySelector(`[data-sum="${phase}"]`).textContent = num(tm.sum); o.sound('total', 1); }
        text(`${t.bonus.toUpperCase()} +${num(tm.bonus)}`, w / 2, h * 0.58, 40, '#ffd45a');
      }
      if (at >= span(tm)) phase++;
    } else {
      if (!finalPlayed) { finalPlayed = true; o.sound('total', 1); box.querySelectorAll('[data-sum]').forEach((e) => { e.style.textShadow = '0 0 18px #ffd45a'; }); }
      if (clock - start >= FINAL) return finish();
    }
    for (const r of rings) { // a pillar of light and a ring round every counted unit, its value above it
      const age = clock - r.at, p = o.project(r.u.x, r.u.y, r.u.air ? 90 : 0), big = r.u.through ? 2.2 : 1;
      const k = Math.min(1, age / 0.45);
      if (age < 0.7) {
        const gr = g.createLinearGradient(0, p[1] - 130 * big, 0, p[1]);
        gr.addColorStop(0, 'rgba(255,240,190,0)'); gr.addColorStop(1, `rgba(255,240,190,${0.75 * (1 - age / 0.7)})`);
        g.fillStyle = gr; g.fillRect(p[0] - 7 * big, p[1] - 130 * big, 14 * big, 130 * big);
      }
      g.beginPath(); g.ellipse(p[0], p[1], (14 + 16 * (1 - k)) * big, (7 + 8 * (1 - k)) * big, 0, 0, 6.2832);
      g.strokeStyle = r.colour; g.lineWidth = 2.5; g.stroke();
      if (r.i === phase || age < 1) text(`${r.u.pts}×${num(r.u.f)}`, p[0], p[1] - 24 * big - 10 * k, r.u.through ? 30 : 15, r.u.f > 1 ? '#ffd45a' : '#fff');
      if (r.u.through && r.i === phase) text(t.through.toUpperCase(), p[0], p[1] - 96, 24, '#ffd45a');
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop };
}
