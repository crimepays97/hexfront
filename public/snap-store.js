// The saved state of the running match in the browser (IndexedDB): written once a minute by rt-session.js, read after a reload of the page,
// so the match is not simulated again from the start. One record is enough (the newest match). Any failure just means: no saved state.
const DB = "wf_snap", STORE = "match", KEY = "match";

export function idbStore(idb = globalThis.indexedDB) {
  if (!idb) return null;
  const run = (mode, fn) => new Promise((done, fail) => {
    const open = idb.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => { db.close(); done(req.result); };
        tx.onerror = tx.onabort = () => { db.close(); fail(tx.error); };
      } catch (e) { db.close(); fail(e); }
    };
  });
  return { get: () => run("readonly", (s) => s.get(KEY)), put: (rec) => run("readwrite", (s) => s.put(rec, KEY)) };
}
