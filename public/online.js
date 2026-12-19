// online.js - how many browsers are on the page right now (Ben 19.12.2026). One heartbeat per tab every 45 s, only while the tab is visible;
// the answer (including this tab) is kept in onlineCount() and announced with the event "hf-online". Used by the search window (waiting.js).
const BEAT_MS = 45_000;
const id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => (b % 36).toString(36)).join('');
let count = null, last = 0;
export const onlineCount = () => count;
async function beat() {
  if (document.hidden) return;
  last = Date.now();
  try {
    const r = await fetch('/api/online?id=' + id, { method: 'POST' });
    if (!r.ok) return;
    const j = await r.json();
    if (typeof j.online === 'number') { count = j.online; window.dispatchEvent(new CustomEvent('hf-online')); }
  } catch { /* offline: keep the last number */ }
}
beat();
setInterval(beat, BEAT_MS);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > BEAT_MS / 2) beat(); });
