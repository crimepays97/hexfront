/** Extra script of the admin page. Served by /api/admin/ext.js to the one account in PROXY_UID only (index.ts); it is not part of the public assets. */
export const ADMIN_EXT = `(function () {
  window.XTRA = {
    note: function (x) { return x.via ? ' (mündlich, eingetragen von Ben)' : ''; },
    btn: function (i, by, ap) {
      var set = by.some(function (x) { return x.via === ap.me; });
      return '<button type="button" class="agree" data-x="' + esc(i.id) + '" data-on="' + (set ? '0' : '1') + '">' + (set ? 'Beide zurücknehmen' : 'Beide einverstanden') + '</button>';
    }
  };
  document.addEventListener('click', async function (e) {
    var b = e.target.closest('button[data-x]'); if (!b) return;
    e.stopImmediatePropagation(); b.disabled = true;
    try { await fetch('/api/admin/approve', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.dataset.x, vote: 'both', on: b.dataset.on === '1' }) }); } catch (err) { /* shown again by the reload */ }
    loadPending();
  }, true);
})();
`;
