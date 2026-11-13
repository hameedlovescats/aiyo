// Cookie consent for Google Analytics and the Meta Pixel.
// Nothing from Google or Meta loads until the visitor taps "Accept". The choice is remembered on this device,
// and "Cookie settings" at the bottom of every page lets them change it. Browsers that send Global Privacy Control
// are treated as "No" without asking.
// Only page views are measured: no form contents and no "complaint sent" events ever go to Google or Meta.
(function () {
  var GA_ID = 'G-85WY088T8P';
  var META_PIXEL_ID = '1160409472991011'; // paste the Meta Pixel ID here once it exists (Meta Events Manager → Data sources)
  var KEY = 'aiyo-consent-v1';
  var names = ['Google Analytics'].concat(META_PIXEL_ID ? ['Meta'] : []);

  var read = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var save = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  var loaded = false;

  function loadTrackers() {
    if (loaded) return;
    loaded = true;
    if (GA_ID) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    }
    if (META_PIXEL_ID) {
      /* standard Meta Pixel loader */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
        s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('set', 'autoConfig', false, META_PIXEL_ID); // no automatic button or form scraping
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
    }
  }

  function clearCookies() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_fbp|_fbc)/.test(n)) {
        var host = location.hostname;
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  var bar = null;
  function hide() { if (bar) bar.hidden = true; }
  function choose(v) {
    var before = read();
    save(v);
    hide();
    if (v === 'yes') loadTrackers();
    else if (before === 'yes') { clearCookies(); location.reload(); }
  }
  function show() {
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'cc';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Cookie choice');
      bar.innerHTML = '<p><b>Cookies?</b> With your OK, we use ' + names.join(' and ') + ' to count visits and see which pages help. '
        + 'Nothing you write or upload in a complaint is shared. <a href="' + (/\/privacy(\.html)?$/.test(location.pathname) ? '#cookies' : '/privacy.html#cookies') + '">Privacy</a></p>'
        + '<div class="cc-btns"><button type="button" class="btn btn-line" data-cc="no">No thanks</button>'
        + '<button type="button" class="btn btn-amber" data-cc="yes">Accept</button></div>';
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cc]');
        if (b) choose(b.getAttribute('data-cc'));
      });
      document.body.appendChild(bar);
    }
    bar.hidden = false;
  }

  function settingsLink() {
    var nav = document.querySelector('.foot-links');
    if (!nav || nav.querySelector('.foot-cc')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'foot-cc';
    b.textContent = 'Cookie settings';
    b.addEventListener('click', show);
    nav.appendChild(b);
  }

  function start() {
    settingsLink();
    var c = read();
    if (c === 'yes') loadTrackers();
    else if (c === null) {
      if (navigator.globalPrivacyControl === true) { save('no'); return; }
      setTimeout(show, 1500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
