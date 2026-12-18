// /sound (test system only): stage on top (play what the game plays, five distances), mixer below (one channel per sound), "Übernehmen".
// The game runs hidden in an iframe; its own functions (sfx, uiSnd …) are reached through window.hexfront.sound (game.js), the level layer
// is public/sound-levels.js. Package: docs/packages/sound-mixer.md.
import { REGISTRY, GROUPS, channelId, byChannel } from './sound-registry.js';
import { UNITS } from './sim.js';
import { spawnOf } from './rt.js';
import { UNIT_CARDS, FORT_CARDS, UNIT_FACTION, TIER, cardName } from './rt-cards.js';
import { FACTIONS } from './factions.js';
import { fireKey } from './sound-keys.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const MIN = -24, MAX = 12;
const DIST = [['Nah', 1.6], ['Mittel', 1.1], ['Weit', 0.8], ['Sehr weit', 0.6], ['Maximal', 0.5]];
const zoomGain = (z) => Math.pow(Math.min(1, z / 1.6), 2); // the game's own formula (sfx() in game.js)
const fmtDb = (v) => (v === -Infinity || v === undefined ? '–' : (v > 0 ? '+' : '') + v.toFixed(1));
const round = (v) => Math.round(v * 2) / 2;

let hook = null, saved = { trim: {}, group: {}, master: 0 }, cur = { trim: {}, group: {}, master: 0 };
let dz = 0, selected = null, loopTimers = [], sweepTimer = 0;
const mute = new Set(), solo = new Set();

// ---------- game frame ----------
const frame = $('frame');
function waitHook() {
  return new Promise((res) => { const t = setInterval(() => { const h = frame.contentWindow?.hexfront?.sound; if (h) { clearInterval(t); res(h); } }, 150); });
}
const wake = () => hook && hook.wake();

// ---------- levels ----------
const getv = (id) => (id === '__master' ? cur.master : id.startsWith('group:') ? cur.group[id.slice(6)] ?? 0 : cur.trim[id] ?? 0);
const savedv = (id) => (id === '__master' ? saved.master ?? 0 : id.startsWith('group:') ? saved.group?.[id.slice(6)] ?? 0 : saved.trim?.[id] ?? 0);
function setv(id, v, push = true) {
  v = Math.max(MIN, Math.min(MAX, round(+v || 0)));
  if (id === '__master') cur.master = v; else if (id.startsWith('group:')) cur.group[id.slice(6)] = v; else cur.trim[id] = v;
  if (push && hook) hook.levels.setTrim(id, v);
  syncUi(id); dirty();
}
const allIds = () => ['__master', ...GROUPS.map((g) => 'group:' + g.id), ...REGISTRY.map(channelId)];
const changed = () => allIds().filter((id) => getv(id) !== savedv(id));
function dirty() {
  const n = changed().length;
  $('apply').disabled = !n; $('apply').classList.toggle('live', n > 0);
  $('apply').textContent = n ? `Übernehmen (${n})` : 'Übernehmen';
  $('cnt').textContent = n ? `${n} Kanäle geändert, noch nicht übernommen` : 'alles übernommen';
}
addEventListener('beforeunload', (e) => { if (changed().length) { e.preventDefault(); e.returnValue = ''; } });

