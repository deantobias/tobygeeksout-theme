/* ---------- Memories app (/memories/), Nov 26, 2026 (Toby, mockups v250-v279) ----------
   His On This Day posts as a journal.
   Desktops, laptops and iPads held sideways: the Index on the desk at the
     left (today's memory on a sticky note, the filters, then every memory
     by month), and a hardcover journal at the right. Tap the cover, the
     note or a memory: the cover swings open to that memory's page; Newer
     and Older (or the arrow keys, or a swipe) turn the page.
   Phones and iPads held upright: just the journal. "Tap to open" opens it
     to the Index, written on the inside page; tap a memory to turn to its
     page; "Index" (or Back) goes back to the list.
   A page: the photo as a taped polaroid with the day it was taken written
     on it (a stack when the post has more photos), a little map beside it,
     then "N years ago", the place with a map pin, the title and his words,
     all handwritten on the ruled lines; the permalink with the day it was
     posted, Newer and Older. Tap the polaroid for the whole photo.
   Night (Hutch's dark sky): the desk, the Index and the cover go dark; the
     page stays paper, a little softer.
   /memories/#post=/2026/11/25/...: opens that memory's page right away
     (the home screen's On This Day card links here); Back goes home.
   Data: partials/hutch-data/memories.html. */
(function () {
  window.HutchApps = window.HutchApps || {};
  HutchApps.memories = function (ctx) {
    var D = ctx.data;
    if (!D || !D.posts || !D.posts.length) return; /* no data: keep the Traditional page */
    var P = D.posts, esc = ctx.esc, de = document.documentElement, CALM = !!ctx.calm;

    var IC = {
      link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
      markdown: '<g transform="translate(0 4.62) scale(.11538)"><path d="M15 0h178a15 15 0 0 1 15 15v98a15 15 0 0 1-15 15H15A15 15 0 0 1 0 113V15A15 15 0 0 1 15 0zM30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0l-30-33h20V30h20v35h20z" style="fill:currentColor;fill-rule:evenodd;stroke:none"/></g>',
      l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      big: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
      stack: '<rect x="7" y="7" width="13" height="13" rx="1.5"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
      book: '<path d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1v13c-2.5-1-6-1-9 1-3-2-6.5-2-9-1z"/><path d="M12 6.5v13"/>',
      ig: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>'
    };
    function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
    /* the map pin by the place (Nov 26, Toby: "a map pin like on maps") */
    var PIN = '<svg class="hxm-pin" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="hxmPinG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9744C"/><stop offset=".55" stop-color="#C8402A"/><stop offset="1" stop-color="#93290F"/></linearGradient></defs>' +
      '<ellipse cx="16" cy="29.6" rx="5.5" ry="1.6" fill="rgba(38,42,54,.22)"/><path d="M16 29C16 29 6.5 19.8 6.5 12.5a9.5 9.5 0 0 1 19 0C25.5 19.8 16 29 16 29z" fill="url(#hxmPinG)" stroke="#fff" stroke-width="1.4"/>' +
      '<circle cx="16" cy="12.4" r="3.6" fill="#fff"/><path d="M10.6 8.6a6.6 6.6 0 0 1 4-3.1" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".55"/></svg>';
    /* a drawn map, for a place with no spot to show */
    var DRAWN = '<svg class="hxm-drawn" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="120" fill="#EEF0E6"/><path d="M-5 84 C25 76 50 94 80 82 S110 66 125 70" stroke="#BCD6EA" stroke-width="11" fill="none"/><g stroke="#fff" stroke-width="6"><path d="M0 34H120M0 104H120M28 0V120M84 0V120"/></g><g stroke="#F3DCAE" stroke-width="7"><path d="M-5 12 L125 54"/></g><g fill="#DDE7D3"><rect x="36" y="42" width="40" height="24" rx="3"/><rect x="92" y="8" width="26" height="20" rx="3"/><rect x="2" y="44" width="20" height="22" rx="3"/></g></svg>';
    var MPIN = '<svg class="hxm-mpin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" fill="#C8402A" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg>';

    /* Micro.blog's resizer for his uploads; the original if it fails */
    function sz(src, w) { return /cdn\.uploads\.micro\.blog/.test(src) ? 'https://cdn.micro.blog/photos/' + w + 'x/' + encodeURIComponent(src) : src; }
    function img(ph, w, alt, lazy) {
      /* Dec 23: a description Toby wrote marks the photo for its ALT badge (tgo-alt.js) */
      return '<img src="' + esc(sz(ph.s, w)) + '" data-o="' + esc(ph.s) + '" alt="' + esc(alt || '') + '"' + (ph.a && alt === ph.a ? ' data-alt="1"' : '') + (lazy ? ' loading="lazy"' : '') + ' decoding="async" draggable="false">';
    }

    /* today, the reader's own day */
    var now = new Date(), TODAY = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    var TI = -1; for (var q0 = 0; q0 < P.length; q0++) if (P[q0].d === TODAY) { TI = q0; break; }
    function years(p) { return p.y ? p.y + (p.y === 1 ? ' year' : ' years') + ' ago' : ''; }
    /* Nov 26 (Toby): just the place, not the city after it ("John Marshall Park",
       not "John Marshall Park, Washington, DC"); the check-in's name can't be edited */
    function place(p) {
      if (p.ln) return String(p.ln).split(',')[0].replace(/[\s.;]+$/, '').trim();
      /* Nov 29 (Toby): no check-in, but map boxes in the post: their names */
      return (maps(p) || []).map(function (m) { return m.n; }).filter(Boolean).join(' · ');
    }
    /* Nov 29 (Toby): the map boxes he puts in a post himself (not a
       check-in), two at most, each with its own spot and link */
    function maps(p) {
      if (!p.mp || !p.mp.length) return null;
      return p.mp.slice(0, 2).map(function (m) {
        var la = parseFloat(m.la), lo = parseFloat(m.lo);
        return { n: String(m.n || '').split(',')[0].trim(), u: m.u, sp: isFinite(la) && isFinite(lo) && Math.abs(la) <= 85 ? [la, lo] : null };
      });
    }
    /* the spot: from the check-in, or from its OpenStreetMap link */
    function spot(p) {
      var la = parseFloat(p.la), lo = parseFloat(p.lo);
      if (!(isFinite(la) && isFinite(lo)) && p.lu) {
        var m1 = /[?&]mlat=(-?[\d.]+)/.exec(p.lu), m2 = /[?&]mlon=(-?[\d.]+)/.exec(p.lu);
        if (m1 && m2) { la = parseFloat(m1[1]); lo = parseFloat(m2[1]); }
      }
      return isFinite(la) && isFinite(lo) && Math.abs(la) <= 85 ? [la, lo] : null;
    }
    function mapUrl(p, s) {
      if (p.lu) return p.lu;
      if (s) return 'https://www.openstreetmap.org/?mlat=' + s[0] + '&mlon=' + s[1] + '#map=16/' + s[0] + '/' + s[1];
      return 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(place(p));
    }
    /* the little map: OpenStreetMap tiles around the spot (zoom 16, drawn at
       half size so they stay sharp), the spot in the middle */
    function tiles(s) {
      var z = 16, n = Math.pow(2, z), T = 128;
      var fx = (s[1] + 180) / 360 * n, r = s[0] * Math.PI / 180;
      var fy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
      var tx = Math.floor(fx), ty = Math.floor(fy), ox = (fx - tx) * T, oy = (fy - ty) * T, h = '';
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var x = ((tx + dx) % n + n) % n, y = ty + dy;
        if (y < 0 || y >= n) continue;
        h += '<img src="https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png" alt="" loading="lazy" decoding="async" draggable="false" style="left:' + ((dx + 1) * T) + 'px;top:' + ((dy + 1) * T) + 'px">';
      }
      return '<span class="hxm-tiles" style="--ox:' + (T + ox).toFixed(1) + 'px;--oy:' + (T + oy).toFixed(1) + 'px">' + h + '</span>';
    }

    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var BANDS = [['all', 'All', function () { return true; }], ['a', '1–5 years ago', function (p) { return p.y >= 1 && p.y <= 5; }],
      ['b', '6–10 years ago', function (p) { return p.y >= 6 && p.y <= 10; }], ['c', 'More than 10', function (p) { return p.y > 10; }]];
    var shown = BANDS.filter(function (b, j) { return !j || P.some(b[2]); });

    /* ---------- the Index ---------- */
    function note() {
      var F = TI >= 0 ? P[TI] : P[0], ph = F.ph && F.ph[0];
      var thumb = ph ? '<span class="hxm-nph">' + img(ph, 400, '') + '</span>' : '';
      if (TI >= 0) {
        return '<button type="button" class="hxm-note" data-i="' + TI + '">' + thumb + '<span class="hxm-ntx">' +
          '<span class="hxm-ny">' + esc(F.y ? years(F) + ' today' : 'On this day') + '</span><span class="hxm-nt">' + esc(F.t) + '</span>' +
          '<span class="hxm-ngo">Open today’s page</span></span></button>';
      }
      /* Nov 26 (Toby): a day with no memory says so, and offers the latest one */
      return '<button type="button" class="hxm-note none" data-i="0">' + thumb + '<span class="hxm-ntx">' +
        '<span class="hxm-ny">No memory for today yet</span><span class="hxm-nl">Latest memory, ' + esc(F.dl.replace(/,\s*\d{4}$/, '')) + '</span>' +
        '<span class="hxm-nt">' + esc(F.t) + '</span><span class="hxm-ngo">Open it</span></span></button>';
    }
    function toc(band) {
      var test = (BANDS.filter(function (b) { return b[0] === band; })[0] || BANDS[0])[2], h = '', key = '';
      /* Dec 1 (Toby): the memory on the sticky note isn't listed again below it */
      var top = TI >= 0 ? TI : 0;
      P.forEach(function (p, j) {
        if (j === top || !test(p)) return;
        var k = p.d.slice(0, 7);
        if (k !== key) {
          key = k;
          var yy = +k.slice(0, 4);
          h += '<h3 class="hxm-mon">' + MON[+k.slice(5, 7) - 1] + (yy !== now.getFullYear() ? ' ' + yy : '') + '</h3>';
        }
        /* Nov 26 (Toby, mockup v284): each day as a little tear-off calendar */
        h += '<button type="button" class="hxm-row" data-i="' + j + '"><span class="hxm-rd" aria-hidden="true"><b>' + MON[+p.d.slice(5, 7) - 1].slice(0, 3) + '</b><i>' + (+p.d.slice(8, 10)) + '</i></span>' +
          '<span class="hxm-rt">' + esc(p.t) + '</span><span class="hxm-ry">' + (p.y ? p.y + (p.y === 1 ? ' year' : ' years') : '') + '</span></button>';
      });
      return h || '<p class="hxm-none">No memories from then yet.</p>';
    }
    var idx = ctx.el('<section class="hxm-idx" aria-label="Index">' +
      '<div class="hxm-ih"><h2>Index</h2><span>' + P.length + (P.length === 1 ? ' memory' : ' memories') + '</span></div>' + note() +
      (shown.length > 2 ? '<div class="hxm-filters" role="group" aria-label="Show memories from">' + shown.map(function (b, j) {
        return '<button type="button" data-band="' + b[0] + '" aria-pressed="' + (j ? 'false' : 'true') + '">' + b[1] + '</button>';
      }).join('') + '</div>' : '') +
      '<nav class="hxm-toc" aria-label="Memories">' + toc('all') + '</nav></section>');

    /* ---------- the desk and the journal ---------- */
    var root = ctx.el('<div class="hx-mem"><div class="hxm-desk"><div class="hxm-book">' +
      '<article class="hxm-leaf hxm-pg" aria-label="Memory"></article>' +
      '<section class="hxm-leaf hxm-ixp" aria-label="Index"></section>' +
      '<div class="hxm-leaf hxm-cover" role="button" tabindex="0" aria-label="Open the Memories journal"><span class="hxm-ctl" aria-hidden="true">Memories</span>' +
        '<span class="hxm-hint" aria-hidden="true">' + ic('book') + 'Tap to open</span><span class="hxm-band" aria-hidden="true"></span></div>' +
      '<span class="hxm-ribbon" aria-hidden="true"></span></div></div>' +
      '<div class="hxm-lb" role="dialog" aria-modal="true" aria-label="Photo" hidden><button type="button" class="hxm-lbx">Close</button>' +
        '<button type="button" class="hxm-lbp" aria-label="Previous photo">' + ic('l') + '</button><img alt=""><button type="button" class="hxm-lbn" aria-label="Next photo">' + ic('r') + '</button>' +
        '<div class="hxm-lbc"></div><div class="hxm-lbk" aria-live="polite"></div></div></div>');
    root.classList.add('shut');
    /* Nov 29 (Toby, mockups v316-v318): "Aa" on a memory page switches the
       handwriting to his regular reading font (70s or Modern, as he picked),
       for readers who find script hard to read. Kept in their browser. */
    var typed = false;
    try { typed = localStorage.getItem('hxm-typed') === '1'; } catch (e) {}
    root.classList.toggle('typed', typed);
    /* it lives in the app bar, beside the bunny, while a memory is open
       (the polaroid and maps fill the page's corners) */
    /* Dec 15 (Toby, mockup v337): the same Aa now opens a small menu with
       Memories' own text size (100, 110, 120) above Handwriting / Typed */
    var aaB = ctx.el('<button type="button" class="hb-btn hb-aa" aria-label="Text size and writing" title="Text size and writing" aria-haspopup="dialog" aria-expanded="false" hidden><span aria-hidden="true">Aa</span></button>');
    function aaSync() { aaB.classList.toggle('on', typed); }
    aaSync();
    ctx.bar.insertBefore(aaB, ctx.bar.querySelector('.hb-home'));
    function setTyped(v) {
      typed = v; root.classList.toggle('typed', v);
      try { if (v) localStorage.setItem('hxm-typed', '1'); else localStorage.removeItem('hxm-typed'); } catch (e) {}
      aaSync();
      if (cur >= 0) { sizes(); snap(); fitShot(); }
    }
    aaB.addEventListener('click', function () {
      if (window.hutchTS) window.hutchTS.menu(aaB, { rows: ['mem'], mem: true, typed: typed, onTyped: setTyped }); else setTyped(!typed);
    });
    /* a new text size: the ruled lines spread to fit the bigger words */
    window.addEventListener('hx-ts', function () { if (cur >= 0) { sizes(); snap(); fitShot(); } });
    var desk = root.querySelector('.hxm-desk'), book = root.querySelector('.hxm-book'), pg = root.querySelector('.hxm-pg'),
      ixp = root.querySelector('.hxm-ixp'), cover = root.querySelector('.hxm-cover'), ribbon = root.querySelector('.hxm-ribbon'), lb = root.querySelector('.hxm-lb');
    document.body.appendChild(root);
    document.body.appendChild(lb); /* above the app bar */
    de.classList.add('hxm-on');
    ctx.own();

    /* Dec 11 (Toby, mockup v1-polaroid-shape): the polaroid takes its photo's
       own shape, from 4:5 (tall) to 3:2 (wide), so almost the whole photo
       shows; only odd shapes get trimmed a little. The stacked prints
       behind it match. Kept per photo so a page drawn again has it. */
    var AR = {};
    function arOf(ph) { return ph && AR[ph.s] ? AR[ph.s] : 0; }
    root.addEventListener('load', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG' || !t.closest('div.hxm-ph') || !t.naturalWidth) return;
      var r0 = t.naturalWidth / t.naturalHeight, r = Math.round(Math.max(0.75, Math.min(16 / 9, r0)) * 1000) / 1000, o = t.getAttribute('data-o');
      /* past 3:4 or 16:9 (a screenshot, a panorama) the whole photo fits inside, with polaroid paper around it */
      t.classList.toggle('fit', Math.abs(r0 - r) > 0.02);
      var shot = t.closest('.hxm-shot'); if (!shot || Math.abs((AR[o] || 0) - r) < 0.01 && shot.style.getPropertyValue('--ar')) return;
      AR[o] = r; shot.style.setProperty('--ar', r);
      if (cur >= 0 && shot.closest('.hxm-pg') === pg) { sizes(); snap(); fitShot(); }
    }, true);
    /* a resized photo that will not load falls back to the original; a map
       that will not load becomes the drawn one */
    root.addEventListener('error', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG') return;
      if (t.getAttribute('data-o') && t.src !== t.getAttribute('data-o')) { t.src = t.getAttribute('data-o'); return; }
      var tl = t.closest('.hxm-tiles');
      if (tl && !tl.getAttribute('data-x')) { tl.setAttribute('data-x', '1'); tl.outerHTML = DRAWN; }
    }, true);
    /* the browser bar matches the desk */
    function tint() {
      var m = document.querySelector('meta[name="theme-color"]');
      if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
      m.setAttribute('content', de.classList.contains('hx-dark') ? '#1C1A18' : '#F3ECE1');
    }
    tint(); setInterval(tint, 20000);

    /* ---------- the layout: desk (Index + journal) or journal only ---------- */
    var mode = '';
    function layout() {
      var w = innerWidth, h = innerHeight;
      var m = w < 760 || (h > w && w < 1100) ? 'one' : (h < 560 ? 'one' : 'desk');
      var short = h < 560 && w > h;
      root.classList.toggle('short', short);
      root.classList.toggle('tab', m === 'one' && h > w && w >= 600);
      if (m === mode) return;
      mode = m; root.setAttribute('data-mode', m);
      if (m === 'one') ixp.appendChild(idx); else desk.insertBefore(idx, book);
    }
    layout();

    /* ---------- a page ---------- */
    var cur = -1, lh = 32, warmT = 0;
    /* his words without a "View on Instagram" link of their own; the link comes back separately */
    function ig(p) {
      if (!p.h) return { h: '', ig: '' };
      var d = document.createElement('div'), url = '';
      d.innerHTML = p.h;
      [].forEach.call(d.querySelectorAll('a[href]'), function (a) {
        var href = a.getAttribute('href') || '', t = (a.textContent || '').replace(/\s+/g, ' ').trim();
        if (/instagram\.com/i.test(href) && /^▶?\s*view (this )?(post |photo )?on instagram$/i.test(t)) { if (!url) url = href; a.parentNode.removeChild(a); }
      });
      [].forEach.call(d.querySelectorAll('p,li,blockquote'), function (e) { if (!e.textContent.replace(/[\s\u00a0▶]+/g, '') && !e.querySelector('img,a')) e.parentNode.removeChild(e); });
      var h = d.innerHTML.replace(/(\s|&nbsp;|<br\s*\/?>)+$/i, '').trim();
      return { h: h, ig: url };
    }
    /* Dec 11 (Toby, mockup v3-photo-print): an old camera's orange date
       stamp in the photo's corner, the day it was taken: '16 12 11 */
    function stamp(p) {
      var m = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/.exec(p.tk || p.dl || ''); if (!m) return '';
      var mo = ('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[1]) / 3) + 1; if (mo < 1) return '';
      return '<span class="hxm-stamp" aria-hidden="true">\'' + m[3].slice(2) + ' ' + ('0' + mo).slice(-2) + ' ' + ('0' + m[2]).slice(-2) + '</span>';
    }
    function pageHTML(i) {
      var p = P[i], ph = p.ph || [], n = ph.length, s = '', pl = place(p), sp = pl ? spot(p) : null;
      for (var k = Math.min(n, 3) - 1; k >= 1; k--) s += '<span class="hxm-ph hxm-b' + k + '" aria-hidden="true">' + img(ph[k], 800, '', true) + '<span class="hxm-cap">&nbsp;</span></span>';
      /* Dec 27, 2026: the print is a plain box now. It used to be a button
         with the ALT badge inside it, and a button can't hold another one
         (keyboards and screen readers get lost). A see-through button
         (.hxm-open) covers the print to open the photo, and tgo-alt.js puts
         the ALT button beside it. Looks the same. */
      s += '<div class="hxm-ph" data-k="0"><button type="button" class="hxm-open" aria-label="' + esc('See the whole photo' + (n > 1 ? ', 1 of ' + n : '')) + '"></button><i class="hxm-tape" aria-hidden="true"></i>' +
        (n ? img(ph[0], 800, ph[0].a || p.t) : '<span class="hxm-blank">' + esc(p.t) + '</span>') +
        '<span class="hxm-cap">' + esc(p.tk || p.dl) + '</span>' + (n ? stamp(p) + '<span class="hxm-exp" aria-hidden="true">' + ic('big') + '</span>' : '') + (n > 1 ? '<span class="hxm-cnt">' + ic('stack') + n + ' photos</span>' : '') + '</div>';
      var ms = !p.ln && maps(p), chip;
      if (ms && ms.length > 1) {
        /* Nov 29 (Toby): two places, two little maps stacked like prints,
           the first one on top; each is named and opens its own map */
        chip = ms.map(function (m, k) {
          return '<a class="hxm-map hxm-m' + k + '" href="' + esc(m.u) + '" target="_blank" rel="noopener" aria-label="' + esc('Map of ' + (m.n || 'place ' + (k + 1))) + '">' +
            '<span class="hxm-mbox">' + (m.sp ? tiles(m.sp) : DRAWN) + MPIN + (m.sp ? '<span class="hxm-osm">© OpenStreetMap</span>' : '') + '</span>' +
            '<span class="hxm-mcap">' + esc(m.n || 'Map') + '</span></a>';
        }).join('');
      } else {
        if (ms) { sp = ms[0].sp; p = Object.create(p); p.lu = ms[0].u; }
        chip = pl ? '<a class="hxm-map" href="' + esc(mapUrl(p, sp)) + '" target="_blank" rel="noopener" aria-label="' + esc('Map of ' + pl) + '">' +
          '<span class="hxm-mbox">' + (sp ? tiles(sp) : DRAWN) + MPIN + '</span><span class="hxm-mcap">' + (sp ? '© OpenStreetMap' : 'Map') + '</span></a>' : '';
      }
      /* Nov 26 (Toby): "View on Instagram" goes in the bottom bar, not on its own
         lines, so a page only scrolls when there are more words to read */
      var w = ig(p), words = w.h ? '<div class="hxm-wd hxm-html">' + w.h + '</div>' : (p.x ? '<div class="hxm-wd"><p>' + esc(p.x.replace(/\s*▶?\s*view (this )?(post |photo )?on instagram\s*$/i, '')) + '</p></div>' : '<div class="hxm-wd"></div>');
      var nav = '<button type="button" class="hxm-nv" data-go="-1" aria-label="Newer memory"' + (i === 0 ? ' disabled' : '') + '>' + ic('l') + '<span>Newer</span></button>' +
        '<button type="button" class="hxm-nv o" data-go="1" aria-label="Older memory"' + (i === P.length - 1 ? ' disabled' : '') + '><span>Older</span>' + ic('r') + '</button>';
      return '<div class="hxm-in"><button type="button" class="hxm-back" data-a="index">' + ic('l') + 'Index</button>' +
        '<div class="hxm-shot' + (chip ? '' : ' solo') + (n > 1 ? ' multi' : '') + (ms && ms.length > 1 ? ' two' : '') + '"' + (arOf(ph[0]) ? ' style="--ar:' + arOf(ph[0]) + '"' : '') + '>' + s + chip + '</div>' +
        '<div class="hxm-ya">' + esc(years(p) || 'On this day') + '</div>' +
        /* Nov 26 (Toby): the Instagram link sits at the end of the place's line */
        (pl || w.ig ? '<div class="hxm-pl">' + (pl ? PIN + '<span class="hxm-plt">' + esc(pl) + '</span>' : '') +
          (w.ig ? '<a class="hxm-ig" href="' + esc(w.ig) + '" target="_blank" rel="noopener" aria-label="View on Instagram" title="View on Instagram">' + ic('ig') + '<span>Instagram</span></a>' : '') + '</div>' : '') +
        '<h1 class="hxm-tt" tabindex="-1">' + esc(p.t) + '</h1>' + words + '</div>' +
        '<div class="hxm-tb"><a class="hxm-perma" href="' + esc(p.u) + '" aria-label="' + esc('Permalink, posted ' + p.dl) + '">' + ic('link') + '<time datetime="' + esc(p.d) + '">' + esc(p.dl) + '</time></a>' +
        /* Dec 6 (Toby): the memory in Readdown, his clean reader */
        (window.tgoRdLink && tgoRdLink(p.u) ? '<a class="hxm-perma hxm-rdn" href="' + esc(tgoRdLink(p.u)) + '" aria-label="Read this memory in Readdown, the clean reader"><svg class="rd-mark" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg><span>Readdown</span></a>' : '') +
        /* Dec 2 (Toby): the post's Markdown copy in BonBon. Dec 6 (Toby): after
           Readdown, says BonBon, no dog icon (like the post pages) */
        (ctx.md && ctx.md(p.u) ? '<a class="hxm-perma hxm-md" href="' + esc(ctx.md(p.u)) + '" target="_blank" rel="noopener" aria-label="Read this post as Markdown in BonBon (opens in a new tab)" title="Opens in BonBon, the Markdown browser">' + ic('markdown') + '<span>BonBon</span></a>' : '') +
        '<nav class="hxm-nav" aria-label="More memories">' + nav + '</nav></div>';
    }
    /* the ruled lines: one line height for the page, from its height */
    function sizes() {
      var h = pg.clientHeight || 600, one = mode === 'one', short = root.classList.contains('short');
      lh = short ? 26 : Math.max(one ? 28 : 30, Math.min(40, Math.round(h / (one ? 24 : 21))));
      /* Aa text size (Dec 15): wider lines for bigger words */
      var mts = window.hutchTS ? window.hutchTS.mem() : 1; if (mts > 1) lh = Math.round(lh * mts);
      pg.style.setProperty('--lh', lh + 'px');
      var L = h / lh, phl;
      if (short) {
        var tb = pg.querySelector('.hxm-tb');
        phl = Math.max(3, Math.floor((h - (tb ? tb.offsetHeight : 64) - lh) / lh - 1.9));
      } else if (one && !root.classList.contains('tab')) {
        /* Dec 8 (Toby): phones: the photo as big as the page's width allows
           (room kept for the map that hangs off its right side), and never
           more than about 4 in 10 of the page's height */
        var W = pg.clientWidth || 360, shot = pg.querySelector('.hxm-shot'), solo = !shot || shot.classList.contains('solo');
        var pw = solo ? W * 0.84 - 20 : W - 36 - lh * 3.6, ar = shot && parseFloat(shot.style.getPropertyValue('--ar')) || 4 / 3;
        /* Dec 11: a wide photo is as wide as the page allows (so a bit
           shorter); a tall one tops out at 4 in 10 of the page */
        phl = Math.max(L < 22 ? 4 : 5, Math.min(Math.floor(pw / ar / lh), Math.floor(L * 0.42)));
        pg.style.setProperty('--pmax', Math.round(pw) + 'px');
      } else {
        /* Dec 12 (Toby: "can you make it bigger"): on tablets, laptops and
           desktops the print takes over 4 in 10 of the page's height (a bit
           less on short laptops, so the words still show; it used to
           stop at 4 to 7 lines and leave empty ruled lines under the words),
           and a wide one is only as wide as the page allows */
        var W2 = pg.clientWidth || 560, shot2 = pg.querySelector('.hxm-shot'), solo2 = !shot2 || shot2.classList.contains('solo');
        var pw2 = solo2 ? W2 - 96 : W2 - 96 - lh * 3.6, ar2 = shot2 && parseFloat(shot2.style.getPropertyValue('--ar')) || 4 / 3;
        phl = Math.max(L < 18 ? 4 : L < 19 ? 5 : L < 23 ? 6 : 7, Math.min(Math.floor(pw2 / ar2 / lh), Math.floor(L * (L < 20 ? 0.36 : 0.44))));
      }
      pg.style.setProperty('--phl', phl);
    }
    /* every line of writing sits on a ruled line (Nov 26, Toby) */
    var tailC = null;
    function tails(e) {
      try {
        tailC = tailC || document.createElement('canvas').getContext('2d');
        var cs = getComputedStyle(e);
        tailC.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        return Math.ceil(tailC.measureText('gjpqy').actualBoundingBoxDescent || parseFloat(cs.fontSize) * 0.25);
      } catch (x) { return 5; }
    }
    function snap() {
      var ya = pg.querySelector('.hxm-ya'), wd = pg.querySelector('.hxm-wd'), inn = pg.querySelector('.hxm-in');
      if (!ya || !wd || !pg.clientHeight) return;
      var els = [ya, pg.querySelector('.hxm-pl'), pg.querySelector('.hxm-tt')].filter(Boolean);
      els.forEach(function (e) { e.style.top = '0px'; }); wd.style.paddingTop = '0px'; ya.style.marginTop = '0px';
      var T = pg.getBoundingClientRect().top, base = ya.getBoundingClientRect().top - T, mg = Math.ceil(base / lh - 0.001) * lh - base;
      ya.style.marginTop = mg + 'px';
      var rt = base + mg + lh;
      pg.style.setProperty('--rt', rt + 'px');
      els.concat([wd]).forEach(function (e) {
        var t = e === wd ? (wd.querySelector('p,li,blockquote') || wd) : e;
        var pr = document.createElement('span'); pr.style.cssText = 'display:inline-block;width:0;height:0';
        t.insertBefore(pr, t.firstChild);
        var off = e === ya ? lh : 0, b = pr.getBoundingClientRect().top - e.getBoundingClientRect().top - off;
        t.removeChild(pr);
        /* handwriting sits on the line, its tails dipping below like real
           writing; typed text sits between two lines (Nov 29, Toby), so its
           baseline rises by the font's tails (g, y, p) plus a little air */
        var sh = Math.round(lh - (typed ? tails(t) + Math.max(3, lh * 0.08) : Math.max(3, lh * 0.12)) - b);
        if (e === wd) wd.style.paddingTop = Math.max(0, sh) + 'px'; else e.style.top = sh + 'px';
      });
      /* the ruled lines run from under the headline to the end of the words (or the bottom of the page) */
      pg.style.setProperty('--rh', Math.max(0, Math.max(inn.scrollHeight, inn.clientHeight) - rt) + 'px');
      if (root.classList.contains('short')) pg.style.setProperty('--sw', Math.round(wd.getBoundingClientRect().left - pg.getBoundingClientRect().left - 8) + 'px');
      fade();
    }
    /* Dec 13 (Toby: "it is a short post, why does it need a scroll?"): on
       tablets, laptops and in app windows, a memory that only just spills
       over gets a smaller photo (a line at a time, down to 6 in 10 of its
       size) so it all fits on the page; a long one still scrolls */
    function fitShot() {
      if (mode === 'one' && !root.classList.contains('tab')) return;
      var inn = pg.querySelector('.hxm-in'); if (!inn) return;
      var phl = parseFloat(pg.style.getPropertyValue('--phl')) || 0, low = Math.max(3, Math.ceil(phl * 0.6));
      var over = inn.scrollHeight - inn.clientHeight;
      if (over <= 0 || phl <= low || Math.ceil(over / lh) > phl - low) return;
      for (var n = 0; n < 8 && phl > low && inn.scrollHeight > inn.clientHeight; n++) { phl--; pg.style.setProperty('--phl', phl); snap(); }
    }
    /* a long post: the whole page scrolls, the photo and all (Nov 26, Toby);
       a soft fade over the bottom shows there's more */
    function fade() {
      var inn = pg.querySelector('.hxm-in'); if (!inn) return;
      var more = inn.scrollHeight > inn.clientHeight + 4;
      pg.classList.toggle('more', more && inn.scrollTop + inn.clientHeight < inn.scrollHeight - 4);
      if (more) inn.setAttribute('tabindex', '0'); else inn.removeAttribute('tabindex');
    }
    var fitT = 0;
    function fitSoon() { clearTimeout(fitT); fitT = setTimeout(function () { if (cur >= 0) { sizes(); snap(); fitShot(); } }, 40); }
    function fill(i) {
      cur = i;
      pg.innerHTML = pageHTML(i);
      sizes(); snap(); fitShot();
      var inn = pg.querySelector('.hxm-in'); if (inn) inn.addEventListener('scroll', fade, { passive: true });
      [].forEach.call(pg.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', fitSoon); });
      [].forEach.call(idx.querySelectorAll('[data-i].hxm-row'), function (b) { if (+b.getAttribute('data-i') === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      ribbon.classList.toggle('off', !(i === TI || !cover.classList.contains('open')));
      /* fetch the big photo quietly once the page is up, so tapping the polaroid is instant */
      clearTimeout(warmT); warmT = setTimeout(function () { if (cur === i) warmPage(i); }, 900);
    }
    /* turning a page like a real journal (Nov 26, Toby: the old turn showed
       the page's back, then the same page again): Older lifts the page away
       to the left, Newer brings the page before back in from the left; only
       a page's front is ever seen, with a soft shadow as it turns */
    function flip(i) {
      if (CALM) { fill(i); return; }
      var fwd = i > cur, old = pg.cloneNode(true), oin = pg.querySelector('.hxm-in'), st = oin ? oin.scrollTop : 0;
      old.removeAttribute('aria-label'); old.setAttribute('aria-hidden', 'true');
      old.className = 'hxm-leaf hxm-pg hxm-turn ' + (fwd ? 'away' : 'under');
      book.appendChild(old);
      var cin = old.querySelector('.hxm-in'); if (cin) cin.scrollTop = st;
      fill(i);
      if (!fwd) pg.classList.add('hxm-in-l');
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        old.classList.add('go'); pg.classList.add('go'); if (!fwd) pg.classList.remove('hxm-in-l');
      }); });
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); pg.classList.remove('go'); }, 650);
    }

    /* ---------- where we are: 0 the cover, 1 the Index (one-journal screens), 2 a page ---------- */
    var level = 0, deep = false;
    function setLevel(l, i, how) {
      if (l === 2) {
        var was = level;
        cover.classList.add('open');
        if (was === 2 && how !== 'plain') flip(i); else fill(i);
        ixp.classList.add('away');
        level = 2;
        root.classList.add('reading'); de.classList.add('hxm-read');
        setTimeout(function () { var h = pg.querySelector('.hxm-tt'); if (h) try { h.focus({ preventScroll: true }); } catch (e) {} }, CALM ? 30 : 420);
      } else if (l === 1) {
        cover.classList.add('open'); ixp.classList.remove('away');
        ribbon.classList.add('off');
        level = 1; root.classList.remove('reading');
        setTimeout(function () { var n = ixp.querySelector('.hxm-note,.hxm-row'); if (n) try { n.focus({ preventScroll: true }); } catch (e) {} }, CALM ? 30 : 420);
      } else {
        cover.classList.remove('open'); ixp.classList.remove('away');
        level = 0; root.classList.remove('reading');
        ribbon.classList.remove('off');
        setTimeout(function () { try { cover.focus({ preventScroll: true }); } catch (e) {} }, CALM ? 30 : 500);
      }
      de.classList.toggle('hxm-read', level > 0);
      root.classList.toggle('shut', level === 0);
      aaB.hidden = level !== 2;
    }
    function go(i) {
      if (i < 0 || i >= P.length || (level === 2 && i === cur)) return; /* already open: no page turn to the same page */
      if (level === 2) { setLevel(2, i); try { history.replaceState({ hxm: 2, i: i, deep: deep ? 1 : 0 }, ''); } catch (e) {} return; }
      try { history.pushState({ hxm: 2, i: i }, ''); } catch (e) {}
      setLevel(2, i);
    }
    function openCover() {
      if (mode === 'one') { try { history.pushState({ hxm: 1 }, ''); } catch (e) {} setLevel(1); }
      else go(TI >= 0 ? TI : 0);
    }
    function back() {
      if (deep && level === 2) { history.back(); return; }
      if (history.state && history.state.hxm) history.back();
      else setLevel(level === 2 && mode === 'one' ? 1 : 0);
    }

    cover.addEventListener('click', openCover);
    cover.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCover(); } });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-band]');
      if (b) {
        [].forEach.call(root.querySelectorAll('[data-band]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        idx.querySelector('.hxm-toc').innerHTML = toc(b.getAttribute('data-band'));
        if (cur >= 0 && level === 2) fill(cur);
        return;
      }
      var t = e.target.closest('.hxm-idx [data-i]');
      if (t) { go(+t.getAttribute('data-i')); return; }
      var g = e.target.closest('[data-go]');
      if (g) { go(cur + +g.getAttribute('data-go')); return; }
      if (e.target.closest('[data-a="index"]')) {
        /* opened from the home screen's card: the Index is still one tap away */
        if (deep) { deep = false; try { history.replaceState({ hxm: 1 }, ''); } catch (er) {} setLevel(1); } else back();
        return;
      }
      var ph = e.target.closest('.hxm-pg .hxm-open');
      if (ph) bigOpen(0);
    });

    /* ---------- the whole photo ---------- */
    /* Nov 27 (Toby: "make it load faster"): the size the viewer really
       needs (its width on this screen), so phones reuse the polaroid's own
       800px copy and bigger screens fetch only what they show */
    var VW = (function () { var t = Math.min(innerWidth * 0.92, 1600) * Math.min(window.devicePixelRatio || 1, 2); return t <= 820 ? 800 : t <= 1250 ? 1200 : t <= 1650 ? 1600 : 2000; })();
    var BIG = {};
    function warm(s) {
      var u = sz(s, VW); if (BIG[u]) return BIG[u];
      var im = new Image(); im.decoding = 'async'; BIG[u] = im;
      im.onerror = function () { var o = new Image(); o.src = s; BIG[u] = o; };
      im.src = u; return im;
    }
    function warmPage(i) { var ph = (P[i] && P[i].ph) || []; ph.slice(0, 3).forEach(function (x) { warm(x.s); }); }
    var lbI = 0, lbBack = null;
    function lbShow() {
      var p = P[cur], ph = p.ph || [], n = ph.length, x = ph[lbI]; if (!x) return;
      /* show the polaroid's copy at once, then the sharper one the moment it is in */
      var im = lb.querySelector('img'), want = sz(x.s, VW), b = warm(x.s), small = sz(x.s, 800);
      im.setAttribute('data-o', x.s); im.alt = x.a || p.t;
      if (b.complete && b.naturalWidth) im.src = b.src;
      else {
        im.src = small;
        b.addEventListener('load', function () { if (P[cur] && P[cur].ph && P[cur].ph[lbI] === x && !lb.hidden) im.src = b.src; }, { once: true });
      }
      lb.querySelector('.hxm-lbc').textContent = p.tk || p.dl;
      lb.querySelector('.hxm-lbk').textContent = n > 1 ? (lbI + 1) + ' of ' + n : '';
      lb.querySelector('.hxm-lbp').hidden = lb.querySelector('.hxm-lbn').hidden = n < 2;
    }
    function bigOpen(k) {
      if (!P[cur] || !(P[cur].ph || []).length) return;
      lbI = k; lbShow(); lbBack = document.activeElement;
      lb.hidden = false; de.classList.add('hxm-big-on');
      try { lb.querySelector('.hxm-lbx').focus({ preventScroll: true }); } catch (e) {}
    }
    function lbStep(d) { var n = (P[cur].ph || []).length; if (n < 2) return; lbI = (lbI + d + n) % n; lbShow(); }
    function bigClose() {
      if (lb.hidden) return false;
      lb.hidden = true; de.classList.remove('hxm-big-on');
      if (lbBack && lbBack.focus) try { lbBack.focus({ preventScroll: true }); } catch (e) {}
      return true;
    }
    lb.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target.closest('.hxm-lbp')) lbStep(-1);
      else if (e.target.closest('.hxm-lbn')) lbStep(1);
      else bigClose();
    });

    /* ---------- keys and swipes ---------- */
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('.hx-sheet.open')) return;
      if (!lb.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); bigClose(); }
        else if (e.key === 'ArrowLeft') lbStep(-1); else if (e.key === 'ArrowRight') lbStep(1);
        return;
      }
      if (e.key === 'Escape' && level > 0) { e.preventDefault(); back(); return; }
      if (level !== 2 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'ArrowLeft' && cur > 0) { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'ArrowRight' && cur < P.length - 1) { e.preventDefault(); go(cur + 1); }
    });
    pg.addEventListener('pointerdown', function (e) { if (e.target.closest('.hxm-open') && P[cur]) warmPage(cur); }, { passive: true });
    var sx = null, sy = 0;
    pg.addEventListener('touchstart', function (e) { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
    pg.addEventListener('touchend', function (e) {
      if (sx === null || level !== 2) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0 && cur < P.length - 1) go(cur + 1); else if (dx > 0 && cur > 0) go(cur - 1);
    }, { passive: true });

    /* the app bar: Back closes the page (or the journal) first; the Memories icon and name close the journal */
    ctx.bar.addEventListener('click', function (e) {
      if (level > 0 && e.target.closest('.hb-back')) { e.preventDefault(); e.stopPropagation(); back(); }
      else if (level > 0 && e.target.closest('.hb-app')) {
        e.preventDefault(); e.stopPropagation();
        deep = false; setLevel(0); try { history.replaceState(null, ''); } catch (er) {}
      }
    }, true);
    window.addEventListener('popstate', function (e) {
      bigClose();
      var s = e.state;
      if (s && s.hxm === 2) { if (level !== 2) setLevel(2, Math.min(P.length - 1, s.i || 0), 'plain'); else go(s.i || 0); }
      else if (s && s.hxm === 1) setLevel(1);
      else setLevel(0);
    });
    /* leaving for the post: come back to the same page */
    function remember() { if (level === 2) try { history.replaceState({ hxm: 2, i: cur, deep: deep ? 1 : 0 }, ''); } catch (e) {} }
    pg.addEventListener('click', function (e) { if (e.target.closest('a[href]')) remember(); }, true);
    window.addEventListener('pagehide', remember);

    var rz = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        var was = mode; layout();
        if (was !== mode && level === 1 && mode === 'desk') setLevel(0);
        if (cur >= 0 && level === 2) { sizes(); snap(); fitShot(); }
      }, 120);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
    /* Nov 29 (Toby: the words sat across the lines, not on them): a font
       that arrives later (a slow connection, or a weight first used on this
       page) changes where the words sit, so line them up again */
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitSoon);

    /* ---------- start ---------- */
    function now0(l, i) { root.classList.add('still'); setLevel(l, i, 'plain'); setTimeout(function () { root.classList.remove('still'); }, 60); }
    var st = history.state;
    if (st && st.hxm === 2) { deep = !!st.deep; now0(2, Math.min(P.length - 1, st.i || 0)); }
    else if (st && st.hxm === 1 && mode === 'one') now0(1);
    else {
      var hm = location.hash.match(/^#post=(.+)$/);
      if (hm) {
        var want = decodeURIComponent(hm[1]), found = false;
        try { want = new URL(want, location.origin).pathname; } catch (e) {}
        for (var q = 0; q < P.length; q++) if (P[q].u === want) {
          found = true;
          /* from the home screen's On This Day card: straight to the page, no cover */
          deep = true;
          try { history.replaceState({ hxm: 2, i: q, deep: 1 }, '', location.pathname + location.search); } catch (e) {}
          now0(2, q);
          break;
        }
        /* Nov 27: an On This Day post Memories doesn't have (no photo) opens as the post itself */
        if (!found && /^\/[^\/]/.test(want)) { location.replace(want); return; }
      }
    }
  };
})();
