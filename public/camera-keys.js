// camera-keys.js - the camera on the keyboard: W A S D move the view, Q / E turn it (smooth while the key is held).
// R / F (tilt), the arrow keys and Home stay as they were. Ctrl/Cmd combinations and text fields are left alone.
export const SPEED = 560;  // pan speed in pixels per second (the same grab-drag as the mouse: the ground follows)
export const TURN = 1.8;   // turn speed in radians per second (about 103 degrees)

const PAN = { w: [0, 1], s: [0, -1], a: [1, 0], d: [-1, 0] }; // the ground under the view moves the other way
/** One frame of movement for the held keys: pan in pixels (dx, dy) and turn in radians (dyaw). Pure, tested. */
// only fields that take text swallow the keys; a focused checkbox or slider (settings menu) must not block WASD
const typing = (t) => !!t && (/^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !/^(checkbox|radio|range|button)$/.test(t.type)) || t.isContentEditable);

export function moveStep(held, dt) {
  let dx = 0, dy = 0, dyaw = 0;
  for (const k of held) {
    if (PAN[k]) { dx += PAN[k][0]; dy += PAN[k][1]; }
    else if (k === 'q') dyaw -= 1;
    else if (k === 'e') dyaw += 1;
  }
  const len = Math.hypot(dx, dy) || 1; // diagonal moves are not faster
  return { dx: (dx / len) * SPEED * dt, dy: (dy / len) * SPEED * dt, dyaw: dyaw * TURN * dt };
}

export const isCameraKey = (k) => k in PAN || k === 'q' || k === 'e';

/** Wires the keys to the renderer R (R.panPx, R.orbit, R.cam). */
export function mountCameraKeys(R) {
  const held = new Set();
  let raf = 0, last = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const s = moveStep(held, dt);
    if (s.dx || s.dy) R.panPx(s.dx, s.dy);
    if (s.dyaw) R.orbit(R.cam.yawT + s.dyaw, R.cam.tiltT);
    raf = held.size ? requestAnimationFrame(tick) : 0;
  };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    const k = e.key.toLowerCase();
    if (!isCameraKey(k)) return;
    held.add(k);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    e.preventDefault();
  });
  addEventListener('keyup', (e) => { held.delete(e.key.toLowerCase()); });
  addEventListener('blur', () => held.clear()); // a key released in another window must not stay "held"
}
