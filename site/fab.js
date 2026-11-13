/* aiyo! v026 (first built in v025): the floating "Send a complaint" button (the "!" from the logo) and the quick complaint slip.
   On every website page (not the app). The button sits bottom right; tapping it opens a short form that
   sends to the same place as the full form (/api/complaint), with the same bot check. */
(() => {
  'use strict';
  if (document.querySelector('.fab')) return;
  const TS_KEY = '0x4AAAAAAF8cNb5vQs59N7nf'; // Cloudflare Turnstile site key (public, same as the full form)
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const HOME = !!document.querySelector('.story');
  const ANIM = document.documentElement.classList.contains('anim');
  // Trial (v026): with ?logo=1 in the address, the "!" flies out of the logo to become the button, and the two beat together.
  const logoBang = document.querySelector('.logo .logo-bang');
  const FLY = ANIM && !!logoBang && /[?&]logo=1(&|$)/.test(location.search);
  let live = false, flying = false;
  const guide = (location.pathname.match(/\/guides\/(g\d{1,3})(?:\.html)?$/) || [])[1] || '';
  const fullForm = HOME ? '#send' : '/#send';

  const wrap = document.createElement('div');
  wrap.className = 'fab-wrap';
  wrap.innerHTML = `
<section class="slip" id="slip" role="dialog" aria-label="Send a complaint" data-lenis-prevent hidden>
  <div class="slip-top"><span>Complaint slip</span><span data-slip-no>One minute</span></div>
  <div class="slip-in">
    <h2 class="slip-h">What’s not getting fixed?</h2>
    <form class="cform slip-form" novalidate>
      <div class="f-block">
        <label class="f-label" for="q-what">What happened?</label>
        <textarea id="q-what" name="what" rows="3" placeholder="For example: No water on our street for five days. Nobody answers the phone."></textarea>
      </div>
      <div class="f-block">
        <label class="f-label" for="q-where">Where?</label>
        <input id="q-where" name="where" type="text" autocomplete="off" placeholder="Street and town, or the office’s name">
      </div>
      <details class="slip-extra">
        <summary>Add a photo or your contact <small>optional</small></summary>
        <div class="slip-extra-in">
          <label class="slip-add"><input type="file" multiple accept="image/*,video/*,.pdf" data-q-files aria-label="Add photos or videos">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/></svg>
            <span data-q-count>Add photos or videos</span></label>
          <input id="q-contact" name="contact" type="text" autocomplete="tel" aria-label="Phone or email, never posted" placeholder="Phone or email (never posted)">
        </div>
      </details>
      <label class="f-check"><input type="checkbox" data-q-true> <span>This is true, as far as I know.</span></label>
      <div class="f-bot" data-q-bot role="group" aria-label="Quick check that you're not a bot"></div>
      <p class="f-error" data-q-error role="alert" hidden></p>
      <button class="btn btn-amber slip-send" type="submit">Send complaint</button>
      <p class="f-legal">By sending, you agree to our <a href="/terms.html">terms</a> and <a href="/privacy.html">privacy page</a>. For a voice note, use the <a href="${fullForm}" data-slip-full>full form</a>.</p>
    </form>
    <div class="slip-done" data-q-done tabindex="-1" hidden>
      <div class="slip-stamp" aria-hidden="true"><span>RECEIVED</span><small data-q-date></small></div>
      <p class="slip-ref">Your reference is <b data-q-ref></b></p>
      <p data-q-donetext></p>
      <button class="btn btn-line" type="button" data-q-again>Send another</button>
    </div>
    <nav class="slip-more" aria-label="More">
      <a href="/guides.html">Find the right office</a>
      <a href="/app/#/mine">Follow a complaint</a>
    </nav>
  </div>
</section>
<button class="fab" type="button" aria-expanded="false" aria-controls="slip" aria-label="Send a complaint">
  <svg class="fab-ring" viewBox="0 0 56 56" aria-hidden="true" focusable="false"><circle class="fr-base" cx="28" cy="28" r="27"/><circle class="fr-run" cx="28" cy="28" r="27"/></svg>
  <span class="fab-ink" aria-hidden="true"></span>
  <span class="fab-core" aria-hidden="true"><i>!</i></span>
  <span class="fab-label" aria-hidden="true">Send a complaint</span>
</button>`;
  document.body.appendChild(wrap);

  const $ = (s) => wrap.querySelector(s);
  const fab = $('.fab'), slip = $('.slip'), form = $('.slip-form'), bang = $('.fab-core i');
  const what = $('#q-what'), err = $('[data-q-error]'), done = $('[data-q-done]'), sendBtn = $('.slip-send');
  const fileInput = $('[data-q-files]'), count = $('[data-q-count]'), botBox = $('[data-q-bot]');
  let files = [];

  /* ---------- open / close ---------- */
  const isOpen = () => !slip.hidden;
  function open() {
    slip.hidden = false;
    fab.classList.add('is-open');
    fab.classList.remove('is-hint');
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Close');
    bang.textContent = '×';
    botCheck();
    if (!done.hidden) done.focus({ preventScroll: true }); else what.focus({ preventScroll: true });
  }
  function close(refocus) {
    slip.hidden = true;
    fab.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-label', 'Send a complaint');
    bang.textContent = '!';
    if (refocus) fab.focus({ preventScroll: true });
  }
  fab.addEventListener('click', () => (isOpen() ? close(false) : open()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(true); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !wrap.contains(e.target) && !e.target.closest('.cc')) close(false); });
  $('[data-slip-full]').addEventListener('click', () => close(false));

  // a short hint the first time on each visit, and shown once per visit
  try {
    if (!sessionStorage.getItem('aiyo-fab-hint')) {
      sessionStorage.setItem('aiyo-fab-hint', '1');
      setTimeout(() => { if (!isOpen()) fab.classList.add('is-hint'); }, 2600);
      setTimeout(() => fab.classList.remove('is-hint'), 6600);
    }
  } catch (e) { /* private mode */ }
  // The button never sits on top of the page's own buttons and links: it waits while the opening screen of the home page,
  // the full form, the footer or the phone menu is on screen.
  const away = { top: false, form: false, foot: false, menu: false };
  const setAway = () => { fab.classList.toggle('is-away', (away.top || away.form || away.foot || away.menu) && !isOpen()); arrive(); };
  if (HOME) {
    const onTop = () => { const t = window.scrollY < window.innerHeight * 0.6; if (t !== away.top) { away.top = t; setAway(); } };
    window.addEventListener('scroll', onTop, { passive: true });
    onTop();
  }
  if ('IntersectionObserver' in window) {
    const big = document.querySelector('[data-cform]');
    if (big) new IntersectionObserver((en) => { away.form = en.some((x) => x.isIntersecting); setAway(); }, { rootMargin: '-25% 0px -25% 0px' }).observe(big);
    const foot = document.querySelector('.foot-row');
    if (foot) new IntersectionObserver((en) => { away.foot = en.some((x) => x.isIntersecting); setAway(); }).observe(foot);
  }
  const sheet = document.getElementById('sheet');
  if (sheet && 'MutationObserver' in window) {
    new MutationObserver(() => { away.menu = !sheet.hidden; if (away.menu && isOpen()) close(false); setAway(); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  }

  /* ---------- switching on: straight away, or (trial) when the "!" lands from the logo ---------- */
  function goLive() {
    if (live) return;
    live = true;
    fab.classList.remove('is-wait');
    fab.classList.add('is-live');
    if (FLY) logoBang.classList.add('is-sync');
  }
  function launch() {
    flying = true;
    const from = logoBang.getBoundingClientRect(), to = fab.getBoundingClientRect();
    const fly = document.createElement('span');
    fly.className = 'fab-fly';
    fly.textContent = '!';
    fly.setAttribute('aria-hidden', 'true');
    fly.style.fontSize = getComputedStyle(logoBang).fontSize;
    fly.style.left = from.left + 'px';
    fly.style.top = from.top + 'px';
    document.body.appendChild(fly);
    const r = fly.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (r.left + r.width / 2), dy = to.top + to.height / 2 - (r.top + r.height / 2);
    const end = parseFloat(getComputedStyle(fab.querySelector('.fab-core i')).fontSize) / parseFloat(fly.style.fontSize);
    // a curve: across the page first, then down into the corner
    const cx = dx * 0.8, cy = -Math.min(70, Math.abs(dy) * 0.12), frames = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14, u = 1 - t;
      const x = 2 * u * t * cx + t * t * dx, y = 2 * u * t * cy + t * t * dy;
      const sc = 1 + Math.sin(Math.PI * t) * 0.9 + (end - 1) * t;
      frames.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')' });
    }
    const an = fly.animate(frames, { duration: 1050, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' });
    an.onfinish = an.oncancel = () => { fly.remove(); goLive(); };
  }
  function arrive() {
    if (live || flying || fab.classList.contains('is-away')) return;
    if (!FLY) { goLive(); return; }
    // on a phone, wait until the cookie notice has been answered (the button is hidden until then)
    if (window.innerWidth < 600 && document.querySelector('.cc:not([hidden])')) { setTimeout(arrive, 800); return; }
    launch();
  }
  if (FLY) { fab.classList.add('is-wait'); setTimeout(arrive, 1900); } else goLive();

  /* ---------- files ---------- */
  fileInput.addEventListener('change', () => {
    files = files.concat(Array.from(fileInput.files)).slice(0, 6);
    fileInput.value = '';
    count.textContent = files.length ? files.length + (files.length === 1 ? ' file added' : ' files added') + '. Add more' : 'Add photos or videos';
  });

  /* ---------- bot check (Cloudflare Turnstile), loaded the first time the slip opens ---------- */
  let tsId = null, tsWait = null;
  function botCheck() {
    if (tsId !== null || tsWait) return;
    if (!document.querySelector('script[data-ts]')) {
      window.aiyoTurnstileReady = window.aiyoTurnstileReady || function () {};
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';
      s.async = true; s.defer = true; s.dataset.ts = '1';
      document.head.appendChild(s);
    }
    tsWait = setInterval(() => {
      if (!window.turnstile || !window.turnstile.render) return;
      clearInterval(tsWait); tsWait = null;
      tsId = window.turnstile.render(botBox, { sitekey: LOCAL ? '1x00000000000000000000AA' : TS_KEY, theme: 'dark', size: 'flexible' });
    }, 200);
  }

  /* ---------- send ---------- */
  let sending = false;
  const fail = (msg, el) => { err.textContent = msg; err.hidden = false; if (el) el.focus(); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    const text = what.value.trim();
    const ok = $('[data-q-true]');
    err.hidden = true;
    if (!text) return fail('Tell us what happened.', what);
    if (text.length < 10) return fail('Tell us a little more: at least a sentence.', what);
    if (!ok.checked) return fail('Please tick the box to confirm it’s true.', ok);
    if (files.reduce((a, f) => a + f.size, 0) > 90 * 1048576) return fail('That’s too much to send at once. Keep attachments under 90 MB in total.');
    const token = window.turnstile && tsId !== null ? window.turnstile.getResponse(tsId) : '';
    if (!token) { botCheck(); return fail('The quick bot check is still loading. Wait a moment, then send again.'); }

    const fd = new FormData();
    fd.append('what', text);
    fd.append('where', $('#q-where').value.trim());
    fd.append('contact', $('#q-contact').value.trim());
    fd.append('true', 'on');
    fd.append('cf-turnstile-response', token);
    if (guide) fd.append('guide', guide);
    files.forEach((f) => fd.append('proof', f, f.name));

    sending = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending…';
    let out = null;
    try {
      const r = await fetch('/api/complaint', { method: 'POST', body: fd });
      out = await r.json().catch(() => null);
      if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || (r.status === 404 || r.status === 501 ? 'Sending only works on the live site, not this preview.' : 'Something went wrong. Please try again.'));
    } catch (ex) {
      out = null;
      fail(ex && ex.message && !/fetch|network/i.test(ex.message) ? ex.message : 'No connection. Check your internet and try again.');
    }
    sending = false;
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send complaint';
    if (window.turnstile && tsId !== null) window.turnstile.reset(tsId);
    if (!out) return;

    $('[data-q-ref]').textContent = out.ref;
    $('[data-slip-no]').textContent = 'No. ' + out.ref;
    $('[data-q-date]').textContent = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    $('[data-q-donetext]').textContent = (out.failed ? out.failed + ' attachment' + (out.failed > 1 ? 's' : '') + ' didn’t upload, but your complaint was saved. ' : '')
      + 'Our team checks every complaint before anything is posted. If you left a phone number or email, we’ll tell you when it’s live.';
    form.reset();
    files = [];
    count.textContent = 'Add photos or videos';
    form.hidden = true;
    done.hidden = false;
    done.classList.remove('is-in');
    void done.offsetWidth;
    done.classList.add('is-in');
    done.focus({ preventScroll: true });
    slip.scrollTop = 0;
  });
  $('[data-q-again]').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    $('[data-slip-no]').textContent = 'One minute';
    what.focus({ preventScroll: true });
  });
})();
