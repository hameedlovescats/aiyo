/* aiyo! landing — v001 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 960px)');

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const themeBtn = $('[data-theme-toggle]');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);
  const labelTheme = () => { themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode'); };
  labelTheme();
  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('aiyo-theme', next); } catch (e) {}
    labelTheme();
  });
  systemDark.addEventListener('change', labelTheme);

  /* ---------- mobile menu ---------- */
  const menuBtn = $('.menu');
  const sheet = $('#sheet');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.hidden = !open;
  };
  menuBtn.addEventListener('click', () => setMenu(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- current section in nav ---------- */
  const navLinks = $$('.nav a');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- ticker: duplicate for a seamless loop ---------- */
  const track = $('[data-ticker]');
  if (track && !reduced.matches) {
    track.innerHTML += track.innerHTML;
    track.setAttribute('aria-hidden', 'false');
  }

  /* ---------- hero chat demo ---------- */
  const chat = $('[data-demo] .chat');
  const countEl = $('[data-count]');
  const script = [
    { type: 'out photo', text: 'Galle Road, Dehiwala — near the junction', wait: 900 },
    { type: 'typing', wait: 900 },
    { type: 'in', text: 'Got it. Galle Road, Dehiwala. 14 others sent this street this week.', wait: 1600, bump: true },
    { type: 'typing', wait: 700 },
    { type: 'in', text: 'Posted on the Dehiwala–Mt Lavinia board. We’ll check back with you.', wait: 1800 },
    { type: 'time', text: '14 days later', wait: 900 },
    { type: 'in', text: 'Is Galle Road fixed?', wait: 700 },
    { type: 'choice', wait: 1100 },
    { type: 'out', text: 'Yes', wait: 900 },
    { type: 'in done', text: 'Fixed in 16 days. Counted. Thank you.', wait: 3200 },
  ];
  function bubble(step) {
    const el = document.createElement('div');
    el.className = 'bubble ' + step.type;
    if (step.type === 'typing') el.innerHTML = '<i></i><i></i><i></i>';
    else if (step.type === 'choice') el.innerHTML = '<span>Yes</span><span>No</span>';
    else el.textContent = step.text;
    return el;
  }
  function runDemo() {
    if (!chat) return;
    if (reduced.matches) {
      chat.innerHTML = '';
      script.filter((s) => s.type !== 'typing').forEach((s) => chat.appendChild(bubble(s)));
      countEl.textContent = '15';
      return;
    }
    let i = 0, timer;
    const tick = () => {
      if (i === 0) { chat.innerHTML = ''; countEl.textContent = '14'; }
      const step = script[i];
      const prevTyping = chat.querySelector('.typing');
      if (prevTyping) prevTyping.remove();
      chat.appendChild(bubble(step));
      if (step.type === 'choice') {
        // "tap" Yes after a beat
        setTimeout(() => { const y = chat.querySelector('.choice span'); if (y) y.style.background = 'rgba(255,255,255,.18)'; }, 600);
      }
      if (step.bump) setTimeout(() => { countEl.textContent = '15'; countEl.classList.remove('bump'); void countEl.offsetWidth; countEl.classList.add('bump'); }, 500);
      // keep at most 7 bubbles visible
      while (chat.children.length > 7) chat.removeChild(chat.firstChild);
      i = (i + 1) % script.length;
      timer = setTimeout(tick, step.wait);
    };
    tick();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer); else { clearTimeout(timer); timer = setTimeout(tick, 400); }
    });
  }
  runDemo();

  /* ---------- problem dots ---------- */
  const dots = $('[data-dots]');
  if (dots) {
    const cap = dots.querySelector('figcaption');
    const frag = document.createDocumentFragment();
    for (let k = 0; k < 400; k++) {
      const s = document.createElement('span');
      s.style.animationDelay = (k * 4) + 'ms';
      frag.appendChild(s);
    }
    dots.insertBefore(frag, cap);
    onSeen(dots, () => dots.classList.add('is-seen'));
  }

  /* ---------- scoreboard bars ---------- */
  const rows = $$('.board-row[data-bar]');
  rows.forEach((r) => { if (Number(r.dataset.bar) < 30) r.classList.add('is-low'); });
  onSeen($('.board-table'), () => rows.forEach((r) => r.querySelector('.bar i').style.setProperty('--w', r.dataset.bar + '%')));

  function onSeen(el, fn) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { fn(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
  }

  /* ---------- how it works: scroll-locked tour ---------- */
  const how = $('.how');
  const steps = $$('.step');
  const screens = $$('.screen');
  const progress = $('[data-progress]');
  const stepsList = $('[data-steps]');
  let active = 0;
  let current; // mobile: the active step's text

  function setActive(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    if (n === active && steps[n].classList.contains('is-active')) return;
    active = n;
    steps.forEach((s, k) => {
      s.classList.toggle('is-active', k === n);
      const b = s.querySelector('.step-btn');
      if (k === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    screens.forEach((s, k) => s.classList.toggle('is-active', k === n));
    if (progress) progress.style.width = ((n + 1) / steps.length * 100) + '%';
    if (current) current.textContent = steps[n].querySelector('span').textContent;
  }

  // Desktop: progress of the tall section drives the step.
  function onScroll() {
    if (!desktop.matches || !how) return;
    const rect = how.getBoundingClientRect();
    const total = how.offsetHeight - window.innerHeight;
    const scrolled = -rect.top;
    const p = Math.max(0, Math.min(1, scrolled / total));
    setActive(Math.min(steps.length - 1, Math.floor(p * steps.length)));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // Click/tap a step: desktop scrolls to that step's band; phone just switches.
  steps.forEach((s, k) => {
    s.querySelector('.step-btn').addEventListener('click', () => {
      userTouched = true;
      if (desktop.matches) {
        const total = how.offsetHeight - window.innerHeight;
        const y = how.offsetTop + (k + 0.5) / steps.length * total;
        window.scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
      } else {
        setActive(k);
      }
    });
  });

  // Phone: show the active step's text under the tabs, and auto-advance until tapped.
  let userTouched = false;
  let autoTimer;
  function setupMobile() {
    if (desktop.matches) {
      if (current) { current.remove(); current = null; }
      clearInterval(autoTimer);
      onScroll();
      return;
    }
    if (!current) {
      current = document.createElement('p');
      current.className = 'how-current';
      current.setAttribute('aria-live', 'polite');
      stepsList.after(current);
      current.textContent = steps[active].querySelector('span').textContent;
    }
    clearInterval(autoTimer);
    if (!reduced.matches) {
      autoTimer = setInterval(() => {
        if (userTouched) { clearInterval(autoTimer); return; }
        const r = how.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        setActive((active + 1) % steps.length);
      }, 4500);
    }
  }
  setupMobile();
  desktop.addEventListener('change', setupMobile);
  onScroll();

  /* ---------- WhatsApp placeholder ---------- */
  const wa = $('[data-wa]');
  if (wa && wa.getAttribute('href').includes('[')) {
    wa.addEventListener('click', (e) => {
      e.preventDefault();
      let note = $('#wa-note');
      if (!note) {
        note = document.createElement('p');
        note.id = 'wa-note';
        note.className = 'join-num';
        note.setAttribute('role', 'status');
        note.textContent = 'The WhatsApp number goes live when the pilot starts.';
        wa.after(note);
      }
    });
  }
})();
