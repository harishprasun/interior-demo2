/* navigation.js - sticky header, desktop mega menu, mobile drawer with accordions */
(function () {
  'use strict';
  var doc = document, body = doc.body;
  var hdr = doc.querySelector('.hdr');
  var hero = doc.querySelector('.hero');

  /* ---------- sticky header state ---------- */
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || 0;
    if (hdr && hero) hdr.classList.toggle('is-over', y < Math.max(60, hero.offsetHeight - 120) && !doc.querySelector('.mega.is-open'));
    var fab = doc.querySelector('.fab'); if (fab) fab.classList.toggle('is-on', y > 400);
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- desktop mega menus & dropdowns ---------- */
  var triggers = Array.prototype.slice.call(doc.querySelectorAll('[data-menu]'));
  var openBtn = null, hoverTimer = null;
  function panelOf(btn) { return doc.getElementById(btn.getAttribute('aria-controls')); }
  function closeAll(except) {
    triggers.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); var p = panelOf(b); if (p) p.classList.remove('is-open'); } });
    if (!except) openBtn = null; onScroll();
  }
  function open(btn) {
    closeAll(btn); btn.setAttribute('aria-expanded', 'true'); var p = panelOf(btn); if (p) p.classList.add('is-open'); openBtn = btn;
    if (hdr) hdr.classList.remove('is-over');
  }
  triggers.forEach(function (btn) {
    var p = panelOf(btn), item = btn.closest('.nav__item');
    btn.addEventListener('click', function (e) { e.preventDefault(); if (btn.getAttribute('aria-expanded') === 'true') closeAll(); else open(btn); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); open(btn); var f = p && p.querySelector('a'); if (f) f.focus(); }
    });
    if (window.matchMedia('(hover:hover)').matches && item) {
      item.addEventListener('mouseenter', function () { clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { open(btn); }, 90); });
      item.addEventListener('mouseleave', function () { clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { if (openBtn === btn) closeAll(); }, 220); });
    }
    if (p) p.addEventListener('keydown', function (e) {
      var links = Array.prototype.slice.call(p.querySelectorAll('a:not([hidden])')).filter(function (a) { return a.offsetParent !== null; });
      var i = links.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); (links[i - 1] || links[links.length - 1]).focus(); }
      if (e.key === 'Home') { e.preventDefault(); links[0].focus(); }
      if (e.key === 'End') { e.preventDefault(); links[links.length - 1].focus(); }
    });
  });
  doc.addEventListener('click', function (e) { if (openBtn && !e.target.closest('.nav')) closeAll(); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openBtn) { var b = openBtn; closeAll(); b.focus(); } });
  doc.addEventListener('focusin', function (e) { if (openBtn && !e.target.closest('.nav')) closeAll(); });

  /* ---------- mobile drawer ---------- */
  var drawer = doc.getElementById('drawer'), burger = doc.querySelector('.burger');
  var lastFocus = null, scrollY = 0;
  function lock() { scrollY = window.scrollY; body.style.position = 'fixed'; body.style.top = (-scrollY) + 'px'; body.style.left = '0'; body.style.right = '0'; body.classList.add('lock'); }
  function unlock() { body.style.position = ''; body.style.top = ''; body.style.left = ''; body.style.right = ''; body.classList.remove('lock'); window.scrollTo(0, scrollY); }
  function openDrawer() {
    if (!drawer) return; lastFocus = doc.activeElement; drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('is-open'); });
    drawer.setAttribute('aria-hidden', 'false'); burger.setAttribute('aria-expanded', 'true'); lock();
    setTimeout(function () { var c = drawer.querySelector('.drawer__close'); if (c) c.focus(); }, 60);
  }
  function closeDrawer(noRestore) {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); burger.setAttribute('aria-expanded', 'false'); unlock();
    setTimeout(function () { drawer.hidden = true; }, 450);
    if (!noRestore && lastFocus) lastFocus.focus();
  }
  if (burger && drawer) {
    burger.addEventListener('click', openDrawer);
    drawer.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeDrawer(); }); });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDrawer();
      if (e.key === 'Tab') { /* focus trap */
        var f = Array.prototype.slice.call(drawer.querySelectorAll('a[href],button:not([disabled])')).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return; var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    drawer.querySelectorAll('a[href]').forEach(function (a) { a.addEventListener('click', function () { closeDrawer(true); }); });
    drawer.querySelectorAll('.m-acc').forEach(function (b) {
      b.addEventListener('click', function () {
        var exp = b.getAttribute('aria-expanded') === 'true', sub = doc.getElementById(b.getAttribute('aria-controls'));
        drawer.querySelectorAll('.m-acc[aria-expanded="true"]').forEach(function (o) { if (o !== b) { o.setAttribute('aria-expanded', 'false'); doc.getElementById(o.getAttribute('aria-controls')).hidden = true; } });
        b.setAttribute('aria-expanded', String(!exp)); sub.hidden = exp;
      });
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1180) closeDrawer(true); });
  }
})();
