// list.js - the maps a match of the mode Classic can be played on. '' is the standard map, "Sand Canyon" (Bene 31.12.2026; before: "today's map"). A new map is one file in public/maps/ plus one line in MAPS:
//   { id, de, en, map }                    a map object (format of the map editor, map-data.js)
//   { id, de, en, file: '/maps/x.json' }   a file exported by the map editor
//   test: true                             offered on the test system only
// Community maps have the id 'c:<10 characters>' and come from the server (/api/maps).
import { MAP as AUSSENPOSTEN } from './aussenposten.js';
import { MAP as VOSTOKGOROD } from './vostokgorod.js';

export const MAPS = [
  { id: '', de: 'Sand Canyon', en: 'Sand Canyon' },
  { id: 'aussenposten', de: 'Außenposten', en: 'Outpost', map: AUSSENPOSTEN },
  { id: 'vostokgorod', de: 'Vostokgorod', en: 'Vostokgorod', map: VOSTOKGOROD },
];

export const COMMUNITY = /^c:[a-z0-9]{10}$/;
const loaded = new Map(), pending = new Map(), names = new Map();

/** The map of this id as far as it is here, else undefined (today's map has none). */
export const mapOf = (id) => (id ? loaded.get(id) ?? MAPS.find((m) => m.id === id)?.map : undefined);
/** Is loadMap done for this id? */
export const mapReady = (id) => !id || loaded.has(id);
/** The menu knows the name of a map of the community before the map itself is fetched: the loading screen shows it. */
export const noteName = (id, name) => { if (COMMUNITY.test(id) && name) names.set(id, String(name)); };
/** The name to show, '' while it is not known. */
export const mapName = (id, lang) => { const m = MAPS.find((e) => e.id === id); return m ? (lang === 'de' ? m.de : m.en) : names.get(id) ?? ''; };

async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`map ${r.status}`);
  return r.json();
}
async function get(id) {
  const entry = MAPS.find((m) => m.id === id);
  let map = entry?.map;
  if (!map && entry?.file) map = await json(entry.file);
  if (!map && COMMUNITY.test(id)) { const found = await json(`/api/maps/${id.slice(2)}`); names.set(id, String(found.name ?? '')); map = found.map; }
  if (entry?.map?.town) return entry.map; // an official map that builds its own town stays as it is (the check below would drop it)
  if (!map?.layers || !Array.isArray(map.items)) throw new Error('map missing');
  const { cleanMap } = await import('../map-data.js'); // only now: it brings the rules of the game with it, the menu does without
  return cleanMap(map);
}
/** Resolves to the map object (undefined for today's map), rejects when there is none. */
export function loadMap(id) {
  if (!id) return Promise.resolve(undefined);
  if (!pending.has(id)) pending.set(id, get(id).then((m) => { loaded.set(id, m); return m; }, (e) => { pending.delete(id); throw e; }));
  return pending.get(id);
}
