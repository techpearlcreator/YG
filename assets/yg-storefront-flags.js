/*
 * Y.G storefront: honour the admin "Maintenance Mode" switch.
 * When it is ON, a notice bar is shown at the top of every storefront page (the admin portal is never affected).
 */
(function () {
  try {
    if (/^\/admin(\/|$)/.test(location.pathname)) return;
    fetch('/api/admin/data', { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (res) {
        var s = res && res.data && res.data.settings;
        if (!s || s.maintenanceMode !== true) return;
        var bar = document.createElement('div');
        bar.setAttribute('role', 'status');
        bar.style.cssText = 'position:sticky;top:0;z-index:99999;background:#7c2d12;color:#fff;text-align:center;padding:8px 12px;font:600 13px/1.4 system-ui,sans-serif';
        bar.textContent = 'We are updating our catalogue. Some products or prices may change for a short while.';
        document.body.insertBefore(bar, document.body.firstChild);
      })
      .catch(function () {});
  } catch (e) {}
})();
