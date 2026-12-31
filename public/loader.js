// loader.js - the waiting picture while a match is looked for and set up (Bene 22.12.2026): a spinning ring in the middle. The ring is a CSS transform, so the
// browser keeps turning it while the page is busy building the 3D world. It goes away only once the pictures run smoothly again.
import { mapDress, mapFade, smoothGate } from './map-loading.js';
let el = null, t = 0;
/** map: { id, lang } shows the loading screen of that map (map-loading.js) instead of the ring; title is not shown then, sub stays as the note under its name. */
export function spinner(title, sub, map = null) {
  if (!el) { el = document.createElement('div'); el.id = 'spinload'; el.setAttribute('role', 'status'); el.innerHTML = '<i></i><b></b><span></span>'; document.body.append(el); }
  delete el.dataset.done;
  if (map) mapDress(el, map.id, map.lang, sub); else { mapDress(el, null); el.children[1].textContent = title; el.children[2].textContent = sub; }
  clearTimeout(t); t = setTimeout(remove, 20000); // never for good
}
const remove = () => { clearTimeout(t); const e = el; el = null; if (e) mapFade(e, () => e.remove()); };
/** Removes it after three frames in a row under 50 ms (at the latest after 6 s); the screen of a map waits for twelve (at the latest 10 s): no jolt may be left to see. */
export function spinnerDone() {
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  const me = el, map = el.classList.contains('mapload'), gate = smoothGate(map ? 12 : 3), t0 = performance.now();
  const step = (now) => { if (el !== me || !me.dataset.done) return; gate.feed(now); if (gate.ok() || now - t0 > (map ? 10000 : 6000)) remove(); else requestAnimationFrame(step); }; // shown anew meanwhile: that call ends it
  setTimeout(() => requestAnimationFrame(step), 250); // the screen behind it is drawn first
}
