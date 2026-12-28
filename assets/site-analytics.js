/* Site-wide page measurement. One file, loaded by every page, so the destination
   is changed here and nowhere else. Runs only on encapsulatorp.com and honours
   Global Privacy Control and Do Not Track. */
(function (w, d) {
  'use strict';
  var container = 'GTM-5F76VBD6';
  if (w.location.hostname !== 'encapsulatorp.com') return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || w.doNotTrack === '1') return;
  if (w.__siteAnalyticsLoaded) return;
  w.__siteAnalyticsLoaded = true;
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag !== 'function') {
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date());
  }
  w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = d.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
  d.head.appendChild(s);
}(window, document));
