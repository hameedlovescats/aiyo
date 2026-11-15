/* aiyoo! — v007 "The story" */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const ANIM = root.classList.contains('anim');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const IS_HOME = !!document.querySelector('.story');

  // Quality: 'full' by default. Weak devices (by hint, or by a frame-rate check while you scroll)
  // switch to 'lite': same animations, with the costly extras (film grain, glass blur, sharp canvases) turned down.
  const Q = { lite: false, fns: [] };
  Q.on = (f) => Q.fns.push(f);
  Q.go = () => { if (Q.lite) return; Q.lite = true; root.classList.add('lite'); Q.fns.forEach((f) => f()); };
  try {
    const nav = navigator;
    if ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || (nav.deviceMemory && nav.deviceMemory <= 2) || (nav.connection && nav.connection.saveData) || /[?&]lite\b/.test(location.search)) { Q.lite = true; root.classList.add('lite'); }
  } catch (e) { /* hints are optional */ }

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
      this.i = 0; this.t0 = 0;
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
      } else {
        this.pitch = Math.max(this.o.minPitch, Math.min(this.o.maxPitch, Math.floor(w / this.o.targetCols)));
        this.cols = Math.floor(w / this.pitch);
      }
      const cssW = w;
      const cssH = rows * this.pitch;
      this.c.style.width = cssW + 'px';
      this.c.style.height = cssH + 'px';
      this.c.width = Math.round(cssW * DPR);
      this.c.height = Math.round(cssH * DPR);
      this.ox = Math.floor((cssW - this.cols * this.pitch) / 2);
      this.makeSprites();
      this.frames = new Map(); // finished pictures of text, drawn once and reused
      this.strips = new Map();
      this.key = null;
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
        if (this.last && t - this.last < (Q.lite ? 33 : 22)) return;
        this.last = t;
        this.frame(t);
      };
      requestAnimationFrame(loop);
    }

    renderStatic() {
      const item = this.o.script.find((s) => s.type === 'show') || this.o.script.find((s) => s.text);
      this.paint(this.textFrame(item.text), 0);
    }

    // a finished, centred picture of the text (sprites drawn once)
    textFrame(text) {
      if (this.frames.has(text)) return this.frames.get(text);
      const bm = this.bitmap(text);
      const off = Math.floor((this.cols - bm.w) / 2);
      const fc = document.createElement('canvas');
      fc.width = this.c.width; fc.height = this.c.height;
      this.stamp(fc.getContext('2d'), bm, this.ox * DPR + off * this.pitch * DPR, 0, this.cols - off);
      this.frames.set(text, fc);
      return fc;
    }

    // the whole scrolling message as one long strip, so scrolling is a single image copy
    strip(text) {
      if (this.strips.has(text)) return this.strips.get(text);
      const bm = this.bitmap(text);
      const pad = this.spriteSize;
      const sc = document.createElement('canvas');
      sc.width = Math.ceil(bm.w * this.pitch * DPR + pad * 2); sc.height = this.c.height;
      this.stamp(sc.getContext('2d'), bm, pad, 0, bm.w);
      const st = { c: sc, pad };
      this.strips.set(text, st);
      return st;
    }

    stamp(g, bm, x0, from, maxCols) {
      const p = this.pitch * DPR, s = this.spriteSize;
      g.globalCompositeOperation = 'lighter';
      for (let y = 0; y < this.o.rows; y++) {
        for (let x = from; x < bm.w && x < maxCols; x++) {
          if (bm.bits[y * bm.w + x]) g.drawImage(this.sprite, x0 + x * p + p / 2 - s / 2, y * p + p / 2 - s / 2);
        }
      }
    }

    paint(layer, dx, clip) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.c.width, this.c.height);
      ctx.drawImage(this.bg, 0, 0);
      if (!layer) return;
      ctx.save();
      if (clip) { ctx.beginPath(); ctx.rect(this.ox * DPR, 0, this.cols * this.pitch * DPR, this.c.height); ctx.clip(); }
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(layer, dx, 0);
      ctx.restore();
    }

    noise(k) { // power-up and glitch: random dots, redrawn at most ~20 times a second
      this.draw((x, y) => (Math.random() < k(x, y) ? 1 : 0));
    }

    frame(t) {
      const sc = this.o.script;
      const it = sc[this.i];
      const el = t - this.t0;
      const next = () => { this.i = this.i + 1 >= sc.length ? this.o.loopFrom : this.i + 1; this.t0 = t; };
      let key;
      if (it.type === 'power' || it.type === 'glitch') {
        key = it.type + Math.floor(el / 50);
        if (key !== this.key) {
          if (it.type === 'power') {
            const p = Math.min(1, el / it.ms);
            const target = sc[this.i + 1] && sc[this.i + 1].text;
            const bm = target && this.bitmap(target);
            const off = bm ? Math.floor((this.cols - bm.w) / 2) : 0;
            this.noise((x, y) => {
              const bx = x - off;
              const lit = bm && bx >= 0 && bx < bm.w ? bm.bits[y * bm.w + bx] : 0;
              return lit ? p * 1.4 : (1 - p) * .18;
            });
          } else {
            const k = 1 - el / it.ms;
            this.noise(() => .22 * k);
          }
        }
        if (el > it.ms) next();
      } else if (it.type === 'show') {
        let on = true;
        if (it.blink && el < it.blink * 420) on = Math.floor(el / 210) % 2 === 0;
        key = 's' + on + it.text;
        if (key !== this.key) this.paint(on ? this.textFrame(it.text) : null, 0);
        if (el > it.ms) next();
      } else if (it.type === 'scroll') {
        const bm = this.bitmap(it.text);
        const pos = this.cols - Math.floor((el / 1000) * (it.speed || 36));
        key = 'r' + pos + it.text;
        if (key !== this.key) {
          const st = this.strip(it.text);
          this.paint(st.c, this.ox * DPR + pos * this.pitch * DPR - st.pad, true);
        }
        if (pos < -bm.w) next();
      }
      if (key !== this.key) { this.key = key; this.dirty = true; }
      if (this.o.reflect && this.dirty && t - (this.mirT || 0) > (Q.lite ? 125 : 66)) { this.mirT = t; this.dirty = false; this.mirror(); }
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

    // wet-road reflection, drawn at half resolution (cheaper, and the softness is the point)
    mirror() {
      const r = this.o.reflect;
      if (!r.ctx) r.ctx = r.el.getContext('2d');
      const rb = r.el.getBoundingClientRect();
      const cb = this.c.getBoundingClientRect();
      const k = DPR / 2;
      if (r.el.width !== Math.round(rb.width * k)) { r.el.width = Math.round(rb.width * k); r.el.height = Math.round(rb.height * k); }
      const ctx = r.ctx;
      ctx.clearRect(0, 0, r.el.width, r.el.height);
      ctx.save();
      ctx.filter = `blur(${Math.max(2, Math.round(3 * k))}px)`;
      ctx.globalAlpha = .7;
      ctx.translate((cb.left - rb.left) * k, 0);
      ctx.scale(1, -.7);
      ctx.drawImage(this.c, 0, -this.c.height * k, cb.width * k, this.c.height * k);
      ctx.restore();
    }
  }

  /* =========================================================
     The map of Sri Lanka (25 districts) — drawn on one canvas.
     One canvas instead of ~500 SVG nodes: the browser repaints one picture,
     only while the map is on screen, and twinkles at 30fps (15 in lite mode).
     ========================================================= */
  const mapDPR = () => (Q.lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  const AMBER = [255, 174, 43], BASE = [30, 23, 26];
  const mixc = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const glowSprite = (rgb) => {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, `rgba(${rgb},.95)`); gr.addColorStop(.32, `rgba(${rgb},.38)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return c;
  };
  // one picture per dot: glow + bright core, so each complaint costs a single image copy
  const dotSprite = (rgb, R, core, coreCol) => {
    const c = glowSprite(rgb), g = c.getContext('2d');
    g.fillStyle = coreCol;
    g.beginPath(); g.arc(32, 32, 32 * core / R, 0, Math.PI * 2); g.fill();
    return c;
  };
  const SPRITE_A = dotSprite('255,174,43', 9, 2.6, '#FFD58A'), SPRITE_G = dotSprite('54,216,108', 13, 3.2, '#8DFFB2');
  const maps = [];

  class IslandMap {
    constructor(host, boxEl, o) {
      const M = this.M = window.LK_MAP;
      this.host = host; this.boxEl = boxEl;
      this.o = Object.assign({ towns: false, clip: () => false }, o);
      this.c = document.createElement('canvas');
      this.c.className = 'map-canvas';
      this.c.setAttribute('aria-hidden', 'true');
      host.prepend(this.c);
      this.ctx = this.c.getContext('2d');
      this.vb = { x: 0, y: 0, w: M.w, h: M.h };
      this.st = { coast: 1, dim: 1, dotsA: 1 };
      this.dists = M.districts.map((d) => ({ n: d.n, p: new Path2D(d.d), v: 1, a: 0, h: 0 }));
      this.dist = {};
      this.dists.forEach((d) => { this.dist[d.n] = d; });
      this.coast = M.coast.split('M').filter(Boolean).map((seg) => {
        const pts = seg.split('L').map((q) => q.split(',').map(Number));
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        return { p: new Path2D('M' + seg), len };
      });
      this.dots = M.dots.map((p, i) => ({ ox: p[0], oy: p[1], x: p[0], y: p[1], s: 1, g: 0, d: (i * 0.37) % 2.8 }));
      this.pings = {};
      if (this.o.towns) Object.entries(M.towns).forEach(([k, [x, y]]) => { this.pings[k] = { x, y, a: 0 }; });
      this.visible = true; this.busyUntil = 0; this.last = 0;
      if ('IntersectionObserver' in window) new IntersectionObserver((e) => { this.visible = e[0].isIntersecting; if (this.visible) this.draw(performance.now()); }, { rootMargin: '80px' }).observe(host);
      this.resize();
      maps.push(this);
    }
    kick(ms) { this.busyUntil = Math.max(this.busyUntil, performance.now() + ms); }
    resize() {
      const r = this.c.getBoundingClientRect(), b = this.boxEl.getBoundingClientRect();
      this.dpr = mapDPR();
      this.c.width = Math.max(1, Math.round(r.width * this.dpr));
      this.c.height = Math.max(1, Math.round(r.height * this.dpr));
      this.layer = this.layer || document.createElement('canvas');
      this.layer.width = this.c.width; this.layer.height = this.c.height;
      this.lkey = null;
      this.box = { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
      this.draw(performance.now());
    }
    xf() {
      const b = this.box, v = this.vb;
      const s = Math.min(b.w / v.w, b.h / v.h);
      return { s, tx: b.x + (b.w - v.w * s) / 2 - v.x * s, ty: b.y + (b.h - v.h * s) / 2 - v.y * s };
    }
    toScreen(x, y) {
      const { s, tx, ty } = this.xf(), r = this.c.getBoundingClientRect();
      return { x: r.left + tx + x * s, y: r.top + ty + y * s };
    }
    tick(t) {
      if (!this.visible || document.hidden) return;
      const gap = t < this.busyUntil ? 0 : (Q.lite ? 66 : 33);
      if (t - this.last < gap) return;
      this.draw(t);
    }
    // the island itself (districts + coast) is cached as one picture, redrawn only when it zooms or changes
    layerKey() {
      const v = this.vb, st = this.st;
      let k = `${v.x.toFixed(1)},${v.y.toFixed(1)},${v.w.toFixed(1)},${st.dim.toFixed(3)},${st.coast.toFixed(3)}`;
      for (const d of this.dists) k += (d.v === 1 && d.a === 0 && d.h === 0) ? '|' : `|${d.v.toFixed(2)},${d.a.toFixed(2)},${d.h.toFixed(2)}`;
      return k;
    }
    begin(ctx, s, tx, ty) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (this.o.clip()) { const b = this.box; ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip(); }
      ctx.translate(tx, ty);
      ctx.scale(s, s);
    }
    drawLayer(s, tx, ty) {
      const ctx = this.layer.getContext('2d'), st = this.st;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.layer.width, this.layer.height);
      this.begin(ctx, s, tx, ty);
      ctx.lineJoin = 'round';
      for (const d of this.dists) {
        if (d.v <= 0) continue;
        ctx.globalAlpha = d.v * st.dim;
        ctx.fillStyle = `rgb(${mixc(BASE, AMBER, Math.max(d.a * .2, d.h * .18))})`;
        ctx.fill(d.p);
        ctx.strokeStyle = d.h > 0 ? `rgba(${mixc([243, 235, 216], AMBER, d.h)},${.16 + .59 * d.h})` : 'rgba(243,235,216,.16)';
        ctx.lineWidth = .8 / s;
        ctx.stroke(d.p);
      }
      if (st.coast > 0) {
        ctx.globalAlpha = st.dim;
        ctx.strokeStyle = 'rgba(243,235,216,.8)';
        ctx.lineWidth = 1.6 / s;
        for (const c of this.coast) {
          if (st.coast < 1) ctx.setLineDash([c.len * st.coast, c.len + 1]);
          ctx.stroke(c.p);
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    draw(t) {
      this.last = t;
      const ctx = this.ctx, { s, tx, ty } = this.xf(), st = this.st, tt = t / 1000;
      const key = this.layerKey() + '#' + s.toFixed(4) + ',' + tx.toFixed(1) + ',' + ty.toFixed(1);
      if (key !== this.lkey) { this.lkey = key; this.drawLayer(s, tx, ty); }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, this.c.width, this.c.height);
      ctx.drawImage(this.layer, 0, 0);
      this.begin(ctx, s, tx, ty);
      // complaints: glowing dots
      if (st.dotsA > 0) {
        for (const d of this.dots) {
          if (d.s <= 0) continue;
          const tw = ANIM ? .35 + .65 * (.5 - .5 * Math.cos(2 * Math.PI * (tt - d.d) / 2.8)) : 1;
          const a = st.dotsA * tw;
          if (d.g < 1) { const r = 9 * d.s; ctx.globalAlpha = a * (1 - d.g); ctx.drawImage(SPRITE_A, d.x - r, d.y - r, r * 2, r * 2); }
          if (d.g > 0) { const r = 13 * d.s; ctx.globalAlpha = a * d.g; ctx.drawImage(SPRITE_G, d.x - r, d.y - r, r * 2, r * 2); }
        }
      }
      // town pings
      for (const k in this.pings) {
        const p = this.pings[k];
        if (p.a <= 0) continue;
        const ph = ANIM ? (tt % 1.6) / 1.6 : .4;
        const e = 1 - (1 - ph) * (1 - ph);
        ctx.globalAlpha = p.a * .9 * (1 - ph);
        ctx.strokeStyle = '#FFAE2B';
        ctx.lineWidth = 2 / s;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 + 24 * e, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = p.a;
        ctx.fillStyle = '#FFAE2B';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  const narrowMQ = window.matchMedia('(max-width: 899px)');
  const mapBox1 = $('.story-map'), mapBox2 = $('.green-map');
  const map1 = window.LK_MAP && mapBox1 ? new IslandMap(ANIM ? $('.story-pin') : mapBox1, mapBox1, { towns: true, clip: () => narrowMQ.matches }) : null;
  const map2 = window.LK_MAP && mapBox2 ? new IslandMap(mapBox2, mapBox2) : null;
  let mrt;
  window.addEventListener('resize', () => { clearTimeout(mrt); mrt = setTimeout(() => maps.forEach((m) => m.resize()), 120); });
  Q.on(() => maps.forEach((m) => m.resize()));
  if (ANIM && maps.length) {
    const loop = (t) => { requestAnimationFrame(loop); for (const m of maps) m.tick(t); };
    requestAnimationFrame(loop);
  }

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
          { type: 'show', text: 'aiyoo!', ms: 2200, blink: 3 },
          { type: 'scroll', text: 'ඔබේ පැමිණිල්ල එවන්න   ·   உங்கள் புகாரை அனுப்புங்கள்   ·   SEND US YOUR COMPLAINT', speed: narrow ? 30 : 42 },
          { type: 'glitch', ms: 400 },
        ],
      });
    }
    $$('[data-led="token"]').forEach((cv, k) => {
      cv.dataset.k = k;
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
  let slowZone = false;
  if (ANIM && hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      // Speed limit: inside the story scenes, no flick of a mouse pad can rush the animation.
      // Wheel and touch input is capped to SPEED px per ms; outside the story it scrolls normally.
      const SPEED = 1.0;
      let lastIn = 0;
      lenis = new Lenis({
        lerp: .085, wheelMultiplier: .9, syncTouch: true, syncTouchLerp: .08, touchMultiplier: 1.1,
        virtualScroll: (d) => {
          if (!slowZone) return true;
          const now = performance.now();
          const dt = Math.min(64, Math.max(18, now - lastIn));
          lastIn = now;
          const cap = SPEED * dt;
          d.deltaY = Math.max(-cap, Math.min(cap, d.deltaY));
          return true;
        },
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  // Menu links and buttons jump straight to a section. They never scroll through the animated
  // scenes: a quick fade covers the page, the page jumps, every scroll animation snaps to its
  // finished state for that spot, and the fade lifts. Short hops with no scene in between still glide.
  let curtain = null, jumping = false, introTl = null;
  function jumpTo(target, toTop, instant) {
    const sec = toTop ? null : (target.closest('section') || target);
    const yOf = () => (toTop ? 0 : Math.round(sec.getBoundingClientRect().top + window.scrollY));
    const settle = () => {
      if (window.ScrollTrigger) {
        ScrollTrigger.update();
        ScrollTrigger.getAll().forEach((st) => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
      }
      maps.forEach((m) => m.draw(performance.now()));
      floodDraw();
    };
    const go = () => {
      const y = yOf();
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      settle();
    };
    if (instant || !ANIM || !hasGsap) { go(); return; }
    const y0 = window.scrollY, y1 = yOf();
    const crossesScene = ScrollTrigger.getAll().some((st) => st.pin && Math.max(st.start, Math.min(y0, y1)) < Math.min(st.end, Math.max(y0, y1)));
    if (!crossesScene && lenis) { lenis.scrollTo(y1, { duration: 1, force: true }); return; }
    if (jumping) return;
    jumping = true;
    if (!curtain) {
      curtain = document.createElement('div');
      curtain.className = 'curtain';
      curtain.setAttribute('aria-hidden', 'true');
      document.body.appendChild(curtain);
    }
    curtain.classList.add('on');
    setTimeout(() => {
      go();
      requestAnimationFrame(() => requestAnimationFrame(() => { settle(); curtain.classList.remove('on'); jumping = false; }));
    }, 190);
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    jumpTo(target, id === '#top');
    if (target.tabIndex < 0 && id !== '#top') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
  });

  // Arriving from another page with a #section link (e.g. the menu on the Guides page): the browser jumps
  // before the scroll scenes exist, which left the story half-played over an empty hero. Open at the
  // section instead, with every scene already in step with where the page is.
  function landOnHash() {
    const h = location.hash;
    if (!h || h.length < 2 || h === '#top') return;
    let t = null;
    try { t = $(h); } catch (e) { return; }
    if (!t) return;
    if (introTl) introTl.progress(1);
    jumpTo(t, false, true);
  }
  // Back button: the page comes back from the browser's memory exactly as it was left. Make sure no
  // fade is stuck on and every scene matches the scroll position.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (curtain) curtain.classList.remove('on');
    jumping = false;
    root.classList.remove('loading');
    if (introTl) introTl.progress(1);
    if (window.ScrollTrigger) {
      ScrollTrigger.refresh();
      ScrollTrigger.getAll().forEach((st) => { const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); });
    }
    maps.forEach((m) => m.draw(performance.now()));
    floodDraw();
  });

  const hdr = $('[data-hdr]');
  const onScrollHdr = () => hdr.classList.toggle('is-solid', !IS_HOME || window.scrollY > 40);
  window.addEventListener('scroll', onScrollHdr, { passive: true });
  onScrollHdr();

  const navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => { const h = a.getAttribute('href'); const s = h.startsWith('#') && $(h); if (s) io.observe(s); });
  }

  const menuBtn = $('.menu');
  const sheet = $('#sheet');
  function setMenu(open) {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.hidden = !open;
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(sheet.hidden));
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

  /* ---------- the flood of posts: one canvas, each post drawn once and then only moved ----------
     (on a big screen this was ~190 separately animated boxes; now it is one picture per frame) */
  const grid = $('[data-grid]');
  const flood = { cells: [], rows: 0, cols: 0, c: null, ctx: null, atlas: null, pw: 1, ph: 1, dpr: 1, cw: 0, ch: 0 };
  const FLOOD_SNIPS = [
    ['Broken road', '12.4K shares'], ['No water', '6,218 shares'], ['Garbage', '9,120 shares'], ['3 visits', '3,902 shares'],
    ['#aiyoo', '48.2K shares'], ['Street lights', '3,075 shares'], ['Drain blocked', '8,902 shares'], ['Wrong office', '5,511 shares'],
    ['No answer', '1,880 shares'], ['Pothole', '21.8K shares'], ['Bus stop', '4,410 shares'], ['Still waiting', '2,604 shares'],
    ['Pending', '15.3K shares'], ['Day 21', '7,733 shares'], ['Fixed?', '11.2K shares'], ['Flooded lane', '2,140 shares'],
  ];
  const FLOOD_COL = [['#FFAE2B', '#1A1206'], ['#D3271F', '#FFF3EA'], ['#D9B87A', '#2A1E0C'], ['#3B2A80', '#EDE6FF'], ['#F3EBD8', '#1A1206'], ['#2B2327', '#F3EBD8']];
  // all post boxes are drawn once, up front, into ONE sheet (atlas); frames only copy pieces of it
  function floodAtlas() {
    const { cw, ch, dpr } = flood;
    const nS = FLOOD_SNIPS.length, nC = FLOOD_COL.length;
    const pw = Math.ceil(cw * dpr), ph = Math.ceil(ch * dpr);
    const c = flood.atlas || document.createElement('canvas');
    c.width = Math.max(1, pw * nS); c.height = Math.max(1, ph * nC);
    const g = c.getContext('2d');
    const bpx = Math.min(21.6, Math.max(14.4, 9.6 + .007 * window.innerWidth));
    for (let ci = 0; ci < nC; ci++) {
      for (let si = 0; si < nS; si++) {
        const [bg, fg] = FLOOD_COL[ci], [big, small] = FLOOD_SNIPS[si];
        g.setTransform(dpr, 0, 0, dpr, si * pw, ci * ph);
        g.globalAlpha = 1;
        g.fillStyle = bg;
        g.beginPath();
        if (g.roundRect) g.roundRect(0, 0, cw, ch, 10); else g.rect(0, 0, cw, ch);
        g.fill();
        g.fillStyle = fg;
        g.font = `800 ${bpx}px "Gemunu", "Anek Tamil", sans-serif`;
        g.textBaseline = 'top';
        // wrap onto two lines if needed, like the old boxes did
        const words = big.split(' '), lines = [];
        let line = '';
        words.forEach((w) => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > cw - 20 && line) { lines.push(line); line = w; } else line = t; });
        lines.push(line);
        lines.forEach((l, i) => g.fillText(l, 10, 10 + i * bpx * .9));
        g.globalAlpha = .8;
        g.font = '600 11.2px "Anek", sans-serif';
        g.textBaseline = 'bottom';
        g.fillText(g.measureText(small).width > cw - 16 ? small.replace(' shares', '') : small, 10, ch - 9);
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    flood.atlas = c; flood.pw = pw; flood.ph = ph;
  }
  function floodLayout() {
    if (!flood.c) return;
    const r = grid.getBoundingClientRect();
    flood.dpr = Q.lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    flood.c.width = Math.max(1, Math.round(r.width * flood.dpr));
    flood.c.height = Math.max(1, Math.round(r.height * flood.dpr));
    const pad = 10, gap = 10, { rows, cols } = flood;
    flood.cw = (r.width - pad * 2 - gap * (cols - 1)) / cols;
    flood.ch = (r.height - pad * 2 - gap * (rows - 1)) / rows;
    floodAtlas();
    flood.cells.forEach((cell, k) => {
      cell.x = pad + (k % cols) * (flood.cw + gap) + flood.cw / 2;
      cell.y = pad + Math.floor(k / cols) * (flood.ch + gap) + flood.ch / 2;
    });
    floodDraw();
  }
  function floodDraw() {
    const { ctx, c, dpr, cw, ch } = flood;
    if (!ctx || !flood.atlas) return;
    const any = flood.cells.some((cell) => cell.a > .002);
    if (!any && flood.clear) return; // nothing to show and already blank
    flood.clear = !any;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(dpr, dpr);
    for (const cell of flood.cells) {
      if (cell.a <= .002) continue;
      const w = cw * cell.s, h = ch * cell.s;
      ctx.globalAlpha = Math.min(1, cell.a);
      ctx.drawImage(flood.atlas, cell.si * flood.pw, cell.ci * flood.ph, flood.pw, flood.ph, cell.x - w / 2, cell.y - h / 2, w, h);
    }
  }
  if (grid && ANIM) {
    const cwTarget = narrowNow() ? 92 : 150;
    flood.cols = Math.ceil(window.innerWidth / cwTarget) + 1;
    flood.rows = Math.ceil(window.innerHeight / (cwTarget * 1.1)) + 1;
    for (let k = 0; k < flood.cols * flood.rows; k++) {
      flood.cells.push({ si: (k * 7 + (k >> 2)) % FLOOD_SNIPS.length, ci: (k * 5 + (k >> 3)) % FLOOD_COL.length, x: 0, y: 0, a: 0, s: .2 });
    }
    flood.c = document.createElement('canvas');
    flood.c.className = 'flood-canvas';
    grid.appendChild(flood.c);
    flood.ctx = flood.c.getContext('2d');
    let frt;
    window.addEventListener('resize', () => { clearTimeout(frt); frt = setTimeout(floodLayout, 150); });
    Q.on(floodLayout);
  }

  /* =========================================================
     Scenes
     ========================================================= */
  function scenes() {
    if (!ANIM || !hasGsap) return;
    const vh = () => window.innerHeight;
    if (!IS_HOME) { wakeTokens(); return; }

    // maps redraw at full rate only while things move
    window.addEventListener('scroll', () => maps.forEach((m) => m.kick(1200)), { passive: true });

    // frame-rate check: if this device can't keep up (under ~40fps for two seconds), step down to lite
    if (!Q.lite) {
      const ft = []; let lastT = 0, bad = 0;
      const wd = () => {
        const now = performance.now();
        if (lastT && !document.hidden) {
          ft.push(now - lastT);
          if (ft.length >= 60) {
            const avg = ft.reduce((a, b) => a + b, 0) / ft.length;
            ft.length = 0;
            bad = avg > 25 ? bad + 1 : 0;
            if (bad >= 2) { Q.go(); gsap.ticker.remove(wd); }
          }
        }
        lastT = now;
      };
      setTimeout(() => gsap.ticker.add(wd), 1500);
      Q.on(() => ScrollTrigger.refresh());
    }

    // the whole story (map -> file -> why -> snap -> green map) is a slow zone
    ScrollTrigger.create({ trigger: '.story', start: 'top top', endTrigger: '.how', end: 'top 85%', onToggle: (self) => { slowZone = self.isActive; } });

    /* ---- 1. THE STORY: the island draws itself on arrival ---- */
    if (map1) {
      const { M, dists, dots, pings, dist, vb, st } = map1;
      const zoom = (k, z) => {
        const [x, y] = M.towns[k];
        const w = M.w * z, h = M.h * z;
        return { x: x - w / 2, y: y - h / 2, w, h };
      };

      st.coast = 0;
      dists.forEach((d) => { d.v = 0; });
      dots.forEach((d) => { d.s = 0; });
      gsap.set('.st-0 > :not(h1)', { opacity: 0, y: 26 });
      root.classList.remove('loading');
      map1.kick(4800);

      const intro = gsap.timeline({ delay: .15 });
      introTl = intro;
      intro.to(st, { coast: 1, duration: 2.4, ease: 'power2.inOut' })
        .to(dists, { v: 1, duration: .9, stagger: .025 }, 1.2)
        .to(dots, { s: 1, duration: .45, ease: 'back.out(3)', stagger: { each: .012, from: 'random' } }, 1.7)
        .to('.st-0 > :not(h1)', { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .14 }, .5);

      const steps = $$('.st');
      const swap = (tl, from, to, at) => {
        tl.to(steps[from], { autoAlpha: 0, y: -40, duration: .4, ease: 'power2.in' }, at)
          .fromTo(steps[to], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .5, ease: 'power2.out', immediateRender: false }, '>-.05');
      };
      const DIST = { matara: 'Matara', kandy: 'Kandy', jaffna: 'Jaffna', batticaloa: 'Batticaloa' };

      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.story', start: 'top top', end: () => '+=' + Math.round(vh() * 6.5), pin: '.story-pin', scrub: .8, anticipatePin: 1, invalidateOnRefresh: true },
      });
      tl.to({}, { duration: .3 });
      // the island in numbers
      swap(tl, 0, 1, '>');
      tl.from('.st-1 .fact, .st-1 .fact-note', { opacity: 0, x: -30, duration: .3, stagger: .25 }, '<.1')
        .to(dists, { a: 1, duration: .15, yoyo: true, repeat: 1, stagger: { each: .03, from: 'random' } }, '<')
        .to({}, { duration: .4 });
      // four places
      const towns = ['matara', 'kandy', 'jaffna', 'batticaloa'];
      towns.forEach((k, i) => {
        const at = `t${i}`;
        tl.addLabel(at, '+=.1');
        swap(tl, i + 1, i + 2, at);
        tl.to(vb, { ...zoom(k, .36), duration: .9, ease: 'power2.inOut' }, at)
          .to(dist[DIST[k]], { h: 1, duration: .3 }, at + '+=.4')
          .to(pings[k], { a: 1, duration: .2 }, at + '+=.5')
          .to({}, { duration: .55 })
          .to(pings[k], { a: 0, duration: .2 })
          .to(dist[DIST[k]], { h: 0, duration: .2 }, '<');
      });
      // pull back: every complaint goes to an office
      tl.addLabel('back', '+=.1');
      swap(tl, 5, 6, 'back');
      tl.to(vb, { x: 0, y: 0, w: M.w, h: M.h, duration: .9, ease: 'power2.inOut' }, 'back')
        .from('.st-6 .big-line', { opacity: 0, y: 24, duration: .3, stagger: .35 }, 'back+=.5')
        .addLabel('gather', 'back+=.9')
        .to(dots, {
          x: M.w * .52, y: M.h * .62, duration: 1, ease: 'power2.in',
          stagger: { each: .004, from: 'random' },
        }, 'gather')
        .to(dots, { s: .4, duration: .4 }, 'gather+=.9')
        .to(st, { dim: .25, duration: .6 }, 'gather+=.4')
        .to({}, { duration: .5 });
    }

    /* ---- 1b. THE COMPLAINT TRAVELS: one dot follows your scroll, curving down to a desk ---- */
    let trav = null;
    if (map1) {
      const el = document.createElement('div');
      el.className = 'traveller';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span class="ring"></span>' + '<span class="spark"></span>'.repeat(10) + '<i></i>';
      document.body.appendChild(el);
      trav = { el, dot: el.querySelector('i'), ring: el.querySelector('.ring'), sparks: $$('.spark', el) };
      const deskEl = $('.desk');
      const from = () => map1.toScreen(map1.M.w * .52, map1.M.h * .62);
      const to = () => { const r = deskEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const tp = { p: 0 };
      const place = () => {
        const p = tp.p;
        const on = p > .002;
        el.style.visibility = on ? 'visible' : 'hidden';
        if (map1.st.dotsA !== (on ? 0 : 1)) { map1.st.dotsA = on ? 0 : 1; map1.draw(performance.now()); }
        if (!on) return;
        const a = from(), b = to();
        const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const amp = Math.min(window.innerWidth * .2, 240);
        gsap.set(el, {
          x: a.x + (b.x - a.x) * e + Math.sin(p * Math.PI * 2.5) * amp * Math.sin(p * Math.PI),
          y: a.y + (b.y - a.y) * e,
        });
      };
      gsap.to(tp, {
        p: 1, ease: 'none', onUpdate: place,
        scrollTrigger: { trigger: '.file-scene', start: 'top bottom', end: 'top top', scrub: .6, invalidateOnRefresh: true },
      });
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
    // the complaint that travelled down from the map bursts on the desk, and the file appears
    if (trav) {
      ft.to(trav.dot, { scale: 2.4, opacity: 0, duration: .3, ease: 'power2.out' }, 0)
        .fromTo(trav.ring, { scale: .1, opacity: 1 }, { scale: 2.6, opacity: 0, duration: .5, ease: 'power2.out' }, 0)
        .fromTo(trav.sparks, { x: 0, y: 0, opacity: 1 }, { x: (k) => Math.cos(k / trav.sparks.length * Math.PI * 2) * 130, y: (k) => Math.sin(k / trav.sparks.length * Math.PI * 2) * 130, opacity: 0, duration: .5, ease: 'power3.out' }, 0);
    }
    ft.fromTo(['#file-h', '.clock'], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .35, stagger: .08 }, .15)
      .fromTo(file, { y: 40, scale: .2, rotationX: 24, rotation: -6, opacity: 0 }, { y: 0, scale: 1, rotationX: 0, rotation: -2, opacity: 1, duration: .6, ease: 'back.out(1.4)' }, .2)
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
    floodLayout();
    const st = gsap.timeline({
      scrollTrigger: { trigger: '.snap', start: 'top top', end: () => '+=' + Math.round(vh() * 4.2), pin: '.snap-pin', scrub: .7, anticipatePin: 1, invalidateOnRefresh: true },
      onUpdate: floodDraw,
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
      .to(flood.cells, { a: 1, s: 1, duration: .45, ease: 'back.out(1.8)', stagger: { each: .006, from: 'center', grid: [flood.rows, flood.cols] } }, 'flood+=.25')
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
        .to(greenDots, { g: 1, duration: .25, stagger: { each: .012, from: 'random' } }, 'go')
        .to(tally, { n: FIXED_N, duration: gsap.utils.clamp(1, 3, greenDots.length * .012 + .25), ease: 'none', onUpdate: () => { fixedEl.textContent = Math.round(tally.n); } }, 'go')
        .to({}, { duration: .5 });
    }

    /* ---- 6. HOW IT WORKS ---- */
    gsap.from('.how-steps li', { opacity: 0, y: 40, duration: .8, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.how-steps', start: 'top 82%', once: true } });

    /* ---- 7. KNOW THE RULE + the green ending ---- */
    wakeTokens();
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
    landOnHash();
  }

  function wakeTokens() {
    ScrollTrigger.batch('[data-led="token"]', {
      start: 'top 92%', once: true,
      onEnter: (els) => els.forEach((el) => { const b = boards['tk' + el.dataset.k]; if (b) b.start(); }),
    });
  }

  function staticMode() {
    root.classList.remove('loading');
    Object.values(boards).forEach((b) => b.start());
    $$('.bus-lights i').forEach((l) => l.classList.add('on'));
    $$('[data-count]').forEach((c) => { c.textContent = (+c.dataset.count).toLocaleString('en-US'); });
    const taken = $('[data-taken]');
    if (taken) taken.textContent = '3 days 2 hrs';
    if (map2) {
      fixedIdx.forEach((i) => { map2.dots[i].g = 1; });
      map2.draw(performance.now());
      const f = $('[data-tally="fixed"]'); if (f) f.textContent = FIXED_N;
    }
  }

  /* ---------- footer word: aiyoo! / අයියෝ! / ஐயோ! ---------- */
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

  /* ---------- the complaint form: sends to /api/complaint (Cloudflare), with a Turnstile bot check ---------- */
  const form = $('[data-cform]');
  if (form) {
    const what = $('#f-what', form);
    const err = $('[data-f-error]', form);
    const done = $('[data-f-done]', form);
    const fileInput = $('[data-files]', form);
    const caps = new Map();   // v032: photos taken with the aiyoo camera, and what it recorded
    const camBtn = $('[data-cam]', form);
    const list = $('[data-file-list]', form);
    const drop = $('[data-drop]', form);
    const noEvidence = $('[data-no-evidence]', form);
    const evidenceReason = $('[data-evidence-reason]', form);
    const evidenceDetail = $('[data-evidence-detail]', form);
    const evidenceOtherLabel = $('[data-evidence-other]', form);
    const reasons = ['event_passed', 'unsafe_or_prohibited', 'verbal_only', 'not_photographable', 'lost_document', 'identity_concern', 'other'];
    const evidenceToggle = () => {
      noEvidence.hidden = files.length > 0;
      const other = evidenceReason.value === 'other' && !noEvidence.hidden;
      evidenceDetail.hidden = !other; evidenceOtherLabel.hidden = !other;
    };
    evidenceReason.addEventListener('change', evidenceToggle);
    let files = [];
    const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
    const drawFiles = () => {
      list.innerHTML = '';
      evidenceToggle();
      files.forEach((f, k) => {
        const li = document.createElement('li');
        const name = document.createElement('span');
        name.textContent = f.name;
        const size = document.createElement('small');
        size.textContent = kb(f.size);
        name.appendChild(size);
        if (caps.has(f)) { const tag = document.createElement('em'); tag.className = 'ev-tag'; tag.textContent = 'Taken in aiyoo'; name.appendChild(tag); }
        const rm = document.createElement('button');
        rm.type = 'button'; rm.textContent = 'Remove';
        rm.setAttribute('aria-label', 'Remove ' + f.name);
        rm.addEventListener('click', () => { caps.delete(f); files.splice(k, 1); drawFiles(); });
        li.append(name, rm);
        list.appendChild(li);
      });
    };
    fileInput.addEventListener('change', () => { files = files.concat(Array.from(fileInput.files)); fileInput.value = ''; drawFiles(); });
    // v032: the aiyoo camera (phones and laptops with a camera, on https)
    const camReady = () => { if (camBtn && window.AiyoEv && window.AiyoEv.canCamera()) camBtn.hidden = false; };
    camReady(); addEventListener('load', camReady);
    if (camBtn) camBtn.addEventListener('click', async () => {
      const r = await window.AiyoEv.camera('en');
      if (r && r.file) { caps.set(r.file, r.cap); files = files.concat([r.file]); drawFiles(); }
      else if (r && r.error) { err.textContent = r.error; err.hidden = false; }
    });
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); files = files.concat(Array.from(e.dataTransfer.files)); drawFiles(); });

    // voice note: recorded in the browser, kept in the page
    const recBtn = $('[data-rec]', form), recLabel = $('[data-rec-label]', form), recTime = $('[data-rec-time]', form);
    const recAudio = $('[data-rec-audio]', form), recDel = $('[data-rec-del]', form);
    let rec = null, chunks = [], voice = null, t0 = 0, tick = null;
    const fmtT = (ms) => { const s2 = Math.floor(ms / 1000); return Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'); };
    const stopRec = () => { if (rec && rec.state === 'recording') rec.stop(); };
    recBtn.addEventListener('click', async () => {
      if (rec && rec.state === 'recording') { stopRec(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) { recTime.textContent = 'Voice notes need a newer browser.'; return; }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          clearInterval(tick);
          voice = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          recAudio.src = URL.createObjectURL(voice);
          recAudio.hidden = false; recDel.hidden = false;
          recBtn.setAttribute('aria-pressed', 'false');
          recLabel.textContent = 'Record again';
          recTime.textContent = 'Voice note, ' + fmtT(performance.now() - t0);
        };
        rec.start();
        t0 = performance.now();
        recBtn.setAttribute('aria-pressed', 'true');
        recLabel.textContent = 'Stop recording';
        recAudio.hidden = true; recDel.hidden = true;
        tick = setInterval(() => { recTime.textContent = 'Recording ' + fmtT(performance.now() - t0); }, 250);
      } catch (e) {
        recTime.textContent = 'Microphone not allowed. You can type instead.';
      }
    });
    recDel.addEventListener('click', () => {
      voice = null; recAudio.removeAttribute('src'); recAudio.hidden = true; recDel.hidden = true;
      recLabel.textContent = 'Record a voice note instead'; recTime.textContent = '';
    });

    // bot check (Cloudflare Turnstile). On this laptop's preview it uses Cloudflare's always-pass test key.
    const tsBox = $('[data-turnstile]', form);
    const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
    let tsId = null;
    const tsRender = () => {
      if (!tsBox || !window.turnstile || tsId !== null) return;
      tsId = window.turnstile.render(tsBox, {
        sitekey: LOCAL ? '1x00000000000000000000AA' : window.AIYO_TURNSTILE_KEY,
        theme: 'dark', size: 'flexible', 'response-field-name': 'cf-turnstile-response',
      });
    };
    window.aiyoTurnstileReady = tsRender;
    // The bot check is heavy (about 1.5 MB), so it loads only when the form comes near the screen
    // or someone starts filling it in, not with the rest of the page.
    const tsLoad = () => {
      if (!tsBox || document.querySelector('script[data-ts]')) return;
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';
      s.async = true; s.defer = true; s.dataset.ts = '1';
      document.head.appendChild(s);
    };
    if (tsBox) {
      if ('IntersectionObserver' in window) {
        const tsIO = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { tsIO.disconnect(); tsLoad(); } }, { rootMargin: '900px 0px' });
        tsIO.observe(form);
      } else tsLoad();
      form.addEventListener('focusin', tsLoad, { once: true });
      form.addEventListener('pointerdown', tsLoad, { once: true });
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
      else if (!files.length && !reasons.includes(evidenceReason.value)) msg = 'Please choose why you cannot attach supporting evidence.';
      else if (!files.length && evidenceReason.value === 'other' && evidenceDetail.value.trim().length < 10) msg = 'Please briefly explain why you cannot add supporting evidence.';
      else if (!$('[data-true]', form).checked) msg = 'Please tick the box to confirm it’s true.';
      else if (files.length > 6) msg = 'Please attach up to 6 files.';
      else if (files.reduce((a, f) => a + f.size, voice ? voice.size : 0) > 90 * 1048576) msg = 'That’s too much to send at once. Keep attachments under 90 MB in total.';
      err.hidden = !msg; err.textContent = msg;
      done.hidden = true;
      if (msg) { (noEvidence.hidden ? $('[data-true]', form) : evidenceReason).focus(); return; }

      const fd = new FormData(form);
      fd.delete('proof');
      if (files.length) { fd.delete('evidence_reason'); fd.delete('evidence_detail'); }
      files.forEach((f) => fd.append('proof', f, f.name));
      if (window.AiyoEv) fd.append('meta', await window.AiyoEv.meta(files, caps));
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
      doneTitle.textContent = 'Received for review. Reference: ' + out.ref + '.';
      doneText.textContent = (out.failed ? out.failed + ' attachment' + (out.failed > 1 ? 's' : '') + ' didn’t upload, but your complaint was saved. ' : '')
        + 'Your report has been saved for review. Its claims are not independently verified, published or forwarded to any office.';
      done.hidden = false;
      const dd = $('[data-done-date]', form);
      if (dd) dd.textContent = new Date(out.received_at || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
      done.classList.remove('is-in'); void done.offsetWidth; done.classList.add('is-in');   // v032: the stamp lands
      form.reset();
      files = []; caps.clear(); drawFiles();
      if (voice) recDel.click();
      done.focus({ preventScroll: true });
      done.scrollIntoView({ block: 'nearest', behavior: ANIM ? 'smooth' : 'auto' });
    });
  }

  /* ---------- guides page: search and filter ---------- */
  const gList = $('[data-guides]');
  if (gList) {
    const q = $('[data-gq]');
    const sel = $('[data-gfilter]');
    const empty = $('[data-gempty]');
    const count = $('[data-gcount]');
    const ids = sel ? [...sel.options].map((o) => o.value) : ['all'];
    let cat = ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'all';
    const apply = () => {
      const words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let n = 0;
      $$('.gcard', gList).forEach((c) => {
        const hay = (c.textContent + ' ' + (c.dataset.k || '')).toLowerCase();
        const ok = (cat === 'all' || c.dataset.cat === cat) && words.every((w) => hay.includes(w));
        c.hidden = !ok;
        if (ok) n++;
      });
      $$('.gx-sec', gList).forEach((s) => { s.hidden = !s.querySelector('.gcard:not([hidden])'); });
      const pop = $('[data-gpop]');
      if (pop) pop.hidden = words.length > 0 || cat !== 'all';
      if (sel) sel.value = cat;
      empty.hidden = n > 0;
      count.textContent = n + (n === 1 ? ' guide' : ' guides');
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    q.addEventListener('input', apply);
    if (sel) sel.addEventListener('change', () => {
      cat = sel.value;
      try { history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat); } catch (e) { /* file:// */ }
      apply();
    });
    apply();
  }

  /* ---------- go ---------- */
  const fontLoads = document.fonts
    ? Promise.all([
      document.fonts.load('800 40px "Gemunu"', 'හෙට එන්න aiyoo'),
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

/* v034: Download section: mark the visitor's own phone, and show the iPhone steps first on an iPhone */
(() => {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const k = ios ? 'ios' : /Android/i.test(ua) ? 'android' : '';
  const c = k && document.querySelector('.dl-card[data-dl="' + k + '"]');
  if (!c) return;
  c.classList.add('is-you');
  const y = c.querySelector('.dl-you');
  if (y) y.hidden = false;
  if (ios) c.parentNode.prepend(c);
})();
