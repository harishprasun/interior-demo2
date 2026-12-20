/* gallery.js - filter tabs + accessible lightbox (keyboard, swipe). No third-party libraries. */
(function () {
  'use strict';
  var doc = document;

  /* ---------- filter tabs ---------- */
  doc.querySelectorAll('[data-filter-group]').forEach(function (bar) {
    var grid = doc.getElementById(bar.getAttribute('data-filter-group'));
    bar.addEventListener('click', function (e) {
      var t = e.target.closest('.tab'); if (!t) return;
      bar.querySelectorAll('.tab').forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); });
      var f = t.getAttribute('data-filter');
      grid.querySelectorAll('.tile').forEach(function (tile) { tile.classList.toggle('is-out', f !== 'all' && tile.getAttribute('data-cat') !== f); });
    });
  });

  /* ---------- lightbox ---------- */
  var lb, img, cap, count, frameBox, items = [], idx = 0, lastFocus = null, sx = 0;
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="' + p + '"/></svg>'; }
  function build() {
    lb = doc.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer'); lb.hidden = true;
    lb.innerHTML = '<div class="lb__bar"><span class="lb__count" aria-live="polite"></span><button type="button" class="lb__close" aria-label="Close viewer">' + svg('M6 6l12 12M18 6L6 18') + '</button></div>' +
      '<div class="lb__stage ph"><button type="button" class="lb__nav lb__prev" aria-label="Previous image">' + svg('M15 5l-7 7 7 7') + '</button><img alt="" draggable="false"><div class="lb__frame" hidden></div>' +
      '<button type="button" class="lb__nav lb__next" aria-label="Next image">' + svg('M9 5l7 7-7 7') + '</button></div><p class="lb__cap"></p>';
    doc.body.appendChild(lb);
    img = lb.querySelector('img'); cap = lb.querySelector('.lb__cap'); count = lb.querySelector('.lb__count'); frameBox = lb.querySelector('.lb__frame');
    lb.querySelector('.lb__close').addEventListener('click', close);
    lb.querySelector('.lb__prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb__next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target.classList.contains('lb__stage')) close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'Tab') { var f = lb.querySelectorAll('button'); var a = f[0], z = f[f.length - 1]; if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  function show(i) {
    if (!items.length) return;
    idx = (i + items.length) % items.length; var it = items[idx];
    frameBox.hidden = true; frameBox.textContent = ''; img.hidden = false;
    img.src = it.full; img.alt = it.alt; cap.textContent = it.alt; count.textContent = (idx + 1) + ' / ' + items.length;
    var single = items.length < 2; lb.querySelector('.lb__prev').hidden = single; lb.querySelector('.lb__next').hidden = single;
  }
  function openList(list, i) {
    if (!lb) build(); items = list; lastFocus = doc.activeElement; lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add('is-open'); }); doc.body.classList.add('lock'); show(i);
    lb.querySelector('.lb__close').focus();
  }
  function close() {
    lb.classList.remove('is-open'); doc.body.classList.remove('lock');
    setTimeout(function () { lb.hidden = true; img.removeAttribute('src'); frameBox.textContent = ''; }, 300);
    if (lastFocus) lastFocus.focus();
  }
  /* YouTube in lightbox (video testimonials / showreel option) */
  window.openVideo = function (id, title) {
    id = (window.SITE && SITE.S.yt(id)) || ''; if (!id) return;
    if (!lb) build(); items = []; lastFocus = doc.activeElement; lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add('is-open'); }); doc.body.classList.add('lock');
    img.hidden = true; frameBox.hidden = false; frameBox.textContent = '';
    var f = doc.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'; f.title = title || 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.setAttribute('allowfullscreen', ''); frameBox.appendChild(f);
    cap.textContent = title || ''; count.textContent = ''; lb.querySelector('.lb__prev').hidden = true; lb.querySelector('.lb__next').hidden = true;
    lb.querySelector('.lb__close').focus();
  };

  doc.addEventListener('click', function (e) {
    var b = e.target.closest('.tile button[data-full]'); if (!b) return;
    var group = b.closest('[data-lb]') || doc;
    var list = [], start = 0;
    group.querySelectorAll('.tile:not(.is-out):not([hidden]) button[data-full]').forEach(function (x) {
      if (x.closest('[data-off="1"]')) return;
      if (x === b) start = list.length;
      var im = x.parentNode.querySelector('img');
      list.push({ full: (im && im.hasAttribute('data-ov')) ? im.currentSrc || im.src : x.getAttribute('data-full'), alt: im ? im.alt : '' });
    });
    openList(list, start);
  });
})();
