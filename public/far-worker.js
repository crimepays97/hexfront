// far-worker.js - the simpler shapes of the far stage (far-simple.js), worked out beside the game: up to a tenth of a second for a tank, which would be a hitch in the picture.
import { slim } from './far-simple.js';
self.onmessage = ({ data: { id, attrs, index, cells, both } }) => {
  let sets = null; try { sets = slim(attrs, index, cells, both); } catch (e) { console.warn('far shape: ' + e.message); } // null: the shape stays as it is
  const give = []; for (const r of sets ?? []) { give.push(r.index.buffer); for (const k in r.attrs) give.push(r.attrs[k].array.buffer); }
  self.postMessage({ id, sets }, [...new Set(give)]);
};
