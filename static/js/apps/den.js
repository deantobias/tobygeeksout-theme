/* ==================================================================
   DEN app (/watching/), Hutch OS (Nov 2, 2026, Toby + Claude) - mockup v30
   Always dark, like a streaming app. Three swipeable rows, no tabs:
     Currently reading   book covers + how far along
     Currently watching  wide cards on a blurred poster (S2 · E4 + episode)
     History             everything rated, newest first, stars out of 5
   Tap an item: phone = a detail view slides in; unfolded sideways
   (landscape, 840px+) = the section's list on the left, details on the
   right, each pane scrolling on its own. Tap a row's title = full list.
   Month in review (Nov 7, Toby): before History, the same months as the
   Watched page's Month in review row (partials/month-review.html, from
   Trakt in the browser): the three finished months, each a fan of
   posters with the numbers, linking to Trakt's Month in Review, then
   the month in progress as a dashed "shows up here" card. The title and
   See all open /watched/#watched-months. Hidden until Trakt answers.
   Data: partials/hutch-data/den.html (build time). Currently watching
   also reads the cards the Traditional /watching/ page draws into
   #watching-grid after its Trakt fetch (it caches 30 minutes), so the
   page's own rules (hide list, Trakt ratings) decide what is listed.
   No Watchlist anywhere: it is private to Toby.
   Dec 30, 2026 (Toby, mockups v410-v413): Currently reading shows the
   books in progress (with a count), a thin line, then his last finished
   book (FINISHED tag at the bottom of the cover, his stars, a full plum
   bar) until the next one is finished; it stays in History too. The
   calendar is a button by the heading, not a tile. Every row's See all
   opens its list here, like the heading; the outside page (Reading,
   Watched) is a link at the bottom of that list. Waiting for is gone.
   Back: opening a list or a detail pushes a history entry, so the
   phone's back gesture (and the app bar's back) closes it first.
   ================================================================== */
