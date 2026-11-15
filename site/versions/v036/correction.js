/* aiyoo! v030: the corrections page (correction.html). Sends to /api/correction with the same bot check as the complaint forms.
   Opened from a guide, it fills in which guide (?guide=g12). */
(() => {
  'use strict';
  const form = document.querySelector('[data-corr]');
  if (!form) return;
  const $ = (s) => form.querySelector(s);
  const err = $('[data-c-error]'), sendBtn = $('[data-c-send]'), done = document.querySelector('[data-c-done]');
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const g = new URLSearchParams(location.search).get('guide');
  if (g && /^g\d{1,3}$/.test(g)) $('#c-post').value = 'Guide ' + g + ' (' + location.origin + '/guides/' + g + ')';
  const p = new URLSearchParams(location.search).get('ref');
  if (p && /^[0-9A-F]{8}$/i.test(p)) $('#c-post').value = p.toUpperCase();

  let tsId = null;
  window.aiyoCorrTs = () => {
    if (tsId !== null || !window.turnstile) return;
    tsId = window.turnstile.render($('[data-c-bot]'), { sitekey: LOCAL ? '1x00000000000000000000AA' : '0x4AAAAAAF8cNb5vQs59N7nf', theme: 'dark', size: 'flexible' });
  };
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoCorrTs';
  s.async = true; s.defer = true;
  document.head.appendChild(s);

  const fail = (m, el) => { err.textContent = m; err.hidden = false; if (el) el.focus(); };
  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    err.hidden = true;
    const what = $('#c-what').value.trim(), contact = $('#c-contact').value.trim();
    if (what.length < 10) return fail('Tell us what is wrong: at least a sentence.', $('#c-what'));
    if (contact.length < 5) return fail('Leave a phone number or email so we can reply to you.', $('#c-contact'));
    if (!$('[data-c-true]').checked) return fail('Please tick the box to confirm it’s true.', $('[data-c-true]'));
    const token = window.turnstile && tsId !== null ? window.turnstile.getResponse(tsId) : '';
    if (!token) return fail('The quick bot check is still loading. Wait a moment, then send again.');
    sending = true; sendBtn.disabled = true; sendBtn.textContent = 'Sending…';
    try {
      const r = await fetch('/api/correction', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ want: (form.querySelector('input[name="want"]:checked') || {}).value, post: $('#c-post').value.trim(), what, who: $('#c-who').value, contact,
          urgent: $('[data-c-urgent]').checked, true: true, turnstile: token }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'Something went wrong. Please try again, or email us.');
      document.querySelector('[data-c-ref]').textContent = j.ref;
      form.hidden = true; done.hidden = false; done.classList.add('is-in'); done.focus();
    } catch (ex) {
      fail(ex && ex.message && !/fetch|network/i.test(ex.message) ? ex.message : 'No connection. Check your internet and try again.');
      if (window.turnstile && tsId !== null) window.turnstile.reset(tsId);
    }
    sending = false; sendBtn.disabled = false; sendBtn.textContent = 'Send request';
  });
})();
