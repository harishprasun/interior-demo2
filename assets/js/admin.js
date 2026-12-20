/* admin.js - customer dashboard */
(function () {
  'use strict';
  var A = window.ADMIN, h = A.h, CFG = window.SITE_CONFIG, ROOT = A.root;
  var app = document.getElementById('app');
  var state = { tid: null, row: null, pages: [], pub: {} };

  function field(label, input, help) { var id = 'f' + Math.random().toString(36).slice(2, 8); input.id = id; return h('div', { class: 'af' }, h('label', { for: id, text: label }), input, help ? h('small', { text: help }) : null); }
  function site(path, extra) { return ROOT + (path === 'home' ? '' : path + '/') + 'index.html?c=' + encodeURIComponent(state.tid) + (extra || ''); }

  /* ---------------- login ---------------- */
  function loginView() {
    app.textContent = '';
    var id = h('input', { autocomplete: 'username', required: true, maxlength: 40, value: sessionStorage.getItem('tenant') || '' });
    var pw = h('input', { type: 'password', autocomplete: 'current-password', required: true, maxlength: 100 });
    var msg = h('p', { class: 'err', role: 'alert' });
    var form = h('form', { class: 'login card' },
      h('div', { class: 'login__mark', 'aria-hidden': 'true' }), h('h1', { text: 'Website admin' }), h('p', { class: 'muted', text: 'Sign in with the customer ID and password from your website provider.' }),
      field('Customer ID', id), field('Password', pw), msg, h('button', { class: 'abtn abtn--pri', type: 'submit', text: 'Sign in' }),
      h('p', { class: 'muted small', text: 'Demo login: customer ID demo, password Demo@2026' }));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = 'Checking...';
      A.login(id.value.trim().toLowerCase(), pw.value).then(function () { pw.value = ''; boot(); }).catch(function (er) { msg.textContent = er.message; });
    });
    app.appendChild(h('main', { class: 'login-wrap' }, form));
  }

  /* ---------------- shell ---------------- */
  var TABS = [['overview', 'Overview'], ['business', 'Business details'], ['sections', 'Show / hide sections'], ['pages', 'Pages and editor'], ['theme', 'Colours and fonts'], ['media', 'Media library'], ['publish', 'Save and publish'], ['owner', 'Owner tools']];
  function shell(active) {
    app.textContent = '';
    var nav = h('nav', { class: 'side', 'aria-label': 'Admin sections' }, h('div', { class: 'side__brand' }, h('strong', { text: (state.row && state.row.business_name) || state.tid }), h('span', { text: 'Customer: ' + state.tid })),
      h('ul', null, TABS.map(function (t) { return h('li', null, h('a', { href: '#' + t[0], 'aria-current': t[0] === active ? 'page' : null, text: t[1] })); })),
      h('div', { class: 'side__foot' }, h('a', { class: 'abtn', href: site('home', '&preview=1'), target: '_blank', rel: 'noopener', text: 'Preview draft' }), h('button', { class: 'abtn abtn--ghost', type: 'button', onclick: A.logout, text: 'Sign out' })));
    var main = h('main', { class: 'panel', id: 'panel' });
    var d = A.getDraft(state.tid);
    var bar = h('div', { class: 'draftbar' }, h('span', { text: d.updated ? 'Unpublished changes saved in this browser (' + new Date(d.updated).toLocaleString() + ')' : 'No unpublished changes' }),
      d.updated ? h('a', { class: 'abtn abtn--pri', href: '#publish', text: 'Publish now' }) : null);
    app.appendChild(h('div', { class: 'admin' }, nav, h('div', { class: 'admin__main' }, bar, main)));
    return main;
  }
  function route() {
    var tab = (location.hash || '#overview').slice(1); if (!TABS.some(function (t) { return t[0] === tab; })) tab = 'overview';
    var main = shell(tab); ({ overview: overview, business: business, sections: sections, pages: pagesTab, theme: theme, media: media, publish: publish, owner: owner })[tab](main);
    main.focus && main.setAttribute('tabindex', '-1');
  }

  function meter(label, used, max, unit) {
    var pct = Math.min(100, Math.round(used / max * 100));
    return h('div', { class: 'meter' + (pct >= 90 ? ' meter--warn' : '') }, h('div', { class: 'meter__top' }, h('strong', { text: label }), h('span', { text: used + ' / ' + max + (unit || '') })),
      (function () { var bar = h('i'); bar.style.width = pct + '%'; return h('div', { class: 'meter__bar', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': used }, bar); })());
  }
  function overview(m) {
    var u = A.usage(state.tid, state.pub), q = A.quota(state.row);
    m.append(h('h1', { text: 'Welcome' }), h('p', { class: 'muted', text: 'Edit your website, check your media allowance and publish changes.' }),
      h('div', { class: 'grid2' },
        h('div', { class: 'card' }, h('h2', { text: 'Edit visually' }), h('p', { text: 'Open any page, click text to change it, click images to replace them, and hide sections. Works on phone, tablet and desktop previews.' }),
          h('a', { class: 'abtn abtn--pri', href: ROOT + 'admin/editor.html#home', text: 'Open visual editor' })),
        h('div', { class: 'card' }, h('h2', { text: 'Your live website' }), h('p', { class: 'mono', text: location.origin + ROOT.replace(location.origin, '') + '?c=' + state.tid }),
          h('a', { class: 'abtn', href: site('home'), target: '_blank', rel: 'noopener', text: 'Open live site' }))),
      h('div', { class: 'card' }, h('h2', { text: 'Media allowance' }), meter('Images', u.images, q.images), meter('Videos', u.videos, q.videos), meter('Storage', Math.round(u.bytes / 1048576), q.storageMB, ' MB'),
        h('p', { class: 'muted small', text: 'Your plan includes ' + q.images + ' images, ' + q.videos + ' videos and ' + q.storageMB + ' MB. Extra media is billed separately.' })));
  }

  /* ---------------- business ---------------- */
  var BIZ = [['name', 'Business name'], ['tagline', 'Tagline'], ['owner', 'Owner name'], ['phone', 'Phone number', 'tel'], ['whatsapp', 'WhatsApp number with country code (digits only, e.g. 919876543210)', 'tel'],
    ['email', 'Email', 'email'], ['address', 'Street address'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['areas', 'Areas served (separate with ;)'], ['mapQuery', 'Google Maps search text for your studio'],
    ['hours', 'Opening hours'], ['facebook', 'Facebook page URL', 'url'], ['instagram', 'Instagram URL', 'url'], ['youtube', 'YouTube URL', 'url'], ['pinterest', 'Pinterest URL', 'url'], ['linkedin', 'LinkedIn URL', 'url'],
    ['whatsappMessage', 'Default WhatsApp message'], ['showreelYoutube', 'Showreel YouTube video link (optional)', 'url'], ['photographer', 'Photography credit']];
  function business(m) {
    var cur = SITE.data ? SITE.data.business : CFG.business, d = A.getDraft(state.tid), vals = Object.assign({}, cur, d.business || {});
    var inputs = {};
    var form = h('form', { class: 'card form2' }, BIZ.map(function (b) { var i = h('input', { type: b[2] || 'text', value: vals[b[0]] || '', maxlength: 300 }); inputs[b[0]] = i; return field(b[1], i); }),
      h('div', { class: 'actions' }, h('button', { class: 'abtn abtn--pri', type: 'submit', text: 'Save to draft' })));
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var dd = A.getDraft(state.tid); dd.business = dd.business || {}; var bad = [];
      Object.keys(inputs).forEach(function (k) {
        var v = inputs[k].value.trim();
        if (inputs[k].type === 'url' && v && !/^https:\/\/[^\s"'<>]+$/.test(v)) { bad.push(k); return; }
        if (k === 'whatsapp' && v && !/^\d{10,15}$/.test(v.replace(/\D/g, ''))) { bad.push(k); return; }
        if (k === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { bad.push(k); return; }
        dd.business[k] = SITE.S.text(v, 300);
      });
      if (bad.length) { A.toast('Please check: ' + bad.join(', ') + '. Links must start with https://', true); return; }
      A.setDraft(state.tid, dd); A.toast('Saved to draft. Publish to make it live.'); route();
    });
    m.append(h('h1', { text: 'Business details' }), h('p', { class: 'muted', text: 'These details appear in the header, footer, contact page, map, WhatsApp and call buttons across the whole site.' }), form);
  }

  /* ---------------- sections ---------------- */
  function sections(m) {
    var sel = h('select', null, state.pages.map(function (p) { return h('option', { value: p.id, text: p.title }); }));
    var list = h('div', { class: 'seclist' });
    function render() {
      list.textContent = ''; var p = state.pages.filter(function (x) { return x.id === sel.value; })[0]; if (!p) return;
      var d = A.getDraft(state.tid), hiddenCsv = (state.row && state.row.hidden_sections || '').split(/[;|]/).map(function (s) { return s.trim(); });
      p.sections.forEach(function (s) {
        var on = !(d.sections && s.key in d.sections ? !d.sections[s.key] : (state.pub.sections && s.key in state.pub.sections ? !state.pub.sections[s.key] : hiddenCsv.indexOf(s.key) >= 0));
        var cb = h('input', { type: 'checkbox', role: 'switch' }); cb.checked = on;
        cb.addEventListener('change', function () { A.checkpoint(state.tid, s.key); var dd = A.getDraft(state.tid); dd.sections = dd.sections || {}; dd.sections[s.key] = cb.checked; A.setDraft(state.tid, dd); A.toast((cb.checked ? 'Showing ' : 'Hiding ') + s.label); });
        var c = A.histCount(state.tid, s.key);
        list.appendChild(h('div', { class: 'secrow' }, h('label', { class: 'switch' }, cb, h('span', { text: s.label })), h('code', { text: s.key }),
          h('span', { class: 'hist' }, h('button', { type: 'button', class: 'abtn abtn--sm', disabled: !c.u, 'aria-label': 'Undo ' + s.label, text: 'Undo (' + c.u + ')', onclick: function () { A.undo(state.tid, s.key); render(); } }),
            h('button', { type: 'button', class: 'abtn abtn--sm', disabled: !c.r, 'aria-label': 'Redo ' + s.label, text: 'Redo (' + c.r + ')', onclick: function () { A.redo(state.tid, s.key); render(); } }))));
      });
    }
    sel.addEventListener('change', render);
    m.append(h('h1', { text: 'Show or hide sections' }), h('p', { class: 'muted', text: 'Turn sections on or off for each page. Each section keeps its own undo and redo history (up to 3 steps).' }), h('div', { class: 'card' }, field('Page', sel), list));
    render();
  }

  /* ---------------- pages ---------------- */
  function pagesTab(m) {
    var allow = SITE.allowPage || function () { return true; };
    var rows = state.pages.map(function (p) {
      return h('tr', null, h('td', null, h('strong', { text: p.title }), h('br'), h('code', { text: p.id })), h('td', { text: allow(p.id) ? 'In menu' : 'Hidden for this demo' }),
        h('td', { class: 'tact' }, h('a', { class: 'abtn abtn--sm abtn--pri', href: ROOT + 'admin/editor.html#' + p.id, text: 'Edit' }), h('a', { class: 'abtn abtn--sm', href: site(p.id, '&preview=1'), target: '_blank', rel: 'noopener', text: 'View' })));
    });
    m.append(h('h1', { text: 'Pages' }), h('p', { class: 'muted', text: state.pages.length + ' pages. Click Edit to change text, links, images and videos on any page.' }),
      h('div', { class: 'card tablewrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', { text: 'Page' }), h('th', { text: 'Menu' }), h('th', { text: '' }))), h('tbody', null, rows))));
  }

  /* ---------------- theme ---------------- */
  var PRESETS = [['Heritage green', { ink: '#14211f', paper: '#f6f1e7', brass: '#b0844b', clay: '#9b4a32', text: '#1c2422', muted: '#58625f' }],
    ['Midnight plum', { ink: '#1f1b2e', paper: '#f7f3ee', brass: '#a8875a', clay: '#6d3b47', text: '#211d2b', muted: '#5f5a68' }],
    ['Terracotta sun', { ink: '#2b211c', paper: '#faf4ec', brass: '#c07a3a', clay: '#3f6b5a', text: '#2a221d', muted: '#6a5f57' }],
    ['Coastal blue', { ink: '#13293d', paper: '#f4f6f6', brass: '#c9a227', clay: '#1b6f8a', text: '#142430', muted: '#566672' }],
    ['Monochrome', { ink: '#111111', paper: '#f5f5f2', brass: '#8a8a7a', clay: '#444444', text: '#151515', muted: '#5c5c5c' }]];
  function theme(m) {
    var base = SITE.data ? SITE.data.theme : CFG.theme, d = A.getDraft(state.tid), t = Object.assign({}, base, d.theme || {});
    var names = { ink: 'Dark (header, bands)', paper: 'Background', brass: 'Accent / patterns', clay: 'Second accent', text: 'Body text', muted: 'Muted text' }, inputs = {};
    var preview = h('div', { class: 'tprev' }, h('div', { class: 'tprev__hdr' }, h('span', { text: 'Your Brand' }), h('span', { class: 'tprev__btn', text: 'Book a visit' })), h('div', { class: 'tprev__body' }, h('h3', { text: 'Interiors that feel like home' }), h('p', { text: 'Body text sample for readability.' }), h('span', { class: 'tprev__acc', text: 'Accent' })));
    function paint() { Object.keys(inputs).forEach(function (k) { preview.style.setProperty('--' + k, inputs[k].value); }); var f = CFG.fonts[fsel.value]; preview.style.setProperty('--fh', f.head); preview.style.setProperty('--fb', f.body); SITE.applyTheme({ fontPair: fsel.value }); }
    var colors = h('div', { class: 'colors' }, Object.keys(names).map(function (k) { var i = h('input', { type: 'color', value: t[k] || '#000000' }); inputs[k] = i; i.addEventListener('input', paint); return field(names[k], i); }));
    var fsel = h('select', null, Object.keys(CFG.fonts).map(function (k) { var o = h('option', { value: k, text: CFG.fonts[k].label }); if (k === t.fontPair) o.selected = true; return o; }));
    fsel.addEventListener('change', paint);
    var pre = h('div', { class: 'presets' }, PRESETS.map(function (p) { return h('button', { type: 'button', class: 'abtn abtn--sm', text: p[0], onclick: function () { Object.keys(p[1]).forEach(function (k) { inputs[k].value = p[1][k]; }); paint(); } }); }));
    var save = h('button', { class: 'abtn abtn--pri', type: 'button', text: 'Save theme to draft', onclick: function () {
      var dd = A.getDraft(state.tid); dd.theme = {}; Object.keys(inputs).forEach(function (k) { dd.theme[k] = inputs[k].value; }); dd.theme.fontPair = fsel.value; A.setDraft(state.tid, dd); A.toast('Theme saved to draft. Preview or publish to see it on the site.');
    } });
    var reset = h('button', { class: 'abtn abtn--ghost', type: 'button', text: 'Reset to default', onclick: function () { var dd = A.getDraft(state.tid); delete dd.theme; A.setDraft(state.tid, dd); route(); } });
    m.append(h('h1', { text: 'Colours and fonts' }), h('div', { class: 'grid2' }, h('div', { class: 'card' }, h('h2', { text: 'Presets' }), pre, colors, field('Font pair', fsel), h('div', { class: 'actions' }, save, reset)), h('div', { class: 'card' }, h('h2', { text: 'Preview' }), preview)));
    paint();
  }

  /* ---------------- media ---------------- */
  function media(m) {
    var u = A.usage(state.tid, state.pub), q = A.quota(state.row), lib = A.lib(state.tid);
    var input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,video/mp4', multiple: true });
    var out = h('div', { class: 'mlist' });
    input.addEventListener('change', function () {
      Array.prototype.forEach.call(input.files, function (f) {
        A.probe(f).then(function (info) {
          return A.addMedia(state.tid, f, { type: info.kind, w: info.w, h: info.h, name: f.name }, state.pub, state.row).then(function () { A.toast('Added ' + f.name + ' (' + info.w + ' x ' + info.h + ')'); route(); });
        }).catch(function (e) { A.toast(e.message, true); });
      });
    });
    lib.forEach(function (it) {
      var box = h('div', { class: 'mitem' });
      SITE.mediaUrl('idb:' + it.id).then(function (url) { box.prepend(it.type === 'video' ? h('video', { src: url, muted: true, playsinline: true }) : h('img', { src: url, alt: it.name })); });
      box.append(h('div', { class: 'small' }, h('strong', { text: it.name || it.id }), h('br'), (it.w + ' x ' + it.h + ' (' + A.ratioText(it.w, it.h) + '), ' + (it.size / 1048576).toFixed(2) + ' MB')),
        h('button', { type: 'button', class: 'abtn abtn--sm abtn--ghost', text: 'Delete', onclick: function () { SITE.IDB.del(it.id); A.saveLib(state.tid, A.lib(state.tid).filter(function (x) { return x.id !== it.id; })); route(); } }));
      out.appendChild(box);
    });
    var sizes = h('table', { class: 'tbl' }, h('thead', null, h('tr', null, h('th', { text: 'Slot' }), h('th', { text: 'Mobile' }), h('th', { text: 'Tablet' }), h('th', { text: 'Laptop / desktop' }))),
      h('tbody', null, h('tr', null, h('td', { text: 'Banners and hero images' }), h('td', { text: '828 x 1104 (3:4)' }), h('td', { text: '1280 x 960 (4:3)' }), h('td', { text: '1920 x 1080 (16:9)' })),
        h('tr', null, h('td', { text: 'Gallery and card images' }), h('td', { text: '800 x 600 (4:3)' }), h('td', { text: 'same' }), h('td', { text: 'same' })),
        h('tr', null, h('td', { text: 'Showreel video (MP4)' }), h('td', { text: '720 x 1280 (9:16)' }), h('td', { text: 'uses desktop' }), h('td', { text: '1280 x 720 (16:9)' }))));
    m.append(h('h1', { text: 'Media library' }), h('div', { class: 'card' }, meter('Images', u.images, q.images), meter('Videos', u.videos, q.videos), meter('Storage', Math.round(u.bytes / 1048576), q.storageMB, ' MB')),
      h('div', { class: 'card' }, h('h2', { text: 'Required sizes' }), h('p', { class: 'muted', text: 'Each banner has separate files for mobile, tablet and desktop so it looks right on every screen. If a file has the wrong size, the editor tells you and offers to crop it.' }), h('div', { class: 'tablewrap' }, sizes)),
      h('div', { class: 'card' }, h('h2', { text: 'Upload' }), field('Add images or videos', input, 'JPG, PNG, WebP up to ' + A.LIMITS.imageMB + ' MB. MP4 up to ' + A.LIMITS.videoMB + ' MB and ' + A.LIMITS.videoSeconds + ' seconds. Files stay in this browser until you publish.'), out));
  }

  /* ---------------- publish ---------------- */
  function publish(m) {
    var g = Object.assign({}, CFG.github), saved = {}; try { saved = JSON.parse(localStorage.getItem('gh-cfg') || '{}'); } catch (e) {}
    var owner = h('input', { value: saved.owner || g.owner || '', placeholder: 'your-github-username' }), repo = h('input', { value: saved.repo || g.repo || '', placeholder: 'repository-name' }),
      branch = h('input', { value: saved.branch || g.branch || 'main' }), token = h('input', { type: 'password', autocomplete: 'off', value: sessionStorage.getItem('gh-token') || '', placeholder: 'github_pat_...' });
    var remember = h('input', { type: 'checkbox' }); var log = h('ol', { class: 'log', 'aria-live': 'polite' });
    var btn = h('button', { class: 'abtn abtn--pri', type: 'button', text: 'Publish to live website' });
    btn.addEventListener('click', function () {
      localStorage.setItem('gh-cfg', JSON.stringify({ owner: owner.value.trim(), repo: repo.value.trim(), branch: branch.value.trim() }));
      if (remember.checked) sessionStorage.setItem('gh-token', token.value); else sessionStorage.removeItem('gh-token');
      btn.disabled = true; log.textContent = '';
      A.publish(state.tid, { owner: owner.value.trim(), repo: repo.value.trim(), branch: branch.value.trim() || 'main', token: token.value.trim() }, function (s) { log.appendChild(h('li', { text: s })); })
        .then(function () { log.appendChild(h('li', { text: 'Published. GitHub Pages updates the live site in about one minute.' })); A.toast('Published'); state.pub = {}; A.loadPublished(state.tid).then(function (p) { state.pub = p; }); })
        .catch(function (e) { log.appendChild(h('li', { class: 'err', text: e.message })); A.toast(e.message, true); })
        .then(function () { btn.disabled = false; });
    });
    var file = h('input', { type: 'file', accept: 'application/json' });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f || f.size > 2e6) return; f.text().then(function (t) { var j = JSON.parse(t); A.setDraft(state.tid, SITE.sanitizeOverrides(j)); A.toast('Draft imported'); route(); }).catch(function () { A.toast('Not a valid draft file', true); });
    });
    var dl = h('button', { class: 'abtn', type: 'button', text: 'Download draft file', onclick: function () {
      var b = new Blob([JSON.stringify(A.getDraft(state.tid), null, 1)], { type: 'application/json' }); var a = h('a', { href: URL.createObjectURL(b), download: state.tid + '-draft.json' }); document.body.appendChild(a); a.click(); a.remove();
    } });
    var discard = h('button', { class: 'abtn abtn--ghost', type: 'button', text: 'Discard all unpublished changes', onclick: function () { if (window.confirm('Discard all unpublished changes?')) { A.clearDraft(state.tid); route(); } } });
    m.append(h('h1', { text: 'Save and publish' }),
      h('div', { class: 'card' }, h('h2', { text: 'Publish' }), h('p', { class: 'muted', text: 'Publishing uploads your new images and videos and your content to the website repository on GitHub. You need a fine-grained GitHub token with "Contents: read and write" access to this repository only. Your provider can give you one. The token is never saved in the website files.' }),
        h('div', { class: 'form2' }, field('GitHub owner', owner), field('Repository', repo), field('Branch', branch), field('Access token', token)),
        h('label', { class: 'switch' }, remember, h('span', { text: 'Remember the token until I close this tab' })), h('div', { class: 'actions' }, btn), log),
      h('div', { class: 'card' }, h('h2', { text: 'No GitHub access?' }), h('p', { class: 'muted', text: 'Download your draft and send it to your website provider, who can publish it for you. You can also import a draft file here.' }),
        h('div', { class: 'actions' }, dl, discard), field('Import a draft file', file)));
  }

  /* ---------------- owner tools ---------------- */
  function owner(m) {
    var tid = h('input', { placeholder: 'customer-id' }), pw = h('input', { type: 'password', autocomplete: 'new-password' }), out = h('output', { class: 'mono' });
    var gen = h('button', { class: 'abtn', type: 'button', text: 'Generate hash', onclick: function () {
      var t = SITE.S.id(tid.value); if (!t || pw.value.length < 8) { A.toast('Enter a valid ID and a password of at least 8 characters', true); return; }
      A.hash(t, pw.value).then(function (x) { out.textContent = x; });
    } });
    var boxes = h('div', { class: 'menupick' }, state.pages.map(function (p) { var cb = h('input', { type: 'checkbox', value: p.id }); return h('label', { class: 'switch' }, cb, h('span', { text: p.title })); }));
    var menuOut = h('output', { class: 'mono' });
    var mk = h('button', { class: 'abtn', type: 'button', text: 'Build menu_pages value', onclick: function () {
      var v = Array.prototype.filter.call(boxes.querySelectorAll('input'), function (c) { return c.checked; }).map(function (c) { return c.value; });
      menuOut.textContent = v.length ? v.join(';') : 'all';
    } });
    var xl = h('input', { type: 'file', accept: '.xlsx' }), xlOut = h('p', { class: 'muted small' });
    xl.addEventListener('change', function () {
      var f = xl.files[0]; if (!f) return;
      window.XLSXLite.toCSV(f).then(function (csv) {
        var rows = SITE.parseCSV(csv); xlOut.textContent = 'Read ' + rows.length + ' customers. Download tenants.csv and replace data/tenants.csv in your repository.';
        var a = h('a', { class: 'abtn abtn--pri', href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'tenants.csv', text: 'Download tenants.csv' }); xlOut.appendChild(h('br')); xlOut.appendChild(a);
      }).catch(function (e) { xlOut.textContent = 'Could not read this file: ' + e.message; });
    });
    m.append(h('h1', { text: 'Owner tools' }), h('p', { class: 'muted', text: 'For the website provider. Customers do not need these.' }),
      h('div', { class: 'card' }, h('h2', { text: 'Import the customer Excel sheet' }), h('p', { class: 'muted', text: 'Converts data/tenants.xlsx into the tenants.csv file the website reads.' }), field('Excel file (.xlsx)', xl), xlOut),
      h('div', { class: 'card' }, h('h2', { text: 'Password hash for a customer' }), h('div', { class: 'form2' }, field('Customer ID', tid), field('New password', pw)), h('div', { class: 'actions' }, gen), out,
        h('p', { class: 'muted small', text: 'Paste the hash into the admin_pass_hash column. Never store plain passwords in the sheet.' })),
      h('div', { class: 'card' }, h('h2', { text: 'Demo menu builder' }), h('p', { class: 'muted', text: 'Tick the pages a customer should see. Copy the result into the menu_pages column. Legal pages and the sitemap are always available.' }), boxes, h('div', { class: 'actions' }, mk), menuOut));
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var s = A.session(); if (!s) { loginView(); return; }
    state.tid = s.t;
    Promise.all([A.loadRows(), A.loadPages(), A.loadPublished(s.t), SITE.ready]).then(function (r) {
      state.row = r[0].filter(function (x) { return x.id === s.t; })[0] || null; state.pages = r[1]; state.pub = r[2] || {};
      route();
    }).catch(function () { app.textContent = 'Could not load site data. Open the admin through a web server (GitHub Pages or a local server), not by double-clicking the file.'; });
  }
  window.addEventListener('hashchange', function () { if (A.session()) route(); });
  window.addEventListener('draft:changed', function () { var b = document.querySelector('.draftbar span'); if (b) b.textContent = 'Unpublished changes saved in this browser'; });
  boot();
})();
