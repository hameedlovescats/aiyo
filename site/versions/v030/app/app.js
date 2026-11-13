/* aiyo! app (v024: security + usability fixes; v023: first-run welcome; v022: accounts, team screens, desktop layout). What people get when they open aiyo! from their home screen.
   No framework: one small router, screens drawn from templates, everything personal kept on the phone. */
(() => {
  'use strict';
  const VER = '030';
  const TURNSTILE_KEY = '0x4AAAAAAF8cNb5vQs59N7nf';
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const TXT = window.AIYO_TEXT;
  const DISTRICTS = window.AIYO_DISTRICTS;
  const root = document.getElementById('app');

  /* ---------- small helpers ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aiyo.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aiyo.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem('aiyo.' + k); } catch (e) { /* ignore */ } },
  };
  const S = Object.assign({ lang: 'en', theme: 'night', contact: '', district: '' }, store.get('settings', {}));
  const saveSettings = () => store.set('settings', S);
  const t = (k, vars) => {
    let s = (TXT[S.lang] && TXT[S.lang][k]) || TXT.en[k] || k;
    if (vars) for (const v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  };
  const dName = (en) => { const r = DISTRICTS.find((x) => x[0] === en); return r ? r[{ en: 0, si: 1, ta: 2 }[S.lang]] : en; };
  const fmtDate = (iso) => {
    try { return new Intl.DateTimeFormat({ en: 'en-GB', si: 'si-LK', ta: 'ta-LK' }[S.lang], { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)); }
    catch (e) { return iso.slice(0, 10); }
  };
  const kb = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const isApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const PHONE = IOS || /Android|Mobi/i.test(ua);

  /* ---------- icons ---------- */
  const I = {
    water: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/>',
    road: '<path d="M4 20 9 4M20 20 15 4M12 6v3M12 12v3M12 18v2"/>',
    garbage: '<path d="M5 7h14l-1.5 13h-11zM9 7V4h6v3M3 7h18"/>',
    power: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    office: '<path d="M4 21V9l8-5 8 5v12M9 21v-6h6v6"/>',
    other: '<path d="M12 5v14M5 12h14"/>',
    home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
    guides: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
    mine: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
    near: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="M9 5l7 7-7 7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>', camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', check: '<path d="M5 12l5 5 9-10"/>',
    share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v8h14v-8"/>', plus: '<path d="M12 5v14M5 12h14"/>', ext: '<path d="M7 4H4v16h16v-3M13 4h7v7M20 4 10 14"/>',
    trash: '<path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', dots: '<path d="M12 6h.01M12 12h.01M12 18h.01" stroke-width="3"/>',
  };
  const ico = (n, size = 24, sw = 2) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  const BANG = (fill) => `<svg class="bang" aria-hidden="true" viewBox="0 0 64 64"><g transform="rotate(-8 32 32)" fill="${fill}"><path d="M25.5 9h13l-2.6 31.5h-7.8z"/><circle cx="32" cy="50.5" r="6"/></g></svg>`;
  const TYPES = ['water', 'road', 'garbage', 'power', 'office', 'other'];
  const LONG = ['today', 'days', 'weeks', 'months'];

  /* ---------- look and language ---------- */
  const mq = matchMedia('(prefers-color-scheme: light)');
  const look = () => (S.theme === 'auto' ? (mq.matches ? 'paper' : 'night') : S.theme);
  const applyLook = () => {
    const l = look();
    document.documentElement.dataset.theme = l;
    const m = $('meta[name="theme-color"]');
    if (m) m.content = l === 'paper' ? '#F6F0E4' : '#141012';
  };
  mq.addEventListener && mq.addEventListener('change', () => { if (S.theme === 'auto') { applyLook(); render(); } });
  const applyLang = () => { document.documentElement.lang = S.lang; };

  /* ---------- storage for the draft (files need IndexedDB) ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no idb'));
    const r = indexedDB.open('aiyo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const idb = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('kv', mode); const st = tx.objectStore('kv'); const q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); };
  const idbGet = (k) => idb('readonly', (s) => s.get(k)).catch(() => null);
  const idbSet = (k, v) => idb('readwrite', (s) => s.put(v, k)).catch(() => null);
  const idbDel = (k) => idb('readwrite', (s) => s.delete(k)).catch(() => null);

  /* ---------- the report being written ---------- */
  const blank = () => ({ type: '', long: '', what: '', files: [], voice: null, voiceMs: 0, where: '', district: S.district || '', contact: S.contact || '', guide: '', step: 1, updated: 0 });
  let R = blank();
  let hasDraft = false;
  let saveTimer = null;
  const isEmptyDraft = (r) => !r.type && !r.long && !r.what.trim() && !r.files.length && !r.voice && !r.where.trim();
  const saveDraft = (now) => {
    clearTimeout(saveTimer);
    const go = () => {
      if (isEmptyDraft(R)) { hasDraft = false; return idbDel('draft'); }
      R.updated = Date.now(); hasDraft = true;
      return idbSet('draft', Object.assign({}, R));
    };
    if (now) return go();
    saveTimer = setTimeout(go, 400);
    return null;
  };
  const loadDraft = async () => {
    const d = await idbGet('draft');
    if (d && !isEmptyDraft(Object.assign(blank(), d))) { R = Object.assign(blank(), d); hasDraft = true; }
  };

  /* ---------- my complaints (kept on this phone) ---------- */
  const mine = () => store.get('mine', []);
  const setMine = (l) => store.set('mine', l);
  const isFixed = (c) => !!c.fixedAt || c.status === 'fixed';

  /* ---------- account (v022). Optional: the server keeps the session in cookies this page can't read ---------- */
  let ME = { enabled: false, google: false, signedIn: false, user: null };
  const api = async (path, body, method) => {
    const init = body !== undefined
      ? { method: method || 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }
      : { credentials: 'same-origin', cache: 'no-store' };
    const r = await fetch('/api/' + path, init);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || t('e_generic')); e.status = r.status; throw e; }
    return j;
  };
  const isTeamUser = () => !!(ME.signedIn && ME.user && (ME.user.role === 'team' || ME.user.role === 'admin'));
  const isAdmin = () => !!(ME.signedIn && ME.user && ME.user.role === 'admin');
  const loadMe = async () => { try { ME = await api('me'); } catch (e) { /* offline, or a preview without the server */ } return ME; };
  // statuses from the server, merged into the list kept on this phone
  const mergeServer = (items, fromAccount) => {
    const list = mine();
    items.forEach((x) => {
      const i = list.findIndex((c) => c.ref === x.ref);
      const base = i >= 0 ? list[i] : { ref: x.ref, type: x.category || 'other', where: [x.place, x.district].filter(Boolean).join(', '), what: x.what, at: x.created_at };
      const m = Object.assign({}, base, { status: x.status, updatedAt: x.updated_at, note: x.note || '' });
      if (fromAccount) m.account = true;
      if (x.status === 'fixed' && !m.fixedAt) m.fixedAt = x.updated_at;
      if (i >= 0) list[i] = m; else list.push(m);
    });
    list.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
    setMine(list);
  };
  let syncing = false, lastSync = 0;
  const sync = async () => {
    if (syncing || !navigator.onLine) return;
    syncing = true; lastSync = Date.now();
    try {
      await loadMe();
      if (!ME.enabled) return;
      const local = mine().filter((c) => c.claim && !c.account);
      if (ME.signedIn) {
        if (local.length) await api('my/claim', { items: local.map((c) => ({ ref: c.ref, claim: c.claim })) }).catch(() => {});
        mergeServer((await api('my/complaints')).items, true);
      } else if (local.length) {
        mergeServer((await api('track', { items: local.map((c) => ({ ref: c.ref, claim: c.claim })) })).items, false);
      }
    } catch (e) { /* try again next time */ } finally {
      syncing = false;
      if (['mine', 'home', 'me', 'team', 'members', 'signin', 'welcome'].includes(route.name)) render();
    }
  };
  const STAT = { new: 'pill_sent', reviewing: 'pill_checking', approved: 'pill_checked', posted: 'pill_posted', fixed: 'pill_fixed', rejected: 'pill_rejected', duplicate: 'pill_duplicate' };
  const statusKey = (c) => (c.fixedAt && c.status !== 'rejected' ? 'pill_fixed' : STAT[c.status] || 'pill_sent');
  const statusClass = (c) => (isFixed(c) ? 'is-fixed' : c.status === 'rejected' || c.status === 'duplicate' ? 'is-off' : 'is-sent');
  const WIDE = () => matchMedia('(min-width: 900px)').matches;

  /* ---------- guides (cached by the service worker, so they work offline) ---------- */
  let G = null, gErr = false, gLoading = null, gHook = false;
  const loadGuides = () => gLoading || (gLoading = fetch('guides.json?v=' + VER).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((j) => { G = j; G.by = {}; j.guides.forEach((g) => { G.by[g.id] = g; }); gErr = false; })
    .catch(() => { gErr = true; gLoading = null; }));
  const catName = (c) => t('cat_' + c);

  /* ---------- router: hash routes, with our own history depth so Back never leaves the app ---------- */
  let route = { name: 'home', arg: '' };
  const parse = () => {
    const h = location.hash.replace(/^#\/?/, '');
    const [name, arg] = h.split('/');
    return { name: name || 'home', arg: arg || '' };
  };
  const depth = () => (history.state && history.state.d) || 0;
  const scrolls = {};
  const go = (hash, replace) => {
    scrolls[location.hash] = scrollY;
    if (replace) history.replaceState({ d: depth() }, '', hash);
    else history.pushState({ d: depth() + 1 }, '', hash);
    show(false);
  };
  const back = (fallback) => { if (depth() > 0) history.back(); else go(fallback, true); };
  // leaving the report flow: drop its steps from history, so Back never lands on an empty step
  let rBase = -1, pending = null, pendingTo = false;
  const leaveReport = (hash) => {
    const n = rBase >= 0 ? depth() - rBase : 0;
    rBase = -1;
    if (n > 0) { pending = hash; pendingTo = true; history.go(-n); } else if (hash) go(hash, true);
  };
  addEventListener('popstate', () => {
    if (pendingTo) { pendingTo = false; const h = pending; pending = null; if (h) { go(h); return; } }
    show(true);
  });

  /* ---------- tab bar ---------- */
  const tabs = (cur) => `
  <nav class="tabs" aria-label="Main"><div class="tabs-in">
    <a class="side-brand" href="#/home" aria-label="aiyo!">aiyo<b>!</b></a>
    <a class="tab" href="#/home" ${cur === 'home' ? 'aria-current="page"' : ''}>${ico('home')}${t('tab_home')}</a>
    <a class="tab" href="#/guides" ${cur === 'guides' ? 'aria-current="page"' : ''}>${ico('guides')}${t('tab_guides')}</a>
    <a class="fab" href="#/report" data-act="report" aria-label="${esc(t('tab_report'))}">${BANG('#141012')}<span class="fab-label">${esc(t('tab_report'))}</span></a>
    <a class="tab" href="#/mine" ${cur === 'mine' ? 'aria-current="page"' : ''}>${ico('mine')}${t('tab_mine')}</a>
    <a class="tab" href="#/near" ${cur === 'near' ? 'aria-current="page"' : ''}>${ico('near')}${t('tab_near')}</a>
    ${isTeamUser() ? `<a class="tab side-only" href="#/team" ${cur === 'team' ? 'aria-current="page"' : ''}>${ico('flag')}${esc(t('nav_team'))}</a>` : ''}
    <a class="tab side-only side-me" href="#/me" ${cur === 'me' ? 'aria-current="page"' : ''}>${ico('user')}<span class="side-me-name">${esc(ME.signedIn ? (ME.user.name || ME.user.email) : t('p_title'))}</span></a>
  </div></nav>`;
  const topActions = () => `<div class="top-actions">
      <button class="icon-btn" type="button" data-act="look" aria-label="${esc(look() === 'night' ? t('to_paper') : t('to_night'))}">${ico(look() === 'night' ? 'sun' : 'moon', 21)}</button>
      <a class="icon-btn" href="#/me" aria-label="${esc(t('profile'))}">${ico('user', 22)}</a>
    </div>`;
  const backBar = (fallback, title, note) => `<div class="bar">
      <button class="icon-btn" type="button" data-back="${fallback}" aria-label="${esc(t('back'))}">${ico('back', 22, 2.2)}</button>
      <div class="bar-title">${esc(title || '')}</div>${note ? `<div class="bar-note">${esc(note)}</div>` : ''}</div>`;

  /* ---------- screens ---------- */
  const typeRow = (c, sel) => `<a class="row ${sel ? 'is-sel' : ''}" href="#/mine/${esc(c.ref)}" ${sel ? 'aria-current="true"' : ''}>
      <div class="row-ico">${ico(c.type || 'other', 26)}</div>
      <div class="row-main"><div class="row-title">${esc(t('t_' + (c.type || 'other')))}${c.where ? ' · ' + esc(c.where.split(',')[0]) : ''}</div>
      <div class="row-sub">${esc(t('m_ref'))} ${esc(c.ref)} · ${esc(t('m_sent_on', { d: fmtDate(c.at) }))}</div></div>
      <span class="pill ${statusClass(c)}">${esc(t(statusKey(c)))}</span></a>`;
  // office codes that fit the small square (the full office name is shown underneath)
  const CODE = { Immigration: 'IMM', 'Water Board': 'NWSDB', 'Labour Dept': 'DOL', Education: 'MOE', 'Exams Dept': 'DOE', Ombudsman: 'OMB', Railways: 'SLR', Health: 'MOH', Police: 'POLICE', 'gov.lk': 'GOV' };
  const code = (s) => (s.length <= 6 ? s : CODE[s] || s.slice(0, 5).toUpperCase());
  const guideRow = (g) => `<a class="row grow" href="#/guides/${g.id}"><div class="code">${esc(code(g.short))}</div>
      <div class="row-main"><div class="row-title">${esc(g.name)}${g.state === 'recheck' ? `<span class="badge">${esc(t('badge_recheck'))}</span>` : g.state === 'people' ? `<span class="badge">${esc(t('badge_people'))}</span>` : ''}</div>
      <div class="row-sub">${esc(g.office)}</div></div><span class="chev">${ico('chev', 18)}</span></a>`;

  const vHome = () => {
    const list = mine().filter((c) => !isFixed(c)).slice(0, WIDE() ? 4 : 2);
    const pop = G ? G.popular.slice(0, 3).map(([id, task]) => G.by[id] && guideRow(Object.assign({}, G.by[id], { name: task }))).join('') : '';
    return `<div class="view enter">
      <div class="top"><div class="word" aria-label="aiyo!">aiyo<b>!</b></div>${topActions()}</div>
      ${navigator.onLine ? '' : `<div class="offline-pill">${esc(t('offline'))}</div>`}
      <div class="home-cols"><div class="col">
      <section class="hero" aria-labelledby="hq"><h1 class="h" id="hq">${esc(t('home_q'))}</h1>
        <div class="tiles">${TYPES.map((k) => `<button class="tile ${k === 'other' ? 'is-other' : ''}" type="button" data-act="start" data-type="${k}">${ico(k, 24, k === 'other' ? 2.4 : 2)}${esc(t('t_' + k))}</button>`).join('')}</div>
      </section>
      ${!isApp() && PHONE && !store.get('skipInstall', false) ? `<div class="inst-card"><img src="app-icon-192.png" alt="" width="48" height="48">
        <a class="row-main" href="#/install" style="text-decoration:none;color:inherit"><div class="row-title">${esc(t('i_title'))}</div><div class="row-sub">${esc(t('inst_card_p'))}</div></a>
        <button class="icon-btn" type="button" data-act="inst-hide" aria-label="${esc(t('inst_hide'))}" style="border:0;background:transparent">${ico('close', 20)}</button></div>` : ''}
      ${hasDraft ? `<button class="row" type="button" data-act="resume"><div class="row-ico">${ico('flag', 24)}</div><div class="row-main"><div class="row-title">${esc(t('draft_card'))}</div><div class="row-sub">${esc(R.type ? t('t_' + R.type) + ' · ' : '')}${esc(t('draft_sub'))}</div></div><span class="chev">${ico('chev', 18)}</span></button>` : ''}
      ${ME.enabled && !ME.signedIn ? `<a class="row" href="#/signin"><div class="row-ico">${ico('user', 24)}</div><div class="row-main"><div class="row-title">${esc(t('acc_signin'))}</div><div class="row-sub">${esc(t('acc_short'))}</div></div><span class="chev">${ico('chev', 18)}</span></a>` : ''}
      </div><div class="col">
      <section class="sec"><div class="sec-head"><h2 class="h">${esc(t('your_c'))}</h2>${mine().length ? `<a href="#/mine">${esc(t('see_all'))}</a>` : ''}</div>
        ${list.length ? list.map(typeRow).join('') : `<p class="note">${esc(t('none_yet'))}</p>`}</section>
      ${pop ? `<section class="sec"><div class="sec-head"><h2 class="h">${esc(t('popular'))}</h2><a href="#/guides">${esc(t('see_all'))}</a></div><div class="glist">${pop}</div></section>` : ''}
      </div></div>
    </div>${tabs('home')}`;
  };

  let gq = '', gcat = 'all';
  const gMatch = () => {
    const words = gq.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return G.guides.filter((g) => (gcat === 'all' || g.cat === gcat) && (!words.length || words.every((w) => g.hay.includes(w))));
  };
  const gResults = () => {
    if (!G) return gErr ? `<div class="empty"><p>${esc(t('g_fail'))}</p><button class="btn" type="button" data-act="g-retry">${esc(t('retry'))}</button></div>` : `<p class="hint">${esc(t('g_loading'))}</p>`;
    if (!G.guides[0].hay) G.guides.forEach((g) => { g.hay = [g.name, g.office, g.short, catName(g.cat), TXT.en['cat_' + g.cat], (G.keys || {})[g.cat] || ''].join(' ').toLowerCase(); });
    const showPop = !gq.trim() && gcat === 'all';
    const res = gMatch();
    return (showPop ? `<div class="group-title">${esc(t('g_most'))}</div><div class="gcards">${G.popular.slice(0, 4).map(([id, task]) => {
      const g = G.by[id]; if (!g) return '';
      return `<a class="gcard" href="#/guides/${g.id}"><span class="stamp">${esc(g.short)}</span><div><b>${esc(task)}</b><br><small>${esc(g.office)}</small></div></a>`;
    }).join('')}</div><div class="group-title">${esc(t('g_count', { n: res.length }))}</div>` : `<div class="group-title" aria-live="polite">${esc(t('g_count', { n: res.length }))}</div>`)
      + (res.length ? `<div class="glist two">${res.map(guideRow).join('')}</div>` : `<div class="empty"><h2 class="h">${esc(t('g_none'))}</h2><p>${esc(t('g_none2'))}</p></div>`);
  };
  const vGuides = () => {
    const n = G ? G.guides.length : 104;
    return `<div class="view enter">
      <div class="top"><h1 class="h page-title">${esc(t('g_title'))}</h1>${topActions()}</div>
      <p class="lede">${esc(t('g_lede'))}${S.lang !== 'en' ? ' ' + esc(t('g_english')) : ''}</p>
      <label class="search">${ico('search', 20)}<span class="sr-only">${esc(t('g_search', { n }))}</span>
        <input type="search" data-gq value="${esc(gq)}" placeholder="${esc(t('g_search', { n }))}" autocomplete="off" enterkeyhint="search"></label>
      <div class="hscroll" role="group" aria-label="${esc(t('g_title'))}">
        <button class="chip" type="button" data-act="gcat" data-cat="all" aria-pressed="${gcat === 'all'}">${esc(t('g_all'))}</button>
        ${G ? G.cats.map(([c, , k]) => `<button class="chip" type="button" data-act="gcat" data-cat="${c}" aria-pressed="${gcat === c}">${esc(catName(c))} <span class="muted">${k}</span></button>`).join('') : ''}
      </div>
      <div class="sec" data-gres>${gResults()}</div>
      ${G && swReady ? `<p class="hint" style="display:flex;gap:8px;align-items:center"><span style="color:var(--green)">${ico('check', 18, 2.6)}</span>${esc(t('g_offline', { n: G.guides.length }))}</p>` : ''}
    </div>${tabs('guides')}`;
  };

  const vGuide = (id) => {
    if (!G) return `<div class="view">${backBar('#/guides', '')}<p class="hint">${esc(gErr ? t('g_fail') : t('g_loading'))}</p></div>${tabs('guides')}`;
    const g = G.by[id];
    if (!g) return `<div class="view">${backBar('#/guides', '')}<div class="empty"><h2 class="h">${esc(t('g_none'))}</h2></div></div>${tabs('guides')}`;
    const state = g.state === 'recheck' ? `<p class="gd-state is-hold"><i></i>${esc(t('gd_hold'))}</p>`
      : `<p class="gd-state"><i></i>${esc(t(g.state === 'people' ? 'gd_people' : 'gd_draft', { d: G.checked }))}</p>`;
    let last = null;
    const steps = g.state === 'recheck' ? `<p>${esc(t('gd_holdsteps'))}</p>` : `<ol class="steps">${g.steps.map(([s, dom, url]) => {
      const link = url && url !== last ? `<a class="src" href="${esc(url)}" target="_blank" rel="noopener">${esc(dom)} ↗</a>` : '';
      last = url || last;
      return `<li><div><p>${esc(s)}</p>${link}</div></li>`;
    }).join('')}</ol>`;
    return `<div class="view enter">${backBar('#/guides', catName(g.cat))}
      <header class="gd-head"><span class="stamp" style="align-self:flex-start">${esc(g.short)}</span><h1 class="h">${esc(g.name)}</h1>
        <div class="gd-office">${esc(g.office)}</div>${g.who ? `<div><b>${esc(t('gd_for'))}</b> ${esc(g.who)}</div>` : ''}${state}</header>
      <section class="box"><h2>${esc(t('gd_bring'))}</h2><ul>${g.bring.length ? g.bring.map((b) => `<li>${esc(b)}</li>`).join('') : `<li>${esc(t('gd_nothing'))}</li>`}</ul></section>
      <section class="box"><h2>${esc(t('gd_steps'))}</h2>${steps}</section>
      ${g.watch.length ? `<section class="box is-warn"><h2>${esc(t('gd_watch'))}</h2><ul>${g.watch.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>` : ''}
      ${g.src.length ? `<section class="box"><h2>${esc(t('gd_sources'))}</h2><ul class="srcs">${g.src.map(([ti, url, lab]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(ti)}</a><small>${esc(lab)}</small></li>`).join('')}</ul></section>` : ''}
      <button class="btn btn-block" type="button" data-act="start" data-type="office" data-guide="${g.id}">${ico('flag', 20)}${esc(t('gd_report'))}</button>
    </div>${tabs('guides')}`;
  };

  /* report flow */
  let rErr = '';
  let urls = [];
  const freeUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  const objUrl = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const fmtT = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const rBar = (n) => `<div class="bar">
      <button class="icon-btn" type="button" data-act="r-back" aria-label="${esc(n === 1 ? t('r_close') : t('back'))}">${ico(n === 1 ? 'close' : 'back', 22, 2.2)}</button>
      <div class="bar-title">${esc(t('r_title'))}</div><div class="bar-note">${esc(t('r_step', { n }))}</div></div>
      <div class="progress" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  const dock = (primary, act, disabled) => `<div class="dock"><div class="dock-in">
      <button class="btn" type="button" data-act="r-save">${esc(t('r_save'))}</button>
      <button class="btn btn-primary" type="button" data-act="${act}" ${disabled ? 'disabled' : ''}>${esc(primary)}</button></div></div>`;
  const errLine = () => `<p class="err" role="alert" data-rerr ${rErr ? '' : 'hidden'}>${esc(rErr)}</p>`;
  const shotsHtml = () => R.files.map((f, i) => {
    const kind = (f.type || '').split('/')[0];
    const media = kind === 'image' ? `<img src="${objUrl(f)}" alt="">` : kind === 'video' ? `<video src="${objUrl(f)}#t=0.1" muted playsinline preload="metadata"></video>` : `<span>${esc(f.name || 'file')}<br>${kb(f.size)}</span>`;
    return `<div class="shot">${media}<button class="shot-x" type="button" data-act="r-rm" data-i="${i}" aria-label="${esc(t('r_remove', { x: f.name || '' }))}">${ico('close', 16, 2.6)}</button></div>`;
  }).join('') + (R.files.length < 6 ? `<label class="shot shot-add">${ico('camera', 26)}${esc(t('r_add'))}<input class="sr-only" type="file" data-files multiple accept="image/*,video/*,audio/*,application/pdf,.docx"></label>` : '');
  const voiceHtml = () => {
    if (recState) return `<button class="btn" type="button" data-act="r-rec" aria-pressed="true"><span class="rec-dot"></span>${esc(t('r_stop'))}</button><span class="hint" data-rectime>${esc(t('r_recording', { t: '0:00' }))}</span>`;
    if (R.voice) return `<audio controls src="${objUrl(R.voice)}"></audio><button class="btn" type="button" data-act="r-rec">${ico('mic', 20)}${esc(t('r_again'))}</button><button class="linkish" type="button" data-act="r-vdel">${esc(t('r_voice_del'))}</button><span class="hint">${esc(t('r_voice_len', { t: fmtT(R.voiceMs) }))}</span>`;
    return `<button class="btn" type="button" data-act="r-rec">${ico('mic', 20)}${esc(t('r_voice'))}</button>`;
  };

  const vReport = (step) => {
    freeUrls();
    const n = Math.min(4, Math.max(1, +step || R.step || 1));
    R.step = n;
    if (n === 1) {
      return `<div class="view no-tabs enter">${rBar(1)}<h1 class="h q">${esc(t('r_q1'))}</h1>
        <div class="choice-grid" role="group" aria-label="${esc(t('r_q1'))}">${TYPES.map((k) => `<button class="choice" type="button" data-act="r-type" data-type="${k}" aria-pressed="${R.type === k}">${ico(k, 26)}${esc(t('t_' + k))}</button>`).join('')}</div>
        <div class="field"><div class="label" id="hl">${esc(t('r_how_long'))}</div>
          <div class="seg4" role="group" aria-labelledby="hl">${LONG.map((k) => `<button class="chip" type="button" data-act="r-long" data-long="${k}" aria-pressed="${R.long === k}">${esc(t('hl_' + k))}</button>`).join('')}</div></div>
        ${errLine()}</div>${dock(t('r_next'), 'r-next1')}`;
    }
    if (n === 2) {
      return `<div class="view no-tabs enter">${rBar(2)}<h1 class="h q">${esc(t('r_q2'))}</h1>
        <div class="field"><div class="label">${esc(t('r_photos'))}</div><div class="shots" data-shots>${shotsHtml()}</div><p class="hint">${esc(t('r_photos_hint'))}</p></div>
        <div class="field"><label class="label" for="r-what">${esc(t('r_what'))} <span>${esc(t('r_any'))}</span></label>
          <textarea class="textarea" id="r-what" data-bind="what" rows="4" maxlength="5000" placeholder="${esc(t('r_what_ph'))}">${esc(R.what)}</textarea></div>
        <div class="voice" data-voice>${voiceHtml()}</div>
        ${errLine()}</div>${dock(t('r_next_where'), 'r-next2')}`;
    }
    if (n === 3) {
      return `<div class="view no-tabs enter">${rBar(3)}<h1 class="h q">${esc(t('r_q3'))}</h1>
        <div class="field"><label class="label" for="r-where">${esc(t('r_place'))}</label>
          <input class="input" id="r-where" data-bind="where" maxlength="240" value="${esc(R.where)}" autocomplete="off" enterkeyhint="next"><p class="hint">${esc(t('r_place_hint'))}</p></div>
        <div class="field"><label class="label" for="r-district">${esc(t('r_district'))}</label>
          <select class="select" id="r-district" data-bind="district"><option value="">${esc(t('r_district_pick'))}</option>
          ${DISTRICTS.map((d) => `<option value="${d[0]}" ${R.district === d[0] ? 'selected' : ''}>${esc(dName(d[0]))}</option>`).join('')}</select></div>
        ${errLine()}</div>${dock(t('r_next'), 'r-next3')}`;
    }
    const where = [R.where.trim(), R.district ? dName(R.district) : ''].filter(Boolean).join(', ');
    const g = R.guide && G && G.by[R.guide];
    return `<div class="view no-tabs enter">${rBar(4)}<h1 class="h q">${esc(t('r_q4'))}</h1>
      <div class="summary"><dl>
        <dt>${esc(t('sum_type'))}</dt><dd>${esc(R.type ? t('t_' + R.type) : t('not_said'))}${R.long ? ' · ' + esc(t('hl_' + R.long)) : ''}</dd>
        <dt>${esc(t('sum_where'))}</dt><dd>${esc(where || t('not_said'))}</dd>
        ${R.what.trim() ? `<dt>${esc(t('sum_details'))}</dt><dd>${esc(R.what.trim().slice(0, 160))}${R.what.trim().length > 160 ? '…' : ''}</dd>` : ''}
        <dt>${esc(t('sum_files'))}</dt><dd>${R.files.length || esc(t('none'))}</dd>
        ${R.voice ? `<dt>${esc(t('sum_voice'))}</dt><dd>${esc(fmtT(R.voiceMs))}</dd>` : ''}
        ${g ? `<dt>${esc(t('sum_guide'))}</dt><dd>${esc(g.name)}</dd>` : ''}
      </dl><button class="linkish" type="button" data-act="r-edit" style="align-self:flex-start;color:inherit;text-decoration:underline">${esc(t('edit'))}</button></div>
      <div class="field"><label class="label" for="r-contact">${esc(t('r_contact'))} <span>${esc(t('r_optional'))}</span></label>
        <input class="input" id="r-contact" data-bind="contact" maxlength="120" value="${esc(R.contact)}" autocomplete="tel" inputmode="email"><p class="hint">${esc(t('r_contact_hint'))}</p></div>
      <label class="check"><input type="checkbox" data-true ${R.sure ? 'checked' : ''}><span>${esc(t('r_true'))}</span></label>
      <div class="ts" data-ts></div>
      <p class="note">${esc(t('r_check_note'))}</p>
      ${errLine()}</div>${dock(t('r_send'), 'r-send')}`;
  };

  let lastRef = null;
  const vDone = () => {
    const c = lastRef ? mine().find((x) => x.ref === lastRef.ref) : null;
    if (!c) return vHome();
    return `<div class="view no-tabs done enter">
      <span class="stamp is-green">${esc(t('done_stamp'))}</span>
      <h1 class="h">${esc(t('done_title'))}</h1>
      <div><div class="hint">${esc(t('done_ref'))}</div><div class="ref">${esc(c.ref)}</div></div>
      ${lastRef.failed ? `<p class="note is-warn">${esc(t('done_failed', { n: lastRef.failed }))}</p>` : ''}
      <p class="note">${esc(t('done_text'))}</p>
      <div class="btn-col"><button class="btn btn-primary" type="button" data-act="done-mine" data-ref="${esc(c.ref)}">${esc(t('done_mine'))}</button><a class="btn" href="#/home" data-replace>${esc(t('done_home'))}</a></div>
    </div>`;
  };

  let mTab = 'open';
  const mineDetail = (c) => {
    const st = c.status || 'new';
    const on = { checked: ['approved', 'posted', 'fixed'].includes(st), posted: ['posted', 'fixed'].includes(st), fixed: isFixed(c) };
    const steps = [['tl_sent', true, fmtDate(c.at)], ['tl_checked', on.checked], ['tl_posted', on.posted], ['tl_waiting', on.posted], ['tl_fixed', on.fixed, on.fixed && c.fixedAt ? fmtDate(c.fixedAt) : '']];
    let note;
    if (st === 'rejected') note = t('st_rejected') + (c.note ? ' ' + c.note : '');
    else if (st === 'duplicate') note = t('st_duplicate') + (c.note ? ' ' + c.note : '');
    else if (c.note) note = t('st_teamnote') + ': ' + c.note;
    else if (c.fixedAt && st !== 'fixed') note = t('m_you_fixed', { d: fmtDate(c.fixedAt) });
    else if (c.status && c.updatedAt) note = t('st_updated', { d: fmtDate(c.updatedAt) });
    else note = t(ME.enabled ? 'st_waiting' : 'm_status_note');
    return `<section class="track">
        <div class="track-top"><div><h1 class="h">${esc(t('t_' + (c.type || 'other')))}${c.where ? ' · ' + esc(c.where.split(',')[0]) : ''}</h1>
          <small>${esc(t('m_ref'))} ${esc(c.ref)} · ${esc(t('m_sent_on', { d: fmtDate(c.at) }))}</small></div>
          <span class="stamp on-card ${isFixed(c) ? 'is-green' : ''}">${esc(t(statusKey(c)))}</span></div>
        ${c.what ? `<p style="margin:0">${esc(c.what)}</p>` : ''}
        <ol class="tl">${steps.map(([k, done, d]) => `<li class="${done ? 'on' : ''}"><div><b>${esc(t(k))}</b>${d ? `<small>${esc(d)}</small>` : ''}</div></li>`).join('')}</ol>
        <p class="note">${esc(note)}</p>
        <div class="btn-row"><button class="btn btn-line" type="button" data-act="m-copy" data-ref="${esc(c.ref)}">${esc(t('m_copy'))}</button>
          ${st === 'fixed' || st === 'rejected' || st === 'duplicate' ? '' : `<button class="btn ${c.fixedAt ? 'btn-line' : 'btn-primary'}" type="button" data-act="m-fixed" data-ref="${esc(c.ref)}">${esc(t(c.fixedAt ? 'm_notfixed' : 'm_isfixed'))}</button>`}</div>
      </section>
      <button class="item is-danger" type="button" data-act="m-remove" data-ref="${esc(c.ref)}" style="justify-content:center">${ico('trash', 20)}${esc(t('m_remove'))}</button>`;
  };
  const vMine = (sel) => {
    const all = mine();
    const open = all.filter((c) => !isFixed(c)), fixed = all.filter(isFixed);
    const list = mTab === 'open' ? open : fixed;
    const wide = WIDE();
    const pick = wide ? all.find((c) => c.ref === sel) || list[0] : null;
    const listHtml = list.length ? `<div class="glist">${list.map((c) => typeRow(c, pick && c.ref === pick.ref)).join('')}</div>` : `<div class="empty">${BANG('var(--accent)').replace('class="bang"', 'class="bang" style="width:64px;height:64px"')}
        <h2 class="h">${esc(t('m_empty_t'))}</h2><p>${esc(t(mTab === 'open' ? 'm_empty' : 'm_empty_fixed'))}</p>
        ${mTab === 'open' ? `<button class="btn btn-primary" type="button" data-act="report">${esc(t('tab_report'))}</button>` : ''}</div>`;
    const acct = ME.enabled && !ME.signedIn ? `<a class="note" href="#/signin" style="text-decoration:none;display:block">${esc(t('acc_mine'))} <b style="color:var(--accent-text)">${esc(t('acc_signin'))} →</b></a>` : '';
    return `<div class="view enter">
      <div class="top"><h1 class="h page-title">${esc(t('m_title'))}</h1>${topActions()}</div>
      <div class="seg" role="group"><button type="button" data-act="mtab" data-tab="open" aria-pressed="${mTab === 'open'}">${esc(t('m_open'))} (${open.length})</button>
        <button type="button" data-act="mtab" data-tab="fixed" aria-pressed="${mTab === 'fixed'}">${esc(t('m_fixed'))} (${fixed.length})</button></div>
      ${pick ? `<div class="split"><div class="pane-list">${listHtml}${acct}</div><div class="pane-detail">${mineDetail(pick)}</div></div>` : listHtml + acct}
    </div>${tabs('mine')}`;
  };
  const vMineOne = (ref) => {
    const c = mine().find((x) => x.ref === ref);
    if (!c) return vMine();
    if (WIDE()) { mTab = isFixed(c) ? 'fixed' : 'open'; return vMine(ref); }
    return `<div class="view enter">${backBar('#/mine', t('m_title'))}${mineDetail(c)}</div>${tabs('mine')}`;
  };

  let mapReady = !!window.LK_MAP, mapLoading = false;
  const loadMap = () => {
    if (mapReady || mapLoading) return;
    mapLoading = true;
    const s = document.createElement('script');
    s.src = '/map.js'; s.async = true;
    s.onload = () => { mapReady = true; if (route.name === 'near') render(); };
    s.onerror = () => { mapLoading = false; };
    document.head.appendChild(s);
  };
  const mapSvg = () => {
    const M = window.LK_MAP;
    if (!M) return `<div class="map-card"></div>`;
    return `<div class="map-card" style="padding:14px"><svg viewBox="0 0 ${M.w} ${M.h}" style="width:58%;max-height:340px" role="group" aria-label="${esc(t('n_tap'))}">
      ${M.districts.map((d) => `<path d="${d.d}" data-act="near-d" data-d="${esc(d.n)}" fill="${d.n === S.district ? 'var(--accent)' : 'var(--dash)'}" stroke="var(--surface)" stroke-width="2" style="cursor:pointer"><title>${esc(dName(d.n))}</title></path>`).join('')}
    </svg></div>`;
  };
  const vNear = () => {
    loadMap();
    const d = S.district ? dName(S.district) : '';
    return `<div class="view enter">
      <div class="top"><h1 class="h page-title">${esc(t('n_title'))}</h1>${topActions()}</div>
      <p class="lede">${esc(t('n_lede'))}</p>
      ${mapSvg()}
      <div class="field"><label class="label" for="n-d">${esc(t('n_your_d'))}</label>
        <select class="select" id="n-d" data-act="near-sel"><option value="">${esc(t('r_district_pick'))}</option>
        ${DISTRICTS.map((x) => `<option value="${x[0]}" ${S.district === x[0] ? 'selected' : ''}>${esc(dName(x[0]))}</option>`).join('')}</select>
        <p class="hint">${esc(t('n_tap'))}</p></div>
      <div class="empty" style="padding:10px 6px"><h2 class="h">${esc(t('n_empty_t'))}</h2><p>${esc(t('n_empty', { d: d || t('n_yourd') }))}</p></div>
      <div class="sec"><div class="label">${esc(t('n_follow'))}</div><div class="socials">
        <a href="https://www.instagram.com/aiyoo.lk/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@aiyoo.lk" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/profile.php?id=61596390873628" target="_blank" rel="noopener">Facebook</a></div></div>
      <div class="hero"><h2 class="h" style="font-size:24px">${esc(d ? t('n_seen', { d }) : t('n_seen_any'))}</h2><button class="btn btn-primary" type="button" data-act="report">${esc(t('n_report'))}</button></div>
    </div>${tabs('near')}`;
  };

  const opt3 = (act, cur, list) => `<div class="opts" role="group">${list.map(([v, label, lang]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${cur === v}" ${lang ? `lang="${lang}"` : ''}>${esc(label)}</button>`).join('')}</div>`;
  const vMe = () => {
    const all = mine();
    return `<div class="view enter">${backBar('#/home', t('p_title'))}
      ${ME.signedIn ? `<div class="me-card"><div class="avatar" role="img" aria-label="aiyo!"></div><div style="min-width:0"><h1 class="h">${esc(ME.user.name || t('p_you'))}</h1>
          <p class="hint" style="overflow-wrap:anywhere">${esc(t('p_you_signed'))} ${esc(ME.user.email)}</p>
          ${ME.user.role !== 'public' ? `<span class="pill is-sent" style="display:inline-block;margin-top:6px">${esc(t('acc_role_' + ME.user.role))}</span>` : ''}</div></div>`
        : `<div class="me-card"><div class="avatar" role="img" aria-label="aiyo!"></div><div><h1 class="h">${esc(t('p_you'))}</h1><p class="hint">${esc(t('p_noacct'))}</p></div></div>
          ${ME.enabled ? `<div class="hero" style="gap:10px"><p style="margin:0">${esc(t('acc_why'))}</p><a class="btn btn-primary" href="#/signin">${esc(t('acc_signin'))}</a></div>` : ''}`}
      ${isTeamUser() ? `<div class="group"><a class="item" href="#/team">${ico('flag', 22)}<span class="grow-1">${esc(t('nav_team'))}</span>${ico('chev', 18)}</a>
          ${isAdmin() ? `<a class="item" href="#/members">${ico('user', 22)}<span class="grow-1">${esc(t('team_members'))}</span>${ico('chev', 18)}</a>` : ''}</div>` : ''}
      <div class="stats"><div class="stat"><b>${all.length}</b><span>${esc(t('p_sent'))}</span></div><div class="stat"><b>${all.filter(isFixed).length}</b><span>${esc(t('p_fixedn'))}</span></div></div>
      <div class="field"><label class="label" for="p-contact">${esc(t('p_contact'))} <span>${esc(t('r_optional'))}</span></label>
        <input class="input" id="p-contact" data-act="p-contact" maxlength="120" value="${esc(S.contact)}" autocomplete="tel"><p class="hint">${esc(t('p_contact_hint'))}</p></div>
      <div class="group-title">${esc(t('p_lang'))}</div>
      <div class="group">${opt3('p-lang', S.lang, [['en', 'English', 'en'], ['si', 'සිංහල', 'si'], ['ta', 'தமிழ்', 'ta']])}</div>
      <div class="group-title">${esc(t('p_look'))}</div>
      <div class="group">${opt3('p-look', S.theme, [['night', t('look_night')], ['paper', t('look_paper')], ['auto', t('look_auto')]])}</div>
      <p class="hint" style="margin-top:-12px">${esc(t('p_look_hint'))}</p>
      ${isApp() || !PHONE ? '' : `<div class="group"><a class="item" href="#/install">${ico('plus', 22)}<span class="grow-1">${esc(t('p_install'))}</span>${ico('chev', 18)}</a></div>`}
      <div class="group-title">${esc(t('p_about'))}</div>
      <div class="group">
        <a class="item" href="/#how" target="_blank" rel="noopener"><span class="grow-1">${esc(t('p_how'))}</span>${ico('ext', 18)}</a>
        <a class="item" href="/privacy.html" target="_blank" rel="noopener"><span class="grow-1">${esc(t('p_privacy'))}</span>${ico('ext', 18)}</a>
        <a class="item" href="/terms.html" target="_blank" rel="noopener"><span class="grow-1">${esc(t('p_terms'))}</span>${ico('ext', 18)}</a>
        <a class="item" href="mailto:buildsbyhameed+aiyo@gmail.com"><span class="grow-1">${esc(t('p_contact_us'))}</span><small>buildsbyhameed+aiyo@gmail.com</small></a>
      </div>
      <div class="group-title">${esc(t('p_follow'))}</div>
      <div class="socials"><a href="https://www.instagram.com/aiyoo.lk/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@aiyoo.lk" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/profile.php?id=61596390873628" target="_blank" rel="noopener">Facebook</a></div>
      <div class="group">${ME.signedIn ? `<button class="item" type="button" data-act="signout">${ico('back', 20)}<span class="grow-1">${esc(t('acc_signout'))}</span></button>` : ''}
        <button class="item is-danger" type="button" data-act="p-clear">${ico('trash', 20)}<span class="grow-1">${esc(t('p_clear'))}</span></button>
        ${ME.signedIn && ME.user.role !== 'admin' ? `<button class="item is-danger" type="button" data-act="acc-delete">${ico('user', 20)}<span class="grow-1">${esc(t('acc_delete'))}</span></button>` : ''}</div>
      <p class="hint">${esc(t('p_indep'))}</p>
      <p class="ver">${esc(t('p_ver', { v: +VER }))}</p>
    </div>${tabs('')}`;
  };

  let bip = null, installed = false;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); bip = e; if (route.name === 'install') render(); });
  addEventListener('appinstalled', () => { installed = true; bip = null; if (route.name === 'install') render(); });
  const vInstall = () => {
    const shareIco = `<span style="display:inline-flex;vertical-align:-5px">${ico('share', 22)}</span>`;
    let how;
    if (installed) how = `<p class="note is-ok">${esc(t('i_done'))}</p>`;
    else if (bip) how = `<button class="btn btn-primary btn-block" type="button" data-act="install">${esc(t('i_install'))}</button>`;
    else if (IOS) how = `<ol class="how"><li><span>${esc(t('i_ios_1'))} ${shareIco}</span></li><li>${esc(t('i_ios_2'))}</li><li>${esc(t('i_ios_3'))}</li></ol><p class="hint" style="text-align:center">${esc(t('i_ios_safari'))}</p>`;
    else if (PHONE) how = `<ol class="how"><li>${esc(t('i_and_1'))}</li><li>${esc(t('i_and_2'))}</li></ol>`;
    else how = `<p class="note">${esc(t('i_desk', { url: location.host + '/app/' }))}</p>`;
    return `<div class="view no-tabs inst enter">
      <img class="inst-icon" src="app-icon-192.png" width="112" height="112" alt="aiyo!">
      <h1 class="h">${esc(t('i_title'))}</h1>
      <p class="inst-lede">${esc(t('i_lede'))}</p>
      <ul class="perks">${['perk1', 'perk2', 'perk3'].map((k) => `<li>${ico('check', 20, 2.6)}${esc(t(k))}</li>`).join('')}</ul>
      ${how}
      <p class="hint" style="text-align:center">${esc(t('i_free'))}</p>
      <button class="btn btn-block" type="button" data-act="use-browser">${esc(t('i_browser'))}</button>
      <a class="linkish" href="/" style="text-align:center">${esc(t('i_site'))}</a>
      <div class="opts" style="max-width:320px;margin:0 auto" role="group" aria-label="${esc(t('p_lang'))}">${[['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']].map(([v, l]) => `<button type="button" data-act="p-lang" data-v="${v}" lang="${v}" aria-pressed="${S.lang === v}">${l}</button>`).join('')}</div>
    </div>`;
  };

  /* ---------- sign in (v022): email code or Google ---------- */
  const SI = { step: 'email', email: '', err: '', busy: false, next: '' };
  const signinMsg = new URLSearchParams(location.search).get('signin');
  const vSignin = () => {
    if (ME.signedIn) return vMe();
    const head = `<div class="view no-tabs enter signin">${backBar('#/me', t('acc_signin'))}
      <div class="signin-card"><img class="inst-icon" src="app-icon-192.png" width="84" height="84" alt="" style="width:84px;height:84px;border-radius:20px">
      <h1 class="h">${esc(t('acc_title'))}</h1><p class="muted" style="margin:0">${esc(t('acc_why'))}</p>`;
    if (!ME.enabled) return head + `<p class="note">${esc(t('acc_off'))}</p></div></div>`;
    const err = `<p class="err" role="alert" data-serr ${SI.err ? '' : 'hidden'}>${esc(SI.err)}</p>`;
    if (SI.step === 'code') {
      return head + `<p class="note is-ok">${esc(t('acc_code_sent', { e: SI.email }))}</p>
        <div class="field"><label class="label" for="si-code">${esc(t('acc_code'))}</label>
          <input class="input code-input" id="si-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••"></div>
        ${err}
        <button class="btn btn-primary btn-block" type="button" data-act="si-verify" ${SI.busy ? 'disabled' : ''}>${esc(t('acc_verify'))}</button>
        <div class="btn-row"><button class="btn" type="button" data-act="si-again">${esc(t('acc_resend'))}</button><button class="btn" type="button" data-act="si-other">${esc(t('acc_other_email'))}</button></div>
      </div></div>`;
    }
    return head + (signinMsg === 'failed' ? `<p class="note is-warn">${esc(t('acc_failed'))}</p>` : '')
      + (ME.google ? `<a class="btn btn-block btn-google" href="/api/auth/google"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>${esc(t('acc_google'))}</a>
        <div class="or"><span>${esc(t('acc_or'))}</span></div>` : '')
      + `<div class="field"><label class="label" for="si-email">${esc(t('acc_email'))}</label>
          <input class="input" id="si-email" type="email" inputmode="email" autocomplete="email" maxlength="200" value="${esc(SI.email)}" enterkeyhint="send"></div>
        <div class="ts" data-ts></div>
        ${err}
        <button class="btn btn-primary btn-block" type="button" data-act="si-send" ${SI.busy ? 'disabled' : ''}>${esc(t('acc_send_code'))}</button>
      </div></div>`;
  };
  const siErr = (m) => { SI.err = m || ''; const el = $('[data-serr]', root); if (el) { el.textContent = SI.err; el.hidden = !SI.err; } };
  const siSend = async () => {
    const inp = $('#si-email', root);
    if (inp) SI.email = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(SI.email)) { siErr(t('acc_bad_email')); return; }
    const token = window.turnstile && tsId !== null ? window.turnstile.getResponse(tsId) : '';
    if (!token) { siErr(t('e_bot')); return; }
    SI.busy = true; siErr('');
    try { await api('auth/email', { email: SI.email, turnstile: token }); SI.step = 'code'; SI.err = ''; }
    catch (e) { SI.err = e.message; if (window.turnstile && tsId !== null) window.turnstile.reset(tsId); }
    SI.busy = false; render();
    const c = $('#si-code', root); if (c) c.focus();
  };
  const siVerify = async () => {
    const code = ($('#si-code', root) || {}).value || '';
    if (code.replace(/\D/g, '').length < 6) { siErr(t('acc_bad_code')); return; }
    SI.busy = true; siErr('');
    try {
      await api('auth/verify', { email: SI.email, code });
      const next = SI.next || '#/mine';
      Object.assign(SI, { step: 'email', err: '', busy: false, next: '' });
      toast(t('acc_signed_in'));
      await sync();
      go(next, true);
    } catch (e) { SI.busy = false; siErr(e.message || t('acc_bad_code')); const b = $('[data-act="si-verify"]', root); if (b) b.disabled = false; }
  };

  /* ---------- team screens (v022): the aiyo team reviews and moves complaints along ---------- */
  const TS = ['new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate'];
  const T = { status: 'new', q: '', list: null, counts: {}, err: '', detail: {}, loading: false };
  const teamLoad = async () => {
    if (T.loading) return;
    T.loading = true;
    try { const j = await api(`team/complaints?status=${T.status}&q=${encodeURIComponent(T.q)}`); T.list = j.items; T.counts = j.counts || {}; T.err = ''; }
    catch (e) { T.err = e.message; T.list = []; }
    T.loading = false;
    if (route.name === 'team') render();
  };
  const teamDetailLoad = async (ref) => {
    try { T.detail[ref] = await api('team/complaint/' + ref); } catch (e) { T.detail[ref] = { error: e.message }; }
    if (route.name === 'team') render();
  };
  const teamRow = (c, sel) => `<a class="row ${sel ? 'is-sel' : ''}" href="#/team/${esc(c.ref)}" ${sel ? 'aria-current="true"' : ''}>
      <div class="row-ico">${ico(c.category || 'other', 24)}</div>
      <div class="row-main"><div class="row-title">${esc(c.place || c.district || t('t_' + (c.category || 'other')))}</div>
        <div class="row-sub">${esc((c.what || (c.has_voice ? '🎙 ' + t('team_voice') : '')).slice(0, 90))}</div>
        <div class="row-sub">${esc(c.ref)} · ${esc(fmtDate(c.created_at))}${c.media ? ' · ' + c.media + (c.media === 1 ? ' file' : ' files') : ''}${c.channel === 'app' ? ' · app' : ''}</div></div>
      <span class="pill ${c.status === 'fixed' ? 'is-fixed' : c.status === 'rejected' || c.status === 'duplicate' ? 'is-off' : 'is-sent'}">${esc(t('ts_' + c.status))}</span></a>`;
  const teamDetail = (ref) => {
    const d = T.detail[ref];
    if (!d) { T.detail[ref] = { loading: true }; teamDetailLoad(ref); }
    if (!d || d.loading) return `<p class="hint">${esc(t('g_loading'))}</p>`;
    if (d.error) return `<p class="note is-warn">${esc(d.error)}</p>`;
    const media = (d.media || []).map((m) => {
      const u = '/api/team/media?key=' + encodeURIComponent(m.r2_key);
      if (/^image\//.test(m.mime_type || '')) return `<a class="tm-media" href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="${esc(m.kind)}" loading="lazy"></a>`;
      if (/^video\//.test(m.mime_type || '')) return `<video class="tm-media" src="${u}" controls preload="metadata"></video>`;
      if (/^audio\//.test(m.mime_type || '') || m.kind === 'voice') return `<audio src="${u}" controls preload="none" style="width:100%"></audio>`;
      return `<a class="btn" href="${u}">${ico('ext', 18)}${esc(m.kind)} · ${kb(m.size_bytes || 0)}</a>`;
    }).join('');
    // v030: where the photo or video was taken (read from the file on arrival; team only, never posted)
    const spots = (d.media || []).filter((m) => typeof m.gps_lat === 'number' && typeof m.gps_lng === 'number');
    const spot = spots[0];
    const mapUrl = (m) => `https://www.openstreetmap.org/?mlat=${m.gps_lat}&mlon=${m.gps_lng}#map=17/${m.gps_lat}/${m.gps_lng}`;
    const g = d.guide_id && G && G.by[d.guide_id];
    return `<section class="box tm-detail">
      <div class="track-top"><div><h2 class="h" style="font-size:26px">${esc(t('t_' + (d.category || 'other')))}${d.district ? ' · ' + esc(d.district) : ''}</h2>
        <small class="muted">${esc(d.ref)} · ${esc(fmtDate(d.created_at))} · ${esc(t('team_channel'))} ${esc(d.channel)}</small></div>
        <span class="pill ${d.status === 'fixed' ? 'is-fixed' : 'is-sent'}">${esc(t('ts_' + d.status))}</span></div>
      ${d.what ? `<p style="margin:0;white-space:pre-wrap">${esc(d.what)}</p>` : ''}
      <dl class="tm-facts">
        <dt>${esc(t('sum_where'))}</dt><dd>${esc(d.place || t('not_said'))}</dd>
        <dt>${esc(t('team_contact'))}</dt><dd>${esc(d.contact || t('team_none'))}${d.signed_in_sender ? ` · ${esc(t('team_signed'))}` : ''}</dd>
        ${g ? `<dt>${esc(t('team_guide'))}</dt><dd>${esc(g.name)}</dd>` : ''}
        ${spot ? `<dt>${esc(t('team_loc'))}</dt><dd>${esc(spot.gps_lat.toFixed(5) + ', ' + spot.gps_lng.toFixed(5))} · <a href="${esc(mapUrl(spot))}" target="_blank" rel="noopener noreferrer">${esc(t('team_loc_open'))}</a>${spots.length > 1 ? ` <small class="muted">(${spots.length} ${esc(t('team_files').toLowerCase())})</small>` : ''}<br><small class="muted">${esc(t('team_loc_note'))}</small></dd>` : ''}
      </dl>
      ${media ? `<div class="label">${esc(t('team_files'))}</div><div class="tm-grid">${media}</div>` : ''}
      ${d.events && d.events.length ? `<div class="label">${esc(t('team_history'))}</div><ul class="tm-hist">${d.events.map((e) => `<li><b>${esc(t('ts_' + e.status))}</b> · ${esc(fmtDate(e.at))}${e.by ? ' · ' + esc(e.by) : ''}${e.note ? `<br><span class="muted">${esc(e.note)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      <div class="label">${esc(t('team_status'))}</div>
      <div class="chips" role="group" data-tmstatus>${TS.map((x) => `<button class="chip" type="button" data-act="tm-pick" data-s="${x}" aria-pressed="${d.status === x}">${esc(t('ts_' + x))}</button>`).join('')}</div>
      <div class="field"><label class="label" for="tm-public">${esc(t('team_public'))}</label><textarea class="textarea" id="tm-public" rows="2" maxlength="500" style="min-height:70px">${esc(d.public_note || '')}</textarea></div>
      <div class="field"><label class="label" for="tm-note">${esc(t('team_internal'))}</label><textarea class="textarea" id="tm-note" rows="2" maxlength="2000" style="min-height:70px" placeholder="${esc(d.review_note || '')}"></textarea></div>
      <p class="err" role="alert" data-tmerr hidden></p>
      <button class="btn btn-primary" type="button" data-act="tm-save" data-ref="${esc(d.ref)}">${esc(t('team_save'))}</button>
    </section>`;
  };
  const vTeam = (ref) => {
    if (!isTeamUser()) return `<div class="view enter">${backBar('#/me', t('nav_team'))}<p class="note">${esc(ME.signedIn ? t('team_only') : t('acc_off_team'))}</p></div>${tabs('team')}`;
    if (T.list === null) teamLoad();
    const wide = WIDE();
    const list = T.list || [];
    const sel = ref || (wide && list[0] ? list[0].ref : '');
    if (ref && !wide) return `<div class="view enter">${backBar('#/team', t('nav_team'))}${teamDetail(ref)}</div>${tabs('team')}`;
    const listHtml = T.list === null ? `<p class="hint">${esc(t('g_loading'))}</p>` : T.err ? `<p class="note is-warn">${esc(T.err)}</p>`
      : list.length ? `<div class="glist">${list.map((c) => teamRow(c, wide && c.ref === sel)).join('')}</div>` : `<div class="empty"><p>${esc(t('team_empty'))}</p></div>`;
    return `<div class="view enter team">
      <div class="top"><h1 class="h page-title">${esc(t('nav_team'))}</h1>${topActions()}</div>
      <div class="hscroll" role="group" aria-label="${esc(t('team_status'))}">${['new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate', 'all'].map((x) => `<button class="chip" type="button" data-act="tm-filter" data-s="${x}" aria-pressed="${T.status === x}">${esc(t('ts_' + x))}${x !== 'all' && T.counts[x] != null ? ` <span class="muted">${T.counts[x]}</span>` : ''}</button>`).join('')}</div>
      <label class="search">${ico('search', 20)}<span class="sr-only">${esc(t('team_search'))}</span><input type="search" data-tmq value="${esc(T.q)}" placeholder="${esc(t('team_search'))}" enterkeyhint="search"></label>
      ${wide ? `<div class="split"><div class="pane-list">${listHtml}</div><div class="pane-detail">${sel ? teamDetail(sel) : `<p class="note">${esc(t('team_pick'))}</p>`}</div></div>` : listHtml}
      ${isAdmin() ? `<a class="linkish" href="#/members">${esc(t('team_members'))} →</a>` : ''}
    </div>${tabs('team')}`;
  };
  let MEM = null;
  const vMembers = () => {
    if (!isAdmin()) return `<div class="view enter">${backBar('#/me', t('team_members'))}<p class="note">${esc(t('team_only'))}</p></div>${tabs('me')}`;
    if (MEM === null) { MEM = []; api('team/members').then((j) => { MEM = j.items; render(); }).catch((e) => { MEM = []; toast(e.message); }); }
    return `<div class="view enter">${backBar('#/team', t('team_members'))}
      <div class="group">${(MEM || []).map((m) => `<div class="item"><span class="grow-1">${esc(m.name || m.email)}<br><small>${esc(m.email)}</small></span><span class="pill is-sent">${esc(t('role_' + m.role))}</span></div>`).join('') || `<div class="item"><span class="muted">${esc(t('g_loading'))}</span></div>`}</div>
      <div class="group-title">${esc(t('team_add'))}</div>
      <div class="field"><label class="label" for="mb-email">${esc(t('team_email'))}</label><input class="input" id="mb-email" type="email" autocomplete="off"></div>
      <div class="field"><label class="label" for="mb-role">${esc(t('team_role'))}</label><select class="select" id="mb-role"><option value="team">${esc(t('role_team'))}</option><option value="admin">${esc(t('role_admin'))}</option><option value="public">${esc(t('role_public'))}</option></select></div>
      <p class="hint">${esc(t('team_members_hint'))}</p>
      <button class="btn btn-primary" type="button" data-act="mb-save">${esc(t('team_save'))}</button>
    </div>${tabs('me')}`;
  };

  /* ---------- welcome (v023): shown the first time the app opens, then never again ---------- */
  const W = { i: 0 };
  const W_LAST = 3;
  const afterWelcome = () => '#/home';
  const vWelcome = () => {
    const i = W.i;
    const dots = `<div class="w-dots" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
    const art = [
      `<div class="w-art w-art-1">${BANG('#141012')}</div>`,
      `<div class="w-art w-art-2"><span class="stamp is-red">${esc(t('pill_posted'))}</span><span class="stamp is-green">${esc(t('pill_fixed'))} ✓</span></div>`,
      `<div class="w-art w-art-3"><div class="w-card"><span class="stamp">DRP</span><b>NIC</b></div><div class="w-card"><span class="stamp">IMM</span><b>Passport</b></div><div class="w-card"><span class="stamp">DMT</span><b>Licence</b></div></div>`,
      `<div class="w-art w-art-4"><div class="avatar" role="img" aria-label="aiyo!"></div></div>`,
    ][i];
    const title = i === 0 ? `<div class="word w-word" aria-label="aiyo!">aiyo<b>!</b></div><h1 class="h">${esc(t('w1_t'))}</h1>` : `<h1 class="h">${esc(t('w' + (i + 1) + '_t'))}</h1>`;
    const body = i === W_LAST && !ME.enabled ? t('w4_off_p') : t('w' + (i + 1) + '_p');
    let actions;
    if (i < W_LAST) {
      actions = `<button class="btn btn-primary btn-block" type="button" data-act="w-next">${esc(t('w_next'))}</button>`;
    } else if (ME.enabled) {
      actions = (ME.google ? `<a class="btn btn-block btn-google" href="/api/auth/google" data-act="w-google">${esc(t('acc_google'))}</a>` : '')
        + `<button class="btn btn-primary btn-block" type="button" data-act="w-signin">${esc(t('w_email'))}</button>`
        + `<button class="btn btn-block" type="button" data-act="w-guest">${esc(t('w_guest'))}</button>`;
    } else {
      actions = `<button class="btn btn-primary btn-block" type="button" data-act="w-guest">${esc(t('w_start'))}</button>`;
    }
    return `<div class="view no-tabs welcome enter" data-swipe>
      <div class="w-top">${i > 0 ? `<button class="icon-btn" type="button" data-act="w-prev" aria-label="${esc(t('back'))}">${ico('back', 22, 2.2)}</button>` : `<div class="opts w-lang" role="group" aria-label="${esc(t('p_lang'))}">${[['en', 'EN'], ['si', 'සිං'], ['ta', 'த']].map(([v, l]) => `<button type="button" data-act="p-lang" data-v="${v}" lang="${v}" aria-pressed="${S.lang === v}">${l}</button>`).join('')}</div>`}
        ${i < W_LAST ? `<button class="linkish" type="button" data-act="w-skip">${esc(t('w_skip'))}</button>` : '<span></span>'}</div>
      ${art}
      <div class="w-text">${title}<p>${esc(body)}</p></div>
      ${dots}
      <div class="w-actions">${actions}</div>
    </div>`;
  };
  const finishWelcome = () => { store.set('onboarded', true); };

  /* ---------- drawing ---------- */
  const VIEWS = { home: vHome, guides: (a) => (a ? vGuide(a) : vGuides()), report: (a) => (a === 'done' ? vDone() : vReport(a)), mine: (a) => (a ? vMineOne(a) : vMine()), near: vNear, me: vMe, install: vInstall, signin: vSignin, team: vTeam, members: vMembers, welcome: vWelcome };
  function render() {
    applyLook();
    const v = VIEWS[route.name] || vHome;
    root.innerHTML = v(route.arg);
    root.classList.toggle('has-side', !!$('.tabs', root));
    afterRender();
  }
  function show(fromPop) {
    if (recState) stopRec();
    route = parse();
    if (!VIEWS[route.name]) route = { name: 'home', arg: '' };
    if (route.name === 'install' && isApp()) { go('#/home', true); return; }
    // fresh status when opening Mine or the team queue (at most every 15 seconds)
    if (['mine', 'team', 'members', 'me'].includes(route.name) && Date.now() - lastSync > 15000) sync();
    if (route.name === 'report' && route.arg !== 'done' && !route.arg) { go('#/report/' + (R.step || 1), true); return; }
    render();
    const y = fromPop ? scrolls[location.hash] || 0 : 0;
    scrollTo(0, y);
    const h = $('h1', root);
    if (!fromPop && h && document.activeElement === document.body) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    document.title = (h ? h.textContent.trim() + ' · ' : '') + 'aiyo!';
  }
  function afterRender() {
    if ((route.name === 'report' && route.arg === '4') || (route.name === 'signin' && ME.enabled && !ME.signedIn && SI.step === 'email')) tsSetup();
    if ((route.name === 'guides' || route.name === 'home') && !G && !gErr && !gHook) {
      gHook = true;
      loadGuides().then(() => { gHook = false; if (['guides', 'home'].includes(route.name)) render(); });
    }
  }

  /* ---------- toast + sheet ---------- */
  let toastT = null;
  const toast = (msg, action) => {
    $$('.toast').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'toast'; el.setAttribute('role', 'status');
    el.textContent = msg;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = action.label;
      b.style.cssText = 'margin-left:12px;border:0;background:var(--accent);color:#141012;font-weight:800;border-radius:10px;padding:6px 12px';
      b.addEventListener('click', action.run);
      el.appendChild(b);
    }
    document.body.appendChild(el);
    clearTimeout(toastT);
    if (!action) toastT = setTimeout(() => el.remove(), 2600);
  };
  const ask = (title, text, okLabel) => new Promise((res) => {
    const prev = document.activeElement;
    const sc = document.createElement('div');
    sc.className = 'scrim';
    sc.innerHTML = `<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="sh-t" aria-describedby="sh-p"><h2 class="h" id="sh-t">${esc(title)}</h2><p id="sh-p">${esc(text)}</p>
      <div class="btn-row"><button class="btn" type="button" data-no>${esc(t('cancel'))}</button><button class="btn btn-ink" type="button" data-yes>${esc(okLabel)}</button></div></div>`;
    const done = (v) => { sc.remove(); removeEventListener('keydown', onKey); prev && prev.focus && prev.focus(); res(v); };
    const onKey = (e) => { if (e.key === 'Escape') done(false); };
    sc.addEventListener('click', (e) => { if (e.target === sc || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
    addEventListener('keydown', onKey);
    document.body.appendChild(sc);
    $('[data-no]', sc).focus();
  });

  /* ---------- report: actions ---------- */
  const setErr = (msg) => {
    rErr = msg || '';
    const el = $('[data-rerr]', root);
    if (el) { el.textContent = rErr; el.hidden = !rErr; if (rErr) el.scrollIntoView({ block: 'nearest' }); }
  };
  const startReport = (type, guide) => {
    if (type) R.type = type;
    if (guide) R.guide = guide;
    if (type) { R.step = 1; saveDraft(); }
    rErr = '';
    if (route.name !== 'report') rBase = depth();
    go('#/report/' + (R.step || 1));
  };
  let recState = null, recChunks = [], recT0 = 0, recTick = null;
  const stopRec = () => { if (recState && recState.state === 'recording') recState.stop(); };
  const toggleRec = async () => {
    if (recState) { stopRec(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { setErr(t('r_mic_old')); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recChunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => { if (e.data.size) recChunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        clearInterval(recTick);
        R.voice = new Blob(recChunks, { type: rec.mimeType || 'audio/webm' });
        R.voiceMs = performance.now() - recT0;
        recState = null;
        saveDraft();
        const box = $('[data-voice]', root);
        if (box) box.innerHTML = voiceHtml();
      };
      rec.start();
      recState = rec; recT0 = performance.now();
      const box = $('[data-voice]', root);
      if (box) box.innerHTML = voiceHtml();
      recTick = setInterval(() => { const el = $('[data-rectime]', root); if (el) el.textContent = t('r_recording', { t: fmtT(performance.now() - recT0) }); }, 250);
      setErr('');
    } catch (e) { setErr(t('r_mic_no')); }
  };

  // bot check: Cloudflare Turnstile, loaded only on the last step
  let tsId = null;
  window.aiyoTurnstileReady = () => tsRender();
  const tsRender = () => {
    const box = $('[data-ts]', root);
    if (!box || !window.turnstile) return;
    if (tsId !== null) { try { window.turnstile.remove(tsId); } catch (e) { /* gone */ } tsId = null; }
    tsId = window.turnstile.render(box, { sitekey: LOCAL ? '1x00000000000000000000AA' : TURNSTILE_KEY, theme: look() === 'paper' ? 'light' : 'dark', size: 'flexible', language: S.lang });
  };
  const tsSetup = () => {
    if (window.turnstile) { tsRender(); return; }
    if (document.querySelector('script[data-ts]')) return;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';
    s.async = true; s.defer = true; s.dataset.ts = '1';
    document.head.appendChild(s);
  };

  let sending = false;
  const send = async () => {
    if (sending) return;
    const what = R.what.trim();
    let msg = '';
    if (!what && !R.voice) msg = t('e_what');
    else if (what && what.length < 10 && !R.voice) msg = t('e_short');
    else if (!R.sure) msg = t('e_true');
    else if (R.files.length > 6) msg = t('e_files');
    else if (R.files.reduce((a, f) => a + f.size, R.voice ? R.voice.size : 0) > 90 * 1048576) msg = t('e_big');
    if (msg) { setErr(msg); return; }
    if (!navigator.onLine) { await saveDraft(true); setErr(t('e_offline')); return; }
    const token = window.turnstile && tsId !== null ? window.turnstile.getResponse(tsId) : '';
    if (!token) { setErr(t('e_bot')); return; }
    const fd = new FormData();
    fd.append('what', (R.long ? '[for: ' + TXT.en['hl_' + R.long].toLowerCase() + '] ' : '') + what);
    fd.append('channel', 'app');
    fd.append('category', R.type || 'other');
    if (R.district) fd.append('district', R.district);
    fd.append('where', [R.where.trim(), R.district ? R.district + ' District' : ''].filter(Boolean).join(', '));
    fd.append('contact', R.contact.trim());
    fd.append('true', 'on');
    if (R.guide) fd.append('guide', R.guide);
    fd.append('cf-turnstile-response', token);
    R.files.forEach((f) => fd.append('proof', f, f.name || 'file'));
    if (R.voice) fd.append('voice', R.voice, 'voice-note.' + ((R.voice.type.split('/')[1] || 'webm').split(';')[0]));
    sending = true;
    const btn = $('[data-act="r-send"]', root);
    if (btn) { btn.disabled = true; btn.textContent = t('r_sending'); }
    setErr('');
    let out = null;
    try {
      const r = await fetch('/api/complaint', { method: 'POST', body: fd });
      out = await r.json().catch(() => null);
      if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || (r.status === 404 || r.status === 405 || r.status === 501 ? t('e_preview') : t('e_generic')));
    } catch (ex) {
      out = null;
      await saveDraft(true);
      setErr(ex && ex.message && !/fetch|network|load failed/i.test(ex.message) ? ex.message : t('e_offline'));
    }
    sending = false;
    if (btn) { btn.disabled = false; btn.textContent = t('r_send'); }
    if (window.turnstile && tsId !== null) window.turnstile.reset(tsId);
    if (!out) return;
    if (R.contact.trim() && !S.contact) { S.contact = R.contact.trim(); saveSettings(); }
    if (R.district) { S.district = R.district; saveSettings(); }
    setMine([{ ref: out.ref, type: R.type || 'other', long: R.long, where: [R.where.trim(), R.district].filter(Boolean).join(', '), what: what.slice(0, 280), at: new Date().toISOString(), guide: R.guide || '', status: 'new', claim: out.claim || '', account: !!out.linked }].concat(mine()));
    lastRef = { ref: out.ref, failed: out.failed || 0 };
    R = blank(); hasDraft = false; await idbDel('draft');
    leaveReport('#/report/done');
  };

  /* ---------- events ---------- */
  root.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (a && !e.defaultPrevented) {
      e.preventDefault();
      if (a.dataset.act === 'report') { startReport(); return; }
      go(a.getAttribute('href'), a.hasAttribute('data-replace'));
      return;
    }
    const bk = e.target.closest('[data-back]');
    if (bk) { back(bk.dataset.back); return; }
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
    const act = el.dataset.act;
    switch (act) {
      case 'look': S.theme = look() === 'night' ? 'paper' : 'night'; saveSettings(); render(); break;
      case 'start': R.guide = el.dataset.guide || R.guide; startReport(el.dataset.type, el.dataset.guide); break;
      case 'report': startReport(); break;
      case 'resume': startReport(); break;
      case 'g-retry': gErr = false; render(); break;
      case 'gcat': gcat = el.dataset.cat; $$('[data-act="gcat"]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === gcat)); $('[data-gres]', root).innerHTML = gResults(); break;
      case 'r-type': R.type = el.dataset.type; $$('[data-act="r-type"]', root).forEach((b) => b.setAttribute('aria-pressed', b === el)); setErr(''); saveDraft(); break;
      case 'r-long': R.long = R.long === el.dataset.long ? '' : el.dataset.long; $$('[data-act="r-long"]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.long === R.long)); saveDraft(); break;
      case 'r-next1': if (!R.type) { setErr(t('e_type')); break; } rErr = ''; R.step = 2; saveDraft(); go('#/report/2'); break;
      case 'r-next2': {
        const w = R.what.trim();
        if (!w && !R.voice) { setErr(t('e_what')); break; }
        if (w && w.length < 10 && !R.voice) { setErr(t('e_short')); break; }
        rErr = ''; R.step = 3; saveDraft(); go('#/report/3'); break;
      }
      case 'r-next3': rErr = ''; R.step = 4; saveDraft(); go('#/report/4'); break;
      case 'r-edit': rErr = ''; R.step = 1; go('#/report/1'); break;
      case 'r-back': { const n = +route.arg || 1; rErr = ''; if (n === 1) { saveDraft(); rBase = -1; back('#/home'); } else { R.step = n - 1; back('#/report/' + (n - 1)); } break; }
      case 'r-save': stopRec(); R.step = +route.arg || R.step; await saveDraft(true); toast(t('r_saved')); if (rBase >= 0) leaveReport(null); else go('#/home', true); break;
      case 'r-rm': R.files.splice(+el.dataset.i, 1); freeUrls(); $('[data-shots]', root).innerHTML = shotsHtml(); saveDraft(); break;
      case 'r-rec': toggleRec(); break;
      case 'r-vdel': R.voice = null; R.voiceMs = 0; $('[data-voice]', root).innerHTML = voiceHtml(); saveDraft(); break;
      case 'r-send': send(); break;
      case 'done-mine': mTab = 'open'; go('#/mine', true); go('#/mine/' + el.dataset.ref); break;
      case 'mtab': mTab = el.dataset.tab; render(); break;
      case 'inst-hide': store.set('skipInstall', true); render(); break;
      case 'acc-delete':
        if (await ask(t('acc_delete_q'), t('acc_delete_t'), t('acc_delete'))) {
          try {
            await api('my/delete', {});
            ME = Object.assign({}, ME, { signedIn: false, user: null });
            setMine(mine().filter((c) => c.claim).map((c) => Object.assign({}, c, { account: false })));
            toast(t('acc_deleted')); go('#/home', true);
          } catch (x) { toast(x.message); }
        }
        break;
      case 'w-next': W.i = Math.min(W_LAST, W.i + 1); render(); break;
      case 'w-prev': W.i = Math.max(0, W.i - 1); render(); break;
      case 'w-skip': W.i = W_LAST; render(); break;
      case 'w-guest': finishWelcome(); go(afterWelcome(), true); break;
      case 'w-signin': finishWelcome(); SI.next = afterWelcome(); go('#/signin'); break;
      case 'w-google': finishWelcome(); break;
      case 'si-send': siSend(); break;
      case 'si-verify': siVerify(); break;
      case 'si-again': Object.assign(SI, { step: 'email', err: '' }); tsId = null; render(); break;
      case 'si-other': Object.assign(SI, { step: 'email', err: '', email: '' }); tsId = null; render(); break;
      case 'signout':
        try { await api('auth/signout', {}); } catch (x) { /* offline: cookies expire anyway */ }
        ME = Object.assign({}, ME, { signedIn: false, user: null });
        setMine(mine().filter((c) => !c.account || c.claim).map((c) => Object.assign({}, c, { account: false })));
        T.list = null; T.detail = {}; MEM = null;
        toast(t('acc_signed_out')); go('#/home', true); break;
      case 'tm-filter': T.status = el.dataset.s; T.list = null; render(); break;
      case 'tm-pick': $$('[data-act="tm-pick"]', root).forEach((b) => b.setAttribute('aria-pressed', b === el)); break;
      case 'tm-save': {
        const p = $('[data-act="tm-pick"][aria-pressed="true"]', root);
        const box = $('[data-tmerr]', root);
        try {
          await api('team/complaint/' + el.dataset.ref, { status: p ? p.dataset.s : '', public_note: $('#tm-public', root).value, note: $('#tm-note', root).value });
          delete T.detail[el.dataset.ref]; T.list = null; lastSync = 0; toast(t('team_saved')); render();
        } catch (x) { if (box) { box.textContent = x.message; box.hidden = false; } }
        break;
      }
      case 'mb-save':
        try { await api('team/members', { email: $('#mb-email', root).value, role: $('#mb-role', root).value }); MEM = null; toast(t('team_saved')); render(); }
        catch (x) { toast(x.message); }
        break;
      case 'm-copy': {
        const ref = el.dataset.ref;
        try { await navigator.clipboard.writeText(ref); toast(t('m_copied')); } catch (x) { toast(ref); }
        break;
      }
      case 'm-fixed': setMine(mine().map((c) => (c.ref === el.dataset.ref ? Object.assign({}, c, { fixedAt: c.fixedAt ? null : new Date().toISOString() }) : c))); render(); break;
      case 'm-remove': if (await ask(t('m_remove_q'), t('m_remove_t'), t('remove'))) { setMine(mine().filter((c) => c.ref !== el.dataset.ref)); go('#/mine', true); } break;
      case 'near-d': S.district = el.dataset.d; saveSettings(); render(); break;
      case 'p-lang': S.lang = el.dataset.v; saveSettings(); applyLang(); render(); break;
      case 'p-look': S.theme = el.dataset.v; saveSettings(); render(); break;
      case 'p-clear':
        if (await ask(t('p_clear_q'), t('p_clear_t'), t('p_clear_btn'))) {
          if (ME.signedIn) await api('auth/signout', {}).catch(() => {});
          ME = Object.assign({}, ME, { signedIn: false, user: null });
          ['settings', 'mine', 'skipInstall'].forEach(store.del);
          await idbDel('draft');
          Object.assign(S, { lang: 'en', theme: 'night', contact: '', district: '' });
          R = blank(); hasDraft = false; applyLang(); toast(t('p_cleared')); go('#/home', true);
        }
        break;
      case 'install': if (bip) { bip.prompt(); const c = await bip.userChoice.catch(() => null); if (c && c.outcome === 'accepted') installed = true; bip = null; render(); } break;
      case 'use-browser': store.set('skipInstall', true); go('#/home', true); break;
      default: break;
    }
  });
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bind) { R[el.dataset.bind] = el.value; if (rErr) setErr(''); saveDraft(); return; }
    if (el.matches('[data-gq]')) { gq = el.value; $('[data-gres]', root).innerHTML = gResults(); return; }
    if (el.matches('[data-tmq]')) { T.q = el.value; clearTimeout(T.qt); T.qt = setTimeout(() => { T.list = null; teamLoad(); }, 350); return; }
    if (el.dataset.act === 'p-contact') { S.contact = el.value.trim(); saveSettings(); }
  });
  root.addEventListener('change', (e) => {
    const el = e.target;
    if (el.matches('[data-files]')) {
      const add = [...el.files];
      if (R.files.length + add.length > 6) setErr(t('e_files')); else setErr('');
      R.files = R.files.concat(add).slice(0, 6);
      el.value = '';
      freeUrls();
      $('[data-shots]', root).innerHTML = shotsHtml();
      saveDraft();
    } else if (el.matches('[data-true]')) { R.sure = el.checked; if (el.checked) setErr(''); }
    else if (el.dataset.act === 'near-sel') { S.district = el.value; saveSettings(); render(); }
  });
  let swipeX = null;
  root.addEventListener('pointerdown', (e) => { swipeX = route.name === 'welcome' && e.target.closest('[data-swipe]') && !e.target.closest('button, a') ? e.clientX : null; });
  root.addEventListener('pointerup', (e) => {
    if (swipeX === null) return;
    const dx = e.clientX - swipeX; swipeX = null;
    if (Math.abs(dx) < 50) return;
    W.i = dx < 0 ? Math.min(W_LAST, W.i + 1) : Math.max(0, W.i - 1);
    render();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'si-email') { e.preventDefault(); siSend(); }
    if (e.target.id === 'si-code') { e.preventDefault(); siVerify(); }
  });
  addEventListener('online', () => { if (route.name === 'home') render(); });
  addEventListener('offline', () => { if (route.name === 'home') render(); });

  /* ---------- offline support + updates ---------- */
  let swReady = false, updating = false;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).then((reg) => {
      swReady = !!reg.active;
      navigator.serviceWorker.ready.then(() => { swReady = true; });
      const offer = (w) => toast(t('update'), { label: t('update_btn'), run: () => { updating = true; w.postMessage('skipWaiting'); } });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
      });
    }).catch(() => {});
    // reload only when the person tapped Update (not when the app is saved on the phone for the first time)
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) { updating = false; location.reload(); } });
  }

  /* ---------- start ---------- */
  applyLang();
  applyLook();
  if (!history.state) history.replaceState({ d: 0 }, '', location.hash || '#/home');
  const first = parse();
  const fresh = !store.get('onboarded', false) && !mine().length && !store.get('skipInstall', false);
  if (fresh && ['home', 'install'].includes(first.name)) history.replaceState({ d: 0 }, '', '#/welcome');
  if (!fresh) store.set('onboarded', true);
  matchMedia('(min-width: 900px)').addEventListener('change', () => render());
  if (signinMsg) history.replaceState(history.state, '', location.pathname + location.hash);
  if (signinMsg === 'ok') setTimeout(() => toast(t('acc_signed_in')), 400);
  loadDraft().finally(() => { show(false); loadGuides(); sync(); });
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
})();