(function () {
  window.HutchApps = window.HutchApps || {};
  HutchApps.den = function (ctx) {
    var D = ctx.data;
    if (!D) return;
    var esc = ctx.esc, de = document.documentElement;
    var READ = D.reading || [], WATCH_POSTS = D.watching || [], HIST = D.history || [], QUEUE_ALL = D.queue || [], QUEUE = QUEUE_ALL, LINKS = D.links || {};
    var grid = document.getElementById('watching-grid');
    /* nothing at all to show: leave the Traditional page alone */
    if (!READ.length && !WATCH_POSTS.length && !HIST.length && !grid) return;
    var WATCH = WATCH_POSTS.slice();

    /* ---------- little helpers ---------- */
    function norm(s) { try { return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); } catch (e) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); } }
    var PAL = [['#5C7FA3', '#2B3F5C', '#0E1622'], ['#E0A15E', '#A4522C', '#2A1A14'], ['#D98A5F', '#7C4A55', '#1C2236'], ['#7FB3C9', '#2F5B75', '#0F1B26'],
      ['#9DB4C0', '#5B7A8C', '#1E2D4A'], ['#C9A86A', '#6E5A3A', '#221A12'], ['#E2725B', '#7A2E2E', '#1A0F12'], ['#E8C79A', '#B0784A', '#3A2618']];
    var BOOK = ['#7C5A7A', '#3E6E5E', '#2E4A3E', '#8C6A4F', '#2F4A6B', '#6B4E3D', '#4A5D7A', '#7A4A4A'];
    function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
    function grad(x) { var p = PAL[hash(x.t) % PAL.length]; return 'linear-gradient(160deg,' + p[0] + ',' + p[1] + ',' + p[2] + ')'; }
    function bookBg(x) { return BOOK[hash(x.t) % BOOK.length]; }
    var IC = {
      chev: '<path d="M9 6l6 6-6 6"/>',
      prev: '<path d="M15 6l-6 6 6 6"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      grow: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
      cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
      open: '<path d="M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
      out: '<path d="M7 17L17 7M9 7h8v8"/>',
      link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
    };
    function ic(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
    var STAR = '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.8l-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z"/>';
    function svgStar(c) { return '<svg viewBox="0 0 24 24" class="' + c + '" fill="currentColor" aria-hidden="true">' + STAR + '</svg>'; }
    function rtext(r) { return (Math.round(r * 2) / 2).toString().replace('.5', '½').replace(/^0½/, '½'); }
    function stars(r) {
      var h = '';
      for (var i = 1; i <= 5; i++) {
        if (r >= i) h += '<span class="s">' + svgStar('on') + '</span>';
        else if (r >= i - 0.5) h += '<span class="s">' + svgStar('off') + '<span class="half">' + svgStar('on') + '</span></span>';
        else h += '<span class="s">' + svgStar('off') + '</span>';
      }
      return '<span class="hxd-stars" role="img" aria-label="' + rtext(r) + ' out of 5 stars">' + h + '</span>';
    }
    /* Dec 6 (Toby): book covers from other sites come through Micro.blog's
       image server (some browsers' shields block them); TMDB and his own
       uploads load as they are. Same as coverU() in hutch.js. */
    function coverU(u) { u = String(u || ''); return /^https?:\/\//.test(u) && !/image\.tmdb\.org\/|micro\.blog\//.test(u) ? 'https://cdn.micro.blog/photos/400x/' + encodeURIComponent(u) : u; }
    function img(u, cls) { return u ? '<img class="' + (cls || 'pic') + '" src="' + esc(coverU(u)) + '" alt="" loading="lazy" decoding="async">' : ''; }
    /* Dec 27 (Toby): History mixes movies, TV and books, so each poster
       and cover there says what it is: Movie, TV (with its season), Book. */
    function kindTag(x) {
      if (x.sec !== 'history') return '';
      var b = x.kind === 'Book', tv = x.kind === 'TV';
      var k = b ? 'Book' : tv ? 'TV' + (x.season ? ' · S' + x.season : '') : 'Movie';
      var ico = b ? '<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5zM12 6.5v13"/>'
        : tv ? '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M9 3l3 3 3-3"/>'
        : '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>';
      return '<span class="badge kt kt-' + (b ? 'book' : tv ? 'tv' : 'movie') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ico + '</svg>' + esc(k) + '</span>';
    }
    function art(x) {
      if (x.kind === 'Book') return '<div class="cover" style="background:' + bookBg(x) + '"><div class="ct">' + esc(x.t) + '</div><div class="ca">' + esc(x.who || '') + '</div>' + img(x.cover) + kindTag(x) + '</div>';
      return '<div class="poster" style="background:' + grad(x) + '"><div class="pn">' + esc(x.t) + '</div>' + img(x.cover) + kindTag(x) + '</div>';
    }
    function pct(x) {
      if (x.kind === 'Book') return x.pct >= 0 ? Math.min(100, x.pct) : (x.total ? Math.round(x.page / x.total * 100) : -1);
      /* Nov 12 (Toby: "I was sure I finished ep 2"): Trakt logs an episode once it is finished, so episode 2 of 8 is 2/8 done */
      if (x.kind === 'TV' && x.ep && x.eps) return Math.min(100, Math.round(x.ep / x.eps * 100));
      return -1;
    }
    /* Jan 1, 2027 (Toby): a book's line carries its percent at the end */
    function bookBar(x) { var p = pct(x); return p >= 0 ? '<span class="pbar">' + bar(x) + '<em>' + p + '%</em></span>' : ''; }
    function bar(x) { var p = pct(x); return p >= 0 ? '<div class="bar"><i style="width:' + p + '%"></i></div>' : ''; }
    /* "5 left · 4h 50m", like Trakt's Continue Watching (episodes after the
       one he last watched, times the show's episode length) */
    function left(x) {
      if (x.kind !== 'TV' || !x.ep || !x.eps || x.eps <= x.ep) return '';
      var n = x.eps - x.ep, out = n + ' left';
      if (x.rt) { var m = n * x.rt, h = Math.floor(m / 60); out += ' · ' + (h ? h + 'h ' : '') + (m % 60 ? (m % 60) + 'm' : '').trim(); }
      return out.trim();
    }
    function where(x) {
      if (x.kind === 'Book') return x.page && x.total ? 'Page ' + x.page + ' of ' + x.total : (x.pct >= 0 ? x.pct + '% read' : (x.who || 'Reading now'));
      if (x.kind === 'TV') return x.season ? 'S' + x.season + (x.ep ? ' · E' + x.ep : '') : 'TV';
      return 'Movie' + (x.y ? ' · ' + x.y : '');
    }

    /* tag each item with its section, so ids and lookups stay simple */
    function tag(list, sec) { list.forEach(function (x) { x.sec = sec; }); return list; }
    tag(READ, 'reading'); tag(WATCH, 'watching'); tag(HIST, 'history'); tag(QUEUE_ALL, 'queue');
    var SECTIONS = {
      reading: { title: 'Currently reading', items: function () { return READ; }, empty: 'Between books right now.' },
      watching: { title: 'Currently watching', items: function () { return WATCH; }, empty: 'Nothing playing right now.' },
      queue: { title: 'Waiting for', items: function () { return QUEUE; }, empty: 'Nothing on the list right now.' },
      history: { title: 'History', items: function () { return histAll(); }, empty: 'No ratings yet.' }
    };
    function get(id) { var all = READ.concat(WATCH, HIST, QUEUE_ALL, FIN_TV, FIN_MV); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }

    /* ---------- build ---------- */
    ctx.own();
    de.classList.add('hx-den-on');
    var root = ctx.el('<div class="hx-den" id="hx-den">' +
      '<div class="hxd-view hxd-home"><div class="hxd-scroll"></div></div>' +
      '<div class="hxd-view hxd-list off" aria-hidden="true"></div>' +
      '<div class="hxd-view hxd-detail off" aria-hidden="true"></div></div>');
    if (ctx.calm) root.classList.add('calm');
    document.body.appendChild(root);
    var homeEl = root.querySelector('.hxd-home .hxd-scroll'), vList = root.querySelector('.hxd-list'), vDetail = root.querySelector('.hxd-detail');
    var hbName = ctx.bar.querySelector('.hb-name');
    var mq = window.matchMedia('(min-width: 840px) and (orientation: landscape)');
    function two() { return mq.matches; }

    /* a cover or poster that can't load falls back to its painted cover */
    root.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG') t.parentNode && t.parentNode.removeChild(t); }, true);

    function bookTile(x) {
      return '<button type="button" class="it it-book" data-pick="' + x.id + '">' + art(x) + '<span class="cap"><span class="tt">' + esc(x.t) + '</span><span class="tm">' + esc(where(x)).replace(/^Page /, '<span class="pgw">Page </span>') + '</span>' + bookBar(x) + '</span></button>';
    }
    /* Dec 30 (Toby): his last finished book, after the ones in progress.
       Drawn here, not with art(), so it carries FINISHED (not BOOK). */
    function lastBook() {
      var b = null;
      HIST.forEach(function (x) { if (x.kind === 'Book' && (!b || (x.iso || '') > (b.iso || ''))) b = x; });
      return b;
    }
    var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
    function finTile(x) {
      return '<button type="button" class="it it-book it-fin" data-pick="' + x.id + '"><div class="cover" style="background:' + bookBg(x) + '"><div class="ct">' + esc(x.t) + '</div><div class="ca">' + esc(x.who || '') + '</div>' + img(x.cover) +
        '<span class="badge kt kt-book kt-fin">' + CHECK + 'Finished</span></div><span class="cap"><span class="tt">' + esc(x.t) + '</span>' +
        (x.r ? stars(x.r) : '<span class="tm">Finished ' + esc(x.d || '') + '</span>') + '<div class="bar"><i style="width:100%"></i></div></span></button>';
    }
    /* Nov 12 (mockup v119, A): the still on top, the words on their own
       panel under it. The picture is the episode's still when Perch has
       one, else the wide backdrop, else the poster on its own blur. */
    function cardArt(x) {
      var w = wideArt(x);
      if (w) return img(w, 'pic wide');
      return x.cover ? img(x.cover, 'blur') + img(x.cover, 'pic tall') : '';
    }
    function watchCard(x) {
      var tv = x.kind === 'TV', l = left(x), n = l ? +(l.match(/^\d+/) || [0])[0] : 0;
      var line = tv ? (x.epn || (x.ep ? 'Episode ' + x.ep : (x.d ? 'Last watched ' + x.d : ''))) + (n ? ' · ' + n + (n === 1 ? ' episode left' : ' episodes left') : '') : 'Movie' + (x.y ? ' · ' + x.y : '');
      return '<button type="button" class="it hd-wcard" data-pick="' + x.id + '"><span class="wst" data-art="' + x.id + '" style="background:' + grad(x) + '"><span class="tn">' + esc(x.t) + '</span>' + cardArt(x) +
        '<span class="ty">' + esc(tv ? where(x) : 'Movie') + '</span></span>' +
        '<span class="winfo"><span class="nm">' + esc(x.t) + '</span>' + (line ? '<span class="en">' + esc(line) + '</span>' : '') + bar(x) + '</span></button>';
    }
    /* stills arrive after the row is drawn: swap the picture in place */
    function paintCards() {
      [].forEach.call(homeEl.querySelectorAll('.wst[data-art]'), function (el) {
        var x = get(el.getAttribute('data-art')); if (!x) return;
        var w = wideArt(x), cur = el.querySelector('img.pic');
        if (w && (!cur || cur.getAttribute('src') !== w)) {
          [].forEach.call(el.querySelectorAll('img'), function (i) { i.parentNode.removeChild(i); });
          el.insertAdjacentHTML('beforeend', img(w, 'pic wide'));
        }
      });
    }
    /* Nov 12 (Toby: "add it as history, the rating will be updated"): a season
       or movie he finished in the last 30 days and has not rated yet sits in
       History with "Not rated yet" where the stars go. His review takes its
       place once he rates it; after 30 days without one it drops off.
       Seasons come from the Watching page (window.tgoFinished), movies from
       his public Trakt history. */
    var FIN_TV = [], FIN_MV = [], FIN_DAYS = 30;
    function rated(n, kind, season) {
      return HIST.some(function (h) { return h.kind === kind && norm(h.t) === n && (kind !== 'TV' || !h.season || !season || h.season >= season); });
    }
    function isoDay(ms) { var d = new Date(ms); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function histAll() {
      var extra = FIN_TV.concat(FIN_MV); if (!extra.length) return HIST;
      return extra.concat(HIST).map(function (x, i) { return [x, i]; }).sort(function (a, b) {
        var da = a[0].iso || '', db = b[0].iso || ''; return da === db ? a[1] - b[1] : (da < db ? 1 : -1);
      }).map(function (p) { return p[0]; });
    }
    function rate(x) { return x.fin && !x.r ? '<span class="tm unr">Not rated yet</span>' : stars(x.r); }
    function histTile(x) {
      return '<button type="button" class="it it-hist" data-pick="' + x.id + '">' + art(x) + '<span class="cap">' + rate(x) + '<span class="tt">' + esc(x.t) + '</span><span class="tm">' +
        (x.kind === 'TV' && x.season ? 'Season ' + x.season + ' · ' : '') + esc(whenShort(x)) + '</span></span></button>';
    }
    /* Nov 12 (Toby, mockup v129): a rated movie or season also says the day
       he finished watching it (Trakt), when that is not the day he rated it.
       x.wd / x.wdate are filled in by readSeen(); no Trakt record, no change. */
    function whenShort(x) {
      var w = x.fin ? x.d : x.wd;
      return w ? (x.kind === 'Movie' ? 'Watched ' : '') + w : x.d;
    }
    function whenList(x) {
      var verb = x.kind === 'Movie' ? 'Watched ' : 'Finished ';
      if (x.fin) return verb + x.d;
      return x.wd ? verb + x.wd + ' · Rated ' + x.d : x.d;
    }
    /* Waiting for (Nov 5): The Queue's posters, each with its release
       badge (Out now, the date, or TBA); a tap opens the post */
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function relShort(x) {
      if (x.out) return 'Out now';
      var m = String(x.dk || '').match(/^(\d{4})-(\d{2})-(\d{2})$/), yNow = String(new Date().getFullYear());
      if (!m || m[1] === '9999') return 'TBA';
      if (m[2] === '99') return m[1];
      if (m[3] === '99') return MON[+m[2] - 1] + ' ' + m[1];
      return MON[+m[2] - 1] + ' ' + (+m[3]) + (m[1] !== yNow ? ', ' + m[1] : '');
    }
    function soon(x) { if (x.out) return 'out'; var m = String(x.dk || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m || m[3] === '99') return ''; return (new Date(+m[1], +m[2] - 1, +m[3]) - new Date()) < 45 * 864e5 ? 'soon' : ''; }
    /* Nov 12 (Toby): Waiting for opens here in the Den too, like Currently
       and History, with a permalink to the queue post */
    function relLine(x) { var r = relShort(x); return x.out ? 'Out now' : (r === 'TBA' ? 'No date yet' : 'Coming ' + r); }
    function queueTile(x) {
      return '<button type="button" class="it it-hist it-q" data-pick="' + x.id + '"><div class="poster" style="background:' + grad(x) + '"><div class="pn">' + esc(x.t) + '</div>' + img(x.cover) +
        '<span class="qbadge ' + soon(x) + '">' + esc(relShort(x)) + '</span></div><span class="cap"><span class="tt">' + esc(x.t) + '</span><span class="tm">' +
        esc(x.out ? 'Out now · ' + x.kind : x.kind + (relShort(x) !== 'TBA' ? ' · ' + relShort(x) : ' · No date yet')) + '</span></span></button>';
    }
    /* each row: its title (Waiting for opens The Queue page; the others
       open their list here) and, on the right, See all for the full page
       (Nov 5, Toby: like the home screen widgets) */
    function section(key, tiles, count) {
      var S = SECTIONS[key], items = S.items();
      var head = '<button type="button" class="shead" data-open="' + key + '"><h2>' + S.title + '</h2>' + ic('chev') + (count && items.length ? '<small>' + items.length + '</small>' : '') + '</button>';
      /* Dec 30 (Toby): the calendar is a button by the heading; See all opens the list here, like the heading */
      var cal = key === 'reading' && RC.length ? '<button type="button" class="calbtn" data-rcopen="1" aria-label="Reading calendar">' + CAL + '<span>Calendar</span></button>' : '';
      var fin = key === 'reading' ? lastBook() : null, shown = items.slice(0, 24), tilesHtml = shown.map(tiles).join('');
      var n = shown.length + (fin ? 1 : 0);
      var row = fin
        ? '<div class="row' + (n === 3 ? (shown.length ? ' fit3 fitd' : ' fit3') : '') + '">' + tilesHtml + (shown.length ? '<span class="rdiv" aria-hidden="true"></span>' : '') + finTile(fin) + '</div>'
        : (shown.length ? '<div class="row' + (n === 3 && key === 'reading' ? ' fit3' : '') + '">' + tilesHtml + '</div>' : '');
      return '<section class="sec sec-' + key + '"><div class="shead-row">' + head + cal + (items.length ? '<button type="button" class="sall" data-open="' + key + '">See all ›</button>' : '') + '</div>' +
        (items.length ? '' : '<p class="none">' + S.empty + '</p>') + row + '</section>';
    }
    var CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
    /* Waiting for leaves out what Toby has started (Nov 5): anything
       watched on Trakt after it was queued (partials/queue-trakt.html), or
       with a "Now watching:" post newer than the queue post (checked when
       the site was built, partials/queue-items.html). */
    var STARTED = {};
    function qnorm(t) { return norm(String(t || '').replace(/\s*,?\s*(?:Season\s+\d+|S\d+)\s*$/i, '')); }
    function applyQueue() {
      /* exactly the same two rules as the /the-queue/ page (Nov 5, Toby:
         "i want den and queue get the same behavior"): the posts check was
         done when the site was built, this is the Trakt one */
      QUEUE = QUEUE_ALL.filter(function (x) {
        var t = STARTED[x.qn || qnorm(x.t)];
        return !(t && t > (x.at || 0) * 1000);
      });
    }
    if (window.tgoQueueStarted && QUEUE_ALL.length) {
      window.tgoQueueStarted(Math.min.apply(null, QUEUE_ALL.map(function (x) { return (x.at || 0) * 1000; }))).then(function (m) {
        STARTED = m || {}; var before = QUEUE.length; applyQueue();
        if (QUEUE.length !== before && state.view === 'home') renderHome();
      }).catch(function () {});
    }
    /* Month in review (Nov 7): from Trakt, once it answers */
    var MONTHS = null;
    function plural(v, one, many) { return v + '\u00a0' + (v === 1 ? one : many); }
    function monthsSection() {
      if (!MONTHS || !MONTHS.months || !MONTHS.months.length) return '';
      var page = LINKS.months;
      var cards = MONTHS.months.map(function (m) {
        var fan = (m.posters || []).slice(0, 5).map(function (p) { return '<span class="mfp" data-tmdb="' + esc(p.tmdb) + '" data-kind="' + esc(p.kind) + '"></span>'; }).join('');
        var stats = m.plays ? plural(m.movies, 'movie', 'movies') + ' · ' + plural(m.shows, 'show', 'shows') + ' · ' + plural(m.hours, 'hour', 'hours') : 'Nothing logged';
        return '<a class="it it-month" href="' + esc(m.mir) + '" rel="noopener"><span class="mfan" aria-hidden="true">' + fan + '</span>' +
          '<span class="cap"><span class="tt">' + esc(m.label) + '</span><span class="tm">' + esc(stats) + '</span><span class="go">See it on Trakt ↗</span></span></a>';
      }).join('');
      var next = MONTHS.current ? '<div class="it it-month mnext"><strong>' + esc(MONTHS.current.label) + '</strong><span>shows up here in ' + esc(MONTHS.current.next) + '</span></div>' : '';
      var head = page ? '<a class="shead" href="' + esc(page) + '"><h2>Month in review</h2>' + ic('chev') + '</a>' : '<div class="shead"><h2>Month in review</h2></div>';
      return '<section class="sec sec-months"><div class="shead-row">' + head + (page ? '<a class="sall" href="' + esc(page) + '">See all ›</a>' : '') + '</div>' +
        '<div class="row">' + cards + next + '</div></section>';
    }
    /* ---------- Reading calendar (Nov 22, Toby, mockup v194) ----------
       A month of reading: each day he posted a reading update shows that
       book's cover, days without one stay empty, and the day he finished a
       book (100%, or the day he rated it) gets a green check. Opens on this
       month; the arrows go back as far as his first update. Tapping a day
       opens that day's update. From the same reading posts as the
       progress log (page data rcal), plus finished books from History. */
    var RC = D.rcal || [], RCB = null, rcMonth = null;
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function rcBuild() {
      if (RCB) return RCB;
      var cov = {}, by = {}, first = null;
      RC.forEach(function (r) { if (r.c && !cov[r.n]) cov[r.n] = r.c; });
      HIST.forEach(function (h) { if (h.kind === 'Book' && h.cover && !cov[norm(h.t)]) cov[norm(h.t)] = h.cover; });
      function add(day, e) {
        if (!day) return;
        var L = by[day] = by[day] || [], o = null;
        L.forEach(function (q) { if (q.n === e.n) o = q; });
        if (o) { if (e.fin) o.fin = true; if ((e.pg || 0) > (o.pg || 0)) { o.pg = e.pg; o.pct = e.pct; } return; }
        L.push(e);
        if (!first || day < first) first = day;
      }
      RC.forEach(function (r) { add(r.iso, { n: r.n, t: r.t, pg: r.pg, pct: r.pct, u: r.u, fin: r.pct >= 100 }); });
      HIST.forEach(function (h) { if (h.kind === 'Book' && h.iso) add(h.iso, { n: norm(h.t), t: h.t, pg: 0, pct: 100, u: h.url, fin: true }); });
      Object.keys(by).forEach(function (d) { by[d].forEach(function (e) { e.c = cov[e.n] || ''; }); });
      return RCB = { by: by, first: first };
    }
    function rcCover(e) {
      return '<span class="rcv"' + (e.c ? '' : ' style="background:' + bookBg({ t: e.t }) + '"') + '>' + (e.c ? '<img src="' + esc(e.c) + '" alt="" loading="lazy" decoding="async">' : '') +
        (e.fin ? '<i class="rdone"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></i>' : '') + '</span>';
    }
    function rcalSection() {
      if (!RC.length) return '';
      var B = rcBuild(), now = new Date(), todayIso = iso(now);
      if (!rcMonth) rcMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      var y = rcMonth.getFullYear(), m = rcMonth.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = new Date(y, m, 1).getDay();
      var firstM = B.first ? B.first.slice(0, 7) : iso(now).slice(0, 7), thisM = iso(rcMonth).slice(0, 7), nowM = todayIso.slice(0, 7);
      var label = rcMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      var nRead = 0, nFin = 0, cells = '';
      for (var i = 0; i < lead; i++) cells += '<span class="rc0"></span>';
      for (var d = 1; d <= days; d++) {
        var key = thisM + '-' + ('0' + d).slice(-2), L = B.by[key] || [], tday = key === todayIso ? ' today' : '';
        if (!L.length) { cells += '<span class="rc' + tday + '"><b>' + d + '</b></span>'; continue; }
        nRead++; L.forEach(function (e) { if (e.fin) nFin++; });
        var top = L[0], lab = L.map(function (e) { return e.t + (e.fin ? ', finished' : e.pg ? ', page ' + e.pg : ''); }).join('; ');
        var pg = L.length === 1 ? (top.fin ? '100%' : top.pg ? 'p. ' + top.pg : top.pct >= 0 ? top.pct + '%' : '') : '';
        cells += '<a class="rc on' + tday + (L.length > 1 ? ' two' : '') + '" href="' + esc(top.u) + '" aria-label="' + esc(label.split(' ')[0] + ' ' + d + ': ' + lab) + '"><b>' + d + '</b><span class="rcs">' + L.slice(0, 2).map(rcCover).join('') + '</span>' + (pg ? '<small>' + esc(pg) + '</small>' : '') + '</a>';
      }
      var sum = nRead ? nRead + (nRead === 1 ? ' day' : ' days') + ' reading' + (nFin ? ' · ' + nFin + (nFin === 1 ? ' book' : ' books') + ' finished' : '') : 'No reading updates this month';
      return '<div class="rcal" role="dialog" aria-modal="true" aria-label="Reading calendar"><div class="rch"><h2>Reading calendar</h2><button type="button" class="rx" data-rcclose="1" aria-label="Close">' + ic('x') + '</button></div><div class="rnav">' +
        '<button type="button" data-rcal="-1" aria-label="Earlier month"' + (thisM <= firstM ? ' disabled' : '') + '>' + ic('prev') + '</button><span aria-live="polite">' + esc(label) + '</span>' +
        '<button type="button" data-rcal="1" aria-label="Later month"' + (thisM >= nowM ? ' disabled' : '') + '>' + ic('chev') + '</button></div>' +
        '<p class="rsum">' + esc(sum) + '</p><div class="rdow" aria-hidden="true">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function (w, j) { return '<span data-l="' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][j] + '">' + w + '</span>'; }).join('') + '</div>' +
        '<div class="rgrid">' + cells + '</div>' +
        '<div class="rkey"><span><i class="k1"></i>A day you read</span><span><i class="k2"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></i>Finished</span></div></div>';
    }
    /* Nov 22 (Toby: the calendar "takes so much space"): a small tile next to
       the book covers in Currently reading, this month in tiny squares; tap
       it and the full calendar opens over the Den */
    function rcalTile() {
      if (!RC.length) return '';
      var B = rcBuild(), now = new Date(), todayIso = iso(now), ym = todayIso.slice(0, 7);
      var y = now.getFullYear(), m = now.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = new Date(y, m, 1).getDay(), cells = '', n = 0;
      for (var i = 0; i < lead; i++) cells += '<i class="e"></i>';
      for (var d = 1; d <= days; d++) {
        var L = B.by[ym + '-' + ('0' + d).slice(-2)] || [], fin = L.some(function (e) { return e.fin; });
        if (L.length) n++;
        cells += '<i class="' + (fin ? 'f' : L.length ? 'r' : '') + (d === now.getDate() ? ' t' : '') + '"></i>';
      }
      var mon = now.toLocaleDateString('en-US', { month: 'long' });
      /* Nov 22 (Toby): "Last read Nov 21" (his latest update) rather than a
         count of days, which undersold the days he read without posting */
      var last = Object.keys(B.by).sort().pop() || '', lp = last.split('-'), lastTxt = last ? MON[+lp[1] - 1] + ' ' + (+lp[2]) + (+lp[0] !== y ? ', ' + lp[0] : '') : '';
      return '<button type="button" class="it it-cal" data-rcopen="1" aria-label="Reading calendar' + (lastTxt ? ', last read ' + lastTxt : '') + '. Opens the full calendar.">' +
        '<span class="mcal" aria-hidden="true"><span class="rmh">' + esc(mon.slice(0, 3).toUpperCase()) + '<span class="rmx">' + ic('grow') + '</span></span><span class="rmg">' + cells + '</span>' +
        /* says what a tap does, like the Blog photo's expand corner (Nov 22, Toby: "how do people know?") */
        '<span class="rmo">See the month' + ic('chev') + '</span></span>' +
        '<span class="cap"><span class="tt">Calendar</span><span class="tm">' + (lastTxt ? 'Last read ' + esc(lastTxt) : esc(mon)) + '</span></span></button>';
    }
    var rcModal = null, rcBack = null;
    function rcOpen() {
      rcBack = document.activeElement; rcMonth = null;
      if (!rcModal) { rcModal = document.createElement('div'); rcModal.className = 'rc-modal'; root.appendChild(rcModal); }
      rcModal.innerHTML = rcalSection(); rcModal.hidden = false; de.classList.add('hxd-rcal');
      var x = rcModal.querySelector('.rx'); if (x) x.focus();
    }
    function rcClose() {
      if (!rcModal || rcModal.hidden) return;
      rcModal.hidden = true; de.classList.remove('hxd-rcal');
      if (rcBack && rcBack.focus) rcBack.focus();
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rcModal && !rcModal.hidden) rcClose(); });
    function fillPosters() {
      if (!window.tgoPoster) return;
      [].forEach.call(homeEl.querySelectorAll('.mfp:not(.on)'), function (slot) {
        slot.classList.add('on');
        window.tgoPoster(+slot.getAttribute('data-tmdb'), slot.getAttribute('data-kind')).then(function (u) {
          if (!u || !slot.isConnected) return;
          var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.src = u;
          slot.appendChild(im);
        });
      });
    }
    if (window.tgoMonthReview) {
      window.tgoMonthReview().then(function (d) { MONTHS = d; if (state.view === 'home') renderHome(); }).catch(function () {});
    }
    function renderHome() {
      var y = homeEl.scrollTop;
      var keepX = {};
      [].forEach.call(homeEl.querySelectorAll('.row'), function (r) { keepX[r.parentNode.className] = r.scrollLeft; });
      applyQueue();
      homeEl.innerHTML = section('reading', bookTile, true) + section('watching', watchCard) + monthsSection() /* Waiting for row removed Dec 30, 2026 (Toby): it was just for him; The Queue page still has the list */ + section('history', histTile, true);
      fillPosters();
      WATCH.slice(0, 8).forEach(function (x) { if (x.kind === 'TV') loadShow(x).then(function () { paintCards(); }); });
      [].forEach.call(homeEl.querySelectorAll('.row'), function (r) { if (keepX[r.parentNode.className]) r.scrollLeft = keepX[r.parentNode.className]; });
      homeEl.scrollTop = y;
    }

    /* ---------- list + detail ---------- */
    var FILTERS = [['All', null], ['Movies', 'Movie'], ['TV', 'TV'], ['Books', 'Book']];
    var state = { view: 'home', sec: null, id: null, filter: 'All' };
    function listItems() {
      var items = SECTIONS[state.sec].items(), f = null;
      FILTERS.forEach(function (p) { if (p[0] === state.filter) f = p[1]; });
      return state.sec === 'history' && f ? items.filter(function (x) { return x.kind === f; }) : items;
    }
    /* Dec 30 (Toby): the outside page sits at the bottom of the list */
    var EXT = { reading: 'Open the Reading page', history: 'Open the Watched page' };
    function extLink() {
      var page = LINKS[state.sec], label = EXT[state.sec];
      return page && label ? '<a class="extlink" href="' + esc(page) + '"><span>' + label + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>' : '';
    }
    function listRows() {
      var items = listItems(), h = state.sec === 'history';
      if (!items.length) return '<p class="none">' + (h && state.filter !== 'All' ? 'Nothing here yet.' : SECTIONS[state.sec].empty) + '</p>' + extLink();
      return items.map(function (x) {
        var meta = x.sec === 'queue' ? esc(x.kind + ' · ' + relLine(x)) : h ? (x.kind === 'Book' ? (x.who ? esc(x.who) + ' · ' : '') : x.kind + (x.kind === 'TV' && x.season ? ' · Season ' + x.season : '') + ' · ') + esc(x.kind === 'Book' ? x.d : whenList(x))
          : x.kind === 'Book' ? esc(where(x)) + (x.who ? ' · ' + esc(x.who) : '')
          : x.kind === 'TV' ? 'TV · ' + esc(where(x)) + (x.epn ? ' · ' + esc(x.epn) : '') : esc(where(x));
        return '<button type="button" class="li' + (two() && x.id === state.id ? ' sel' : '') + '" data-pick="' + x.id + '"><span class="mini">' + art(x) + '</span><span class="m"><span class="tt">' + esc(x.t) + '</span>' +
          '<span class="tm">' + meta + '</span>' + (h ? rate(x) : x.kind === 'Book' ? bookBar(x) : bar(x)) + '</span></button>';
      }).join('') + extLink();
    }
    function filtersHtml() {
      if (state.sec !== 'history') return '';
      return '<div class="filters" role="group" aria-label="Show">' + FILTERS.map(function (f) {
        return '<button type="button" data-f="' + f[0] + '" class="' + (f[0] === state.filter ? 'on' : '') + '" aria-pressed="' + (f[0] === state.filter) + '">' + f[0] + '</button>'; }).join('') + '</div>';
    }
    /* ==============================================================
       Nov 12, 2026 (Toby, mockups v118 + v119): details that act like
       an app. Nothing sends the reader off to "Read the post" any more:
         - Currently watching (TV): the episode he is on, its synopsis,
           the whole season (later episodes stay quiet: no spoilers),
           the show's own summary. Words come from Trakt's public API
           (same key as the Watching page).
         - History, a movie he is watching, Currently reading: the full
           post, read from the post's own page when it is opened, with
           a permalink line at the bottom.
         - Books: where to get the book + "Add to my bookshelf" on
           Micro.blog (from the ISBN in the post's Book details link).
       PICTURES: Trakt does not allow loading its images directly
       (developer.trakt.tv/docs/images), so episode stills come through
       Perch's lookup (TMDB) once it offers them:
         GET perch-app.pages.dev/poster?tmdb=ID&season=N
           -> { stills: { "1": url, "2": url }, backdrop: url }
       Until then: the wide backdrop from the post, else the poster on
       a blur. Nothing breaks when the lookup has no stills.
       ============================================================== */
    var TKEY = '23c84564f461db4829e7142a226cf1b00b1b1f8a87afb1601b081221f74f29cc'; /* public API key, not a secret */
    var PERCH = 'https://perch-app.pages.dev/poster';
    var HOUR = 3600000, DAY = 24 * HOUR;
    function lsGet(k, ttl) { try { var c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.t < (c.e ? Math.min(ttl, 6 * HOUR) : ttl)) return c.v; } catch (e) {} return null; }
    function lsSet(k, v, empty) { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), v: v, e: empty ? 1 : 0 })); } catch (e) {} }
    var PEND = {};
    function cached(k, ttl, make, isEmpty) {
      var c = lsGet(k, ttl); if (c) return Promise.resolve(c);
      if (PEND[k]) return PEND[k];
      return PEND[k] = make().then(function (v) { delete PEND[k]; lsSet(k, v, isEmpty && isEmpty(v)); return v; }, function (e) { delete PEND[k]; throw e; });
    }
    function tget(path) {
      return fetch('https://api.trakt.tv' + path, { headers: { 'trakt-api-version': '2', 'trakt-api-key': TKEY } }).then(function (r) { if (!r.ok) throw new Error('Trakt ' + r.status); return r.json(); });
    }
    /* which show on Trakt: the card's own slug, the Trakt link, else a search by title */
    function findShow(x) {
      var m = String(x.url || '').match(/trakt\.tv\/shows\/([^\/?#]+)/);
      var slug = x.slug || (m ? decodeURIComponent(m[1]) : '');
      if (slug) return Promise.resolve({ slug: slug, tmdb: x.tmdb || 0 });
      return cached('tgo_den_find_v1_' + norm(x.t) + (x.y || ''), 30 * DAY, function () {
        return tget('/search/show?query=' + encodeURIComponent(x.t) + '&limit=8').then(function (list) {
          /* same title first; among those, the year in the post, else the newest
             (a remake like Carrie shares its name with older shows) */
          var same = (list || []).filter(function (r) { return r.show && norm(r.show.title) === norm(x.t); }).map(function (r) { return r.show; });
          same.sort(function (a, b) { return (String(b.year) === String(x.y)) - (String(a.year) === String(x.y)) || (b.year || 0) - (a.year || 0); });
          var hit = same[0] || null;
          if (!hit && list && list[0]) hit = list[0].show;
          if (!hit || !hit.ids || !hit.ids.slug) throw new Error('no show');
          return { slug: hit.ids.slug, tmdb: hit.ids.tmdb || 0 };
        });
      });
    }
    /* Nov 25 (Toby): Where to watch and More on Trakt for every show */
    function tvWatch(tmdb) { return 'https://www.themoviedb.org/tv/' + tmdb + '/watch'; }
    function trSeason(slug, n) { return 'https://trakt.tv/shows/' + encodeURIComponent(slug) + (n ? '/seasons/' + n : ''); }
    /* a rated season: just the show's Trakt page and TMDB number (no episodes or pictures) */
    var TVL = {};
    function loadTvLinks(x) {
      if (TVL[x.id]) return Promise.resolve(TVL[x.id]);
      return findShow(x).then(function (f) {
        if (f.tmdb) return f;
        return showInfo(f.slug).then(function (s) { return { slug: f.slug, tmdb: s.tmdb }; }, function () { return f; });
      }).then(function (f) { TVL[x.id] = f; return f; }, function () { return null; });
    }
    function showInfo(slug) {
      return cached('tgo_den_show_v1_' + slug, 7 * DAY, function () {
        return tget('/shows/' + encodeURIComponent(slug) + '?extended=full').then(function (s) {
          return { ov: s.overview || '', net: s.network || '', genres: s.genres || [], cert: s.certification || '', status: s.status || '', y: s.year || '', tmdb: (s.ids && s.ids.tmdb) || 0, trakt: (s.ids && s.ids.trakt) || 0 };
        });
      });
    }
    function seasonEps(slug, n) {
      return cached('tgo_den_eps_v1_' + slug + '_' + n, 6 * HOUR, function () {
        return tget('/shows/' + encodeURIComponent(slug) + '/seasons/' + n + '?extended=full').then(function (list) {
          return (list || []).map(function (e) { return { n: e.number || 0, t: e.title || '', ov: e.overview || '', rt: e.runtime || 0, air: e.first_aired || '' }; }).filter(function (e) { return e.n > 0; });
        });
      });
    }
    /* Nov 12 (Toby: a watched episode should say WHEN he watched it): the day
       each episode of this season was finished, from his public Trakt history */
    var TUSER = 'technogeek75';
    function seenDates(traktId, n) {
      if (!traktId) return Promise.resolve({});
      return cached('tgo_den_seen_v1_' + traktId + '_' + n, HOUR / 2, function () {
        return tget('/users/' + TUSER + '/history/shows/' + traktId + '?limit=300').then(function (list) {
          var out = {};
          (list || []).forEach(function (h) {
            var e = h.episode; if (!e || e.season !== n || !h.watched_at) return;
            if (!out[e.number] || h.watched_at > out[e.number]) out[e.number] = h.watched_at;
          });
          return out;
        });
      }, function (v) { for (var k in v) return false; return true; });
    }
    function okImg(u) { return /^https:\/\/image\.tmdb\.org\//.test(String(u || '')) ? u : ''; }
    function stillsFor(tmdb, n) {
      if (!tmdb) return Promise.resolve({ st: {}, bd: '' });
      return cached('tgo_den_stills_v1_' + tmdb + '_' + n, 7 * DAY, function () {
        return fetch(PERCH + '?tmdb=' + tmdb + '&season=' + n).then(function (r) { return r.json(); }).then(function (d) {
          var st = {}, src = (d && d.stills) || {};
          for (var k in src) { if (okImg(src[k])) st[k] = src[k]; }
          return { st: st, bd: okImg(d && d.backdrop) };
        });
      }, function (v) { var any = false; for (var k in v.st) any = true; return !any && !v.bd; });
    }
    /* a wide (landscape) picture: TMDB backdrops and stills, never a poster */
    function wide(u) { return /image\.tmdb\.org\/t\/p\/(?:w1280|w780|w300|original)\//.test(String(u || '')) || /\/(?:backdrop|still)s?\//i.test(String(u || '')); }

    /* everything Trakt + Perch know about a show he is watching: T[x.id] */
    var T = {}, P = {};
    function loadShow(x) {
      if (x.kind !== 'TV' || !x.season) return Promise.resolve(null);
      var t = T[x.id] = T[x.id] || { key: '' }, key = x.season + '|' + x.ep;
      if (t.key === key && t.done) return Promise.resolve(t);
      if (t.key === key && t.p) return t.p;
      t.key = key;
      return t.p = findShow(x).then(function (f) {
        t.slug = f.slug;
        var a = seasonEps(f.slug, x.season).then(function (e) { t.eps = e; }, function () {});
        var b = showInfo(f.slug).then(function (s) { t.show = s; return s.tmdb || f.tmdb; }, function () { return f.tmdb; })
          .then(function (tmdb) {
            var c = seenDates(t.show && t.show.trakt, x.season).then(function (d) { t.seen = d; }, function () {});
            return Promise.all([c, stillsFor(tmdb, x.season).then(function (s) { t.st = s.st; t.bd = s.bd; }, function () {})]);
          });
        return Promise.all([a, b]);
      }).then(function () { t.done = true; t.p = null; return t; }, function () { t.done = true; t.p = null; return t; });
    }
    /* the picture for an item: the episode's still, the show's backdrop, the post's backdrop */
    function wideArt(x) {
      var t = T[x.id], p = P[x.url];
      if (t && t.st && t.st[x.ep]) return t.st[x.ep];
      if (p && p.bd) return p.bd;
      if (wide(x.cover)) return x.cover;
      if (t && t.bd) return t.bd;
      return '';
    }

    /* ---- the full post, read from the post's own page ---- */
    function ptxt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function nostars(s) { return String(s || '').replace(/[★☆½]{2,}/g, ' ').replace(/My Rating Scale\s*↗?/gi, ' ').replace(/\s+/g, ' ').trim(); }
    /* Nov 12: Perch's book progress card labels his words "My thoughts so far" */
    var LBL = /^my (?:thoughts|take|review)(?: so far)?\s*:?$/i;
    function paras(el) {
      var ps = el.querySelectorAll('p'), out = [];
      if (ps.length) { [].forEach.call(ps, function (p) { var s = nostars(ptxt(p)); if (s) out.push(s); }); return out; }
      var c = el.cloneNode(true);
      [].forEach.call(c.querySelectorAll('br'), function (b) { b.parentNode.replaceChild(c.ownerDocument.createTextNode('\n'), b); });
      c.textContent.split(/\n+/).forEach(function (s) { s = nostars(s.replace(/\s+/g, ' ')); if (s) out.push(s); });
      return out;
    }
    function readPost(html) {
      var out = { facts: [], thoughts: [], syn: '', tag: '', bd: '', trailer: '', where: '', tmdb: '', trakt: '', scale: '', isbn: '', rbe: null };
      var doc; try { doc = new DOMParser().parseFromString(String(html || ''), 'text/html'); } catch (e) { return out; }
      /* the post's own Reply by email link (Micro.blog plugin), reused as is in "This post" */
      var rb = doc.querySelector('a.reply-by-email[data-meta]');
      if (rb) out.rbe = { href: rb.getAttribute('href') || '/reply-by-email/', meta: rb.getAttribute('data-meta') || '' };
      var ec = doc.querySelector('.e-content'); if (!ec) return out;
      [].forEach.call(ec.querySelectorAll('script,style,.quoteback-footer'), function (n) { n.parentNode.removeChild(n); });
      var q = function (s) { return ec.querySelector(s); };
      var bd = q('img.review-backdrop'); if (bd) out.bd = okImg(bd.getAttribute('src'));
      /* Dec 4 (Toby): Perch's Markdown card (div.review-md, see the theme's
         partials/card-md.html for its shape). Same pieces as the HTML card:
         the first picture is the backdrop unless it's a poster card, facts
         are "Label: value" list items, his words are the note minus its
         label. */
      var md = q('.review-md'), mdNote = md ? md.querySelector('.review-md-note') : null;
      if (md) {
        var mi = md.querySelector(':scope > p img');
        if (mi && !/review-md--poster/.test(md.className) && !out.bd) out.bd = okImg(mi.getAttribute('src'));
        /* Perch spec v1: a poster card (Watchlist) still names its backdrop */
        if (!out.bd && md.getAttribute('data-backdrop')) out.bd = okImg(md.getAttribute('data-backdrop'));
        [].forEach.call(md.querySelectorAll('.review-md-facts li'), function (li) {
          var s = li.querySelector('strong'), l = ptxt(s).replace(/:\s*$/, ''), v = s ? ptxt(li).slice(ptxt(s).length).trim() : '';
          if (l && v) out.facts.push([l, v]);
        });
      }
      [].forEach.call(ec.querySelectorAll('.review-fact-label'), function (l) {
        var v = l.nextElementSibling; if (v && ptxt(l) && ptxt(v)) out.facts.push([ptxt(l), ptxt(v)]);
      });
      out.tag = ptxt(q('.review-tagline') || q('.review-md-tagline'));
      var syn = q('.review-synopsis') || q('.review-about') || q('.review-md-synopsis');
      out.syn = ptxt(syn);
      if (out.tag && out.syn.indexOf(out.tag) === 0) out.syn = out.syn.slice(out.tag.length).trim();
      /* his own words: a marked cell, else whatever follows a "My thoughts" label */
      var th = q('.review-thoughts, .movie-card-thoughts') || mdNote;
      if (!th) {
        [].some.call(ec.querySelectorAll('p,div,td,span,h4,h5,strong'), function (l) {
          if (l.children.length || !LBL.test(ptxt(l))) return false;
          var n = l.nextElementSibling || (l.parentNode && l.parentNode !== ec ? l.parentNode.nextElementSibling : null);
          if (n) { th = n; l.setAttribute('data-den-label', '1'); }
          return !!n;
        });
      }
      /* the label itself ("My thoughts so far") is never one of his paragraphs */
      if (th) out.thoughts = paras(th).filter(function (s) { return !LBL.test(s); });
      /* the Markdown note's own label ("Why I'm watching", "On my radar") */
      if (th && th === mdNote) { var nl = mdNote.querySelector(':scope > p:first-child > strong:only-child'); if (nl && out.thoughts[0] === nostars(ptxt(nl))) out.thoughts.shift(); }
      /* a quote in the card is the synopsis (the old "Watched" cards) */
      if (!out.syn) {
        [].some.call(ec.querySelectorAll('blockquote'), function (b) {
          if (b === th || (th && (th.contains(b) || b.contains(th))) || /quoteback/.test(b.className)) return false;
          if (b.parentNode === ec) return false;
          out.syn = ptxt(b); return !!out.syn;
        });
      }
      /* plain posts: the post's own paragraphs are what he wrote */
      [].forEach.call(ec.children, function (c) {
        if (!/^(P|BLOCKQUOTE|UL|OL)$/.test(c.tagName) || c === th || /quoteback/.test(c.className)) return;
        var s = nostars(ptxt(c)); if (!s || s === out.syn || s.length < 3) return;
        if (out.thoughts.indexOf(s) < 0) out.thoughts.push(s);
      });
      [].forEach.call(ec.querySelectorAll('a[href]'), function (a) {
        var h = a.getAttribute('href') || '', tx = ptxt(a);
        if (/^https?:\/\/(?:www\.)?(?:youtu\.be|youtube\.com)\//i.test(h)) { if (!out.trailer) out.trailer = h; }
        else if (/^https?:\/\/(?:www\.)?themoviedb\.org\//i.test(h)) { if (/where to watch/i.test(tx)) out.where = h; else if (!out.tmdb) out.tmdb = h; }
        else if (/^https?:\/\/(?:www\.)?trakt\.tv\//i.test(h)) { if (!out.trakt) out.trakt = h; }
        else if (/rating-scale/i.test(h)) { if (!out.scale) out.scale = h; }
        var m = h.match(/(?:\/books\/|[?&]vid=ISBN)(97[89]\d{10})\b/); if (m && !out.isbn) out.isbn = m[1];
      });
      return out;
    }
    function local(u) { u = String(u || ''); return u.charAt(0) === '/' || u.indexOf(location.origin) === 0; }
    function loadPost(x) {
      if (!x || !local(x.url) || /^\/(?:reading|watching|watched)\/?$/.test(x.url)) return Promise.resolve(null);
      if (P[x.url]) return Promise.resolve(P[x.url]);
      if (PEND['p' + x.url]) return PEND['p' + x.url];
      return PEND['p' + x.url] = fetch(x.url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
        var p = readPost(t);
        /* Nov 12 (Toby): a short progress update has no summary of its own.
           The summary, facts and ISBN then come from the earlier post for the
           same book that has them (x.surl, set by the page data). */
        if (!x.surl || x.surl === x.url || !local(x.surl)) return p;
        return fetch(x.surl, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t2) {
          var o = readPost(t2);
          if (!p.syn) { p.syn = o.syn; if (!p.tag) p.tag = o.tag; }
          if (!p.facts.length) p.facts = o.facts;
          if (!p.isbn) p.isbn = o.isbn;
          return p;
        }, function () { return p; });
      }).then(function (p) {
        delete PEND['p' + x.url]; return P[x.url] = p;
      }, function () { delete PEND['p' + x.url]; return null; });
    }

    /* what Trakt knows about a title on the Waiting for list (found through
       the Trakt link in its post): synopsis, release date, running time, genres */
    var I = {};
    function loadInfo(x, p) {
      var src = (p && p.trakt) || (x.fin ? x.url : '');
      var m = src ? src.match(/trakt\.tv\/(movies|shows)\/([^\/?#]+)/) : null;
      if (!m) return Promise.resolve(null);
      var key = m[1] + '/' + decodeURIComponent(m[2]);
      return cached('tgo_den_info_v1_' + key, 7 * DAY, function () {
        return tget('/' + m[1] + '/' + encodeURIComponent(decodeURIComponent(m[2])) + '?extended=full').then(function (j) {
          return { ov: j.overview || '', tag: j.tagline || '', tmdb: (j.ids && j.ids.tmdb) || 0, rel: j.released || j.first_aired || '', rt: j.runtime || 0, genres: j.genres || [], cert: j.certification || '', type: m[1] };
        });
      }).then(function (v) { I[x.url] = v; return v; }, function () { return null; });
    }
    /* ---------- every movie's details and "The crowd" (Nov 20, Toby, mockup v173) ----------
       A movie's screen gets the same rows whether he rated it, hasn't rated
       it yet, or is waiting for it: Watched, Director, Starring, Released
       and Runtime (only what is missing is added). They come from Trakt,
       found through the post's Trakt link, else the TMDB number in its
       "Where to watch" link, else the title and year. "The crowd" shows
       TMDB, IMDb and Rotten Tomatoes from Perch's /crowd lookup (it keeps
       the OMDb key on Perch's server). It asks only once a movie's screen
       is open, after the screen shows; a score that is missing is left
       out, and with none at all the row stays hidden. Movies only. */
    var MV = {}, CR = {};
    var CROWD = 'https://perch-app.pages.dev/crowd';
    function tmdbOf(p) { var m = String((p && (p.where || p.tmdb)) || '').match(/themoviedb\.org\/movie\/(\d+)/); return m ? +m[1] : 0; }
    function slugOf(x, p) { var m = String((p && p.trakt) || x.url || '').match(/trakt\.tv\/movies\/([^\/?#]+)/); return m ? decodeURIComponent(m[1]) : ''; }
    function mvOf(m, pp) {
      var ids = m.ids || {}, dir = [], cast = [];
      if (pp) {
        dir = ((pp.crew && pp.crew.directing) || []).filter(function (c) { return (c.jobs || [c.job]).indexOf('Director') >= 0; }).map(function (c) { return c.person && c.person.name; }).filter(Boolean).slice(0, 2);
        cast = (pp.cast || []).map(function (c) { return c.person && c.person.name; }).filter(Boolean).slice(0, 3);
      }
      return { slug: ids.slug || '', tmdb: ids.tmdb || 0, imdb: ids.imdb || '', rel: m.released || '', rt: m.runtime || 0, dir: dir, cast: cast };
    }
    function loadMovie(x, p) {
      if (x.kind !== 'Movie') return Promise.resolve(null);
      if (MV[x.url]) return Promise.resolve(MV[x.url]);
      var slug = slugOf(x, p), tm = tmdbOf(p), yr = /^\d{4}$/.test(String(x.y || '')) ? String(x.y) : '';
      var key = slug ? 's:' + slug : tm ? 't:' + tm : x.t ? 'q:' + String(x.t).toLowerCase() + '|' + yr : '';
      if (!key) return Promise.resolve(null);
      return cached('tgo_den_mv_v1_' + key, 30 * DAY, function () {
        var one = function (a) { if (!a || !a.length || !a[0].movie) throw 0; return a[0].movie; };
        var find = slug ? tget('/movies/' + encodeURIComponent(slug) + '?extended=full')
          : tm ? tget('/search/tmdb/' + tm + '?type=movie&extended=full').then(one)
          : tget('/search/movie?query=' + encodeURIComponent(x.t) + (yr ? '&years=' + yr : '') + '&extended=full&limit=1').then(one);
        return find.then(function (m) {
          if (!m.ids || !m.ids.slug) return mvOf(m, null);
          return tget('/movies/' + encodeURIComponent(m.ids.slug) + '/people').then(function (pp) { return mvOf(m, pp); }, function () { return mvOf(m, null); });
        });
      }, function (v) { return !v.dir.length && !v.cast.length; }).then(function (v) { MV[x.url] = v; return v; }, function () { return null; });
    }
    function loadCrowd(x, mv) {
      if (x.kind !== 'Movie' || !mv || !(mv.tmdb || mv.imdb)) return Promise.resolve(null);
      if (CR[x.url]) return Promise.resolve(CR[x.url]);
      var q = mv.tmdb ? 'tmdb=' + mv.tmdb : 'imdb=' + encodeURIComponent(mv.imdb);
      var nul = function (v) { return v === null || v === undefined || v === '' || v === 'N/A' || !isFinite(+v) ? null : +v; };
      return cached('tgo_den_crowd_v1_' + q, DAY, function () {
        return fetch(CROWD + '?' + q).then(function (r) { if (r.status === 404) return {}; if (!r.ok) throw 0; return r.json(); }).then(function (j) {
          return { tmdb: nul(j.tmdb), imdb: nul(j.imdb), rt: nul(j.rt) };
        });
      }, function (v) { return v.tmdb === null && v.imdb === null && v.rt === null; }).then(function (v) { CR[x.url] = v; return v; }, function () { return null; });
    }
    /* adds only the movie rows a screen is missing, in this order:
       Watched, Director, Starring, Released, Runtime */
    function movieRows(x, rows, watched) {
      if (x.kind !== 'Movie') return rows;
      var mv = MV[x.url] || null, fi = I[x.url] || null, out = rows.filter(Boolean).slice();
      var at = function (re) { for (var k = 0; k < out.length; k++) if (re.test(out[k][0])) return k; return -1; };
      if (watched && at(/^(?:date\s+)?watched/i) < 0) out.unshift(['Watched', watched]);
      var after = function (re) { var k = -1; out.forEach(function (r, j) { if (re.test(r[0])) k = j; }); return k + 1; };
      if (mv && mv.dir.length && at(/^direct/i) < 0) out.splice(after(/^(?:date\s+)?watched/i), 0, [mv.dir.length > 1 ? 'Directors' : 'Director', mv.dir.join(', ')]);
      if (mv && mv.cast.length && at(/^(?:starring|stars|cast)/i) < 0) out.splice(after(/^(?:date\s+)?watched|^direct/i), 0, ['Starring', mv.cast.join(', ')]);
      var rel = (fi && fi.rel) || (mv && mv.rel) || '', rt = (fi && fi.rt) || (mv && mv.rt) || 0, ri = at(/^(?:released|coming|release date)/i);
      if (rel) { var row = [new Date(rel) > new Date() ? 'Coming' : 'Released', longDate(rel)]; if (ri < 0) out.push(row); else if (/^\d{4}$/.test(String(out[ri][1]))) out[ri] = row; }
      if (rt && at(/^(?:runtime|running time)/i) < 0) out.push(['Runtime', rt + ' min']);
      return out;
    }
    function crowdHtml(x) {
      var c = x.kind === 'Movie' ? CR[x.url] : null; if (!c) return '';
      var cells = [];
      if (c.tmdb !== null) cells.push(['TMDB', Math.round(c.tmdb) + '%', '']);
      if (c.imdb !== null) cells.push(['IMDb', c.imdb.toFixed(1), '/10']);
      if (c.rt !== null) cells.push(['Rotten Tomatoes', Math.round(c.rt) + '%', '']);
      if (!cells.length) return '';
      var via = cells.filter(function (k) { return k[0] !== 'TMDB'; }).map(function (k) { return k[0]; });
      var credit = 'Scores from ' + (c.tmdb !== null ? 'TMDB' + (via.length ? ', and ' : '') : '') + (via.length ? via.join(' and ') + ' through OMDb' : '');
      return '<div class="crowd"><div class="lbl">The crowd</div><dl class="cells">' + cells.map(function (k) {
        return '<div class="cell"><dt class="k">' + k[0] + '</dt><dd class="v">' + esc(k[1]) + (k[2] ? '<small>' + k[2] + '</small>' : '') + '</dd></div>';
      }).join('') + '</dl><p class="src">' + credit + '</p></div>';
    }
    function longDate(iso) {
      var d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso); if (!iso || isNaN(d)) return '';
      return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
    }

    /* ---- the pieces of a detail screen ---- */
    var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function airDate(iso) {
      var d = new Date(iso); if (!iso || isNaN(d)) return '';
      return MONS[d.getMonth()] + ' ' + d.getDate() + (d.getFullYear() !== new Date().getFullYear() ? ', ' + d.getFullYear() : '');
    }
    function cap(s) { s = String(s || '').replace(/-/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }
    function ext(label, href, cls) {
      return '<a class="btn ' + (cls || 'ghost') + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + ' ' + ic('out') + '</a>';
    }
    function factsHtml(rows) {
      rows = rows.filter(function (r) { return r && r[1]; });
      return rows.length ? '<dl class="facts">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' : '';
    }
    /* "This post" (Nov 20, Toby, mockup v174): any title with a post of his
       gets a row like Classic's. Reply by email is the post's own link from
       the Micro.blog plugin (its click script is on every page), so the
       subject and address are the post's.
       Nov 22 (Toby, mockups v184-v189): one bar shared with Word Nerd
       (hutch.js, hxConv): Reply by email, Copy link, and Reply / "2
       replies", which opens the post's conversation right here. */
    function thisPost(x, p) {
      /* Nov 22: drawn before the post has loaded too (Reply from the Blog
         lands here); Reply by email joins it once the post is read */
      if (!local(x.url) || /^\/(?:reading|watching|watched)\/?$/.test(x.url) || !window.hxConv) return '';
      hxConv.count(x.url);
      return hxConv.bar(x.url, p && p.rbe);
    }
    function permaHtml(text, x) {
      var link = local(x.url) && !/^\/(?:reading|watching|watched)\/?$/.test(x.url) ? '<a href="' + esc(x.url) + '">Permalink</a>' : '';
      return text || link ? '<div class="perma">' + (link ? ic('link') : '') + '<span>' + esc(text) + '</span>' + link + '</div>' : '';
    }
    /* the short summary in the page data is sometimes only a card's leftovers
       ("Season 1 My Rating Scale", "Watch on YouTube"); those are not a summary */
    function sumOf(x) {
      var s = String(x.sum || '').replace(/My Rating Scale\s*↗?/gi, ' ').replace(/▶?\s*Watch on YouTube/gi, ' ').replace(/\bSeason\s+\d+\b/gi, ' ').replace(/\s+/g, ' ').trim();
      return s.length >= 40 ? x.sum : '';
    }
    function synHtml(p, x, label) {
      var h = '';
      if (p && (p.syn || p.tag)) h += '<div class="lbl">' + label + '</div>' + (p.tag ? '<p class="tagline">' + esc(p.tag) + '</p>' : '') + (p.syn ? '<p class="summary">' + esc(p.syn) + '</p>' : '');
      /* Nov 13 (Toby, v133): a book in progress shows the newest post's thoughts, so the label carries that post's day */
      if (p && p.thoughts.length) h += '<div class="lbl">My thoughts' + (x.log && x.d ? ' · ' + esc(x.d) : '') + '</div><div class="thoughts">' + p.thoughts.map(function (s) { return '<p class="summary">' + esc(s) + '</p>'; }).join('') + '</div>';
      /* the short summary from the page data only stands in until the post itself has been read */
      if (!h && sumOf(x) && !p) h = '<div class="lbl">Summary</div><p class="summary">' + esc(sumOf(x)) + '</p>';
      return h;
    }
    /* Nov 12 (Toby, mockup v131): every progress post for the book, newest
       first: date, page and percent. Dates and pages only, never the days
       between them. Hidden when there is a single post. */
    function logHtml(x) {
      var log = (x.log || []).filter(function (s) { return s && (s.page || s.pct >= 0); });
      /* two posts at the same page are one step: keep the earlier one (when he got there) */
      log = log.filter(function (s, i) { var o = log[i + 1]; return !(o && o.page === s.page && o.pct === s.pct); });
      if (log.length < 2) return '';
      return '<div class="lbl">Progress log</div><ul class="plog">' + log.map(function (s, i) {
        var pc = s.pct >= 0 ? Math.min(100, s.pct) : (s.total ? Math.round(s.page / s.total * 100) : -1);
        return '<li' + (i ? '' : ' class="first"') + '><a href="' + esc(s.url) + '"><span class="lgd">' + esc(s.d) + '</span><span class="lgm"><b>' + (s.page ? 'Page ' + s.page : pc + '% read') + '</b>' +
          (pc >= 0 ? '<span class="mini"><i style="width:' + pc + '%"></i></span>' : '') + '</span><span class="lgp">' + (pc >= 0 && s.page ? pc + '%' : '') + '</span></a></li>';
      }).join('') + '</ul>';
    }
    /* Jan 1, 2027 (Toby: "when currently reading becomes a rating it should
       carry its journal log with the rating"): a finished book keeps its
       reading story. Every progress post from the Reading calendar, newest
       first, under Finished; the oldest one says Started (Toby: "yeah",
       one row, not a repeat of that date). The post that opened it from
       the Blog app is marked. */
    var HL = '';
    function shortDay(iso) { var d = new Date(iso + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
    function journeyHtml(x) {
      var key = x.n || norm(x.t), steps = RC.filter(function (r) { return r.n === key && r.u !== x.url && (r.pg || r.pct >= 0); })
        .sort(function (a, b) { return a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0; });
      steps = steps.filter(function (s, i) { var o = steps[i + 1]; return !(o && o.pg === s.pg && o.pct === s.pct); });
      if (!steps.length) return '';
      var row = function (cls, d, b, pc, right, url) {
        var inner = '<span class="lgd">' + esc(d) + '</span><span class="lgm"><b>' + b + '</b>' + (pc >= 0 ? '<span class="mini"><i style="width:' + pc + '%"></i></span>' : '') + '</span><span class="lgp">' + right + '</span>';
        return '<li class="' + cls + '">' + (url ? '<a href="' + esc(url) + '">' + inner + '</a>' : '<div class="jrow">' + inner + '</div>') + '</li>';
      };
      return '<div class="lbl">Reading journey</div><ul class="plog jlog">' +
        row('jend jfin', x.d || '', 'Finished', 100, x.r ? '<span class="jst" aria-label="' + x.r + ' of 5 stars">' + Array(Math.round(x.r) + 1).join('★') + '</span>' : '', '') +
        steps.map(function (s, i) {
          var pc = s.pct >= 0 ? Math.min(100, s.pct) : (s.tot ? Math.round(s.pg / s.tot * 100) : -1);
          var b = (s.pg ? 'Page ' + s.pg + (s.tot ? ' of ' + s.tot : '') : pc + '% read') + (i === steps.length - 1 ? '<span class="jtag">Started</span>' : '');
          return row(s.u === HL ? 'hl' : '', shortDay(s.iso), b, pc, pc >= 0 && s.pg ? pc + '%' : '', s.u);
        }).join('') + '</ul>';
    }
    function bookLinks(x, p) {
      var isbn = p && p.isbn, qv = isbn || (x.t + (x.who ? ' ' + x.who : ''));
      if (!qv) return '';
      var e = encodeURIComponent(qv);
      return '<div class="lbl">Get the book</div><div class="btns">' + ext('Amazon', 'https://www.amazon.com/s?k=' + e) + ext('Bookshop.org', isbn ? 'https://bookshop.org/book/' + isbn : 'https://bookshop.org/search?keywords=' + e) + ext('Nook', 'https://www.barnesandnoble.com/s/' + e) + '</div>' +
        (isbn ? '<div class="lbl">On Micro.blog</div><div class="btns">' + ext('Add to my bookshelf', 'https://micro.blog/books/' + isbn, 'solid') + '</div><p class="hint">Opens this book on Micro.blog, where members pick a shelf.</p>' : '');
    }
    function epsHtml(x, t) {
      var eps = (t && t.eps) || []; if (!eps.length) return '';
      /* Nov 12 (Toby: "I was sure I finished ep 2"): Trakt only logs an episode
         once it is finished, so the logged episode is WATCHED (ticked, with its
         synopsis) and the one after it is "Up next". Later ones stay quiet. */
      var cur = x.fin ? eps.length : (x.ep || 0), st = (t && t.st) || {}, sd = (t && t.seen) || {};
      var open = OPENEPS[x.id], from = open ? 0 : Math.max(0, cur - 2), to = open ? eps.length : Math.min(eps.length, cur + 3);
      var rows = eps.slice(from, to).map(function (e) {
        var seen = cur && e.n <= cur, next = e.n === cur + 1, later = !seen && !next;
        var aired = e.air && new Date(e.air) <= new Date();
        var th = st[e.n] ? '<span class="eth">' + img(st[e.n]) + (seen ? '<em>' + ic('check') + '</em>' : '') + '</span>' : '<span class="enum' + (seen ? ' seen' : '') + (next ? ' now' : '') + '">' + (seen ? ic('check') : e.n) + '</span>';
        var when = airDate(e.air) ? (aired ? '' : 'Airs ') + airDate(e.air) : '';
        if (seen && sd[e.n] && airDate(sd[e.n])) when = 'Watched ' + airDate(sd[e.n]);
        var meta = [next ? 'Up next' : '', when, e.rt ? e.rt + ' min' : ''].filter(Boolean).join(' · ');
        return '<li class="ep' + (next ? ' now' : '') + (later ? ' later' : '') + (st[e.n] ? ' pic' : '') + '">' + th + '<span class="etx"><span class="en"><b>E' + e.n + '</b>' + (e.t ? ' · ' + esc(e.t) : '') + '</span>' +
          (meta ? '<span class="em">' + esc(meta) + '</span>' : '') + (seen && e.ov ? '<span class="es">' + esc(e.ov) + '</span>' : '') + '</span></li>';
      }).join('');
      var more = eps.length - (to - from);
      return '<div class="lbl">Season ' + x.season + '</div><ul class="eps">' + rows + '</ul>' +
        (more > 0 ? '<button type="button" class="epmore" data-eps="' + x.id + '">Show all ' + eps.length + ' episodes</button>' : (open && eps.length > 5 ? '<button type="button" class="epmore" data-eps="' + x.id + '">Show fewer</button>' : ''));
    }
    var OPENEPS = {};
    /* the body under the header: built from what is known now, rebuilt as Trakt and the post arrive */
    function bodyHtml(x) {
      var p = P[x.url] || null, t = T[x.id] || null, done = x.sec === 'history', h = '';
      if (t && t.eps && t.eps.length && !x.eps && x.sec === 'watching') { x.eps = t.eps.length; var rt0 = 0; t.eps.forEach(function (q) { if (q.n === x.ep) rt0 = q.rt; }); if (!x.rt && rt0) x.rt = rt0; }
      if ((x.sec === 'watching' || x.fin) && x.kind === 'TV') {
        var e = null; ((t && t.eps) || []).forEach(function (q) { if (q.n === x.ep) e = q; });
        var wd = t && t.seen && t.seen[x.ep] ? airDate(t.seen[x.ep]) : '';
        var small = [wd ? 'Watched ' + wd : '', e && e.rt ? e.rt + ' min' : (x.rt ? x.rt + ' min' : ''), !wd && e && e.air ? 'aired ' + airDate(e.air) : '', left(x) ? left(x).replace(/^(\d+) left/, function (m, n) { return n + (n === '1' ? ' episode left' : ' episodes left'); }) : ''].filter(Boolean).join(' · ');
        var name = (e && e.t) || x.epn;
        var val = x.ep ? 'E' + x.ep + (name ? ' · ' + esc(name) : '') : (x.season ? 'Season ' + x.season : '');
        if (!small && x.ep && x.eps && x.ep >= x.eps) small = 'Season finished';
        else if (x.ep && x.eps && x.ep >= x.eps) small += ' · season finished';
        if (x.fin) { val = 'Season ' + x.season + (x.eps ? ' · ' + x.eps + ' episodes' : ''); small = (x.d ? x.d + ' · ' : '') + 'Not rated yet'; }
        if (val) h += '<div class="prog"><div class="lbl first">' + (x.fin ? 'Finished' : 'Last watched') + '</div><div class="pv">' + val + (small ? '<span class="left">' + esc(small) + '</span>' : '') + '</div>' + (pct(x) >= 0 && !x.fin ? '<div class="bar"><i style="width:' + pct(x) + '%"></i></div>' : '') + '</div>';
        var ov = x.fin ? '' : (e && e.ov) || (p && p.syn) || sumOf(x);
        if (ov) h += '<p class="summary epsum">' + esc(ov) + '</p>';
        h += epsHtml(x, t);
        if (t && t.show && (t.show.ov || t.show.genres.length)) {
          var chips = t.show.genres.slice(0, 4).map(cap).concat([t.show.cert, t.show.net, cap(t.show.status)]).filter(Boolean);
          h += '<div class="lbl">About the show</div>' + (t.show.ov ? '<p class="summary">' + esc(t.show.ov) + '</p>' : '') + (chips.length ? '<div class="chips">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' : '');
        }
        if (p && p.thoughts.length) h += '<div class="lbl">My thoughts</div><div class="thoughts">' + p.thoughts.map(function (s) { return '<p class="summary">' + esc(s) + '</p>'; }).join('') + '</div>';
        /* Nov 25 (Toby): a show gets the same buttons as a movie, Where to
           watch first, then More on Trakt (this season's page) */
        var tb = '', tw = (p && p.where) || (t && t.show && t.show.tmdb ? tvWatch(t.show.tmdb) : '');
        if (tw) tb += ext('Where to watch', tw);
        if (t && t.slug) tb += ext('More on Trakt', trSeason(t.slug, x.season));
        else if (!local(x.url) && x.url) tb += ext('More on Trakt', x.url);
        if (tb) h += '<div class="btns">' + tb + '</div>' + (tw ? '<p class="hint">Where to watch lists the streaming, rent and buy choices.</p>' : '');
        if (x.fin) return h + thisPost(x, p) + permaHtml('Finished ' + (x.date || x.d) + ' · Not rated yet', x);
        return h + thisPost(x, p) + permaHtml(x.d ? (local(x.url) ? 'Last posted ' : 'Last watched ') + x.d : '', x);
      }
      if (x.kind === 'Book') {
        if (!done) {
          var pv = esc(where(x)) + (x.page && x.total && x.pct >= 0 ? ' · ' + x.pct + '%' : '');
          h += '<div class="prog"><div class="lbl first">Progress</div><div class="pv">' + pv + (x.page && x.total && x.total > x.page ? '<span class="left">' + (x.total - x.page) + ' pages to go</span>' : '') + '</div>' + (pct(x) >= 0 ? '<div class="bar"><i style="width:' + pct(x) + '%"></i></div>' : '') + '</div>';
        } else h += rateHtml(x, p);
        var bf = p && p.facts.length ? p.facts : [['Author', x.who], ['Published', x.y]];
        h += factsHtml(bf);
        h += synHtml(p, x, 'About the book');
        var lg = done ? journeyHtml(x) : logHtml(x);
        h += lg;
        h += bookLinks(x, p);
        /* "Started" is the first post about the book. Nov 13 (Toby): when the progress log is
           showing, it already gives every date, so the bottom line is the permalink alone */
        var st = x.sdate || x.date || x.d;
        return h + thisPost(x, p) + permaHtml(done ? 'Finished ' + (x.date || x.d) : (!lg && st ? 'Started ' + st : ''), x);
      }
      /* Waiting for (Nov 12, Toby): synopsis, release, where to watch, Trakt.
         Trakt does not give out streaming / rent / buy lists without a login
         (watchnow answers 403), so "Where to watch" opens TMDB's page for it. */
      if (x.sec === 'queue') {
        var i = I[x.url] || null;
        var qf = (p && p.facts.length ? p.facts.slice() : []);
        if (x.kind === 'Movie') qf = movieRows(x, qf, '');
        else {
          if (i && i.rel) qf.push([new Date(i.rel) > new Date() ? 'Coming' : 'Released', longDate(i.rel)]);
          if (i && i.rt) qf.push(['Runtime', i.rt + ' min']);
        }
        h += factsHtml(qf) + crowdHtml(x);
        var qs = (p && p.syn) || (i && i.ov) || '', qt = (p && p.tag) || (i && i.tag) || '';
        if (qs || qt) h += '<div class="lbl">Synopsis</div>' + (qt ? '<p class="tagline">' + esc(qt) + '</p>' : '') + (qs ? '<p class="summary">' + esc(qs) + '</p>' : '');
        if (p && p.thoughts.length) h += '<div class="lbl">My thoughts</div><div class="thoughts">' + p.thoughts.map(function (t0) { return '<p class="summary">' + esc(t0) + '</p>'; }).join('') + '</div>';
        if (i && (i.genres.length || i.cert)) h += '<div class="chips">' + i.genres.slice(0, 4).map(cap).concat([i.cert]).filter(Boolean).map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>';
        var qw = (p && p.where) || (i && i.tmdb ? 'https://www.themoviedb.org/' + (i.type === 'shows' ? 'tv' : 'movie') + '/' + i.tmdb + '/watch' : '');
        var qb = (qw ? ext('Where to watch', qw) : '') + (p && p.trailer ? ext('Trailer', p.trailer) : '') + (p && p.trakt ? ext('More on Trakt', p.trakt) : '');
        if (qb) h += '<div class="btns">' + qb + '</div>' + (qw ? '<p class="hint">Where to watch lists the streaming, rent and buy choices.</p>' : '');
        return h + thisPost(x, p) + permaHtml('On the Waiting for list · ' + relLine(x), x);
      }
      /* a movie or a show he rated, or a movie he is watching */
      if (x.fin) {
        var fi = I[x.url] || null;
        h += x.r ? rateHtml(x, p) : '<div class="rate"><b>Not rated yet</b></div>';
        h += x.kind === 'Movie' ? factsHtml(movieRows(x, [], x.date || x.d)) + crowdHtml(x)
          : factsHtml([['Released', fi && fi.rel ? longDate(fi.rel) : x.y], ['Runtime', fi && fi.rt ? fi.rt + ' min' : '']]);
        if (fi && (fi.ov || fi.tag)) h += '<div class="lbl">Synopsis</div>' + (fi.tag ? '<p class="tagline">' + esc(fi.tag) + '</p>' : '') + (fi.ov ? '<p class="summary">' + esc(fi.ov) + '</p>' : '');
        if (fi && (fi.genres.length || fi.cert)) h += '<div class="chips">' + fi.genres.slice(0, 4).map(cap).concat([fi.cert]).filter(Boolean).map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div>';
        var fw = x.tmdb ? 'https://www.themoviedb.org/movie/' + x.tmdb + '/watch' : '';
        h += '<div class="btns">' + (fw ? ext('Where to watch', fw) : '') + ext('More on Trakt', x.url) + '</div>' + (fw ? '<p class="hint">Where to watch lists the streaming, rent and buy choices.</p>' : '');
        return h + thisPost(x, p) + permaHtml('Watched ' + (x.date || x.d) + (x.r ? ' · Rated on Trakt' : ' · Not rated yet'), x);
      }
      if (done) h += rateHtml(x, p);
      var mf = p && p.facts.length ? p.facts.slice() : [[x.kind === 'TV' ? 'Created by' : 'Director', x.who], ['Released', x.y]];
      if (done && x.wdate && !mf.some(function (r) { return /^(?:date\s+)?(?:watched|finished)(?:\s+date|\s+on)?\s*:?$/i.test(r[0]); })) mf.push([x.kind === 'TV' ? 'Finished' : 'Watched', x.wdate]);
      if (done) mf = movieRows(x, mf, '');
      h += factsHtml(mf) + (done ? crowdHtml(x) : '');
      h += synHtml(p, x, 'Synopsis');
      var b = '';
      /* Nov 20 (Toby): a rated movie gets the same buttons as one he hasn't
         rated yet, Where to watch and More on Trakt, found through Trakt
         when the post itself has no link for them */
      var mv1 = done && x.kind === 'Movie' ? MV[x.url] || null : null;
      /* Nov 25 (Toby): a rated season too, found through Trakt the same way */
      var tv1 = done && x.kind === 'TV' ? TVL[x.id] || null : null;
      var mw = (p && p.where) || (mv1 && mv1.tmdb ? 'https://www.themoviedb.org/movie/' + mv1.tmdb + '/watch' : '') || (tv1 && tv1.tmdb ? tvWatch(tv1.tmdb) : '');
      if (mw) b += ext('Where to watch', mw);
      if (p && p.trailer) b += ext('Trailer', p.trailer);
      if (p && p.trakt) b += ext('More on Trakt', p.trakt);
      else if (mv1 && mv1.slug) b += ext('More on Trakt', 'https://trakt.tv/movies/' + encodeURIComponent(mv1.slug));
      else if (tv1 && tv1.slug) b += ext('More on Trakt', trSeason(tv1.slug, x.season));
      else if (p && p.tmdb && !p.where) b += ext('More on TMDB', p.tmdb);
      else if (!local(x.url) && x.url) b += ext('More on Trakt', x.url);
      if (b) h += '<div class="btns">' + b + '</div>' + ((mv1 || tv1) && mw ? '<p class="hint">Where to watch lists the streaming, rent and buy choices.</p>' : '');
      return h + thisPost(x, p) + permaHtml(x.sec === 'queue' ? 'On the Waiting for list' : done ? (x.wdate ? 'Rated ' : 'Finished ') + (x.date || x.d) : (x.d ? 'Started ' + x.d : ''), x);
    }
    function rateHtml(x, p) {
      return '<div class="rate">' + stars(x.r) + '<b>' + rtext(x.r) + ' of 5</b>' + (p && p.scale ? '<a class="scale" href="' + esc(p.scale) + '">My rating scale</a>' : '') + '</div>';
    }
    function headHtml(x) {
      var done = x.sec === 'history', t = T[x.id];
      if (t && t.eps && t.eps.length && !x.eps && x.sec === 'watching') x.eps = t.eps.length;
      var meta = x.kind === 'Book' ? 'Book' + (x.y ? ' · ' + esc(x.y) : '') : (x.kind === 'TV' ? 'TV' : 'Movie') + ((x.y || (t && t.show && t.show.y)) ? ' · ' + esc(x.y || t.show.y) : '') + (x.kind === 'TV' && t && t.show && t.show.net && !done ? ' · ' + esc(t.show.net) : '');
      var sub = '';
      if (x.kind === 'Book') sub = x.who ? 'by ' + esc(x.who) : '';
      else if (x.kind === 'TV') sub = x.season ? 'Season ' + x.season + (!done && x.ep ? (x.eps ? ' · ' + x.ep + ' of ' + x.eps + ' watched' : ' · Episode ' + x.ep) : '') : '';
      if (x.sec === 'queue') sub = relLine(x);
      var w = x.kind === 'Book' ? '' : wideArt(x);
      var info = '<div class="info"><div class="meta">' + meta + '</div><h2>' + esc(x.t) + '</h2>' + (sub ? '<div class="sub2">' + sub + '</div>' : '') + '</div>';
      if (w) return '<div class="dhero" style="background:' + grad(x) + '">' + img(w, 'hpic') + info + '</div>';
      var bg = x.cover ? img(x.cover, 'bgimg') : '';
      return '<div class="dtop' + (x.kind === 'Movie' ? ' mv' : '') + '"><div class="bg" style="background:' + (x.kind === 'Book' ? bookBg(x) : grad(x)) + '"></div>' + bg + '<div class="art">' + art(x) + '</div>' + info + '</div>';
    }
    function detail(x) {
      if (!x) return '<p class="none pad">Pick something on the left.</p>';
      var hh = headHtml(x), bh = bodyHtml(x);
      LAST[x.id] = { h: hh, b: bh };
      return '<div class="dx" data-dx="' + esc(x.id) + '"><div class="dxhead">' + hh + '</div><div class="dbody">' + bh + '</div></div>';
    }
    /* fill in what arrives after the screen opens; only the part that changed is redrawn */
    var LAST = {};
    function patch(x) {
      var hh = headHtml(x), bh = bodyHtml(x), was = LAST[x.id] || {};
      [].forEach.call(root.querySelectorAll('.dx'), function (el) {
        if (el.getAttribute('data-dx') !== x.id) return;
        var he = el.querySelector('.dxhead'), be = el.querySelector('.dbody');
        if (he && was.h !== hh) he.innerHTML = hh;
        if (be && was.b !== bh) be.innerHTML = bh;
      });
      LAST[x.id] = { h: hh, b: bh };
    }
    function hydrate(x) {
      if (!x) return;
      loadPost(x).then(function (p) { if (p) patch(x); if (x.sec === 'queue') loadInfo(x, p).then(function (i) { if (i) patch(x); }); });
      if (x.sec === 'watching' || (x.fin && x.kind === 'TV')) loadShow(x).then(function (t) { if (t) { patch(x); paintCards(); } });
      if (x.fin && x.kind === 'Movie') loadInfo(x, null).then(function (i) { if (i) patch(x); });
      if (x.kind === 'TV' && x.sec === 'history' && !x.fin) loadTvLinks(x).then(function (v) { if (v) patch(x); });
      /* every movie (Nov 20): the missing rows, then The crowd */
      if (x.kind === 'Movie' && (x.sec === 'history' || x.sec === 'queue')) {
        loadPost(x).then(function (p) { return loadMovie(x, p); }).then(function (mv) {
          if (!mv) return null; patch(x); return loadCrowd(x, mv);
        }).then(function (c) { if (c) patch(x); }, function () {});
      }
    }
    function setName(t) { if (hbName) hbName.textContent = t; }
    function show(v, on) { v.classList.toggle('off', !on); v.setAttribute('aria-hidden', on ? 'false' : 'true'); if (!on) v.inert = true; else v.inert = false; }
    /* ---------- opened from the Blog (Nov 18, Toby, mockup v168) ----------
       A Blog card's "Open in Den" opens one title. "Browse the Den" opens
       the Den's main screen from there, and Back goes one step at a time:
       the main screen, then the title, then the Blog where he left it.
       Phones: the button sits on a slim line under the app bar (the bar
       already names the shelf). Laptops: it sits in the app bar. Back says "Blog"
       while the next tap goes to the Blog. */
    var brwBtn = null;
    function brwStrip(x) {
      return '<div class="hx-brw">' +
        '<button type="button" class="hx-brw-b" data-browse="1">Browse the Den <span aria-hidden="true">›</span></button></div>';
    }
    function browse() { go({ view: 'home', sec: null, id: null, filter: 'All', browse: true }, true); homeEl.scrollTop = 0; }
    function syncBlog() {
      var hs = history.state, first = !(hs && hs.hxd) || !!hs.link;
      if (ctx.backTo) ctx.backTo(ctx.fromBlog && first ? 'Blog' : null);
      var on = !!state.link && two() && state.view !== 'home';
      if (on && !brwBtn) {
        brwBtn = ctx.el('<button type="button" class="hb-brw" data-browse="1">Browse the Den <span aria-hidden="true">›</span></button>');
        ctx.bar.insertBefore(brwBtn, ctx.bar.querySelector('.hb-home'));
        brwBtn.addEventListener('click', browse);
      }
      if (brwBtn) brwBtn.hidden = !on;
    }
    function render() {
      renderView(); syncBlog();
      /* Dec 15 (Toby: "i open in den then open the book post, and i dont see
         go back to den anywhere"): a list or a title is open, so a Hutch
         window shows a Back arrow in its title bar (hutch.js, winSync) */
      ctx.bar.classList.toggle('hb-sub', state.view !== 'home' || !!state.browse);
    }
    function renderView() {
      var s = state;
      if (s.view === 'home') { show(vList, false); show(vDetail, false); setName(ctx.app[0]); return; }
      var x = s.id ? get(s.id) : null;
      if (two()) {
        /* landscape: list left, details right */
        if (!x || x.sec !== s.sec) { var it = listItems(); x = it[0] || null; s.id = x ? x.id : null; }
        vList.innerHTML = '<div class="panes"><div class="pane left">' + filtersHtml() + '<div class="pscroll lrows">' + listRows() + '</div></div>' +
          '<div class="pane right"><div class="pscroll rdet">' + detail(x) + '</div></div></div>';
        show(vList, true); show(vDetail, false); setName(SECTIONS[s.sec].title);
        hydrate(x);
        var sel = vList.querySelector('.li.sel'); if (sel && sel.scrollIntoView) { var lr = vList.querySelector('.lrows'); if (sel.offsetTop > lr.clientHeight - 60) lr.scrollTop = sel.offsetTop - 80; }
        return;
      }
      if (s.sec) {
        var keep = vList.querySelector('.lrows'), y = keep && vList.getAttribute('data-sec') === s.sec ? keep.scrollTop : 0;
        vList.innerHTML = filtersHtml() + '<div class="pscroll lrows">' + listRows() + '</div>';
        vList.setAttribute('data-sec', s.sec);
        vList.querySelector('.lrows').scrollTop = y;
      }
      show(vList, !!s.sec && (s.view === 'list' || (s.view === 'detail' && s.fromList)));
      if (s.view === 'detail' && x) {
        vDetail.innerHTML = (s.link ? brwStrip(x) : '') + '<div class="pscroll">' + detail(x) + '</div>';
        /* Nov 18 (Toby): the app bar names the shelf, like on laptops; the
           title is right under it in big type */
        show(vDetail, true); setName(SECTIONS[x.sec] ? SECTIONS[x.sec].title : ctx.app[0]);
        hydrate(x);
      } else { show(vDetail, false); setName(SECTIONS[s.sec] ? SECTIONS[s.sec].title : ctx.app[0]); }
    }
    function go(next, push) {
      state = next;
      var hs = next.view === 'home' && !next.browse ? null : { hxd: 1, view: next.view, sec: next.sec, id: next.id, filter: next.filter, fromList: !!next.fromList, link: !!next.link, browse: !!next.browse };
      try { if (push) history.pushState(hs, ''); else history.replaceState(hs, ''); } catch (e) {}
      render();
    }
    function openList(sec, id, link) { go({ view: 'list', sec: sec, id: id || null, filter: 'All', link: !!link }, !link); }
    /* link: opened from a Blog card (Nov 15, Toby). It takes no extra back
       step, so Back goes straight to the Blog feed. */
    function openItem(id, link) {
      var x = get(id); if (!x) return;
      if (two()) {
        if (state.view !== 'home' && state.sec === x.sec) { state.id = id; go(state, false); var rd = vList.querySelector('.rdet'); if (rd) rd.scrollTop = 0; return; }
        openList(x.sec, id, link); return;
      }
      go({ view: 'detail', sec: x.sec, id: id, filter: state.filter, fromList: state.view === 'list' && state.sec === x.sec, link: !!link }, !link);
      vDetail.querySelector('.pscroll').scrollTop = 0;
    }
    window.addEventListener('popstate', function (e) {
      var s = e.state;
      state = s && s.hxd ? { view: s.view, sec: s.sec, id: s.id, filter: s.filter || 'All', fromList: s.fromList, link: !!s.link, browse: !!s.browse } : { view: 'home', sec: null, id: null, filter: 'All' };
      render();
    });
    /* the app bar's back closes the open list / detail first */
    ctx.bar.addEventListener('click', function (e) {
      /* Dec 15 (Toby: "when i open from den widget to post, should it have
         a back to den home app"): in a Hutch window, a title opened straight
         from the home screen (or the Blog) has no Den screen behind it, so
         Back goes to the Den's main screen instead of out of the window */
      if (state.view !== 'home' && state.link && !state.browse && e.target.closest('.hb-back') && document.documentElement.classList.contains('hutch-win')) { e.preventDefault(); e.stopPropagation(); go({ view: 'home', sec: null, id: null, filter: 'All' }, false); homeEl.scrollTop = 0; }
      else if ((state.view !== 'home' || state.browse) && e.target.closest('.hb-back')) { e.preventDefault(); e.stopPropagation(); history.back(); }
      /* a title opened from the Blog: the Den icon and name open the main
         screen the same way Browse the Den does (one Back returns here) */
      else if (state.view !== 'home' && state.link && e.target.closest('.hb-app')) { e.preventDefault(); e.stopPropagation(); browse(); }
      /* the Den icon and name go all the way back to Den's main screen (Nov 3) */
      else if (state.view !== 'home' && e.target.closest('.hb-app')) { e.preventDefault(); e.stopPropagation(); history.go(state.view === 'detail' && state.fromList ? -2 : -1); }
    }, true);

    root.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-browse]')) { browse(); return; }
      if (t.closest('.hx-tp, .hx-cv')) return; /* Copy link and the replies: hutch.js (Nov 22) */
      if (t.closest('[data-rcopen]')) { rcOpen(); return; }
      if (t.closest('[data-rcclose]') || (rcModal && t === rcModal)) { rcClose(); return; }
      var rn = t.closest('[data-rcal]');
      if (rn) {
        if (rn.disabled) return;
        rcMonth = new Date(rcMonth.getFullYear(), rcMonth.getMonth() + (+rn.getAttribute('data-rcal')), 1);
        rcModal.innerHTML = rcalSection();
        var nb = rcModal.querySelector('[data-rcal="' + rn.getAttribute('data-rcal') + '"]'); if (nb && !nb.disabled) nb.focus(); else { var x0 = rcModal.querySelector('.rx'); if (x0) x0.focus(); }
        return;
      }
      var em = t.closest('[data-eps]'); if (em) { var ex = get(em.getAttribute('data-eps')); if (ex) { OPENEPS[ex.id] = !OPENEPS[ex.id]; patch(ex); } return; }
      var o = t.closest('[data-open]'); if (o) { openList(o.getAttribute('data-open')); return; }
      var f = t.closest('[data-f]'); if (f) { state.filter = f.getAttribute('data-f'); state.id = null; go(state, false); return; }
      var p = t.closest('[data-pick]'); if (p) { openItem(p.getAttribute('data-pick')); return; }
    });
    /* the post starts loading as the finger goes down, so it is usually
       there by the time the screen has slid in */
    root.addEventListener('pointerdown', function (e) { var p = e.target.closest && e.target.closest('[data-pick]'); if (p) { var x = get(p.getAttribute('data-pick')); if (x) { loadPost(x); if (x.sec === 'watching' || (x.fin && x.kind === 'TV')) loadShow(x); else if (x.fin) loadInfo(x, null); } } }, { passive: true });
    /* app bar shadow follows the scroll of whichever view is on top */
    root.addEventListener('scroll', function (e) {
      if (e.target.classList && (e.target.classList.contains('hxd-scroll') || e.target.classList.contains('pscroll'))) ctx.bar.classList.toggle('scrolled', e.target.scrollTop > 4);
    }, true);
    if (mq.addEventListener) mq.addEventListener('change', render); else if (mq.addListener) mq.addListener(render);

    /* ---------- Currently watching: follow the /watching/ page's own list ---------- */
    function readGrid() {
      if (!grid) return null;
      var cnt = document.getElementById('watching-count');
      if (!grid.children.length && (!cnt || /loading/i.test(cnt.textContent))) return null;
      var byNorm = {}; WATCH_POSTS.forEach(function (x) { byNorm[x.n || norm(x.t)] = x; });
      var out = [];
      [].forEach.call(grid.querySelectorAll('.wr-card'), function (card, i) {
        var a = card.querySelector('.wr-name'); if (!a) return;
        var t = a.textContent.trim(), n = norm(t), href = a.getAttribute('href') || '';
        var prog = ((card.querySelector('.wr-prog-text') || {}).textContent || '').trim();
        var season = +((prog.match(/Season\s+(\d+)/i) || [])[1] || 0);
        var dtx = ((card.querySelector('.wr-date') || {}).textContent || '').replace(/^(Last watched|Started)\s+/i, '').trim();
        var dt = new Date(dtx), d = isNaN(dt) ? '' : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        var im = card.querySelector('img.wr-cover'), cover = im ? im.getAttribute('src') : '';
        var p = byNorm[n];
        /* newest wins (Nov 5): the Watching page links the card to Trakt
           when Trakt is newer than the post, so the post isn't used here */
        if (p && p.url) { try { if (new URL(href, location.href).pathname !== new URL(p.url, location.href).pathname) p = null; } catch (er) {} }
        /* Trakt's latest episode, number, name and season size (data-* on the card) */
        var tslug = card.getAttribute('data-slug') || '', ttmdb = +(card.getAttribute('data-tmdb') || 0);
        var tep = +(card.getAttribute('data-ep') || 0), tepn = card.getAttribute('data-epn') || '', teps = +(card.getAttribute('data-eps') || 0), trt = +(card.getAttribute('data-rt') || 0);
        if (p) {
          var c = {}; for (var k in p) c[k] = p[k];
          if (season > (c.season || 0)) { c.season = season; c.ep = 0; c.eps = 0; c.epn = ''; }
          if (tep && season >= (c.season || 0) && tep >= (c.ep || 0)) { c.ep = tep; c.epn = tepn || (tep === c.ep ? c.epn : ''); if (teps) c.eps = teps; }
          if (trt) c.rt = trt;
          else if (teps && !c.eps && season === c.season) c.eps = teps;
          if (!c.cover && cover) c.cover = cover;
          if (tslug) c.slug = tslug; if (ttmdb) c.tmdb = ttmdb;
          if (d && /Last watched/i.test((card.querySelector('.wr-date') || {}).textContent || '')) c.d = d;
          out.push(c);
        } else {
          out.push({ id: 't' + n, sec: 'watching', kind: /movie/i.test(prog) ? 'Movie' : 'TV', t: t, n: n, season: season, ep: tep, eps: teps, epn: tepn, rt: trt, y: '', cover: cover, url: href, d: d, date: dtx, sum: '', slug: tslug, tmdb: ttmdb });
        }
      });
      return out;
    }
    var lastSig = '';
    function syncWatch() {
      var g = readGrid(); if (!g) return;
      var sig = JSON.stringify(g.map(function (x) { return [x.id, x.season, x.ep, x.eps, x.epn, x.rt, x.cover, x.d]; }));
      if (sig === lastSig) return;
      lastSig = sig;
      WATCH = tag(g, 'watching');
      renderHome();
      openWanted();
      if (state.view !== 'home' && (state.sec === 'watching')) { if (state.id && !get(state.id)) state.id = null; render(); }
    }
    if (grid && window.MutationObserver) {
      var tmr = 0;
      new MutationObserver(function () { clearTimeout(tmr); tmr = setTimeout(syncWatch, 60); }).observe(grid.parentNode || grid, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-ep', 'data-eps', 'data-epn', 'data-rt', 'src'] });
    }

    /* ---------- History: finished, not rated yet (last 30 days) ---------- */
    /* Nov 13 (Toby: "it loads a few seconds longer"): several late arrivals
       (posters, dates) are drawn in one go, not one redraw each */
    var histT = 0;
    function histChanged() {
      if (histT) return;
      histT = setTimeout(function () {
        histT = 0;
        renderHome();
        if (state.view !== 'home' && state.sec === 'history') { if (state.id && !get(state.id)) state.id = null; render(); }
      }, 120);
    }
    function finItem(o) { o.sec = 'history'; o.fin = 1; o.sum = ''; o.who = ''; o.d = airDate(o.at); o.date = longDate(new Date(o.at).toISOString()); o.iso = isoDay(o.at); return o; }
    function readFin() {
      var since = Date.now() - FIN_DAYS * DAY;
      FIN_TV = (window.tgoFinished || []).filter(function (f) { return f && f.title && f.last >= since && !rated(norm(f.title), 'TV', f.season); }).map(function (f) {
        return finItem({ id: 'f' + norm(f.title) + (f.season || ''), kind: 'TV', t: f.title, n: norm(f.title), season: f.season, ep: f.eps || f.ep, eps: f.eps || f.ep, epn: '', r: 0, y: '', cover: f.poster || '', url: f.url || '', slug: f.slug || '', tmdb: f.tmdb || 0, at: f.last });
      });
      histChanged();
      openWanted(); /* Dec 6: the home screen links a finished season by its Trakt address */
    }
    document.addEventListener('tgo:finished', readFin);
    function readMovies() {
      var since = Date.now() - FIN_DAYS * DAY;
      cached('tgo_den_mv_v1', HOUR / 2, function () {
        return Promise.all([
          tget('/users/' + TUSER + '/history/movies?limit=100&start_at=' + encodeURIComponent(new Date(since).toISOString())),
          tget('/users/' + TUSER + '/ratings/movies?limit=100').catch(function () { return []; })
        ]).then(function (r) {
          var stars10 = {}, seen = {}, out = [];
          (r[1] || []).forEach(function (q) { if (q.movie && q.movie.ids) stars10[q.movie.ids.trakt] = q.rating || 0; });
          (r[0] || []).forEach(function (q) {
            var m = q.movie; if (!m || !m.ids || !m.title || seen[m.ids.trakt]) return;
            seen[m.ids.trakt] = 1;
            out.push({ k: m.ids.trakt, t: m.title, y: m.year || '', slug: m.ids.slug || '', tmdb: m.ids.tmdb || 0, at: new Date(q.watched_at).getTime(), r: (stars10[m.ids.trakt] || 0) / 2 });
          });
          return out;
        });
      }, function (v) { return !v.length; }).then(function (list) {
        FIN_MV = (list || []).filter(function (m) { return m.at >= since && m.slug && !rated(norm(m.t), 'Movie'); }).map(function (m) {
          return finItem({ id: 'm' + m.k, kind: 'Movie', t: m.t, n: norm(m.t), y: m.y ? String(m.y) : '', r: m.r, cover: '', url: 'https://trakt.tv/movies/' + encodeURIComponent(m.slug), slug: m.slug, tmdb: m.tmdb, at: m.at });
        });
        seenFrom((list || []).map(function (m) { return { n: norm(m.t), at: m.at }; }), 'Movie');
        if (!FIN_MV.length) return;
        histChanged();
        openWanted(); /* Dec 5: #open=u-<Trakt address> waits for this list */
        if (window.tgoPoster) FIN_MV.forEach(function (x) { window.tgoPoster(x.tmdb, 'movie').then(function (u) { if (u && !x.cover) { x.cover = u; histChanged(); } }); });
      }).catch(function () {});
    }

    /* ---------- History: the day he watched what he rated ----------
       Nov 13 (Toby: the Den opened a few seconds slower once this was added).
       The day now comes, in this order, from:
       1. the post itself: a "Watched" or "Finished" line in the card, which
          the page data already carries (x.wd), so nothing is looked up;
       2. for movies, the 30-day Trakt list the Den has already fetched for
          "Not rated yet" (no extra request);
       3. for seasons rated in the last 30 days, one small Trakt request,
          made a few seconds after the Den is drawn and saved for six hours.
       Anything older shows the single post date, as it always did. The two
       1,000-item history requests are gone. */
    function seenFrom(list, kind) {
      var any = false;
      HIST.forEach(function (x) {
        if (x.kind !== kind || x.wd || !x.iso) return;
        var best = 0;
        list.forEach(function (w) {
          if (w.n !== norm(x.t) || (kind === 'TV' && x.season && w.s && w.s !== x.season)) return;
          if (isoDay(w.at) <= x.iso && w.at > best) best = w.at;
        });
        if (best && isoDay(best) < x.iso) { x.wd = airDate(best); x.wdate = longDate(new Date(best).toISOString()); any = true; }
      });
      if (any) histChanged();
    }
    function readSeen() {
      var since = Date.now() - FIN_DAYS * DAY, day = isoDay(since);
      if (!HIST.some(function (x) { return x.kind === 'TV' && !x.wd && x.iso >= day; })) return;
      setTimeout(function () {
        cached('tgo_den_when_v2', 6 * HOUR, function () {
          return tget('/users/' + TUSER + '/history/episodes?limit=200&start_at=' + encodeURIComponent(new Date(since - 15 * DAY).toISOString())).then(function (r) {
            var last = {}, out = [];
            (r || []).forEach(function (q) {
              if (!q.show || !q.episode || !q.watched_at) return;
              var k = norm(q.show.title) + '|' + q.episode.season, at = new Date(q.watched_at).getTime();
              if (!last[k] || at > last[k].at) { if (!last[k]) out.push(last[k] = { n: norm(q.show.title), s: q.episode.season, at: at }); else last[k].at = at; }
            });
            return out;
          });
        }, function (v) { return !v.length; }).then(function (list) { seenFrom(list || [], 'TV'); }).catch(function () {});
      }, 3500);
    }

    /* ---------- a title tapped in the home screen's Currently card (Nov 12, Toby) ----------
       The card links here as /watching/#open=w-<title> or #open=r-<title>;
       the Den opens on that title's details. A show that only lives on
       Trakt joins the list a moment later, so this is tried again when the
       Watching list arrives (for a few seconds, and never after a tap). */
    /* Nov 14 (Toby, Blog app v138): "Open in Den" on a Blog card links
       here as #open=u-<the post's address>; the Den opens whatever it
       knows that post as (a rated title, a book's progress, a show). */
    var want = location.hash.match(/^#open=([wru])-(.+)$/);
    function openWanted() {
      if (!want) return;
      var n = ''; try { n = decodeURIComponent(want[2]); } catch (e) { n = want[2]; }
      var list = want[1] === 'w' ? WATCH : READ, x = null;
      /* Dec 5: a movie from his Trakt history with no review yet (the home screen's Recently watched links it by its Trakt address) */
      if (want[1] === 'u') [HIST, READ, WATCH, FIN_MV, FIN_TV].forEach(function (L) { (L || []).forEach(function (q) { if (!x && (q.url === n || (q.log || []).some(function (s) { return s.url === n; }))) x = q; }); });
      else list.forEach(function (q) { if (!x && (q.n || norm(q.t)) === n) x = q; });
      /* Jan 1, 2027 (Toby): a progress post of a book he has since finished
         opens that book (its review in History), found through the Reading
         calendar, which keeps every update */
      if (!x && want[1] === 'u') RC.some(function (r) {
        if (r.u !== n) return false;
        [READ, HIST].forEach(function (L) { (L || []).forEach(function (q) { if (!x && q.kind === 'Book' && (q.n || norm(q.t)) === r.n) x = q; }); });
        HL = n;
        return true;
      });
      if (!x) return;
      want = null;
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
      openItem(x.id, true);
    }
    if (want) {
      setTimeout(function () { want = null; }, 8000);
      root.addEventListener('pointerdown', function () { want = null; }, { passive: true, once: true });
    }

    /* ---------- go ---------- */
    readSeen();
    if (window.tgoFinished && window.tgoFinished.length) readFin();
    readMovies();
    renderHome();
    syncWatch();
    var hs0 = history.state;
    if (hs0 && hs0.hxd) { state = { view: hs0.view, sec: hs0.sec, id: hs0.id, filter: hs0.filter || 'All', fromList: hs0.fromList, link: !!hs0.link, browse: !!hs0.browse }; want = null; }
    render();
    openWanted();
  };
})();
