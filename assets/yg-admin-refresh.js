/*
 * Y.G admin portal: reload once right after a successful sign-in.
 * The portal loads its data when the page opens (before sign-in), when only public data is
 * available. Reloading after sign-in makes it load the full, authenticated dataset (orders,
 * inquiries, users...) instead of showing stale placeholder data.
 */
(function () {
  try {
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      orig.apply(this, arguments);
      if (this === window.sessionStorage && key === 'yg_admin_token' && value) {
        if (window.sessionStorage.getItem('yg_admin_reloaded_for') === value) return;
        orig.call(window.sessionStorage, 'yg_admin_reloaded_for', value);
        setTimeout(function () { window.location.reload(); }, 700);
      }
    };
  } catch (e) {}
})();
