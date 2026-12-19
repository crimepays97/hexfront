/** Counting the browsers that are on the page (menu, search or match): every open tab sends a heartbeat, the Lobby keeps who was seen lately. */
export const ONLINE_MS = 90_000;
/** Safety bound against someone filling the list with made-up ids. */
export const ONLINE_MAX = 5_000;
export const TAB_ID = /^[a-z0-9]{8,32}$/;

/** Marks `id` as seen at `now`, drops everybody not seen for ONLINE_MS, and returns how many are online (the caller included). */
export function touch(seen: Record<string, number>, id: string, now: number): number {
  for (const k of Object.keys(seen)) if (now - seen[k]! > ONLINE_MS) delete seen[k];
  if (id in seen || Object.keys(seen).length < ONLINE_MAX) seen[id] = now;
  return Object.keys(seen).length;
}
