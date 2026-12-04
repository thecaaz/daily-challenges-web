// Sets data-theme before the app renders, to avoid a flash of the wrong theme.
// A file rather than an inline script, so the Content-Security-Policy can stay script-src 'self'.
(function () {
  try {
    var mode = localStorage.getItem('themeMode');
    if (!mode) {
      mode = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', mode);
  } catch (e) {}
})();
