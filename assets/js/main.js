/* main.js - text animations, scroll reveals, counters, showreel, contact form -> WhatsApp */
(function () {
  'use strict';
  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- split headings into words for the rise-in animation ---------- */
  function split(el) {
    if (el.classList.contains('split-done') || el.isContentEditable) return;
    var i = 0, label = el.textContent.replace(/\s+/g, ' ').trim();
    function wrap(node) { /* node is a text string or an element kept whole (e.g. <em>) */
      var o = doc.createElement('span'); o.className = 'split-w'; o.setAttribute('aria-hidden', 'true');
      var s = doc.createElement('span'); s.style.setProperty('--i', i++);
      if (typeof node === 'string') s.textContent = node; else s.appendChild(node);
      o.appendChild(s); return o;
    }
    var kids = Array.prototype.slice.call(el.childNodes), frag = doc.createDocumentFragment();
    kids.forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.textContent.split(/(\s+)/);
        parts.forEach(function (p) { if (!p) return; if (/^\s+$/.test(p)) frag.appendChild(doc.createTextNode(' ')); else frag.appendChild(wrap(p)); });
      } else if (n.nodeType === 1) { if (n.tagName === 'BR') frag.appendChild(n); else frag.appendChild(wrap(n)); }
    });
    el.textContent = ''; el.appendChild(frag);
    el.setAttribute('aria-label', label);
    el.classList.add('split-done');
  }
  function splitAll() { if (!reduce && !(window.SITE && SITE.edit)) doc.querySelectorAll('[data-split]').forEach(split); }

  /* ---------- reveal on scroll (no IntersectionObserver; rAF-throttled) ---------- */
  var pending = [];
  function collect() { pending = Array.prototype.slice.call(doc.querySelectorAll('.rv:not(.in),[data-split]:not(.in),.line-draw:not(.in),[data-count]:not(.counted)')); }
  function check() {
    var vh = window.innerHeight || 800;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) {
        el.classList.add('in');
        if (el.hasAttribute('data-count')) count(el);
        return false;
      }
      return true;
    });
  }
  var t = false;
  window.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(function () { check(); t = false; }); } }, { passive: true });
  window.addEventListener('resize', check);

  /* ---------- number counters ---------- */
  function count(el) {
    el.classList.add('counted');
    var target = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
    if (!isFinite(target) || reduce) { el.textContent = target + suf; return; }
    var st = null, dur = 1400;
    function step(ts) { if (!st) st = ts; var p = Math.min(1, (ts - st) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }

  /* ---------- responsive video: separate files for mobile and desktop ---------- */
  function pickVideo(v) {
    var mobile = window.matchMedia('(max-width: 767px)').matches;
    var src = v.getAttribute(mobile ? 'data-src-m' : 'data-src-d') || v.getAttribute('data-src-d');
    var poster = v.getAttribute(mobile ? 'data-poster-m' : 'data-poster-d');
    if (poster && v.getAttribute('poster') !== poster) v.setAttribute('poster', poster);
    if (src && v.getAttribute('data-cur') !== src) { v.setAttribute('data-cur', src); v.src = src; if (v.hasAttribute('data-autoplay')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
  }
  function initVideos() {
    doc.querySelectorAll('video[data-src-d]').forEach(function (v) {
      v.muted = true; v.setAttribute('playsinline', ''); v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback'); v.disablePictureInPicture = true;
      pickVideo(v);
    });
  }
  doc.addEventListener('site:video', function (e) { pickVideo(e.detail); });
  var mq = window.matchMedia('(max-width: 767px)');
  if (mq.addEventListener) mq.addEventListener('change', initVideos);

  /* showreel play / pause button, or YouTube when configured */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('.reel__btn'); if (!b) return;
    var yt = window.SITE && SITE.data && SITE.data.business.showreelYoutube;
    if (yt && SITE.S.yt(yt)) { window.openVideo(yt, 'Showreel'); return; }
    var v = b.parentNode.querySelector('video'); if (!v) return;
    if (v.paused) { v.play(); b.setAttribute('aria-label', 'Pause showreel'); b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>'; }
    else { v.pause(); b.setAttribute('aria-label', 'Play showreel'); b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'; }
  });
  /* video testimonials */
  doc.addEventListener('click', function (e) { var b = e.target.closest('[data-yt]'); if (b && window.openVideo) window.openVideo(b.getAttribute('data-yt'), b.getAttribute('data-title') || 'Video'); });

  /* ---------- contact / booking form -> WhatsApp (no fake backend) ---------- */
  doc.querySelectorAll('form[data-wa-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, get = function (n) { var f = form.elements[n]; return f ? String(f.value || '').trim() : ''; };
      function err(n, msg) { var f = form.elements[n]; if (!f) return; var box = f.parentNode.querySelector('.err'); if (box) box.textContent = msg || ''; f.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) ok = false; }
      err('name', get('name').length < 2 ? 'Please enter your name.' : '');
      err('phone', !/^[+\d][\d\s-]{7,16}$/.test(get('phone')) ? 'Please enter a valid phone number.' : '');
      err('service', !get('service') ? 'Please choose a service.' : '');
      if (!ok) { var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
      var d = (window.SITE && SITE.data && SITE.data.business) || (window.SITE_CONFIG || {}).business || {};
      var lines = ['New enquiry from the website', 'Name: ' + get('name'), 'Phone: ' + get('phone'), 'Service: ' + get('service')];
      if (get('date')) lines.push('Preferred site-visit date: ' + get('date'));
      if (get('location')) lines.push('Location: ' + get('location'));
      if (get('message')) lines.push('Message: ' + get('message'));
      var msg = lines.join('\n').slice(0, 1500);
      var wa = String(d.whatsapp || '').replace(/\D/g, '');
      var endpoint = window.SITE ? SITE.S.url(d.formEndpoint) : '';
      if (endpoint && /^https:\/\//.test(endpoint)) {
        fetch(endpoint, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form), credentials: 'omit' }).catch(function () {});
      }
      var status = form.querySelector('.form__status');
      if (status) status.textContent = 'Opening WhatsApp with your enquiry. Please press send in WhatsApp to complete it.';
      if (wa) window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  });

  /* min date for date fields */
  doc.querySelectorAll('input[type="date"]').forEach(function (i) { i.min = new Date().toISOString().slice(0, 10); });

  function boot() { splitAll(); collect(); check(); initVideos(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
  doc.addEventListener('site:applied', function () { splitAll(); collect(); check(); });
  window.addEventListener('load', check);
})();
