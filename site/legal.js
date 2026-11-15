/* aiyoo! v025: Privacy and Terms. The specimen beside the text changes as you read:
   each section of the page switches on the next step (a strike-through, a stamp, a tick). */
(() => {
  'use strict';
  const spec = document.querySelector('[data-spec]');
  if (!spec) return;
  const ids = (spec.dataset.steps || '').split(',').filter(Boolean);
  const pre = spec.dataset.pre || 's';
  const secs = ids.map((id) => { const h = document.getElementById(id); return h ? (h.closest('section') || h) : null; });
  const caps = Array.from(spec.querySelectorAll('.spec-caps li'));
  const dots = Array.from(spec.querySelectorAll('.spec-dots i'));
  const ticks = Array.from(spec.querySelectorAll('[data-t]'));
  // ticks that arrive in the same step land one after another
  const seen = {};
  ticks.forEach((li) => { const k = li.dataset.t; seen[k] = (seen[k] || 0) + 1; li.style.transitionDelay = ((seen[k] - 1) * 0.13) + 's'; });

  let cur = -1;
  function set(n) {
    if (n === cur) return;
    cur = n;
    ids.forEach((_, k) => spec.classList.toggle(pre + (k + 1), k + 1 <= n));
    caps.forEach((c, k) => c.classList.toggle('on', k === n));
    dots.forEach((d, k) => d.classList.toggle('on', k < n));
    ticks.forEach((li) => li.classList.toggle('on', +li.dataset.t <= n));
  }
  let queued = false;
  function measure() {
    queued = false;
    const line = window.innerHeight * 0.58;
    let n = 0;
    secs.forEach((s, k) => { if (s && s.getBoundingClientRect().top < line) n = k + 1; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) n = ids.length;
    set(n);
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  measure();
})();
