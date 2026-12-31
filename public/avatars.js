// avatars.js - the profile pictures a player can choose from (Bene 27.12.2026): 16 action pictures of units, four of each faction. Plain data, for browser and server (src/game-room.ts).
// The pictures (public/img/avatar/<key>.webp) are cut by tools/faction-scenes/avatars.mjs; the frame is that of the commander badge beside the score (commander-ui.js).
export const AVATARS = ['ak', 'gl', 'mas', 'dro', 'eli', 'flame', 'snk', 'zar', 'bos', 'uzi', 'fco', 'bik', 'gue', 'mol', 'gur', 'rkt'];
export const isAvatar = (key) => typeof key === 'string' && AVATARS.includes(key);
export const avatarUrl = (key) => `/img/avatar/${key}.webp`;
/** The own choice, kept in this browser; null: the Discord picture, or a fighter of the faction. */
export const ownAvatar = () => { try { const k = localStorage.getItem('wf_pic'); return isAvatar(k) ? k : null; } catch (e) { return null; } };
export const setAvatar = (key) => { try { if (isAvatar(key)) localStorage.setItem('wf_pic', key); else localStorage.removeItem('wf_pic'); } catch (e) {} };

/** How large the picture sits in its frame (Bene 31.12.2026): 1 as it fits, more is closer, less is smaller. It travels with the address of the picture ('#z=1.4'),
 *  so every screen that shows it, the opponent's too, draws it alike. */
export const PIC_ZOOM = { min: 0.6, max: 2 };
export const cleanZoom = (v) => { const z = Number(v); return Number.isFinite(z) && z > 0 ? Math.round(Math.max(PIC_ZOOM.min, Math.min(PIC_ZOOM.max, z)) * 100) / 100 : 1; };
export const ownZoom = () => { try { return cleanZoom(localStorage.getItem('wf_picz') ?? 1); } catch (e) { return 1; } };
export const setZoom = (z) => { try { const v = cleanZoom(z); if (v === 1) localStorage.removeItem('wf_picz'); else localStorage.setItem('wf_picz', String(v)); } catch (e) {} };
export const zoomed = (url, z) => (url && cleanZoom(z) !== 1 ? `${url.split('#')[0]}#z=${cleanZoom(z)}` : url);
export const zoomOf = (url) => { const m = /#z=([\d.]+)$/.exec(url ?? ''); return m ? cleanZoom(m[1]) : 1; };
/** The style that draws it: grown from a point a little above the middle (faces) and cut back to its own box. round: a round picture stays round. */
export function zoomStyle(url, round = false) {
  const z = zoomOf(url);
  if (z === 1) return '';
  if (z < 1) return `transform:scale(${z})`;
  const pc = (v) => `${+(v * (1 - 1 / z) * 100).toFixed(2)}%`;
  return `transform:scale(${z});transform-origin:50% 35%;clip-path:inset(${pc(0.35)} ${pc(0.5)} ${pc(0.65)} ${pc(0.5)}${round ? ` round ${+(50 / z).toFixed(2)}%` : ''})`;
}