// ---------- mixer ----------
const strips = {};
function strip(id, label, mark, big) {
  const c = el('div', 'ch' + (big ? ' master' : '')); c.dataset.id = id;
  const nm = el('div', 'nm', label); nm.title = label; c.append(nm);
  if (mark) { const t = el('span', 'tag ' + (mark === '8-BIT' ? 't8' : 'tr'), mark); t.style.margin = '0'; c.append(t); }
  const fx = el('div', 'fx'), r = el('input'); r.type = 'range'; r.min = MIN; r.max = MAX; r.step = 0.5; r.value = 0;
  r.oninput = () => setv(id, r.value); r.ondblclick = () => setv(id, 0);
  const m = el('div', 'meter'); m.append(el('i'), el('b')); fx.append(r); if (id !== '__master' && !id.startsWith('group:')) fx.append(m); c.append(fx);
  const v = el('input', 'val'); v.type = 'number'; v.min = MIN; v.max = MAX; v.step = 0.5; v.value = '0'; v.onchange = () => setv(id, v.value); c.append(v);
  const mx = el('div', 'mx', '–'); c.append(mx);
  const b = el('div', 'btns');
  const bm = el('button', 'm', 'M'), bs = el('button', 's', 'S');
  bm.onclick = () => { mute.has(id) ? mute.delete(id) : mute.add(id); bm.classList.toggle('on', mute.has(id)); hook && hook.levels.setMute(id, mute.has(id)); };
  bs.onclick = () => { solo.has(id) ? solo.delete(id) : solo.add(id); bs.classList.toggle('on', solo.has(id)); hook && hook.levels.setSolo(id, solo.has(id)); };
  b.append(bm, bs);
  if (byChannel[id]) { const p = el('button', 'play', '▶'); p.onclick = () => { wake(); playChannel(id, DIST[dz][1]); }; b.append(p); }
  c.append(b);
  strips[id] = { c, r, v, mx, m, i: m.querySelector('i'), h: m.querySelector('b') };
  return c;
}
function syncUi(id) {
  const s = strips[id]; if (!s) return;
  const v = getv(id); s.r.value = v; s.v.value = v; s.c.classList.toggle('changed', v !== savedv(id));
}
function buildMixer() {
  const box = $('strips'); box.replaceChildren();
  const mg = el('div', 'gh'); mg.append(el('div', 't', 'Master Effekte')); const mr = el('div', 'row'); mr.append(strip('__master', 'Master (alle Effekte)', null, true)); mg.append(mr); box.append(mg);
  for (const g of GROUPS) {
    const list = REGISTRY.filter((e) => e.group === g.id); if (!list.length) continue;
    const gh = el('div', 'gh'); gh.dataset.g = g.id;
    const t = el('div', 't'); const arrow = el('span', '', '▾'); const gv = el('input'); gv.type = 'number'; gv.min = MIN; gv.max = MAX; gv.step = 0.5; gv.value = 0; gv.title = 'Gruppenpegel in dB';
    gv.onclick = (e) => e.stopPropagation(); gv.onchange = () => setv('group:' + g.id, gv.value);
    strips['group:' + g.id] = { c: t, r: { value: 0 }, v: gv, mx: {}, i: {}, h: {} };
    t.append(arrow, el('span', '', g.de), gv); t.onclick = () => { gh.classList.toggle('closed'); arrow.textContent = gh.classList.contains('closed') ? '▸' : '▾'; };
    const row = el('div', 'row');
    for (const e of list) { const c = strip(channelId(e), e.de, e.kind === 'sample' ? 'AUFNAHME' : '8-BIT'); c.dataset.kind = e.kind; c.dataset.search = (e.de + ' ' + e.en + ' ' + e.key + ' ' + (e.file || '')).toLowerCase(); row.append(c); }
    gh.append(t, row); box.append(gh);
  }
  for (const id of allIds()) syncUi(id);
  filterMixer();
}
let only8 = false, onlyCh = false;
function filterMixer() {
  const q = $('q').value.trim().toLowerCase();
  for (const e of REGISTRY) { const s = strips[channelId(e)]; if (!s) continue; const id = channelId(e);
    s.c.style.display = (!q || s.c.dataset.search.includes(q)) && (!only8 || e.kind === 'synth') && (!onlyCh || getv(id) !== savedv(id)) ? '' : 'none'; }
  for (const gh of document.querySelectorAll('.gh[data-g]')) gh.style.display = [...gh.querySelectorAll('.ch')].some((c) => c.style.display !== 'none') ? '' : 'none';
}
$('q').oninput = filterMixer;
$('f8').onclick = () => { only8 = !only8; $('f8').classList.toggle('on', only8); filterMixer(); };
$('fch').onclick = () => { onlyCh = !onlyCh; $('fch').classList.toggle('on', onlyCh); filterMixer(); };
$('fmx').onclick = () => hook && hook.levels.resetPeaks();
$('grip').onmousedown = (ev) => { ev.preventDefault(); const mv = (e) => { const h = Math.max(150, Math.min(innerHeight - 260, innerHeight - e.clientY)); document.documentElement.style.setProperty('--mixh', h + 'px'); localStorage.setItem('sound_mixh', h); }; const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); };
if (localStorage.getItem('sound_mixh')) document.documentElement.style.setProperty('--mixh', localStorage.getItem('sound_mixh') + 'px');

