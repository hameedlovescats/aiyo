# v012: the complaint form really sends (to /api/complaint on Cloudflare), with a Turnstile bot check.
# Each edit must match exactly once, otherwise nothing is written.
S = r'D:\AIYO\site'
B = r'D:\AIYO\_build'
load = lambda p: open(p, encoding='utf-8', newline='').read()
edits = {}

def swap(t, old, new, label):
    assert t.count(old) == 1, 'not found once: ' + label
    return t.replace(old, new)

# ---- index.html ----
p = S + r'\index.html'
t = load(p)
assert 'data-turnstile' not in t, 'already patched'
t = swap(t, '''      <p class="f-error" data-f-error role="alert" hidden></p>
      <button class="btn btn-amber btn-big" type="submit">Send complaint</button>
      <div class="f-done" data-f-done role="status" hidden>
        <b>Preview only. Nothing was sent.</b>
        <span>When aiyo launches, this goes to our team. We check it before anything is posted, and tell you when it’s live.</span>
      </div>''', '''      <div class="f-bot" data-turnstile aria-label="Quick check that you're not a bot"></div>
      <p class="f-error" data-f-error role="alert" hidden></p>
      <button class="btn btn-amber btn-big" type="submit" data-send>Send complaint</button>
      <div class="f-done" data-f-done role="status" tabindex="-1" hidden>
        <b data-done-title>Sent. Thank you.</b>
        <span data-done-text>Our team checks every complaint before anything is posted. If you left a phone number or email, we’ll tell you when it’s live.</span>
      </div>''', 'index form end')
t = swap(t, '<script src="app.js?v=', '<script>window.AIYO_TURNSTILE_KEY = "0x4AAAAAAF8cNb5vQs59N7nf";</script>\n<script src="app.js?v=', 'index app.js tag')
edits[p] = t

# ---- app.js: submit handler ----
p = S + r'\app.js'
t = load(p)
t = swap(t, "  /* ---------- the complaint form (preview: nothing leaves this computer) ---------- */",
         "  /* ---------- the complaint form: sends to /api/complaint (Cloudflare), with a Turnstile bot check ---------- */", 'app comment')
old_submit = t[t.index("    form.addEventListener('submit', (e) => {"):t.index("  /* ---------- guides page: search and filter ---------- */")]
new_submit = '''    // bot check (Cloudflare Turnstile). On this laptop's preview it uses Cloudflare's always-pass test key.
    const tsBox = $('[data-turnstile]', form);
    const LOCAL = /^(127\\.0\\.0\\.1|localhost)$/.test(location.hostname);
    let tsId = null;
    const tsRender = () => {
      if (!tsBox || !window.turnstile || tsId !== null) return;
      tsId = window.turnstile.render(tsBox, {
        sitekey: LOCAL ? '1x00000000000000000000AA' : window.AIYO_TURNSTILE_KEY,
        theme: 'dark', size: 'flexible', 'response-field-name': 'cf-turnstile-response',
      });
    };
    window.aiyoTurnstileReady = tsRender;
    if (tsBox && !document.querySelector('script[data-ts]')) {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';
      s.async = true; s.defer = true; s.dataset.ts = '1';
      document.head.appendChild(s);
    }

    const sendBtn = $('[data-send]', form);
    const doneTitle = $('[data-done-title]', form), doneText = $('[data-done-text]', form);
    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      stopRec();
      let msg = '';
      if (!what.value.trim() && !voice) msg = 'Tell us what happened: type it or record a voice note.';
      else if (what.value.trim() && what.value.trim().length < 10 && !voice) msg = 'Tell us a little more: at least a sentence.';
      else if (!$('[data-true]', form).checked) msg = 'Please tick the box to confirm it’s true.';
      else if (files.length > 6) msg = 'Please attach up to 6 files.';
      else if (files.reduce((a, f) => a + f.size, voice ? voice.size : 0) > 90 * 1048576) msg = 'That’s too much to send at once. Keep attachments under 90 MB in total.';
      err.hidden = !msg; err.textContent = msg;
      done.hidden = true;
      if (msg) { (what.value.trim() || voice ? $('[data-true]', form) : what).focus(); return; }

      const fd = new FormData(form);
      fd.delete('proof');
      files.forEach((f) => fd.append('proof', f, f.name));
      if (voice) fd.append('voice', voice, 'voice-note.' + ((voice.type.split('/')[1] || 'webm').split(';')[0]));
      sending = true;
      sendBtn.disabled = true;
      const label = sendBtn.textContent;
      sendBtn.textContent = 'Sending…';
      let out = null;
      try {
        const r = await fetch('/api/complaint', { method: 'POST', body: fd });
        out = await r.json().catch(() => null);
        if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || (r.status === 404 || r.status === 501 ? 'Sending only works on the live site, not this preview.' : 'Something went wrong. Please try again.'));
      } catch (ex) {
        err.textContent = ex && ex.message && !/fetch|network/i.test(ex.message) ? ex.message : 'No connection. Check your internet and try again.';
        err.hidden = false;
        err.focus && err.focus();
        out = null;
      }
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      if (window.turnstile && tsId !== null) window.turnstile.reset(tsId);
      if (!out) return;
      doneTitle.textContent = 'Sent. Your reference is ' + out.ref + '.';
      doneText.textContent = (out.failed ? out.failed + ' attachment' + (out.failed > 1 ? 's' : '') + ' didn’t upload, but your complaint was saved. ' : '')
        + 'Our team checks every complaint before anything is posted. If you left a phone number or email, we’ll tell you when it’s live.';
      done.hidden = false;
      form.reset();
      files = []; drawFiles();
      if (voice) recDel.click();
      done.focus({ preventScroll: true });
      done.scrollIntoView({ block: 'nearest', behavior: ANIM ? 'smooth' : 'auto' });
    });
  }

'''
t = t.replace(old_submit, new_submit)
edits[p] = t

# ---- styles: room for the bot check ----
p = S + r'\\styles.css'.replace('\\\\', '\\')
t = load(p)
assert '.f-bot' not in t
t += '''
/* v012 — bot check above the Send button */
.f-bot { min-height: 65px; margin: 6px 0 2px; }
.f-bot:empty { min-height: 0; margin: 0; }
[data-send][disabled] { opacity: .7; cursor: progress; }
'''
edits[p] = t

# ---- make_deploy.py: security headers merged with the other assistant's stricter set, plus Turnstile ----
p = B + r'\make_deploy.py'
t = load(p)
old_h = t[t.index("open(os.path.join(OUT, '_headers')"):t.index("open(os.path.join(OUT, '404.html')")]
new_h = """open(os.path.join(OUT, '_headers'), 'w', newline='\\n').write('''/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'
''')

"""
t = t.replace(old_h, new_h)
edits[p] = t

for p, t in edits.items():
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('updated', p)
