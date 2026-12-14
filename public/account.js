// account.js - Konto des Spielers: wer ist angemeldet (Discord), seine Siege und Niederlagen. Die Anmeldung selbst macht der Server (src/auth.ts).
let cache = null;

/** { user: {uid,name,avatar}|null, stats: {...}|null, discord: bool, fake: bool } - einmal geladen, danach aus dem Speicher. */
export async function loadMe(force = false) {
  if (cache && !force) return cache;
  try {
    const r = await fetch('/api/me', { cache: 'no-store' });
    cache = r.ok ? await r.json() : { user: null, stats: null, discord: false, fake: false };
  } catch (e) {
    cache = { user: null, stats: null, discord: false, fake: false };
  }
  return cache;
}

export const login = () => { location.assign('/api/auth/discord/login'); };
export const fakeLogin = (name) => { location.assign('/api/auth/fake?name=' + encodeURIComponent(name || 'Tester')); };
export async function logout() {
  try { await fetch('/api/auth/logout', { method: 'POST' }); } catch (e) {}
  cache = null;
}
