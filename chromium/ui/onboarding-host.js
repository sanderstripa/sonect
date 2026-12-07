(() => {
  if (window.parent === window || location.protocol !== 'chrome:' ||
      location.host !== 'webui-browser' || location.pathname !== '/soulu/onboarding.html') return;
  const request = window.parent.sonectOnboardingRequestFor?.(window);
  if (request) window.cefQuery = request;
})();
