// avatars.js - the profile pictures a player can choose from (Bene 27.12.2026): 16 action pictures of units, four of each faction. Plain data, for browser and server (src/game-room.ts).
// The pictures (public/img/avatar/<key>.webp) are cut by tools/faction-scenes/avatars.mjs for the frame of the commander badge (commander-ui.js).
export const AVATARS = ['ak', 'gl', 'mas', 'dro', 'eli', 'flame', 'snk', 'zar', 'bos', 'uzi', 'fco', 'bik', 'gue', 'mol', 'gur', 'rkt'];
export const isAvatar = (key) => typeof key === 'string' && AVATARS.includes(key);
export const avatarUrl = (key) => `/img/avatar/${key}.webp`;
/** The frame, in a box of 66 x 70. */
export const BADGE_PATH = 'M5 5H61V38Q60 54 33 66Q6 54 5 38Z';
/** The own choice, kept in this browser; null: the Discord picture, or a fighter of the faction. */
export const ownAvatar = () => { try { const k = localStorage.getItem('wf_pic'); return isAvatar(k) ? k : null; } catch (e) { return null; } };
export const setAvatar = (key) => { try { if (isAvatar(key)) localStorage.setItem('wf_pic', key); else localStorage.removeItem('wf_pic'); } catch (e) {} };
