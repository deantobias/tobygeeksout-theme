/* Dec 23, 2026 (Toby, mockups v394a and v394b: "add ALT to every image I
   created on single, on this day memories, and photo apps"; like
   Readdown): a photo with a description Toby wrote gets a small ALT badge
   in its bottom-left corner. Tap it and the description shows in a box
   across the bottom of the photo; tap ×, tap outside it or press Esc to
   close. Only real descriptions count: a photo whose alt text is empty
   (or only stands in with the post's title) gets no badge.
   Where: photos in a single post (Winter in Focus stamps included), and
   the big photos in the Photos and Memories apps, which mark their real
   descriptions with data-alt="1". Small thumbnails never get one.
   While the box is open the badge steps aside and the × closes it. */
(function () {
  'use strict';
  var MIN = 180;            /* narrower photos (icons, thumbnails) get no badge */
  var SKIP = '.movie-card, .review-card, .review-md, .post-location, .post-inline-map, .tgo-crowd, .img-credit, a.u-photo, .h-card, .author';

  function real(img) {
    var a = (img.getAttribute('alt') || '').trim();
    return a.length >= 3 && !/^(image|photo|picture|img)$/i.test(a) ? a : '';
  }
  function hostFor(img) {
    /* the Memories app's photo is itself a button (it opens the photo big) */
    var pb = img.closest('button');
    if (pb) return pb;
    var f = img.closest('figure, .wif-in');
    if (f && f.querySelector('img') === img) return f;
    var w = document.createElement('span');
    w.className = 'tgo-altw';
    img.parentNode.insertBefore(w, img);
    w.appendChild(img);
    return w;
  }
  function close(h) {
    if (!h) return;
    h.classList.remove('tgo-alt-open');
    var b = h.querySelector(':scope > .tgo-alt-b'), p = h.querySelector(':scope > .tgo-alt-p');
    if (b) b.setAttribute('aria-expanded', 'false');
    if (p) p.parentNode.removeChild(p);
  }
  function closeAll(except) {
    [].forEach.call(document.querySelectorAll('.tgo-alt-open'), function (h) { if (h !== except) close(h); });
  }
  function open(h, img) {
    closeAll(h);
    var t = real(img); if (!t) return;
    var p = document.createElement('div');
    p.className = 'tgo-alt-p';
    p.setAttribute('role', 'note');
    p.innerHTML = '<b>Photo description</b><span></span><button type="button" class="tgo-alt-x" aria-label="Close the photo description">\u00d7</button>';
    p.querySelector('span').textContent = t;
    h.appendChild(p);
    h.classList.add('tgo-alt-open');
    var b = h.querySelector(':scope > .tgo-alt-b'); if (b) b.setAttribute('aria-expanded', 'true');
    try { p.querySelector('.tgo-alt-x').focus({ preventScroll: true }); } catch (e) {}
  }
  function add(img) {
    if (img.__tgoAlt) return refresh(img);
    if (img.closest(SKIP)) return;
    var go = function () {
      if (img.__tgoAlt || !real(img)) return;
      var w = img.getBoundingClientRect().width || img.width || 0;
      if (img.complete && img.naturalWidth && w && w < MIN) return;
      var h = hostFor(img);
      h.classList.add('tgo-alth');
      /* inside a button the badge can't be a button too, so it's a span
         that acts like one */
      var inBtn = h.tagName === 'BUTTON' || !!h.closest('button');
      var b = document.createElement(inBtn ? 'span' : 'button');
      if (inBtn) { b.setAttribute('role', 'button'); b.tabIndex = 0; } else b.type = 'button';
      b.className = 'tgo-alt-b';
      b.textContent = 'ALT';
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', 'Show the photo description');
      h.appendChild(b);
      img.__tgoAlt = { h: h, b: b };
    };
    if (img.complete) go(); else img.addEventListener('load', go, { once: true });
  }
  /* an app can change a photo's description in place */
  function refresh(img) {
    var s = img.__tgoAlt; if (!s) return;
    var on = !!real(img) && (img.closest('.post-body') || img.getAttribute('data-alt') === '1');
    s.b.hidden = !on;
    if (!on || s.h.classList.contains('tgo-alt-open')) close(s.h);
  }
  function scan(root) {
    root = root || document;
    var body = root.querySelector ? root.querySelectorAll('.post-body img') : [];
    [].forEach.call(body, add);
    [].forEach.call(root.querySelectorAll ? root.querySelectorAll('img[data-alt="1"]') : [], add);
  }
  window.tgoAlt = function (x) { if (x && x.tagName === 'IMG') { if (x.__tgoAlt) refresh(x); else add(x); } else scan(x); };

  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = t.closest && t.closest('.tgo-alt-b'), x = t.closest && t.closest('.tgo-alt-x'), p = t.closest && t.closest('.tgo-alt-p');
    if (b || x || p) {
      e.preventDefault(); e.stopPropagation();
      if (x) { var hx = x.closest('.tgo-alth'); close(hx); var bb = hx && hx.querySelector(':scope > .tgo-alt-b'); if (bb) try { bb.focus({ preventScroll: true }); } catch (er) {} return; }
      if (b) {
        var h = b.closest('.tgo-alth'), img = h && h.querySelector('img');
        if (h.classList.contains('tgo-alt-open')) close(h); else if (img) open(h, img);
      }
      return;
    }
    closeAll(null);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      /* Dec 27, 2026: Esc puts you back on the ALT badge, like the x does,
         unless you had already moved on to something else */
      var oh = document.querySelector('.tgo-alt-open');
      if (oh) {
        var ae = document.activeElement, inside = !ae || ae === document.body || oh.contains(ae);
        closeAll(null);
        var ob = inside && oh.querySelector(':scope > .tgo-alt-b');
        if (ob) try { ob.focus({ preventScroll: true }); } catch (er) {}
        return;
      }
    }
    var b = e.target.closest && e.target.closest('span.tgo-alt-b');
    if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); b.click(); }
  }, true);

  function start() {
    scan(document);
    /* the apps draw their photos later and redraw them often */
    if (window.MutationObserver) new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        [].forEach.call(m.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === 'IMG') { if (n.getAttribute('data-alt') === '1') add(n); }
          else if (n.querySelectorAll) [].forEach.call(n.querySelectorAll('img[data-alt="1"]'), add);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
