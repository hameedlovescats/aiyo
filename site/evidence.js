/* aiyoo! evidence helpers (v032), shared by the website form, the logo pop-up and the app.
   - a small "fingerprint" of each photo (so the team can spot the same picture sent twice)
   - the aiyoo camera: takes the photo inside aiyoo and records when and where, as the phone reports them.
     Useful to the team, but not proof: a phone's clock and location can be changed. */
(() => {
  'use strict';
  const TXT = {
    en: {
      camera: 'Take a photo in aiyoo',
      c_title: 'aiyoo camera', c_shoot: 'Take photo', c_close: 'Close', c_flip: 'Switch camera', c_loc_on: 'Place recorded', c_loc_wait: 'Finding where you are…',
      c_loc_off: 'Place not available. The photo still records the time.', c_no: 'The camera didn’t open. You can choose a photo instead.',
      c_note: 'Photos taken here record the date and place (as your phone reports them). That helps us review faster.', c_badge: 'Taken in aiyoo',
    },
    si: {
      camera: 'aiyoo තුළ ඡායාරූපයක් ගන්න',
      c_title: 'aiyoo කැමරාව', c_shoot: 'ඡායාරූපය ගන්න', c_close: 'වසන්න', c_flip: 'කැමරාව මාරු කරන්න', c_loc_on: 'ස්ථානය සටහන් විය', c_loc_wait: 'ඔබ සිටින තැන සොයමින්…',
      c_loc_off: 'ස්ථානය ලබාගත නොහැක. වේලාව තවමත් සටහන් වේ.', c_no: 'කැමරාව විවෘත නොවීය. ඒ වෙනුවට ඡායාරූපයක් තෝරන්න.',
      c_note: 'මෙහි ගන්නා ඡායාරූපවල දිනය සහ ස්ථානය (ඔබේ දුරකථනය පවසන පරිදි) සටහන් වේ. එය අපට ඉක්මනින් පරීක්ෂා කිරීමට උදව් වේ.', c_badge: 'aiyoo තුළ ගත්',
    },
    ta: {
      camera: 'aiyoo-வில் புகைப்படம் எடுங்கள்',
      c_title: 'aiyoo கேமரா', c_shoot: 'படம் எடு', c_close: 'மூடு', c_flip: 'கேமராவை மாற்று', c_loc_on: 'இடம் பதிவானது', c_loc_wait: 'நீங்கள் இருக்கும் இடத்தைத் தேடுகிறது…',
      c_loc_off: 'இடம் கிடைக்கவில்லை. நேரம் இன்னும் பதிவாகும்.', c_no: 'கேமரா திறக்கவில்லை. பதிலாக ஒரு புகைப்படத்தைத் தேர்ந்தெடுக்கலாம்.',
      c_note: 'இங்கே எடுக்கும் படங்களில் தேதியும் இடமும் (உங்கள் தொலைபேசி காட்டுவது போல்) பதிவாகும். இது விரைவாகச் சரிபார்க்க உதவும்.', c_badge: 'aiyoo-வில் எடுத்தது',
    },
  };
  const tx = (lang, k) => (TXT[lang] && TXT[lang][k]) || TXT.en[k] || k;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 64-bit difference hash: shrink to 9x8 grey, compare each pixel with its right neighbour
  async function dhash(file) {
    try {
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type || '') || !window.createImageBitmap) return null;
      const bmp = await createImageBitmap(file);
      const c = document.createElement('canvas');
      c.width = 9; c.height = 8;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(bmp, 0, 0, 9, 8);
      bmp.close && bmp.close();
      const d = x.getImageData(0, 0, 9, 8).data;
      let bits = '';
      for (let y = 0; y < 8; y++) for (let k = 0; k < 8; k++) {
        const i = (y * 9 + k) * 4, j = i + 4;
        const a = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114, b = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
        bits += a > b ? '1' : '0';
      }
      let hex = '';
      for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
      return hex;
    } catch (e) { return null; }
  }
  async function sha256(blob) {
    try { const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
    catch (e) { return null; }
  }
  // what the browser adds for each file: its fingerprint, plus the aiyoo camera's record if it took the photo
  async function meta(files, caps) {
    const out = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const cap = (caps && caps.get && caps.get(f)) || null;
      const m = { i };
      const h = await dhash(f);
      if (h) m.dhash = h;
      if (cap) Object.assign(m, cap);
      out.push(m);
    }
    return JSON.stringify(out);
  }

  /* ---------- the aiyoo camera ---------- */
  const canCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;
  function camera(lang = 'en') {
    return new Promise((resolve) => {
      if (!canCamera()) { resolve({ error: tx(lang, 'c_no') }); return; }
      const prev = document.activeElement;
      const sc = document.createElement('div');
      sc.className = 'acam';
      sc.setAttribute('role', 'dialog'); sc.setAttribute('aria-modal', 'true'); sc.setAttribute('aria-label', tx(lang, 'c_title'));
      sc.innerHTML = `<video class="acam-v" playsinline muted autoplay></video>
        <div class="acam-top"><button type="button" class="acam-x" data-x aria-label="${esc(tx(lang, 'c_close'))}">✕</button>
          <span class="acam-badge">${esc(tx(lang, 'c_title'))}</span>
          <button type="button" class="acam-flip" data-flip aria-label="${esc(tx(lang, 'c_flip'))}">⟲</button></div>
        <div class="acam-info"><span data-clock></span><span data-loc>${esc(tx(lang, 'c_loc_wait'))}</span></div>
        <div class="acam-bottom"><p>${esc(tx(lang, 'c_note'))}</p><button type="button" class="acam-shoot" data-shoot aria-label="${esc(tx(lang, 'c_shoot'))}"><i></i></button></div>`;
      document.body.appendChild(sc);
      document.documentElement.classList.add('acam-open');
      const video = sc.querySelector('video');
      let stream = null, facing = 'environment', pos = null, watch = null, heading = null, clock = null;
      const locEl = sc.querySelector('[data-loc]'), clockEl = sc.querySelector('[data-clock]');
      const tick = () => { clockEl.textContent = new Date().toLocaleString(lang === 'en' ? 'en-GB' : lang + '-LK', { dateStyle: 'medium', timeStyle: 'medium' }); };
      tick(); clock = setInterval(tick, 1000);
      const onHead = (e) => {
        const h = typeof e.webkitCompassHeading === 'number' ? e.webkitCompassHeading : e.absolute && typeof e.alpha === 'number' ? (360 - e.alpha) % 360 : null;
        if (h != null && Number.isFinite(h)) heading = Math.round(h);
      };
      addEventListener('deviceorientationabsolute', onHead);
      addEventListener('deviceorientation', onHead);
      if (navigator.geolocation) {
        watch = navigator.geolocation.watchPosition((p) => {
          pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
          locEl.textContent = tx(lang, 'c_loc_on') + ` (±${Math.round(p.coords.accuracy)} m)`;
          locEl.classList.add('is-on');
        }, () => { locEl.textContent = tx(lang, 'c_loc_off'); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
      } else locEl.textContent = tx(lang, 'c_loc_off');
      const start = async () => {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false });
          video.srcObject = stream;
          await video.play().catch(() => {});
        } catch (e) { finish({ error: tx(lang, 'c_no') }); }
      };
      const finish = (v) => {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (watch != null) navigator.geolocation.clearWatch(watch);
        clearInterval(clock);
        removeEventListener('deviceorientationabsolute', onHead);
        removeEventListener('deviceorientation', onHead);
        removeEventListener('keydown', onKey);
        sc.remove();
        document.documentElement.classList.remove('acam-open');
        if (prev && prev.focus) prev.focus();
        resolve(v);
      };
      const onKey = (e) => { if (e.key === 'Escape') finish(null); };
      addEventListener('keydown', onKey);
      sc.addEventListener('click', async (e) => {
        if (e.target.closest('[data-x]')) { finish(null); return; }
        if (e.target.closest('[data-flip]')) { facing = facing === 'environment' ? 'user' : 'environment'; start(); return; }
        if (!e.target.closest('[data-shoot]') || !video.videoWidth) return;
        const at = new Date().toISOString();
        const max = 2048, k = Math.min(1, max / Math.max(video.videoWidth, video.videoHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(video.videoWidth * k); c.height = Math.round(video.videoHeight * k);
        c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
        sc.classList.add('is-flash');
        const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
        if (!blob) { finish({ error: tx(lang, 'c_no') }); return; }
        const file = new File([blob], `aiyo-${at.slice(0, 19).replace(/[:T]/g, '-')}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
        const cap = { inApp: true, at, sha256: await sha256(file) };
        if (pos) Object.assign(cap, { lat: pos.lat, lng: pos.lng, acc: pos.acc });
        if (heading != null) cap.heading = heading;
        finish({ file, cap });
      });
      start();
      setTimeout(() => { const b = sc.querySelector('[data-shoot]'); if (b) b.focus(); }, 50);
    });
  }

  window.AiyoEv = { text: tx, dhash, sha256, meta, camera, canCamera };
})();

/* the aiyoo camera's own look (works on the website and in the app) */
(() => {
  if (document.querySelector('style[data-acam]')) return;
  const st = document.createElement('style');
  st.dataset.acam = '1';
  st.textContent = `
html.acam-open, html.acam-open body { overflow: hidden; }
.acam { position: fixed; inset: 0; z-index: 2147483000; background: #000; color: #F3EBDD; font: 500 15px/1.35 system-ui, sans-serif; }
.acam-v { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.acam-top { position: absolute; top: max(12px, env(safe-area-inset-top)); left: 12px; right: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.acam-top button { width: 48px; height: 48px; border-radius: 50%; border: 0; background: rgba(20,16,18,.6); color: #F3EBDD; font-size: 22px; cursor: pointer; }
.acam-badge { padding: 6px 12px; border-radius: 999px; background: #FFAE2B; color: #141012; font-weight: 700; letter-spacing: .02em; }
.acam-info { position: absolute; top: calc(max(12px, env(safe-area-inset-top)) + 60px); left: 12px; right: 12px; display: grid; gap: 4px; justify-items: start; }
.acam-info span { padding: 4px 10px; border-radius: 8px; background: rgba(20,16,18,.62); font-variant-numeric: tabular-nums; }
.acam-info .is-on { color: #9BE3A8; }
.acam-bottom { position: absolute; bottom: max(18px, env(safe-area-inset-bottom)); left: 12px; right: 12px; display: grid; justify-items: center; gap: 12px; text-align: center; }
.acam-bottom p { margin: 0; max-width: 34ch; padding: 6px 10px; border-radius: 8px; background: rgba(20,16,18,.62); }
.acam-shoot { width: 78px; height: 78px; border-radius: 50%; border: 4px solid #F3EBDD; background: transparent; padding: 5px; cursor: pointer; }
.acam-shoot i { display: block; width: 100%; height: 100%; border-radius: 50%; background: #FFAE2B; transition: transform .12s; }
.acam-shoot:active i { transform: scale(.9); }
.acam button:focus-visible { outline: 3px solid #FFAE2B; outline-offset: 3px; }
.acam.is-flash::after { content: ''; position: absolute; inset: 0; background: #fff; animation: acam-flash .3s ease-out forwards; }
@keyframes acam-flash { from { opacity: .85; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .acam.is-flash::after { animation: none; opacity: 0; } }`;
  document.head.appendChild(st);
})();
