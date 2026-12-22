// loader.js - the waiting picture while a match is looked for and set up (Bene 22.12.2026): a spinning ring in the middle. The ring is a CSS transform, so the
// browser keeps turning it while the page is busy building the 3D world. It goes away only once the pictures run smoothly again.
let el = null, t = 0;
export function spinner(title, sub) {
  if (!el) { el = document.createElement('div'); el.id = 'spinload'; el.setAttribute('role', 'status'); el.innerHTML = '<i></i><b></b><span></span>'; document.body.append(el); }
  el.children[1].textContent = title; el.children[2].textContent = sub;
  clearTimeout(t); t = setTimeout(remove, 20000); // never for good
}
const remove = () => { clearTimeout(t); el?.remove(); el = null; };
/** Removes it after three frames in a row under 50 ms (at the latest after 6 s). */
export function spinnerDone() {
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  const t0 = performance.now(); let last = t0, good = 0;
  const step = (now) => { good = now - last < 50 ? good + 1 : 0; last = now; if (good >= 3 || now - t0 > 6000) remove(); else requestAnimationFrame(step); };
  setTimeout(() => requestAnimationFrame(step), 250); // the screen behind it is drawn first
}
