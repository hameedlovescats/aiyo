/* aiyo! — v003 "The story" */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const ANIM = root.classList.contains('anim');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* =========================================================
     LED dot-matrix board — like the front of a Sri Lankan private bus.
     Text (any script) is rasterised to a low-res grid and drawn as glowing dots.
     ========================================================= */
  const PALETTE = {
    amber: { on: [255, 172, 40], core: [255, 238, 196], off: 'rgba(84, 46, 12, .5)' },
    red: { on: [255, 58, 38], core: [255, 214, 204], off: 'rgba(84, 18, 12, .5)' },
    green: { on: [52, 220, 108], core: [214, 255, 226], off: 'rgba(14, 56, 26, .5)' },
  };
  const FONT = '"Gemunu", "Anek Tamil", sans-serif';

  class Led {
    constructor(canvas, o) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ rows: 24, minPitch: 3, maxPitch: 9, targetCols: 165, color: 'amber', script: [], loopFrom: 0, fit: false, reflect: null, fontScale: .8, baseline: .79 }, o);
      this.cache = new Map();
      this.visible = true;
      this.i = 0; this.t0 = 0; this.stopped = false;
      this.resize();
      let rt;
      window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => this.resize(), 150); });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
      }
    }
    get color() { return PALETTE[this.o.color] || PALETTE.amber; }

    resize() {
      const w = this.c.parentElement.getBoundingClientRect().width || this.c.getBoundingClientRect().width;
      const rows = this.o.rows;
      if (this.o.fit) {
        // token displays: size the dots so the text fits
        const bm = this.bitmap(this.o.script.find((s) => s.text).text);
        this.cols = bm.w + 6;
        this.pitch = Math.max(this.o.minPitch, Math.min(this.o.maxPitch, w / this.cols));
        this.cols = Math.floor(w / this.pitch);
      } else if (this.o.cols) {
        this.pitch = Math.max(this.o.minPitch, Math.min(this.o.maxPitch, Math.floor(this.o.pitchFrom() )));
        this.cols = this.o.cols;
      } else {
        this.pitch = Math.max(this.o.minPitch, Math.min(this.o.maxPitch, Math.floor(w / this.o.targetCols)));
        this.cols = Math.floor(w / this.pitch);
      }
      const cssW = this.o.cols ? this.cols * this.pitch : w;
      const cssH = rows * this.pitch;
      this.c.style.width = cssW + 'px';
      this.c.style.height = cssH + 'px';
      this.c.width = Math.round(cssW * DPR);
      this.c.height = Math.round(cssH * DPR);
      this.ox = Math.floor((cssW - this.cols * this.pitch) / 2);
      this.makeSprites();
      if (this.running && !ANIM) this.renderStatic(); // resizing clears a canvas
    }

    makeSprites() {
      const p = this.pitch * DPR;
      const { on, core, off } = this.color;
      // lit dot with glow
      const s = Math.ceil(p * 3);
      const sp = document.createElement('canvas');
      sp.width = sp.height = s;
      const g = sp.getContext('2d');
      const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      grd.addColorStop(0, `rgba(${core},1)`);
      grd.addColorStop(.13, `rgba(${core},1)`);
      grd.addColorStop(.16, `rgba(${on},1)`);
      grd.addColorStop(.24, `rgba(${on},.55)`);
      grd.addColorStop(.5, `rgba(${on},.12)`);
      grd.addColorStop(1, `rgba(${on},0)`);
      g.fillStyle = grd; g.fillRect(0, 0, s, s);
      this.sprite = sp; this.spriteSize = s;
      // unlit board
      const bg = document.createElement('canvas');
      bg.width = this.c.width; bg.height = this.c.height;
      const b = bg.getContext('2d');
      b.fillStyle = off;
      const r = p * .3;
      for (let y = 0; y < this.o.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          b.beginPath();
          b.arc(this.ox * DPR + x * p + p / 2, y * p + p / 2, r, 0, Math.PI * 2);
          b.fill();
        }
      }
      this.bg = bg;
    }

    bitmap(text) {
      if (this.cache.has(text)) return this.cache.get(text);
      const S = 4, rows = this.o.rows;
      const fs = Math.round(rows * this.o.fontScale * S);
      const m = document.createElement('canvas').getContext('2d');
      m.font = `800 ${fs}px ${FONT}`;
      const w = Math.ceil(m.measureText(text).width / S) + 2;
      const oc = document.createElement('canvas');
      oc.width = w * S; oc.height = rows * S;
      const o = oc.getContext('2d');
      o.font = `800 ${fs}px ${FONT}`;
      o.fillStyle = '#fff';
      o.textBaseline = 'alphabetic';
      o.fillText(text, S, Math.round(rows * S * this.o.baseline));
      const d = o.getImageData(0, 0, oc.width, oc.height).data;
      const bits = new Uint8Array(w * rows);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < w; x++) {
          let a = 0;
          for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) a += d[(((y * S + yy) * oc.width) + x * S + xx) * 4 + 3];
          bits[y * w + x] = a / (S * S) > 100 ? 1 : 0;
        }
      }
      const bm = { w, h: rows, bits };
      this.cache.set(text, bm);
      return bm;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.i = 0; this.t0 = performance.now();
      if (!ANIM) { this.renderStatic(); return; }
      const loop = (t) => {
        if (!this.running) return;
        requestAnimationFrame(loop);
        if (!this.visible || document.hidden) return;
        if (this.last && t - this.last < 22) return; // ~45fps is plenty
        this.last = t;
        this.frame(t);
      };
      requestAnimationFrame(loop);
    }

    renderStatic() {
      const item = this.o.script.find((s) => s.type === 'show') || this.o.script.find((s) => s.text);
      this.draw((x, y) => this.centered(item.text, x, y));
    }

    centered(text, x, y) {
      const bm = this.bitmap(text);
      const off = Math.floor((this.cols - bm.w) / 2);
      const bx = x - off;
      return bx >= 0 && bx < bm.w ? bm.bits[y * bm.w + bx] : 0;
    }

    frame(t) {
      const sc = this.o.script;
      let it = sc[this.i];
      const el = t - this.t0;
      const next = () => { this.i = this.i + 1 >= sc.length ? this.o.loopFrom : this.i + 1; this.t0 = t; };

      if (it.type === 'power') {
        const p = Math.min(1, el / it.ms);
        const target = sc[this.i + 1] && sc[this.i + 1].text;
        this.draw((x, y) => {
          const lit = target ? this.centered(target, x, y) : 0;
          return Math.random() < (lit ? p * 1.4 : (1 - p) * .18) ? 1 : 0;
        });
        if (el > it.ms) next();
      } else if (it.type === 'glitch') {
        const k = 1 - el / it.ms;
        this.draw(() => (Math.random() < .22 * k ? 1 : 0));
        if (el > it.ms) next();
      } else if (it.type === 'show') {
        let on = true;
        if (it.blink && el < it.blink * 420) on = Math.floor(el / 210) % 2 === 0;
        this.draw((x, y) => (on ? this.centered(it.text, x, y) : 0));
        if (el > it.ms) next();
      } else if (it.type === 'scroll') {
        const bm = this.bitmap(it.text);
        const speed = it.speed || 36; // dots per second
        const pos = this.cols - Math.floor((el / 1000) * speed);
        this.draw((x, y) => {
          const bx = x - pos;
          return bx >= 0 && bx < bm.w ? bm.bits[y * bm.w + bx] : 0;
        });
        if (pos < -bm.w) next();
      }
      if (this.o.reflect) this.mirror();
    }

    draw(lit) {
      const ctx = this.ctx;
      const p = this.pitch * DPR;
      const s = this.spriteSize;
      ctx.clearRect(0, 0, this.c.width, this.c.height);
      ctx.drawImage(this.bg, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      const ox = this.ox * DPR;
      for (let y = 0; y < this.o.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (lit(x, y)) ctx.drawImage(this.sprite, ox + x * p + p / 2 - s / 2, y * p + p / 2 - s / 2);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    mirror() {
      const r = this.o.reflect;
      if (!r.ctx) {
        r.ctx = r.el.getContext('2d');
      }
      this.mirrorTick = (this.mirrorTick || 0) + 1;
      if (this.mirrorTick % 2) return;
      const rb = r.el.getBoundingClientRect();
      const cb = this.c.getBoundingClientRect();
      if (r.el.width !== Math.round(rb.width * DPR)) { r.el.width = Math.round(rb.width * DPR); r.el.height = Math.round(rb.height * DPR); }
      const ctx = r.ctx;
      ctx.clearRect(0, 0, r.el.width, r.el.height);
      ctx.save();
      ctx.filter = `blur(${Math.round(6 * DPR)}px)`;
      ctx.globalAlpha = .7;
      ctx.translate((cb.left - rb.left) * DPR, 0);
      ctx.scale(1, -.7);
      ctx.drawImage(this.c, 0, -this.c.height, cb.width * DPR, this.c.height);
      ctx.restore();
    }
  }

  /* =========================================================
     The map of Sri Lanka (25 districts) — built from map.js
     ========================================================= */
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (parent) parent.appendChild(e);
    return e;
  };
  const glow = (defs, id, rgb) => {
    const g = mk('radialGradient', { id }, defs);
    mk('stop', { offset: '0', 'stop-color': `rgb(${rgb})`, 'stop-opacity': '.95' }, g);
    mk('stop', { offset: '.32', 'stop-color': `rgb(${rgb})`, 'stop-opacity': '.38' }, g);
    mk('stop', { offset: '1', 'stop-color': `rgb(${rgb})`, 'stop-opacity': '0' }, g);
  };
  function buildMap(svg, key, withTowns) {
    const M = window.LK_MAP;
    if (!svg || !M) return null;
    svg.setAttribute('viewBox', `0 0 ${M.w} ${M.h}`);
    const defs = mk('defs', {}, svg);
    glow(defs, 'glowA' + key, '255,174,43');
    glow(defs, 'glowG' + key, '54,216,108');
    const gD = mk('g', {}, svg);
    const dists = {};
    M.districts.forEach((d) => { dists[d.n] = mk('path', { d: d.d, class: 'dist' }, gD); });
    const coast = mk('path', { d: M.coast, class: 'coast', pathLength: '1' }, svg);
    const gDots = mk('g', {}, svg);
    const dots = M.dots.map((p, i) => {
      const g = mk('g', { class: 'dot', transform: `translate(${p[0]} ${p[1]})` }, gDots);
      const tw = mk('g', { class: 'tw', style: `--d:${((i * 0.37) % 2.8).toFixed(2)}s` }, g);
      mk('circle', { r: 9, class: 'halo', fill: `url(#glowA${key})` }, tw);
      mk('circle', { r: 13, class: 'halo-g', fill: `url(#glowG${key})`, opacity: 0 }, tw);
      mk('circle', { r: 2.6, class: 'core' }, tw);
      return g;
    });
    const pings = {};
    if (withTowns) {
      Object.entries(M.towns).forEach(([k, [x, y]]) => {
        const w = mk('g', { class: 'pingwrap', opacity: 0 }, svg);
        mk('circle', { class: 'ping', cx: x, cy: y, r: 4 }, w);
        mk('circle', { class: 'town', cx: x, cy: y, r: 3.4 }, w);
        pings[k] = w;
      });
    }
    return { svg, M, dists: Object.values(dists), dist: dists, coast, dots, pings };
  }
  const map1 = buildMap($('[data-map]'), '1', true);
  const map2 = buildMap($('[data-map2]'), '2', false);

  // which dots turn green in the second map (about three in four, spread out)
  const FIXED_N = 128;
  const fixedIdx = map2 ? map2.dots.map((_, i) => i).filter((i) => (i * 37) % 170 < FIXED_N) : [];

  /* ---------- LED boards that stay: the "know the rule" displays and the green ending ---------- */
  const boards = {};
  function makeBoards() {
    const narrow = window.matchMedia('(max-width: 899px)').matches;
    const ctaCanvas = $('[data-led="cta"]');
    if (ctaCanvas) {
      boards.cta = new Led(ctaCanvas, {
        rows: narrow ? 20 : 24, targetCols: narrow ? 80 : 142, maxPitch: 10, color: 'green',
        reflect: { el: $('[data-reflect="cta"]') },
        loopFrom: 1,
        script: [
          { type: 'power', ms: 800 },
          { type: 'show', text: 'aiyo!', ms: 2200, blink: 3 },
          { type: 'scroll', text: 'ඔබේ පැමිණිල්ල එවන්න   ·   உங்கள் புகாரை அனுப்புங்கள்   ·   SEND US YOUR COMPLAINT', speed: narrow ? 30 : 42 },
          { type: 'glitch', ms: 400 },
        ],
      });
    }
    $$('[data-led="token"]').forEach((cv, k) => {
      boards['tk' + k] = new Led(cv, {
        rows: 13, fit: true, maxPitch: 7, minPitch: 2.5, color: cv.dataset.color || 'amber', fontScale: .86, baseline: .86,
        loopFrom: 1,
        script: [
          { type: 'power', ms: 600 },
          { type: 'show', text: cv.dataset.text, ms: 1e9, blink: cv.dataset.color === 'red' ? 3 : 0 },
        ],
      });
    });
  }

  /* =========================================================
     Smooth scroll + navigation
     ========================================================= */
  const hasGsap = window.gsap && window.ScrollTrigger;
  let lenis = null;
  if (ANIM && hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      lenis = new Lenis({ lerp: .085, wheelMultiplier: .9 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { duration: 1.4 });
    else target.scrollIntoView({ behavior: ANIM ? 'smooth' : 'auto' });
    if (target.tabIndex < 0 && id !== '#top') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  });

  const hdr = $('[data-hdr]');
  const onScrollHdr = () => hdr.classList.toggle('is-solid', window.scrollY > 40);
  window.addEventListener('scroll', onScrollHdr, { passive: true });
  onScrollHdr();

  const navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }

  const menuBtn = $('.menu');
  const sheet = $('#sheet');
  function setMenu(open) {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.hidden = !open;
  }
  menuBtn.addEventListener('click', () => setMenu(sheet.hidden));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- the file pile ---------- */
  const narrowNow = () => window.matchMedia('(max-width: 899px)').matches;
  const pile = $('[data-pile]');
  const PILE_N = narrowNow() ? 8 : 13;
  const SLAB = narrowNow() ? 20 : 27;
  if (pile && ANIM) {
    for (let k = 0; k < PILE_N; k++) {
      const f = document.createElement('div');
      f.className = 'pile-file';
      f.style.bottom = `calc(6% + ${k * SLAB}px)`;
      f.style.transform = `translateX(${(Math.sin(k * 2.3) * 14).toFixed(1)}px) rotate(${(Math.cos(k * 1.7) * 2.2).toFixed(2)}deg)`;
      pile.appendChild(f);
    }
  }

  /* ---------- the flood of posts ---------- */
  const grid = $('[data-grid]');
  let cells = [];
  let gridRows = 0, gridCols = 0;
  if (grid && ANIM) {
    const snips = [
      ['3 days', '12.4K shares'], ['9 days', '2,140 shares'], ['No water', '6,218 shares'], ['Come tomorrow', '3,902 shares'],
      ['#aiyo', '48.2K shares'], ['6 weeks', '3,075 shares'], ['Pending', '8,902 shares'], ['හෙට එන්න', '5,511 shares'],
      ['3 visits', '1,880 shares'], ['No lights', '2,604 shares'], ['நாளை வாங்க', '4,410 shares'], ['Still waiting', '9,120 shares'],
      ['2 months', '15.3K shares'], ['Pothole', '21.8K shares'], ['Day 21', '7,733 shares'], ['Fix it', '11.2K shares'],
    ];
    const cls = ['m-a', 'm-r', 'm-b', 'm-v', 'm-p', 'm-n'];
    const cw = narrowNow() ? 92 : 150;
    gridCols = Math.ceil(window.innerWidth / cw) + 1;
    gridRows = Math.ceil(window.innerHeight / (cw * 1.1)) + 1;
    grid.style.gridTemplateColumns = `repeat(${gridCols}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${gridRows}, 1fr)`;
    const frag = document.createDocumentFragment();
    for (let k = 0; k < gridCols * gridRows; k++) {
      const s = snips[(k * 7 + (k >> 2)) % snips.length];
      const d = document.createElement('div');
      d.className = 'mini ' + cls[(k * 5 + (k >> 3)) % cls.length];
      const lang = /[඀-෿]/.test(s[0]) ? ' lang="si"' : /[஀-௿]/.test(s[0]) ? ' lang="ta"' : '';
      d.innerHTML = `<b${lang}>${s[0]}</b><small>${s[1]}</small>`;
      frag.appendChild(d);
    }
    grid.appendChild(frag);
    cells = $$('.mini', grid);
  }

  /* =========================================================
     Scenes
     ========================================================= */
  function scenes() {
    if (!ANIM || !hasGsap) return;
    const vh = () => window.innerHeight;

    /* ---- 1. THE STORY: the island draws itself on arrival ---- */
    if (map1) {
      const { M, coast, dists, dots, pings, dist } = map1;
      const full = `0 0 ${M.w} ${M.h}`;
      const zoom = (k, z) => {
        const [x, y] = M.towns[k];
        const w = M.w * z, h = M.h * z;
        return `${(x - w / 2).toFixed(1)} ${(y - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
      };

      gsap.set(coast, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(dists, { opacity: 0 });
      gsap.set(dots, { scale: 0, transformOrigin: '50% 50%' });
      gsap.set('.st-0 > *', { opacity: 0, y: 26 });
      root.classList.remove('loading');

      const intro = gsap.timeline({ delay: .15 });
      intro.to(coast, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut' })
        .to(dists, { opacity: 1, duration: .9, stagger: .025 }, 1.2)
        .to(dots, { scale: 1, duration: .45, ease: 'back.out(3)', stagger: { each: .012, from: 'random' } }, 1.7)
        .to('.st-0 > *', { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .14 }, .5);

      const steps = $$('.st');
      const swap = (tl, from, to, at) => {
        tl.to(steps[from], { autoAlpha: 0, y: -40, duration: .4, ease: 'power2.in' }, at)
          .fromTo(steps[to], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out', immediateRender: false }, '>-.05');
      };
      const hl = (name, on) => ({ fill: on ? 'rgba(255,174,43,.18)' : '#1E171A', stroke: on ? 'rgba(255,174,43,.75)' : 'rgba(243,235,216,.16)' });
      const DIST = { matara: 'Matara', kandy: 'Kandy', kaduwela: 'Colombo', batticaloa: 'Batticaloa' };

      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.story', start: 'top top', end: () => '+=' + Math.round(vh() * 6.5), pin: '.story-pin', scrub: .8, anticipatePin: 1, invalidateOnRefresh: true },
      });
      tl.to({}, { duration: .3 });
      // the island in numbers
      swap(tl, 0, 1, '>');
      tl.from('.st-1 .fact, .st-1 .fact-note', { opacity: 0, x: -30, duration: .3, stagger: .25 }, '<.1')
        .to(dists, { fill: 'rgba(255,174,43,.2)', duration: .15, stagger: { each: .03, from: 'random' } }, '<')
        .to(dists, { fill: '#1E171A', duration: .15, stagger: { each: .03, from: 'random' } }, '>-.4')
        .to({}, { duration: .4 });
      // four places
      const towns = ['matara', 'kandy', 'kaduwela', 'batticaloa'];
      towns.forEach((k, i) => {
        const at = `t${i}`;
        tl.addLabel(at, '+=.1');
        swap(tl, i + 1, i + 2, at);
        tl.to(map1.svg, { attr: { viewBox: zoom(k, .36) }, duration: .9, ease: 'power2.inOut' }, at)
          .to(dist[DIST[k]], { ...hl(k, true), duration: .3 }, at + '+=.4')
          .to(pings[k], { opacity: 1, duration: .2 }, at + '+=.5')
          .to({}, { duration: .55 })
          .to(pings[k], { opacity: 0, duration: .2 })
          .to(dist[DIST[k]], { ...hl(k, false), duration: .2 }, '<');
      });
      // pull back: every complaint goes to an office
      tl.addLabel('back', '+=.1');
      swap(tl, 5, 6, 'back');
      tl.to(map1.svg, { attr: { viewBox: full }, duration: .9, ease: 'power2.inOut' }, 'back')
        .from('.st-6 .big-line', { opacity: 0, y: 24, duration: .3, stagger: .35 }, 'back+=.5')
        .addLabel('gather', 'back+=.9')
        .to(dots, {
          x: M.w * .52, y: M.h * .62, duration: 1, ease: 'power2.in',
          stagger: { each: .004, from: 'random' },
        }, 'gather')
        .to(dots, { scale: .4, duration: .4 }, 'gather+=.9')
        .to([coast, dists], { opacity: .25, duration: .6 }, 'gather+=.4')
        .to({}, { duration: .5 });
    }

    /* ---- 2. THE FILE ---- */
    const file = $('[data-file]');
    const stamps = $$('.stamp');
    const days = $$('.days li');
    const taken = $('[data-taken]');
    const desk = $('.desk');
    const clock = { h: 0 };
    const fmt = (h) => {
      if (h < 24) return `${Math.max(0, Math.round(h))} hour${Math.round(h) === 1 ? '' : 's'}`;
      const d = Math.floor(h / 24), r = Math.round(h % 24);
      return `${d} day${d > 1 ? 's' : ''} ${r} hr${r === 1 ? '' : 's'}`;
    };
    stamps.forEach((s) => gsap.set(s, { rotation: parseFloat(s.style.getPropertyValue('--r')) || 0, scale: 2.6, opacity: 0, transformOrigin: '50% 50%' }));
    gsap.set(days, { opacity: .2 });
    gsap.set('.file-end', { opacity: 0, y: 24 });
    gsap.set('.pile-file', { y: -700, opacity: 0 });
    const ft = gsap.timeline({
      scrollTrigger: { trigger: '.file-scene', start: 'top top', end: () => '+=' + Math.round(vh() * 3.4), pin: '.file-pin', scrub: .7, anticipatePin: 1, invalidateOnRefresh: true },
    });
    ft.fromTo(file, { y: 140, rotationX: 24, rotation: -6, opacity: 0 }, { y: 0, rotationX: 0, rotation: -2, opacity: 1, duration: .7, ease: 'power2.out' })
      .to(days[0], { opacity: 1, duration: .3 }, '<.3');
    stamps.forEach((s, k) => {
      ft.to(s, { scale: 1, opacity: .92, duration: .16, ease: 'power4.in' }, k === 0 ? '+=.25' : '+=.32')
        .to(file, { x: k % 2 ? -8 : 8, y: 3, duration: .035, yoyo: true, repeat: 3, ease: 'none' }, '>');
      if (k === 2) ft.to(days[1], { opacity: 1, duration: .3 }, '<');
      if (k === 4) ft.to(days[2], { opacity: 1, duration: .3 }, '<');
    });
    ft.to(clock, { h: 74, ease: 'none', duration: ft.duration() - .4, onUpdate: () => { taken.textContent = fmt(clock.h); } }, .4);
    ft.addLabel('pile', '+=.3')
      .to('.pile-file', { y: 0, opacity: 1, duration: .45, ease: 'power3.in', stagger: { each: .05, from: 'start' } }, 'pile')
      .to(file, {
        y: () => {
          const d = desk.getBoundingClientRect(), f = file.getBoundingClientRect();
          return d.bottom - d.height * .06 - PILE_N * SLAB - f.bottom + 6;
        },
        rotationX: 78, rotation: 3, transformOrigin: '50% 100%', duration: .8, ease: 'power2.inOut',
      }, 'pile+=.45')
      .to('.file-end', { opacity: 1, y: 0, duration: .35 }, '>-.3')
      .to({}, { duration: .5 });

    /* ---- 3. WHY NOTHING CHANGES ---- */
    gsap.from('.beat', { opacity: 0, y: 50, duration: .8, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.why-grid', start: 'top 80%', once: true } });
    gsap.from('.punch span', { opacity: 0, y: 40, duration: .8, ease: 'power3.out', stagger: .35, scrollTrigger: { trigger: '.punch', start: 'top 82%', once: true } });

    /* ---- 4. THE SNAP ---- */
    const counters = $$('[data-count]');
    const cnt = { p: 0 };
    const writeCounts = () => counters.forEach((c) => { c.textContent = Math.round(+c.dataset.count * cnt.p).toLocaleString('en-US'); });
    gsap.set('.post', { opacity: 0, scale: .5, rotation: -6 });
    gsap.set('.cm', { opacity: 0, scale: .6 });
    gsap.set('.snap-line span', { opacity: 0, y: 40 });
    gsap.set('.fixed-in', { opacity: 0, scale: 3.2, rotation: -16 });
    gsap.set(cells, { opacity: 0, scale: .2 });
    const st = gsap.timeline({
      scrollTrigger: { trigger: '.snap', start: 'top top', end: () => '+=' + Math.round(vh() * 4.2), pin: '.snap-pin', scrub: .7, anticipatePin: 1, invalidateOnRefresh: true },
    });
    st.fromTo('.tape-band', { scaleX: 0 }, { scaleX: 1, duration: .5, ease: 'power2.out' })
      .fromTo('.snap-h', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .35 }, '<.2')
      .to({}, { duration: .35 })
      .addLabel('snap')
      .to('.tb-l', { xPercent: -75, yPercent: -160, rotation: -16, opacity: 0, duration: .7, ease: 'power3.in' }, 'snap')
      .to('.tb-r', { xPercent: 75, yPercent: 180, rotation: 13, opacity: 0, duration: .7, ease: 'power3.in' }, 'snap')
      .to('.post', { opacity: 1, scale: 1, rotation: 0, duration: .55, ease: 'back.out(1.7)' }, 'snap+=.3')
      .to(cnt, { p: 1, duration: 2.2, ease: 'power2.in', onUpdate: writeCounts }, 'snap+=.6')
      .to('.cm', { opacity: 1, scale: 1, duration: .25, stagger: .28, ease: 'back.out(2)' }, 'snap+=.8')
      .to('.snap-h', { opacity: 0, y: -24, duration: .3 }, '>-.2')
      .addLabel('flood', '+=.2')
      .to('.cm', { opacity: 0, scale: .8, duration: .3, stagger: .02 }, 'flood')
      .to('.post', { scale: .2, opacity: 0, duration: .55, ease: 'power2.in' }, 'flood')
      .to(cells, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.8)', stagger: { each: .006, from: 'center', grid: [gridRows, gridCols] } }, 'flood+=.25')
      .to('.snap-line span:first-child', { opacity: 1, y: 0, duration: .3 }, '>-.25')
      .to('.snap-line span:last-child', { opacity: 1, y: 0, duration: .3 }, '>+.25')
      .addLabel('fix', '+=.5')
      .to('.snap-line', { opacity: 0, duration: .25 }, 'fix')
      .to('.snap-grid', { opacity: .28, duration: .3 }, 'fix')
      .to('.fixed-in', { opacity: 1, scale: 1, rotation: -8, duration: .22, ease: 'power4.in' }, 'fix+=.08')
      .to('.snap-grid', { x: 10, duration: .03, yoyo: true, repeat: 5, ease: 'none' }, '>')
      .to({}, { duration: .7 });

    /* ---- 5. THE ISLAND AGAIN: dots turn green ---- */
    if (map2) {
      const fixedEl = $('[data-tally="fixed"]');
      const greenDots = fixedIdx.map((i) => map2.dots[i]);
      const tally = { n: 0 };
      gsap.set('.green-text > *', { opacity: 0, y: 30 });
      const gt = gsap.timeline({
        scrollTrigger: { trigger: '.green', start: 'top top', end: () => '+=' + Math.round(vh() * 2.6), pin: '.green-pin', scrub: .8, anticipatePin: 1, invalidateOnRefresh: true },
      });
      gt.to('.green-text > *', { opacity: 1, y: 0, duration: .4, stagger: .12 })
        .addLabel('go', '+=.1')
        .to(greenDots.map((d) => d.querySelector('.halo-g')), { opacity: 1, duration: .25, stagger: { each: .012, from: 'random' } }, 'go')
        .to(greenDots.map((d) => d.querySelector('.core')), { fill: '#8DFFB2', attr: { r: 3.2 }, duration: .25, stagger: { each: .012, from: 'random' } }, 'go')
        .to(greenDots.map((d) => d.querySelector('.halo')), { opacity: 0, duration: .25, stagger: { each: .012, from: 'random' } }, 'go')
        .to(tally, { n: FIXED_N, duration: gsap.utils.clamp(1, 3, greenDots.length * .012 + .25), ease: 'none', onUpdate: () => { fixedEl.textContent = Math.round(tally.n); } }, 'go')
        .to({}, { duration: .5 });
    }

    /* ---- 6. HOW IT WORKS ---- */
    gsap.from('.how-steps li', { opacity: 0, y: 40, duration: .8, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.how-steps', start: 'top 82%', once: true } });

    /* ---- 7. KNOW THE RULE + the green ending ---- */
    const wake = (sel, keys) => ScrollTrigger.create({ trigger: sel, start: 'top 80%', once: true, onEnter: () => keys().forEach((b) => b && b.start()) });
    wake('.tokens', () => Object.keys(boards).filter((k) => k.startsWith('tk')).map((k) => boards[k]));
    const sendLights = $$('.send .bus-lights i');
    ScrollTrigger.create({
      trigger: '.send', start: 'top 70%', once: true,
      onEnter: () => {
        sendLights.forEach((l, k) => setTimeout(() => l.classList.add('on'), k * 70));
        setTimeout(() => boards.cta && boards.cta.start(), 350);
      },
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }

  function staticMode() {
    root.classList.remove('loading');
    Object.values(boards).forEach((b) => b.start());
    $$('.bus-lights i').forEach((l) => l.classList.add('on'));
    $$('[data-count]').forEach((c) => { c.textContent = (+c.dataset.count).toLocaleString('en-US'); });
    const taken = $('[data-taken]');
    if (taken) taken.textContent = '3 days 2 hrs';
    if (map2) {
      fixedIdx.forEach((i) => {
        const d = map2.dots[i];
        d.querySelector('.halo-g').setAttribute('opacity', 1);
        d.querySelector('.halo').setAttribute('opacity', 0);
        d.querySelector('.core').style.fill = '#8DFFB2';
      });
      const f = $('[data-tally="fixed"]'); if (f) f.textContent = FIXED_N;
    }
  }

  /* ---------- footer word: aiyo! / අයියෝ! / ஐயோ! ---------- */
  const words = $$('[data-word] .fw');
  if (ANIM && words.length) {
    let k = 0;
    setInterval(() => {
      if (document.hidden) return;
      const cur = words[k];
      k = (k + 1) % words.length;
      cur.classList.remove('is-on'); cur.classList.add('is-off');
      setTimeout(() => cur.classList.remove('is-off'), 650);
      words[k].classList.add('is-on');
    }, 2600);
  }

  /* ---------- WhatsApp placeholder ---------- */
  const wa = $('[data-wa]');
  if (wa && wa.getAttribute('href').includes('[')) {
    wa.addEventListener('click', (e) => {
      e.preventDefault();
      let n = $('#wa-note');
      if (!n) {
        n = document.createElement('p');
        n.id = 'wa-note'; n.className = 'send-num'; n.setAttribute('role', 'status');
        n.textContent = 'The WhatsApp number goes live when the pilot starts.';
        wa.after(n);
      }
    });
  }

  /* ---------- go ---------- */
  const fontLoads = document.fonts
    ? Promise.all([
      document.fonts.load('800 40px "Gemunu"', 'හෙට එන්න aiyo'),
      document.fonts.load('800 40px "Anek Tamil"', 'நாளைக்கு வாங்க'),
      document.fonts.load('600 18px "Anek"', 'Anek'),
    ]).catch(() => {})
    : Promise.resolve();
  const timeout = new Promise((r) => setTimeout(r, 2500));
  Promise.race([fontLoads, timeout]).then(() => {
    makeBoards();
    if (ANIM && hasGsap) scenes(); else staticMode();
  });
})();
