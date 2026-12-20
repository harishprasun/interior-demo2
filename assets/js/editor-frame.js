/* editor-frame.js - runs inside the page shown in the visual editor (only for a signed-in admin). */
(function () {
  'use strict';
  if (window.parent === window) return;
  var doc = document, html = doc.documentElement, ORIGIN = location.origin;
  html.classList.add('ed');
  function post(m) { window.parent.postMessage(m, ORIGIN === 'null' ? '*' : ORIGIN); }
  function secOf(el) { var s = el.closest('[data-s]'); return s ? s.getAttribute('data-s') : ''; }
  function sections() { return Array.prototype.map.call(doc.querySelectorAll('[data-s]'), function (s) { return { key: s.getAttribute('data-s'), label: s.getAttribute('data-label') || s.getAttribute('data-s'), off: s.getAttribute('data-off') === '1' }; }); }

  var editing = null;
  function stopEdit() { if (!editing) return; editing.removeAttribute('contenteditable'); editing.classList.remove('ed-on'); editing = null; }
  function startEdit(el) {
    stopEdit(); editing = el; el.classList.add('ed-on');
    try { el.setAttribute('contenteditable', 'plaintext-only'); if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true'); } catch (e) { el.setAttribute('contenteditable', 'true'); }
    el.focus();
    post({ type: 'select', kind: 'text', key: el.getAttribute('data-e'), value: el.innerText, link: el.getAttribute('data-el') ? el.getAttribute('href') : null, linkKey: el.getAttribute('data-el'), section: secOf(el) });
    post({ type: 'begin', section: secOf(el), key: el.getAttribute('data-e') });
  }
  doc.addEventListener('input', function (e) {
    var el = e.target.closest && e.target.closest('[data-e]'); if (!el || el !== editing) return;
    if (el.children.length) { var t = el.innerText; el.textContent = t; } /* never keep pasted markup */
    post({ type: 'text', key: el.getAttribute('data-e'), value: el.innerText.slice(0, 3000), section: secOf(el) });
  });
  doc.addEventListener('paste', function (e) { if (!editing) return; e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); doc.execCommand('insertText', false, t.slice(0, 3000)); });
  doc.addEventListener('keydown', function (e) { if (editing && e.key === 'Escape') { editing.blur(); stopEdit(); } if (editing && e.key === 'Enter' && !/^(P|DIV)$/.test(editing.tagName)) e.preventDefault(); });

  doc.addEventListener('click', function (e) {
    var t = e.target;
    var tileBtn = t.closest('.tile button');
    var m = tileBtn ? tileBtn.parentNode.querySelector('[data-m]') : t.closest('[data-m]');
    if (!m && t.classList && t.classList.contains('ph')) m = t.querySelector('[data-m]');
    if (!m && !t.closest('[data-e],a,button') && t.closest('.hero,.banner,.reel')) m = t.closest('.hero,.banner,.reel').querySelector('[data-m]');
    var blk = t.closest('h1,h2,h3,h4,p,li,summary');
    var ed = t.closest('[data-e]') || (blk && blk.querySelector('[data-e]'));
    var biz = t.closest('[data-b],[data-href]');
    var link = t.closest('a[href]');
    if (ed) { e.preventDefault(); e.stopPropagation(); if (editing !== ed) startEdit(ed); return; }
    if (m) {
      e.preventDefault(); e.stopPropagation(); stopEdit();
      var kind = m.tagName === 'PICTURE' ? 'picture' : (m.tagName === 'VIDEO' ? 'video' : 'img');
      var im = m.tagName === 'PICTURE' ? m.querySelector('img') : m;
      post({ type: 'select', kind: kind, key: m.getAttribute('data-m'), section: secOf(m), alt: im && im.getAttribute('alt') || '', src: im && (im.currentSrc || im.src) || '' });
      return;
    }
    if (biz) { e.preventDefault(); e.stopPropagation(); stopEdit(); post({ type: 'select', kind: 'business', key: biz.getAttribute('data-b') || biz.getAttribute('data-href') }); return; }
    if (link) { e.preventDefault(); stopEdit(); post({ type: 'notice', text: 'Links are paused while editing. Use the page list on the left to open another page.' }); return; }
    stopEdit();
  }, true);
  /* stop form submits and lightbox while editing */
  doc.addEventListener('submit', function (e) { e.preventDefault(); }, true);

  var sel = null;
  doc.addEventListener('mouseover', function (e) { var s = e.target.closest('[data-s]'); if (s !== sel) { if (sel) sel.classList.remove('ed-hover'); sel = s; if (s) s.classList.add('ed-hover'); } });

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || (ORIGIN !== 'null' && e.origin !== ORIGIN)) return;
    var m = e.data || {};
    if (m.type === 'refresh' && window.SITE && SITE.published) {
      var base = JSON.parse(JSON.stringify(SITE.published));
      SITE.data = SITE.deepMerge(base, SITE.sanitizeOverrides(m.draft || {}));
      SITE.apply();
      setTimeout(function () { post({ type: 'sections', sections: sections() }); }, 50);
    }
    if (m.type === 'scrollTo') { var s = doc.querySelector('[data-s="' + String(m.key).replace(/["\\]/g, '') + '"]'); if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.add('ed-flash'); setTimeout(function () { s.classList.remove('ed-flash'); }, 1200); } }
    if (m.type === 'setText') { doc.querySelectorAll('[data-e="' + String(m.key).replace(/["\\]/g, '') + '"]').forEach(function (el) { el.textContent = m.value; }); }
  });

  function ready() { post({ type: 'ready', page: html.getAttribute('data-page'), title: doc.title, sections: sections() }); }
  if (window.SITE && SITE.ready) SITE.ready.then(function () { setTimeout(ready, 30); }); else ready();
})();
