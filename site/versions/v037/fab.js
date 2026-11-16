/* aiyoo! v030 (first built in v027): the logo is the button. v030: voice notes in the slip.
   The logo stays where it always is, in the header, which stays at the top of the screen as you scroll.
   "aiyoo" still takes you to the home page (or back to the top on the home page). Its "!" is now a button:
   a line runs round the logo's outline and the "!" gives a small shout once a lap. Tapping it opens the quick
   complaint slip in the middle of the screen; tapping outside it, the ×, or Escape closes it.
   The slip sends to the same place as the full form (/api/complaint), with the same bot check. */
(() => {
  'use strict';
  if (document.querySelector('.logo-fab')) return;
  const TS_KEY = '0x4AAAAAAF8cNb5vQs59N7nf'; // Cloudflare Turnstile site key (public, same as the full form)
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const HOME = !!document.querySelector('.story');
  const logo = document.querySelector('.hdr .logo');
  const logoBang = logo && logo.querySelector('.logo-bang');
  if (!logo || !logoBang) return;
  const guide = (location.pathname.match(/\/guides\/(g\d{1,3})(?:\.html)?$/) || [])[1] || '';
  const fullForm = HOME ? '#send' : '/#send';

  // the "!" leaves the home link and becomes its own button, right where it was
  const lw = document.createElement('span');
  lw.className = 'logo-wrap';
  logo.before(lw);
  lw.appendChild(logo);
  logoBang.remove();
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'logo-fab logo-word';
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'slip');
  fab.setAttribute('aria-label', 'Send a complaint');
  fab.innerHTML = '<i class="fab-bang" aria-hidden="true">!</i><span class="shout" aria-hidden="true"><b></b><b></b><b></b></span><span class="logo-tip" aria-hidden="true">Send a complaint</span>';
  lw.appendChild(fab);
  // the outline round the logo, and the line that runs round it
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('class', 'logo-ring');
  ring.setAttribute('aria-hidden', 'true');
  ring.setAttribute('focusable', 'false');
  ring.innerHTML = '<rect class="lr-base" pathLength="100"/><rect class="lr-run" pathLength="100"/><rect class="lr-glow" pathLength="100"/>';
  lw.prepend(ring);
  const fitRing = () => {
    const w = lw.offsetWidth, h = lw.offsetHeight;
    if (!w || !h) return;
    ring.setAttribute('viewBox', `0 0 ${w} ${h}`);
    ring.querySelectorAll('rect').forEach((r) => {
      r.setAttribute('x', 0.75); r.setAttribute('y', 0.75); r.setAttribute('width', w - 1.5); r.setAttribute('height', h - 1.5);
      r.setAttribute('rx', (h - 1.5) / 2); r.setAttribute('ry', (h - 1.5) / 2);
    });
  };
  fitRing();
  if ('ResizeObserver' in window) new ResizeObserver(fitRing).observe(lw); else window.addEventListener('resize', fitRing);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRing);
  // the home link keeps its name ("aiyoo! — home"), so screen readers hear the same logo as before

  const wrap = document.createElement('div');
  wrap.className = 'fab-wrap';
  wrap.innerHTML = `
<div class="slip-back" data-slip-back hidden></div>
<section class="slip" id="slip" role="dialog" aria-modal="true" aria-label="Send a complaint" data-lenis-prevent hidden>
  <div class="slip-top"><span>Complaint slip</span><span class="slip-top-r"><span data-slip-no>One minute</span><button class="slip-x" type="button" data-slip-x aria-label="Close">×</button></span></div>
  <div class="slip-in">
    <h2 class="slip-h">What’s not getting fixed?</h2>
    <form class="cform slip-form" novalidate>
      <div class="f-block">
        <label class="f-label" for="q-what">What happened?</label>
        <textarea id="q-what" name="what" rows="3" placeholder="For example: No water on our street for five days. Nobody answers the phone."></textarea>
        <div class="voice" data-q-voice>
          <button class="voice-btn voice-mic" type="button" data-q-rec aria-pressed="false" title="Record a voice note"><svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg><span class="voice-stop" aria-hidden="true"></span><span class="sr-only" data-q-rec-label>Record a voice note</span></button>
          <span class="voice-time" data-q-rec-time aria-live="polite"></span>
          <audio class="voice-audio" data-q-rec-audio controls hidden></audio>
          <button class="voice-del" type="button" data-q-rec-del hidden>Delete</button>
        </div>
      </div>
      <div class="f-block">
        <label class="f-label" for="q-where">Where?</label>
        <input id="q-where" name="where" type="text" autocomplete="off" placeholder="Street and town, or the office’s name">
      </div>
      <details class="slip-extra" open>
        <summary>Add evidence and your contact <small>photos help most</small></summary>
        <div class="slip-extra-in">
          <button class="slip-add slip-cam" type="button" data-q-cam hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>Take a photo in aiyoo</span></button>
          <label class="slip-add"><input type="file" multiple accept="image/*,video/*,.pdf" data-q-files aria-label="Add photos or videos">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/></svg>
            <span data-q-count>Add photos or videos</span></label>
          <input id="q-contact" name="contact" type="text" autocomplete="tel" aria-label="Phone or email, never posted" placeholder="Phone or email (never posted)">
        </div>
      </details>
      <div class="f-block" data-q-no-evidence>
        <label class="f-label" for="q-evidence-reason">I can’t add supporting evidence — why?</label>
        <select id="q-evidence-reason" class="select" data-q-evidence-reason>
          <option value="">Choose a reason</option>
          <option value="event_passed">It happened before I could capture it</option>
          <option value="unsafe_or_prohibited">It was unsafe or not allowed to record</option>
          <option value="verbal_only">A phone call or verbal conversation</option>
          <option value="not_photographable">The problem cannot be photographed</option>
          <option value="lost_document">I lost a receipt or document</option>
          <option value="identity_concern">I am worried about being identified</option>
          <option value="other">Other</option>
        </select>
        <label class="f-label" for="q-evidence-detail" data-q-other-label hidden>Explain your reason</label>
        <textarea id="q-evidence-detail" data-q-evidence-detail rows="2" maxlength="400" hidden></textarea>
        <p class="f-hint">Voice recordings describe what happened; they do not independently prove it.</p>
      </div>
      <label class="f-check"><input type="checkbox" data-q-true> <span>This is an honest account as far as I know; AIYOO will review it before any publication.</span></label>
      <div class="f-bot" data-q-bot role="group" aria-label="Quick check that you're not a bot"></div>
      <p class="f-error" data-q-error role="alert" hidden></p>
      <button class="btn btn-amber slip-send" type="submit">Send complaint</button>
      <p class="f-legal">By sending, you agree to our <a href="/terms.html">terms</a> and <a href="/privacy.html">privacy page</a>. Have documents too? Use the <a href="${fullForm}" data-slip-full>full form</a>.</p>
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
</section>`;
  document.body.appendChild(wrap);

  const $ = (s) => wrap.querySelector(s);
  const slip = $('.slip'), form = $('.slip-form'), bang = fab.querySelector('.fab-bang');
  const what = $('#q-what'), err = $('[data-q-error]'), done = $('[data-q-done]'), sendBtn = $('.slip-send');
  const fileInput = $('[data-q-files]'), count = $('[data-q-count]'), botBox = $('[data-q-bot]');
  let files = [];
  // v032: the aiyoo camera and photo fingerprints (evidence.js, loaded the first time the slip opens)
  const caps = new Map(), camBtn = $('[data-q-cam]');
  let evLoading = false;
  function loadEvidence() {
    const ready = () => { if (window.AiyoEv && window.AiyoEv.canCamera()) camBtn.hidden = false; };
    if (window.AiyoEv) { ready(); return; }
    if (evLoading) return;
    evLoading = true;
    const sc = document.createElement('script');
    sc.src = '/evidence.js?v=032'; sc.defer = true; sc.onload = ready;
    document.head.appendChild(sc);
  }

  /* ---------- the slip: open / close ---------- */
  const isOpen = () => !slip.hidden;
  const back = $('[data-slip-back]');
  const stopScroll = (e) => e.preventDefault();
  function open() {
    setMenuClosed();
    slip.hidden = false;
    back.hidden = false;
    lw.classList.add('is-open');
    lw.classList.remove('is-hint');
    fab.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('slip-on');
    botCheck();
    loadEvidence();
    if (!done.hidden) done.focus({ preventScroll: true }); else what.focus({ preventScroll: true });
  }
  function close(refocus) {
    if (!isOpen()) return;
    if (rec && rec.state === 'recording') rec.stop();   // never leave the microphone on
    slip.hidden = true;
    back.hidden = true;
    lw.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('slip-on');
    if (refocus) fab.focus({ preventScroll: true });
  }
  fab.addEventListener('click', () => (isOpen() ? close(false) : open()));
  back.addEventListener('click', () => close(true));
  back.addEventListener('wheel', stopScroll, { passive: false });
  back.addEventListener('touchmove', stopScroll, { passive: false });
  $('[data-slip-x]').addEventListener('click', () => close(true));
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { close(true); return; }
    // keep Tab inside the slip while it's open
    if (e.key === 'Tab') {
      const f = Array.from(slip.querySelectorAll('a[href], button:not([disabled]), input, textarea, summary, iframe')).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !slip.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !slip.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });
  $('[data-slip-full]').addEventListener('click', () => close(false));
  logo.addEventListener('click', () => close(false));

  // the phone menu and the slip never show at the same time
  const sheet = document.getElementById('sheet');
  const menuBtn = document.querySelector('.hdr .menu');
  function setMenuClosed() { if (sheet && !sheet.hidden && menuBtn) menuBtn.click(); }
  if (sheet && 'MutationObserver' in window) {
    new MutationObserver(() => { if (!sheet.hidden) close(false); }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  }

  // once per visit, a short "Send a complaint" note under the "!"
  try {
    if (!sessionStorage.getItem('aiyo-fab-hint')) {
      sessionStorage.setItem('aiyo-fab-hint', '1');
      setTimeout(() => { if (!isOpen()) lw.classList.add('is-hint'); }, 2400);
      setTimeout(() => lw.classList.remove('is-hint'), 6400);
    }
  } catch (e) { /* private mode */ }

  /* ---------- voice note (v030): recorded in the browser, sent with the slip ---------- */
  const recBtn = $('[data-q-rec]'), recLabel = $('[data-q-rec-label]'), recTime = $('[data-q-rec-time]');
  const recAudio = $('[data-q-rec-audio]'), recDel = $('[data-q-rec-del]');
  let rec = null, chunks = [], voice = null, t0 = 0, tick = null;
  const fmtT = (ms) => { const s2 = Math.floor(ms / 1000); return Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); };
  const MAX_MS = 10 * 60 * 1000;   // ten minutes
  recBtn.addEventListener('click', async () => {
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { recTime.textContent = 'Voice notes need a newer browser.'; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        clearInterval(tick);
        voice = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        recAudio.src = URL.createObjectURL(voice);
        recAudio.hidden = false; recDel.hidden = false;
        recBtn.setAttribute('aria-pressed', 'false');
        recBtn.title = 'Record again'; recLabel.textContent = 'Record again';
        recTime.textContent = fmtT(performance.now() - t0);
      };
      rec.start();
      t0 = performance.now();
      recBtn.setAttribute('aria-pressed', 'true');
      recBtn.title = 'Stop recording'; recLabel.textContent = 'Stop recording';
      recAudio.hidden = true; recDel.hidden = true;
      tick = setInterval(() => {
        const ms = performance.now() - t0;
        recTime.textContent = 'Recording ' + fmtT(ms);
        if (ms > MAX_MS && rec.state === 'recording') rec.stop();
      }, 250);
    } catch (ex) {
      recTime.textContent = 'Microphone not allowed. You can type instead.';
    }
  });
  const clearVoice = () => {
    if (rec && rec.state === 'recording') rec.stop();
    voice = null; recAudio.removeAttribute('src'); recAudio.hidden = true; recDel.hidden = true;
    recBtn.title = 'Record a voice note'; recLabel.textContent = 'Record a voice note'; recTime.textContent = '';
  };
  recDel.addEventListener('click', clearVoice);

  /* ---------- files ---------- */
  const noEvidence = $('[data-q-no-evidence]');
  const reason = $('[data-q-evidence-reason]');
  const detail = $('[data-q-evidence-detail]');
  const otherLabel = $('[data-q-other-label]');
  const reasons = ['event_passed', 'unsafe_or_prohibited', 'verbal_only', 'not_photographable', 'lost_document', 'identity_concern', 'other'];
  function updateEvidence() {
    noEvidence.hidden = files.length > 0;
    const other = !noEvidence.hidden && reason.value === 'other';
    detail.hidden = !other; otherLabel.hidden = !other;
  }
  reason.addEventListener('change', updateEvidence);
  fileInput.addEventListener('change', () => {
    files = files.concat(Array.from(fileInput.files)).slice(0, 6);
    fileInput.value = '';
    count.textContent = files.length ? files.length + (files.length === 1 ? ' file added' : ' files added') + '. Add more' : 'Add photos or videos';
    updateEvidence();
  });
  camBtn.addEventListener('click', async () => {
    const r = await window.AiyoEv.camera('en');
    if (r && r.file) {
      caps.set(r.file, r.cap);
      files = files.concat([r.file]).slice(0, 6);
      count.textContent = files.length + (files.length === 1 ? ' file added' : ' files added') + ' (' + caps.size + ' taken in aiyoo). Add more';
      updateEvidence();
    } else if (r && r.error) fail(r.error);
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
    if (rec && rec.state === 'recording') return fail('Stop the recording first (tap the red button).');
    if (!text && !voice) return fail('Tell us what happened, or record a voice note.', what);
    if (text && text.length < 10 && !voice) return fail('Tell us a little more: at least a sentence.', what);
    if (!files.length && !reasons.includes(reason.value)) return fail('Please choose why you cannot add supporting evidence.', reason);
    if (!files.length && reason.value === 'other' && detail.value.trim().length < 10) return fail('Please explain your reason in a sentence.', detail);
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
    if (!files.length) { fd.append('evidence_reason', reason.value); fd.append('evidence_detail', detail.value.trim()); }
    files.forEach((f) => fd.append('proof', f, f.name));
    if (window.AiyoEv) fd.append('meta', await window.AiyoEv.meta(files, caps));
    if (voice) fd.append('voice', voice, 'voice-note.' + ((voice.type.split('/')[1] || 'webm').split(';')[0]));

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
    $('[data-q-date]').textContent = new Date(out.received_at || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    $('[data-q-donetext]').textContent = (out.failed ? out.failed + ' attachment' + (out.failed > 1 ? 's' : '') + ' didn’t upload, but your complaint was saved. ' : '')
      + 'This confirms receipt for review only; the account has not been independently verified, published or forwarded to any office.';
    form.reset();
    files = []; caps.clear();
    clearVoice();
    count.textContent = 'Add photos or videos';
    updateEvidence();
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
