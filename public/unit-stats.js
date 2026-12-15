// unit-stats.js - the small window next to a clicked unit: damage dealt, units destroyed, and a ring counting down its lifetime.
const T = {
  de: { hp: 'HP', range: 'Reichweite', dmg: 'Schaden', kills: 'Abschüsse', life: 'Lebenszeit', stays: 'bleibt stehen', raze: 'Abreißen' },
  en: { hp: 'HP', range: 'Range', dmg: 'Damage dealt', kills: 'Kills', life: 'Time left', stays: 'stays', raze: 'Tear down' },
};
let box = null, last = '', onRaze = null, razeId = null;

/** info: { name, id, raze (price back in $ when the unit is an own emplacement that may be torn down, else undefined), hp, mh (health now and at most), range, min (minimum range, 0 = none), dmg, kills, left, total (seconds; left null = never expires), x, y (screen point of the unit), lang } or null to close. */
export function unitStats(info, razeFn) {
  onRaze = razeFn || null; razeId = info ? info.id : null;
  if (!info) { if (box) box.hidden = true; last = ''; return; }
  if (!box) {
    box = document.createElement('div'); box.id = 'unitbox'; document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target.closest?.('[data-raze]') && onRaze && razeId != null) onRaze(razeId); });
  }
  const t = T[info.lang === 'de' ? 'de' : 'en'], num = (n) => Math.round(n).toLocaleString(info.lang === 'de' ? 'de-DE' : 'en-US');
  const timed = info.left != null, secs = timed ? Math.max(0, Math.ceil(info.left)) : 0, deg = timed ? Math.round(360 * Math.max(0, info.left / info.total)) : 360;
  const html = `<div class="ub-name">${info.name}</div><div class="ub-body"><div class="ub-ring" style="--deg:${deg}deg" role="img" aria-label="${t.life}: ${timed ? secs + ' s' : t.stays}"><b>${timed ? secs + ' s' : '∞'}</b></div>` +
    `<div class="ub-rows"><div><span>${t.hp}</span><b data-k="hp">${num(Math.ceil(Math.max(0, info.hp)))} / ${num(info.mh)}</b></div><div><span>${t.range}</span><b data-k="range">${info.min ? `${num(info.min)}–` : ''}${num(info.range)}</b></div><div><span>${t.dmg}</span><b data-k="dmg">${num(info.dmg)}</b></div><div><span>${t.kills}</span><b data-k="kills">${num(info.kills)}</b></div></div></div>` +
    (info.raze !== undefined ? `<button type="button" class="ub-raze" data-raze="1">${t.raze} · +${num(info.raze)} $</button>` : '');
  if (html !== last) { box.innerHTML = html; last = html; }
  box.hidden = false;
  const w = box.offsetWidth, h = box.offsetHeight;
  const left = info.x + 34 + w > window.innerWidth ? info.x - 34 - w : info.x + 34;
  box.style.left = Math.max(4, left) + 'px';
  box.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, info.y - h / 2)) + 'px';
}
