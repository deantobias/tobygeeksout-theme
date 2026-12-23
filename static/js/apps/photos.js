/* ---------- Photos app (/photo/), Hutch OS v32 mockup, Nov 2, 2026 ----------
   Always light, like a gallery wall (ignores the sky).
   Home: profile header, then the newest photo post big in its own card
   (Nov 5, mockup v62: "Newest" chip, how long ago, swipe through its
   photos, Read more; wide screens put the words beside the photo), then
   "More photos": a square grid of every older photo post's first photo,
   "+N" when the post holds more. 3 across on the phone, 4 on the
   unfolded screen upright, 6 when the screen is wide.
   Tap a square:
     phone / unfolded upright  a scrolling feed starting at that post:
       the photo big (swipe or tap for the post's other photos), date,
       title, a short caption, Read more.
     wide (sideways fold, desktop)  photo on the left, words on the
       right; arrows step through the post's photos, then on to the
       next post; Newer / Older jump a whole post.
   The phone's back gesture closes the feed before leaving the app.
   Data: partials/hutch-data/photos.html (same rules as the /photo page). */
(function () {
  window.HutchApps = window.HutchApps || {};
  HutchApps.photos = function (ctx) {
    var D = ctx.data;
    if (!D || !D.posts || !D.posts.length) return; /* no data: keep the Traditional page */
    var P = D.posts, esc = ctx.esc, de = document.documentElement;

    var IC = {
      open: '<path d="M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
      stack: '<rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
      grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
      l: '<path d="M15 6l-6 6 6 6"/>', r: '<path d="M9 6l6 6-6 6"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
      markdown: '<g transform="translate(0 4.62) scale(.11538)"><path d="M15 0h178a15 15 0 0 1 15 15v98a15 15 0 0 1-15 15H15A15 15 0 0 1 0 113V15A15 15 0 0 1 15 0zM30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0l-30-33h20V30h20v35h20z" style="fill:currentColor;fill-rule:evenodd;stroke:none"/></g>',
      big: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      zin: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>',
      zout: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>',
      pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'
    };
    function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
    /* Micro.blog's resizer for his uploads (same as the Photos category cards); the original if it fails */
    function sz(src, w) { return /cdn\.uploads\.micro\.blog/.test(src) ? 'https://cdn.micro.blog/photos/' + w + 'x/' + encodeURIComponent(src) : src; }
    function img(ph, w, alt, lazy) {
      /* Dec 23: a description Toby wrote marks the photo for its ALT badge (tgo-alt.js) */
      return '<img src="' + esc(w ? sz(ph.s, w) : ph.s) + '" data-o="' + esc(ph.s) + '" alt="' + esc(alt) + '"' + (ph.a && alt === ph.a ? ' data-alt="1"' : '') + (lazy ? ' loading="lazy"' : '') + ' decoding="async" draggable="false">';
    }
    function alt(p, k) { var a = p.ph[k].a; return a || (p.ph.length > 1 ? p.l + ', photo ' + (k + 1) + ' of ' + p.ph.length : p.l); }
    function more(n) { return n > 1 ? '<span class="hxp-pill">' + ic('stack') + '<span>+' + (n - 1) + ' more</span></span>' : ''; }
    function dots(n) { if (n < 2 || n > 10) return ''; var s = ''; for (var k = 0; k < n; k++) s += '<i' + (k ? '' : ' class="on"') + '></i>'; return '<span class="hxp-dots" aria-hidden="true">' + s + '</span>'; }
    function words(p, feed) {
      return '<time class="hxp-date" datetime="' + esc(p.d) + '">' + esc(p.dl) + '</time>' +
        (p.t || !feed ? '<h2 class="hxp-title">' + esc(p.t || p.l) + '</h2>' : '') +
        (p.c ? '<p class="hxp-cap">' + esc(p.c) + '</p>' : '');
    }
    /* the check-in place (Nov 19, Toby picked v171): a pill under the
       Newest card's caption, and a link after the date in the viewer.
       Opens the full map. Posts with no location show nothing. */
    function place(p, cls, ext) {
      if (!p.ln) return '';
      var inner = ic('pin') + '<span>' + esc(p.ln) + '</span>' + (ext && p.lu ? ic('open') : '');
      return p.lu ? '<a class="' + cls + '" href="' + esc(p.lu) + '" aria-label="' + esc(p.ln + ', open the map') + '">' + inner + '</a>' : '<span class="' + cls + '">' + inner + '</span>';
    }
    /* Dec 2 (Toby): and the post's Markdown copy, on posts from Dec 1, 2026 on.
       Dec 8 (Toby: "you didn't add Readdown in the Photos app"): under View
       the post, "Or read in" Readdown then BonBon, like the Blog cards; the
       Markdown pill now says BonBon, as everywhere else */
    var RD = '<svg class="rd-mark" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg>';
    function alts(p) {
      var rd = window.tgoRdLink ? tgoRdLink(p.u) : '', md = ctx.md ? ctx.md(p.u) : '';
      return {
        rd: rd ? '<a class="hxp-read hxp-alt" href="' + esc(rd) + '" aria-label="Read this post in Readdown, the clean reader">' + RD + 'Readdown</a>' : '',
        md: md ? '<a class="hxp-read hxp-alt hxp-md" href="' + esc(md) + '" target="_blank" rel="noopener" aria-label="Read this post as Markdown in BonBon (opens in a new tab)">' + ic('markdown') + 'BonBon</a>' : ''
      };
    }
    function readMore(p) {
      var a = alts(p);
      return '<a class="hxp-read" href="' + esc(p.u) + '">View the post<span class="hxp-sr"> about ' + esc(p.l) + '</span>' + ic('open') + '</a>' +
        (a.rd || a.md ? '<div class="hxp-alts"><span class="hxp-or">Or read in</span>' + a.rd + a.md + '</div>' : '');
    }

    /* Nov 24 (Toby, mockup v210): a screen 1000px wide or more (the big
       iPad Pro held upright) gets the sideways layout too: words beside the
       newest photo, six across in More photos */
    function mode() { var w = innerWidth, h = innerHeight; return w >= 800 && w > h || w >= 1000 ? 'land' : (w >= 520 ? 'port' : 'phone'); }
    var M = mode();

    /* ---------- home: profile + grid ---------- */
    /* Nov 15 (Toby): the same Toby Geeks Out! logo as the Blog, in place
       of the name (Photos is always light, so the day logo) */
    var up = 'https://tobygeeksout.micro.blog/uploads/2026/', LOGO = de.classList.contains('fonts-70s') ? up + 'toby-geeks-out-newest-v2-logo-1500-x-600-px.png' : up + 'tobygeeksoutlogonew.png';
    var face = ctx.page && ctx.page.avatar ? '<img src="' + esc(ctx.page.avatar) + '" alt="">' : 'T';
    var tiles = P.map(function (p, i) {
      if (!i) return ''; /* the newest one has its own card */
      var n = p.ph.length;
      return '<a class="hxp-tile" href="' + esc(p.u) + '" data-i="' + i + '" aria-label="' + esc(p.l + ', ' + p.dl + (n > 1 ? ', ' + n + ' photos' : '')) + '">' +
        img(p.ph[0], 400, '', i > 11) + (n > 1 ? '<span class="hxp-plus" aria-hidden="true">+' + (n - 1) + '</span>' : '') + '</a>';
    }).join('');
    /* ---------- the newest photo post, big (Nov 5, mockup v62) ---------- */
    function ago(p) {
      var t = Date.parse(p.ts || ''), s = t ? (Date.now() - t) / 1000 : -1;
      if (s < 0) return '';
      var n = function (v, u) { v = Math.max(1, Math.floor(v)); return v + ' ' + u + (v === 1 ? '' : 's') + ' ago'; };
      if (s < 3600) return n(s / 60, 'minute');
      if (s < 86400) return n(s / 3600, 'hour');
      if (s < 172800) return 'Yesterday';
      if (s < 604800) return n(s / 86400, 'day');
      if (s < 2592000) return n(s / 604800, 'week');
      if (s < 31536000) return n(s / 2592000, 'month');
      return '';
    }
    var N = P[0], NN = N.ph.length, NA = ago(N);
    var newest = '<section class="hxp-new" aria-label="Newest photo">' +
      '<div class="hxp-nhead"><span class="hxp-chip"><i aria-hidden="true"></i>Newest</span>' + (NA ? '<time class="hxp-ago" datetime="' + esc(N.ts) + '">' + esc(NA) + '</time>' : '') + '</div>' +
      '<div class="hxp-ncard">' +
        '<div class="hxp-nshot" role="link" tabindex="0" aria-label="' + esc('Open ' + N.l + (NN > 1 ? ', ' + NN + ' photos' : '')) + '"><div class="hxp-car">' +
          N.ph.map(function (ph, k) { return '<figure><span class="hxp-bl" aria-hidden="true" style="background-image:url(&quot;' + esc(sz(ph.s, 400)) + '&quot;)"></span>' + img(ph, M === 'phone' ? 800 : 1200, alt(N, k), k > 0) + '</figure>'; }).join('') + '</div>' + '<span class="hxp-big" aria-hidden="true">' + ic('big') + '</span>' + more(NN) + dots(NN) + '</div>' +
        '<div class="hxp-nwords"><time class="hxp-date" datetime="' + esc(N.d) + '">' + esc(N.dl) + '</time>' +
          (N.t ? '<h2 class="hxp-title">' + esc(N.t) + '</h2>' : '') + (N.c ? '<p class="hxp-cap">' + esc(N.c) + '</p>' : '') + place(N, 'hxp-loc', true) +
          (NN > 1 ? '<div class="hxp-thumbs hxp-nthumbs">' + N.ph.map(function (ph, j) { return '<button type="button" data-nk="' + j + '"' + (j ? '' : ' class="on" aria-current="true"') + ' aria-label="Photo ' + (j + 1) + ' of ' + NN + '">' + img(ph, 400, '', true) + '</button>'; }).join('') + '</div>' : '') +
          '<div class="hxp-nact">' + readMore(N) + '</div></div>' +
      '</div></section>';
    var older = P.slice(1), olderPh = older.reduce(function (s, p) { return s + p.ph.length; }, 0);
    var moreHead = older.length ? '<div class="hxp-mhead"><h2>More photos</h2><span>' + older.length + (older.length === 1 ? ' post' : ' posts') + ' · ' + olderPh + (olderPh === 1 ? ' photo' : ' photos') + '</span></div>' : '';
    var counts = '<div class="hxp-counts"><span><strong>' + P.length + '</strong>' + (P.length === 1 ? 'post' : 'posts') + '</span><span><strong>' + D.photos + '</strong>' + (D.photos === 1 ? 'photo' : 'photos') + '</span></div>';
    var root = ctx.el('<div class="hx-photos" data-mode="' + M + '">' +
      '<main class="hxp-home" aria-label="Photos">' +
        '<header class="hxp-prof"><div class="hxp-face">' + face + '</div><div class="hxp-info"><h1 class="hxp-logo"><img src="' + esc(LOGO) + '" alt="' + esc((ctx.page && ctx.page.site) || 'Toby Geeks Out!') + '" width="1500" height="600" decoding="async"></h1><p class="hxp-bio">' + esc(D.bio || '') + '</p></div>' + counts + '</header>' +
        newest + moreHead + (older.length ? '<div class="hxp-grid">' + tiles + '</div>' : '') +
        /* Dec 15 (Toby): the old ones live in Memories, said the same way as the Classic page */
        (D.mem ? '<p class="hxp-mem"><a class="hxp-memlink" href="' + esc(D.mem) + '">Looking for the old ones? Memories' + ic('arrow') + '</a></p>' : '') +
      '</main>' +
      '<section class="hxp-det" aria-label="Photo post" aria-hidden="true"></section></div>');
    var det = root.querySelector('.hxp-det');
    /* the gallery, one tap away while a photo is open (Nov 3, Toby: "from a
       widget, if they want more photos, either keep going or go to the
       gallery"). Bottom right on the phone, where Surprise me sits on
       posts; between Newer and Older on the wide screens. */
    var gal = ctx.el('<button type="button" class="hxp-gal" data-gallery aria-label="All photos" title="All photos">' + ic('grid') + '</button>');
    root.appendChild(gal);
    document.body.appendChild(root);
    de.classList.add('hxp-on');
    ctx.own();

    /* the newest card: swipe through its photos (the pill, dots and, on
       wide screens, the thumbnails follow); a tap opens the photo feed
       at the photo showing */
    var nshot = root.querySelector('.hxp-nshot'), ncar = nshot.querySelector('.hxp-car');
    if (NN > 1) {
      var npill = nshot.querySelector('.hxp-pill span'), ndots = nshot.querySelectorAll('.hxp-dots i'), nlast = 0, nraf = 0;
      ncar.addEventListener('scroll', function () {
        if (nraf) return;
        nraf = requestAnimationFrame(function () {
          nraf = 0;
          var k = Math.max(0, Math.min(NN - 1, at(ncar)));
          if (k === nlast) return;
          nlast = k;
          if (npill) npill.textContent = k ? (k + 1) + ' / ' + NN : '+' + (NN - 1) + ' more';
          [].forEach.call(ndots, function (d, j) { d.classList.toggle('on', j === k); });
          [].forEach.call(root.querySelectorAll('[data-nk]'), function (b, j) { b.classList.toggle('on', j === k); if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
          var nx = ncar.querySelectorAll('img')[k + 1]; if (nx) nx.removeAttribute('loading');
        });
      }, { passive: true });
    }

    /* a resized photo that will not load falls back to the original */
    root.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG' && t.getAttribute('data-o') && t.src !== t.getAttribute('data-o')) t.src = t.getAttribute('data-o');
    }, true);

    /* the browser bar stays white too (custom_footer.html re-sets it to the sky) */
    function tint() { var m = document.querySelector('meta[name="theme-color"]'); if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); } m.setAttribute('content', '#FFFFFF'); }
    tint(); setInterval(tint, 20000);

    /* ---------- carousels: swipe, or tap for the next photo ---------- */
    function at(car) { return car.clientWidth ? Math.round(car.scrollLeft / car.clientWidth) : 0; }
    function goPhoto(car, k, smooth) { car.scrollTo({ left: k * car.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); }
    function wire(box, p, onMove) {
      var car = box.querySelector('.hxp-car'), n = p.ph.length;
      if (!car || n < 2) return car;
      var pill = box.querySelector('.hxp-pill span'), ds = box.querySelectorAll('.hxp-dots i'), last = 0, raf = 0;
      car.addEventListener('scroll', function () {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var k = Math.max(0, Math.min(n - 1, at(car)));
          if (k === last) return;
          last = k;
          if (pill) pill.textContent = k ? (k + 1) + ' / ' + n : '+' + (n - 1) + ' more';
          [].forEach.call(ds, function (d, j) { d.classList.toggle('on', j === k); });
          if (onMove) onMove(k);
        });
      }, { passive: true });
      car.addEventListener('click', function () { goPhoto(car, (at(car) + 1) % n, true); });
      return car;
    }

    /* ---------- detail ---------- */
    var open = false, cur = 0, built = '';

    function feedHTML() {
      return '<div class="hxp-col">' + P.map(function (p, i) {
        var hero = p.ph.map(function (ph, k) { return '<figure>' + img(ph, 800, alt(p, k), k > 0 || i !== cur) + '</figure>'; }).join('');
        return '<article class="hxp-post" data-i="' + i + '"><div class="hxp-hero"><div class="hxp-car"' + (p.ph.length > 1 ? ' role="button" tabindex="0" aria-label="Next photo"' : '') + '>' + hero + '</div>' + more(p.ph.length) + dots(p.ph.length) + '</div>' +
          '<div class="hxp-text">' + words(p, true) + readMore(p) + '</div></article>';
      }).join('') + '</div>';
    }
    function buildFeed() {
      det.className = 'hxp-det hxp-feed' + (open ? ' on' : '');
      det.innerHTML = feedHTML();
      [].forEach.call(det.querySelectorAll('.hxp-post'), function (a) { wire(a, P[+a.getAttribute('data-i')]); });
      built = 'feed';
    }

    var stepK = 0, VIEW = true, ahead = {};
    var VW = (function () { var t = Math.max(innerWidth, innerHeight) * Math.min(window.devicePixelRatio || 1, 2); return t <= 900 ? 800 : t <= 1300 ? 1200 : t <= 1700 ? 1600 : 2000; })();
    function showSplit(i, k) {
      cur = i; stepK = k || 0;
      var p = P[i], n = p.ph.length;
      var stage = p.ph.map(function (ph, j) { return '<figure>' + img(ph, 0, alt(p, j), Math.abs(j - stepK) > 1) + '</figure>'; }).join('');
      var thumbs = n > 1 ? '<div class="hxp-more">' + ic('stack') + n + ' photos in this post</div><div class="hxp-thumbs">' +
        p.ph.map(function (ph, j) { return '<button type="button" data-k="' + j + '"' + (j === stepK ? ' class="on" aria-current="true"' : '') + ' aria-label="Photo ' + (j + 1) + ' of ' + n + '">' + img(ph, 400, '', true) + '</button>'; }).join('') + '</div>' : '';
      det.className = 'hxp-det hxp-split' + (open ? ' on' : '');
      det.innerHTML = '<div class="hxp-left"><div class="hxp-car">' + stage + '</div>' + more(n) + dots(n) +
          '<button type="button" class="hxp-arrow l" data-step="-1" aria-label="Previous"' + (i === 0 && stepK === 0 ? ' disabled' : '') + '>' + ic('l') + '</button>' +
          '<button type="button" class="hxp-arrow r" data-step="1" aria-label="Next"' + (i === P.length - 1 && stepK === n - 1 ? ' disabled' : '') + '>' + ic('r') + '</button></div>' +
        '<div class="hxp-right"><div class="hxp-text">' + words(p, false) + thumbs + readMore(p) + '</div>' +
          '<div class="hxp-nav"><button type="button" data-go="-1"' + (i === 0 ? ' disabled' : '') + '>' + ic('l') + 'Newer</button><button type="button" class="hxp-all" data-gallery>' + ic('grid') + 'All photos</button><button type="button" data-go="1"' + (i === P.length - 1 ? ' disabled' : '') + '>Older' + ic('r') + '</button></div></div>';
      var car = wire(det.querySelector('.hxp-left'), p, function (k) {
        stepK = k;
        [].forEach.call(det.querySelectorAll('.hxp-thumbs button'), function (b, j) { b.classList.toggle('on', j === k); if (j === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
        det.querySelector('.hxp-arrow.l').disabled = i === 0 && k === 0;
        det.querySelector('.hxp-arrow.r').disabled = i === P.length - 1 && k === n - 1;
      });
      if (car && stepK) requestAnimationFrame(function () { goPhoto(car, stepK, false); });
      built = 'split';
      if (open) try { history.replaceState({ hxp: 1, i: i }, ''); } catch (e) {}
    }
    /* ---------- the photo viewer (Nov 15, Toby, v153/v154) ----------
       Every photo, from the newest card, the grid or the home screen,
       opens whole on black, the same on every screen. Next / previous
       (arrows on every screen, or swipe) step through the post's photos,
       then on into the next or previous post. Under the photo: title,
       date and up to two lines of the caption, then Permalink, or "View
       the post" when the post says more than the card shows. */
    function showView(i, k) {
      cur = i; stepK = k || 0;
      var p = P[i], n = p.ph.length;
      /* Nov 15 (Toby: some photos loaded slowly): a size that fits the
         screen from Micro.blog's resizer, not the original (often several
         MB); the original is still the fallback if the resized one fails */
      var stage = p.ph.map(function (ph, j) { return '<figure>' + img(ph, VW, alt(p, j), Math.abs(j - stepK) > 1) + '</figure>'; }).join('');
      det.className = 'hxp-det hxp-view' + (open ? ' on' : '');
      det.innerHTML = '<div class="hxv-top"><button type="button" class="hxv-x" data-close aria-label="Close">' + ic('x') + '</button><span class="hxv-n" aria-live="polite"></span>' +
          '<span class="hxv-tr"><span class="hxv-zgrp"><button type="button" class="hxv-zo" data-zoom="-1" aria-label="Zoom out" title="Zoom out (−)" disabled>' + ic('zout') + '</button>' +
          '<button type="button" class="hxv-zi" data-zoom="1" aria-label="Zoom in" title="Zoom in (+)">' + ic('zin') + '</button></span>' +
          '<button type="button" class="hxv-all" data-gallery aria-label="All photos" title="All photos">' + ic('grid') + '</button></span></div>' +
        /* Dec 15 (Toby, mockup v339: "the three photos is an issue because when
           they go next do they think to go next post, or see more photos"):
           each control has one job. The big side arrows, labeled, go to the
           previous or next post. The small pill hugging the photo's bottom
           edge ("‹ 2 of 3 ›") goes through this post's photos, in a loop,
           and shows only when a post has more than one. On a touch screen
           the side arrows give way to a swipe, which also goes to the next
           or previous post, with a one-line reminder under the pill. */
        '<div class="hxv-stage' + (n > 1 ? ' has-pc' : ' has-sw') + '"><div class="hxp-car">' + stage + '</div>' +
          '<button type="button" class="hxp-arrow l hxv-post" data-post="-1" aria-label="Previous post">' + ic('l') + '<span class="hxv-plbl" aria-hidden="true">Previous<span class="hxv-pw"> post</span></span></button>' +
          '<button type="button" class="hxp-arrow r hxv-post" data-post="1" aria-label="Next post"><span class="hxv-plbl" aria-hidden="true">Next<span class="hxv-pw"> post</span></span>' + ic('r') + '</button>' +
          (n > 1 ? '<div class="hxv-pcw"><div class="hxv-pc" role="group" aria-label="Photos in this post">' +
            '<button type="button" data-ph="-1" aria-label="Previous photo in this post">' + ic('l') + '</button><span aria-live="polite">' + (stepK + 1) + ' of ' + n + '</span>' +
            '<button type="button" data-ph="1" aria-label="Next photo in this post">' + ic('r') + '</button></div>' +
            '<p class="hxv-swipe">Swipe for the next or previous post</p></div>' :
          /* Dec 16 (Toby): a one-photo post shows the swipe reminder too,
             since phones have no side arrows */
          '<div class="hxv-pcw hxv-pcw1"><p class="hxv-swipe">Swipe for the next or previous post</p></div>') + '</div>' +
        '<div class="hxv-dots"></div>' +
        '<div class="hxv-bot"><div class="hxv-cap"><b>' + esc(p.t || p.l) + '</b><small><span>' + esc(p.dl) + '</span>' + (p.ln ? '<span class="hxv-sep" aria-hidden="true">·</span>' + place(p, 'hxv-loc') : '') + '</small>' + (p.c ? '<p>' + esc(p.c) + '</p>' : '') +
          /* Dec 15 (Toby: "view the post does not mean it has more to say"):
             when the post says more than this caption, "Read more" right
             under it opens the whole post (in a Hutch window, beside Photos) */
          (p.m ? '<a class="hxv-more" href="' + esc(p.u) + '">Read more<span class="hxp-sr"> of ' + esc(p.t || p.l) + '</span></a>' : '') + '</div>' +
          /* Dec 8 (Toby): Readdown, then BonBon, then the post's Permalink
             (Dec 15: always "Permalink", the Den's word; Read more says there's more) */
          '<span class="hxv-acts">' + (window.tgoRdLink && tgoRdLink(p.u) ? '<a class="hxv-act hxv-rd" href="' + esc(tgoRdLink(p.u)) + '" aria-label="Read this post in Readdown, the clean reader">' + RD + 'Readdown</a>' : '') +
          (ctx.md && ctx.md(p.u) ? '<a class="hxv-act hxv-md" href="' + esc(ctx.md(p.u)) + '" target="_blank" rel="noopener" aria-label="Read this post as Markdown in BonBon (opens in a new tab)">' + ic('markdown') + 'BonBon</a>' : '') +
          '<a class="hxv-act" href="' + esc(p.u) + '" data-pl>' + ic('link') + 'Permalink</a></span></div>';
      var sync = function (kk) {
        stepK = kk;
        det.querySelector('.hxv-n').textContent = '';
        var pcs = det.querySelector('.hxv-pc span'); if (pcs) pcs.textContent = (kk + 1) + ' of ' + n;
        det.querySelector('.hxp-arrow.l').disabled = i === 0;
        det.querySelector('.hxp-arrow.r').disabled = i === P.length - 1;
        placePc(kk);
        /* the next photo (or the next post's first) loads ahead, so Next is instant */
        var nx = kk < n - 1 ? p.ph[kk + 1] : P[i + 1] && P[i + 1].ph[0], pv = kk > 0 ? p.ph[kk - 1] : P[i - 1] && P[i - 1].ph[P[i - 1].ph.length - 1];
        [nx, pv].forEach(function (q) { if (q && !ahead[q.s]) { ahead[q.s] = 1; var im = new Image(); im.decoding = 'async'; im.src = sz(q.s, VW); } });
        var cims = det.querySelectorAll('.hxv-stage img'); [kk - 1, kk + 1].forEach(function (m) { if (cims[m]) cims[m].removeAttribute('loading'); });
      };
      var car = wire(det.querySelector('.hxv-stage'), p, sync);
      zWire();
      /* a swipe on a touch screen: the next or previous post (Dec 15) */
      var stg = det.querySelector('.hxv-stage'), sw = null;
      stg.addEventListener('touchstart', function (e) { sw = e.touches.length === 1 && !Z && !e.target.closest('button,a') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null; }, { passive: true });
      stg.addEventListener('touchmove', function (e) { if (e.touches.length > 1) sw = null; }, { passive: true });
      stg.addEventListener('touchend', function (e) {
        if (!sw || Z || e.changedTouches.length !== 1) { sw = null; return; }
        var t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, ok = Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - sw.t < 900;
        sw = null; if (ok) stepPost(dx < 0 ? 1 : -1);
      });
      /* the pill moves with the photo as each one loads */
      [].forEach.call(stg.querySelectorAll('img'), function (im) { im.addEventListener('load', function () { placePc(stepK); }); });
      requestAnimationFrame(function () { placePc(stepK); }); setTimeout(function () { placePc(stepK); }, 350);
      sync(stepK);
      if (car && stepK) requestAnimationFrame(function () { goPhoto(car, stepK, false); });
      /* a short caption the two lines still cut: Read more after all */
      requestAnimationFrame(function () {
        var c = det.querySelector('.hxv-cap p');
        if (!c || det.querySelector('.hxv-more')) return;
        var h0 = c.clientHeight; c.style.webkitLineClamp = 'unset'; c.style.display = 'block'; var h1 = c.clientHeight; c.style.webkitLineClamp = ''; c.style.display = '';
        if (h1 > h0 + 2) c.insertAdjacentHTML('afterend', '<a class="hxv-more" href="' + esc(p.u) + '">Read more<span class="hxp-sr"> of ' + esc(p.t || p.l) + '</span></a>');
      });
      built = 'view';
      if (open) try { history.replaceState({ hxp: 1, i: i, deep: deep ? 1 : 0 }, ''); } catch (e) {}
    }
    /* ---------- zoom (Dec 15, Toby, mockup v323) ----------
       Every photo in the viewer zooms: − and + at the top on computers
       (up to 4 times), scrolling or a trackpad pinch over the photo, and
       on touch screens a pinch or a double-tap. Zoomed in, the photo sits
       on its own layer over the carousel: dragging moves around it (not to
       the next photo), it switches to the full-size original so details
       stay sharp, and a small label says how far in it is. Esc, the −
       button back to 100%, or Next/Previous zoom back out. */
    var Z = null, ZSTEPS = [1, 1.5, 2, 3, 4];
    function zFig() { var c = det.querySelector('.hxv-stage .hxp-car'); if (!c) return null; var f = c.querySelectorAll('figure'); return f[Math.max(0, Math.min(f.length - 1, at(c)))] || null; }
    function zBox() { var st = det.querySelector('.hxv-stage'); return st ? st.getBoundingClientRect() : null; }
    function zFit() { var b = zBox(), im = Z && Z.img; if (!b || !im) return { w: 0, h: 0, W: 0, H: 0 }; var nw = im.naturalWidth || b.width, nh = im.naturalHeight || b.height, r = Math.min(b.width / nw, b.height / nh); return { w: nw * r, h: nh * r, W: b.width, H: b.height }; }
    function zClamp() { var f = zFit(), mx = Math.max(0, (f.w * Z.s - f.W) / 2), my = Math.max(0, (f.h * Z.s - f.H) / 2); Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y)); }
    function zDraw() { if (!Z) return; zClamp(); Z.img.style.transform = 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + Z.s + ')'; }
    function zHint() {
      var h = det.querySelector('.hxv-zhint'); if (!h) return;
      h.textContent = Math.round(Z ? Z.s * 100 : 100) + '%  ·  Drag to look around'; h.classList.add('on');
      clearTimeout(h.__t); h.__t = setTimeout(function () { h.classList.remove('on'); }, 2200);
    }
    function zButtons() {
      var s = Z ? Z.s : 1, o = det.querySelector('.hxv-zo'), i = det.querySelector('.hxv-zi');
      if (o) o.disabled = s <= 1.001; if (i) i.disabled = s >= 3.999;
    }
    function zStart() {
      if (Z) return true;
      var fig = zFig(), st = det.querySelector('.hxv-stage'), src = fig && fig.querySelector('img'); if (!src || !st) return false;
      var lay = ctx.el('<div class="hxv-zl"><img alt="" draggable="false"></div>'), im = lay.querySelector('img');
      im.alt = src.alt; im.src = src.currentSrc || src.src;
      st.appendChild(lay); det.classList.add('hxv-zoomed');
      Z = { s: 1, x: 0, y: 0, img: im, lay: lay };
      /* the full-size original, swapped in once it has loaded */
      var o = src.getAttribute('data-o');
      if (o && o !== im.src) { var big = new Image(); big.decoding = 'async'; big.onload = function () { if (Z && Z.img === im) { im.src = o; zDraw(); } }; big.src = o; }
      zWireLayer(lay);
      return true;
    }
    function zEnd() {
      if (!Z) return;
      if (Z.lay.parentNode) Z.lay.parentNode.removeChild(Z.lay);
      Z = null; det.classList.remove('hxv-zoomed'); zButtons();
      var h = det.querySelector('.hxv-zhint'); if (h) h.classList.remove('on');
    }
    /* zoom to s around a point (px, py from the stage's middle) */
    function zTo(s, px, py) {
      s = Math.max(1, Math.min(4, s));
      if (s <= 1.001) { zEnd(); return; }
      if (!zStart()) return;
      var k = s / Z.s; px = px || 0; py = py || 0;
      Z.x = px - (px - Z.x) * k; Z.y = py - (py - Z.y) * k; Z.s = s;
      zDraw(); zButtons(); zHint();
    }
    function zMid(e) { var b = zBox(); return { x: e.clientX - b.left - b.width / 2, y: e.clientY - b.top - b.height / 2 }; }
    function zStep(d) {
      var s = Z ? Z.s : 1, n = s;
      if (d > 0) { for (var i = 0; i < ZSTEPS.length; i++) if (ZSTEPS[i] > s + 0.01) { n = ZSTEPS[i]; break; } }
      else { for (var j = ZSTEPS.length - 1; j >= 0; j--) if (ZSTEPS[j] < s - 0.01) { n = ZSTEPS[j]; break; } }
      if (Z) Z.img.style.transition = 'transform .18s ease'; zTo(n, 0, 0);
      if (Z) setTimeout(function () { if (Z) Z.img.style.transition = ''; }, 200);
    }
    /* dragging and pinching on the zoomed layer */
    function zWireLayer(lay) {
      var pts = {}, last = null;
      function list() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
      lay.addEventListener('pointerdown', function (e) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { lay.setPointerCapture(e.pointerId); } catch (er) {} last = { x: e.clientX, y: e.clientY }; lay.classList.add('drag'); e.preventDefault(); });
      lay.addEventListener('pointermove', function (e) {
        if (!pts[e.pointerId] || !Z) return;
        pts[e.pointerId] = { x: e.clientX, y: e.clientY };
        /* two fingers: the stage's pinch handles it */
        if (list().length >= 2) { last = null; return; }
        if (last) { Z.x += e.clientX - last.x; Z.y += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; zDraw(); }
      });
      function up(e) { delete pts[e.pointerId]; var L = list(); last = L.length === 1 ? L[0] : null; if (!L.length) lay.classList.remove('drag'); }
      lay.addEventListener('pointerup', up); lay.addEventListener('pointercancel', up);
      /* a double-tap or double-click on a zoomed photo zooms back out */
      lay.addEventListener('dblclick', function () { if (Z) { Z.img.style.transition = 'transform .18s ease'; } zEnd(); });
    }
    /* the carousel: a pinch or a double-tap starts zooming; the scroll
       wheel (or a trackpad pinch) zooms on computers */
    function zWire() {
      Z = null; zButtons();
      var st = det.querySelector('.hxv-stage'); if (!st) return;
      st.appendChild(ctx.el('<div class="hxv-zhint" aria-live="polite"></div>'));
      st.addEventListener('wheel', function (e) {
        if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; /* a sideways swipe on the trackpad still changes photos */
        e.preventDefault();
        var m = zMid(e), s = Z ? Z.s : 1;
        zTo(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), m.x, m.y);
      }, { passive: false });
      var t0 = 0, tp = null, pin = null, waiting = 0;
      /* a pinch, on the photo or already zoomed in */
      st.addEventListener('touchstart', function (e) {
        if (e.target.closest('button,a')) return;
        if (e.touches.length === 2) { var a = e.touches[0], b = e.touches[1]; pin = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, s: Z ? Z.s : 1 }; clearTimeout(waiting); waiting = 0; }
      }, { passive: true });
      st.addEventListener('touchmove', function (e) {
        if (!pin || e.touches.length !== 2) return;
        e.preventDefault();
        var a = e.touches[0], b = e.touches[1], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s = pin.s * d / pin.d;
        if (!Z && s < 1.04) return;
        var m = zMid({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 });
        zTo(s, m.x, m.y);
        if (!Z) pin = null;
      }, { passive: false });
      st.addEventListener('touchend', function (e) {
        if (e.touches.length < 2) pin = null;
        if (Z || e.changedTouches.length !== 1 || e.target.closest('button,a')) return;
        var t = e.changedTouches[0], now = Date.now();
        if (tp && now - t0 < 300 && Math.hypot(t.clientX - tp.x, t.clientY - tp.y) < 30) {
          clearTimeout(waiting); waiting = 0; tp = null; e.preventDefault();
          var m = zMid(t); zTo(2.5, m.x, m.y); return;
        }
        t0 = now; tp = { x: t.clientX, y: t.clientY };
      });
      /* on a touch screen a single tap waits a moment, in case it's a double-tap */
      var car = st.querySelector('.hxp-car');
      if (car) car.addEventListener('click', function (e) {
        if (Z) { e.stopImmediatePropagation(); return; }
        if (!(window.matchMedia && matchMedia('(hover: none)').matches)) return;
        e.stopImmediatePropagation();
        if (waiting) return;
        var n = car.querySelectorAll('figure').length;
        waiting = setTimeout(function () { waiting = 0; if (!Z && n > 1) goPhoto(car, (at(car) + 1) % n, true); }, 300);
      }, true);
    }
    /* the viewer's side arrows, a swipe and the arrow keys: the whole next
       or previous post (Dec 15) */
    function stepPost(d) {
      if (Z) zEnd();
      var j = cur + d;
      if (j >= 0 && j < P.length) showView(j, 0);
    }
    /* the pill: this post's photos, round and round */
    function stepPhoto(d) {
      if (Z) zEnd();
      var car = det.querySelector('.hxp-car'), n = P[cur].ph.length; if (!car || n < 2) return;
      goPhoto(car, (at(car) + d + n) % n, true);
    }
    /* the pill hugs the bottom edge of the photo showing: the same small
       gap under a tall, square or wide photo (Toby: "if i still see that
       GAP, I WILL POINT THAT OUT!") */
    function placePc(k) {
      var w = det.querySelector('.hxv-pcw'), st = det.querySelector('.hxv-stage'); if (!w || !st) return;
      var ims = st.querySelectorAll('.hxp-car img'), im = ims[Math.max(0, Math.min(ims.length - 1, k || 0))]; if (!im) return;
      var sr = st.getBoundingClientRect(), r = im.getBoundingClientRect(), bottom = r.bottom;
      /* the photo sits on the bottom of its box (photos.css), so its edge is the box's */
      w.style.top = Math.round(Math.max(0, Math.min(bottom - sr.top + 8, sr.height - w.offsetHeight))) + 'px';
    }
    window.addEventListener('resize', function () { if (built === 'view') placePc(stepK); });
    function step(d) {
      if (Z) zEnd();
      var p = P[cur], car = det.querySelector('.hxp-car'), k = car ? at(car) : 0;
      if (d > 0 && k < p.ph.length - 1) return goPhoto(car, k + 1, true);
      if (d < 0 && k > 0) return goPhoto(car, k - 1, true);
      var j = cur + d;
      if (j >= 0 && j < P.length) showView(j, d < 0 ? P[j].ph.length - 1 : 0);
    }

    function openPost(i, push, k) {
      cur = i; k = k || 0;
      if (VIEW) showView(i, k);
      else if (M === 'land') showSplit(i, k);
      else {
        if (built !== 'feed') buildFeed();
        var a = det.querySelector('.hxp-post[data-i="' + i + '"]');
        det.scrollTop = a ? a.offsetTop : 0;
        if (a) {
          var ims = a.querySelectorAll('img'), im = ims[k] || ims[0]; if (im) im.removeAttribute('loading');
          /* from the newest card: the feed starts on the photo that was showing */
          var fc = k && a.querySelector('.hxp-car'); if (fc) requestAnimationFrame(function () { goPhoto(fc, k, false); });
        }
      }
      if (!open && push !== false) try { history.pushState({ hxp: 1, i: i }, ''); } catch (e) {}
      open = true;
      det.classList.add('on');
      det.setAttribute('aria-hidden', 'false');
      de.classList.add('hxp-lock');
      setTimeout(function () { var f = det.querySelector(VIEW ? '.hxv-x' : M === 'land' ? '.hxp-arrow:not([disabled]), .hxp-read' : '.hxp-read'); if (f && (VIEW || M === 'land')) f.focus({ preventScroll: true }); }, 320);
    }
    function feedIndex() {
      var best = cur, top = det.getBoundingClientRect().top + 40;
      [].forEach.call(det.querySelectorAll('.hxp-post'), function (a) { if (a.getBoundingClientRect().top <= top) best = +a.getAttribute('data-i'); });
      return best;
    }
    function close() {
      if (!open) return;
      if (built === 'feed') cur = feedIndex();
      open = false;
      det.classList.remove('on');
      det.setAttribute('aria-hidden', 'true');
      de.classList.remove('hxp-lock');
      var t = cur ? root.querySelector('.hxp-tile[data-i="' + cur + '"]') : nshot;
      if (t) {
        var r = t.getBoundingClientRect();
        if (r.top < 56 || r.bottom > innerHeight) window.scrollTo(0, Math.max(0, window.scrollY + r.top - innerHeight / 3));
        try { t.focus({ preventScroll: true }); } catch (e) {}
      }
    }
    /* to the grid, keeping back = where you came from */
    function toGallery() {
      if (deep) { deep = false; close(); try { history.replaceState(null, ''); } catch (e) {} }
      else back();
    }
    /* deep = opened straight from the home screen's Photo widget, so back
       goes back home instead of to the grid (Nov 2, Toby: fewer taps) */
    var deep = false;
    function back() {
      if (deep) { history.back(); return; }                          /* came from the home screen: go home */
      if (history.state && history.state.hxp) history.back(); else close();
    }

    /* Leaving for the post (Read more, or any link in the open post):
       save which post he was on in this history entry, so coming back
       reopens that same photo instead of the grid (Nov 2, Toby). */
    function remember() {
      if (!open) return;
      var i = built === 'feed' ? feedIndex() : cur;
      try { history.replaceState({ hxp: 1, i: i, deep: deep ? 1 : 0 }, ''); } catch (e) {}
    }
    det.addEventListener('click', function (e) { if (e.target.closest('a[href]')) remember(); }, true);
    window.addEventListener('pagehide', remember);

    root.addEventListener('click', function (e) {
      var t = e.target.closest('.hxp-tile');
      if (t && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); openPost(+t.getAttribute('data-i')); return; }
      if (e.target.closest('.hxp-nshot')) { openPost(0, undefined, NN > 1 ? at(ncar) : 0); return; }
      var nk = e.target.closest('[data-nk]'); if (nk) { goPhoto(ncar, +nk.getAttribute('data-nk'), true); return; }
      var pp = e.target.closest('[data-post]'); if (pp) { stepPost(+pp.getAttribute('data-post')); return; }
      var ph = e.target.closest('[data-ph]'); if (ph) { stepPhoto(+ph.getAttribute('data-ph')); return; }
      var s = e.target.closest('[data-step]'); if (s) { step(+s.getAttribute('data-step')); return; }
      if (e.target.closest('[data-close]')) { back(); return; }
      if (e.target.closest('[data-gallery]')) { toGallery(); return; }
      var g = e.target.closest('[data-go]'); if (g) { var j = cur + +g.getAttribute('data-go'); if (j >= 0 && j < P.length) showSplit(j, 0); return; }
      var k = e.target.closest('[data-k]'); if (k) { var car = det.querySelector('.hxp-car'); if (car) goPhoto(car, +k.getAttribute('data-k'), true); }
      var zb = e.target.closest('[data-zoom]'); if (zb) { zStep(+zb.getAttribute('data-zoom')); return; }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.classList && (e.target.classList.contains('hxp-car') || e.target.classList.contains('hxp-nshot')) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); }
    });
    document.addEventListener('keydown', function (e) {
      if (!open || document.querySelector('.hx-sheet.open')) return;
      /* zoomed in: Esc zooms back out first; + and − zoom (Dec 15) */
      if (built === 'view' && !(e.altKey || e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_')) { e.preventDefault(); zStep(e.key === '+' || e.key === '=' ? 1 : -1); return; }
      if (e.key === 'Escape' && Z) { zEnd(); return; }
      if (Z && /^(ArrowRight|ArrowLeft|j|k)$/.test(e.key)) return;
      if (e.key === 'Escape') back();
      /* J = next, K = previous, like the arrow keys (Nov 3) */
      else if ((built === 'split' || built === 'view') && !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) && /^(ArrowRight|ArrowLeft|j|k)$/.test(e.key)) { e.preventDefault(); (built === 'view' ? stepPost : step)(e.key === 'ArrowRight' || e.key === 'j' ? 1 : -1); }
    });
    /* the app bar's back button closes the post first */
    ctx.bar.addEventListener('click', function (e) {
      if (open && e.target.closest('.hb-back')) { e.preventDefault(); e.stopPropagation(); back(); }
      /* the Photos icon and name: close the photo and show the grid, even
         when it came from the home screen (Nov 3, Toby: "how do I go back
         to the Photos home page?"). Back from the grid still goes home. */
      else if (open && e.target.closest('.hb-app')) {
        e.preventDefault(); e.stopPropagation();
        toGallery();
      }
    }, true);
    window.addEventListener('popstate', function (e) {
      if (e.state && e.state.hxp) { if (!open) openPost(e.state.i || 0, false); }
      else close();
    });
    /* turning the phone or unfolding swaps the layout */
    var rz = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      if (Z) zDraw();
      rz = setTimeout(function () {
        var m = mode(); if (m === M) return;
        var wasFeed = built === 'feed';
        if (open && wasFeed) cur = feedIndex();
        M = m; root.setAttribute('data-mode', m);
        if (!open) { built = ''; return; }
        if (VIEW) showView(cur, stepK);
        else if (m === 'land') showSplit(cur, 0);
        else { if (!wasFeed) buildFeed(); openPost(cur, false); }
      }, 120);
    });
    /* back on this page after a reload with the feed still in history */
    if (history.state && history.state.hxp) { deep = !!history.state.deep; openPost(Math.min(P.length - 1, history.state.i || 0), false); }
    /* /photo/#post=/2026/...: open that post right away (the home screen's
       Photo widget links here, so one tap shows the photo) */
    else {
      var hm = location.hash.match(/^#post=(.+)$/);
      if (hm) {
        var want = decodeURIComponent(hm[1]);
        for (var q = 0; q < P.length; q++) if (P[q].u === want) {
          deep = true;
          try { history.replaceState({ hxp: 1, i: q, deep: 1 }, '', location.pathname + location.search); } catch (e) {}
          openPost(q, false);
          break;
        }
        /* Dec 13 (Toby: "I had to refresh to show up"): a photo newer than
           this copy of the page isn't in it yet, so the page is asked for
           again, fresh from the site, once */
        if (q === P.length && !/[?&]fresh=/.test(location.search)) {
          location.replace(location.pathname + location.search + (location.search ? '&' : '?') + 'fresh=' + Date.now() + location.hash);
        }
      }
    }
  };
})();