function meterLoop() {
  if (hook) for (const e of REGISTRY) { const id = channelId(e), s = strips[id]; if (!s || s.c.style.display === 'none') continue;
    const p = hook.levels.peak(id), f = (d) => Math.max(0, Math.min(1, (d + 60) / 60));
    s.i.style.height = f(p.now) * 100 + '%'; s.h.style.bottom = `calc(${f(p.hold) * 100}% - 1px)`; s.mx.textContent = p.hold === -Infinity ? '–' : fmtDb(p.hold); s.mx.classList.toggle('hot', p.hold >= -1); }
  requestAnimationFrame(meterLoop);
}

// ---------- stage ----------
function playChannel(id, zoom, T) {
  const e = byChannel[id]; if (!e || !hook) return;
  hook.fx();
  if (e.fn === 'sfx') hook.sfx(e.key, zoom, T ?? 1.2); else if (e.fn === 'ui') hook.ui(e.key); else hook.ev(e.key);
}
function unitSound(k) { return fireKey({ ...spawnOf(k), card: k }); }
function show(item) {
  selected = item;
  document.querySelectorAll('.unit.sel').forEach((n) => n.classList.remove('sel')); item.node && item.node.classList.add('sel');
  $('sel').textContent = item.name;
  $('pic').style.backgroundImage = item.pic ? item.pic.style.backgroundImage : '';
  const e = byChannel[item.ch];
  const rows = [];
  if (item.fac !== undefined) rows.push(['Einheit', `${item.name} (${item.key})`], ['Fraktion', item.fac], ['Tier', item.tier ?? '–']);
  rows.push(['Schlüssel', item.ch ? item.ch.replace(':', ' · ') : 'kein Geräusch'],
    ['Marke', e ? (e.kind === 'sample' ? 'AUFNAHME' : '8-BIT (Platzhalter)') : '–'], ['Datei', e?.file ? 'audio/' + e.file : '–']);
  const z = DIST[dz][1], g = zoomGain(z);
  rows.push(['Entfernung', `${DIST[dz][0]} · Zoom ${z} · Faktor ${(g * 100).toFixed(0)} % (${(20 * Math.log10(g)).toFixed(1)} dB)`]);
  const info = $('info'); info.replaceChildren(); const t = el('table');
  for (const [a, b] of rows) { const tr = el('tr'); tr.append(el('td', '', a), el('td', '', b)); t.append(tr); } info.append(t);
  if (!item.ch) info.append(el('div', '', 'Diese Einheit macht im Spiel beim Schießen kein eigenes Geräusch (Schlüssel fehlt in sfx()).'));
}
function playItem(item) { if (!item) return; wake(); show(item); if (item.ch) playChannel(item.ch, DIST[dz][1]); }
async function pictures(list) {
  try { const { createCardModel } = await import('./card-model.js'); const m = createCardModel();
    for (const it of list) { if (!it.key || !it.pic) continue; await new Promise((r) => setTimeout(r)); try { const u = m.portrait(it.key); if (u) it.pic.style.backgroundImage = `url(${u})`; } catch { /* no picture */ } } } catch { /* three.js not reachable: list without pictures */ }
}
function buildList() {
  const box = $('list'), items = [];
  const facName = (id) => (id ? FACTIONS[id]?.de?.name ?? id : 'Alle Fraktionen');
  const byFac = new Map();
  for (const k of [...UNIT_CARDS, ...FORT_CARDS]) { const f = UNIT_FACTION[k] ?? ''; (byFac.get(f) ?? byFac.set(f, []).get(f)).push(k); }
  for (const [f, keys] of byFac) {
    box.append(el('div', 'grp', facName(f)));
    for (const k of keys) {
      const snd = unitSound(k), ch = byChannel['sfx:' + snd] ? 'sfx:' + snd : null;
      const n = el('div', 'unit'), pic = el('div', 'pic'); n.append(pic, el('span', 'nm', cardName(k, 'de')));
      const e = ch && byChannel[ch]; if (e) n.append(Object.assign(el('span', 'tag ' + (e.kind === 'sample' ? 'tr' : 't8'), e.kind === 'sample' ? 'AUFN.' : '8-BIT')));
      else n.append(el('small', '', 'stumm'));
      const it = { key: k, name: cardName(k, 'de'), ch, fac: facName(f), tier: TIER[k], node: n, pic }; n.onclick = () => playItem(it); box.append(n); items.push(it);
    }
  }
  for (const g of GROUPS) {
    const list = REGISTRY.filter((e) => e.group === g.id); box.append(el('div', 'grp', 'Geräusch · ' + g.de));
    for (const e of list) { const n = el('div', 'unit'); n.append(el('span', 'nm', e.de), el('span', 'tag ' + (e.kind === 'sample' ? 'tr' : 't8'), e.kind === 'sample' ? 'AUFN.' : '8-BIT'));
      const it = { name: e.de, ch: channelId(e), node: n }; n.onclick = () => playItem(it); box.append(n); }
  }
  pictures(items);
}
function buildDist() {
  const box = $('dist'); box.replaceChildren();
  DIST.forEach(([n, z], i) => { const b = el('button', i === dz ? 'on' : '', `${n}\n${z}`); b.style.whiteSpace = 'pre'; b.title = `Zoom ${z}: Faktor ${(zoomGain(z) * 100).toFixed(0)} %`; b.onclick = () => { dz = i; buildDist(); if (selected) playItem(selected); }; b.dataset.i = i; box.append(b); });
}
function stopAll() { loopTimers.forEach(clearTimeout); loopTimers = []; clearTimeout(sweepTimer); $('loop').classList.remove('on'); $('sweep').classList.remove('on'); }
$('stop').onclick = stopAll;
$('sweep').onclick = () => {
  if (!selected?.ch) return; stopAll(); wake(); $('sweep').classList.add('on'); let i = 0;
  const step = () => { if (i >= DIST.length) { $('sweep').classList.remove('on'); buildDist(); return; } dz = i; buildDist(); document.querySelectorAll('#dist button')[i].classList.add('act'); show(selected); playChannel(selected.ch, DIST[i][1]); i++; sweepTimer = setTimeout(step, 1200); };
  step();
};
$('loop').onclick = () => {
  if (!selected?.ch) return; if (loopTimers.length) return stopAll(); wake(); $('loop').classList.add('on');
  for (let n = 0; n < 3; n++) { const tick = () => { playChannel(selected.ch, DIST[dz][1]); loopTimers[n] = setTimeout(tick, 110 + Math.random() * 260); }; loopTimers[n] = setTimeout(tick, n * 90); }
};
for (const [id, other] of [['envOpen', 'envCity'], ['envCity', 'envOpen']]) $(id).onclick = () => { $(id).classList.add('on'); $(other).classList.remove('on'); };

