// tidy.js - gives back the memory that is left over from building a match (Bene 26.12.2026). About 300 MB of raw geometry of the town and the unit models is no longer used after loading,
// but Chrome only collects it when a lot of new memory is asked for: with HQ graphics that happens by itself, without them it never did. So three empty blocks are asked for and handed back at once.
const MB = 1048576, OVER = 500; // below this many MB there is nothing worth collecting
let timer = 0;
export function tidySoon(ms = 4000) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const used = globalThis.performance?.memory?.usedJSHeapSize; // Chrome, Edge, Opera; the others do it differently
    if (!(used > OVER * MB) || !ArrayBuffer.prototype.transfer) return;
    const blocks = [];
    try { for (let i = 0; i < 3; i++) blocks.push(new ArrayBuffer(128 * MB)); } catch { /* no room: the browser has cleaned up while trying */ }
    setTimeout(() => { for (const b of blocks) b.transfer(0); }, 300); // never written to, so they cost no real memory
  }, ms);
}
