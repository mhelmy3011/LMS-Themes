/* Loaded synchronously before CSS: one guarded storage read, no layout work. */
(function () {
  'use strict';
  var root = document.documentElement;
  var key = 'wa-color-mode';
  var system = window.matchMedia('(prefers-color-scheme: dark)');
  var preference = null;
  try { preference = localStorage.getItem(key); } catch (_) {}
  if (preference !== 'dark' && preference !== 'light') preference = null;
  function apply() {
    var mode = preference || (system.matches || root.dataset.theme === 'aero' ? 'dark' : 'light');
    root.dataset.colorMode = mode;
    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-checked', String(mode === 'dark'));
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = mode === 'dark' ? '#0b1628' : '#ffffff';
  }
  apply();
  // View transitions crossfade a single composited snapshot, not every node.
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-theme-toggle]');
    if (!button) return;
    preference = root.dataset.colorMode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(key, preference); } catch (_) {}
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.visibilityState === 'visible') {
      document.startViewTransition(apply);
    } else apply();
  });
  document.addEventListener('DOMContentLoaded', apply, { once: true });
  window.addEventListener('pageshow', apply);
  system.addEventListener('change', function () { if (!preference) apply(); });
  window.addEventListener('storage', function (event) {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
    apply();
  });
})();
