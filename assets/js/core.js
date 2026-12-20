/* =====================================================================
   core.js  -  tenant resolution, safe content hydration, theme, protection
   Loaded in <head> (after site-config.js). No inline scripts are used,
   so the Content-Security-Policy can forbid them entirely.
   ===================================================================== */
(function () {
  'use strict';
  var CFG = window.SITE_CONFIG || {};
  var doc = document, html = doc.documentElement;
  html.classList.remove('no-js');
  html.classList.add('t-wait');

  /* ---------- root path (works at domain root, in a repo subfolder, or from file://) ---------- */
  var me = doc.currentScript && doc.currentScript.src || '';
  var ROOT = me ? me.replace(/assets\/js\/core\.js(\?.*)?$/, '') : (CFG.basePath || '/');

  /* ---------- sanitizers: every external value passes through these ---------- */
  var S = {
    text: function (v, max) { v = (v == null ? '' : String(v)); v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''); return v.slice(0, max || 4000); },
    id: function (v) { v = String(v || '').toLowerCase().trim(); return /^[a-z0-9][a-z0-9-]{1,39}$/.test(v) ? v : ''; },
    digits: function (v) { return String(v || '').replace(/\D/g, '').slice(0, 15); },
    color: function (v) { v = String(v || '').trim(); return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : ''; },
    url: function (v) {
      v = String(v || '').trim(); if (!v) return '';
      if (/^(https:\/\/|http:\/\/)[^\s"'<>]+$/i.test(v)) return v;
      if (/^(tel:\+?[0-9 ()-]{3,20}|mailto:[^\s"'<>@]+@[^\s"'<>]+)$/i.test(v)) return v;
      if (/^#[\w-]*$/.test(v)) return v;
      if (/^[\w\-./]+(\?[\w=&%.-]*)?(#[\w-]*)?$/.test(v) && v.indexOf(':') < 0 && v.indexOf('//') !== 0) return v;
      return '';
    },
    media: function (v) {
      v = String(v || '').trim();
      if (/^idb:[a-z0-9-]{4,64}$/i.test(v)) return v;
      if (/^(media|assets)\/[\w\-./]+\.(jpe?g|png|webp|avif|gif|mp4|webm)$/i.test(v) && v.indexOf('..') < 0) return v;
      return '';
    },
    yt: function (v) { v = String(v || '').trim(); var m = v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)?([A-Za-z0-9_-]{11})(?:[?&].*)?$/); return m ? m[1] : ''; }
  };

  /* ---------- protection ---------- */
  var P = CFG.protection || {};
  function hostAllowed() {
    if (location.protocol === 'file:') return !!P.allowFile;
    var h = location.hostname.toLowerCase();
    return (P.allowedHosts || []).some(function (a) {
      a = String(a).toLowerCase();
      if (a.indexOf('*.') === 0) return h.slice(-(a.length - 1)) === a.slice(1);
      return h === a;
    });
  }
  var locked = P.domainLock && !hostAllowed();
  if (locked) html.classList.add('x-l');
  if (P.frameBust && window.top !== window.self) {
    var sameOrigin = false; try { sameOrigin = !!window.top.location.href; } catch (e) { sameOrigin = false; }
    if (!sameOrigin) { html.classList.add('x-l'); try { window.top.location = window.self.location.href; } catch (e) {} }
  }
  function guard() {
    if (P.disableRightClick) doc.addEventListener('contextmenu', function (e) { if (!e.target.closest('input,textarea,[contenteditable="true"]')) e.preventDefault(); });
    if (P.blockImageDrag) doc.addEventListener('dragstart', function (e) { if (e.target && /^(IMG|VIDEO|PICTURE|A)$/.test(e.target.tagName)) e.preventDefault(); });
    if (P.blockShortcuts) doc.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase(), c = e.ctrlKey || e.metaKey;
      if (k === 'f12' || (c && (k === 's' || k === 'u' || k === 'p')) || (c && e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    doc.addEventListener('copy', function (e) { var s = String(window.getSelection() || ''); if (s.length > 400 && !e.target.closest('input,textarea')) { e.preventDefault(); } });
  }
  guard();

  /* ---------- tenant id: ?c=  >  session  >  default ---------- */
  var qs = new URLSearchParams(location.search);
  var tid = S.id(qs.get('c'));
  try { if (tid) sessionStorage.setItem('tenant', tid); else tid = S.id(sessionStorage.getItem('tenant')); } catch (e) {}
  if (!tid) tid = S.id(CFG.defaultTenant) || 'demo';
  var EDIT = qs.get('edit') === '1' && isAdmin(tid);
  var PREVIEW = (qs.get('preview') === '1' || EDIT) && isAdmin(tid);
  function isAdmin(t) { try { var a = JSON.parse(localStorage.getItem('adm') || 'null'); return !!(a && a.t === t && a.exp > Date.now()); } catch (e) { return false; } }

  /* Apply cached theme instantly to avoid a flash of default colours */
  try { var cached = JSON.parse(sessionStorage.getItem('theme:' + tid) || 'null'); if (cached) applyTheme(cached); } catch (e) {}

  /* ---------- tiny CSV parser (RFC 4180) ---------- */
  function parseCSV(t) {
    var rows = [], row = [], f = '', q = false, i, ch;
    t = String(t).replace(/^\uFEFF/, '');
    for (i = 0; i < t.length; i++) {
      ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    var head = (rows.shift() || []).map(function (h) { return h.trim().toLowerCase(); });
    return rows.filter(function (r) { return r.join('').trim(); }).map(function (r) { var o = {}; head.forEach(function (h, j) { o[h] = (r[j] || '').trim(); }); return o; });
  }

  /* ---------- IndexedDB (draft media kept in the browser until published) ---------- */
  var IDB = {
    open: function () { return new Promise(function (res, rej) { var r = indexedDB.open('site-media', 1); r.onupgradeneeded = function () { r.result.createObjectStore('files'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); },
    put: function (k, v) { return IDB.open().then(function (db) { return new Promise(function (res, rej) { var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(v, k); tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); }; }); }); },
    get: function (k) { return IDB.open().then(function (db) { return new Promise(function (res) { var r = db.transaction('files').objectStore('files').get(k); r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); }; }); }); },
    del: function (k) { return IDB.open().then(function (db) { return new Promise(function (res) { var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').delete(k); tx.oncomplete = function () { res(); }; }); }); },
    keys: function () { return IDB.open().then(function (db) { return new Promise(function (res) { var r = db.transaction('files').objectStore('files').getAllKeys(); r.onsuccess = function () { res(r.result || []); }; r.onerror = function () { res([]); }; }); }); }
  };
  var blobCache = {};
  function mediaUrl(v) {
    v = S.media(v); if (!v) return Promise.resolve('');
    if (v.indexOf('idb:') === 0) {
      if (blobCache[v]) return Promise.resolve(blobCache[v]);
      return IDB.get(v.slice(4)).then(function (rec) { if (!rec || !rec.blob) return ''; blobCache[v] = URL.createObjectURL(rec.blob); return blobCache[v]; }).catch(function () { return ''; });
    }
    return Promise.resolve(ROOT + v);
  }

  /* ---------- business data from CSV row ---------- */
  function fromRow(r) {
    var b = {};
    var map = { business_name: 'name', tagline: 'tagline', owner_name: 'owner', phone: 'phone', whatsapp: 'whatsapp', email: 'email', address: 'address', city: 'city', state: 'state', pincode: 'pincode',
      areas_served: 'areas', map_query: 'mapQuery', hours: 'hours', facebook: 'facebook', instagram: 'instagram', youtube: 'youtube', pinterest: 'pinterest', linkedin: 'linkedin',
      whatsapp_message: 'whatsappMessage', showreel_youtube: 'showreelYoutube', form_endpoint: 'formEndpoint', photographer: 'photographer' };
    Object.keys(map).forEach(function (k) { if (r[k]) b[map[k]] = r[k]; });
    var t = {};
    ['ink', 'paper', 'brass', 'clay', 'text', 'muted'].forEach(function (k) { if (r['theme_' + k]) t[k] = r['theme_' + k]; });
    if (r.font_pair) t.fontPair = r.font_pair;
    var stats = [];
    for (var i = 1; i <= 4; i++) if (r['stat_' + i + '_num'] && r['stat_' + i + '_label']) stats.push({ num: r['stat_' + i + '_num'], label: r['stat_' + i + '_label'] });
    return {
      business: b, theme: t, stats: stats,
      menu: (r.menu_pages || 'all').split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean),
      hidden: (r.hidden_sections || '').split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean),
      quota: { images: +r.quota_images || 0, videos: +r.quota_videos || 0, storageMB: +r.quota_storage_mb || 0 },
      status: (r.status || 'active').toLowerCase(), passHash: r.admin_pass_hash || '', allowHosts: r.allowed_hosts || ''
    };
  }

  function deepMerge(a, b) {
    if (!b || typeof b !== 'object') return a;
    Object.keys(b).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      var v = b[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) { a[k] = deepMerge(a[k] && typeof a[k] === 'object' ? a[k] : {}, v); }
      else a[k] = v;
    });
    return a;
  }
  function getJSON(u) { return fetch(u, { cache: 'no-cache', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function getText(u) { return fetch(u, { cache: 'no-cache', credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }); }

  /* ---------- state ---------- */
  var SITE = window.SITE = {
    root: ROOT, tenant: tid, edit: EDIT, preview: PREVIEW, S: S, IDB: IDB, mediaUrl: mediaUrl, parseCSV: parseCSV, locked: locked,
    cfg: CFG, row: null, data: null, ready: null, apply: applyAll, isAdmin: isAdmin, deepMerge: deepMerge,
    page: (doc.documentElement.getAttribute('data-page') || 'home')
  };

  function baseData() {
    return { business: JSON.parse(JSON.stringify(CFG.business || {})), theme: JSON.parse(JSON.stringify(CFG.theme || {})), stats: [], menu: ['all'], hidden: [],
      sections: {}, text: {}, links: {}, media: {}, quota: JSON.parse(JSON.stringify(CFG.quota || {})) };
  }

  SITE.ready = (function () {
    if (locked) return Promise.resolve(null);
    var data = baseData();
    var csv = location.protocol === 'file:' ? Promise.resolve('') : getText(ROOT + 'data/tenants.csv');
    return csv.then(function (t) {
      var rows = t ? parseCSV(t) : [];
      SITE.rows = rows;
      var row = rows.filter(function (r) { return S.id(r.id) === tid; })[0];
      if (!row && tid !== (CFG.defaultTenant || 'demo')) { SITE.unknownTenant = true; }
      if (row) {
        var x = fromRow(row); SITE.row = x;
        if (x.status === 'inactive' || x.status === 'suspended') { SITE.inactive = true; }
        deepMerge(data.business, x.business); deepMerge(data.theme, x.theme);
        data.stats = x.stats; data.menu = x.menu; data.hidden = x.hidden;
        if (x.quota.images) data.quota.images = x.quota.images;
        if (x.quota.videos) data.quota.videos = x.quota.videos;
        if (x.quota.storageMB) data.quota.storageMB = x.quota.storageMB;
      }
      return location.protocol === 'file:' ? null : getJSON(ROOT + 'data/tenants/' + tid + '.json');
    }).then(function (pub) {
      if (pub && typeof pub === 'object') { delete pub.quota; deepMerge(data, sanitizeOverrides(pub)); }
      SITE.published = JSON.parse(JSON.stringify(data));
      if (PREVIEW) { try { var d = JSON.parse(localStorage.getItem('draft:' + tid) || 'null'); if (d) { delete d.quota; deepMerge(data, sanitizeOverrides(d)); } } catch (e) {} }
      SITE.data = data;
      applyAll();
      return data;
    });
  })();

  /* Overrides are validated key by key; anything unexpected is dropped */
  function sanitizeOverrides(o) {
    var out = { business: {}, theme: {}, sections: {}, text: {}, links: {}, media: {} };
    if (o.business) Object.keys(o.business).forEach(function (k) { if (/^[a-zA-Z]{2,24}$/.test(k)) out.business[k] = S.text(o.business[k], 600); });
    if (o.theme) Object.keys(o.theme).forEach(function (k) { if (k === 'fontPair') { if (CFG.fonts[o.theme[k]]) out.theme[k] = o.theme[k]; } else { var c = S.color(o.theme[k]); if (c) out.theme[k] = c; } });
    if (o.sections) Object.keys(o.sections).forEach(function (k) { if (/^[\w.-]{2,80}$/.test(k)) out.sections[k] = !!o.sections[k]; });
    if (o.text) Object.keys(o.text).forEach(function (k) { if (/^[\w.:-]{2,120}$/.test(k)) out.text[k] = S.text(o.text[k], 3000); });
    if (o.links) Object.keys(o.links).forEach(function (k) { if (/^[\w.:-]{2,120}$/.test(k)) { var u = S.url(o.links[k]); if (u) out.links[k] = u; } });
    if (o.media) Object.keys(o.media).forEach(function (k) {
      if (!/^[\w.:-]{2,120}$/.test(k)) return; var m = o.media[k], r = {};
      if (typeof m === 'string') { var s = S.media(m); if (s) out.media[k] = { src: s }; return; }
      if (m && typeof m === 'object') { ['src', 'm', 't', 'd', 'poster', 'pm', 'pd'].forEach(function (x) { var s = S.media(m[x]); if (s) r[x] = s; }); if (m.alt) r.alt = S.text(m.alt, 200); out.media[k] = r; }
    });
    if (Array.isArray(o.stats)) out.stats = o.stats.slice(0, 4).map(function (s) { return { num: S.text(s.num, 20), label: S.text(s.label, 60) }; });
    /* menu is deliberately NOT overridable here: only the owner's customer sheet controls the demo menu */
    if (Array.isArray(o.media_index)) out.media_index = o.media_index.slice(0, 2000);
    return out;
  }
  SITE.sanitizeOverrides = sanitizeOverrides;

  /* ---------- theme ---------- */
  function applyTheme(t) {
    var r = html.style;
    ['ink', 'paper', 'brass', 'clay', 'text', 'muted'].forEach(function (k) { var c = S.color(t[k]); if (c) r.setProperty('--c-' + k, c); });
    var f = (CFG.fonts || {})[t.fontPair];
    if (f) {
      r.setProperty('--f-head', f.head); r.setProperty('--f-body', f.body);
      if (f.google && !doc.getElementById('gf-' + t.fontPair)) {
        var l = doc.createElement('link'); l.id = 'gf-' + t.fontPair; l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=' + f.google + '&display=swap'; doc.head.appendChild(l);
      }
    }
  }
  SITE.applyTheme = applyTheme;

  /* ---------- link builders ---------- */
  function links(b) {
    var wa = S.digits(b.whatsapp), ph = String(b.phone || '').replace(/[^\d+]/g, '');
    return {
      tel: ph ? 'tel:' + ph : '', wa: wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(b.whatsappMessage || 'Hello') : '',
      mail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || '') ? 'mailto:' + b.email : '',
      map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.mapQuery || [b.address, b.city, b.state].join(', ')),
      facebook: S.url(b.facebook), instagram: S.url(b.instagram), youtube: S.url(b.youtube), pinterest: S.url(b.pinterest), linkedin: S.url(b.linkedin)
    };
  }
  SITE.links = links;

  /* ---------- apply everything to the DOM ---------- */
  function applyAll() {
    var d = SITE.data; if (!d) return;
    var b = d.business, L = links(b);
    var defName = (CFG.business || {}).name || '';
    function run() {
      applyTheme(d.theme);
      try { sessionStorage.setItem('theme:' + tid, JSON.stringify(d.theme)); } catch (e) {}
      var vals = {
        name: b.name, tagline: b.tagline, owner: b.owner, phone: b.phone, whatsapp: b.whatsapp, email: b.email, hours: b.hours,
        address: b.address, city: b.city, state: b.state, pincode: b.pincode, photographer: b.photographer,
        fulladdress: [b.address, b.city, b.state, b.pincode].filter(Boolean).join(', '), year: String(new Date().getFullYear()),
        initial: (b.name || 'M').trim().charAt(0).toUpperCase()
      };
      doc.querySelectorAll('[data-b]').forEach(function (el) { var k = el.getAttribute('data-b'); if (vals[k] != null) el.textContent = S.text(vals[k], 600); });
      doc.querySelectorAll('[data-href]').forEach(function (el) {
        var k = el.getAttribute('data-href'), u = L[k] || '';
        if (u) { el.setAttribute('href', u); el.hidden = false; if (/^https?:/.test(u) && k !== 'tel' && k !== 'mail') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); } }
        else if (el.hasAttribute('data-optional')) el.hidden = true;
      });
      /* areas list */
      doc.querySelectorAll('[data-areas]').forEach(function (ul) {
        var items = String(b.areas || '').split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 40);
        if (!items.length) return; ul.textContent = '';
        items.forEach(function (a) { var li = doc.createElement('li'); li.textContent = S.text(a, 60); ul.appendChild(li); });
      });
      /* maps: Google embed by query (no API key needed) */
      doc.querySelectorAll('iframe[data-map]').forEach(function (f) {
        var q = b.mapQuery || [b.address, b.city, b.state].join(', ');
        var src = 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=14&output=embed';
        if (f.getAttribute('src') !== src) f.setAttribute('src', src);
      });
      /* stats */
      if (d.stats && d.stats.length) {
        var box = doc.querySelector('[data-stats]');
        if (box) { box.querySelectorAll('.trust__item').forEach(function (it, i) { var s = d.stats[i]; if (!s) return; var n = it.querySelector('.trust__num'), l = it.querySelector('.trust__lbl'); n.textContent = s.num; n.removeAttribute('data-count'); l.textContent = s.label; }); }
      }
      /* text overrides */
      Object.keys(d.text || {}).forEach(function (k) { doc.querySelectorAll('[data-e="' + cssEsc(k) + '"]').forEach(function (el) { el.textContent = d.text[k]; el.classList.remove('split-done'); }); });
      Object.keys(d.links || {}).forEach(function (k) { doc.querySelectorAll('[data-el="' + cssEsc(k) + '"]').forEach(function (el) { el.setAttribute('href', d.links[k]); }); });
      /* media overrides */
      Object.keys(d.media || {}).forEach(function (k) { doc.querySelectorAll('[data-m="' + cssEsc(k) + '"]').forEach(function (el) { setMedia(el, d.media[k]); }); });
      /* sections on/off */
      var hidden = {}; (d.hidden || []).forEach(function (h) { hidden[h] = true; });
      doc.querySelectorAll('[data-s]').forEach(function (s) {
        var k = s.getAttribute('data-s'), off = hidden[k];
        if (d.sections && k in d.sections) off = !d.sections[k];
        if (off) s.setAttribute('data-off', '1'); else s.removeAttribute('data-off');
      });
      /* demo menu control */
      var menu = d.menu || ['all'], all = menu.indexOf('all') >= 0;
      var allow = function (p) { if (all || !p) return true; if (/^(privacy-policy|terms-and-conditions|cookie-policy|disclaimer|refund-and-return-policy|sitemap|404|home|admin)$/.test(p)) return true; return menu.indexOf(p) >= 0; };
      SITE.allowPage = allow;
      doc.querySelectorAll('[data-page]').forEach(function (el) { if (el === html) return; el.hidden = !allow(el.getAttribute('data-page')); });
      if (CFG.strictMenu && !all && !allow(SITE.page) && !EDIT) { location.replace(ROOT + 'index.html?c=' + encodeURIComponent(tid)); return; }
      /* title / meta with business name */
      var defCity = (CFG.business || {}).city || '';
      if (b.city && defCity && b.city !== defCity) {
        doc.title = doc.title.split(defCity).join(b.city);
        doc.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[name="twitter:title"]').forEach(function (m) { m.setAttribute('content', String(m.getAttribute('content') || '').split(defCity).join(b.city)); });
      }
      if (b.name && defName && b.name !== defName) {
        doc.title = doc.title.split(defName).join(b.name);
        doc.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[property="og:site_name"]').forEach(function (m) { m.setAttribute('content', String(m.getAttribute('content') || '').split(defName).join(b.name)); });
      }
      schema(b);
      carryTenant();
      html.classList.remove('t-wait');
      if (SITE.inactive) notice('This demo is currently paused. Please contact the site provider.');
      doc.dispatchEvent(new CustomEvent('site:applied', { detail: d }));
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', run, { once: true }); else run();
  }

  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }

  function setMedia(el, m) {
    if (!m) return;
    var tag = el.tagName;
    if (tag === 'PICTURE') {
      var img = el.querySelector('img');
      var srcM = el.querySelector('source[data-bp="m"]'), srcT = el.querySelector('source[data-bp="t"]');
      var main = m.d || m.src || m.t || m.m;
      Promise.all([mediaUrl(m.m || main), mediaUrl(m.t || main), mediaUrl(main)]).then(function (u) {
        if (srcM && u[0]) srcM.setAttribute('srcset', u[0]);
        if (srcT && u[1]) srcT.setAttribute('srcset', u[1]);
        if (img && u[2]) { img.setAttribute('src', u[2]); img.removeAttribute('srcset'); img.setAttribute('data-ov', '1'); }
      });
      if (m.alt && img) img.setAttribute('alt', m.alt);
    } else if (tag === 'IMG') {
      mediaUrl(m.src || m.d || m.t || m.m).then(function (u) { if (u) { el.setAttribute('src', u); el.removeAttribute('srcset'); el.setAttribute('data-ov', '1'); } });
      if (m.alt) el.setAttribute('alt', m.alt);
    } else if (tag === 'VIDEO') {
      el.setAttribute('data-ov', '1');
      Promise.all([mediaUrl(m.m || m.src || m.d), mediaUrl(m.d || m.src || m.m), mediaUrl(m.pm || m.poster || ''), mediaUrl(m.pd || m.poster || '')]).then(function (u) {
        if (u[0]) el.setAttribute('data-src-m', u[0]); if (u[1]) el.setAttribute('data-src-d', u[1]);
        if (u[2]) el.setAttribute('data-poster-m', u[2]); if (u[3]) el.setAttribute('data-poster-d', u[3]);
        doc.dispatchEvent(new CustomEvent('site:video', { detail: el }));
      });
    }
  }
  SITE.setMedia = setMedia;

  function schema(b) {
    var el = doc.getElementById('ld-business'); if (!el) return;
    var areas = String(b.areas || '').split(/[;|]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var data = {
      '@context': 'https://schema.org', '@type': ['LocalBusiness', 'ProfessionalService'], name: b.name, description: b.tagline,
      telephone: b.phone, email: b.email, url: CFG.siteUrl, image: CFG.siteUrl + 'assets/images/og-image.jpg', priceRange: '\u20b9\u20b9-\u20b9\u20b9\u20b9',
      address: { '@type': 'PostalAddress', streetAddress: b.address, addressLocality: b.city, addressRegion: b.state, postalCode: b.pincode, addressCountry: 'IN' },
      areaServed: areas.map(function (a) { return { '@type': 'City', name: a }; }),
      sameAs: [b.facebook, b.instagram, b.youtube, b.pinterest, b.linkedin].filter(function (u) { return /^https:\/\/[^/]+\/.+/.test(u || ''); }),
      openingHours: 'Mo-Sa 09:30-19:00'
    };
    el.textContent = JSON.stringify(data);
  }

  /* keep ?c= on every internal link so each customer's demo stays on their branding */
  function carryTenant() {
    if (!tid || tid === (CFG.defaultTenant || 'demo') && !qs.get('c')) return;
    doc.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (!h || /^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(h) || a.hasAttribute('data-no-carry')) return;
      try {
        var u = new URL(h, location.href);
        if (u.origin !== location.origin && location.protocol !== 'file:') return;
        u.searchParams.set('c', tid);
        if (PREVIEW && qs.get('preview') === '1') u.searchParams.set('preview', '1');
        if (EDIT) u.searchParams.set('edit', '1');
        a.setAttribute('href', h.split('?')[0].split('#')[0] + u.search + u.hash);
      } catch (e) {}
    });
  }

  function notice(msg) {
    var n = doc.createElement('div'); n.className = 'site-notice'; n.setAttribute('role', 'status'); n.textContent = msg;
    n.style.cssText = ''; doc.body.appendChild(n);
  }

  /* fail-safe: never leave text hidden */
  setTimeout(function () { html.classList.remove('t-wait'); }, 2500);

  /* load the in-page visual editor only for a signed-in admin */
  if (EDIT) doc.addEventListener('DOMContentLoaded', function () {
    var s = doc.createElement('script'); s.src = ROOT + 'assets/js/editor-frame.js'; s.defer = true; doc.body.appendChild(s);
    var l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = ROOT + 'assets/css/editor-frame.css'; doc.head.appendChild(l);
  });
})();
