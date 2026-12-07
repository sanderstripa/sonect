(() => {
  if (window.parent === window || location.protocol !== 'chrome:' ||
      location.host !== 'webui-browser' || location.pathname !== '/soulu/settings.html') {
    return;
  }
  const shell = window.parent;
  const request = shell.sonectSettingsRequestFor?.(window);
  if (request) window.cefQuery = request;
})();
