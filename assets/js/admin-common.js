/* admin-common.js - shared by the dashboard and the visual editor.
   Auth (PBKDF2 against the customer sheet), drafts, per-section undo/redo, media checks, GitHub publishing. */
(function () {
  'use strict';
  var CFG = window.SITE_CONFIG;
  var ROOT = (document.currentScript.src || '').replace(/assets\/js\/admin-common\.js.*$/, '');
  var A = window.ADMIN = { root: ROOT, cfg: CFG };

  /* ---------- tiny DOM helper (never uses innerHTML with data) ---------- */
  A.h = function (tag, attrs) {
    var el = document.createElement(tag), i, c;
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'text') el.textContent = v; else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v; else el.setAttribute(k, v === true ? '' : v);
    });
    for (i = 2; i < arguments.length; i++) { c = arguments[i]; if (c == null) continue; if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
    return el;
  };
  A.toast = function (msg, bad) {
    var t = A.h('div', { class: 'toast' + (bad ? ' toast--bad' : ''), role: 'status', text: msg }); document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 3800);
  };

  /* ---------- data loading ---------- */
  A.loadRows = function () {
    return fetch(ROOT + 'data/tenants.csv', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('csv'); return r.text(); })
      .then(function (t) { return SITE.parseCSV(t); });
  };
  A.loadPages = function () { return fetch(ROOT + 'data/pages.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }); };
  A.loadPublished = function (tid) { return fetch(ROOT + 'data/tenants/' + tid + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); };

  /* ---------- auth ---------- */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  A.hash = function (tid, pw) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('tenant:' + tid), iterations: 120000 }, k, 256);
    }).then(hex);
  };
  function safeEq(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  A.login = function (tid, pw) {
    tid = SITE.S.id(tid);
    var lk = JSON.parse(localStorage.getItem('adm-lock') || '{"n":0,"t":0}');
    if (lk.n >= 5 && Date.now() - lk.t < 5 * 60 * 1000) return Promise.reject(new Error('Too many attempts. Try again in a few minutes.'));
    if (!tid) return Promise.reject(new Error('Enter a valid customer ID.'));
    return A.loadRows().then(function (rows) {
      var row = rows.filter(function (r) { return r.id === tid; })[0];
      return A.hash(tid, pw).then(function (h) {
        if (!row || !row.admin_pass_hash || !safeEq(h, row.admin_pass_hash.toLowerCase())) {
          lk = { n: (lk.n || 0) + 1, t: Date.now() }; localStorage.setItem('adm-lock', JSON.stringify(lk));
          throw new Error('Customer ID or password is incorrect.');
        }
        localStorage.removeItem('adm-lock');
        localStorage.setItem('adm', JSON.stringify({ t: tid, exp: Date.now() + 4 * 3600 * 1000 }));
        sessionStorage.setItem('tenant', tid);
        return row;
      });
    });
  };
  A.session = function () { try { var a = JSON.parse(localStorage.getItem('adm') || 'null'); return a && a.exp > Date.now() ? a : null; } catch (e) { return null; } };
  A.logout = function () { localStorage.removeItem('adm'); sessionStorage.removeItem('gh-token'); location.href = ROOT + 'admin/index.html'; };

  /* ---------- drafts ---------- */
  A.getDraft = function (tid) { try { return JSON.parse(localStorage.getItem('draft:' + tid) || '{}') || {}; } catch (e) { return {}; } };
  A.setDraft = function (tid, d) { d.updated = new Date().toISOString(); localStorage.setItem('draft:' + tid, JSON.stringify(d)); window.dispatchEvent(new CustomEvent('draft:changed')); };
  A.clearDraft = function (tid) { localStorage.removeItem('draft:' + tid); localStorage.removeItem('hist:' + tid); };

  /* ---------- per-section history: up to 3 undo and 3 redo steps for each section ---------- */
  var MAX = 3;
  A.sectionOf = function (key) { return String(key).split('.').slice(0, 2).join('.'); };
  function hist(tid) { try { return JSON.parse(localStorage.getItem('hist:' + tid) || '{}'); } catch (e) { return {}; } }
  function saveHist(tid, h) { localStorage.setItem('hist:' + tid, JSON.stringify(h)); }
  function snap(d, sec) {
    var s = { text: {}, links: {}, media: {}, sections: {} };
    ['text', 'links', 'media'].forEach(function (g) { Object.keys(d[g] || {}).forEach(function (k) { if (k === sec || k.indexOf(sec + '.') === 0) s[g][k] = d[g][k]; }); });
    if (d.sections && sec in d.sections) s.sections[sec] = d.sections[sec];
    return s;
  }
  function restore(d, sec, s) {
    ['text', 'links', 'media'].forEach(function (g) { d[g] = d[g] || {}; Object.keys(d[g]).forEach(function (k) { if (k === sec || k.indexOf(sec + '.') === 0) delete d[g][k]; }); Object.keys(s[g] || {}).forEach(function (k) { d[g][k] = s[g][k]; }); });
    d.sections = d.sections || {}; delete d.sections[sec]; if (s.sections && sec in s.sections) d.sections[sec] = s.sections[sec];
  }
  /* call BEFORE changing anything in a section */
  A.checkpoint = function (tid, sec) {
    var d = A.getDraft(tid), h = hist(tid); h[sec] = h[sec] || { past: [], future: [] };
    h[sec].past.push(snap(d, sec)); if (h[sec].past.length > MAX) h[sec].past.shift(); h[sec].future = []; saveHist(tid, h);
  };
  A.undo = function (tid, sec) {
    var d = A.getDraft(tid), h = hist(tid), x = h[sec]; if (!x || !x.past.length) return false;
    x.future.push(snap(d, sec)); if (x.future.length > MAX) x.future.shift(); restore(d, sec, x.past.pop()); saveHist(tid, h); A.setDraft(tid, d); return true;
  };
  A.redo = function (tid, sec) {
    var d = A.getDraft(tid), h = hist(tid), x = h[sec]; if (!x || !x.future.length) return false;
    x.past.push(snap(d, sec)); if (x.past.length > MAX) x.past.shift(); restore(d, sec, x.future.pop()); saveHist(tid, h); A.setDraft(tid, d); return true;
  };
  A.histCount = function (tid, sec) { var x = hist(tid)[sec]; return { u: x ? x.past.length : 0, r: x ? x.future.length : 0 }; };

  /* ---------- media rules: every slot type has fixed sizes per device ---------- */
  A.SLOTS = {
    picture: [{ bp: 'm', label: 'Mobile', w: 828, h: 1104 }, { bp: 't', label: 'Tablet', w: 1280, h: 960 }, { bp: 'd', label: 'Laptop / desktop', w: 1920, h: 1080 }],
    img: [{ bp: 'src', label: 'All devices', w: 800, h: 600 }],
    video: [{ bp: 'm', label: 'Mobile', w: 720, h: 1280 }, { bp: 'd', label: 'Laptop / desktop', w: 1280, h: 720 }]
  };
  A.LIMITS = { imageMB: 8, videoMB: 50, videoSeconds: 60 };
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  A.ratioText = function (w, h) { var g = gcd(w, h); return (w / g) + ':' + (h / g); };
  A.probe = function (file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      if (/^video\//.test(file.type)) {
        var v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = function () { res({ w: v.videoWidth, h: v.videoHeight, dur: v.duration, url: url, kind: 'video' }); };
        v.onerror = function () { rej(new Error('This video format cannot be read. Please use MP4 (H.264).')); }; v.src = url;
      } else if (/^image\/(jpeg|png|webp|avif)$/.test(file.type)) {
        var i = new Image(); i.onload = function () { res({ w: i.naturalWidth, h: i.naturalHeight, url: url, kind: 'image', img: i }); };
        i.onerror = function () { rej(new Error('This image cannot be read. Please use JPG, PNG or WebP.')); }; i.src = url;
      } else rej(new Error('Unsupported file type. Use JPG, PNG, WebP or MP4.'));
    });
  };
  /* returns null if OK, otherwise a message object with a fix */
  A.check = function (info, target, file) {
    var want = target.w / target.h, have = info.w / info.h, diff = Math.abs(have - want) / want, msgs = [];
    if (info.kind === 'image' && file.size > A.LIMITS.imageMB * 1048576) msgs.push('The file is ' + (file.size / 1048576).toFixed(1) + ' MB. Keep images under ' + A.LIMITS.imageMB + ' MB.');
    if (info.kind === 'video' && file.size > A.LIMITS.videoMB * 1048576) msgs.push('The video is ' + (file.size / 1048576).toFixed(1) + ' MB. Keep videos under ' + A.LIMITS.videoMB + ' MB.');
    if (info.kind === 'video' && info.dur > A.LIMITS.videoSeconds) msgs.push('The video is ' + Math.round(info.dur) + ' seconds long. Keep it under ' + A.LIMITS.videoSeconds + ' seconds.');
    if (diff > 0.03) msgs.push('Wrong shape: your file is ' + info.w + ' x ' + info.h + ' (' + A.ratioText(info.w, info.h) + '). The ' + target.label.toLowerCase() + ' version must be ' + target.w + ' x ' + target.h + ' (' + A.ratioText(target.w, target.h) + ').');
    if (diff > 0.03 && info.kind === 'image' && Math.min(info.w, info.h * want) < target.w * 0.8) msgs.push('Also too small: after cropping only ' + Math.round(Math.min(info.w, info.h * want)) + ' px of width remain, so it may look blurry on large screens. A larger original is better.');
    else if (info.w < target.w * 0.8) msgs.push('Too small: your file is ' + info.w + ' x ' + info.h + '. It should be at least ' + Math.round(target.w * 0.8) + ' px wide (ideal ' + target.w + ' x ' + target.h + ') or it will look blurry.');
    if (!msgs.length) return null;
    var fix = info.kind === 'image'
      ? ['Use "Crop and resize for me" below: it cuts the image to exactly ' + target.w + ' x ' + target.h + ' and you choose which part to keep.',
         'Or resize it yourself for free: Canva (Resize > Custom size ' + target.w + ' x ' + target.h + '), squoosh.app (Resize to ' + target.w + ' width, then crop), or Photopea (Image > Canvas size).']
      : ['Videos cannot be cropped in the browser. Export a ' + target.w + ' x ' + target.h + ' MP4 (H.264) version using a free tool:',
         'CapCut or Clipchamp: set the canvas to ' + A.ratioText(target.w, target.h) + ', fit the clip, export at ' + (target.w > target.h ? '720p' : '720 x 1280') + '.',
         'HandBrake: Dimensions > Cropping custom, set width ' + target.w + ' and height ' + target.h + ', Video > H.264, quality RF 26.'];
    return { problems: msgs, fix: fix };
  };
  /* crop an image to the target size. focus: 0 (top/left) .. 1 (bottom/right) */
  A.fit = function (img, target, focus) {
    var c = document.createElement('canvas'); c.width = target.w; c.height = target.h;
    var x = c.getContext('2d'), sw = img.naturalWidth, sh = img.naturalHeight, want = target.w / target.h, cw, ch, sx, sy;
    if (sw / sh > want) { ch = sh; cw = sh * want; sy = 0; sx = (sw - cw) * focus; } else { cw = sw; ch = sw / want; sx = 0; sy = (sh - ch) * focus; }
    x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, cw, ch, 0, 0, target.w, target.h);
    return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', 0.82); });
  };

  /* ---------- media library & quota ---------- */
  A.lib = function (tid) { try { return JSON.parse(localStorage.getItem('lib:' + tid) || '[]'); } catch (e) { return []; } };
  A.saveLib = function (tid, l) { localStorage.setItem('lib:' + tid, JSON.stringify(l)); };
  A.usage = function (tid, published) {
    var all = (published && published.media_index || []).concat(A.lib(tid));
    var u = { images: 0, videos: 0, bytes: 0 };
    all.forEach(function (m) { if (m.type === 'video') u.videos++; else u.images++; u.bytes += m.size || 0; });
    return u;
  };
  A.quota = function (row) {
    var q = CFG.quota;
    return { images: +(row && row.quota_images) || q.images, videos: +(row && row.quota_videos) || q.videos, storageMB: +(row && row.quota_storage_mb) || q.storageMB };
  };
  A.addMedia = function (tid, blob, meta, published, row) {
    var u = A.usage(tid, published), q = A.quota(row), isV = meta.type === 'video';
    if (isV && u.videos + 1 > q.videos) return Promise.reject(new Error('Video limit reached (' + q.videos + ' videos). Additional videos are billed separately. Please contact your website provider.'));
    if (!isV && u.images + 1 > q.images) return Promise.reject(new Error('Image limit reached (' + q.images + ' images). Additional images are billed separately. Please contact your website provider.'));
    if (u.bytes + blob.size > q.storageMB * 1048576) return Promise.reject(new Error('Storage limit reached (' + q.storageMB + ' MB). Extra storage is billed separately. Please contact your website provider.'));
    var id = tid + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    return SITE.IDB.put(id, { blob: blob, tid: tid }).then(function () {
      var l = A.lib(tid); l.push({ id: id, type: isV ? 'video' : 'image', size: blob.size, w: meta.w, h: meta.h, name: String(meta.name || '').slice(0, 80), mime: blob.type, added: Date.now() });
      A.saveLib(tid, l); return 'idb:' + id;
    });
  };

  /* ---------- publishing through the GitHub Contents API ---------- */
  function b64(buf) { var s = '', b = new Uint8Array(buf), i, ch = 0x8000; for (i = 0; i < b.length; i += ch) s += String.fromCharCode.apply(null, b.subarray(i, i + ch)); return btoa(s); }
  function ghReq(g, method, path, body) {
    return fetch('https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo) + '/contents/' + path.split('/').map(encodeURIComponent).join('/') + (method === 'GET' ? '?ref=' + encodeURIComponent(g.branch) : ''), {
      method: method, headers: { 'Authorization': 'Bearer ' + g.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: body ? JSON.stringify(body) : undefined, credentials: 'omit'
    }).then(function (r) { if (method === 'GET' && r.status === 404) return null; return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.message) || ('GitHub error ' + r.status)); return j; }); });
  }
  function putFile(g, path, base64, msg) {
    return ghReq(g, 'GET', path).then(function (cur) { return ghReq(g, 'PUT', path, { message: msg, content: base64, branch: g.branch, sha: cur && cur.sha || undefined }); });
  }
  A.publish = function (tid, g, onStep) {
    if (!/^[\w.-]{1,100}$/.test(g.owner || '') || !/^[\w.-]{1,100}$/.test(g.repo || '') || !g.token) return Promise.reject(new Error('Fill in the GitHub owner, repository and token.'));
    var draft = A.getDraft(tid), lib = A.lib(tid), refs = {};
    var json = JSON.stringify(draft); var used = (json.match(/idb:[a-z0-9-]+/gi) || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
    var chain = Promise.resolve(), uploaded = [];
    used.forEach(function (ref) {
      chain = chain.then(function () {
        var id = ref.slice(4), meta = lib.filter(function (m) { return m.id === id; })[0] || {};
        return SITE.IDB.get(id).then(function (rec) {
          if (!rec) throw new Error('A draft file is missing from this browser. Please upload it again.');
          var ext = /video/.test(rec.blob.type) ? 'mp4' : (/png/.test(rec.blob.type) ? 'png' : (/webp/.test(rec.blob.type) ? 'webp' : 'jpg'));
          var path = 'media/' + tid + '/' + id + '.' + ext;
          onStep && onStep('Uploading ' + path);
          return rec.blob.arrayBuffer().then(function (buf) { return putFile(g, path, b64(buf), 'Media for ' + tid); }).then(function () {
            refs[ref] = path; uploaded.push({ path: path, type: meta.type || 'image', size: rec.blob.size, w: meta.w, h: meta.h });
          });
        });
      });
    });
    return chain.then(function () { return A.loadPublished(tid); }).then(function (pub) {
      var d = JSON.parse(JSON.stringify(draft).replace(/idb:[a-z0-9-]+/gi, function (m) { return refs[m] || ''; }));
      delete d.updated;
      var next = SITE.deepMerge(pub && typeof pub === 'object' ? pub : {}, d);
      next.v = 1; next.published = new Date().toISOString();
      next.media_index = (pub && pub.media_index || []).concat(uploaded);
      onStep && onStep('Saving content');
      var txt = JSON.stringify(next, null, 1);
      return putFile(g, 'data/tenants/' + tid + '.json', btoa(unescape(encodeURIComponent(txt))), 'Publish content for ' + tid).then(function () {
        used.forEach(function (r) { SITE.IDB.del(r.slice(4)); });
        A.saveLib(tid, lib.filter(function (m) { return used.indexOf('idb:' + m.id) < 0; }));
        A.clearDraft(tid);
        return next;
      });
    });
  };
})();
