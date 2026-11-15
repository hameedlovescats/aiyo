/* aiyoo! app (v024: security + usability fixes; v023: first-run welcome; v022: accounts, team screens, desktop layout). What people get when they open aiyoo! from their home screen.
   No framework: one small router, screens drawn from templates, everything personal kept on the phone. */
(() => {
  'use strict';
  const VER = '035';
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
    lights: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.6 1 2.5h6c0-.9.2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
    drain: '<path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2.5-1.5 4.5-1.5S19 15 21 15M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19M8 4v6M12 3v7M16 4v6"/>',
    transport: '<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M5 11h14M8 21v-3M16 21v-3"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/>',
    health: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
    school: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    rules: '<path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',
    map3d: '<path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13"/>',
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
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', admin: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>', dots: '<path d="M12 6h.01M12 12h.01M12 18h.01" stroke-width="3"/>',
  };
  const ico = (n, size = 24, sw = 2) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  const BANG = (fill) => `<svg class="bang" aria-hidden="true" viewBox="0 0 64 64"><g transform="rotate(-8 32 32)" fill="${fill}"><path d="M25.5 9h13l-2.6 31.5h-7.8z"/><circle cx="32" cy="50.5" r="6"/></g></svg>`;
  // v032: 12 kinds of problem (the home grid now fills the column down to the guides)
  const TYPES = ['water', 'road', 'garbage', 'power', 'lights', 'drain', 'transport', 'health', 'school', 'phone', 'office', 'other'];
  const LONG = ['today', 'days', 'weeks', 'months'];
  const NO_EVIDENCE_REASONS = ['event_passed', 'unsafe_or_prohibited', 'verbal_only', 'not_photographable', 'lost_document', 'identity_concern', 'other'];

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
  const blank = () => ({ type: '', long: '', what: '', files: [], voice: null, voiceMs: 0, evidenceReason: '', evidenceDetail: '', caps: [], follow: '', followTitle: '', dupChecked: false, where: '', district: S.district || '', contact: S.contact || '', guide: '', step: 1, updated: 0 });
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
      if (['mine', 'home', 'me', 'admin', 'signin', 'welcome'].includes(route.name)) render();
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
    const [name, arg, sub] = h.split('/');
    return { name: name || 'home', arg: arg || '', sub: sub || '' };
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
    <a class="side-brand" href="/" aria-label="${esc(t('to_site'))}" title="${esc(t('to_site'))}">aiyoo<b>!</b></a>
    <a class="tab" href="#/home" ${cur === 'home' ? 'aria-current="page"' : ''}>${ico('home')}${t('tab_home')}</a>
    <a class="tab" href="#/guides" ${cur === 'guides' ? 'aria-current="page"' : ''}>${ico('guides')}${t('tab_guides')}</a>
    <a class="fab" href="#/report" data-act="report" aria-label="${esc(t('tab_report'))}">${BANG('#141012')}<span class="fab-label">${esc(t('tab_report'))}</span></a>
    <a class="tab" href="#/mine" ${cur === 'mine' ? 'aria-current="page"' : ''}>${ico('mine')}${t('tab_mine')}</a>
    <a class="tab" href="#/near" ${cur === 'near' ? 'aria-current="page"' : ''}>${ico('near')}${t('tab_near')}</a>
    ${isTeamUser() ? `<a class="tab side-only" href="#/admin" ${cur === 'admin' ? 'aria-current="page"' : ''}>${ico('admin')}${esc(t('nav_admin'))}</a>` : ''}
    <a class="tab side-only side-me" href="#/me" ${cur === 'me' ? 'aria-current="page"' : ''}>${ico('user')}<span class="side-me-name">${esc(ME.signedIn ? (ME.user.name || ME.user.email) : t('p_title'))}</span></a>
  </div></nav>`;
  const topActions = (extra = '') => `<div class="top-actions">${extra}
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
      <div class="top"><a class="word" href="/" aria-label="${esc(t('to_site'))}" title="${esc(t('to_site'))}">aiyoo<b>!</b></a>${topActions()}</div>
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
      <section class="sec feed" aria-labelledby="feed-h"><div class="sec-head"><h2 class="h" id="feed-h">${esc(t('feed_t'))}</h2><a href="#/near">${esc(t('n_map_link'))}</a></div>
        <div data-feed>${feedHtml()}</div></section>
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

  /* ---------- v032: the public feed (posts the team checked and wrote up), one post, do's and don'ts ---------- */
  const FEED = { items: null, next: null, more: false, loading: false, err: false };
  const POSTS = {};
  const loadFeed = async (more) => {
    if (FEED.loading) return;
    FEED.loading = true; FEED.err = false;
    try {
      const r = await fetch('/api/feed?limit=20' + (more && FEED.next ? '&before=' + encodeURIComponent(FEED.next) : ''), { headers: { accept: 'application/json' } });
      const j = await r.json();
      if (!r.ok) throw new Error('feed');
      FEED.items = (more && FEED.items ? FEED.items : []).concat(j.items || []);
      FEED.items.forEach((p) => { POSTS[p.ref] = p; });
      FEED.next = j.next; FEED.more = !!j.more;
    } catch (e) { FEED.err = true; if (!FEED.items) FEED.items = []; }
    FEED.loading = false;
    if (['home', 'near'].includes(route.name)) { const box = $('[data-feed]', root); if (box) box.innerHTML = feedHtml(); else render(); }
  };
  const lvlBadge = (l) => `<span class="lvl lvl-${esc(l || 'B')}" title="${esc(t('lvl_' + (l || 'B')))}">${esc(t('lvl_' + (l || 'B')))}</span>`;
  const photoUrl = (id) => '/api/photo/' + encodeURIComponent(id);
  const postCard = (p) => `<a class="post-card" href="#/post/${esc(p.ref)}">
      ${p.photos && p.photos[0] ? `<img class="post-img" src="${photoUrl(p.photos[0].id)}" alt="" loading="lazy" decoding="async">` : `<div class="post-img post-noimg">${ico(TYPES.includes(p.category) ? p.category : 'other', 40, 1.6)}</div>`}
      <div class="post-body">
        <div class="post-tags"><span class="pill ${p.status === 'fixed' ? 'is-fixed' : 'is-sent'}">${esc(t(p.status === 'fixed' ? 'pill_fixed' : 'pill_posted'))}</span>${lvlBadge(p.level)}</div>
        <h3 class="post-title">${esc(t('t_' + (TYPES.includes(p.category) ? p.category : 'other')))}${p.place ? ' · ' + esc(p.place) : p.district ? ' · ' + esc(dName(p.district)) : ''}</h3>
        <p class="post-text">${esc(p.text)}</p>
        <div class="post-meta">${p.office ? `<b>${esc(p.office)}</b> · ` : ''}${esc(t('post_first', { d: fmtDate(p.first_reported) }))}${p.updates ? ' · ' + esc(p.updates === 1 ? t('post_updates1') : t('post_updates', { n: p.updates })) : ''}</div>
      </div></a>`;
  const feedHtml = () => {
    if (FEED.items === null) return `<p class="hint">${esc(t('loading'))}</p>`;
    if (!FEED.items.length) return FEED.err ? `<div class="empty"><p>${esc(t('feed_fail'))}</p><button class="btn" type="button" data-act="feed-retry">${esc(t('retry'))}</button></div>` : `<p class="note">${esc(t('feed_empty'))}</p>`;
    return `<div class="feed-list">${FEED.items.map(postCard).join('')}</div>${FEED.more ? `<button class="btn btn-block" type="button" data-act="feed-more">${esc(t('feed_more'))}</button>` : ''}`;
  };
  const loadPost = async (ref) => {
    POSTS[ref] = POSTS[ref] || { loading: true };
    try {
      const r = await fetch('/api/post/' + encodeURIComponent(ref));
      const j = await r.json();
      POSTS[ref] = r.ok && j.post ? j.post : { missing: true };
    } catch (e) { POSTS[ref] = { missing: true, offline: true }; }
    if (route.name === 'post' && route.arg === ref) render();
  };
  const vPost = (ref) => {
    ref = String(ref || '').toUpperCase();
    const p = POSTS[ref];
    if (!p || (!p.ref && !p.missing && !p.loading)) loadPost(ref);
    const back = backBar('#/home', t('post_back'));
    if (!p || p.loading) return `<div class="view enter">${back}<p class="hint">${esc(t('loading'))}</p></div>${tabs('home')}`;
    if (p.missing) return `<div class="view enter">${back}<div class="empty"><p>${esc(p.offline ? t('feed_fail') : t('post_none'))}</p></div></div>${tabs('home')}`;
    const all = (p.photos || []).concat(p.update_photos || []);
    const tl = [];
    all.forEach((ph) => { if (ph.taken_at) tl.push([ph.taken_at, ph.update ? t('tl_update') : t('tl_photo'), ph.in_app ? t('r_cam_badge') : '']); });
    tl.push([p.first_reported, t('tl_report'), '']);
    if (p.posted_at) tl.push([p.posted_at, t('pill_posted'), '']);
    if (p.fixed_at) tl.push([p.fixed_at, t('pill_fixed'), '']);
    tl.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    const dates = p.first_photo && p.last_photo ? (p.first_photo.slice(0, 10) === p.last_photo.slice(0, 10) ? t('post_photo1', { a: fmtDate(p.first_photo) }) : t('post_photos', { a: fmtDate(p.first_photo), b: fmtDate(p.last_photo) })) : '';
    return `<div class="view enter post-view">${back}
      ${all.length ? `<div class="post-photos">${all.map((ph) => `<figure><img src="${photoUrl(ph.id)}" alt="" loading="lazy" decoding="async">${ph.taken_at ? `<figcaption>${esc(fmtDate(ph.taken_at))}${ph.in_app ? ' · ' + esc(t('r_cam_badge')) : ''}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
      <div class="post-tags"><span class="pill ${p.status === 'fixed' ? 'is-fixed' : 'is-sent'}">${esc(t(p.status === 'fixed' ? 'pill_fixed' : 'pill_posted'))}</span>${lvlBadge(p.level)}</div>
      <h1 class="h post-h">${esc(t('t_' + (TYPES.includes(p.category) ? p.category : 'other')))}${p.place ? ' · ' + esc(p.place) : ''}</h1>
      <div class="post-meta">${p.office ? `<b>${esc(p.office)}</b> · ` : ''}${esc(p.district ? dName(p.district) : '')}${p.spot === 'district' ? ' · ' + esc(t('post_district')) : ''}</div>
      <p class="post-text big">${esc(p.text)}</p>
      ${dates ? `<p class="hint">${esc(dates)}</p>` : ''}
      <p class="note">${esc(t('post_resident'))}</p>
      <section class="box"><h2>${esc(t('post_reply'))}</h2><p style="margin:0">${esc(p.reply || t('post_noreply'))}</p></section>
      <section class="box"><h2>${esc(t('post_timeline'))}</h2><ol class="tl">${tl.map(([d, k, x]) => `<li class="on"><div><b>${esc(k)}</b><small>${esc(fmtDate(d))}${x ? ' · ' + esc(x) : ''}</small></div></li>`).join('')}</ol>
        ${p.updates ? `<p class="hint">${esc(p.updates === 1 ? t('post_updates1') : t('post_updates', { n: p.updates }))}</p>` : ''}</section>
      ${p.status === 'posted' ? `<div class="hero"><h2 class="h" style="font-size:22px">${esc(t('post_still'))}</h2><p style="margin:0">${esc(t('post_still_p'))}</p><button class="btn btn-primary" type="button" data-act="post-still" data-ref="${esc(p.ref)}">${ico('camera', 20)}${esc(t('post_still'))}</button></div>` : ''}
      <button class="btn btn-line" type="button" data-act="post-share" data-ref="${esc(p.ref)}">${ico('share', 18)}${esc(t('post_share'))}</button>
    </div>${tabs('home')}`;
  };
  const vRules = () => `<div class="view enter">${backBar('#/me', t('rules_t'))}
      <h1 class="h page-title">${esc(t('rules_t'))}</h1>
      <section class="box rules-do"><h2>${ico('check', 20, 2.6)} ${esc(t('rules_do_t'))}</h2><ul>${[1, 2, 3, 4].map((i) => `<li>${esc(t('do' + i))}</li>`).join('')}</ul></section>
      <section class="box is-warn rules-dont"><h2>${ico('close', 20, 2.6)} ${esc(t('rules_dont_t'))}</h2><ul>${[1, 2, 3, 4, 5].map((i) => `<li>${esc(t('dont' + i))}</li>`).join('')}</ul></section>
      <p class="note">${esc(t('rules_legal'))} <a href="/privacy.html">${esc(t('p_privacy') || 'Privacy')}</a></p>
      <section class="box"><h2>${esc(t('how_t'))}</h2><ol class="how">${[1, 2, 3, 4].map((i) => `<li>${esc(t('how' + i))}</li>`).join('')}</ol></section>
      <button class="btn btn-primary btn-block" type="button" data-act="report">${esc(t('tab_report'))}</button>
    </div>${tabs('me')}`;

  // is this already posted? (after step 3, before sending)
  let DUP = null;
  const dupHtml = () => `<section class="dup" aria-labelledby="dup-h"><h2 class="h" id="dup-h">${esc(t('dup_t'))}</h2><p class="hint">${esc(t('dup_p'))}</p>
      ${DUP.map((p) => `<div class="dup-item">${postCard(p).replace('<a class="post-card"', '<a class="post-card is-small" target="_blank"')}
        <button class="btn btn-primary" type="button" data-act="dup-yes" data-ref="${esc(p.ref)}">${esc(t('dup_yes'))}</button></div>`).join('')}
      <button class="btn btn-block" type="button" data-act="dup-no">${esc(t('dup_no'))}</button></section>`;
  const checkDup = async () => {
    if (R.follow || R.dupChecked || !R.type || !R.district || !navigator.onLine) return [];
    try {
      const r = await fetch('/api/similar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ category: R.type, district: R.district, where: R.where, what: R.what }) });
      const j = await r.json();
      (j.items || []).forEach((p) => { POSTS[p.ref] = p; });
      return j.items || [];
    } catch (e) { return []; }
  };

  // v033: the complaint map, drawn like the island on the website's home page (districts, coastline, glowing dots).
  // Every dot is one posted complaint: amber while it's open, green once it's fixed. It starts tilted; zooming,
  // dragging or tapping a dot lays it flat and opens a small card for that complaint.
  // Map: geoBoundaries LKA ADM2 (CC BY 4.0), /map.js. Same projection as _build/build_map.py.
  const MAPD = { items: null, checking: {}, loading: false, err: false, at: 0 };
  const loadMapData = async () => {
    if (MAPD.loading || (MAPD.items && Date.now() - MAPD.at < 60000)) return;
    MAPD.loading = true;
    try { const r = await fetch('/api/map'); const j = await r.json(); if (!r.ok) throw new Error(); MAPD.items = j.items || []; MAPD.checking = j.checking || {}; MAPD.err = false; MAPD.at = Date.now(); }
    catch (e) { MAPD.err = true; if (!MAPD.items) MAPD.items = []; }
    MAPD.loading = false;
    if (route.name === 'near') render();
  };
  const PROJ_C = Math.cos(7.8 * Math.PI / 180);
  const proj = (lat, lng) => [(lng - 79.5) * PROJ_C * 250, (9.85 - lat) * 250];
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
  const LKM = { vb: null, flat: false, sel: '', anim: 0, pointers: new Map(), drag: null, moved: false, el: null };
  const lkmHtml = () => {
    const M = window.LK_MAP;
    if (!M) return `<div class="lkmap is-loading" aria-busy="true"><p class="hint">${esc(t('map_loading'))}</p></div>`;
    const items = MAPD.items || [];
    const inD = items.filter((p) => !S.district || p.district === S.district);
    const dots = items.map((p, i) => {
      const [x, y] = proj(p.lat, p.lng);
      const fixed = p.status === 'fixed';
      const label = `${t(fixed ? 'pill_fixed' : 'pill_posted')}: ${t('t_' + (TYPES.includes(p.category) ? p.category : 'other'))}${p.place ? ', ' + p.place : ''}${p.district ? ', ' + dName(p.district) : ''}`;
      return `<g class="lkm-dot ${fixed ? 'is-fixed' : ''} ${LKM.sel === p.ref ? 'is-sel' : ''} ${S.district && p.district !== S.district ? 'is-away' : ''}" data-ref="${esc(p.ref)}" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(label)}" style="--d:${((i * 0.37) % 2.8).toFixed(2)}s">
        <circle class="lkm-glow" r="24" fill="url(#lkm-${fixed ? 'g' : 'a'})"/><circle class="lkm-core" r="4.6"/><circle class="lkm-hit" r="20"/></g>`;
    }).join('');
    const checking = S.district ? MAPD.checking[S.district] || 0 : Object.values(MAPD.checking).reduce((a, b) => a + b, 0);
    const nOpen = inD.filter((p) => p.status !== 'fixed').length, nFixed = inD.length - nOpen;
    return `<div class="lkmap" data-lkmap data-flat="${LKM.flat ? 1 : 0}" role="region" aria-label="${esc(t('n_map'))}">
      <div class="lkm-stage"><svg class="lkm-svg" viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="false">
        <defs>
          <radialGradient id="lkm-a"><stop offset="0" stop-color="#FFAE2B" stop-opacity=".95"/><stop offset=".32" stop-color="#FFAE2B" stop-opacity=".38"/><stop offset="1" stop-color="#FFAE2B" stop-opacity="0"/></radialGradient>
          <radialGradient id="lkm-g"><stop offset="0" stop-color="#36D86C" stop-opacity=".95"/><stop offset=".32" stop-color="#36D86C" stop-opacity=".4"/><stop offset="1" stop-color="#36D86C" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="lkm-land">${M.districts.map((d) => `<path d="${d.d}" class="${d.n === S.district ? 'is-here' : ''}" data-dist="${esc(d.n)}"><title>${esc(dName(d.n))}</title></path>`).join('')}</g>
        <path class="lkm-coast" d="${M.coast}"/>
        <g class="lkm-dots">${dots}</g>
      </svg></div>
      <div class="lkm-ctrl" role="group" aria-label="${esc(t('n_map'))}">
        <button type="button" data-act="lkm-zoom" data-z="1" aria-label="${esc(t('n_zoom_in'))}">${ico('plus', 20, 2.4)}</button>
        <button type="button" data-act="lkm-zoom" data-z="-1" aria-label="${esc(t('n_zoom_out'))}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
        <button type="button" data-act="lkm-reset" aria-label="${esc(t('n_reset'))}">${ico('map3d', 20)}</button>
      </div>
      <div class="lkm-legend"><span><i class="is-open"></i>${esc(t('n_leg_open', { n: nOpen }))}</span><span><i class="is-fixed"></i>${esc(t('n_leg_fixed', { n: nFixed }))}</span>${checking ? `<span><i class="is-check"></i>${esc(t('n_leg_check', { n: checking }))}</span>` : ''}</div>
      ${MAPD.items && !MAPD.items.length && !MAPD.loading ? `<p class="lkm-empty">${esc(MAPD.err ? t('feed_fail') : t('n_map_empty'))}</p>` : ''}
      <div class="lkm-pop" data-lkpop hidden></div>
    </div>`;
  };
  // the dots keep the same size on screen whatever the zoom
  const lkmApply = () => {
    const box = LKM.el, M = window.LK_MAP;
    if (!box || !M || !LKM.vb) return;
    const svg = $('.lkm-svg', box), v = LKM.vb;
    svg.setAttribute('viewBox', `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`);
    const k = Math.max(0.12, v.w / M.w) * (box.clientWidth < 560 ? 1.25 : 1);
    $$('.lkm-dot', svg).forEach((g) => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k.toFixed(3)})`));
    lkmPlacePop();
  };
  const lkmFull = () => { const M = window.LK_MAP; return { x: 0, y: 0, w: M.w, h: M.h }; };
  const lkmClamp = (v) => {
    const M = window.LK_MAP, ar = M.h / M.w;
    v.w = Math.min(M.w, Math.max(M.w / 16, v.w)); v.h = v.w * ar;
    v.x = Math.min(M.w - v.w * 0.25, Math.max(-v.w * 0.75, v.x)); v.y = Math.min(M.h - v.h * 0.25, Math.max(-v.h * 0.75, v.y));
    return v;
  };
  const lkmTo = (target, ms = 650) => {
    cancelAnimationFrame(LKM.anim);
    const from = Object.assign({}, LKM.vb), to = lkmClamp(Object.assign({}, target));
    if (REDUCED.matches || ms <= 0) { LKM.vb = to; lkmApply(); return; }
    const t0 = performance.now();
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const step = (now) => {
      const f = ease(Math.min(1, (now - t0) / ms));
      LKM.vb = { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, w: from.w + (to.w - from.w) * f, h: from.h + (to.h - from.h) * f };
      lkmApply();
      if (f < 1) LKM.anim = requestAnimationFrame(step);
    };
    LKM.anim = requestAnimationFrame(step);
  };
  const lkmFlat = (on) => { LKM.flat = on; if (LKM.el) LKM.el.dataset.flat = on ? '1' : '0'; };
  // zoom by a factor around a point of the map (map units)
  const lkmZoomAt = (f, cx, cy, ms) => {
    const v = LKM.vb;
    const w = v.w / f, h = v.h / f;
    lkmTo({ x: cx - (cx - v.x) * (w / v.w), y: cy - (cy - v.y) * (h / v.h), w, h }, ms);
  };
  const lkmPoint = (e) => {   // a screen point → map units (only meaningful when the map is flat)
    const svg = $('.lkm-svg', LKM.el), m = svg.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  };
  const lkmItem = (ref) => (MAPD.items || []).find((p) => p.ref === ref);
  const lkmOpen = (ref, instant) => {
    const p = lkmItem(ref);
    if (!p || !LKM.el) return;
    LKM.sel = ref;
    $$('.lkm-dot', LKM.el).forEach((g) => g.classList.toggle('is-sel', g.dataset.ref === ref));
    lkmFlat(true);
    const [x, y] = proj(p.lat, p.lng), M = window.LK_MAP;
    const dock = LKM.el.clientWidth < 560;   // phones: the card sits at the bottom of the map, the dot above it
    const w = Math.min(LKM.vb.w, M.w / 3.4), h = w * M.h / M.w;
    if (!instant) lkmTo({ x: x - w / 2, y: y - h * (dock ? 0.32 : 0.6), w, h });
    const pop = $('[data-lkpop]', LKM.el), fixed = p.status === 'fixed';
    const kind = TYPES.includes(p.category) ? p.category : 'other';
    pop.innerHTML = `<button class="lkm-x" type="button" data-act="lkm-close" aria-label="${esc(t('r_close'))}">${ico('close', 18)}</button>
      ${p.photo ? `<img src="${photoUrl(p.photo)}" alt="" loading="lazy" decoding="async">` : ''}
      <div class="lkm-pop-in"><div class="post-tags"><span class="pill ${fixed ? 'is-fixed' : 'is-sent'}">${esc(t(fixed ? 'pill_fixed' : 'pill_posted'))}</span>${lvlBadge(p.level)}</div>
      <h3>${ico(kind, 18)} ${esc(t('t_' + kind))}${p.place ? ' · ' + esc(p.place) : ''}</h3>
      <p>${esc(p.text)}</p>
      <small>${p.office ? `<b>${esc(p.office)}</b> · ` : ''}${esc(p.district ? dName(p.district) : '')}${p.spot === 'district' ? ' · ' + esc(t('post_district')) : ''}<br>${esc(t('post_first', { d: fmtDate(p.first_reported) }))}${fixed && p.fixed_at ? ' · ' + esc(t('pill_fixed')) + ' ' + esc(fmtDate(p.fixed_at)) : ''}</small>
      <a class="btn btn-primary" href="#/post/${esc(p.ref)}">${esc(t('n_open_post'))}</a></div>`;
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', t('t_' + kind));
    pop.hidden = false; pop.classList.remove('is-in'); pop.classList.toggle('is-dock', dock);
    setTimeout(() => { lkmPlacePop(); pop.classList.add('is-in'); }, REDUCED.matches || instant ? 0 : 420);
  };
  const lkmClose = () => {
    LKM.sel = '';
    if (!LKM.el) return;
    const pop = $('[data-lkpop]', LKM.el);
    pop.hidden = true; pop.classList.remove('is-in');
    $$('.lkm-dot.is-sel', LKM.el).forEach((g) => g.classList.remove('is-sel'));
  };
  const lkmPlacePop = () => {
    if (!LKM.el || !LKM.sel) return;
    const pop = $('[data-lkpop]', LKM.el), g = $(`.lkm-dot[data-ref="${LKM.sel}"]`, LKM.el);
    if (!pop || pop.hidden || !g) return;
    const box = LKM.el.getBoundingClientRect(), r = g.getBoundingClientRect();
    const cx = r.left + r.width / 2 - box.left, cy = r.top + r.height / 2 - box.top;
    if (pop.classList.contains('is-dock')) { pop.style.left = ''; pop.style.top = ''; return; }
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = Math.min(box.width - pw - 10, Math.max(10, cx - pw / 2));
    let top = cy - ph - 22, below = false;
    if (top < 10) { top = cy + 22; below = true; }
    top = Math.min(box.height - ph - 10, Math.max(10, top));
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    pop.classList.toggle('is-below', below);
    pop.style.setProperty('--ax', Math.min(pw - 18, Math.max(18, cx - left)) + 'px');
  };
  const lkmDistrict = (name) => {   // fly to a district (flat), or back to the whole island
    if (!LKM.el) return;
    const path = name && $(`.lkm-land path[data-dist="${CSS.escape(name)}"]`, LKM.el);
    if (!path) { lkmFlat(false); lkmTo(lkmFull()); return; }
    const b = path.getBBox(), M = window.LK_MAP, pad = 1.35;
    let w = Math.max(b.width, b.height * M.w / M.h) * pad;
    lkmFlat(true);
    lkmTo({ x: b.x + b.width / 2 - w / 2, y: b.y + b.height / 2 - (w * M.h / M.w) / 2, w, h: w * M.h / M.w });
  };
  const lkmInit = () => {
    const box = $('[data-lkmap]', root);
    LKM.el = box;
    if (!box) return;
    if (!LKM.vb) LKM.vb = lkmFull();
    lkmApply();
    if (LKM.fly !== undefined) { const d = LKM.fly; LKM.fly = undefined; LKM.sel = ''; lkmDistrict(d); }
    else if (LKM.sel && lkmItem(LKM.sel)) lkmOpen(LKM.sel, true); else LKM.sel = '';
    const stage = $('.lkm-stage', box);
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * 0.0022);
      if (!LKM.flat) { lkmFlat(true); const v = LKM.vb; lkmZoomAt(f, v.x + v.w / 2, v.y + v.h / 2, 0); return; }
      const p = lkmPoint(e);
      if (p) lkmZoomAt(f, p[0], p[1], 0);
    }, { passive: false });
    stage.addEventListener('pointerdown', (e) => {
      LKM.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      LKM.moved = false;
      LKM.drag = { x: e.clientX, y: e.clientY, vb: Object.assign({}, LKM.vb), dist: 0 };
      if (LKM.pointers.size === 2) { const [a, b] = [...LKM.pointers.values()]; LKM.drag.dist = Math.hypot(a.x - b.x, a.y - b.y); LKM.drag.mid = [(a.x + b.x) / 2, (a.y + b.y) / 2]; }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!LKM.pointers.has(e.pointerId) || !LKM.drag) return;
      LKM.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const d = LKM.drag;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || LKM.pointers.size > 1) {
        if (!LKM.moved) { LKM.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } if (!LKM.flat) { lkmFlat(true); } }
      }
      if (!LKM.moved || !LKM.flat) return;
      cancelAnimationFrame(LKM.anim);
      const rect = stage.getBoundingClientRect(), unit = LKM.vb.w / Math.max(1, Math.min(rect.width, rect.height * window.LK_MAP.w / window.LK_MAP.h));
      if (LKM.pointers.size === 2 && d.dist) {
        const [a, b] = [...LKM.pointers.values()];
        const f = Math.hypot(a.x - b.x, a.y - b.y) / d.dist;
        const p = lkmPoint({ clientX: d.mid[0], clientY: d.mid[1] });
        if (p && Math.abs(f - 1) > 0.01) { lkmZoomAt(f, p[0], p[1], 0); d.dist = Math.hypot(a.x - b.x, a.y - b.y); }
        return;
      }
      LKM.vb = lkmClamp({ x: d.vb.x - (e.clientX - d.x) * unit, y: d.vb.y - (e.clientY - d.y) * unit, w: d.vb.w, h: d.vb.h });
      lkmApply();
    });
    const up = (e) => { LKM.pointers.delete(e.pointerId); if (!LKM.pointers.size) LKM.drag = null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('click', (e) => {
      if (LKM.moved) { LKM.moved = false; return; }
      const g = e.target.closest('.lkm-dot');
      if (g) { lkmOpen(g.dataset.ref); return; }
      if (LKM.sel) { lkmClose(); return; }
      const dp = e.target.closest('path[data-dist]');
      if (!LKM.flat && dp) lkmDistrict(dp.dataset.dist);
    });
    box.addEventListener('keydown', (e) => {
      const g = e.target.closest && e.target.closest('.lkm-dot');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lkmOpen(g.dataset.ref); }
      else if (e.key === 'Escape' && LKM.sel) { const d = $(`.lkm-dot[data-ref="${LKM.sel}"]`, box); lkmClose(); if (d) d.focus(); }
    });
  };
  addEventListener('resize', () => { if (route.name === 'near' && LKM.el) lkmApply(); });

  /* report flow */
  let rErr = '';
  let urls = [];
  const freeUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
  const objUrl = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
  const fmtT = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const rBar = (n) => `<div class="bar">
      <button class="icon-btn" type="button" data-act="r-back" aria-label="${esc(n === 1 ? t('r_close') : t('back'))}">${ico(n === 1 ? 'close' : 'back', 22, 2.2)}</button>
      <div class="bar-title">${esc(R.follow ? t('r_follow_t') : t('r_title'))}</div><div class="bar-note">${esc(t('r_step', { n }))}</div></div>
      ${R.follow ? `<p class="follow-note">${ico('flag', 16)}${esc(t('r_follow_note', { x: R.followTitle || R.follow }))}</p>` : ''}
      <div class="progress" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
  const dock = (primary, act, disabled) => `<div class="dock"><div class="dock-in">
      <button class="btn" type="button" data-act="r-save">${esc(t('r_save'))}</button>
      <button class="btn btn-primary" type="button" data-act="${act}" ${disabled ? 'disabled' : ''}>${esc(primary)}</button></div></div>`;
  const errLine = () => `<p class="err" role="alert" data-rerr ${rErr ? '' : 'hidden'}>${esc(rErr)}</p>`;
  const shotsHtml = () => R.files.map((f, i) => {
    const kind = (f.type || '').split('/')[0];
    const media = kind === 'image' ? `<img src="${objUrl(f)}" alt="">` : kind === 'video' ? `<video src="${objUrl(f)}#t=0.1" muted playsinline preload="metadata"></video>` : `<span>${esc(f.name || 'file')}<br>${kb(f.size)}</span>`;
    return `<div class="shot">${media}${capOf(f) ? `<span class="shot-tag">${esc(t('r_cam_badge'))}</span>` : ''}<button class="shot-x" type="button" data-act="r-rm" data-i="${i}" aria-label="${esc(t('r_remove', { x: f.name || '' }))}">${ico('close', 16, 2.6)}</button></div>`;
  }).join('') + (R.files.length < 6 && window.AiyoEv && window.AiyoEv.canCamera() ? `<button class="shot shot-add shot-cam" type="button" data-act="r-cam">${ico('camera', 26)}${esc(window.AiyoEv.text(S.lang, 'camera'))}</button>` : '') + (R.files.length < 6 ? `<label class="shot shot-add">${ico('camera', 26)}${esc(t('r_add'))}<input class="sr-only" type="file" data-files multiple accept="image/*,video/*,audio/*,application/pdf,.docx"></label>` : '');
  // v032: what the aiyoo camera recorded for each photo it took (kept with the draft, matched by name, size and time)
  const capKey = (f) => [f.name, f.size, f.lastModified].join('|');
  const capOf = (f) => { const c = (R.caps || []).find((x) => x.k === capKey(f)); return c ? c.cap : null; };
  const capMap = () => { const m = new Map(); R.files.forEach((f) => { const c = capOf(f); if (c) m.set(f, c); }); return m; };
  const noEvidenceHtml = () => R.files.length ? '' : `<div class="field no-evidence">
    <label class="label" for="r-evidence-reason">${esc(t('r_no_evidence'))}</label>
    <select class="select" id="r-evidence-reason" data-bind="evidenceReason">
      <option value="">${esc(t('r_noev_0'))}</option>
      ${NO_EVIDENCE_REASONS.map((k) => `<option value="${k}" ${R.evidenceReason === k ? 'selected' : ''}>${esc(t('r_noev_' + k))}</option>`).join('')}
    </select>
    ${R.evidenceReason === 'other' ? `<label class="label" for="r-evidence-detail">${esc(t('r_noev_detail'))}</label><textarea class="textarea" id="r-evidence-detail" data-bind="evidenceDetail" rows="2" maxlength="400">${esc(R.evidenceDetail)}</textarea>` : ''}
    <p class="hint">${esc(t('r_evidence_info'))}</p>
  </div>`;
  const voiceHtml = () => {
    if (recState) return `<button class="btn" type="button" data-act="r-rec" aria-pressed="true"><span class="rec-dot"></span>${esc(t('r_stop'))}</button><span class="hint" data-rectime>${esc(t('r_recording', { t: '0:00' }))}</span>`;
    if (R.voice) return `<audio controls src="${objUrl(R.voice)}"></audio><button class="btn" type="button" data-act="r-rec">${ico('mic', 20)}${esc(t('r_again'))}</button><button class="linkish" type="button" data-act="r-vdel">${esc(t('r_voice_del'))}</button><span class="hint">${esc(t('r_voice_len', { t: fmtT(R.voiceMs) }))}</span>`;
    return `<button class="btn" type="button" data-act="r-rec">${ico('mic', 20)}${esc(t('r_voice'))}</button>`;
  };

  const vReport = (step) => {
    freeUrls();
    const n = Math.min(4, Math.max(1, +step || R.step || 1));
    R.step = n;
    if (n !== 3) DUP = null;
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
        <div data-evidence>${noEvidenceHtml()}</div>
        <div class="field"><label class="label" for="r-what">${esc(t('r_what'))} <span>${esc(t('r_any'))}</span></label>
          <textarea class="textarea" id="r-what" data-bind="what" rows="4" maxlength="5000" placeholder="${esc(t('r_what_ph'))}">${esc(R.what)}</textarea></div>
        <div class="voice" data-voice>${voiceHtml()}</div>
        <p class="note">${esc(t('r_safety_note'))} <a href="#/rules">${esc(t('rules_t'))} →</a></p>
        ${errLine()}</div>${dock(t('r_next_where'), 'r-next2')}`;
    }
    if (n === 3) {
      return `<div class="view no-tabs enter">${rBar(3)}<h1 class="h q">${esc(t('r_q3'))}</h1>
        <div class="field"><label class="label" for="r-where">${esc(t('r_place'))}</label>
          <input class="input" id="r-where" data-bind="where" maxlength="240" value="${esc(R.where)}" autocomplete="off" enterkeyhint="next"><p class="hint">${esc(t('r_place_hint'))}</p></div>
        <div class="field"><label class="label" for="r-district">${esc(t('r_district'))}</label>
          <select class="select" id="r-district" data-bind="district"><option value="">${esc(t('r_district_pick'))}</option>
          ${DISTRICTS.map((d) => `<option value="${d[0]}" ${R.district === d[0] ? 'selected' : ''}>${esc(dName(d[0]))}</option>`).join('')}</select></div>
        ${DUP && DUP.length ? dupHtml() : ''}
        ${errLine()}</div>${DUP && DUP.length ? '' : dock(t('r_next'), 'r-next3')}`;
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
        <dt>${esc(t('sum_evidence'))}</dt><dd>${R.files.length ? esc(String(R.files.length) + ' file(s) submitted for review') : esc(t('sum_no_evidence') + ': ' + (R.evidenceReason ? t('r_noev_' + R.evidenceReason) : t('r_noev_0')))}</dd>
        ${g ? `<dt>${esc(t('sum_guide'))}</dt><dd>${esc(g.name)}</dd>` : ''}
        ${R.follow ? `<dt>${esc(t('r_follow_t'))}</dt><dd>${esc(R.followTitle || R.follow)} <button class="linkish" type="button" data-act="dup-unlink">${esc(t('dup_unlink'))}</button></dd>` : ''}
      </dl><button class="linkish" type="button" data-act="r-edit" style="align-self:flex-start;color:inherit;text-decoration:underline">${esc(t('edit'))}</button></div>
      <div class="field"><label class="label" for="r-contact">${esc(t('r_contact'))} <span>${esc(t('r_optional'))}</span></label>
        <input class="input" id="r-contact" data-bind="contact" maxlength="120" value="${esc(R.contact)}" autocomplete="tel" inputmode="email"><p class="hint">${esc(t('r_contact_hint'))}</p></div>
      <label class="check"><input type="checkbox" data-true ${R.sure ? 'checked' : ''}><span>${esc(t('r_true'))}</span></label>
      <p class="note">${esc(t('r_received_only'))}</p>
      <div class="ts" data-ts></div>
      <p class="note">${esc(t('r_check_note'))}</p>
      ${errLine()}</div>${dock(t('r_send'), 'r-send')}`;
  };

  let lastRef = null;
  const vDone = () => {
    const c = lastRef ? mine().find((x) => x.ref === lastRef.ref) : null;
    if (!c) return vHome();
    return `<div class="view no-tabs done enter">
      <div class="rcv" aria-hidden="true"><span class="rcv-bang">${BANG('#141012')}</span><span class="rcv-stamp"><b>${esc(t('done_stamp'))}</b><small>${esc(fmtDate(lastRef.receivedAt || new Date().toISOString()))}</small></span></div>
      <span class="sr-only" role="status" aria-live="polite">${esc(t('done_stamp'))}</span>
      <h1 class="h">${esc(t('done_title'))}</h1>
      <div><div class="hint">${esc(t('done_ref'))}</div><div class="ref">${esc(c.ref)}</div>${lastRef.receivedAt ? `<div class="hint">${esc(fmtDate(lastRef.receivedAt))}</div>` : ''}</div>
      ${lastRef.failed ? `<p class="note is-warn">${esc(t('done_failed', { n: lastRef.failed }))}</p>` : ''}
      <p class="note">${esc(t('done_text'))}</p>
      <ol class="done-next" aria-label="${esc(t('done_next'))}"><li>${esc(t('done_n1'))}</li><li>${esc(t('done_n2'))}</li><li>${esc(t('done_n3'))}</li></ol>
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
        ${['posted', 'fixed'].includes(st) ? `<a class="btn btn-line" href="#/post/${esc(c.ref)}">${esc(t('post_share'))} / ${esc(t('pill_posted'))} →</a>` : ''}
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
  const vNear = () => {
    if (FEED.items === null && !FEED.loading) loadFeed();
    loadMap(); loadMapData();
    const d = S.district ? dName(S.district) : '';
    const here = (FEED.items || []).filter((p) => !S.district || p.district === S.district);
    return `<div class="view enter near">
      <div class="top"><h1 class="h page-title">${esc(t('n_title'))}</h1>${topActions()}</div>
      <p class="lede">${esc(t('n_lede'))}</p>
      ${lkmHtml()}
      <p class="hint">${esc(t('n_map_hint'))}</p>
      <div class="field"><label class="label" for="n-d">${esc(t('n_your_d'))}</label>
        <select class="select" id="n-d" data-act="near-sel"><option value="">${esc(t('n_all'))}</option>
        ${DISTRICTS.map((x) => `<option value="${x[0]}" ${S.district === x[0] ? 'selected' : ''}>${esc(dName(x[0]))}</option>`).join('')}</select>
      </div>
      ${here.length ? `<div class="sec"><div class="group-title">${esc(here.length === 1 ? t('n_posts1', { d: d || t('n_all') }) : t('n_posts', { n: here.length, d: d || t('n_all') }))}</div><div class="feed-list">${here.map(postCard).join('')}</div></div>`
        : `<div class="empty" style="padding:10px 6px"><h2 class="h">${esc(t('n_empty_t'))}</h2><p>${esc(t('n_empty', { d: d || t('n_yourd') }))}</p></div>`}
      <div class="sec"><div class="label">${esc(t('n_follow'))}</div><div class="socials">
        <a href="https://www.instagram.com/aiyoo.lk/" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@aiyoo.lk" target="_blank" rel="noopener">TikTok</a><a href="https://www.facebook.com/profile.php?id=61596390873628" target="_blank" rel="noopener">Facebook</a></div></div>
      <div class="hero"><h2 class="h" style="font-size:24px">${esc(d ? t('n_seen', { d }) : t('n_seen_any'))}</h2><button class="btn btn-primary" type="button" data-act="report">${esc(t('n_report'))}</button></div>
    </div>${tabs('near')}`;
  };

  const opt3 = (act, cur, list) => `<div class="opts" role="group">${list.map(([v, label, lang]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${cur === v}" ${lang ? `lang="${lang}"` : ''}>${esc(label)}</button>`).join('')}</div>`;
  const vMe = () => {
    const all = mine();
    return `<div class="view enter">${backBar('#/home', t('p_title'))}
      ${ME.signedIn ? `<div class="me-card"><div class="avatar" role="img" aria-label="aiyoo!"></div><div style="min-width:0"><h1 class="h">${esc(ME.user.name || t('p_you'))}</h1>
          <p class="hint" style="overflow-wrap:anywhere">${esc(t('p_you_signed'))} ${esc(ME.user.email)}</p>
          ${ME.user.role !== 'public' ? `<span class="pill is-sent" style="display:inline-block;margin-top:6px">${esc(t('acc_role_' + ME.user.role))}</span>` : ''}</div></div>`
        : `<div class="me-card"><div class="avatar" role="img" aria-label="aiyoo!"></div><div><h1 class="h">${esc(t('p_you'))}</h1><p class="hint">${esc(t('p_noacct'))}</p></div></div>
          ${ME.enabled ? `<div class="hero" style="gap:10px"><p style="margin:0">${esc(t('acc_why'))}</p><a class="btn btn-primary" href="#/signin">${esc(t('acc_signin'))}</a></div>` : ''}`}
      ${isTeamUser() ? `<div class="group"><a class="item" href="#/admin">${ico('admin', 22)}<span class="grow-1">${esc(t('nav_admin_long'))}</span>${ico('chev', 18)}</a></div>` : ''}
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
        <a class="item" href="#/rules">${ico('rules', 22)}<span class="grow-1">${esc(t('p_rules'))}</span>${ico('chev', 18)}</a>
        <a class="item" href="/privacy.html" target="_blank" rel="noopener"><span class="grow-1">${esc(t('p_privacy'))}</span>${ico('ext', 18)}</a>
        <a class="item" href="/terms.html" target="_blank" rel="noopener"><span class="grow-1">${esc(t('p_terms'))}</span>${ico('ext', 18)}</a>
        <a class="item" href="mailto:buildsbywess+aiyoo@gmail.com"><span class="grow-1">${esc(t('p_contact_us'))}</span><small>buildsbywess+aiyoo@gmail.com</small></a>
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
    else how = `<p class="note">${esc(t('i_desk', { url: location.host + '/app/' }))}</p><a class="btn btn-primary btn-block" href="/download">${esc(t('i_qr'))}</a>`;
    if (!installed && !bip && PHONE) how += `<a class="linkish" href="/download" style="text-align:center">${esc(t('i_steps'))}</a>`;
    return `<div class="view no-tabs inst enter">
      <img class="inst-icon" src="app-icon-192.png" width="112" height="112" alt="aiyoo!">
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

  /* ---------- team screens (v022): the aiyoo team reviews and moves complaints along ---------- */
  const TS = ['new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate'];
  const T = { status: 'new', q: '', list: null, counts: {}, err: '', detail: {}, loading: false };
  const teamLoad = async () => {
    if (T.loading) return;
    T.loading = true;
    try { const j = await api(`team/complaints?status=${T.status}&q=${encodeURIComponent(T.q)}`); T.list = j.items; T.counts = j.counts || {}; T.err = ''; }
    catch (e) { T.err = e.message; T.list = []; }
    T.loading = false;
    if (route.name === 'admin') render();
  };
  const teamDetailLoad = async (ref) => {
    try { T.detail[ref] = await api('team/complaint/' + ref); } catch (e) { T.detail[ref] = { error: e.message }; }
    if (route.name === 'admin') render();
  };
  const teamRow = (c, sel) => `<a class="row ${sel ? 'is-sel' : ''}" href="#/admin/complaints/${esc(c.ref)}" ${sel ? 'aria-current="true"' : ''}>
      <div class="row-ico">${ico(c.category || 'other', 24)}</div>
      <div class="row-main"><div class="row-title">${esc(c.place || c.district || t('t_' + (c.category || 'other')))}</div>
        <div class="row-sub">${esc((c.what || (c.has_voice ? '🎙 ' + t('team_voice') : '')).slice(0, 90))}</div>
        <div class="row-sub">${esc(c.ref)} · ${esc(fmtDate(c.created_at))}${c.media ? ' · ' + c.media + (c.media === 1 ? ' file' : ' files') : ''}${c.channel === 'app' ? ' · app' : ''} · ${esc(c.evidence_basis === 'attachment_submitted' ? 'Supporting files received — not verified' : c.evidence_basis === 'statement_only' ? 'Reporter account only' : 'Evidence not assessed')}</div></div>
      <span class="pill ${c.status === 'fixed' ? 'is-fixed' : c.status === 'rejected' || c.status === 'duplicate' ? 'is-off' : 'is-sent'}">${esc(t('ts_' + c.status))}</span></a>`;
  const teamDetail = (ref) => {
    const d = T.detail[ref];
    if (!d) { T.detail[ref] = { loading: true }; teamDetailLoad(ref); }
    if (!d || d.loading) return `<p class="hint">${esc(t('loading'))}</p>`;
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
        <dt>Supporting material</dt><dd>${esc(d.evidence_basis === 'attachment_submitted' ? 'File(s) submitted; not proof of truth' : d.evidence_basis === 'statement_only' ? 'Reporter account only' : 'Evidence not yet assessed')}${d.evidence_absence_reason ? '<br>' + esc(d.evidence_absence_reason.replaceAll('_',' ')) : ''}${d.evidence_absence_detail ? '<br>' + esc(d.evidence_absence_detail) : ''}</dd>
        ${spot ? `<dt>${esc(t('team_loc'))}</dt><dd>${esc(spot.gps_lat.toFixed(5) + ', ' + spot.gps_lng.toFixed(5))} · <a href="${esc(mapUrl(spot))}" target="_blank" rel="noopener noreferrer">${esc(t('team_loc_open'))}</a>${spots.length > 1 ? ` <small class="muted">(${spots.length} ${esc(t('team_files').toLowerCase())})</small>` : ''}<br><small class="muted">${esc(t('team_loc_note'))}</small></dd>` : ''}
      </dl>
      ${media ? `<div class="label">${esc(t('team_files'))}</div><div class="tm-grid">${media}</div>` : ''}
      ${tmFileFacts(d)}
      ${d.parent ? `<p class="note">${esc(t('team_parent'))}: <a href="#/post/${esc(d.parent.ref)}">${esc(d.parent.ref)}</a> · ${esc(d.parent.public_text || '')}</p>` : ''}
      ${d.duplicates && d.duplicates.length ? `<div class="note is-warn"><b>${esc(t('team_dup'))}</b><ul>${d.duplicates.map((x) => `<li><a href="#/admin/complaints/${esc(x.ref)}">${esc(x.ref)}</a> · ${esc(x.how)} · ${esc(fmtDate(x.created_at))} · ${esc(t('ts_' + x.status))}</li>`).join('')}</ul></div>` : ''}
      ${d.events && d.events.length ? `<div class="label">${esc(t('team_history'))}</div><ul class="tm-hist">${d.events.map((e) => `<li><b>${esc(t('ts_' + e.status))}</b> · ${esc(fmtDate(e.at))}${e.by ? ' · ' + esc(e.by) : ''}${e.note ? `<br><span class="muted">${esc(e.note)}</span>` : ''}</li>`).join('')}</ul>` : ''}
      <div class="field"><label class="label" for="tm-assessment">Human review assessment</label>
        <select class="select" id="tm-assessment">${['unreviewed','needs_information','limited_support','corroborated','contradicted','unsafe_to_publish'].map((a) => `<option value="${a}" ${d.review_assessment === a ? 'selected' : ''}>${esc(a.replaceAll('_',' '))}</option>`).join('')}</select>
        <p class="hint">An uploaded photo, GPS tag, voice note or second click does not by itself verify the claim.</p>
      </div>
      <div class="field"><label class="label" for="tm-rationale">Review sources and independent corroboration</label>
        <textarea class="textarea" id="tm-rationale" rows="3" maxlength="2000" placeholder="Record what was checked, when, and from which independent sources.">${esc(d.review_source_note || '')}</textarea>
        <p class="hint">Approval or public posting requires a corroborated assessment with a source rationale.</p>
      </div>
      ${tmPostForm(d)}
      <div class="label">${esc(t('team_status'))}</div>
      <div class="chips" role="group" data-tmstatus>${TS.map((x) => `<button class="chip" type="button" data-act="tm-pick" data-s="${x}" aria-pressed="${d.status === x}">${esc(t('ts_' + x))}</button>`).join('')}</div>
      <div class="field"><label class="label" for="tm-public">${esc(t('team_public'))}</label><textarea class="textarea" id="tm-public" rows="2" maxlength="500" style="min-height:70px">${esc(d.public_note || '')}</textarea></div>
      <div class="field"><label class="label" for="tm-note">${esc(t('team_internal'))}</label><textarea class="textarea" id="tm-note" rows="2" maxlength="2000" style="min-height:70px" placeholder="${esc(d.review_note || '')}"></textarea></div>
      <p class="err" role="alert" data-tmerr hidden></p>
      <button class="btn btn-primary" type="button" data-act="tm-save" data-ref="${esc(d.ref)}">${esc(t('team_save'))}</button>
    </section>`;
  };
  // v032: what each file says about itself (team only), and the form for what the public will see
  const tmFileFacts = (d) => {
    const rows = (d.media || []).filter((m) => m.kind !== 'voice').map((m, k) => {
      const x = m.meta || {};
      const bits = [
        m.taken_at ? `${esc(t('team_taken'))}: ${esc(fmtDate(m.taken_at))} ${esc(String(m.taken_at).slice(11, 16))}${x.taken_from ? ' (' + esc(x.taken_from) + ')' : ''}` : esc(t('team_none_meta')),
        m.in_app ? `<b>${esc(t('team_inapp'))}</b>${x.clock_gap_s != null ? ' · ' + esc(t('team_device')) + ' ' + (x.clock_gap_s >= 0 ? '+' : '') + esc(String(x.clock_gap_s)) + 's' : ''}` : '',
        m.camera ? `${esc(t('team_camera'))}: ${esc(m.camera)}` : '',
        m.software ? `<span class="is-warn">${esc(t('team_soft'))}: ${esc(m.software)}</span>` : '',
        x.accuracy_m != null ? `${esc(t('team_acc'))}: ±${esc(String(x.accuracy_m))} m` : '',
        x.altitude != null ? `${esc(t('team_alt'))}: ${esc(String(x.altitude))} m` : '',
        x.direction != null ? `${esc(t('team_dir'))}: ${esc(String(x.direction))}°` : '',
        m.evidence_level ? `${esc(t('team_level'))} ${esc(m.evidence_level)}` : '',
      ].filter(Boolean);
      return `<li><b>${k + 1}. ${esc(m.kind)}</b> · ${bits.join(' · ')}</li>`;
    });
    if (!rows.length) return '';
    return `<div class="label">${esc(t('team_ev'))} · ${esc(t('team_level'))} ${esc(d.evidence_level || 'C')}</div><ul class="tm-hist">${rows.join('')}</ul>
      ${d.spread_m != null ? `<p class="hint">${esc(t('team_spread', { m: d.spread_m }))}</p>` : ''}
      <p class="hint"><a href="https://lens.google.com/" target="_blank" rel="noopener noreferrer">${esc(t('team_lens'))} ↗</a></p>`;
  };
  const tmPostForm = (d) => {
    const photos = (d.media || []).filter((m) => m.kind === 'photo');
    const hasSpot = (d.media || []).some((m) => typeof m.gps_lat === 'number');
    return `<details class="tm-post" ${['approved', 'posted', 'fixed'].includes(d.status) ? 'open' : ''}><summary class="label">${esc(t('team_post_h'))}</summary>
      ${d.parent ? '' : `<div class="field"><label class="label" for="tm-ptext">${esc(t('team_ptext'))}</label><textarea class="textarea" id="tm-ptext" rows="3" maxlength="600" placeholder="${esc(t('team_ptext_ph'))}">${esc(d.public_text || '')}</textarea></div>
      <div class="field"><label class="label" for="tm-pplace">${esc(t('team_pplace'))}</label><input class="input" id="tm-pplace" maxlength="200" value="${esc(d.public_place || '')}"></div>
      <div class="field"><label class="label" for="tm-office">${esc(t('team_office'))}</label><input class="input" id="tm-office" maxlength="120" value="${esc(d.office || '')}"></div>
      <div class="field"><label class="label" for="tm-reply">${esc(t('team_reply'))}</label><textarea class="textarea" id="tm-reply" rows="2" maxlength="600" style="min-height:60px">${esc(d.office_reply || '')}</textarea></div>
      <div class="field"><label class="label" for="tm-level">${esc(t('team_level'))}</label><select class="select" id="tm-level">${['A', 'B', 'C'].map((l) => `<option value="${l}" ${d.evidence_level === l ? 'selected' : ''}>${l} · ${esc(t('lvl_' + l))}</option>`).join('')}</select></div>
      <div class="field"><div class="label">${esc(t('team_spot'))}</div><div class="opts" role="group">
        <button type="button" data-act="tm-spot" data-v="district" aria-pressed="${d.map_lat == null}">${esc(t('team_spot_district'))}</button>
        ${hasSpot ? `<button type="button" data-act="tm-spot" data-v="photo" aria-pressed="${d.map_lat != null}">${esc(t('team_spot_photo'))}</button>` : ''}</div></div>`}
      ${photos.length ? `<div class="field"><div class="label">${esc(t('team_show'))}</div>${photos.map((m, k) => `<label class="check"><input type="checkbox" data-tm-show value="${esc(m.id)}" ${m.public ? 'checked' : ''}><span>${k + 1}. ${esc(m.taken_at ? fmtDate(m.taken_at) : m.kind)}</span></label>`).join('')}</div>` : ''}
      <div class="field"><div class="label">${esc(t('team_check'))}</div>${[1, 2, 3, 4, 5].map((i) => `<label class="check"><input type="checkbox" data-tm-ck><span>${esc(t('team_ck' + i))}</span></label>`).join('')}</div>
    </details>`;
  };
  /* ---------- v033: the admin dashboard (replaces the old Team screen). #/admin/overview · complaints · users · activity · team
     Team members see the overview and the complaint queue; admins see everything. Every look at personal details is
     written to the activity log on the server. ---------- */
  const A = { ov: null, users: null, uq: '', user: {}, act: null, actMore: false, actKind: '', actQ: '', actLoading: false, actErr: '' };
  const ASECT = () => (isAdmin() ? ['overview', 'complaints', 'users', 'activity', 'team'] : ['overview', 'complaints']);
  const fmtWhen = (iso) => {
    try { return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); }
    catch (e) { return String(iso || '').slice(0, 16).replace('T', ' '); }
  };
  const ACT_LABEL = {
    'complaint.sent': 'Sent a complaint', 'correction.sent': 'Asked for a correction', 'auth.code_sent': 'Asked for a sign-in email',
    'auth.code_failed': 'Entered a wrong sign-in code', 'auth.signed_in': 'Signed in', 'auth.signin_failed': 'Sign-in didn’t work', 'auth.signed_out': 'Signed out',
    'account.linked': 'Linked a complaint to their account', 'account.deleted': 'Deleted their account', 'team.complaint_opened': 'Opened a complaint',
    'team.file_opened': 'Opened a file', 'team.complaint_saved': 'Saved a review', 'admin.role_changed': 'Changed a role', 'admin.users_opened': 'Opened the list of users',
    'admin.user_opened': 'Opened an account', 'admin.activity_opened': 'Opened the activity log',
  };
  const ACT_KIND = (a) => (/^(complaint|correction)\./.test(a) ? 'complaint' : /^(auth|account)\./.test(a) ? 'signin' : /^team\./.test(a) ? 'team' : 'admin');
  const actWho = (r) => {
    if (r.actor) return `<a href="#/admin/users/${esc(r.actor_id)}">${esc(r.actor.name || r.actor.email)}</a>${r.actor.role && r.actor.role !== 'public' ? ` <span class="muted">(${esc(r.actor.role)})</span>` : ''}`;
    if (r.actor_role === 'anonymous') return `<span class="muted">${esc('someone not signed in')}</span>`;
    if (r.actor_role === 'deleted account' || !r.actor_id) return `<span class="muted">${esc('a deleted account')}</span>`;
    return `<span class="muted">${esc('an unknown account')}</span>`;
  };
  const actWhat = (r) => {
    const d = r.detail || {};
    if (r.action === 'complaint.sent') return [d.channel === 'app' ? 'app' : 'website', d.category, d.district, d.files ? d.files + (d.files === 1 ? ' file' : ' files') : 'no files', d.voice ? 'voice note' : '', d.update_of ? 'update to ' + d.update_of : ''].filter(Boolean).join(' · ');
    if (r.action === 'team.complaint_saved' || r.action === 'admin.role_changed') return `${d.from || '?'} → ${d.to || '?'}${d.assessment ? ' · ' + String(d.assessment).replace(/_/g, ' ') : ''}`;
    return Object.entries(d).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v === true ? 'yes' : v === false ? 'no' : v}`).join(' · ');
  };
  const actTarget = (r) => {
    if (!r.target_ref) return '';
    if (r.target_type === 'complaint') return `<a class="mono" href="#/admin/complaints/${esc(r.target_ref)}">${esc(r.target_ref)}</a>`;
    if (r.target_type === 'user') return `<a href="#/admin/users/${esc(r.target_ref)}">${esc(r.target_user ? r.target_user.name || r.target_user.email : 'an account')}</a>`;
    return esc(r.target_ref);
  };
  const actRow = (r, mine) => `<li class="act-row is-${ACT_KIND(r.action)}">
      <time datetime="${esc(r.at)}">${esc(fmtWhen(r.at))}</time>
      <div class="act-main"><div><b>${esc(ACT_LABEL[r.action] || r.action)}</b>${actTarget(r) ? ' · ' + actTarget(r) : ''}${mine ? '' : ` <span class="act-who">by ${actWho(r)}</span>`}</div>
        ${actWhat(r) ? `<div class="act-sub">${esc(actWhat(r))}</div>` : ''}
        <div class="act-sub muted">${[r.country, r.agent, r.ip_hash ? 'connection ' + String(r.ip_hash).slice(0, 8) : ''].filter(Boolean).map(esc).join(' · ')}</div></div></li>`;
  const actList = (rows, mine) => (rows && rows.length ? `<ol class="act-list">${rows.map((r) => actRow(r, mine)).join('')}</ol>` : `<p class="note">${esc('Nothing yet.')}</p>`);

  const admLoad = async (what, path, set) => {
    try { set(await api(path)); } catch (e) { set({ error: e.message }); }
    if (route.name === 'admin') render();
  };
  const aOverview = () => {
    if (A.ov === null) { A.ov = { loading: true }; admLoad('ov', 'admin/overview', (j) => { A.ov = j; }); }
    const o = A.ov;
    if (o.loading) return `<p class="hint">${esc(t('loading'))}</p>`;
    if (o.error) return `<p class="note is-warn">${esc(o.error)}</p>`;
    const s = o.status || {};
    const card = (n, label, href, tone) => `<a class="stat ${tone || ''}" href="${href}"><b>${esc(String(n))}</b><span>${esc(label)}</span></a>`;
    const max = Math.max(1, ...o.last14.map((d) => d.n));
    return `<div class="adm-stats">
        ${card(o.waiting, 'Waiting for review', '#/admin/complaints', o.waiting ? 'is-hot' : '')}
        ${card(s.approved || 0, 'Approved, not posted', '#/admin/complaints')}
        ${card(s.posted || 0, 'Posted', '#/admin/complaints')}
        ${card(s.fixed || 0, 'Fixed', '#/admin/complaints', 'is-good')}
        ${card(o.total, 'All complaints', '#/admin/complaints')}
        ${o.admin ? card(o.users, 'Accounts', '#/admin/users') : ''}
        ${o.admin ? card(o.actions_24h || 0, 'Actions in 24 hours', '#/admin/activity') : ''}
      </div>
      ${o.waiting_no_files ? `<p class="note">${esc(o.waiting_no_files === 1 ? '1 complaint waiting has no files: it is the reporter’s account only.' : o.waiting_no_files + ' complaints waiting have no files: they are the reporter’s account only.')}</p>` : ''}
      <section class="box"><h2>Complaints in the last 14 days</h2>
        <div class="bars" role="img" aria-label="${esc(o.last14.map((d) => d.day + ': ' + d.n).join(', '))}">${o.last14.map((d) => `<div class="bar-col" title="${esc(d.day + ': ' + d.n)}"><i style="height:${Math.round((d.n / max) * 100)}%"></i><small>${esc(d.day.slice(8))}</small></div>`).join('')}</div>
        <p class="hint">${esc((() => { const n = o.last14.reduce((a, d) => a + d.n, 0); return !n ? 'None in these 14 days.' : o.from_app === n ? `All ${n} from the app. Sri Lanka time.` : !o.from_app ? `All ${n} from the website. Sri Lanka time.` : `${o.from_app} from the app, ${n - o.from_app} from the website. Sri Lanka time.`; })())}</p></section>
      ${o.admin ? `<section class="box"><div class="sec-head"><h2>Latest activity</h2><a href="#/admin/activity">See all</a></div>${actList(o.recent)}</section>` : ''}`;
  };
  const aComplaints = (ref) => {
    if (T.list === null) teamLoad();
    const wide = WIDE();
    const list = T.list || [];
    const sel = ref || (wide && list[0] ? list[0].ref : '');
    if (ref && !wide) return `${backBar('#/admin/complaints', t('nav_queue'))}${teamDetail(ref)}`;
    const listHtml = T.list === null ? `<p class="hint">${esc(t('loading'))}</p>` : T.err ? `<p class="note is-warn">${esc(T.err)}</p>`
      : list.length ? `<div class="glist">${list.map((c) => teamRow(c, wide && c.ref === sel)).join('')}</div>` : `<div class="empty"><p>${esc(t('team_empty'))}</p></div>`;
    return `<div class="hscroll" role="group" aria-label="${esc(t('team_status'))}">${['new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate', 'all'].map((x) => `<button class="chip" type="button" data-act="tm-filter" data-s="${x}" aria-pressed="${T.status === x}">${esc(t('ts_' + x))}${x !== 'all' && T.counts[x] != null ? ` <span class="muted">${T.counts[x]}</span>` : ''}</button>`).join('')}</div>
      <label class="search">${ico('search', 20)}<span class="sr-only">${esc(t('team_search'))}</span><input type="search" data-tmq value="${esc(T.q)}" placeholder="${esc(t('team_search'))}" enterkeyhint="search"></label>
      ${wide ? `<div class="split"><div class="pane-list">${listHtml}</div><div class="pane-detail">${sel ? teamDetail(sel) : `<p class="note">${esc(t('team_pick'))}</p>`}</div></div>` : listHtml}`;
  };
  const roleName = (r) => t('role_' + r);
  const aUsers = () => {
    if (A.users === null) { A.users = { loading: true }; admLoad('users', 'admin/users', (j) => { A.users = j; }); }
    const u = A.users;
    if (u.loading) return `<p class="hint">${esc(t('loading'))}</p>`;
    if (u.error) return `<p class="note is-warn">${esc(u.error)}</p>`;
    const q = A.uq.trim().toLowerCase();
    const list = (u.items || []).filter((x) => !q || x.email.toLowerCase().includes(q) || (x.name || '').toLowerCase().includes(q) || x.role === q);
    const row = (x) => `<a class="urow" href="#/admin/users/${esc(x.id)}">
        <span class="u-name"><b>${esc(x.name || x.email.split('@')[0])}</b><small>${esc(x.email)}</small></span>
        <span class="u-role"><span class="pill ${x.role === 'public' ? 'is-plain' : 'is-sent'}">${esc(roleName(x.role))}</span></span>
        <span class="u-meta"><small class="muted">Signs in with</small>${esc((x.methods || []).join(', ') || '—')}</span>
        <span class="u-meta"><small class="muted">Joined</small>${esc(fmtDate(x.created_at))}</span>
        <span class="u-meta"><small class="muted">Last sign-in</small>${esc(x.last_sign_in_at ? fmtWhen(x.last_sign_in_at) : '—')}</span>
        <span class="u-meta u-num"><small class="muted">Complaints</small>${esc(String(x.complaints))}${x.fixed ? ` <span class="muted">(${x.fixed} fixed)</span>` : ''}</span></a>`;
    return `<label class="search">${ico('search', 20)}<span class="sr-only">Search accounts</span><input type="search" data-aq value="${esc(A.uq)}" placeholder="Search name, email or role" enterkeyhint="search" autocomplete="off"></label>
      <p class="hint" aria-live="polite">${esc(`${list.length} of ${u.total} ${u.total === 1 ? 'account' : 'accounts'}. ${u.anonymous_complaints === 1 ? '1 complaint was' : u.anonymous_complaints + ' complaints were'} sent without an account (only what those people chose to give is kept with the complaint).`)}</p>
      <div class="ulist">${list.map(row).join('') || `<p class="note">${esc('No account matches.')}</p>`}</div>`;
  };
  const aUser = (id) => {
    const d = A.user[id];
    if (!d) { A.user[id] = { loading: true }; admLoad('user', 'admin/user/' + id, (j) => { A.user[id] = j; }); }
    const back = backBar('#/admin/users', 'Users');
    if (!d || d.loading) return `${back}<p class="hint">${esc(t('loading'))}</p>`;
    if (d.error) return `${back}<p class="note is-warn">${esc(d.error)}</p>`;
    const u = d.user, self = ME.user && ME.user.id === u.id;
    return `${back}<section class="box">
        <div class="track-top"><div style="min-width:0"><h2 class="h" style="font-size:26px">${esc(u.name || u.email.split('@')[0])}</h2><small class="muted" style="overflow-wrap:anywhere">${esc(u.email)}</small></div>
          <span class="pill ${u.role === 'public' ? 'is-plain' : 'is-sent'}">${esc(roleName(u.role))}</span></div>
        <dl class="tm-facts">
          <dt>Account id</dt><dd class="mono">${esc(u.id)}</dd>
          <dt>Joined</dt><dd>${esc(fmtWhen(u.created_at))}</dd>
          <dt>Last sign-in</dt><dd>${esc(u.last_sign_in_at ? fmtWhen(u.last_sign_in_at) : '—')}</dd>
          <dt>Signs in with</dt><dd>${esc((u.methods || []).join(', ') || '—')}${u.confirmed ? ' · email confirmed' : ''}</dd>
          ${u.phone ? `<dt>Phone</dt><dd>${esc(u.phone)}</dd>` : ''}
          <dt>Complaints</dt><dd>${esc(String(d.complaints.length))}</dd>
        </dl>
        <div class="field"><label class="label" for="au-role">${esc(t('team_role'))}</label>
          <div class="row-inline"><select class="select" id="au-role" ${self ? 'disabled' : ''}>${['public', 'team', 'admin'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${esc(roleName(r))}</option>`).join('')}</select>
          <button class="btn" type="button" data-act="au-role" data-id="${esc(u.id)}" ${self ? 'disabled' : ''}>${esc('Save role')}</button></div>
          <p class="hint">${esc(self ? 'You can’t change your own role here.' : 'Team can review complaints. Admin can also see accounts and the activity log, and give roles.')}</p></div>
      </section>
      <section class="box"><h2>Complaints they sent</h2>${d.complaints.length ? `<div class="glist">${d.complaints.map((c) => `<a class="row" href="#/admin/complaints/${esc(c.ref)}"><div class="row-ico">${ico(TYPES.includes(c.category) ? c.category : 'other', 22)}</div><div class="row-main"><div class="row-title">${esc(t('t_' + (TYPES.includes(c.category) ? c.category : 'other')))}${c.district ? ' · ' + esc(c.district) : ''}</div><div class="row-sub">${esc(c.ref)} · ${esc(fmtDate(c.created_at))} · ${esc(c.channel)}</div></div><span class="pill ${c.status === 'fixed' ? 'is-fixed' : c.status === 'rejected' || c.status === 'duplicate' ? 'is-off' : 'is-sent'}">${esc(t('ts_' + c.status))}</span></a>`).join('')}</div>` : `<p class="note">${esc('None yet.')}</p>`}</section>
      <section class="box"><h2>What they did</h2>${actList(d.activity, true)}</section>
      ${d.about && d.about.length ? `<section class="box"><h2>Changes to this account</h2>${actList(d.about)}</section>` : ''}`;
  };
  const actLoad = async (more) => {
    if (A.actLoading) return;
    A.actLoading = true;
    const last = more && A.act && A.act.length ? A.act[A.act.length - 1].id : 0;
    try {
      const j = await api(`admin/activity?kind=${A.actKind}&q=${encodeURIComponent(A.actQ.trim())}${last ? '&before=' + last : ''}`);
      A.act = more ? (A.act || []).concat(j.items) : j.items; A.actMore = j.more; A.actErr = j.off ? 'The activity log isn’t switched on yet (database step 008).' : '';
    } catch (e) { A.actErr = e.message; if (!more) A.act = []; }
    A.actLoading = false;
    if (route.name === 'admin') render();
  };
  const aActivity = () => {
    if (A.act === null) actLoad(false);
    const kinds = [['', 'All'], ['complaint', 'Complaints'], ['signin', 'Sign-in and accounts'], ['team', 'Team'], ['admin', 'Admin']];
    return `<div class="hscroll" role="group" aria-label="Kind of action">${kinds.map(([k, l]) => `<button class="chip" type="button" data-act="act-kind" data-k="${k}" aria-pressed="${A.actKind === k}">${esc(l)}</button>`).join('')}</div>
      <label class="search">${ico('search', 20)}<span class="sr-only">Search the activity log</span><input type="search" data-actq value="${esc(A.actQ)}" placeholder="A complaint ref (A050EA98) or an email" enterkeyhint="search" autocomplete="off"></label>
      ${A.actErr ? `<p class="note is-warn">${esc(A.actErr)}</p>` : ''}
      ${A.act === null ? `<p class="hint">${esc(t('loading'))}</p>` : actList(A.act)}
      ${A.actMore ? `<button class="btn btn-block" type="button" data-act="act-more">${esc('Show older')}</button>` : ''}
      <p class="hint">${esc('Kept for 12 months. No passwords, codes, complaint words, contact details or exact places are kept here, and nobody’s reading of public pages is tracked. “Connection” is a scrambled code: the same internet connection gives the same code, but the address can’t be read from it.')}</p>`;
  };
  let MEM = null;
  const aTeam = () => {
    if (MEM === null) { MEM = []; api('team/members').then((j) => { MEM = j.items; if (route.name === 'admin') render(); }).catch((e) => { MEM = []; toast(e.message); }); }
    return `<div class="group">${(MEM || []).map((m) => `<a class="item" href="${m.id ? '#/admin/users/' + esc(m.id) : '#/admin/team'}"><span class="grow-1">${esc(m.name || m.email)}<br><small>${esc(m.email)}</small></span><span class="pill is-sent">${esc(roleName(m.role))}</span></a>`).join('') || `<div class="item"><span class="muted">${esc(t('loading'))}</span></div>`}</div>
      <div class="group-title">${esc(t('team_add'))}</div>
      <div class="field"><label class="label" for="mb-email">${esc(t('team_email'))}</label><input class="input" id="mb-email" type="email" autocomplete="off"></div>
      <div class="field"><label class="label" for="mb-role">${esc(t('team_role'))}</label><select class="select" id="mb-role"><option value="team">${esc(t('role_team'))}</option><option value="admin">${esc(t('role_admin'))}</option><option value="public">${esc(t('role_public'))}</option></select></div>
      <p class="hint">${esc(t('team_members_hint'))}</p>
      <button class="btn btn-primary" type="button" data-act="mb-save">${esc(t('team_save'))}</button>`;
  };
  const ATITLE = { overview: 'Overview', complaints: 'Complaints', users: 'Users', activity: 'Activity log', team: 'Team and roles' };
  const vAdmin = (sect, id) => {
    if (!isTeamUser()) return `<div class="view enter">${backBar('#/me', t('nav_admin'))}<p class="note">${esc(ME.signedIn ? t('team_only') : t('acc_off_team'))}</p>
      ${ME.signedIn ? '' : `<a class="btn btn-primary btn-block" href="#/signin">${esc(t('acc_signin'))}</a>`}</div>${tabs('admin')}`;
    if (!ASECT().includes(sect)) sect = 'overview';
    const nav = `<nav class="adm-nav" aria-label="${esc(t('nav_admin'))}">${ASECT().map((s) => `<a href="#/admin/${s}" ${s === sect ? 'aria-current="page"' : ''}>${esc(ATITLE[s])}${s === 'complaints' && T.counts.new ? ` <span class="adm-n">${T.counts.new}</span>` : ''}</a>`).join('')}</nav>`;
    const body = sect === 'complaints' ? aComplaints(id) : sect === 'users' ? (id ? aUser(id) : aUsers()) : sect === 'activity' ? aActivity() : sect === 'team' ? aTeam() : aOverview();
    const refreshable = ['overview', 'users', 'activity'].includes(sect) && !id;
    return `<div class="view enter team admin">
      <div class="top"><h1 class="h page-title">${esc(t('nav_admin'))}<span class="adm-sub"> · ${esc(ATITLE[sect])}</span></h1>
        ${topActions(refreshable ? `<button class="icon-btn" type="button" data-act="adm-refresh" data-s="${sect}" aria-label="Refresh">${ico('refresh', 20)}</button>` : '')}</div>
      ${nav}${body}
    </div>${tabs('admin')}`;
  };

  /* ---------- welcome (v023): shown the first time the app opens, then never again ---------- */
  const W = { i: 0 };
  const W_LAST = 4;
  const W_KEYS = ['w1', 'w2', 'w3', 'w_how', 'w4'];   // v032: "how you'll know we got it" before the account slide
  const afterWelcome = () => '#/home';
  const vWelcome = () => {
    const i = W.i;
    const dots = `<div class="w-dots" aria-hidden="true">${W_KEYS.map((x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
    const art = [
      `<div class="w-art w-art-1">${BANG('#141012')}</div>`,
      `<div class="w-art w-art-2"><span class="stamp is-red">${esc(t('pill_posted'))}</span><span class="stamp is-green">${esc(t('pill_fixed'))} ✓</span></div>`,
      `<div class="w-art w-art-3"><div class="w-card"><span class="stamp">DRP</span><b>NIC</b></div><div class="w-card"><span class="stamp">IMM</span><b>Passport</b></div><div class="w-card"><span class="stamp">DMT</span><b>Licence</b></div></div>`,
      `<div class="w-art w-art-how"><div class="rcv is-demo"><span class="rcv-bang">${BANG('#141012')}</span><span class="rcv-stamp"><b>${esc(t('done_stamp'))}</b><small>AIYOO</small></span></div></div>`,
      `<div class="w-art w-art-4"><div class="avatar" role="img" aria-label="aiyoo!"></div></div>`,
    ][i];
    const title = i === 0 ? `<div class="word w-word" aria-label="aiyoo!">aiyoo<b>!</b></div><h1 class="h">${esc(t('w1_t'))}</h1>` : `<h1 class="h">${esc(t(W_KEYS[i] + '_t'))}</h1>`;
    const body = i === W_LAST && !ME.enabled ? t('w4_off_p') : t(W_KEYS[i] + '_p');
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
      <div class="w-text">${title}<p>${esc(body)}</p>${i === 1 ? `<p class="note">${esc(t('w2_do'))}</p><p class="note">${esc(t('w2_dont'))}</p><a class="linkish" href="#/rules" data-act="w-rules">${esc(t('rules_t'))} →</a>` : ''}</div>
      ${dots}
      <div class="w-actions">${actions}</div>
    </div>`;
  };
  const finishWelcome = () => { store.set('onboarded', true); };

  /* ---------- drawing ---------- */
  const VIEWS = { home: vHome, guides: (a) => (a ? vGuide(a) : vGuides()), report: (a) => (a === 'done' ? vDone() : vReport(a)), mine: (a) => (a ? vMineOne(a) : vMine()), near: vNear, me: vMe, install: vInstall, signin: vSignin, admin: (a) => vAdmin(a, route.sub), welcome: vWelcome, post: vPost, rules: vRules };
  function render() {
    applyLook();
    if (route.name !== 'near') LKM.el = null;
    const v = VIEWS[route.name] || vHome;
    // v033: typing in a search box must not lose its place when the list under it is redrawn
    const ae = document.activeElement;
    const keepAttr = ae && root.contains(ae) ? ['data-aq', 'data-actq', 'data-tmq', 'data-gq'].find((x) => ae.hasAttribute(x)) : null;
    const keepPos = keepAttr ? ae.selectionStart : null;
    root.innerHTML = v(route.arg);
    if (keepAttr) { const n = $('[' + keepAttr + ']', root); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(keepPos, keepPos); } catch (e) { /* search inputs in some browsers */ } } }
    root.classList.toggle('has-side', !!$('.tabs', root));
    afterRender();
  }
  function show(fromPop) {
    if (recState) stopRec();
    route = parse();
    // v033: the old Team and Team members screens now live in the admin dashboard
    if (route.name === 'team') { go('#/admin/complaints' + (route.arg ? '/' + route.arg : ''), true); return; }
    if (route.name === 'members') { go('#/admin/team', true); return; }
    if (!VIEWS[route.name]) route = { name: 'home', arg: '' };
    if (route.name === 'install' && isApp()) { go('#/home', true); return; }
    // fresh status when opening Mine or the team queue (at most every 15 seconds)
    if (['mine', 'admin', 'me'].includes(route.name) && Date.now() - lastSync > 15000) sync();
    if (route.name === 'report' && route.arg !== 'done' && !route.arg) { go('#/report/' + (R.step || 1), true); return; }
    render();
    const y = fromPop ? scrolls[location.hash] || 0 : 0;
    scrollTo(0, y);
    const h = $('h1', root);
    if (!fromPop && h && document.activeElement === document.body) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    document.title = (h ? h.textContent.trim() + ' · ' : '') + 'aiyoo!';
  }
  function afterRender() {
    if (route.name === 'home' && FEED.items === null && !FEED.loading) loadFeed();
    if (route.name === 'near') lkmInit();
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
    else if (!R.files.length && !NO_EVIDENCE_REASONS.includes(R.evidenceReason)) msg = t('e_evidence_reason');
    else if (!R.files.length && R.evidenceReason === 'other' && (R.evidenceDetail || '').trim().length < 10) msg = t('e_evidence_detail');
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
    if (!R.files.length) { fd.append('evidence_reason', R.evidenceReason || ''); fd.append('evidence_detail', (R.evidenceDetail || '').trim()); }
    fd.append('cf-turnstile-response', token);
    R.files.forEach((f) => fd.append('proof', f, f.name || 'file'));
    if (window.AiyoEv) fd.append('meta', await window.AiyoEv.meta(R.files, capMap()));
    if (R.follow) fd.append('follow', R.follow);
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
    lastRef = { ref: out.ref, failed: out.failed || 0, receivedAt: out.received_at || null };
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
        if (!R.files.length && !NO_EVIDENCE_REASONS.includes(R.evidenceReason)) { setErr(t('e_evidence_reason')); break; }
        if (!R.files.length && R.evidenceReason === 'other' && (R.evidenceDetail || '').trim().length < 10) { setErr(t('e_evidence_detail')); break; }
        rErr = ''; R.step = 3; saveDraft(); go('#/report/3'); break;
      }
      case 'r-next3': {
        rErr = '';
        // v032: is this already posted? People confirm before sending a new complaint.
        const btn3 = $('[data-act="r-next3"]', root);
        if (btn3) btn3.disabled = true;
        const found = await checkDup();
        if (found.length) { DUP = found; render(); const h = $('#dup-h', root); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
        R.step = 4; saveDraft(); go('#/report/4'); break;
      }
      case 'dup-yes': { const p = POSTS[el.dataset.ref] || {}; R.follow = el.dataset.ref; R.followTitle = p.place || p.office || el.dataset.ref; DUP = null; R.step = 4; saveDraft(); go('#/report/4'); break; }
      case 'dup-no': DUP = null; R.dupChecked = true; R.step = 4; saveDraft(); go('#/report/4'); break;
      case 'dup-unlink': R.follow = ''; R.followTitle = ''; R.dupChecked = true; saveDraft(); render(); break;
      case 'r-cam': {
        const r = await window.AiyoEv.camera(S.lang);
        if (r && r.file) {
          if (R.files.length >= 6) { setErr(t('e_files')); break; }
          R.files = R.files.concat([r.file]);
          R.caps = (R.caps || []).concat([{ k: capKey(r.file), cap: r.cap }]);
          freeUrls(); $('[data-shots]', root).innerHTML = shotsHtml(); $('[data-evidence]', root).innerHTML = noEvidenceHtml(); setErr(''); saveDraft();
        } else if (r && r.error) setErr(r.error);
        break;
      }
      case 'feed-more': loadFeed(true); break;
      case 'feed-retry': FEED.items = null; loadFeed(); break;
      case 'post-still': {
        const p = POSTS[el.dataset.ref] || {};
        R = blank(); R.type = TYPES.includes(p.category) ? p.category : 'other'; R.district = p.district || S.district || ''; R.where = p.place || '';
        R.follow = el.dataset.ref; R.followTitle = p.place || p.office || el.dataset.ref; R.dupChecked = true; R.step = 2; DUP = null;
        saveDraft(); go('#/report/2'); break;
      }
      case 'post-share': {
        const url = location.origin + '/app/#/post/' + el.dataset.ref;
        try { if (navigator.share) await navigator.share({ title: 'aiyoo!', url }); else { await navigator.clipboard.writeText(url); toast(t('post_copied')); } } catch (x) { /* closed */ }
        break;
      }
      case 'lkm-zoom': { if (!LKM.vb) break; lkmFlat(true); const v = LKM.vb; lkmZoomAt(el.dataset.z === '1' ? 1.8 : 1 / 1.8, v.x + v.w / 2, v.y + v.h / 2); break; }
      case 'lkm-reset': lkmClose(); lkmFlat(false); lkmTo(lkmFull()); break;
      case 'lkm-close': { const g = LKM.sel && $(`.lkm-dot[data-ref="${LKM.sel}"]`, root); lkmClose(); if (g) g.focus(); break; }
      case 'tm-spot': $$('[data-act="tm-spot"]', root).forEach((b) => b.setAttribute('aria-pressed', b === el)); break;
      case 'w-rules': finishWelcome(); break;
      case 'r-edit': rErr = ''; R.step = 1; go('#/report/1'); break;
      case 'r-back': { const n = +route.arg || 1; rErr = ''; if (n === 1) { saveDraft(); rBase = -1; back('#/home'); } else { R.step = n - 1; back('#/report/' + (n - 1)); } break; }
      case 'r-save': stopRec(); R.step = +route.arg || R.step; await saveDraft(true); toast(t('r_saved')); if (rBase >= 0) leaveReport(null); else go('#/home', true); break;
      case 'r-rm': { const gone = R.files[+el.dataset.i]; if (gone) R.caps = (R.caps || []).filter((x) => x.k !== capKey(gone)); }
        R.files.splice(+el.dataset.i, 1); freeUrls(); $('[data-shots]', root).innerHTML = shotsHtml(); $('[data-evidence]', root).innerHTML = noEvidenceHtml(); saveDraft(); break;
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
          const val = (sel) => { const x = $(sel, root); return x ? x.value : undefined; };
          const spot = $('[data-act="tm-spot"][aria-pressed="true"]', root);
          const cks = $$('[data-tm-ck]', root);
          await api('team/complaint/' + el.dataset.ref, {
            status: p ? p.dataset.s : '', public_note: $('#tm-public', root).value, note: $('#tm-note', root).value,
            review_assessment: $('#tm-assessment', root).value, review_source_note: $('#tm-rationale', root).value,
            public_text: val('#tm-ptext'), public_place: val('#tm-pplace'), office: val('#tm-office'), office_reply: val('#tm-reply'), evidence_level: val('#tm-level'),
            map_spot: spot ? spot.dataset.v : undefined, show: $$('[data-tm-show]', root).filter((x) => x.checked).map((x) => x.value),
            checklist: cks.length > 0 && cks.every((x) => x.checked),
          });
          delete T.detail[el.dataset.ref]; T.list = null; lastSync = 0; toast(t('team_saved')); render();
        } catch (x) { if (box) { box.textContent = x.message; box.hidden = false; } }
        break;
      }
      case 'mb-save':
        try { await api('team/members', { email: $('#mb-email', root).value, role: $('#mb-role', root).value }); MEM = null; A.users = null; A.user = {}; toast(t('team_saved')); render(); }
        catch (x) { toast(x.message); }
        break;
      case 'au-role': {
        const sel = $('#au-role', root);
        if (!sel) break;
        if (!(await ask(`Make this account “${t('role_' + sel.value)}”?`, sel.value === 'admin' ? 'Admins can see every account and the activity log, and give roles.' : sel.value === 'team' ? 'Team members can read complaints, with contact details and files, and post them.' : 'They will lose any team access.', 'Save role'))) break;
        try { await api('admin/user/' + el.dataset.id, { role: sel.value }); delete A.user[el.dataset.id]; A.users = null; MEM = null; toast(t('team_saved')); render(); }
        catch (x) { toast(x.message); }
        break;
      }
      case 'act-kind': A.actKind = el.dataset.k; A.act = null; render(); break;
      case 'act-more': actLoad(true); break;
      case 'adm-refresh': { const s2 = el.dataset.s; if (s2 === 'overview') A.ov = null; if (s2 === 'users') A.users = null; if (s2 === 'activity') A.act = null; T.list = null; render(); break; }
      case 'm-copy': {
        const ref = el.dataset.ref;
        try { await navigator.clipboard.writeText(ref); toast(t('m_copied')); } catch (x) { toast(ref); }
        break;
      }
      case 'm-fixed': setMine(mine().map((c) => (c.ref === el.dataset.ref ? Object.assign({}, c, { fixedAt: c.fixedAt ? null : new Date().toISOString() }) : c))); render(); break;
      case 'm-remove': if (await ask(t('m_remove_q'), t('m_remove_t'), t('remove'))) { setMine(mine().filter((c) => c.ref !== el.dataset.ref)); go('#/mine', true); } break;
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
    if (el.dataset.bind) { R[el.dataset.bind] = el.value; if (rErr) setErr(''); if (el.dataset.bind === 'evidenceReason') $('[data-evidence]', root).innerHTML = noEvidenceHtml(); saveDraft(); return; }
    if (el.matches('[data-gq]')) { gq = el.value; $('[data-gres]', root).innerHTML = gResults(); return; }
    if (el.matches('[data-aq]')) { A.uq = el.value; clearTimeout(A.qt); A.qt = setTimeout(render, 200); return; }
    if (el.matches('[data-actq]')) { A.actQ = el.value; clearTimeout(A.qt); A.qt = setTimeout(() => { A.act = null; actLoad(false); }, 450); return; }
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
      $('[data-evidence]', root).innerHTML = noEvidenceHtml();
      saveDraft();
    } else if (el.matches('[data-true]')) { R.sure = el.checked; if (el.checked) setErr(''); }
    else if (el.dataset.act === 'near-sel') { S.district = el.value; saveSettings(); LKM.sel = ''; LKM.fly = S.district; render(); }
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
