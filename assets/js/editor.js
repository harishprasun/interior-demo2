/* editor.js - Elementor-style visual editor shell (left panel + live page preview with device sizes) */
(function () {
  'use strict';
  var A = window.ADMIN, h = A.h, ROOT = A.root;
  var s = A.session(); if (!s) { location.href = ROOT + 'admin/index.html'; return; }
  var tid = s.t, pages = [], cur = { page: 'home', sections: [] }, sel = null;
  var frame = document.getElementById('frame'), stage = document.getElementById('stage');
  var pageSel = document.getElementById('page'), secBox = document.getElementById('sections'), insp = document.getElementById('inspector'), status = document.getElementById('status');

  function url(p) { return ROOT + (p === 'home' ? '' : p + '/') + 'index.html?c=' + encodeURIComponent(tid) + '&edit=1'; }
  function send(m) { frame.contentWindow && frame.contentWindow.postMessage(m, location.origin === 'null' ? '*' : location.origin); }
  function refresh() { send({ type: 'refresh', draft: A.getDraft(tid) }); renderSections(); }
  function saved(msg) { status.textContent = msg || ('Draft saved ' + new Date().toLocaleTimeString()); }

  /* ---------- device sizes ---------- */
  document.querySelectorAll('[data-dev]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-dev]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      stage.setAttribute('data-device', b.getAttribute('data-dev'));
    });
  });

  /* ---------- page list ---------- */
  A.loadPages().then(function (p) {
    pages = p;
    p.forEach(function (x) { pageSel.appendChild(h('option', { value: x.id, text: x.title })); });
    var want = decodeURIComponent((location.hash || '#home').slice(1)); if (!p.some(function (x) { return x.id === want; })) want = 'home';
    pageSel.value = want; open(want);
  });
  pageSel.addEventListener('change', function () { location.hash = pageSel.value; open(pageSel.value); });
  function open(p) { cur.page = p; sel = null; renderInspector(); frame.src = url(p); status.textContent = 'Loading page...'; }

  /* ---------- sections panel with per-section undo/redo ---------- */
  function renderSections() {
    secBox.textContent = '';
    cur.sections.forEach(function (sx) {
      var c = A.histCount(tid, sx.key);
      var eye = h('button', { type: 'button', class: 'eicon' + (sx.off ? ' is-off' : ''), 'aria-pressed': String(!sx.off), 'aria-label': (sx.off ? 'Show ' : 'Hide ') + sx.label, title: sx.off ? 'Hidden: click to show' : 'Visible: click to hide', text: sx.off ? 'Hidden' : 'Visible' });
      eye.addEventListener('click', function () { A.checkpoint(tid, sx.key); var d = A.getDraft(tid); d.sections = d.sections || {}; d.sections[sx.key] = !!sx.off; A.setDraft(tid, d); sx.off = !sx.off; saved(); refresh(); });
      var un = h('button', { type: 'button', class: 'abtn abtn--sm', disabled: !c.u, 'aria-label': 'Undo in ' + sx.label, title: 'Undo (' + c.u + ' left)', text: '\u21b6 ' + c.u });
      var re = h('button', { type: 'button', class: 'abtn abtn--sm', disabled: !c.r, 'aria-label': 'Redo in ' + sx.label, title: 'Redo (' + c.r + ' left)', text: '\u21b7 ' + c.r });
      un.addEventListener('click', function () { if (A.undo(tid, sx.key)) { saved('Undone in ' + sx.label); refresh(); reSelect(); } });
      re.addEventListener('click', function () { if (A.redo(tid, sx.key)) { saved('Redone in ' + sx.label); refresh(); reSelect(); } });
      var name = h('button', { type: 'button', class: 'secname', text: sx.label, onclick: function () { send({ type: 'scrollTo', key: sx.key }); } });
      secBox.appendChild(h('li', { class: 'secitem' + (sx.off ? ' is-off' : '') + (sel && sel.section === sx.key ? ' is-sel' : '') }, name, h('span', { class: 'secbtns' }, un, re, eye)));
    });
  }
  function reSelect() { if (sel && sel.kind === 'text') { var d = A.getDraft(tid); var v = d.text && d.text[sel.key]; if (v != null) sel.value = v; renderInspector(); } }

  /* ---------- inspector ---------- */
  var typing = {};
  function renderInspector() {
    insp.textContent = '';
    if (!sel) { insp.append(h('p', { class: 'muted', text: 'Click any text, image or video on the page to edit it. Hover a section to see its name. Use the list above to hide sections or undo changes (3 steps per section).' })); return; }
    var head = h('p', { class: 'small muted' }, 'Section: ', h('strong', { text: sel.section || '-' }));
    if (sel.kind === 'text') {
      var ta = h('textarea', { rows: 5, maxlength: 3000 }); ta.value = sel.value || '';
      ta.addEventListener('focus', function () { A.checkpoint(tid, A.sectionOf(sel.key)); });
      ta.addEventListener('input', function () { setText(sel.key, ta.value); send({ type: 'setText', key: sel.key, value: ta.value }); });
      var reset = h('button', { type: 'button', class: 'abtn abtn--sm abtn--ghost', text: 'Restore original text', onclick: function () { A.checkpoint(tid, A.sectionOf(sel.key)); var d = A.getDraft(tid); if (d.text) delete d.text[sel.key]; A.setDraft(tid, d); saved(); frame.contentWindow.location.reload(); } });
      insp.append(h('h3', { text: 'Text' }), head, h('label', { class: 'af' }, h('span', { text: 'Content' }), ta), reset);
      if (sel.linkKey) {
        var li = h('input', { type: 'text', value: sel.link || '' });
        var sv = h('button', { type: 'button', class: 'abtn abtn--sm', text: 'Save link', onclick: function () {
          var u = SITE.S.url(li.value.trim()); if (!u) { A.toast('Use a full https:// link, tel:, mailto: or a page path', true); return; }
          A.checkpoint(tid, A.sectionOf(sel.linkKey)); var d = A.getDraft(tid); d.links = d.links || {}; d.links[sel.linkKey] = u; A.setDraft(tid, d); saved(); refresh();
        } });
        insp.append(h('h3', { text: 'Button link' }), h('label', { class: 'af' }, h('span', { text: 'Link address' }), li), sv);
      }
    } else if (sel.kind === 'business') {
      insp.append(h('h3', { text: 'Business detail' }), h('p', { text: 'This value comes from your business details and appears on every page.' }), h('a', { class: 'abtn abtn--pri', href: ROOT + 'admin/index.html#business', text: 'Edit business details' }));
    } else {
      var slots = A.SLOTS[sel.kind];
      insp.append(h('h3', { text: sel.kind === 'video' ? 'Video' : 'Image' }), head);
      if (sel.src) insp.append(h('img', { class: 'cur', src: sel.src, alt: '' }));
      var alt = h('input', { type: 'text', value: sel.alt || '', maxlength: 200 });
      if (sel.kind !== 'video') insp.append(h('label', { class: 'af' }, h('span', { text: 'Description for screen readers and Google (alt text)' }), alt),
        h('button', { type: 'button', class: 'abtn abtn--sm', text: 'Save description', onclick: function () { setMedia(sel.key, { alt: alt.value.trim() }); } }));
      slots.forEach(function (slot) { insp.appendChild(slotRow(slot)); });
      insp.append(h('button', { type: 'button', class: 'abtn abtn--sm abtn--ghost', text: 'Restore original media', onclick: function () { A.checkpoint(tid, A.sectionOf(sel.key)); var d = A.getDraft(tid); if (d.media) delete d.media[sel.key]; A.setDraft(tid, d); saved(); frame.contentWindow.location.reload(); } }));
    }
  }
  function setText(key, value) {
    var d = A.getDraft(tid); d.text = d.text || {}; d.text[key] = SITE.S.text(value, 3000); A.setDraft(tid, d); saved();
  }
  function setMedia(key, patch) {
    A.checkpoint(tid, A.sectionOf(key)); var d = A.getDraft(tid); d.media = d.media || {}; d.media[key] = Object.assign({}, d.media[key] || {}, patch); A.setDraft(tid, d); saved(); refresh();
  }

  /* one upload row per device size, with size validation and an automatic fix */
  function slotRow(slot) {
    var box = h('div', { class: 'slot' }), msg = h('div', { class: 'slotmsg', 'aria-live': 'polite' });
    var input = h('input', { type: 'file', accept: sel.kind === 'video' ? 'video/mp4' : 'image/jpeg,image/png,image/webp' });
    var key = sel.key, bp = slot.bp;
    input.addEventListener('change', function () {
      var f = input.files[0]; if (!f) return; msg.textContent = 'Checking ' + f.name + '...';
      A.probe(f).then(function (info) {
        var bad = A.check(info, slot, f);
        if (!bad) return store(f, info);
        msg.textContent = '';
        msg.append(h('strong', { class: 'err', text: 'This file does not fit the ' + slot.label.toLowerCase() + ' slot.' }), h('ul', null, bad.problems.map(function (p) { return h('li', { text: p }); })),
          h('p', { class: 'small', text: 'How to fix it:' }), h('ol', null, bad.fix.map(function (p) { return h('li', { text: p }); })));
        if (info.kind === 'image') {
          var focus = h('select', null, h('option', { value: '0', text: 'Keep top / left' }), h('option', { value: '0.5', text: 'Keep centre', selected: true }), h('option', { value: '1', text: 'Keep bottom / right' }));
          var go = h('button', { type: 'button', class: 'abtn abtn--sm abtn--pri', text: 'Crop and resize for me', onclick: function () {
            A.fit(info.img, slot, +focus.value).then(function (blob) { store(blob, { w: slot.w, h: slot.h, kind: 'image' }, f.name); });
          } });
          msg.append(h('div', { class: 'fixrow' }, focus, go));
        }
      }).catch(function (e) { msg.textContent = e.message; });
    });
    function store(blob, info, name) {
      A.addMedia(tid, blob, { type: info.kind === 'video' ? 'video' : 'image', w: info.w, h: info.h, name: name || (blob.name || 'upload') }, null, null).then(function (ref) {
        var patch = {}; patch[bp] = ref; setMedia(key, patch); msg.textContent = 'Added. ' + info.w + ' x ' + info.h + ' is a perfect fit.';
      }).catch(function (e) { msg.textContent = e.message; });
    }
    box.append(h('div', { class: 'slothead' }, h('strong', { text: slot.label }), h('span', { class: 'small muted', text: slot.w + ' x ' + slot.h + ' (' + A.ratioText(slot.w, slot.h) + ')' })), input, msg);
    return box;
  }

  /* ---------- messages from the page ---------- */
  window.addEventListener('message', function (e) {
    if (e.source !== frame.contentWindow || (location.origin !== 'null' && e.origin !== location.origin)) return;
    var m = e.data || {};
    if (m.type === 'ready') { cur.sections = m.sections || []; renderSections(); status.textContent = 'Editing: ' + (m.title || cur.page); }
    if (m.type === 'sections') { cur.sections = m.sections || []; renderSections(); }
    if (m.type === 'select') { sel = m; renderInspector(); renderSections(); }
    if (m.type === 'begin') { if (!typing[m.key]) { A.checkpoint(tid, A.sectionOf(m.key)); typing[m.key] = true; setTimeout(function () { typing[m.key] = false; renderSections(); }, 4000); renderSections(); } }
    if (m.type === 'text') { setText(m.key, m.value); var ta = insp.querySelector('textarea'); if (ta && sel && sel.key === m.key && document.activeElement !== ta) ta.value = m.value; }
    if (m.type === 'notice') A.toast(m.text);
  });
  document.getElementById('logout').addEventListener('click', A.logout);
  renderInspector();
})();
