// playtest.js - the notebook of the playtests (Bene 1.1.2027). TEST SYSTEM ONLY, for good: game.js loads it only where the server allows the cheats, and the
// live server answers 404 for this file and for /api/playtest (src/index.ts). In a match F8 opens a line for a note; version, tick, map and factions come by
// themselves. After every match the sheet with the questions opens, the match itself is logged without anybody doing anything. "Playtest" in the main menu shows all.
const TAGS = [['fehler', 'Fehler'], ['unklar', 'Unklar'], ['balance', 'Balance'], ['idee', 'Idee']];
const ASK = [['plan', 'Was war deine Strategie?'], ['lead', 'Wann war es entschieden, und wodurch?'], ['strong', 'Was war zu stark?'], ['weak', 'Was war nutzlos?'], ['dull', 'Wo war es langweilig?'], ['unclear', 'Was war unklar?']];
const FAC = { aegis: 'Terra Magnum', cartel: 'La Familia', krasny: 'Krasny Vektor', freedom: 'Rebellen' };
const QUEUE = 'wf_pt_queue', ERR_MAX = 5;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fac = (k) => FAC[k] ?? k ?? '–';
export const clock = (s) => (s == null ? '–' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
const day = (ts) => new Date(ts).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const tagName = (t) => TAGS.find((x) => x[0] === t)?.[1] ?? t;

/** The entries of the server put together per match, newest first: { match, log, sheets, notes }. */
export function byMatch(items) {
  const all = new Map();
  for (const i of items) {
    if (!i.match || i.match.startsWith(':')) continue;
    const m = all.get(i.match) ?? { match: i.match, log: null, sheets: [], notes: [], ts: 0 };
    all.set(i.match, m); m.ts = Math.max(m.ts, i.ts);
    if (i.kind === 'match') m.log = i; else (i.kind === 'sheet' ? m.sheets : m.notes).push(i);
  }
  return [...all.values()].filter((m) => m.log).sort((a, b) => b.log.ts - a.log.ts);
}
/** How often each pair of factions was played against each other (Classic, two people): { 'aegis|cartel': { n, wins: { aegis: 1 } } }. */
export function plan(items) {
  const out = {};
  for (const m of byMatch(items)) {
    const l = m.log, f = l.facs ?? [];
    if (!l.duo || l.mode !== 'Classic' || !FAC[f[0]] || !FAC[f[1]]) continue;
    const p = (out[[...f].sort().join('|')] ??= { n: 0, wins: {} });
    p.n++; if (f[l.winner]) p.wins[f[l.winner]] = (p.wins[f[l.winner]] ?? 0) + 1;
  }
  return out;
}
const title = (l) => [0, 1].map((i) => `${l.names?.[i] || '–'} (${fac(l.facs?.[i])})`).join(' gegen ');
const facts = (l) => [day(l.ts), `V${l.ver}`, l.mode, l.map, `Dauer ${clock(l.secs)}`].filter(Boolean).join(' · ');
const won = (l) => (l.names?.[l.winner] ? `Sieg: ${l.names[l.winner]}` : 'ohne Sieger');
const noteLine = (n) => `V${n.ver}${n.tick != null ? ` · ${clock(n.secs)} (Tick ${n.tick})` : ''} · ${n.who}`;

/** Everything as plain text, to hand on. */
export function asText(items) {
  const out = ['# Playtest', ''];
  for (const m of byMatch(items)) {
    out.push(`## ${title(m.log)}`, `${facts(m.log)} · ${won(m.log)}`);
    for (const s of m.sheets) {
      if (s.covered) { out.push(`- ${s.who}: ausgefüllt, noch verdeckt`); continue; }
      out.push(`- ${s.who}: Spaß ${s.fun}/5, noch eine Runde: ${s.again ? 'ja' : 'nein'}`);
      for (const [k, q] of ASK) if (s[k]) out.push(`  - ${q} ${s[k]}`);
    }
    for (const n of m.notes) out.push(`- [${tagName(n.tag)}${n.done ? ', erledigt' : ''}] ${noteLine(n)}: ${n.text}`);
    out.push('');
  }
  const known = new Set(byMatch(items).map((m) => m.match)), rest = items.filter((i) => i.kind === 'note' && !known.has(i.match));
  if (rest.length) out.push('## Weitere Notizen', ...rest.map((n) => `- [${tagName(n.tag)}${n.done ? ', erledigt' : ''}] ${noteLine(n)}: ${n.text}`));
  return out.join('\n');
}

const CSS = `
.pt{position:fixed;z-index:99990;visibility:visible!important;font:14px/1.45 system-ui,sans-serif;color:#e6e9ea;letter-spacing:0;text-transform:none;text-align:left}
.pt *{box-sizing:border-box;visibility:inherit}.pt h2,.pt h3,.pt p{margin:0;font-family:inherit;letter-spacing:0;text-transform:none;color:inherit}
.pt button{font:inherit;color:#e6e9ea;background:#2a3136;border:1px solid #434d53;border-radius:4px;padding:6px 12px;min-height:34px;cursor:pointer;text-transform:none;letter-spacing:0;box-shadow:none}
.pt button:hover{background:#353e44}.pt button[aria-pressed=true],.pt button.go{background:#c9a24a;border-color:#c9a24a;color:#14181b}
.pt :focus-visible{outline:2px solid #f0d48a;outline-offset:1px}
.pt input,.pt textarea{font:inherit;width:100%;color:#fff;background:#0f1315;border:1px solid #434d53;border-radius:4px;padding:7px 9px;user-select:text}
.pt .dim{color:#a5afb4;font-size:13px}.pt .bad{color:#ffb0a0}.pt .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pt .sp{flex:1}
.pt-note{left:50%;bottom:205px;transform:translateX(-50%);width:min(620px,94vw);background:#181d20;border:1px solid #434d53;border-radius:6px;padding:12px;display:grid;gap:9px}
.pt-back{inset:0;background:rgba(8,10,12,.72);display:grid;place-items:center;padding:16px}
.pt-win{width:min(920px,100%);max-height:100%;background:#181d20;border:1px solid #434d53;border-radius:6px;display:flex;flex-direction:column;min-height:0}
.pt-win.wide{height:min(760px,100%)}.pt-head,.pt-foot{padding:14px 18px;border-bottom:1px solid #30383d}.pt-foot{border:0;border-top:1px solid #30383d}
.pt-head h2{font-size:19px;font-weight:650}.pt-body{padding:16px 18px;overflow:auto;display:grid;gap:12px;align-content:start;flex:1}
.pt-q{display:grid;gap:4px}.pt-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:700px){.pt-two{grid-template-columns:1fr}}
.pt-m{border:1px solid #30383d;border-radius:5px}.pt-m summary{padding:10px 12px;cursor:pointer;display:grid;gap:2px}.pt-m summary b{font-weight:600}.pt-m>div{padding:4px 12px 12px;display:grid;gap:10px}
.pt-tab{width:100%;border-collapse:collapse}.pt-tab th,.pt-tab td{text-align:left;vertical-align:top;padding:6px 8px;border-top:1px solid #30383d;overflow-wrap:anywhere}.pt-tab th{font-weight:500;color:#a5afb4;width:30%}
.pt-n{display:flex;gap:10px;align-items:flex-start;border-top:1px solid #30383d;padding-top:9px}.pt-n p{overflow-wrap:anywhere}.pt-n.done p{opacity:.55;text-decoration:line-through}
.pt-ok{left:50%;bottom:170px;transform:translateX(-50%);background:#181d20;border:1px solid #434d53;border-radius:5px;padding:8px 14px;pointer-events:none}`;

/** Starts it. `ctx()` tells where the game stands (game.js ptCtx). Returns { error(text) } for the error line of the game. */
export function mountPlaytest(ctx) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  let box = null, tab = 'matches', items = null, tag = 'fehler', errs = 0, asked = new Set(), logged = new Set(), flushing = false, openM = new Set(), draft = {};
  const said = new Set();

  // ---------- saving: everything goes through a queue in the browser, so a lost connection loses nothing ----------
  const load = () => { try { return JSON.parse(localStorage.getItem(QUEUE)) ?? []; } catch (e) { return []; } };
  const store = (q) => { try { localStorage.setItem(QUEUE, JSON.stringify(q)); } catch (e) {} };
  async function flush() {
    if (flushing) return false;
    flushing = true;
    try {
      for (let q = load(); q.length; q = load()) {
        const r = await fetch('/api/playtest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q[0]) });
        if (!r.ok && r.status !== 400) return false; // stays in the queue; only what the server cannot read is dropped
        store(load().slice(1));
      }
      return true;
    } catch (e) { return false; } finally { flushing = false; }
  }
  const send = (e) => { store([...load(), e]); return flush(); };
  async function fetchAll() {
    await flush();
    const r = await fetch('/api/playtest', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    items = (await r.json()).items;
  }

  // ---------- windows ----------
  function close() { box?.remove(); box = null; }
  function open(cls, html) {
    close();
    box = document.createElement('div'); box.className = `pt ${cls}`; box.innerHTML = html;
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel', 'contextmenu']) box.addEventListener(t, (e) => e.stopPropagation());
    box.addEventListener('hf-close', close); // another entry of the main menu was taken
    document.body.append(box);
    return box;
  }
  function toast(text) { const d = Object.assign(document.createElement('div'), { className: 'pt pt-ok', textContent: text }); d.setAttribute('role', 'status'); document.body.append(d); setTimeout(() => d.remove(), 1600); }
  const savedText = (ok) => (ok ? 'Gespeichert' : 'Keine Verbindung: wird später gesendet');

  function noteLineBox() {
    const c = ctx(), b = open('pt-note', `<div class="row">${TAGS.map(([k, n]) => `<button type="button" data-tag="${k}" aria-pressed="${k === tag}">${n}</button>`).join('')}<span class="sp"></span><span class="dim">${c.tick != null ? `${clock(c.secs)} · Tick ${c.tick}` : 'kein Match'}</span></div><input maxlength="1500" aria-label="Notiz" placeholder="Was ist dir aufgefallen?"><div class="dim">Enter speichert, Esc schließt. Das Spiel läuft weiter.</div>`);
    const inp = b.querySelector('input');
    b.onclick = (e) => { const t = e.target.closest('[data-tag]'); if (!t) return; tag = t.dataset.tag; for (const x of b.querySelectorAll('[data-tag]')) x.setAttribute('aria-pressed', String(x === t)); inp.focus(); };
    b.save = async () => { const text = inp.value.trim(); if (!text) return close(); close(); toast(savedText(await send({ kind: 'note', tag, text, ctx: c }))); };
    inp.focus();
  }

  /** The questions after a match. `c` is the context of the match or its logged entry. */
  function sheet(c, after) {
    const d = (draft[c.match] ??= {}), l = { ...c, ts: c.ts ?? Date.now() };
    const b = open('pt-back', `<form class="pt-win" role="dialog" aria-modal="true" aria-label="Playtest-Bogen"><div class="pt-head"><h2>Wie war das Match?</h2><p class="dim">${esc(title(l))} · ${esc(won(l))} · Dauer ${clock(l.secs)}. Das wird von selbst gespeichert.</p></div><div class="pt-body">
<div class="pt-two"><div class="pt-q"><span>Spaß (1 wenig, 5 viel)</span><div class="row" data-fun>${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-v="${n}" aria-pressed="${d.fun === n}">${n}</button>`).join('')}</div></div>
<div class="pt-q"><span>Sofort noch eine Runde?</span><div class="row" data-again><button type="button" data-v="1" aria-pressed="${d.again === true}">Ja</button><button type="button" data-v="0" aria-pressed="${d.again === false}">Nein</button></div></div></div>
${ASK.map(([k, q]) => `<label class="pt-q"><span>${q}</span><input maxlength="600" name="${k}" value="${esc(d[k])}"></label>`).join('')}
<p class="dim">${c.duo ? 'Füllt ihn beide allein aus. Die Antworten des anderen siehst du, sobald deiner gespeichert ist.' : 'Felder ohne Antwort einfach leer lassen.'}</p></div>
<div class="pt-foot row"><span class="bad" role="alert"></span><span class="sp"></span><button type="button" data-later>Später</button><button class="go">Speichern</button></div></form>`);
    const f = b.querySelector('form');
    f.oninput = (e) => { if (e.target.name) d[e.target.name] = e.target.value; };
    f.onclick = (e) => {
      const v = e.target.closest('[data-v]');
      if (v) { const row = v.parentNode; if (row.dataset.fun !== undefined) d.fun = +v.dataset.v; else d.again = v.dataset.v === '1'; for (const x of row.children) x.setAttribute('aria-pressed', String(x === v)); }
      else if (e.target.closest('[data-later]')) { close(); after?.(); }
    };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!d.fun || d.again === undefined) { f.querySelector('.bad').textContent = 'Spaß und „noch eine Runde“ fehlen noch.'; return; }
      close(); const ok = await send({ kind: 'sheet', ctx: c, answers: d }); delete draft[c.match]; toast(savedText(ok)); after?.();
    };
    f.querySelector('[data-fun] button').focus();
  }

  const noteHtml = (n, where) => `<div class="pt-n${n.done ? ' done' : ''}"><div class="sp"><p>${esc(n.text)}</p><span class="dim">${tagName(n.tag)}${n.auto ? ', automatisch' : ''} · ${esc(noteLine(n))}${where ? ` · ${day(n.ts)}` : ''}</span></div><button type="button" data-done="${n.id}" data-on="${n.done ? 0 : 1}">${n.done ? 'Wieder öffnen' : 'Erledigt'}</button>${n.own ? `<button type="button" data-del="${n.id}">Löschen</button>` : ''}</div>`;
  function matchHtml(m) {
    const l = m.log, own = m.sheets.find((s) => s.own), people = m.sheets.map((s) => s.who).join(' und '), cell = (s, k) => (s.covered ? '<span class="dim">verdeckt</span>' : k === 'again' ? (s.again ? 'Ja' : 'Nein') : k === 'fun' ? `${s.fun} von 5` : esc(s[k]) || '<span class="dim">–</span>');
    return `<details class="pt-m" data-m="${esc(m.match)}"${openM.has(m.match) ? ' open' : ''}><summary><b>${esc(title(l))}</b><span class="dim">${esc(facts(l))} · ${esc(won(l))}</span><span class="dim">${people ? `Bogen von ${esc(people)}` : 'Noch kein Bogen'}${m.notes.length ? ` · ${m.notes.length} ${m.notes.length === 1 ? 'Notiz' : 'Notizen'}` : ''}</span></summary><div>${m.sheets.length ? `<table class="pt-tab"><tr><th></th>${m.sheets.map((s) => `<td><b>${esc(s.who)}</b></td>`).join('')}</tr>${[['fun', 'Spaß'], ['again', 'Sofort noch eine Runde?'], ...ASK].map(([k, q]) => `<tr><th>${q}</th>${m.sheets.map((s) => `<td>${cell(s, k)}</td>`).join('')}</tr>`).join('')}</table>` : ''}${own ? '' : `<div><button type="button" class="go" data-fill="${esc(m.match)}">Meinen Bogen ausfüllen</button></div>`}${m.notes.map((n) => noteHtml(n)).join('')}</div></details>`;
  }
  function planHtml() {
    const p = plan(items), keys = Object.keys(FAC), pairs = keys.flatMap((a, i) => keys.slice(i + 1).map((b) => [a, b])), done = pairs.reduce((n, x) => n + Math.min(2, p[[...x].sort().join('|')]?.n ?? 0), 0);
    return `<p>${done} von 12 Matches gespielt: jede Paarung zweimal, mit getauschten Fraktionen. Es zählen nur Matches zwischen euch beiden im Classic.</p><table class="pt-tab"><tr><th>Paarung</th><th>Gespielt</th><th>Siege</th></tr>${pairs.map(([a, b]) => { const q = p[[a, b].sort().join('|')]; return `<tr><td>${fac(a)} gegen ${fac(b)}</td><td>${q?.n ?? 0} von 2</td><td>${q ? `${fac(a)} ${q.wins[a] ?? 0}, ${fac(b)} ${q.wins[b] ?? 0}` : '<span class="dim">–</span>'}</td></tr>`; }).join('')}</table>`;
  }
  function paint() {
    const body = box?.querySelector('[data-book]'); if (!body) return;
    for (const t of box.querySelectorAll('[data-tab]')) t.setAttribute('aria-pressed', String(t.dataset.tab === tab));
    if (!items) { body.innerHTML = '<p class="dim">Lädt …</p>'; return; }
    const ms = byMatch(items), notes = items.filter((i) => i.kind === 'note');
    body.innerHTML = tab === 'plan' ? planHtml() : tab === 'notes' ? (notes.length ? [...notes].sort((a, b) => a.done - b.done || b.ts - a.ts).map((n) => noteHtml(n, true)).join('') : '<p class="dim">Noch keine Notizen. Im Match öffnet F8 die Notizzeile.</p>') : ms.length ? ms.map(matchHtml).join('') : '<p class="dim">Noch keine Matches. Nach dem nächsten steht es hier von selbst.</p>';
  }
  async function reload() { try { await fetchAll(); paint(); } catch (e) { const b = box?.querySelector('[data-book]'); if (b) b.innerHTML = '<p class="bad">Die Liste ließ sich nicht laden. Schließ das Fenster und öffne es noch einmal.</p>'; } }
  function book() {
    const b = open('pt-back', `<div class="pt-win wide" role="dialog" aria-modal="true" aria-label="Playtest"><div class="pt-head row"><h2>Playtest</h2><span class="sp"></span><button type="button" data-tab="matches">Matches</button><button type="button" data-tab="notes">Notizen</button><button type="button" data-tab="plan">Spielplan</button></div><div class="pt-body" data-book></div><div class="pt-foot row"><button type="button" data-copy>Alles als Text kopieren</button><span class="sp"></span><button type="button" data-x>Schließen</button></div></div>`);
    b.addEventListener('toggle', (e) => { const m = e.target.dataset?.m; if (m) openM[e.target.open ? 'add' : 'delete'](m); }, true);
    b.onclick = async (e) => {
      const t = e.target.closest('button'); if (e.target === b) return close(); if (!t) return;
      const d = t.dataset;
      if (d.tab) { tab = d.tab; paint(); } else if (d.x !== undefined) close();
      else if (d.fill) { const m = byMatch(items).find((x) => x.match === d.fill); sheet(m.log, book); }
      else if (d.copy !== undefined && items) { try { await navigator.clipboard.writeText(asText(items)); toast('Kopiert'); } catch (x) { toast('Kopieren ging nicht'); } }
      else if (d.del && t.dataset.sure === undefined) { t.dataset.sure = ''; t.textContent = 'Wirklich löschen?'; }
      else if (d.del || d.done) { t.disabled = true; await fetch(d.del ? `/api/playtest?id=${d.del}` : `/api/playtest?id=${d.done}&done=${d.on}`, { method: d.del ? 'DELETE' : 'PATCH' }).catch(() => {}); reload(); }
    };
    paint(); b.querySelector('[data-tab]').focus(); reload();
  }

  // ---------- keys: no key reaches the game while a window is open ----------
  addEventListener('keydown', (e) => {
    if (e.key === 'F8' && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (box) close(); else if (ctx().tick != null && !ctx().over) noteLineBox(); else { const m = document.getElementById('ptMenu'); if (m) m.click(); else book(); } return; } // in the main menu as its entry, so that the open section closes
    if (!box) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Enter' && box.save && e.target.tagName === 'INPUT') { e.preventDefault(); box.save(); }
  }, true);

  // ---------- by itself: the match is logged, the sheet opens with the end window, the button in the main menu ----------
  setInterval(() => {
    const opt = document.querySelector('#start .mb-opt');
    if (opt && !document.getElementById('ptMenu')) { const b = Object.assign(document.createElement('button'), { type: 'button', id: 'ptMenu', className: 'mb-f', innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 4h12v17H6zM9 2.500h6v3H9zM9 11l1.500 1.500L13 10M9 16.500h6"/></svg>Playtest' }); b.dataset.pt = '1'; b.addEventListener('hf-open', book); opt.after(b); /* opened by the menu (start.js), after it has closed the other section */ }
    const c = ctx();
    if (!c.over || !c.match) return;
    if (!logged.has(c.match)) { logged.add(c.match); send({ kind: 'match', ctx: c }); }
    if (!asked.has(c.match) && !box && document.getElementById('svEnd')) { asked.add(c.match); sheet(c); }
  }, 500);

  const error = (text) => { if (errs >= ERR_MAX || said.has(text)) return; said.add(text); errs++; send({ kind: 'note', tag: 'fehler', text, auto: true, ctx: ctx() }); };
  addEventListener('error', (e) => { if (e.message) error(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`); });
  addEventListener('unhandledrejection', (e) => { const r = e.reason; error(`Nicht abgefangen: ${r?.message || r} (${(r?.stack || '').split('\n')[1]?.trim() ?? ''})`); });
  flush();
  return { error, open: book };
}
