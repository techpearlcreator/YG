/*
 * Y.G storefront: keep a customer's saved orders in step with the real order status.
 *
 * The storefront keeps each customer's orders in this browser (localStorage "yg-orders-v1").
 * Their tracking timeline used to be guessed from the clock, so it never reflected what the
 * team actually did (packed / shipped / delivered / cancelled). This script asks the server for
 * the real status of every unfinished order (the order id + the customer's own email or phone
 * are required) and stores it as `liveStatus` / `liveAt` on the saved order. The patched
 * storefront bundle (index-yg2.js) reads those two fields.
 */
(function () {
  var KEY = 'yg-orders-v1';
  var FINAL = { delivered: 1 };
  try {
    var raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    var orders = JSON.parse(raw);
    if (!Array.isArray(orders) || !orders.length) return;

    var todo = orders.filter(function (o) {
      if (!o || !o.id || !(o.email || o.phone)) return false;
      if (FINAL[o.liveStatus]) return false;
      if (o.liveStatus === 'cancelled' || (o.resolution && (o.resolution.status === 'cancelled' || o.resolution.status === 'refunded'))) return false;
      return true;
    }).slice(0, 10);
    if (!todo.length) return;

    Promise.all(todo.map(function (o) {
      var contact = o.email || o.phone;
      return fetch('/api/orders/track?id=' + encodeURIComponent(o.id) + '&contact=' + encodeURIComponent(contact), { credentials: 'omit' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    })).then(function (results) {
      var latest;
      try { latest = JSON.parse(window.localStorage.getItem(KEY) || '[]'); } catch (e) { return; }
      var changed = false;
      results.forEach(function (res, i) {
        if (!res || !res.ok || !res.order) return;
        var src = todo[i], srv = res.order;
        for (var j = 0; j < latest.length; j++) {
          if (latest[j].id !== src.id) continue;
          var o = latest[j];
          if (o.liveStatus !== srv.status || (o.liveAt || 0) !== (srv.statusAt || 0)) {
            o.liveStatus = srv.status;
            o.liveAt = srv.statusAt || undefined;
            changed = true;
          }
          if (srv.resolution && !o.resolution) { o.resolution = srv.resolution; changed = true; }
          if (srv.status === 'cancelled') { o.status = 'cancelled'; }
        }
      });
      if (!changed) return;
      window.localStorage.setItem(KEY, JSON.stringify(latest));
      // Reload once so the page renders from the fresh data. Guarded so it can never loop.
      var sig = latest.map(function (o) { return o.id + ':' + (o.liveStatus || '') + ':' + (o.liveAt || ''); }).join('|');
      if (window.sessionStorage.getItem('yg_order_sync_sig') !== sig) {
        window.sessionStorage.setItem('yg_order_sync_sig', sig);
        window.location.reload();
      }
    });
  } catch (e) {}
})();