// ---------- helpers on the mixer ----------
$('normGroup').onclick = async () => {
  const out = $('norm'); out.textContent = 'Messe …'; const sug = {};
  const ctx = new OfflineAudioContext(1, 1, 44100);
  for (const e of REGISTRY) { if (e.kind !== 'sample' || !e.file) continue;
    try { const buf = await ctx.decodeAudioData(await (await fetch('/audio/' + e.file)).arrayBuffer()); let m = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > m) m = a; } }
      sug[channelId(e)] = Math.max(MIN, Math.min(MAX, round(-6 - 20 * Math.log10(m || 1e-6)))); } catch { /* skip */ } }
  out.replaceChildren(el('div', '', `${Object.keys(sug).length} Aufnahmen gemessen (nur die Datei, ohne die festen Spielgewichte). Vorschlag:`));
  const b = el('button', 'on', 'Vorschläge übernehmen (noch nicht speichern)'); b.onclick = () => { for (const [id, v] of Object.entries(sug)) setv(id, v); out.textContent = 'Vorschläge gesetzt; mit „Übernehmen“ speichern.'; };
  out.append(b);
};

// ---------- save / load ----------
$('apply').onclick = async () => {
  const levels = { trim: Object.fromEntries(Object.entries(cur.trim).filter(([, v]) => v)), group: Object.fromEntries(Object.entries(cur.group).filter(([, v]) => v)), master: cur.master };
  $('st').textContent = 'speichere …';
  try { const r = await fetch('/api/sound/apply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ levels }) }); if (!r.ok) throw new Error(r.status);
    saved = JSON.parse(JSON.stringify({ ...levels })); $('st').textContent = 'übernommen: wirkt sofort auf dem Testsystem (Spieler laden innerhalb von 60 s)'; for (const id of allIds()) syncUi(id); dirty(); filterMixer();
  } catch (e) { $('st').textContent = 'Fehler beim Speichern: ' + e.message; }
};
$('reset').onclick = () => { cur = { trim: { ...saved.trim }, group: { ...saved.group }, master: saved.master || 0 }; hook && hook.levels.setLevels(cur); for (const id of allIds()) syncUi(id); dirty(); filterMixer(); };
$('export').onclick = () => { location.href = '/api/sound/export'; };

async function newFiles() {
  const box = $('newfiles');
  try { const j = await (await fetch('/audio/index.json', { cache: 'no-store' })).json(); const fresh = j.files.filter((f) => !f.usedBy.length);
    box.replaceChildren(el('div', '', `${j.files.length} Dateien, ${fresh.length} noch keinem Geräusch zugeordnet.`));
    for (const f of fresh) { const r = el('div', 'f'); const b = el('button', '', '▶'); b.onclick = () => new Audio('/audio/' + f.file).play(); r.append(b, el('span', 'tag t8', 'Neue Datei, noch nicht zugeordnet'), el('span', '', `${f.file} (${f.seconds ?? '?'} s, ${(f.bytes / 1024).toFixed(0)} KB)`)); box.append(r); }
  } catch { box.textContent = 'audio/index.json fehlt (node tools/audio-index.mjs).'; }
}

// ---------- start ----------
(async () => {
  buildMixer(); buildList(); buildDist(); newFiles(); dirty();
  fetch('/api/me').then((r) => r.json()).then((m) => { $('ver').textContent = 'Version ' + m.version; }).catch(() => {});
  try { const j = await (await fetch('/api/sound-levels', { cache: 'no-store' })).json(); saved = { trim: j.levels.trim || {}, group: j.levels.group || {}, master: j.levels.master || 0 }; } catch { /* 0 dB */ }
  cur = { trim: { ...saved.trim }, group: { ...saved.group }, master: saved.master };
  for (const id of allIds()) syncUi(id); dirty();
  hook = await waitHook(); frame.contentWindow.__soundEdit = true; hook.levels.setMeter(true); hook.levels.setLevels(cur);
  $('st').textContent = 'Spiel geladen: ein Klick auf ▶ startet den Ton';
  requestAnimationFrame(meterLoop);
})();
window.__sound = { get hook() { return hook; }, get cur() { return cur; }, playChannel };
