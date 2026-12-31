// leave-guard.js - Ctrl+W by mistake (Ben): while a match runs, the browser asks before the page goes.
// In a full screen the page opened itself the browser also hands Ctrl+W to the page (Chrome and Edge); a full screen by F11 does not count for that.
const checks = new Set();
let going = false;

/** A mode says how to tell that its match runs; returns what takes that back. */
export function guardMatch(runs) { checks.add(runs); return () => { checks.delete(runs); }; }

export const matchRunning = () => !going && [...checks].some((runs) => runs());

/** The game leaves the page on its own (back to the menu, a new match): no question. */
export function leaving(on = true) { going = on; }

export function beforeUnload(e) {
  if (!matchRunning()) return;
  e.preventDefault();
  e.returnValue = '';
}

export function lockKeys(fullscreen, keyboard) {
  if (!keyboard?.lock) return;
  if (fullscreen) keyboard.lock(['KeyW']).catch(() => {});
  else keyboard.unlock();
}

if (typeof document !== 'undefined') {
  addEventListener('beforeunload', beforeUnload);
  addEventListener('pageshow', () => leaving(false)); // back with the browser button: the page stands again
  document.addEventListener('fullscreenchange', () => lockKeys(!!document.fullscreenElement, navigator.keyboard));
}
