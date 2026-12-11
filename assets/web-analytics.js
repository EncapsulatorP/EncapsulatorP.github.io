// Cloudflare Web Analytics for the production site's public, network-enabled pages.
const optedOut = navigator.globalPrivacyControl === true ||
  navigator.doNotTrack === '1' || window.doNotTrack === '1';
const excludedPage = document.querySelector(
  'meta[http-equiv="content-security-policy" i], meta[name="robots" i][content*="noindex" i], script[data-cf-beacon]'
);

if (location.origin === 'https://encapsulatorp.com' && window.top === window &&
    !location.pathname.startsWith('/qa/') && !optedOut && !excludedPage) {
  const beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.dataset.cfBeacon = JSON.stringify({ token: '1e461602d2cd4a67ad697c31c7d50552' });
  document.body.append(beacon);
}
