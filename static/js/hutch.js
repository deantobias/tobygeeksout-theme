/* ==================================================================
   HUTCH OS · Phase 1 (Nov 2, 2026, Toby + Claude)
   Loaded ONLY when Hutch is switched on (?hutch=on, see head.html),
   parser-blocking right before #page-end in baseof.html, so whatever
   it builds is already in place on the first painted frame.

   What it does
     - "/" becomes the Hutch home screen (locked, never scrolls)
     - every other page gets the app frame: an Android-style app bar
       with back, the app's icon and name, Hutch Search and Home.
       Posts swap the post title into the bar with a read % as you go.
     - "/?app=blog" is the Blog app (the Traditional home feed in the
       app frame)
     - All apps drawer, Hutch Search (apps, words, categories, posts
       via /feed.json), and a Settings sheet (Sky, Theme with Classic look)
     - boot splash with Toby's face + logo, once a day, home only

   Data it reads (all written by Hugo, nothing fetched up front)
     #hutch-page  page facts (baseof.html)
     #hutch-home-data  home widgets (partials/hutch-home-data.html, home only;
                  words + categories are kept in localStorage so Search
                  works on every page)
   ================================================================== */
(function () {
  'use strict';
  var de = document.documentElement;
  if (!de.classList.contains('hutch')) return;

  /* ---------- small helpers ---------- */
  function J(id) { try { var e = document.getElementById(id); return e ? JSON.parse(e.textContent) : null; } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Aa text size (Dec 15, Toby, mockup v337) ----------
     "can we have Aa text zoom ... for blog timeline and single post, den,
     photo and memories"; "I don't want to enlarge photo just texts
     itself"; "All include phone". A small Aa button in the app bar (the
     window's title bar on a computer) opens a slim menu: 100, 115, 125 or
     150%, the steps Safari's own Aa menu uses. Only the words grow (the
     timeline's titles, previews and micro notes, Den titles and notes,
     photo captions); photos, buttons, dates and spacing stay the same
     (hutch.css, "Aa text size"). One size for the Blog app's timeline, the
     Den and Photos. Posts have their own (Toby: "timeline and single should
     not share same zoom size"; a post's text already starts bigger). Aa
     changes what's on screen (Toby: "why would i ... check blog post to see
     what it looks like ... go back to timeline to fix"): the timeline's size
     while the feed shows, the posts' size while a post is open (in the Blog
     app's reading pane, or by itself). The Den's shelves keep their size;
     a movie, show or book open in it takes the posts' size, and its Aa
     shows only then. Memories keeps its own (100, 110, 120: its handwriting
     already starts bigger and sits on the notebook's lines), in the same
     menu as its Handwriting / Typed switch. Kept in each reader's own
     browser; the menu stays open to try sizes, and closes on a tap
     outside, Aa again, or Esc. Hutch only: Classic never sets it. */
  var TS_ALL = [100, 115, 125, 150], TS_MEM = [100, 110, 120];
  /* hx-ts: the timeline, the Den, Photos; hxp-ts: posts; hxm-ts: Memories */
  /* each row says where its size applies (Dec 15, Toby: "they would assume
     that they are done single but it is universal"): the same sizes also
     sit in Settings > Text size */
  var TS_ROWS = { tl: ['hx-ts', 'Timeline size', TS_ALL, 'Blog timeline, Photos and Word Nerd'], post: ['hxp-ts', 'Post size', TS_ALL, 'All posts and Den titles'], mem: ['hxm-ts', 'Text size', TS_MEM, 'Memories only'] };
  function tsGet(k, list) { var v = +ls(k); return list.indexOf(v) >= 0 ? v : 100; }
  function tsApply() {
    [['hx-ts', 'data-ts', '--hx-ts', TS_ALL], ['hxp-ts', 'data-pts', '--hxp-ts', TS_ALL], ['hxm-ts', 'data-mts', '--hxm-ts', TS_MEM]].forEach(function (t) {
      var v = tsGet(t[0], t[3]);
      if (v === 100) de.removeAttribute(t[1]); else de.setAttribute(t[1], String(v));
      de.style.setProperty(t[2], String(v / 100));
    });
    try { window.dispatchEvent(new CustomEvent('hx-ts')); } catch (e) {}
  }
  tsApply();
  /* another window, the Blog app's reading pane or another tab changed it */
  window.addEventListener('storage', function (e) { if (/^hx[pm]?-ts$/.test(e.key || '')) tsApply(); });
  var tsPop = null, tsBtn = null, tsShut = 0;
  function tsClose() {
    if (tsPop) { tsPop.remove(); tsPop = null; }
    if (tsBtn) { tsBtn.setAttribute('aria-expanded', 'false'); tsBtn.classList.remove('on-menu'); tsBtn = null; }
  }
  /* opts.rows: which sizes the menu shows ('tl', 'post', 'mem'; one row is
     called "Text size"). opts.mem adds Memories' Handwriting / Typed:
     opts.typed is the current choice, opts.onTyped(true/false) switches */
  function tsMenu(btn, opts) {
    opts = opts || {};
    if (tsPop) { var same = tsBtn === btn; tsClose(); if (same) return; }
    /* a click in the window's title bar first takes the focus away from the
       page inside (which closed the menu): that same click must not open it again */
    if (Date.now() - tsShut < 400) return;
    var rows = (opts.rows || ['tl']).map(function (r) { return TS_ROWS[r]; });
    var p = el('<div class="hx-tsp" role="dialog" aria-label="' + (opts.mem ? 'Text size and writing' : 'Text size') + '">' +
      rows.map(function (r) {
        var cur = tsGet(r[0], r[2]), nm = r[1];
        return '<div class="hx-tsk">' + nm + '<small>' + r[3] + '</small></div><div class="hx-tsr" role="group" aria-label="' + nm + ': ' + r[3] + '" data-k="' + r[0] + '">' +
          r[2].map(function (v) { return '<button type="button" data-v="' + v + '" aria-pressed="' + (v === cur) + '"' + (v === cur ? ' class="on"' : '') + '>' + v + '%</button>'; }).join('') + '</div>';
      }).join('') +
      (opts.mem ? '<div class="hx-tsk">Writing</div><div class="hx-tsr two" role="group" aria-label="Writing">' +
        '<button type="button" data-w="hand" aria-pressed="' + !opts.typed + '"' + (opts.typed ? '' : ' class="on"') + '>Handwriting</button>' +
        '<button type="button" data-w="typed" aria-pressed="' + !!opts.typed + '"' + (opts.typed ? ' class="on"' : '') + '>Typed</button></div>' : '') +
      '<p>Only the words get bigger.</p></div>');
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var row = b.parentNode;
      [].forEach.call(row.querySelectorAll('button'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      if (b.hasAttribute('data-v')) { var v = +b.getAttribute('data-v'); ls(row.getAttribute('data-k'), v === 100 ? null : String(v)); tsApply(); }
      else if (opts.onTyped) opts.onTyped(b.getAttribute('data-w') === 'typed');
    });
    document.body.appendChild(p);
    /* under the button, lined up with its right edge; in a Hutch window the
       app bar is hidden (its buttons are in the window's title bar), so the
       menu opens at the top right of the window */
    var r = btn.getBoundingClientRect(), w = p.offsetWidth;
    if (r.width && r.bottom > 0) { p.style.top = Math.round(r.bottom + 8) + 'px'; p.style.left = Math.round(Math.max(8, Math.min(r.right - w, innerWidth - w - 8))) + 'px'; }
    else { p.style.top = '8px'; p.style.right = '12px'; }
    tsPop = p; tsBtn = btn; btn.setAttribute('aria-expanded', 'true'); btn.classList.add('on-menu');
    var f = p.querySelector('button.on'); if (f) try { f.focus({ preventScroll: true, focusVisible: false }); } catch (e) {}
  }
  document.addEventListener('pointerdown', function (e) { if (tsPop && !tsPop.contains(e.target) && !(tsBtn && tsBtn.contains(e.target))) tsClose(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tsPop) { var b = tsBtn; tsClose(); if (b) try { b.focus(); } catch (er) {} } }, true);
  window.addEventListener('blur', function () { if (tsPop) { tsClose(); tsShut = Date.now(); } });
  window.hutchTS = { menu: tsMenu, mem: function () { return tsGet('hxm-ts', TS_MEM) / 100; } };
  /* Settings > Text size: all three sizes in one place */
  function tsCard() {
    return '<div class="hx-card hx-tscard"><h3>Text size</h3><p>Make the words bigger. Photos, buttons and dates stay the same. The Aa button in each app changes these too.</p>' +
      ['tl', 'post', 'mem'].map(function (k) {
        var r = TS_ROWS[k], cur = tsGet(r[0], r[2]);
        return '<div class="hx-tsl">' + (k === 'mem' ? 'Memories' : r[1]) + '<small>' + (k === 'mem' ? 'Its own size, for the journal pages' : r[3]) + '</small></div>' +
          '<div class="hx-seg" role="group" aria-label="' + r[1] + ': ' + r[3] + '">' + r[2].map(function (v) {
            return '<button type="button" data-tsk="' + r[0] + '" data-tsv="' + v + '"' + (v === cur ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + v + '%</button>'; }).join('') + '</div>';
      }).join('') + '</div>';
  }
  function tsCardSync(root) {
    [].forEach.call(root.querySelectorAll('[data-tsk]'), function (b) {
      var k = b.getAttribute('data-tsk'), on = +b.getAttribute('data-tsv') === tsGet(k, k === 'hxm-ts' ? TS_MEM : TS_ALL);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- "This post" and its replies inside the apps (Nov 22, Toby, mockups v184-v189) ----------
     The Den and Word Nerd end a post's screen with one bar: Reply by
     email, Copy link, and Reply (or "2 replies" once someone has
     replied). That last one opens the post's own Micro.blog conversation
     right there, under the bar, so nobody has to leave the app to read
     the replies or join in: the same box the post page shows, with the
     same sign-in to reply. Its heading says "Join the conversation"
     while it's empty and "Replies" once there are some.
     The conversation is one small request to Micro.blog, made when the
     post's screen opens (to know the count), and drawn only when tapped.
     Micro.blog's script writes its HTML with document.write, so that is
     caught for a moment and kept as HTML; its consts sit in a block so it
     can run again for another post on the same page. */
  var hxConv = (function () {
    var got = {}, data = {}, open = {}, pin = null;
    /* Nov 22 (Toby): Reply / "2 replies" on a Blog card for a Den or Word
       Nerd post opens that app with the conversation already open. The
       Blog leaves a note; the first bar drawn in the next few seconds
       takes it (a book's screen can belong to a different progress post). */
    var wantOpen = 0, wantU = '';
    try { var wo = JSON.parse(sessionStorage.getItem('hx-replies-open') || 'null'); sessionStorage.removeItem('hx-replies-open'); if (wo && Date.now() - wo.t < 15000) { wantOpen = wo.t; wantU = wo.u || ''; } } catch (e) {}
    var SV = {
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
      reply: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
      markdown: '<g transform="translate(0 4.62) scale(.11538)"><path d="M15 0h178a15 15 0 0 1 15 15v98a15 15 0 0 1-15 15H15A15 15 0 0 1 0 113V15A15 15 0 0 1 15 0zM30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0l-30-33h20V30h20v35h20z" style="fill:currentColor;fill-rule:evenodd;stroke:none"/></g>'
    };
    function sv(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SV[k] + '</svg>'; }
    function key(u) { try { return new URL(u, location.href).pathname; } catch (e) { return u; } }
    function label(n) { return n > 1 ? n + ' replies' : n === 1 ? '1 reply' : 'Reply'; }
    /* what the Blog app already learned (hbl-conv-v2), so the label is right at once */
    function known(u) {
      if (data[key(u)]) return data[key(u)].n;
      try { var c = JSON.parse(localStorage.getItem('hbl-conv-v2') || 'null'); if (c && c.c && c.c[key(u)] > 0) return c.c[key(u)]; } catch (e) {}
      return 0;
    }
    function run(code) {
      var buf = '', ps = history.pushState, s = document.createElement('script');
      document.write = function () { buf += [].join.call(arguments, ''); };
      document.writeln = function () { buf += [].join.call(arguments, '') + '\n'; };
      history.pushState = function () {}; /* it only clears a sign-in ?token from the address; an app has none */
      try { s.textContent = '{\n' + code + '\n}'; document.head.appendChild(s); }
      finally { delete document.write; delete document.writeln; history.pushState = ps; if (s.parentNode) s.parentNode.removeChild(s); }
      return buf;
    }
    function get(u) {
      var k = key(u);
      if (got[k]) return got[k];
      got[k] = fetch('https://micro.blog/conversation.js?url=' + encodeURIComponent(new URL(k, location.href).href))
        .then(function (r) { if (!r.ok) throw r; return r.text(); })
        .then(function (code) {
          var html = run(code);
          var d = { n: (html.match(/class=["']microblog_post["']/g) || []).length, html: html };
          data[k] = d; paint(k); return d;
        }, function (er) { delete got[k]; throw er; });
      return got[k];
    }
    function head(n) { return n > 0 ? 'Replies' : 'Join the conversation'; }
    function box(k) {
      var d = data[k];
      return '<div class="hx-cv"' + (open[k] ? '' : ' hidden') + ' data-cvbox="' + esc(k) + '"><h3>' + head(d ? d.n : known(k)) + '</h3>' +
        (d && d.html ? d.html : '<p class="hx-cv-wait">' + (d ? 'The replies didn’t load. <a href="' + esc(k) + '#replies">Open them on the post</a>.' : 'Loading the replies…') + '</p>') + '</div>';
    }
    /* the bar and (closed or open) conversation for a post; rbe = the
       post's own Reply by email link from the Micro.blog plugin */
    function bar(u, rbe) {
      var k = key(u), n = known(k);
      if (wantOpen && Date.now() - wantOpen < 20000) {
        wantOpen = 0; open[k] = true; if (!data[k]) get(k).catch(function () {});
        /* the screen keeps settling on the bar for a few seconds (the post's
           words can arrive above it), until the reader scrolls or taps */
        pin = { k: k, until: Date.now() + 5000 };
        ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, function () { pin = null; }, { passive: true, once: true, capture: true }); });
      }
      if (pin && pin.k === k && Date.now() < pin.until) setTimeout(function () {
        var tp = pin && document.querySelector('[data-tp="' + k.replace(/"/g, '') + '"]');
        if (tp) tp.scrollIntoView({ block: 'start', behavior: 'auto' }); if (data[k]) paint(k);
      }, 60);
      var r = rbe && rbe.meta ? '<a class="reply-by-email" href="' + esc(rbe.href || '/reply-by-email/') + '" data-meta="' + esc(rbe.meta) + '">' + sv('mail') + '<span>Reply by email</span></a>' : '';
      return '<div class="hx-tp" data-tp="' + esc(k) + '"><span class="tl">This post</span><div class="hx-tpb">' + r +
        '<button type="button" data-copy="' + esc(k) + '">' + sv('link') + '<span aria-live="polite">Copy link</span></button>' +
        /* Dec 6 (Toby): Readdown, his clean reader, for every post (Den and
           Word Nerd) */
        (rdLink(k) ? '<a class="hx-rd" href="' + esc(rdLink(k)) + '" aria-label="Read this post in Readdown, the clean reader"><svg class="rd-mark" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg><span>Readdown</span></a>' : '') +
        /* Dec 6 (Toby): Readdown first, then BonBon, as at the top of a post */
        (mdLink(k) ? '<a class="hx-md" href="' + esc(mdLink(k)) + '" target="_blank" rel="noopener" aria-label="Read this post as Markdown in BonBon (opens in a new tab)" title="Opens in BonBon, the Markdown browser"><span class="hx-mdic">' + sv('markdown') + '</span><span>BonBon</span></a>' : '') +
        '<button type="button" class="cv' + (open[k] ? ' on' : '') + '" data-conv="' + esc(k) + '" aria-expanded="' + (open[k] ? 'true' : 'false') + '">' + sv('reply') + '<span>' + (open[k] ? 'Hide' : label(n)) + '</span></button></div></div>' + box(k);
    }
    /* refresh every bar and box for a post that's on screen */
    function paint(k) {
      var d = data[k], n = d ? d.n : known(k);
      [].forEach.call(document.querySelectorAll('[data-conv="' + k.replace(/"/g, '') + '"]'), function (b) {
        b.classList.toggle('on', !!open[k]); b.setAttribute('aria-expanded', open[k] ? 'true' : 'false');
        b.querySelector('span').textContent = open[k] ? 'Hide' : label(n);
      });
      [].forEach.call(document.querySelectorAll('[data-cvbox="' + k.replace(/"/g, '') + '"]'), function (bx) {
        var t = document.createElement('div'); t.innerHTML = box(k); bx.parentNode.replaceChild(t.firstChild, bx);
      });
    }
    document.addEventListener('click', function (e) {
      var t = e.target, c = t.closest && t.closest('.hx-tp [data-conv]');
      if (c) {
        var k = c.getAttribute('data-conv'); open[k] = !open[k]; paint(k);
        if (open[k] && !data[k]) get(k).catch(function () { data[k] = { n: known(k), html: '' }; paint(k); });
        if (open[k]) { var bx = document.querySelector('[data-cvbox="' + k.replace(/"/g, '') + '"]'); if (bx && bx.scrollIntoView) setTimeout(function () { bx.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }, 30); }
        return;
      }
      var cp = t.closest && t.closest('.hx-tp [data-copy]');
      if (cp) {
        var cu = new URL(cp.getAttribute('data-copy'), location.href).href, cs = cp.querySelector('span');
        var said = function (w) { if (cs) { cs.textContent = w; clearTimeout(cp.__t); cp.__t = setTimeout(function () { cs.textContent = 'Copy link'; }, 1800); } };
        try { navigator.clipboard.writeText(cu).then(function () { said('Copied'); }, function () { said('Copy failed'); }); } catch (er) { said('Copy failed'); }
      }
    });
    /* the count, fetched quietly once a post's screen is up */
    function count(u) { var k = key(u); if (!data[k]) setTimeout(function () { get(k).catch(function () {}); }, 400); }
    /* Nov 22 (Toby: Reply from the Blog "is delayed a bit"): the
       conversation starts loading as the app opens, alongside it */
    if (wantU) get(wantU).catch(function () {});
    return { bar: bar, count: count, get: get, label: label, key: key };
  })();
  window.hxConv = hxConv;

  var PAGE = J('hutch-page') || {};
  /* Toby's face: the same picture as the Traditional theme's header and
     rail (Nov 3, Toby: the Micro.blog profile photo is the old one) */
  PAGE.avatar = 'https://tobygeeksout.micro.blog/uploads/2026/tobyavatartrans.png';
  /* Nov 15 (Toby): one face everywhere, the orange one the Blog shows (his
     Micro.blog avatar, the site's icon), as a light 200px copy; the
     cut-out picture above is the fallback */
  (function () {
    var ic = document.querySelector('link[rel="icon"]'), u = ic && ic.href;
    if (u && /^https?:\/\//.test(u) && !/\.(svg|ico)(\?|$)/i.test(u)) PAGE.avatar = u.indexOf('cdn.micro.blog/photos/') < 0 ? 'https://cdn.micro.blog/photos/200x/' + encodeURIComponent(u) : u;
  })();
  var HOME = J('hutch-home-data');
  var IDX = null;
  if (HOME) { ls('hutch-index', JSON.stringify({ words: HOME.words || [], cats: HOME.cats || [], recent: HOME.recent || [] })); IDX = HOME; }
  else { try { IDX = JSON.parse(ls('hutch-index') || 'null'); } catch (e) { IDX = null; } }
  IDX = IDX || { words: [], cats: [], recent: [] };

  /* ---------- icons + apps ---------- */
  /* Nov 2 (Toby): apps that are also in the Traditional nav use the SAME
     icons as the nav (partials/icon.html via nav-icon.html): Archive box,
     About person, Now clock, Contact envelope, Uses laptop, Surprise
     shuffle, Follow RSS, Search. Blog gets a page-of-writing icon (Nov 2: the nav's house
     read as Home, and Home is the rabbit). */
  var IC = {
    blog: '<path d="M5 4.5h11l3.5 3.5v11.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"/><path d="M8 9.5h8 M8 13h8 M8 16.5h5"/>',
    archive: '<rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5"/><path d="M10 13h4"/>',
    about: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.5 20c0-4 3.5-6.2 7.5-6.2s7.5 2.2 7.5 6.2"/>',
    now: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2.5"/>',
    contact: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7.5 12 13l8.5-5.5"/>',
    /* the big play button from the mockups (Nov 3, Toby: "I love your new Den icon") */
    den: '<path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill="currentColor"/>',
    surprise: '<path d="M3.5 7h3c1.5 0 2.5.8 3.3 2l4.4 6c.8 1.2 1.8 2 3.3 2h3"/><path d="M3.5 17h3c1.5 0 2.5-.8 3.3-2l.8-1.1"/><path d="M13.4 10.1l.8-1.1c.8-1.2 1.8-2 3.3-2h3"/><path d="M18 4.5 20.5 7 18 9.5"/><path d="M18 14.5l2.5 2.5-2.5 2.5"/>',
    uses: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
    /* Dec 1 (Toby, v332): Under the Hood (/colophon/), a car with its hood up,
       and My Chipotle Order, a burrito bowl */
    colophon: '<path d="M4 17.5v-3l2-4.5h12l2 4.5v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M7 10l2.5-5h5L17 10"/><path d="M7.5 15h1 M15.5 15h1"/>',
    chipotle: '<path d="M3.5 11.5h17a8.5 7 0 0 1-17 0z"/><path d="M6.5 11.5c.5-2.5 2.5-4 4.5-3.5 1-2 4-2 5 0 1.5-.5 3 1 3.5 3.5"/>',
    /* Nov 27 (Toby): Directory, a signpost ("Find Your Way Around") */
    directory: '<path d="M12 3v18"/><path d="M5 5.5h11l2.5 2.5L16 10.5H5z"/><path d="M19 13H8l-2.5 2.5L8 18h11z"/>',
    follow: '<path d="M4.5 4.5a15 15 0 0 1 15 15"/><path d="M4.5 10.8a8.7 8.7 0 0 1 8.7 8.7"/><circle cx="5.3" cy="18.7" r="1.6"/>',
    photos: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-8 8"/>',
    /* Nov 25 (Toby, v225): Memories, two snapshots */
    memories: '<rect x="3.5" y="7" width="12" height="13" rx="1" transform="rotate(-8 9.5 13.5)"/><path d="M10 4.5h9.5a1 1 0 0 1 1 1V17a1 1 0 0 1-1 1H17"/><path d="M12 12.5l2.5-2.5 3 3"/>',
    words: '<path d="M4 19L9 5h2l5 14 M6 14h8 M17 9h4 M17 13h4"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18 M8 3v4 M16 3v4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    /* Nov 3 (Toby): The Pulse, Reading, Blaugust, Micro.blog and the
       Tinkering Log join the apps. Blaugust keeps the nav's star. */
    pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    reading: '<path d="M12 6.5C10.5 5.3 8.3 4.5 4 4.5v13c4.3 0 6.5.8 8 2 1.5-1.2 3.7-2 8-2v-13c-4.3 0-6.5.8-8 2Z"/><path d="M12 6.5v13"/>',
    blaugust: '<path d="M12 3.2 14.7 9l6.3.6-4.8 4.2 1.5 6.2-5.7-3.5-5.7 3.5 1.5-6.2-4.8-4.2 6.3-.6Z"/>',
    /* Dec 3 (Toby): Blogvent, a snow globe on its base */
    blogvent: '<circle cx="12" cy="10" r="7"/><path d="M7.5 17h9l1.5 4h-12z"/><path d="M8 13l2.5-3 1.8 1.8 1.7-2 2 3.2"/>',
    /* Dec 12 (Toby): Winter in Focus, a camera with a snowflake for a lens */
    winterinfocus: '<path d="M8 6.5l1.5-2.5h5l1.5 2.5"/><rect x="3" y="6.5" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M12 10.5v5M9.8 11.75l4.4 2.5M9.8 14.25l4.4-2.5"/>',
    mb: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-8.5L6 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6.5A1.5 1.5 0 0 1 5 5Z"/><path d="M8 9.5h8 M8 12.5h5"/>',
    /* Nov 8 (Toby): The Long Road Here (a winding road) and Knowember (a
       name tag) become apps, like the Classic footer's "Get to know me" */
    /* Nov 16 (Toby, v159): The Queue, a stack of posters saved for later */
    queue: '<rect x="3" y="8" width="13" height="13" rx="2"/><path d="M7 4.5h11a2 2 0 0 1 2 2V17"/><path d="M8 12v5l4-2.5z"/>',
    longroad: '<path d="M4 20c3-4 9-3 9-7s-5-3-5-6 3-3 4-4"/><path d="M14 20c2-3 6-4 6-7"/>',
    knowember: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18 M7.5 15h9"/>',
    tinkering: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    house: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/>',
    /* Nov 29 (Toby): the welcome card's "New here?" and Start reading */
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.1-2.4 3.7"/><path d="M12 17.2h.01"/>',
    doc: '<path d="M5 4h10l4 4v12H5z"/><path d="M9 11h6 M9 15h6"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="M20 20l-4.1-4.1"/>',
    back: '<path d="M19 12H5 M11 18l-6-6 6-6"/>',
    fwd: '<path d="M5 12h14 M13 6l6 6-6 6"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    close: '<path d="M6 6l12 12 M18 6L6 18"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
    expand: '<path d="M15 3h6v6 M9 21H3v-6 M21 3l-7 7 M3 21l7-7"/>',
    shrink: '<path d="M4 14h6v6 M20 10h-6V4 M14 10l7-7 M3 21l7-7"/>',
    /* Dec 13: app windows, maximize and restore */
    wmax: '<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/>',
    wrestore: '<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2"/>',
    /* window sizes (Dec 15, mockup v340) */
    wphone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    wwin: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 8.5h18"/>',
    wfull: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    wcaret: '<path d="M6 9l6 6 6-6"/>',
    wcheck: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    /* Dec 13 (Toby): a window refreshes its own page */
    wreload: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 4.5v4.5h-4.5"/>',
    wmin: '<path d="M6 12.5h12"/>',
    wopen: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  function ic(k, w) { return '<svg class="hx-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || IC.blog) + '</svg>'; }
  /* Full color app icons (Nov 5, Toby picked B from mockup v63): a white
     circle with a small colored picture inside, like Google's own apps.
     48 x 48 drawings. Calendar shows today's date and Now shows the time
     (data-live, kept current by liveIcons() below). */
  /* Dec 2 (Toby): a post's Markdown copy (Micro.blog's Markdown plugin,
     the same address ending in .md), opened in BonBon, the Markdown
     browser, like the Markdown pill on single posts. Only posts from
     Dec 1, 2026 on (Blogvent and everything new): older posts mix HTML
     into their Markdown, which BonBon can't show. Dec 2 (Toby): new posts
     with HTML in them are skipped too; window.tgoMd (partials/md-list.html)
     lists the posts that pass; later on Dec 2 the Dec 1 start date was
     dropped, so any plain-Markdown post qualifies. '' when there's none. */
  function mdLink(u) {
    try {
      var a = new URL(u, location.href), m = a.pathname.match(/^\/(\d{4})\/(\d{2})\/(\d{2})\/[^\/]+\.html$/), ok = window.tgoMd;
      if (!m || !ok || ok.indexOf(a.pathname) < 0) return '';
      return 'https://demo.bonbonweb.org/?url=' + encodeURIComponent(a.href.replace(/\.html$/, '.md'));
    } catch (e) { return ''; }
  }
  /* Dec 6 (Toby): the post in Readdown (/reader/#/2026/12/05/slug.md).
     Every dated post, Den included (Toby, Dec 6). '' when there's none. */
  function rdLink(u) {
    try {
      var a = new URL(u, location.href);
      if (a.origin !== location.origin || !/^\/\d{4}\/\d{2}\/\d{2}\/[^\/]+\.html$/.test(a.pathname)) return '';
      /* ?from= tells Readdown which app it came from, so its link at the
         bottom says Open in Den / Word Nerd / Memories on old posts too */
      var h = document.documentElement.getAttribute('data-happ'), from = h === 'den' || h === 'words' ? h : /^\/memories\//.test(location.pathname) ? 'memories' : '';
      return '/reader/' + (from ? '?from=' + from : '') + '#' + a.pathname.replace(/\.html$/, '.md');
    } catch (e) { return ''; }
  }
  window.tgoRdLink = rdLink;
  function svgPath(str) { var m = str.match(/d="([^"]+)"\/>$/); return m ? m[1] : ''; }
  var ART = {
    blog: '<rect x="11" y="8" width="23" height="31" rx="3.5" fill="#C4622D"/><path d="M16 16h13M16 21h13M16 26h8" stroke="#FFE7D6" stroke-width="2.6" stroke-linecap="round"/><path d="M29 38.5l1-4.5 9.5-9.5 3.5 3.5-9.5 9.5z" fill="#F2B544"/><path d="M38 26l3.5 3.5" stroke="#1E2D4A" stroke-width="2.2"/>',
    archive: '<rect x="8" y="11" width="32" height="9" rx="2.5" fill="#B08A66"/><path d="M10.5 20h27v15a3 3 0 0 1-3 3h-21a3 3 0 0 1-3-3z" fill="#8C6A4F"/><rect x="19" y="25" width="10" height="4" rx="2" fill="#F6E6D2"/>',
    about: '<circle cx="24" cy="24" r="17" fill="#F3D6BD"/><circle cx="24" cy="20" r="7" fill="#1E2D4A"/><path d="M11.5 36.5c2-6 7-9 12.5-9s10.5 3 12.5 9a17 17 0 0 1-25 0z" fill="#1E2D4A"/><circle cx="24" cy="24" r="17" fill="none" stroke="#C4622D" stroke-width="2.4"/>',
    now: '<circle cx="24" cy="24" r="17" fill="#7A8F6A"/><circle cx="24" cy="24" r="13.5" fill="#F4F6EE"/><path d="M24 12.5v2M24 33.5v2M12.5 24h2M33.5 24h2" stroke="#7A8F6A" stroke-width="1.6" stroke-linecap="round"/><path data-live="h" d="M24 24V17" stroke="#1E2D4A" stroke-width="2.8" stroke-linecap="round"/><path data-live="m" d="M24 24V13.5" stroke="#1E2D4A" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="24" r="2" fill="#C4622D"/>',
    contact: '<rect x="7" y="12" width="34" height="24" rx="4" fill="#3E7C7A"/><path d="M8.5 14.5 24 26l15.5-11.5" fill="none" stroke="#E4F2F0" stroke-width="2.8" stroke-linejoin="round"/><rect x="31" y="15" width="6" height="7" rx="1" fill="#F2B544"/>',
    den: '<rect x="6" y="9" width="36" height="25" rx="5" fill="#7C5A7A"/><rect x="9" y="12" width="30" height="19" rx="3" fill="#9C789A"/><path d="M21 16.5v10.5a.8.8 0 0 0 1.2.7l8.4-5.2a.8.8 0 0 0 0-1.4l-8.4-5.2a.8.8 0 0 0-1.2.6z" fill="#fff"/><path d="M17 39h14" stroke="#7C5A7A" stroke-width="3.2" stroke-linecap="round"/>',
    surprise: '<g transform="rotate(-14 17 23)"><rect x="7" y="13" width="20" height="20" rx="5" fill="#D9A441"/><circle cx="12.5" cy="18.5" r="2" fill="#fff"/><circle cx="17" cy="23" r="2" fill="#fff"/><circle cx="21.5" cy="27.5" r="2" fill="#fff"/></g><g transform="rotate(12 31 27)"><rect x="21" y="17" width="20" height="20" rx="5" fill="#C4622D"/><circle cx="26.5" cy="22.5" r="2" fill="#fff"/><circle cx="35.5" cy="22.5" r="2" fill="#fff"/><circle cx="26.5" cy="31.5" r="2" fill="#fff"/><circle cx="35.5" cy="31.5" r="2" fill="#fff"/></g>',
    photos: '<rect x="7" y="10" width="34" height="28" rx="5" fill="#8FC0E6"/><circle cx="32" cy="18.5" r="4.2" fill="#FCE7B0"/><path d="M7 31l10-11 8 8 5-5 11 11v.5a4.5 4.5 0 0 1-4.5 4.5h-25A4.5 4.5 0 0 1 7 34.5z" fill="#1E2D4A"/><path d="M7 33.5l10-8 8 6.5 5-4 11 8.5v.5a4.5 4.5 0 0 1-4.5 3h-25A4.5 4.5 0 0 1 7 35.5z" fill="#3F7FA6"/>',
    /* Nov 25 (Toby, v225): Memories, an old print taped over another */
    memories: '<g transform="rotate(-9 24 25)"><rect x="9" y="11" width="24" height="28" rx="1.5" fill="#F6E2D6"/></g>' +
      '<g transform="rotate(6 26 24)"><rect x="14" y="8" width="25" height="30" rx="1.5" fill="#fff" stroke="#E2D5C5" stroke-width="1"/><rect x="17" y="11" width="19" height="17" fill="#8FC0E6"/>' +
      '<path d="M17 28v-4l5-5 5 5 3-3 6 6v1z" fill="#6E8B4A"/><circle cx="31.5" cy="15.5" r="2.3" fill="#FCE7B0"/><path d="M19.5 33h14" stroke="#B9875E" stroke-width="1.4" stroke-linecap="round"/></g>' +
      '<rect x="21" y="4.5" width="12" height="5" rx=".6" fill="#E8C99A" opacity=".9" transform="rotate(-6 27 7)"/>',
    words: '<rect x="11" y="7" width="26" height="34" rx="3.5" fill="#B07A1E"/><path d="M11 34h26v3.5a3.5 3.5 0 0 1-3.5 3.5h-19A3.5 3.5 0 0 1 11 37.5z" fill="#F6E6C8"/><text x="24" y="27" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#FFF6E3">Aa</text>',
    calendar: '<rect x="8" y="9" width="32" height="31" rx="5" fill="#fff" stroke="#E7DED5" stroke-width="1.5"/><path d="M8 14a5 5 0 0 1 5-5h22a5 5 0 0 1 5 5v5H8z" fill="#CF5C4A"/><path d="M16 6.5v5M32 6.5v5" stroke="#1E2D4A" stroke-width="2.6" stroke-linecap="round"/><text data-live="d" x="24" y="35.5" text-anchor="middle" font-family="Roboto,system-ui,sans-serif" font-weight="700" font-size="15" fill="#1E2D4A"></text>',
    follow: '<rect x="9" y="9" width="30" height="30" rx="8" fill="#E08A3C"/><circle cx="16.5" cy="31.5" r="2.8" fill="#fff"/><path d="M14 23a11 11 0 0 1 11 11M14 15.5a18.5 18.5 0 0 1 18.5 18.5" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
    uses: '<rect x="10" y="11" width="28" height="19" rx="2.5" fill="#5B7A8C"/><rect x="13" y="14" width="22" height="13" rx="1.2" fill="#CFE0EA"/><path d="M16 18h10M16 21.5h14" stroke="#5B7A8C" stroke-width="1.8" stroke-linecap="round"/><path d="M6 32h36l-2.5 4.5a2 2 0 0 1-1.8 1H10.3a2 2 0 0 1-1.8-1z" fill="#3F5664"/>',
    /* Nov 27 (Toby): Directory, a signpost with two arrow boards */
    directory: '<rect x="22.5" y="8" width="3" height="32" rx="1.5" fill="#6B4F3A"/><circle cx="24" cy="8" r="2.2" fill="#F2B544"/>' +
      '<path d="M9.5 11h23l5 5-5 5h-23A1.5 1.5 0 0 1 8 19.5v-7A1.5 1.5 0 0 1 9.5 11z" fill="#2F6F62"/><path d="M12.5 16h15" stroke="#E4F2EE" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M38.5 24h-23l-5 5 5 5h23a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5z" fill="#C4622D"/><path d="M20.5 29h15" stroke="#FFE7D6" stroke-width="2.4" stroke-linecap="round"/>' +
      '<rect x="16" y="39" width="16" height="3" rx="1.5" fill="#A9C08E"/>',
    pulse: '<rect x="7" y="10" width="34" height="28" rx="6" fill="#C44D58"/><path d="M10.5 25h7l3-7.5 5 14 3-6.5h9" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    reading: '<path d="M24 15c-4-3.2-9-4.3-16-4.3v25c7 0 12 1 16 4.3z" fill="#6E8B4A"/><path d="M24 15c4-3.2 9-4.3 16-4.3v25c-7 0-12 1-16 4.3z" fill="#89A863"/><path d="M12 17.5c3.5 0 6 .6 8.5 2M12 22.5c3.5 0 6 .6 8.5 2M27.5 19.5c2.5-1.4 5-2 8.5-2M27.5 24.5c2.5-1.4 5-2 8.5-2" stroke="#EEF4E4" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    /* a galaxy B, like the "BLAUGUST" letters on Toby's 2026 Blaugust
       banner, with a little gold constellation (Nov 5). %ID% is made
       unique for each icon by art(). */
    blaugust: '<defs><linearGradient id="%ID%g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B47D6"/><stop offset=".45" stop-color="#22318A"/><stop offset="1" stop-color="#8A3274"/></linearGradient>' +
      '<clipPath id="%ID%c"><text x="22" y="41" text-anchor="middle" font-family="Arial Black,Roboto,system-ui,sans-serif" font-weight="900" font-style="italic" font-size="41">B</text></clipPath></defs>' +
      '<path d="M37 6.5l4.5 3.5-1 5 3 3.5" stroke="#E0A640" stroke-width=".9" fill="none"/><circle cx="37" cy="6.5" r="1.2" fill="#F2B544"/><circle cx="41.5" cy="10" r="1" fill="#F2B544"/><circle cx="40.5" cy="15" r="1.1" fill="#F2B544"/><circle cx="43.5" cy="18.5" r=".9" fill="#F2B544"/>' +
      '<text x="22" y="41" text-anchor="middle" font-family="Arial Black,Roboto,system-ui,sans-serif" font-weight="900" font-style="italic" font-size="41" fill="url(#%ID%g)" stroke="#14121F" stroke-width="3" stroke-linejoin="round" paint-order="stroke">B</text>' +
      '<g clip-path="url(#%ID%c)" fill="#fff"><circle cx="27" cy="20" r="7" fill="#7B6CF0" opacity=".35"/><circle cx="14" cy="33" r="6" fill="#B04E9A" opacity=".3"/><circle cx="15" cy="17" r="1"/><circle cx="33" cy="18" r=".8"/><circle cx="31" cy="35" r=".9"/><circle cx="10" cy="20" r=".7"/><circle cx="21" cy="22" r=".7"/><circle cx="27" cy="15" r=".8"/><circle cx="18" cy="30" r="1.1"/><circle cx="25" cy="33" r=".7"/><circle cx="30" cy="24" r="1"/><circle cx="13" cy="25" r=".6"/><circle cx="22" cy="12.5" r=".6"/><circle cx="29" cy="30" r=".6"/><circle cx="16" cy="36" r=".7"/><circle cx="24" cy="27" r=".5"/></g>',
    /* Dec 3 (Toby): Blogvent, a snow globe like the ones on his Blogvent
       page: snowy navy mountains under the glass, a few flakes, a light
       shine, on a terracotta base */
    blogvent: '<defs><radialGradient id="%ID%g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#F2F9FD"/><stop offset="1" stop-color="#BFDCEB"/></radialGradient><clipPath id="%ID%c"><circle cx="24" cy="19.5" r="15"/></clipPath></defs>' +
      '<circle cx="24" cy="19.5" r="15" fill="url(#%ID%g)"/><g clip-path="url(#%ID%c)">' +
      '<path d="M11 31 L18.5 21 L23 26 L28 18.5 L37.5 31 Z" fill="#3E5580"/><path d="M16.3 24.6 L18.5 21 L20.8 23.6 L19.4 24.2 L18.5 23.3 L17.4 24.4 Z M25.9 21.4 L28 18.5 L30.3 21.6 L28.9 22.1 L28 21 L26.9 22 Z" fill="#fff"/>' +
      '<ellipse cx="24" cy="32.5" rx="17" ry="4" fill="#fff"/>' +
      '<circle cx="15" cy="13" r="1.1" fill="#fff"/><circle cx="31.5" cy="11" r="1" fill="#fff"/><circle cx="22" cy="9" r=".9" fill="#fff"/><circle cx="34" cy="20" r=".9" fill="#fff"/><circle cx="13" cy="21" r=".8" fill="#fff"/></g>' +
      '<circle cx="24" cy="19.5" r="15" fill="none" stroke="#1E2D4A" stroke-opacity=".35" stroke-width="1"/>' +
      '<path d="M15.5 12.5 A11 11 0 0 1 21.5 7.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M14 33.5h20l3.5 9.5h-27z" fill="#C4622D"/><rect x="12.5" y="32" width="23" height="3.2" rx="1.6" fill="#C4622D" stroke="#1E2D4A" stroke-opacity=".2" stroke-width=".6"/>' +
      '<path d="M17.5 39h13" stroke="#F6D2B4" stroke-width="1.6" stroke-linecap="round"/>',
    /* Dec 12 (Toby): Winter in Focus, the same camera with a snowflake lens
       as its row on the Community Prompts page (cp-winter) */
    winterinfocus: '<path d="M16 15l3-5h10l3 5" fill="#C4622D" stroke="#1E2D4A" stroke-width="2.2" stroke-linejoin="round"/><rect x="6" y="15" width="36" height="25" rx="4" fill="#FFFFFF" stroke="#1E2D4A" stroke-width="2.2"/><circle cx="24" cy="27.5" r="8.5" fill="#DCE8F3" stroke="#1E2D4A" stroke-width="2.2"/><path d="M24 22v11M19.2 24.75l9.6 5.5M19.2 30.25l9.6-5.5" fill="none" stroke="#1E2D4A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="36" cy="20.5" r="1.7" fill="#E9A23B"/><path d="M40 6v7M36.97 7.75l6.06 3.5M36.97 11.25l6.06-3.5" stroke="#5B8DB8" stroke-width="1.6" stroke-linecap="round"/>',
    /* the real Micro.blog logo, the one on the post Share buttons, in its
       yellow-gold with a pale yellow star (Nov 5, Toby) */
    mb: '<defs><linearGradient id="%ID%m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C649"/><stop offset="1" stop-color="#F09434"/></linearGradient></defs>' +
      '<g transform="translate(7 7.5) scale(1.42)"><circle cx="12" cy="10.6" r="4.6" fill="#FFFAB0"/><path d="M12 0C5.4 0 0 4.9 0 10.95 0 17 5.4 21.9 12 21.9c1.4 0 2.85-.25 4.2-.7.15-.05.35 0 .45.1 1 1.35 2.55 2.3 4.25 2.7l.25-.1v-.3a4.65 4.65 0 01.2-5.9C22.9 15.85 24 13.5 24 10.95 24 4.9 18.55 0 12 0zm-.05 5.2c.15 0 .3.1.35.25L13.55 9l3.85.1c.15 0 .3.1.35.2.05.15 0 .3-.15.4L14.55 12l1.1 3.6c.05.15 0 .3-.15.4h-.4l-3.15-2.15L8.8 16h-.4c-.15-.1-.2-.25-.15-.4l1.1-3.6L6.3 9.7c-.15-.1-.2-.25-.15-.4.05-.1.2-.2.35-.2l3.85-.1 1.25-3.55c.05-.15.2-.25.35-.25z" fill="url(#%ID%m)"/></g>',
    tinkering: '<g transform="translate(5 5) scale(1.58)"><path d="' + svgPath(IC.tinkering) + '" fill="#5B6B7A"/></g><circle cx="12" cy="36" r="2" fill="#F2B544"/>',
    /* Dec 1 (Toby, v332): a navy car with its terracotta hood up, headlights on */
    colophon: '<path d="M14 23l4.5-11h11L34 23z" fill="#C4622D"/><path d="M17.5 14.5h13" stroke="#E8A07A" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M8 33.5V29l3.2-6.2a3 3 0 0 1 2.7-1.8h20.2a3 3 0 0 1 2.7 1.8L40 29v4.5a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#1E2D4A"/>' +
      '<circle cx="14" cy="29.5" r="2.6" fill="#F2B544"/><circle cx="34" cy="29.5" r="2.6" fill="#F2B544"/><path d="M20 30h8" stroke="#5B7A8C" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="10.5" y="35" width="5" height="4.5" rx="1.2" fill="#1E2D4A"/><rect x="32.5" y="35" width="5" height="4.5" rx="1.2" fill="#1E2D4A"/>',
    /* a burrito bowl: rice, beans, salsa, corn, guacamole */
    chipotle: '<path d="M7 23h34a17 13.5 0 0 1-34 0z" fill="#8C6A4F"/><path d="M7 23h34" stroke="#6E5240" stroke-width="1.6"/>' +
      '<path d="M11 23c.8-5 4.8-8 8.5-7 2-4.2 8.2-4.2 10 0 3.5-1 7 2 7.5 7z" fill="#F4E3BD"/>' +
      '<circle cx="16.5" cy="20" r="2.7" fill="#7A8F6A"/><circle cx="23.5" cy="17.6" r="2.4" fill="#C4622D"/><circle cx="30.5" cy="19.8" r="2.6" fill="#E3B341"/>' +
      '<circle cx="20.5" cy="21.6" r="1.6" fill="#3E2A1E"/><circle cx="27" cy="21.8" r="1.7" fill="#7A8F6A"/><circle cx="34" cy="21.6" r="1.4" fill="#C4622D"/>',
    settings: '<g transform="translate(5 5) scale(1.58)"><path d="' + svgPath(IC.settings) + '" fill="#6B7280"/><circle cx="12" cy="12" r="3.3" fill="#FFFDF8"/></g>',
    /* Nov 16 (Toby, v159): The Queue, three posters stacked up with a
       gold bookmark on the front one, saved to watch later */
    queue: '<rect x="18" y="6" width="21" height="28" rx="3" fill="#A9B8CF"/><rect x="13.5" y="9.5" width="21" height="28" rx="3" fill="#5C7399"/>' +
      '<rect x="9" y="13" width="21" height="28" rx="3" fill="#1E2D4A"/><path d="M23.5 13v8l2.25-1.8 2.25 1.8v-8z" fill="#F2B544"/>' +
      '<path d="M16.5 22.5v9a.8.8 0 0 0 1.2.7l7-4.5a.8.8 0 0 0 0-1.4l-7-4.5a.8.8 0 0 0-1.2.7z" fill="#fff"/>',
    /* Nov 8: a road winding up to the mountains, and a red "Hello" name tag */
    longroad: '<path d="M6 26l9-10 6 5.5 7-8.5 14 13z" fill="#5E7A55"/><circle cx="35" cy="11" r="3.4" fill="#F2B544"/>' +
      '<path d="M6 25.5h36V38a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill="#A9C08E"/>' +
      '<path d="M13 42c4-6 17-6 11.2-16.5h1.6C33 34 27 37 35 42z" fill="#B5663A"/><path d="M24 42c1-4 6.5-6.5 1-16" stroke="#FFF3DC" stroke-width="1.2" stroke-dasharray="2.2 2" fill="none"/>',
    knowember: '<rect x="6" y="11" width="36" height="27" rx="5" fill="#C8402F"/><text x="24" y="21" text-anchor="middle" font-family="Roboto,system-ui,sans-serif" font-weight="800" font-size="8" letter-spacing=".6" fill="#fff">HELLO</text>' +
      '<rect x="10" y="24" width="28" height="10.5" rx="2" fill="#FFF8EE"/><path d="M14.5 30.5c2-2.5 3.5 1.5 5.5-.8s3.2 1 5.5-.6 3 .8 4.5-.4" stroke="#1E2D4A" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    /* not apps, but drawn the same way for the Follow app (Nov 5, v65) */
    mail: '<rect x="7" y="12" width="34" height="24" rx="4" fill="#C4622D"/><path d="M8.5 14.5 24 26l15.5-11.5" fill="none" stroke="#FCE9DC" stroke-width="2.8" stroke-linejoin="round"/>',
    json: '<rect x="9" y="9" width="30" height="30" rx="8" fill="#7A8F6A"/><path d="M20 15c-3 0-3.5 1.5-3.5 4v2.5c0 1.5-1 2.5-2.5 2.5 1.5 0 2.5 1 2.5 2.5V29c0 2.5.5 4 3.5 4M28 15c3 0 3.5 1.5 3.5 4v2.5c0 1.5 1 2.5 2.5 2.5-1.5 0-2.5 1-2.5 2.5V29c0 2.5-.5 4-3.5 4" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    bsky: '<g transform="translate(9 10) scale(1.25)"><path d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026" fill="#1185FE"/></g>',
    masto: '<g transform="translate(9 9) scale(1.25)"><path d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z" fill="#6364FF"/></g>'
  };
  var artN = 0;
  function art(k) {
    if (k === 'bonbon') return ic('markdown');
    if (k === 'readdown') return '<svg class="hx-ic" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg>';
    var a = ART[k];
    if (!a) return ic(k);
    if (k === 'calendar' || k === 'now') {
      var d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) * 30, m = d.getMinutes() * 6;
      a = a.replace('></text>', '>' + d.getDate() + '</text>')
        .replace('data-live="h"', 'data-live="h" transform="rotate(' + h + ' 24 24)"')
        .replace('data-live="m"', 'data-live="m" transform="rotate(' + m + ' 24 24)"');
    }
    if (a.indexOf('%ID%') > -1) a = a.replace(/%ID%/g, 'hxa' + (++artN));
    return '<svg class="hx-art" viewBox="0 0 48 48" aria-hidden="true">' + a + '</svg>';
  }
  /* Calendar's date and Now's clock hands, on every icon on the page */
  function liveIcons(root) {
    var d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) * 30, m = d.getMinutes() * 6;
    [].forEach.call((root || document).querySelectorAll('.hx-art [data-live]'), function (x) {
      var k = x.getAttribute('data-live');
      if (k === 'd') { if (x.textContent !== String(d.getDate())) x.textContent = d.getDate(); }
      else x.setAttribute('transform', 'rotate(' + (k === 'h' ? h : m) + ' 24 24)');
    });
  }
  setInterval(function () { liveIcons(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) liveIcons(); });

  /* Toby's own rabbit, the one that says "Hey!" on the Traditional home page */
  var RABBIT = '<img class="hx-rabimg" src="https://tobygeeksout.micro.blog/uploads/2026/fb54b5e64c.png" alt="" width="344" height="688" decoding="async">';

  /* key: [name, color, url]. url null = opens a sheet */
  var APPS = {
    blog: ['Blog', '#C4622D', '/?app=blog'],
    archive: ['Archive', '#8C6A4F', '/archive/'],
    about: ['About', '#1E2D4A', '/about/'],
    now: ['Now', '#7A8F6A', '/now/'],
    contact: ['Contact', '#3E7C7A', '/contact/'],
    den: ['Den', '#7C5A7A', '/watching/'],
    surprise: ['Surprise', '#D9A441', '/surprise-me/'],
    uses: ['Uses', '#5B7A8C', '/uses/'],
    /* Nov 27 (Toby): his Directory page ("Find Your Way Around"), every
       Classic page in one place, shown as it is under the Directory bar */
    directory: ['Directory', '#2F6F62', '/directory/'],
    follow: ['Follow', '#E08A3C', '/subscribe/'],
    photos: ['Photos', '#3F7FA6', '/photo/'],
    /* Nov 25 (Toby, v225): his On This Day posts, journal style, on his Memories page (Classic shows the page as he made it) */
    memories: ['Memories', '#984A20', '/memories/'],
    words: ['Word Nerd', '#B07A1E', '/categories/word-of-the-day/'],
    calendar: ['Calendar', '#CF5C4A', '/calendar/'],
    pulse: ['The Pulse', '#C44D58', '/the-pulse/'],
    reading: ['Reading', '#6E8B4A', '/reading/'],
    blaugust: ['Blaugust', '#D98E3C', '/blaugust/'],
    /* Dec 3 (Toby): his Blogvent page, renamed from /blogvent-2026/ to /blogvent/ the same night so one address works every December */
    blogvent: ['Blogvent', '#3E5580', '/blogvent/', 'Blogvent 2026'],
    /* Dec 12 (Toby): his Winter in Focus page (a stamp album of the 12 days) */
    winterinfocus: ['Winter in Focus', '#2F5E8A', '/winter-in-focus/'],
    /* Nov 5 (Toby: "should microblog go straight to timeline not
       profile?"): the profile only repeats the blog. micro.blog/ is the
       Timeline when signed in, and Micro.blog's own welcome page for
       anyone who isn't. The profile stays in the Follow app. */
    /* Nov 29 (Toby): his own profile, not the Micro.blog timeline */
    mb: ['Micro.blog', '#4A6FA5', 'https://micro.blog/technogeek75'],
    /* Nov 8 (Toby): The Long Road Here and Knowember join (the Classic
       footer's "Get to know me" line). A fourth item is the full name for
       the app's bar. */
    longroad: ['Long Road', '#B5663A', '/the-long-road-here/', 'The Long Road Here'],
    knowember: ['Knowember', '#C8402F', '/knowember/'],
    tinkering: ['Tinkering Log', '#5B6B7A', '/changelog/'],
    /* Dec 1 (Toby, v332): two of his slash pages join All apps */
    colophon: ['Under the Hood', '#1E2D4A', '/colophon/'],
    chipotle: ['Chipotle', '#8C6A4F', '/chipotle/', 'My Chipotle Order'],
    settings: ['Settings', '#6B7280', null]
  };
  var NAVDOCK = null;
  /* Nov 2 (Toby: About in the dock opened /about/, but his page is
     /about-me/): apps that are also in his Traditional menu take their
     address from that menu (#hutch-page "menu", from .Site.Menus.main),
     matched the same way partials/nav-icon.html matches icons. So a
     renamed or moved page is followed automatically. */
  (function () {
    var menu = PAGE.menu || [];
    function rel(u) { try { var x = new URL(u, location.origin); return x.origin === location.origin ? x.pathname + x.search : ''; } catch (e) { return ''; } }
    var rules = [
      ['about', /^about/i, /\/about/i], ['now', /^now$/i, /\/now\b/i], ['contact', /^contact/i, /\/contact/i],
      ['archive', /^archive/i, /\/archive/i], ['uses', /^(geek gear|uses?|gear)$/i, /\/uses?\//i],
      ['follow', /^(follow|subscribe)/i, /\/(subscribe|follow)/i], ['surprise', /surprise/i, /\/surprise/i],
      ['blaugust', /^blaugust/i, /\/blaugust/i], ['blogvent', /^blogvent/i, /\/blogvent/i], ['winterinfocus', /^winter in focus/i, /\/winter-in-focus/i], ['pulse', /pulse/i, /\/(the-)?pulse\//i], ['reading', /^reading$/i, /\/reading\//i],
      ['tinkering', /tinkering|changelog/i, /\/(changelog|tinkering)\//i], ['memories', /^memories$/i, /\/memories\//i],
      ['directory', /^directory$/i, /\/directory\//i]
    ];
    rules.forEach(function (r) {
      var hit = null;
      menu.forEach(function (m) { if (!hit && m && m.u && (r[1].test((m.n || '').trim()) || r[2].test(m.u))) hit = rel(m.u); });
      if (hit && hit !== '/') APPS[r[0]][2] = hit;
    });
    /* The dock IS the nav (Nov 2, Toby): his menu items in his order,
       with Blog in Home's place. Search isn't a dock app (Hutch Search
       has its own bar). A menu item Hutch has no app for still gets a
       dock icon that opens its page. Room for 5. */
    var dock = ['blog'];
    menu.forEach(function (m, i) {
      if (!m || !m.u) return;
      var u = rel(m.u), n = (m.n || '').trim();
      /* Stats is left out (Nov 3, Toby: "I use the Pulse instead") */
      if (!u || u === '/' || /^home$/i.test(n) || /search/i.test(n + ' ' + u) || /^stats$/i.test(n) || /\/stats\/?$/i.test(u)) return;
      var key = null;
      rules.forEach(function (r) { if (!key && (r[1].test(n) || r[2].test(m.u))) key = r[0]; });
      if (!key) {
        key = 'nav' + i; APPS[key] = [n, '#5B7A8C', u];
        /* same icon the Traditional nav gives it (partials/nav-icon.html) */
        IC[key] = /blaugust/i.test(n + u) ? '<path d="M12 3.2 14.7 9l6.3.6-4.8 4.2 1.5 6.2-5.7-3.5-5.7 3.5 1.5-6.2-4.8-4.2 6.3-.6Z"/>'
          : /newsletter/i.test(n + u) ? IC.contact
          : '<path d="M10.2 13.8a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 1 0-6-6l-1.3 1.3"/><path d="M13.8 10.2a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 1 0 6 6l1.3-1.3"/>';
      }
      /* every nav item becomes an app (so All apps lists them all);
         only the first ones fit in the dock */
      if (dock.indexOf(key) < 0 && dock.length < 5) dock.push(key);
    });
    if (dock.length > 1) NAVDOCK = dock;
  })();

  var DOCK = NAVDOCK || ['blog', 'archive', 'about', 'now', 'contact'];
  /* the four by the date never repeat a dock app (if his nav ever holds
     one of them, the next app in line takes its place) */
  /* Nov 3 (Toby): Settings takes Uses' spot; Uses moves to All apps */
  /* Nov 8 (Toby): Knowember is a November app (Robert Birming's
     Knowember is every November). In November it sits by the date; the
     rest of the year it waits in All apps (laptops keep it by the date
     all year, they have room for every app). The reader's own month. */
  /* Nov 27 (Toby): Knowember moves into About for good, November too,
     so Memories takes its spot on the home screen now. */
  var KNOW = false;
  /* Nov 8 (Toby): Den joins the dock as a sixth app, next to Blog, on
     the unfolded Fold, tablets and laptops. Phones keep five, like a Pixel. */
  /* Nov 12 (Toby: "I am used to seeing Den on the home screen"): Den goes
     back to the first spot by the date on every screen, as on phones, and
     Micro.blog takes the sixth dock spot. */
  var DOCK6 = DOCK.indexOf('mb') < 0 && DOCK.length < 6 ? 'mb' : null;
  function offDock(k) { return DOCK.indexOf(k) < 0; }
  /* phones: four by the date (Knowember takes Follow's spot in November) */
  /* Nov 25 (Toby): from December 1, Memories takes Knowember's spot
     (Knowember moves into About); in November it waits in All apps */
  var QUAD = (KNOW ? ['den', 'surprise', 'photos', 'knowember', 'follow'] : ['den', 'surprise', 'photos', 'memories', 'follow'])
    .concat(['photos', 'words', 'calendar', 'directory']).filter(offDock).slice(0, 4);
  /* unfolded and tablets keep five by the date (Nov 8, Toby): Den is in
     the dock, so Micro.blog takes its spot; the fifth is Knowember in
     November and Photos the rest of the year (Nov 9: The Long Road Here
     moved into About). */
  /* Dec 16 (Toby): Photos and Memories side by side, and Follow is always
     the last app in the first row, on every screen */
  var TQUAD = ['den', 'surprise', 'mb', 'photos', KNOW ? 'knowember' : 'memories', 'follow'].filter(function (k) { return offDock(k) && k !== DOCK6; }).slice(0, 5);
  TQUAD = TQUAD.concat((KNOW ? ['knowember'] : ['memories']).concat(['photos', 'words', 'calendar', 'directory', 'pulse']).filter(function (k) { return offDock(k) && TQUAD.indexOf(k) < 0; }).slice(0, 5 - TQUAD.length));
  /* Desktop (Nov 3, Toby): a big screen has room for every app on the
     home screen, so all of them sit by the date, Micro.blog before
     Settings, in place of the four. Up to 18; any beyond that stay in All
     apps. When nothing is left for All apps, its button goes away. */
  /* Nov 5 (Toby: "i dont think i need reading app on home page since it
     is live in den"): Reading stays an app for its own page (/reading/
     keeps its title and icon) but isn't shown on the home screen, in All
     apps or in app search; Den's Currently reading row and its "See all"
     lead there. Searching "reading" finds Den. */
  /* Nov 9 (Toby): The Long Road Here lives in About ("Get to know me"),
     Blaugust is a chip in the Blog app, and Knowember is on the home
     screen only in November (the rest of the year it's in About with its
     badge). All three stay apps for their own pages (title and icon in the
     bar) and can still be found in Search. That leaves ten apps by the date
     in November and nine otherwise: two rows of five, no All apps button
     on tablets held sideways or laptops. */
  /* Nov 27 (Toby): Directory takes Uses' spot everywhere. Uses is one of
     his slash pages, so it lives in the Directory now; it stays an app for
     its own page (title and icon in the bar) and can still be searched. */
  /* Dec 3 (Toby): Blogvent joins Blaugust: its Series row in the Blog app, not All apps */
  var NOHOME = { tinkering: 1, reading: 1, longroad: 1, blaugust: 1, blogvent: 1, winterinfocus: 1, uses: 1, colophon: 1, chipotle: 1 };
  /* Dec 1 (Toby, v332): these stay off the home screen but fill out All
     apps, so readers find his pages without opening the Directory (more
     slash pages will join later) */
  var DRAWX = { uses: 1, longroad: 1, tinkering: 1, colophon: 1, chipotle: 1 };
  if (!KNOW) NOHOME.knowember = 1;
  /* Dec 16 (Toby, mockup v344): Settings is a gear at the right end of
     the top bar on every screen, like Android, and Photos takes its spot
     by the date. Settings stays in All apps and Search too. */
  NOHOME.settings = 1; DRAWX.settings = 1;
  /* laptops (Nov 25): Memories in Knowember's place from December 1.
     Nov 27 (Toby): from today, since Knowember moved into About. */
  var NODK = KNOW ? { memories: 1 } : {};
  var DK_ORDER = ['den', 'surprise', 'mb', 'photos', KNOW ? 'knowember' : 'memories', 'words', 'follow', 'calendar', 'directory', 'pulse'];
  var DKAPPS = DK_ORDER.concat(Object.keys(APPS).filter(function (k) { return DK_ORDER.indexOf(k) < 0; }))
    .filter(function (k, i, all) { return APPS[k] && !NOHOME[k] && !NODK[k] && k !== 'blog' && DOCK.indexOf(k) < 0 && k !== DOCK6 && all.indexOf(k) === i; }).slice(0, 18);
  var DKMQ = window.matchMedia ? matchMedia('(min-width: 1100px) and (min-height: 540px) and (orientation: landscape)') : { matches: false };
  /* a laptop or desktop window under 960 wide, or taller than wide under 1100 (Dec 16; from 520 wide, Toby's Mac window 683 x 929) */
  var UPMQ = window.matchMedia ? matchMedia('(min-width:520px) and (max-width:959px) and (hover:hover) and (pointer:fine), (min-width:960px) and (max-width:1099px) and (orientation:portrait) and (hover:hover) and (pointer:fine)') : { matches: false };
  /* Dec 1 (Toby, mockups v327-v332): laptops (a mouse or trackpad on a
     wide window) get their own home screen: Word Nerd with five apps and
     All apps on the left, Recent Geekouts, a big On This Day, then one Den
     widget (watching, reading, latest ratings) and a photo. From the
     archive, Top categories and the photo strip leave the laptop. */
  /* Dec 6 (Toby, mockup v1-tablet-layouts): touch screens held sideways,
     960px and wider, get this home screen too (the Pixel Fold at 100%,
     the iPad mini, TCL, iPad Pro and OnePlus tablets): From the archive,
     Top categories and the photo strip leave them as well. */
  /* Dec 16 (Toby: a laptop window made narrower should look right too): a
     mouse window 960 wide and up, held sideways, gets it as well, the same
     as the Fold and tablets sideways (hutch.css) */
  var LAPMQ = window.matchMedia ? matchMedia('(min-width: 960px) and (min-height: 540px) and (orientation: landscape) and (hover: hover) and (pointer: fine), (min-width: 960px) and (min-height: 540px) and (orientation: landscape) and (pointer: coarse)') : { matches: false };
  /* Dec 1 (Toby, live): two rows of six, eleven apps and All apps */
  var DKDEN = ['den', 'surprise', 'photos', KNOW ? 'knowember' : 'memories', 'words', 'follow', 'calendar', 'directory', 'pulse', 'uses', 'longroad']
    .filter(function (k) { return APPS[k] && offDock(k) && k !== DOCK6; }).slice(0, 11);
  /* Dec 6 (Toby, 27-inch mockup v2): screens 2200px wide and up show every
     app, so All apps steps aside there. These are the rest after the
     eleven, in All apps order; CSS hides them everywhere else (not
     Settings, which is the gear in the top bar since Dec 16) */
  var DKMORE = Object.keys(APPS).filter(function (k) { return (!NOHOME[k] || DRAWX[k]) && k !== 'settings' && offDock(k) && k !== DOCK6 && DKDEN.indexOf(k) < 0; })
    .sort(function (a, b) { return APPS[a][0].localeCompare(APPS[b][0]); });
  /* Nov 27 (Toby): on laptops and big screens (Windows and Mac) Word Nerd
     lists two meanings at most, "+N more" for the rest, so its row stays
     short and Currently and Top categories don't sit around empty space.
     Taller cards (the Fold, iPads upright) still list as many as fit. */
  function WMAX() { return DKMQ.matches ? 2 : 99; }
  function tile(k) { return '<span class="hh-tile hx-full">' + art(k) + '</span>'; }
  /* the ten apps by the date on the iPad mini sideways: the unfolded
     Fold's five, then the next five in the laptop order */
  var DK10 = TQUAD.concat(DKAPPS.filter(function (k) { return TQUAD.indexOf(k) < 0; }).slice(0, 10 - TQUAD.length));
  /* Dec 23 (Toby: "i think we can say word instead word nerd", "the pulse
     can say pulse instead too"): shorter names under the icons; windows,
     search and screen readers keep the full names */
  var ICON_NAME = { words: 'Word', pulse: 'Pulse' };
  function appIcon(k, label) {
    var a = APPS[k], inner = tile(k) + '<span>' + esc(ICON_NAME[k] || a[0]) + '</span>';
    var ext = a[2] && /^https?:/.test(a[2]) ? ' target="_blank" rel="noopener"' : '';
    return a[2] ? '<a class="hh-ic" data-app="' + k + '" href="' + a[2] + '"' + ext + ' aria-label="' + esc(a[0]) + '">' + inner + '</a>'
                : '<button type="button" class="hh-ic" data-sheet="' + k + '" aria-label="' + esc(a[0]) + '">' + inner + '</button>';
  }

  /* which app is this page? */
  var path = location.pathname;
  function appForPage() {
    if (path === '/' || path === '/index.html') return 'blog';
    /* the app's own address first (it may come from the menu), then the
       usual addresses as a fallback */
    for (var k in APPS) { var u = APPS[k][2]; if (u && u !== '/?app=blog' && u.charAt(u.length - 1) === '/' && path.indexOf(u) === 0) return k; }
    var map = [['/archive/', 'archive'], ['/about-me/', 'about'], ['/about/', 'about'], ['/now/', 'now'], ['/contact/', 'contact'], ['/watching/', 'den'],
      ['/surprise-me/', 'surprise'], ['/uses/', 'uses'], ['/directory/', 'directory'], ['/use/', 'uses'], ['/subscribe/', 'follow'], ['/photo/', 'photos'],
      ['/categories/word-of-the-day/', 'words'], ['/memories/', 'memories'], ['/calendar/', 'calendar'], ['/the-pulse/', 'pulse'], ['/pulse/', 'pulse'],
      ['/reading/', 'reading'], ['/blaugust', 'blaugust'], ['/blogvent', 'blogvent'], ['/winter-in-focus', 'winterinfocus'], ['/changelog/', 'tinkering'], ['/tinkering/', 'tinkering']];
    for (var i = 0; i < map.length; i++) if (path.indexOf(map[i][0]) === 0) return map[i][1];
    if (/^\/\d{4}-the-pulse(\/|\.html|$)/.test(path)) return 'pulse'; /* /2026-the-pulse/ gets the Pulse icon too (Jan 1, 2027) */
    if (path.indexOf('/categories/') === 0) return 'archive';
    return 'blog';
  }

  /* ---------- sky (same sun math + phases as custom_footer.html) ---------- */
  function clockMins() {
    var m = location.search.match(/[?&]sky=(\d{1,2}):(\d{2})/);
    if (m) return (+m[1]) * 60 + (+m[2]);
    try { var t = sessionStorage.getItem('tgo-sky-test'); if (t && /^\d{1,2}:\d{2}$/.test(t)) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); } } catch (e) {}
    var n = new Date(); return n.getHours() * 60 + n.getMinutes();
  }
  function sunTimes() {
    var d = new Date(), rad = Math.PI / 180, tz = -d.getTimezoneOffset(), lon = tz / 4, lat = 38;
    var doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (doy - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
    if (cosHa > 1 || cosHa < -1) return { r: 360, s: 1080 };
    var ha = Math.acos(cosHa) / rad;
    return { r: 720 - 4 * (lon + ha) - eq + tz, s: 720 - 4 * (lon - ha) - eq + tz };
  }
  function skyMode() { var v = ls('tgo-sky'); return v === 'day' || v === 'night' ? v : (v === 'off' ? 'day' : 'sky'); }
  function skyPhase() {
    var mode = skyMode();
    if (mode === 'day') return 'day';
    if (mode === 'night') return 'night';
    var mins = clockMins(), T = sunTimes(), R = T.r, S = T.s;
    if (mins < R - 60 || mins >= S + 60) return 'night';
    if (mins < R) return 'dusk';
    if (mins < R + 100) return 'dawn';
    if (mins <= S - 90) return 'day';
    if (mins < S) return 'sunset';
    return 'dusk';
  }
  var PHASE = skyPhase();
  var DARK = PHASE === 'night' || PHASE === 'dusk';
  if (DARK) de.classList.add('hx-dark');
  var SKYTOP = { day: '#8FC1E6', dawn: '#E9B49A', sunset: '#D9784F', dusk: '#26304C', night: '#0C1322' };

  /* ---------- sheets (drawer, search, settings) with Android back ---------- */
  var openSheetEl = null;
  /* All apps is a short panel from the bottom (Nov 3, Toby: "keep it
     short, not tall"), so the screen behind it dims; a tap there closes it */
  var scrim = null;
  /* the desktop: a mouse or trackpad on a wide screen (same test as the boot screen) */
  var DESK = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)') : { matches: false };
  function syncScrim() {
    var on = !!(openSheetEl && (openSheetEl.id === 'hutch-drawer' || openSheetEl.id === 'hutch-settings' || openSheetEl.id === 'hutch-guide' || DESK.matches)); /* Settings is a short panel too (Nov 5) */
    if (on && !scrim) {
      scrim = el('<div class="hx-scrim" aria-hidden="true"></div>');
      document.body.appendChild(scrim);
      scrim.addEventListener('click', function () { closeSheet(); });
      void scrim.offsetWidth;
    }
    if (scrim) scrim.classList.toggle('on', on);
  }
  function moreHint(sc) { if (sc) sc.classList.toggle('hx-more-below', sc.scrollHeight - sc.clientHeight - sc.scrollTop > 6); }
  /* Switch to Classic keeps your place (Dec 27, Hutch audit): the same
     page, its other settings and its #spot; only Hutch's own ?win / ?app go */
  function classicURL() {
    try { var u = new URL(location.href); u.searchParams.delete('win'); u.searchParams.delete('app'); u.searchParams.set('hutch', 'off'); return u.pathname + u.search + u.hash; }
    catch (e) { return location.pathname + '?hutch=off'; }
  }
  /* Keyboard in the sheets (Dec 27, Hutch audit): opening one moves focus
     inside it (the sheet itself when no field is named, so a screen reader
     reads its name and nothing pops a phone keyboard), Tab stays inside
     while it's open, and closing it puts focus back on the button that
     opened it. */
  var sheetOpener = null;
  function sheetShown(x) { return !!(x && x.getClientRects().length); }
  function sheetFocusables(s) {
    return [].filter.call(s.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'), sheetShown);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !openSheetEl) return;
    var f = sheetFocusables(openSheetEl); if (!f.length) { e.preventDefault(); return; }
    var a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!openSheetEl.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && (a === first || a === openSheetEl)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
  function openSheet(s, focusSel) {
    if (openSheetEl === s) return;
    if (openSheetEl) closeSheet(true);
    else { var ae = document.activeElement; sheetOpener = ae && ae !== document.body ? ae : null; }
    openSheetEl = s;
    s.classList.add('open');
    syncScrim();
    try { history.pushState({ hutchSheet: 1 }, ''); } catch (e) {}
    setTimeout(function () { var f = focusSel && s.querySelector(focusSel); if (!sheetShown(f)) f = s; try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
    var sc0 = s.querySelector('.hx-scroll'); requestAnimationFrame(function () { moreHint(sc0); }); setTimeout(function () { moreHint(sc0); }, 400);
  }
  function sheetGiveBack() {
    var o = sheetOpener; sheetOpener = null;
    if (o && document.contains(o) && sheetShown(o)) try { o.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeSheet(viaCode) {
    if (!openSheetEl) return;
    openSheetEl.classList.remove('open');
    openSheetEl = null;
    syncScrim();
    if (!viaCode && history.state && history.state.hutchSheet) { try { history.back(); } catch (e) {} }
    if (!viaCode) sheetGiveBack();
  }
  window.addEventListener('popstate', function () { if (openSheetEl) { openSheetEl.classList.remove('open'); openSheetEl = null; syncScrim(); sheetGiveBack(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openSheetEl) closeSheet(); });
  function swipeDownToClose(s) {
    var y0 = null;
    s.addEventListener('touchstart', function (e) { var sc = s.querySelector('.hx-scroll'); y0 = (!sc || sc.scrollTop <= 0) ? e.touches[0].clientY : null; }, { passive: true });
    s.addEventListener('touchend', function (e) { if (y0 !== null && e.changedTouches[0].clientY - y0 > 90) closeSheet(); y0 = null; }, { passive: true });
  }
  function sheet(id, inner) {
    /* Nov 5 (Toby): a desktop has no swipe, so it gets a plain ✕ button
       (shown only with a mouse or trackpad, hutch.css) */
    /* each sheet says its name to a screen reader (Dec 27, Hutch audit) */
    var nm = { 'hbl-more': 'More', 'hutch-drawer': 'All apps', 'hutch-guide': 'What each app does', 'hutch-search': 'Search', 'hutch-settings': 'Settings' }[id] || '';
    var s = el('<div class="hx-sheet" id="' + id + '" role="dialog" aria-modal="true" tabindex="-1"' + (nm ? ' aria-label="' + nm + '"' : '') + '><button type="button" class="hx-grab" aria-label="Close"><i></i></button><button type="button" class="hx-close" aria-label="Close" title="Close (Esc)">' + ic('close') + '</button><div class="hx-sh-in">' + inner + '</div></div>');
    s.querySelector('.hx-grab').addEventListener('click', function () { closeSheet(); });
    s.querySelector('.hx-close').addEventListener('click', function () { closeSheet(); });
    swipeDownToClose(s);
    /* Nov 15 (Toby): a soft fade at the bottom while there is more to
       scroll (a Mac hides its scrollbar until you scroll) */
    var sc = s.querySelector('.hx-scroll');
    if (sc) { sc.addEventListener('scroll', function () { moreHint(sc); }, { passive: true }); window.addEventListener('resize', function () { moreHint(sc); }); }
    document.body.appendChild(s);
    return s;
  }

  /* App windows (Dec 13, 2026, Toby, mockup v1-app-windows: "yes it looks
     good lets do it! it should be fun!"). On a laptop or a monitor with a
     mouse or trackpad (DESK), every page opened from the home screen opens
     in a window over it, one at a time, like a computer: a title bar (the
     app's icon and name, its own buttons, maximize and close) to drag it
     around, maximize (or a double-click on the title bar) to fill the
     screen, and edges and corners to resize it. Each app's size, spot and
     maximized state are remembered (localStorage hutch-wins). The page
     runs inside with ?win=1 (html.hutch-win): the app itself, with its own
     bar hidden; the title bar shows that bar's icon, name and buttons and
     clicks them for it. Close, Esc and the browser's Back go home. Links
     inside the window stay in it; Home closes it. Phones and tablets keep
     full-screen apps. (Until now only Follow and Contact had a window,
     Nov 5; they keep their smaller first size.) */
  /* About (Dec 13, Toby: "narrow ... but they can expand if they want to"):
     a narrow, tall reading column; Maximize or the edges make it bigger */
  var WIN_FIRST = { follow: [980, 560], contact: [740, 640] };
  var WS_KEY = 'hutch-wins2', winEl = null, winDim = null, winFr = null, winApp = '', winObs = null, winCarry = 0, winExt = false, winLoads = 0;
  /* Dec 13 (Toby): his Micro.blog profile opens in a window too (Micro.blog
     lets other sites show its pages in a frame); other sites keep their tab */
  var WIN_EXT = { mb: 1 };
  /* Dec 15 (Toby: "you can make microblog open in a window inside hutch,
     why not do the same for bonbon"): BonBon, the Markdown browser, lets
     other sites show it in a frame too, so its links open in a window
     (one, reused) instead of a new tab. It isn't one of the apps (not in
     All apps or Search), so its name and color live here */
  var EXT_INFO = { bonbon: ['BonBon', '#5A4B8C', 'https://demo.bonbonweb.org/'] };
  function appInfo(k) { return APPS[k] || EXT_INFO[k] || null; }
  function extApp(u) {
    try { if (/(^|\.)bonbonweb\.org$/i.test(new URL(u, location.href).hostname)) return 'bonbon'; } catch (e) {}
    var n = String(u || '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    for (var k in WIN_EXT) if (APPS[k] && APPS[k][2] && n === APPS[k][2].replace(/\/+$/, '')) return k;
    return '';
  }
  function wsGet() { try { return JSON.parse(ls(WS_KEY) || '{}') || {}; } catch (e) { return {}; } }
  /* Dec 13 (Toby: moved from the 27 inch to the 15 inch and the windows
     were off center): each screen size remembers its own spot and size */
  function wsKey(k) { return k + '@' + (screen.width || 0) + 'x' + (screen.height || 0); }
  function winFits(b) { return b.x >= 0 && b.y >= 0 && b.x + b.w <= innerWidth && b.y + b.h <= innerHeight; }
  function winCenter(b) {
    b.w = Math.min(b.w, innerWidth - 32); b.h = Math.min(b.h, innerHeight - 24);
    b.x = Math.round((innerWidth - b.w) / 2); b.y = Math.max(12, Math.round((innerHeight - b.h) / 2) - 8);
    return b;
  }
  function wsSave(sized, chose, fresh) {
    if (!winEl || !winApp) return;
    /* a window Hutch moved itself to make room for a post (Dec 15) isn't
       remembered at that spot: next time it opens where it was before */
    if (curW && (curW.beside || curW.auto)) return;
    var m = wsGet(), r = winEl.getBoundingClientRect(), key = wsKey(winApp), old = m[key] || {};
    /* a phone-size window resized by hand becomes a Window of that size */
    if (sized && curW && curW.sz === 'phone' && !winEl.classList.contains('max')) { curW.sz = 'win'; chose = 'win'; szBtn(); }
    var keep = winEl.classList.contains('max') || (curW && curW.sz === 'phone'); /* the Window spot and size stay what they were */
    m[key] = keep ? { x: old.x, y: old.y, w: old.w, h: old.h } : { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
    if (sized || (old.u && !fresh)) m[key].u = 1; /* sized by hand: keep it */
    /* the size picked with the size button (Dec 15) */
    if (chose) m[key].sz = chose; else if (old.sz) m[key].sz = old.sz;
    if (m[key].sz) { if (winEl.classList.contains('max') && chose) m[key].sz = 'full'; }
    else if (old.max && winEl.classList.contains('max')) m[key].max = 1;
    ls(WS_KEY, JSON.stringify(m));
  }
  function winUrl(u) { var x = new URL(u, location.href); x.searchParams.set('win', '1'); return x.pathname + x.search + x.hash; }
  /* the address is an app's own (its icon's link), not just a page of it */
  function appAddr(x) {
    for (var k in APPS) {
      var a = APPS[k][2]; if (!a || /^https?:/i.test(a)) continue;
      var y = new URL(a, location.href);
      if (y.pathname === x.pathname && (!/[?&]app=/.test(y.search) || y.search.replace(/[?&]win=1\b/, '') === x.search.replace(/[?&]win=1\b/, ''))) return true;
    }
    return false;
  }
  function appForUrl(u) {
    var x = new URL(u, location.href);
    if (x.pathname === '/' || x.pathname === '/index.html') return 'blog';
    var p0 = path; path = x.pathname; var k = appForPage(); path = p0; return k;
  }
  function winClamp(b) {
    var vw = innerWidth, vh = innerHeight;
    b.w = Math.max(Math.min(b.w, vw - 16), Math.min(520, vw - 16));
    b.h = Math.max(Math.min(b.h, vh - 16), Math.min(360, vh - 16));
    b.x = Math.min(Math.max(b.x, 120 - b.w), vw - 120);
    b.y = Math.min(Math.max(b.y, 0), vh - 48);
    return b;
  }
  function winPlace(b) {
    winEl.style.left = b.x + 'px'; winEl.style.top = b.y + 'px'; winEl.style.width = b.w + 'px'; winEl.style.height = b.h + 'px';
    dkCheck();
  }
  function winSetMax(on) {
    winEl.classList.toggle('max', !!on);
    szBtn();
    dkCheck();
  }
  /* Window sizes (Dec 15, Toby, mockup v340, "A"): each window opens at
     Phone (narrow and tall, like on a phone), Window (the app's wider
     layout) or Full screen. The size button in the title bar shows the
     current size and opens a menu of the three. Best fit (the default):
     Blog, the Den and Photos open as a window, everything else at phone
     size ("den, blog and photos as windows, and everything else as
     phone"). Settings > Window size can make every app open one way
     instead. A size picked with the button is remembered for that app
     (on that screen size) until Settings changes the rule. */
  /* (and Surprise, Dec 15, Toby: "should be windows since it is a blog";
     then The Pulse and Uses: "pulse would be better as window", "uses") */
  var SZ_FIT = { blog: 'win', den: 'win', photos: 'win', surprise: 'win', pulse: 'win', uses: 'win', archive: 'win', about: 'win', memories: 'win', winterinfocus: 'win', blogvent: 'win', blaugust: 'win', knowember: 'win', directory: 'win' }, /* (Dec 19, Toby: "winter in focus and other community prompts should be windows not phone"; "directry should be window") */ /* (BonBon opens at phone size, like Readdown: Toby, Dec 15) */ /* (and the Archive: "archive should be window instead") */ SZ_KEY = 'hutch-wsize', SZ_NAME = { phone: 'Phone', win: 'Window', full: 'Full screen' };
  function szRule() { var v = ls(SZ_KEY); return SZ_NAME[v] ? v : 'fit'; }
  function szFor(k, saved) {
    if (saved && SZ_NAME[saved.sz]) return saved.sz;
    if (saved && saved.max) return 'full';
    var r = szRule(); return r !== 'fit' ? r : (SZ_FIT[k] || 'phone');
  }
  function winPhoneBox() {
    var w = Math.min(440, innerWidth - 32), h = Math.max(360, innerHeight - 32);
    return { w: w, h: h, x: Math.round((innerWidth - w) / 2), y: Math.max(12, Math.round((innerHeight - h) / 2) - 8) };
  }
  function szBtn() {
    var bt = winEl && winEl.querySelector('.hx-wmax'); if (!bt) return;
    var me = curW && curW.el === winEl ? curW : null, z = winEl.classList.contains('max') ? 'full' : (me && me.sz === 'phone' ? 'phone' : 'win');
    bt.innerHTML = ic(z === 'phone' ? 'wphone' : z === 'full' ? 'wfull' : 'wwin', 1.9) + '<span class="hx-wcar">' + ic('wcaret', 2.4) + '</span>';
    bt.setAttribute('aria-label', 'Window size: ' + SZ_NAME[z]); bt.title = 'Window size: ' + SZ_NAME[z];
    bt.setAttribute('aria-haspopup', 'menu'); bt.setAttribute('aria-expanded', szMenu && szMenu.btn === bt ? 'true' : 'false');
  }
  /* switch one window to a size (from the menu, or double-clicking the
     title bar); "chose" remembers it for that app */
  function winSize(me, z, chose, fresh) {
    me.beside = null; me.auto = false;
    withWin(me, function () {
      var wasFull = winEl.classList.contains('max');
      if (me.sz === 'win' && !wasFull) wsSave();
      me.sz = z === 'full' ? (me.sz || 'win') : z;
      if (z === 'full') winSetMax(true);
      else { winSetMax(false); winPlace(z === 'phone' ? winPhoneBox() : winFirstBox(winApp, fresh).b); }
      szBtn(); if (chose) wsSave(false, z, fresh);
    });
  }
  var szMenu = null;
  function szClose(focus) {
    var m = szMenu; if (!m) return; szMenu = null;
    if (m.el.parentNode) m.el.parentNode.removeChild(m.el);
    m.btn.setAttribute('aria-expanded', 'false');
    if (focus) try { m.btn.focus(); } catch (e) {}
  }
  function szOpen(me, bt) {
    if (szMenu) { var same = szMenu.btn === bt; szClose(); if (same) return; }
    var cur = me.el.classList.contains('max') ? 'full' : (me.sz === 'phone' ? 'phone' : 'win');
    var rows = [['phone', 'Narrow and tall, like on a phone'], ['win', 'The app\u2019s wider layout'], ['full', 'Fills the screen; the dock slides up']];
    var m = el('<div class="hx-wszm" role="menu" aria-label="Window size">' + rows.map(function (r) {
      var on = r[0] === cur;
      return '<button type="button" role="menuitemradio" aria-checked="' + on + '" data-wsz="' + r[0] + '"' + (on ? ' class="on"' : '') + '>' + ic(r[0] === 'phone' ? 'wphone' : r[0] === 'full' ? 'wfull' : 'wwin', 1.9) +
        '<span><b>' + SZ_NAME[r[0]] + '</b><small>' + r[1] + '</small></span>' + (on ? '<span class="hx-wck">' + ic('wcheck', 2.6) + '</span>' : '') + '</button>';
    }).join('') + '</div>');
    document.body.appendChild(m);
    var r = bt.getBoundingClientRect(), mw = m.offsetWidth;
    m.style.left = Math.round(Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw))) + 'px';
    m.style.top = Math.round(Math.min(r.bottom + 8, innerHeight - m.offsetHeight - 8)) + 'px';
    szMenu = { el: m, btn: bt, t: Date.now() };
    bt.setAttribute('aria-expanded', 'true');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wsz]'); if (!b) return;
      /* picked from the menu: that size's default, not a size set by hand */
      szClose(true); winSize(me, b.getAttribute('data-wsz'), true, true);
    });
    m.addEventListener('keydown', function (e) {
      var items = [].slice.call(m.querySelectorAll('[data-wsz]')), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    });
    var on = m.querySelector('.on') || m.querySelector('[data-wsz]'); try { on.focus({ preventScroll: true }); } catch (e) {}
  }
  document.addEventListener('pointerdown', function (e) { if (szMenu && !szMenu.el.contains(e.target) && !szMenu.btn.contains(e.target)) szClose(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && szMenu) { e.stopImmediatePropagation(); szClose(true); } }, true);
  window.addEventListener('blur', function () { if (szMenu && Date.now() - szMenu.t > 300) szClose(); });
  window.addEventListener('resize', function () { szClose(); });
  function winFirstBox(k, fresh, u) {
    var s = (fresh ? null : wsGet()[wsKey(k)]) || {}, f = WIN_FIRST[k] || [Math.min(1180, Math.round(innerWidth * 0.78)), Math.min(860, Math.round(innerHeight * 0.86))];
    /* Dec 13 (Toby): the Blog app's three columns need 1200 wide, so on a
       monitor and 15 and 16 inch laptops its window opens wide enough;
       a 13 inch laptop keeps two (Maximize gives three there) */
    /* (Dec 15, Toby: "den and blog are different in width ... should be
       a default size for window"): the Den and Photos open at the Blog's
       width too, so the three windows match */
    /* Dec 16 (Toby, on his Lenovo, about 1480 wide: the Blog opened with two
       columns): any screen with room for a 1200-wide window and a 60px
       margin each side opens it wide enough for three, not just 1600 and up */
    if (!WIN_FIRST[k] && SZ_FIT[k] === 'win' && innerWidth - 120 >= 1200) f = [Math.min(1320, innerWidth - 120), Math.min(900, Math.round(innerHeight * 0.86))];
    /* Dec 15 (Toby: "when I scroll at one post I want to see everything
       within the window"): the Blog window opens nearly as tall as the
       screen, so a whole post fits; a size he set by hand stays */
    /* (and Photos, Memories and the Den too, Dec 15, Toby: the four true
       apps open the same height; pop-ups keep their own sizes) */
    var tallBlog = !WIN_FIRST[k] && ({ memories: 1 }[k] === 1 || SZ_FIT[k] === 'win'); /* the windows all match */
    if (tallBlog) f = [f[0], Math.max(360, innerHeight - 32)];
    if (tallBlog && !s.u) { s = { x: s.x, max: s.max, sz: s.sz }; } /* only a size set by hand is kept */
    /* About, Now and Directory (Dec 13, Toby: "vertical and narrow ... but
       they can expand if they want to"; "directory, now, and about same
       window size"): one narrow, tall size for all three; Maximize or the
       edges make them bigger */
    /* Memories (Dec 15, Toby, mockup v342: "a bit wide book ... a good
       pocket book"): its Window is a journal's shape, as tall as the other
       windows and about two thirds as wide */
    if (k === 'memories' && !WIN_FIRST[k]) f = [Math.max(520, Math.min(innerWidth - 32, Math.round(f[1] * 0.67))), f[1]];
    /* Dec 16 (Toby, about a tall photo in the wide window: "it looks bigger";
       "default will be a customized phone size like memories"): a photo
       opened from the home screen's photo widget opens Photos about as wide
       as it is tall (up to 860), between the Memories book and the big
       window, so a tall photo fills it and a wide one still shows big
       ("unless a different size ... to make it look good for wide"); the size menu
       still gives Window or Full screen. Opening Photos from its icon is
       unchanged. */
    if (k === 'photos' && u && /#post=/.test(u) && !WIN_FIRST[k]) f = [Math.max(560, Math.min(innerWidth - 32, 860, Math.round(f[1]))), f[1]];
    /* Dec 19 (Toby): Directory opens as a Window, but keeps its narrower
       860 width, so a list of pages doesn't stretch across a monitor */
    if (WIN_NARROW[k] && (SZ_FIT[k] !== 'win' || k === 'directory')) f = [Math.min(860, innerWidth - 32), k === 'directory' ? Math.max(360, innerHeight - 32) : Math.min(940, Math.round(innerHeight * 0.86))];
    /* Dec 19 (Toby: "winter in focus and other community prompts should be
       windows not phone"): Community Prompts and the challenge pages
       (Winter in Focus, Blogvent, Blaugust, Knowember) opened from a link
       in another app, as a pop-up, open at the big window size too */
    var pgWin = k === 'page' && pageWin(u);
    if (pgWin && !WIN_FIRST[k]) { f = [innerWidth - 120 >= 1200 ? Math.min(1320, innerWidth - 120) : Math.min(1180, Math.round(innerWidth * 0.78)), Math.max(360, innerHeight - 32)]; s = {}; }
    var w = s.w || f[0], h = s.h || f[1];
    var b = { w: w, h: h, x: s.x != null ? s.x : Math.round((innerWidth - Math.min(w, innerWidth - 16)) / 2), y: s.y != null ? s.y : Math.max(12, Math.round((innerHeight - Math.min(h, innerHeight - 16)) / 2) - 8) };
    /* a spot saved when the browser was bigger: centered instead */
    if (!winFits(b)) winCenter(b);
    var z = pgWin ? (szRule() !== 'fit' ? szRule() : 'win') : szFor(k, wsGet()[wsKey(k)]);
    return { b: winClamp(b), max: z === 'full', sz: z };
  }
  function pageWin(u) { try { return /^\/(community-prompts|winter-in-focus|blogvent|blaugust|knowember)/.test(new URL(u, location.href).pathname); } catch (e) { return false; } }
  /* Several windows (Dec 13, Toby, mockup v1-multi-windows: "good. i like
     it"). Up to three windows can be open at once, each its own app; the
     one in front has the darker title bar. A click on a window behind
     brings it to the front (the first click only does that, like a Mac).
     The − button minimizes a window: it keeps running, tucked into the
     dock. The dock is the taskbar: a dot under an open app, apps that
     aren't in the dock join it after a thin line while they're open, and
     a tap on an open app's icon brings its window back. Opening a fourth
     closes the one used longest ago. Esc and the browser's Back close the
     window in front. Windows behind pause their snow and motion.
     How it works: the window functions above work on "the current window"
     (winEl, winFr, winApp...); each window keeps its own copy of those in
     its record (wins), and the current one is swapped in when needed. */
  var WIN_MAX = 3, wins = [], curW = null, winGone = 0;
  /* Dec 13 (Toby: "apps like Follow, Contact ... should not be treated like
     an app"; "yes and About too"): small pop-up windows. They don't count
     toward the three, have no − button and no dock dot, and always sit
     above the other windows while they're open */
  var WIN_PANEL = { follow: 1, contact: 1, about: 1, now: 1, directory: 1, colophon: 1, uses: 1, tinkering: 1, chipotle: 1, knowember: 1, longroad: 1, mb: 1, bonbon: 1, page: 1,
    /* Dec 15 (Toby: "den, memories, photo and blog are true apps, but rest
       are just pages"): the rest open as pop-ups too */
    archive: 1, reading: 1, calendar: 1, pulse: 1, blaugust: 1, blogvent: 1, winterinfocus: 1, surprise: 1 };
  /* (Word Nerd is a true app too, Dec 15, Toby: "word nerd is a true app. but stays phone as it is") */
  /* Dec 15 (Toby: "i open winter in focus tag in blog app ... but did not
     have a back to blog app"; "if it is app, of course keep it to three
     multi but all others are just like pop up ... for pages"): a page that
     leaves an app (a tag, a category, a post linked from another app) opens
     in one pop-up on top ("page"), so the app's window stays where it was.
     Close the pop-up and you're back. A link to another app opens that
     app's own window, as before */
  /* (Now and Directory too; then Under the Hood, Uses, the Tinkering Log,
     Chipotle, Knowember, and The Long Road Here at its bigger size; and his
     Micro.blog profile: "it is a profile", Dec 13, Toby) */
  var WIN_NARROW = { about: 1, now: 1, directory: 1, colophon: 1, uses: 1, tinkering: 1, chipotle: 1, knowember: 1, mb: 1 };
  function appOpen(k) { return wins.some(function (w) { return w.app === k && !w.panel; }); }
  /* Esc and Back close a pop-up first, then the window in front */
  /* Esc and Back close the window in front (Dec 15: pages no longer always sit on top) */
  function winToClose() { return winTopShown(); }
  function wSave() { if (!curW) return; curW.el = winEl; curW.fr = winFr; curW.app = winApp; curW.obs = winObs; curW.carry = winCarry; curW.ext = winExt; curW.loads = winLoads; }
  function wLoad(w) { curW = w; winEl = w ? w.el : null; winFr = w ? w.fr : null; winApp = w ? w.app : ''; winObs = w ? w.obs : null; winCarry = w ? w.carry : 0; winExt = w ? w.ext : false; winLoads = w ? w.loads : 0; }
  function withWin(w, fn) {
    if (!w) return;
    var prev = curW; wSave(); wLoad(w);
    try { return fn(); } finally { wSave(); if (prev && prev !== w && wins.indexOf(prev) >= 0) wLoad(prev); }
  }
  function winFor(k) { for (var i = 0; i < wins.length; i++) if (wins[i].app === k) return wins[i]; return null; }
  function winOf(src) { for (var i = 0; i < wins.length; i++) { try { if (wins[i].fr && wins[i].fr.contentWindow === src) return wins[i]; } catch (e) {} } return null; }
  function winsShown() { return wins.filter(function (w) { return !w.min; }); }
  /* the window in front: the shown one used last */
  function winTopShown() { var s = winsShown(); s.sort(function (a, b) { return b.t - a.t; }); return s[0] || null; }
  function winOrder() {
    /* Dec 15 (Toby: "any app open should be in the front"): whatever was
       opened or clicked last is on top, pages and apps alike (pages used
       to always sit above the apps) */
    var s = wins.slice().sort(function (a, b) { return a.t - b.t; }), top = winTopShown();
    s.forEach(function (w, i) {
      w.el.style.zIndex = 9600 + i;
      var front = w === top;
      w.el.classList.toggle('front', front);
      w.el.setAttribute('aria-current', front ? 'true' : 'false');
      winBg(w, !front);
    });
    if (winDim) winDim.classList.toggle('on', s.some(function (w) { return !w.min; }));
    de.classList.toggle('hx-winning', winsShown().length > 0);
    winDock(); dkCheck();
  }
  /* windows behind pause their snow and motion (not for other sites) */
  function winBg(w, bg) { try { var d = w.fr.contentDocument; if (d && d.documentElement) d.documentElement.classList.toggle('hutch-bgwin', !!bg); } catch (e) {} }
  function focusWin(w) {
    if (!w) return;
    w.t = Date.now(); if (w.min) { w.min = false; w.el.classList.add('on'); winFresh(w); }
    wSave(); wLoad(w); winOrder();
  }
  /* the opening animation plays once, not every time a window comes forward */
  function winFresh(w) { w.el.classList.add('fresh'); setTimeout(function () { w.el.classList.remove('fresh'); }, 260); }
  function minWin(w) {
    if (!w) return;
    withWin(w, function () { wsSave(); });
    w.min = true; w.el.classList.remove('on');
    var top = winTopShown(); if (top) { wSave(); wLoad(top); } winOrder();
  }
  /* the dock: a dot under each open app; apps that aren't in the dock join
     it after a thin line while they're open */
  function winDock() {
    var dock = document.querySelector('#hutch-home .hh-dock'); if (!dock) return;
    [].forEach.call(dock.querySelectorAll('.hx-wextra,.hx-dsep'), function (x) { x.parentNode.removeChild(x); });
    var pinned = {};
    [].forEach.call(dock.querySelectorAll('.hh-ic'), function (a) { var k = a.getAttribute('data-app') || extApp(a.href); if (!k) return; pinned[k] = 1; a.classList.toggle('hx-open', appOpen(k)); });
    var extra = wins.filter(function (w) { return !w.panel && !pinned[w.app] && APPS[w.app]; }).sort(function (a, b) { return a.born - b.born; });
    if (extra.length) {
      dock.appendChild(el('<span class="hx-dsep" aria-hidden="true"></span>'));
      extra.forEach(function (w) {
        var a = APPS[w.app];
        dock.appendChild(el('<a class="hh-ic hx-wextra hx-open" data-app="' + w.app + '" href="' + esc(a[2]) + '" aria-label="' + esc(a[0]) + ' (open)"><span class="hh-tile hx-full">' + art(w.app) + '</span><span>' + esc(ICON_NAME[w.app] || a[0]) + '</span></a>'));
      });
    }
    /* Dec 21 (Toby, mockups v380 and v381: "if i opened more than 3 or 4
       how can i minimize and maximize and also how can i close all at
       once?" ... "want to show taskbar what is opened"; "dock stays on the
       bottom", "search button would become a search icon with that
       menu"): while any window is open, Hutch Search shrinks to a round
       icon in the dock and an "N Open" button follows it. The button
       opens a list (upward) of the open windows, with Minimize all and
       Close all. Windows keep their full height. */
    var n = wins.length;
    de.classList.toggle('hx-haswin', n > 0);
    if (!n) { wlClose(); amClose(); return; }
    dock.appendChild(el('<span class="hx-dsep hx-wsep" aria-hidden="true"></span>'));
    dock.appendChild(el('<button type="button" class="hh-ic hx-wextra hx-wsrch" data-sheet="search" aria-label="Hutch Search" title="Hutch Search"><span class="hh-tile hx-full">' + ic('search', 2.2) + '</span><span>Search</span></button>'));
    dock.appendChild(el('<button type="button" class="hh-ic hx-wextra hx-wapps" aria-haspopup="true" aria-expanded="' + (amEl ? 'true' : 'false') + '" aria-label="Apps" title="Apps"><span class="hh-tile hx-full"><svg class="hx-ic" viewBox="0 0 24 24" aria-hidden="true">' + [6, 12, 18].map(function (y) { return [6, 12, 18].map(function (x) { return '<circle cx="' + x + '" cy="' + y + '" r="2.1" fill="currentColor" stroke="none"/>'; }).join(''); }).join('') + '</svg></span><span>Apps</span></button>'));
    dock.appendChild(el('<button type="button" class="hh-ic hx-wextra hx-wopen" aria-haspopup="true" aria-expanded="' + (wlEl ? 'true' : 'false') + '" aria-label="' + n + ' open window' + (n > 1 ? 's' : '') + '"><span class="hx-wob"><b>' + n + '</b>Open<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (wlEl ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6') + '"/></svg></span><span>Open windows</span></button>'));
    if (wlEl) wlFill();
  }
  /* the Open list */
  var wlEl = null, wlAt = null;
  function wlName(w) { var t = w.el && w.el.querySelector('.hx-wname'); return (t && t.textContent.trim()) || (APPS[w.app] ? APPS[w.app][0] : 'Window'); }
  function wlFill() {
    if (!wlEl) return;
    var top = winTopShown(), list = wins.slice().sort(function (a, b) { return a.born - b.born; });
    var tile = function (w) { var t = w.el && w.el.querySelector('.hx-wtile'); return t ? t.innerHTML : ''; };
    wlEl.innerHTML = '<p class="hx-wl-h">Open windows</p>' + list.map(function (w, i) {
      var st = w === top ? 'in front' : (w.min ? 'minimized' : '');
      return '<button type="button" class="hx-wl-r' + (w === top ? ' on' : '') + (w.min ? ' min' : '') + '" data-i="' + wins.indexOf(w) + '"><span class="hx-wl-t">' + tile(w) + '</span><span class="hx-wl-n">' + esc(wlName(w)) + '</span>' + (st ? '<small>' + st + '</small>' : '') + '</button>';
    }).join('') + '<span class="hx-wl-line" aria-hidden="true"></span><span class="hx-wl-acts"><button type="button" class="hx-wl-a" data-a="min"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19h14M8 11l4 4 4-4M12 4v11"/></svg>Minimize all</button><button type="button" class="hx-wl-a hx-wl-x" data-a="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>Close all</button></span>';
    wlPlace();
  }
  function wlPlace() {
    if (!wlEl) return;
    var b = (wlAt && document.body.contains(wlAt)) ? wlAt : document.querySelector('#hutch-home .hh-dock .hx-wopen'); if (!b) return;
    var r = b.getBoundingClientRect(), pr = wlEl.getBoundingClientRect();
    wlEl.style.left = Math.round(Math.max(10, Math.min(innerWidth - pr.width - 10, r.left + r.width / 2 - pr.width / 2))) + 'px';
    wlEl.style.top = Math.round(Math.max(10, r.top - 12 - pr.height)) + 'px';
  }
  function wlOpen(at) {
    amClose();
    wlAt = at || null;
    if (!wlEl) {
      wlEl = el('<div class="hx-wlist" role="menu" aria-label="Open windows"></div>');
      wlEl.addEventListener('click', function (e) {
        var r = e.target.closest('.hx-wl-r'), a = e.target.closest('.hx-wl-a');
        if (r) { var w = wins[+r.getAttribute('data-i')]; wlClose(); if (w) focusWin(w); dkLater(); return; }
        if (!a) return;
        var k = a.getAttribute('data-a'); wlClose();
        if (k === 'min') wins.slice().forEach(function (w) { if (!w.min) minWin(w); });
        else wins.slice().forEach(function (w) { closeW(w); });
        dkLater();
      });
      wlEl.addEventListener('pointerenter', function () { clearTimeout(dkT); });
      wlEl.addEventListener('pointerleave', function () { if (dkPop) dkLater(600); });
      document.body.appendChild(wlEl);
    }
    wlFill(); winDock();
    var f = wlEl.querySelector('.hx-wl-r'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function wlClose() {
    if (!wlEl) return;
    var x = wlEl; wlEl = null; wlAt = null; if (x.parentNode) x.parentNode.removeChild(x);
    [].forEach.call(document.querySelectorAll('.hx-wopen'), function (b) { b.setAttribute('aria-expanded', 'false'); var p = b.querySelector('path'); if (p) p.setAttribute('d', 'M6 9l6 6 6-6'); });
  }
  /* Dec 21 (Toby, mockup v383, then "it will still have to open dock to
     see it, so it already has apps in the dock" and "it has 10 apps on
     home screen ... should be shown in the app modal ... blaugust and
     blogvent and winter in focus can be taken out because it can be
     found in directory and blog app"): the Apps button, next to Search
     while windows are open. Its menu (upward) has the five apps, then
     the rest of the home screen's icons as Shortcuts (not what's in the
     dock), then Directory for every other page. Whatever is picked opens
     in front; the open windows stay open behind it. */
  /* (Toby: "i thought we would remove what is already on dock"): Blog
     and anything else in the dock is left out of the menu too */
  var AM_APPS = ['blog', 'den', KNOW ? 'knowember' : 'memories', 'photos', 'words'].filter(offDock),
    AM_SHORT = DKDEN.filter(function (k) { return AM_APPS.indexOf(k) < 0 && k !== 'directory'; });
  var amEl = null, amAt = null;
  function amOpen(at) {
    wlClose();
    amAt = at || null;
    var has = function (k) { return !!APPS[k]; };
    amEl = el('<div class="hx-amenu" role="menu" aria-label="Apps">' +
      '<p class="hx-am-h">Apps</p><div class="hx-am-g">' + AM_APPS.filter(has).map(function (k) { return appIcon(k); }).join('') + '</div>' +
      '<span class="hx-am-line" aria-hidden="true"></span><p class="hx-am-h">Shortcuts</p><div class="hx-am-g">' + AM_SHORT.filter(has).map(function (k) { return appIcon(k); }).join('') + '</div>' +
      (APPS.directory ? '<span class="hx-am-line" aria-hidden="true"></span><a class="hx-am-dir" href="' + APPS.directory[2] + '">' + tile('directory') + '<span><b>Directory</b><small>Every page on the site</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>' : '') + '</div>');
    amEl.addEventListener('pointerenter', function () { clearTimeout(dkT); });
    amEl.addEventListener('pointerleave', function () { if (dkPop) dkLater(600); });
    document.body.appendChild(amEl);
    var b = (amAt && document.body.contains(amAt)) ? amAt : document.querySelector('#hutch-home .hh-dock .hx-wapps');
    if (b) {
      var r = b.getBoundingClientRect(), pr = amEl.getBoundingClientRect();
      amEl.style.left = Math.round(Math.max(10, Math.min(innerWidth - pr.width - 10, r.left + r.width / 2 - pr.width / 2))) + 'px';
      amEl.style.top = Math.round(Math.max(10, r.top - 12 - pr.height)) + 'px';
    }
    [].forEach.call(document.querySelectorAll('.hx-wapps'), function (x) { x.setAttribute('aria-expanded', 'true'); });
    var f = amEl.querySelector('a'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function amClose() {
    if (!amEl) return;
    var x = amEl; amEl = null; amAt = null; if (x.parentNode) x.parentNode.removeChild(x);
    [].forEach.call(document.querySelectorAll('.hx-wapps'), function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  /* a pick in the menu: the menu closes right after the click has opened
     its window (the window-opening click handler runs first) */
  window.addEventListener('click', function (e) {
    if (amEl && amEl.contains(e.target) && e.target.closest('a[href]')) setTimeout(function () { amClose(); dkDown(true); }, 0);
  }, true);
  document.addEventListener('click', function (e) {
    var ab = e.target.closest && e.target.closest('.hx-wapps');
    if (ab && !ab.closest('.hx-dkpop')) { e.preventDefault(); if (amEl) amClose(); else amOpen(ab); return; }
    if (amEl && !amEl.contains(e.target) && !(e.target.closest && e.target.closest('.hx-dkpop'))) amClose();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && amEl) { e.stopImmediatePropagation(); amClose(); dkLater(); } }, true);
  window.addEventListener('resize', function () { amClose(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.hx-wopen');
    if (b && !b.closest('.hx-dkpop')) { e.preventDefault(); if (wlEl) wlClose(); else wlOpen(b); return; }
    if (wlEl && !wlEl.contains(e.target) && !(e.target.closest && e.target.closest('.hx-dkpop'))) wlClose();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wlEl) { e.stopImmediatePropagation(); var b = document.querySelector('#hutch-home .hh-dock .hx-wopen'); wlClose(); dkLater(); if (b && !dkPop) try { b.focus(); } catch (er) {} } }, true);
  window.addEventListener('resize', function () { wlClose(); });
  /* Dec 15 (Toby): the dock behind a window. Blog, Photos, Memories and
     the Den open nearly as tall as the screen (a whole timeline post
     fits), and a maximized window fills it, so either one covers the
     dock. Instead of shortening windows, the dock slides up over them:
     a small bar at the bottom edge shows it's there, and touching the
     bottom edge with the mouse brings it up; moving away lets it slide
     back down. The first time a window covers the dock, it comes up by
     itself for a moment with a note saying how (once per device). With
     no window over it, the dock stays where it always is. The dock that
     slides up is a copy laid over the windows (the real one sits on the
     home screen, under them); clicking an icon clicks the real one. */
  var dkRaf = 0, dkCov = false, dkPop = null, dkEdge = null, dkT = 0, dkTipT = 0;
  function dkOrig() { return document.querySelector('#hutch-home .hh-dock'); }
  function dkCheck() {
    if (dkRaf) return;
    dkRaf = requestAnimationFrame(function () {
      dkRaf = 0;
      var d = dkOrig(); if (!d) return;
      var r = d.getBoundingClientRect();
      var cov = r.height > 0 && r.width > 0 && wins.some(function (w) {
        if (w.min || !w.el.classList.contains('on')) return false;
        var q = w.el.getBoundingClientRect();
        return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
      });
      if (cov === dkCov) return;
      dkCov = cov; de.classList.toggle('hx-dkcov', cov);
      if (cov) {
        if (!dkEdge) {
          dkEdge = el('<div class="hx-dkedge" aria-hidden="true"><span class="hx-dkbar"></span></div>');
          dkEdge.addEventListener('pointerenter', function () { dkUp(); });
          dkEdge.addEventListener('pointerleave', function () { dkLater(); });
          dkEdge.addEventListener('click', function () { dkUp(); });
          document.body.appendChild(dkEdge);
        }
        if (!ls('hutch-dock-tip')) { clearTimeout(dkTipT); dkTipT = setTimeout(function () { if (dkCov && !ls('hutch-dock-tip')) { ls('hutch-dock-tip', '1'); dkUp(true); dkLater(2600); } }, 700); }
      } else { clearTimeout(dkTipT); dkDown(true); }
    });
  }
  function dkLater(ms) { clearTimeout(dkT); dkT = setTimeout(function () { dkDown(); }, ms || 350); }
  function dkUp(tip) {
    clearTimeout(dkT);
    if (dkPop || !dkCov) return;
    var d = dkOrig(); if (!d) return;
    var r = d.getBoundingClientRect(), c = d.cloneNode(true);
    /* the copy keeps the real dock's sizes and colors (its CSS is written
       for the home screen) */
    var A = [d].concat([].slice.call(d.querySelectorAll('*'))), B = [c].concat([].slice.call(c.querySelectorAll('*')));
    A.forEach(function (a, i) {
      var b = B[i]; if (!b) return;
      b.removeAttribute('id');
      if (a.parentNode && a.parentNode.classList && a.parentNode.classList.contains('hh-ic') && a === a.parentNode.lastElementChild && a.tagName === 'SPAN') return; /* the name label: styled below */
      var cs = getComputedStyle(a), svg = a.namespaceURI === 'http://www.w3.org/2000/svg';
      if (svg && a.ownerSVGElement) return;
      var props = svg ? ['width', 'height'] : ['width', 'height', 'margin', 'padding', 'gap', 'display', 'justify-content', 'align-items', 'border-radius', 'color', 'box-shadow', 'flex'];
      if (!svg && i > 0) props = props.concat(['background-color', 'background-image']);
      if (i === 0) props = props.filter(function (k) { return k !== 'margin'; });
      props.forEach(function (k) { b.style.setProperty(k, cs.getPropertyValue(k)); });
    });
    c.classList.add('hx-dkcopy');
    dkPop = el('<div class="hx-dkpop" role="toolbar" aria-label="Dock"></div>');
    if (tip) dkPop.appendChild(el('<span class="hx-dktip">Move your mouse to the bottom edge for the dock</span>'));
    dkPop.appendChild(c);
    dkPop.addEventListener('pointerenter', function () { clearTimeout(dkT); var t = dkPop && dkPop.querySelector('.hx-dktip'); if (t) t.parentNode.removeChild(t); });
    dkPop.addEventListener('pointerleave', function () { dkLater(); });
    document.body.appendChild(dkPop);
    /* centered on the screen, over the bar (Toby: "it should be
       centered"; the real dock sits left of center because the search
       pill shares its row), its bottom a little below the real dock's */
    var pr = dkPop.getBoundingClientRect();
    dkPop.style.left = Math.round(innerWidth / 2 - pr.width / 2) + 'px'; dkPop.style.top = Math.round(Math.min(innerHeight - 10, r.bottom + 8) - pr.height) + 'px';
    de.classList.add('hx-dkup');
    requestAnimationFrame(function () { if (dkPop) dkPop.classList.add('up'); });
  }
  function dkDown(now) {
    clearTimeout(dkT);
    var p = dkPop; if (!p) return;
    if (!now && ((wlEl && wlAt && p.contains(wlAt)) || (amEl && amAt && p.contains(amAt)))) return;
    if (wlEl && wlAt && p.contains(wlAt)) wlClose();
    if (amEl && amAt && p.contains(amAt)) amClose(); dkPop = null; de.classList.remove('hx-dkup');
    if (now) { if (p.parentNode) p.parentNode.removeChild(p); return; }
    p.classList.remove('up');
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 260);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dkPop) { e.stopImmediatePropagation(); dkDown(); } }, true);
  /* a click on the copy is a click on the real dock icon (caught first,
     before the home screen's own click handlers see the copy) */
  window.addEventListener('click', function (e) {
    if (!dkPop || !dkPop.contains(e.target)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var a = e.target.closest && e.target.closest('.hh-ic'), d = dkOrig();
    /* the Open button in the copy: its list opens over the copy, which
       stays up while the list is open */
    if (a && a.classList.contains('hx-wapps')) { if (amEl) amClose(); else amOpen(a); return; }
    if (a && a.classList.contains('hx-wopen')) { if (wlEl) wlClose(); else { wlOpen(a); a.setAttribute('aria-expanded', 'true'); var pa = a.querySelector('path'); if (pa) pa.setAttribute('d', 'M6 15l6-6 6 6'); } return; }
    var i = a ? [].indexOf.call(dkPop.querySelectorAll('.hh-ic'), a) : -1, o = d && i >= 0 ? d.querySelectorAll('.hh-ic')[i] : null;
    if (!o) return;
    wlClose(); amClose();
    dkDown(true);
    o.click();
  }, true);
  function winBuild() {
    if (!winDim) { winDim = el('<div class="hx-wdim" aria-hidden="true"></div>'); document.body.appendChild(winDim); }
    winEl = el('<div class="hx-win" role="dialog" aria-label="App window">' +
      '<div class="hx-wbar"><span class="hx-wtile hx-full"></span><span class="hx-wnames"><span class="hx-wname"></span><span class="hx-wsub"></span></span><span class="hx-wacts"></span>' +
      '<button type="button" class="hx-wbtn hx-wext" aria-label="Open in a new tab" title="Open in a new tab">' + ic('wopen', 2) + '</button>' +
      '<button type="button" class="hx-wbtn hx-wmin" aria-label="Minimize" title="Minimize (find it again under Open in the dock)">' + ic('wmin', 2.2) + '</button>' +
      '<button type="button" class="hx-wbtn hx-wre" aria-label="Refresh" title="Refresh">' + ic('wreload', 2) + '</button>' +
      '<button type="button" class="hx-wbtn hx-wmax"></button>' +
      '<button type="button" class="hx-wbtn hx-wx" aria-label="Close" title="Close (Esc)">' + ic('close', 2.2) + '</button></div>' +
      '<div class="hx-wbody"><iframe class="hx-wf" title="App"></iframe><div class="hx-wshield"></div></div>' +
      ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(function (d) { return '<span class="hx-wrz hx-wrz-' + d + '" data-d="' + d + '"></span>'; }).join('') + '</div>');
    document.body.appendChild(winEl);
    winFr = winEl.querySelector('.hx-wf');
    var me = { el: winEl, fr: winFr, app: '', obs: null, carry: 0, ext: false, loads: 0, t: Date.now(), born: Date.now(), min: false, url: '' };
    winSetMax(false);
    /* any press or focus on a window makes it the current one, first */
    me.el.addEventListener('pointerdown', function () { if (curW !== me || !me.el.classList.contains('front')) focusWin(me); }, true);
    /* (Dec 15, Toby: "when i click bonbon from word nerd it opens behind
       word nerd"): the click that opens a window can hand focus to the
       window it came from a moment later; that doesn't bring it back in
       front of the new one */
    me.el.addEventListener('focusin', function () { if (curW !== me && Date.now() - winOpenT > 800) focusWin(me); });
    me.el.querySelector('.hx-wx').addEventListener('click', function () { closeW(me); });
    me.el.querySelector('.hx-wmin').addEventListener('click', function () { minWin(me); });
    me.el.querySelector('.hx-wext').addEventListener('click', function () { var a = APPS[me.app], t = a && a[2] ? a[2] : me.url; if (t) window.open(t, '_blank', 'noopener'); });
    /* refresh only the page inside (the browser's own refresh reloads all of Hutch) */
    me.el.querySelector('.hx-wre').addEventListener('click', function () {
      var b = this; b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
      try { me.fr.contentWindow.location.reload(); } catch (e) { try { me.fr.src = me.fr.src; } catch (er) {} }
    });
    me.el.querySelector('.hx-wmax').addEventListener('click', function () { szOpen(me, this); });
    var bar = me.el.querySelector('.hx-wbar');
    /* double-click the title bar: Full screen, and back to the size before */
    bar.addEventListener('dblclick', function (e) { if (e.target.closest('button')) return; winSize(me, me.el.classList.contains('max') ? (me.sz || 'win') : 'full', true); });
    /* drag the title bar to move it; drag an edge or corner to resize */
    var drag = null;
    function start(e, mode) {
      if (e.button) return;
      if (mode === 'move' && (e.target.closest('button') || me.el.classList.contains('max'))) return;
      var r = me.el.getBoundingClientRect();
      drag = { mode: mode, px: e.clientX, py: e.clientY, x: r.left, y: r.top, w: r.width, h: r.height };
      me.el.classList.add('busy'); e.preventDefault();
      try { e.target.setPointerCapture(e.pointerId); } catch (er) {}
    }
    function move(e) {
      if (!drag) return;
      var dx = e.clientX - drag.px, dy = e.clientY - drag.py, b = { x: drag.x, y: drag.y, w: drag.w, h: drag.h }, d = drag.mode;
      if (d === 'move') { b.x += dx; b.y += dy; }
      else {
        var mw = Math.min(520, innerWidth - 16), mh = Math.min(360, innerHeight - 16);
        if (d.indexOf('e') >= 0) b.w = Math.max(mw, drag.w + dx);
        if (d.indexOf('s') >= 0) b.h = Math.max(mh, drag.h + dy);
        if (d.indexOf('w') >= 0) { b.w = Math.max(mw, drag.w - dx); b.x = drag.x + drag.w - b.w; }
        if (d.indexOf('n') >= 0) { b.h = Math.max(mh, drag.h - dy); b.y = drag.y + drag.h - b.h; }
      }
      withWin(me, function () { if (d === 'move') { b.x = Math.min(Math.max(b.x, 120 - b.w), innerWidth - 120); b.y = Math.min(Math.max(b.y, 0), innerHeight - 48); } winPlace(b); });
    }
    function end() {
      if (!drag) return; var sized = drag.mode !== 'move', r0 = me.el.getBoundingClientRect();
      /* moved or resized by hand: that spot is the reader's now (no going back on close) */
      if (Math.abs(r0.left - drag.x) > 2 || Math.abs(r0.top - drag.y) > 2 || Math.abs(r0.width - drag.w) > 2 || Math.abs(r0.height - drag.h) > 2) { me.beside = null; me.auto = false; }
      drag = null; me.el.classList.remove('busy'); withWin(me, function () { wsSave(sized); });
    }
    bar.addEventListener('pointerdown', function (e) { start(e, 'move'); });
    [].forEach.call(me.el.querySelectorAll('.hx-wrz'), function (h) { h.addEventListener('pointerdown', function (e) { start(e, h.getAttribute('data-d')); }); });
    me.el.addEventListener('pointermove', move); me.el.addEventListener('pointerup', end); me.el.addEventListener('pointercancel', end);
    return me;
  }
  /* the browser got smaller, or moved to another screen: a window that
     no longer fits is centered again (and shrunk if it has to be) */
  window.addEventListener('resize', function () {
    wins.forEach(function (w) {
      if (w.min || w.el.classList.contains('max')) return;
      withWin(w, function () { var r = winEl.getBoundingClientRect(), b = { x: r.left, y: r.top, w: r.width, h: r.height }; if (!winFits(b)) winPlace(w.sz === 'phone' ? winPhoneBox() : winClamp(winCenter(b))); });
    });
    dkCheck();
  });
  /* the title bar shows the app bar of the page inside: its icon, its name
     (and a post's title), and its buttons (More, Full screen...), which
     click the real ones */
  function winSync() {
    var me = curW;
    var d = null; try { d = winFr.contentDocument; } catch (e) {}
    var k = winApp; try { k = appForUrl(winFr.contentWindow.location.href); } catch (e) {}
    var bar = d && d.getElementById('hutch-bar'), a = appInfo(k) || APPS.blog;
    /* Readdown has no app bar of its own: its window says Readdown (Dec 15) */
    try { if (/^\/reader\//.test(winFr.contentWindow.location.pathname)) { a = ['Readdown', '#1E2D4A', '/reader/']; k = 'readdown'; } } catch (e) {}
    var tile = bar && bar.querySelector('.hb-tile'), nm = bar && bar.querySelector('.hb-name'), sub = bar && bar.querySelector('.hb-title');
    winEl.querySelector('.hx-wtile').innerHTML = tile ? tile.innerHTML : art(k);
    winEl.querySelector('.hx-wname').textContent = nm ? nm.textContent : a[0];
    var st = sub ? sub.textContent.trim() : ''; var se = winEl.querySelector('.hx-wsub'); se.textContent = st; se.hidden = !st;
    winEl.setAttribute('aria-label', (nm ? nm.textContent : a[0]) + ' window');
    /* Dec 15 (Toby: "i dont see go back to den anywhere"): while an app
       shows something inside it (a Den list or title: its bar has hb-sub),
       the title bar gets a Back arrow at its left that clicks the app's own
       Back, which closes that first */
    var wb = winEl.querySelector('.hx-wback'), inBack = bar && bar.classList.contains('hb-sub') && bar.querySelector('.hb-back');
    if (inBack && !wb) {
      wb = el('<button type="button" class="hx-wbtn hx-wback" aria-label="Back" title="Back">' + ic('back') + '</button>');
      wb.addEventListener('click', function () { var d2 = null; try { d2 = me.fr.contentDocument; } catch (er) {} var bb = d2 && d2.querySelector('#hutch-bar .hb-back'); if (bb) bb.click(); setTimeout(function () { withWin(me, winSync); }, 80); });
      winEl.querySelector('.hx-wbar').insertBefore(wb, winEl.querySelector('.hx-wtile'));
    } else if (!inBack && wb) wb.remove();
    var acts = winEl.querySelector('.hx-wacts'); acts.innerHTML = '';
    if (bar) [].forEach.call(bar.querySelectorAll('.hb-btn'), function (b) {
      if (b.classList.contains('hb-back') || b.classList.contains('hb-home')) return;
      /* Dec 13 (Toby: "the arrow up and down, what does that do?"): only
         the buttons the app shows at this size (with three columns the
         Blog app hides Full screen and More: Categories has its own column) */
      if (b.hidden || getComputedStyle(b).display === 'none') return;
      var p = el('<button type="button" class="hx-wbtn hx-wact"></button>');
      p.innerHTML = b.innerHTML;
      if (b.getAttribute('aria-label')) p.setAttribute('aria-label', b.getAttribute('aria-label'));
      if (b.title) p.title = b.title;
      p.addEventListener('click', function () { b.click(); setTimeout(function () { withWin(me, winSync); }, 60); });
      acts.appendChild(p);
    });
    if (winObs) winObs.disconnect();
    winObs = null;
    if (bar && window.MutationObserver) {
      var t0 = 0;
      winObs = new MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(function () { if (wins.indexOf(me) >= 0) withWin(me, winSync); }, 80); });
      winObs.observe(bar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-label', 'title'] });
      winObs.observe(d.documentElement, { attributes: true, attributeFilter: ['class'] }); /* the app's layout changes with the window's size */
    }
  }
  /* Dec 16 (Toby: clicking the photo on the home screen opened the Photos
     grid): the page a window shows now, not the one it opened with, since
     the page can move on inside (Photos drops #post= once it has opened
     that post), so the same photo clicked again opens it again */
  function winCur(w) {
    try { var l = w.fr.contentWindow.location; if (l.origin === location.origin) return l.pathname + l.search + l.hash; } catch (e) {}
    return w.url;
  }
  function sameUrl(a, b) {
    try {
      var x = new URL(a, location.href), y = new URL(b, location.href);
      x.searchParams.delete('win'); y.searchParams.delete('win');
      return x.href === y.href;
    } catch (e) { return a === b; }
  }
  /* a page into the current window: a fresh frame each time (changing a
     frame's page adds a step to the browser's back list, Nov 5; a frame
     created with its page doesn't) */
  function winLoad(u) {
    var me = curW;
    var f = document.createElement('iframe'); f.className = 'hx-wf'; f.title = appInfo(winApp) ? appInfo(winApp)[0] : 'App';
    f.src = winExt ? u : winUrl(u);
    var old = winEl.querySelector('.hx-wf'); old.parentNode.replaceChild(f, old); winFr = f; me.fr = f; me.url = u; winLoads = 0;
    /* a spinner until the page inside arrives, so it never sits blank (Dec 13) */
    winEl.classList.add('loading');
    /* our own pages show as soon as they're read, not after every picture
       and font has arrived (the frame's load waits for all of them) */
    var wEl = winEl, tries = 0, rd = setInterval(function () {
      var d = null; try { d = f.contentDocument; } catch (e) {}
      if (++tries > 300 || !d || (d.URL !== 'about:blank' && d.readyState !== 'loading' && d.body && d.body.children.length)) {
        if (d || tries > 300) wEl.classList.remove('loading');
        if (d && wins.indexOf(me) >= 0) winBg(me, !me.el.classList.contains('front'));
        clearInterval(rd);
      }
    }, 50);
    f.addEventListener('load', function () {
      if (wins.indexOf(me) < 0 || me.fr !== f) return;
      wEl.classList.remove('loading');
      withWin(me, function () {
        winLoads++;
        winSync(); if (winExt) return; /* another site: nothing inside to read, and Esc stays with Hutch */
        winBg(me, !me.el.classList.contains('front'));
        winFit(); setTimeout(function () { if (wins.indexOf(me) >= 0) withWin(me, winFit); }, 700);
        if (me.el.classList.contains('front')) { try { f.contentWindow.focus(); } catch (e) {} }
      });
    });
    winEl.querySelector('.hx-wtile').innerHTML = art(winApp);
    winEl.querySelector('.hx-wname').textContent = appInfo(winApp) ? appInfo(winApp)[0] : '';
    var se = winEl.querySelector('.hx-wsub'); se.textContent = ''; se.hidden = true;
    winEl.querySelector('.hx-wacts').innerHTML = '';
  }
  var winOpenT = 0;
  function openWin(u, xk, pg) {
    winOpenT = Date.now();
    xk = pg ? '' : (xk || extApp(u));
    var k = pg ? 'page' : (xk || appForUrl(u)), had = wins.length > 0, w = winFor(k);
    /* already open: to the front (back from the dock if minimized); a
       different page of it opens in the same window */
    if (w) {
      focusWin(w);
      if (!sameUrl(winCur(w), u)) withWin(w, function () { winCarry += winDepth(); winLoad(u); });
      return true;
    }
    /* a fourth window: the one used longest ago closes to make room */
    /* the app a post's window comes from (Dec 15): the window in front */
    var from = pg ? winTopShown() : null;
    /* (Dec 15, Toby: "i am fine with both phone"): Readdown is a reader, so
       it always opens at phone size, not at the size of the app it came from */
    try { if (pg && /^\/reader\//.test(new URL(u, location.href).pathname)) from = null; } catch (e) {}
    /* Dec 19 (Toby: "from winter in focus and says read post it opens in
       phone why it should be window"): a post opened from a pop-up that is
       at Window size (Winter in Focus, Blogvent, Directory...) opens on top
       of it at the same size; a phone-size pop-up still lets the post open
       at its own size */
    if (from && (from.min || from.app === 'blog' || (from.panel && (from.sz === 'phone' && !from.el.classList.contains('max'))))) from = null;
    var apps = wins.filter(function (o) { return !o.panel; });
    if (!WIN_PANEL[k] && apps.length >= WIN_MAX) { var lru = apps.sort(function (a, b) { return a.t - b.t; })[0]; closeW(lru, false, true); had = wins.length > 0; }
    /* closed in the last 10 minutes: it comes back as it was (Dec 16) */
    var pw = pg || xk ? null : winParked(k);
    if (pw) {
      parked.splice(parked.indexOf(pw), 1); clearTimeout(pw.parkTo);
      wSave(); wins.push(pw); wLoad(pw);
      pw.el.classList.remove('parked');
      if (!pw.el.classList.contains('max')) {
        var r0 = { x: parseFloat(pw.el.style.left) || 0, y: parseFloat(pw.el.style.top) || 0, w: parseFloat(pw.el.style.width) || 0, h: parseFloat(pw.el.style.height) || 0 };
        if (r0.w && r0.h) winPlace(pw.sz === 'phone' ? { x: Math.max(8, Math.min(r0.x, innerWidth - r0.w - 8)), y: Math.max(8, Math.min(r0.y, innerHeight - r0.h - 8)), w: r0.w, h: r0.h } : winClamp(r0));
      }
      if (!sameUrl(winCur(pw), u)) winLoad(u);
      winEl.classList.add('on'); winFresh(pw); pw.t = Date.now(); wSave(); winOrder();
      if (pw.fr && sameUrl(winCur(pw), u)) { winSync(); if (pw.el.classList.contains('front')) { try { pw.fr.contentWindow.focus(); } catch (e) {} } }
      winHist(had);
      return true;
    }
    wSave();
    w = winBuild(); wins.push(w); wLoad(w);
    winApp = k; winExt = !!xk; winCarry = 0; winEl.classList.toggle('ext', winExt);
    w.panel = !!WIN_PANEL[k]; winEl.classList.toggle('panel', w.panel);
    var fb = winFirstBox(k, false, u), b = fb.b;
    /* Dec 15 (Toby): a post opened from Photos (Read more) or from the Den
       or Word Nerd (Permalink) opens right on top of the app, at the same
       size and spot (maximized if the app is), so only one window shows
       at a time. Side by side was too much: two windows at once, and the
       reader didn't know where to look. Closing the post shows the app
       underneath, where the reader left it. Another Read more or
       Permalink switches the same post window to that post (the "if (w)"
       above). The Blog app is unchanged: its posts open in its own
       reading side. */
    var side = null, sideMax = false;
    if (from) {
      var fr0 = from.el.getBoundingClientRect();
      sideMax = from.el.classList.contains('max');
      side = sideMax ? winClamp(b) : { x: Math.round(fr0.left), y: Math.round(fr0.top), w: Math.round(fr0.width), h: Math.round(fr0.height) };
      if (!sideMax && from.sz !== 'phone') side = winClamp(side);
      w.sz = from.sz || 'win'; w.auto = true;
    }
    if (side) { winPlace(side); winSetMax(sideMax); }
    else {
    w.sz = fb.sz === 'full' ? 'win' : fb.sz;
    if (fb.sz === 'phone') b = winPhoneBox();
    /* a new window doesn't land exactly on top of another one */
    for (var n = 0; n < 6 && wins.some(function (o) { return o !== w && !o.min && Math.abs(parseFloat(o.el.style.left) - b.x) < 24 && Math.abs(parseFloat(o.el.style.top) - b.y) < 24; }); n++) { b.x += 36; b.y += 36; }
    if (w.sz === 'phone') { b.x = Math.min(b.x, innerWidth - b.w - 8); b.y = Math.min(b.y, innerHeight - b.h - 8); winPlace(b); }
    else { if (!winFits(b)) winCenter(b); winPlace(winClamp(b)); }
    winSetMax(fb.max);
    }
    winLoad(u);
    winEl.classList.add('on'); winFresh(w); w.t = Date.now(); wSave(); winOrder();
    winHist(had);
    return true;
  }
  function winHist(had) {
    if (!had) {
      /* opened from a sheet (All apps, Search): the sheet closes, and the
         windows take its step in the back list */
      if (openSheetEl) { closeSheet(true); try { history.replaceState({ hutchWin: 1 }, ''); } catch (e) {} }
      else { try { history.pushState({ hutchWin: 1 }, ''); } catch (e) {} }
    } else if (openSheetEl) closeSheet();
  }
  /* how many steps the page inside added to the browser's back list
     (a sheet, the photo viewer): they share the back list with this page */
  function winDepth() {
    if (winExt) return Math.max(0, winLoads - 1); /* each page opened inside another site is a step */
    try { return winFr.contentWindow.hutchDepth() || 0; } catch (e) { return 0; }
  }
  /* Dec 13 (Toby: "Contact in a window ... no scrolling, it should be
     shown fully"): Follow and Contact grow to fit what's inside, as far
     as the screen allows, unless they were resized by hand */
  function winFit() {
    if (!WIN_FIRST[winApp] || !winEl.classList.contains('on') || winEl.classList.contains('max') || (wsGet()[wsKey(winApp)] || {}).u) return;
    var d; try { d = winFr.contentDocument.documentElement; } catch (e) { return; }
    if (!d) return;
    var dh = d.scrollHeight - d.clientHeight, dw = d.scrollWidth - d.clientWidth;
    if (dh <= 1 && dw <= 1) return;
    var r = winEl.getBoundingClientRect(), b = winClamp({ x: r.left, y: r.top, w: r.width + Math.max(0, dw), h: r.height + Math.max(0, dh) + 2 });
    if (b.y + b.h > innerHeight - 8) b.y = Math.max(8, innerHeight - 8 - b.h);
    winPlace(b); wsSave();
  }
  /* Dec 16 (Toby: "i want to make sure that any apps do not load too
     often after first open"): a true app (Blog, Den, Photos, Memories,
     Word Nerd and the rest, not pages or other sites) that is closed stays
     ready, hidden, for 10 minutes. Open it again in that time and it comes
     back at once, where it was left, without loading again. The last 3
     closed apps are kept; older ones, and any after 10 minutes, are let go
     and open fresh. A kept app is paused like a window behind (its snow and
     motion stop), and anything playing in it stops. */
  var PARK_MS = 10 * 60 * 1000, PARK_MAX = 3, parked = [];
  function winParkable(w) { return !!(w && !w.panel && !w.ext && APPS[w.app] && w.fr); }
  function winPark(w) {
    w.el.classList.remove('on', 'front'); w.el.classList.add('parked'); w.min = false;
    winBg(w, true);
    try {
      var d = w.fr.contentDocument;
      [].forEach.call(d.querySelectorAll('video,audio'), function (m) { try { m.pause(); } catch (e) {} });
      [].forEach.call(d.querySelectorAll('iframe[src]'), function (f) { f.src = f.src; }); /* a video inside a post stops */
    } catch (e) {}
    w.parkT = Date.now(); w.carry = 0;
    parked.push(w);
    while (parked.length > PARK_MAX) winDrop(parked[0]);
    clearTimeout(w.parkTo); w.parkTo = setTimeout(function () { if (parked.indexOf(w) >= 0) winDrop(w); }, PARK_MS);
  }
  function winDrop(w) {
    var i = parked.indexOf(w); if (i >= 0) parked.splice(i, 1);
    clearTimeout(w.parkTo);
    if (w.obs) w.obs.disconnect();
    if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
  }
  function winParked(k) {
    for (var i = 0; i < parked.length; i++) if (parked[i].app === k) {
      var w = parked[i];
      if (Date.now() - w.parkT < PARK_MS) return w;
      winDrop(w); return null;
    }
    return null;
  }
  /* close one window. The last one to close takes the windows' step (and
     any steps their pages added) off the browser's back list */
  function closeW(w, viaPop, room) {
    if (!w || wins.indexOf(w) < 0) return;
    var depth = withWin(w, function () { wsSave(); return winCarry + winDepth(); }) || 0;
    var park = winParkable(w);
    if (w.obs && !park) w.obs.disconnect();
    if (park) winPark(w);
    else if (w.el.parentNode) w.el.parentNode.removeChild(w.el); /* its page stops too (snow, timers, video) */
    wins.splice(wins.indexOf(w), 1);
    if (curW === w) wLoad(null);
    var top = winTopShown(); if (top) wLoad(top);
    winOrder();
    if (wins.length) { winGone += depth; return; }
    var steps = 1 + winGone + depth; winGone = 0;
    if (!viaPop && !room && history.state && history.state.hutchWin) { try { history.go(-steps); } catch (e) {} }
  }
  function closeWin(viaPop) { closeW(winToClose() || curW, viaPop); }
  window.hutchWin = {
    open: openWin,
    close: function (src) { closeW((src && winOf(src)) || winToClose()); },
    carry: function (n, src) { var w = (src && winOf(src)) || curW; if (w) { if (w === curW) winCarry += n || 0; else w.carry += n || 0; } },
    focus: function (src) { var w = src && winOf(src); if (w) focusWin(w); },
    /* which window a page is in, and a page into the pop-up (Dec 15) */
    kind: function (src) { var w = src && winOf(src); return w ? { app: w.app, panel: !!w.panel } : null; },
    page: function (u) { return openWin(u, '', true); },
    /* another app, from a link inside a window (Dec 15, Toby: "if yes i
       guess it will open a new window as app") */
    app: function (u, src) {
      var k = appForUrl(u);
      openWin(u);
      /* pop-ups sit above app windows, so a true app opened from a link
         would land behind them: they close (the one the link was in too) */
      if (!WIN_PANEL[k]) wins.filter(function (w) { return w.panel; }).forEach(function (w) { closeW(w); });
    }
  };
  /* the browser's Back: the window in front closes; with others still
     open, Back is ready to close the next one */
  window.addEventListener('popstate', function () {
    if (!wins.length || (history.state && history.state.hutchWin)) return;
    var top = winToClose();
    if (top) closeW(top, true); else while (wins.length) closeW(wins[0], true);
    if (wins.length) { try { history.pushState({ hutchWin: 1 }, ''); } catch (e) {} }
  });
  /* Esc closes what is open inside the window in front first (a sheet
     opened with a title bar button), then that window */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || openSheetEl) return;
    var top = winToClose(); if (!top) return;
    try {
      var fd = top.fr.contentDocument, fw = top.fr.contentWindow;
      if (fd.querySelector('.hx-sheet.open') || fd.documentElement.classList.contains('hbl-viewing')) { fd.dispatchEvent(new fw.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fw.focus(); return; }
    } catch (er) {}
    closeW(top);
  });
  /* which clicks open a window: a link to a page of this site, on the home
     screen (its icons, dock, widgets, All apps, Hutch Search, Settings),
     with a mouse; not Home itself, the Classic switch, files or feeds */
  document.addEventListener('click', function (e) {
    /* Dec 16 (Toby: "it should be opposite"): on the photo widget, the
       photo opens that photo, and "Photos ›" in its corner opens the
       Photos app, like Den › and Word Nerd › on their cards */
    var pgo = isHome && !e.defaultPrevented && !e.button && e.target.closest && e.target.closest('.hh-photo .pgo');
    if (pgo) { e.preventDefault(); e.stopPropagation(); if (DESK.matches) openWin(APPS.photos[2] + '#all'); else location.href = APPS.photos[2]; return; } /* #all: the grid, even when the Photos window is showing a photo */
    if (!DESK.matches || !isHome || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    var t = e.target.closest('a[href]'); if (!t || t.hasAttribute('download') || t.closest('[data-sheet]') || t.closest('.hx-win')) return;
    var h; try { h = new URL(t.href, location.href); } catch (er) { return; }
    var xk = h.origin !== location.origin ? extApp(h.href) : '';
    if (xk) { e.preventDefault(); e.stopPropagation(); openWin(h.href, xk); return; }
    if (t.target) return;
    if (h.origin !== location.origin || /[?&]hutch=/.test(h.search) || /\.(xml|json|txt|jpe?g|png|gif|webp|pdf|mp4|zip)$/i.test(h.pathname)) return;
    if ((h.pathname === '/' || h.pathname === '/index.html') && !/[?&]app=/.test(h.search)) return;
    if (h.pathname === location.pathname && h.search === location.search && h.hash) return;
    e.preventDefault(); e.stopPropagation(); openWin(h.href);
  }, true);

  /* All apps */
  var drawer = null;
  function openDrawer() {
    if (!drawer) {
      /* Nov 3 (Toby): All apps lists only what isn't already on the home
         screen (dock + the four by the date). Photos and Word Nerd stay:
         on the home screen they are widgets, not icons. Searching still
         finds every app. The Tinkering Log lives in Settings. */
      /* phones and tablets have different apps on the home screen (Nov 8) */
      var onPh = DOCK.concat(QUAD), onTb = DOCK.concat(TQUAD, DOCK6 ? [DOCK6] : []),
        /* taller phones show the tablets' five by On This Day (Nov 25, mockup v220) */
        onPt = DOCK.concat(TQUAD);
      /* on desktop, the apps already by the date don't repeat here */
      var keys = Object.keys(APPS).filter(function (k) { return !NOHOME[k] || DRAWX[k]; }).sort(function (a, b) { return APPS[a][0].localeCompare(APPS[b][0]); });
      drawer = sheet('hutch-drawer',
        '<label class="hx-field"><span class="hs-ic">' + ic('search') + '</span><input type="search" placeholder="Search apps" aria-label="Search apps" autocomplete="off"></label>' +
        '<div class="hx-lab">All apps</div><div class="hx-scroll"><div class="hx-dgrid">' + keys.map(function (k) { return '<div data-k="' + k + '" data-n="' + APPS[k][0].toLowerCase() + '"' + (onPh.indexOf(k) > -1 ? ' data-ph' : '') + (onTb.indexOf(k) > -1 ? ' data-tb' : '') + (onPt.indexOf(k) > -1 ? ' data-pt' : '') + (DKAPPS.indexOf(k) > -1 ? ' data-dk' : '') + (DK10.indexOf(k) > -1 ? ' data-k10' : '') + (TQUAD.indexOf(k) > -1 ? ' data-k5' : '') + (DOCK.indexOf(k) > -1 || k === DOCK6 ? ' data-dd' : '') + (DKDEN.indexOf(k) > -1 ? ' data-kd' : '') + '>' + appIcon(k) + '</div>'; }).join('') + '</div></div>');
      var inp = drawer.querySelector('input');
      inp.addEventListener('input', function () {
        var q = inp.value.trim().toLowerCase();
        drawer.classList.toggle('q', !!q);
        drawer.querySelectorAll('[data-n]').forEach(function (d) { d.style.display = q && d.getAttribute('data-n').indexOf(q) < 0 ? 'none' : ''; });
        drawerCols();
      });
      window.addEventListener('resize', function () { if (drawer.classList.contains('open')) drawerCols(); });
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var first = [].filter.call(drawer.querySelectorAll('[data-n]'), function (d) { return d.style.display !== 'none'; })[0];
        if (first) first.querySelector('.hh-ic').click();
      });
    }
    openSheet(drawer);
    drawerCols();
  }
  /* one row when the apps fit across (Nov 3, Toby: the unfolded screen
     upright showed 6 + 1 on two rows); more apps wrap to more rows */
  function drawerCols() {
    var g = drawer && drawer.querySelector('.hx-dgrid'); if (!g) return;
    g.style.gridTemplateColumns = '';
    var base = getComputedStyle(g).gridTemplateColumns.split(' ').length,
      n = [].filter.call(g.children, function (d) { return getComputedStyle(d).display !== 'none'; }).length,
      fit = Math.floor(g.clientWidth / 76);
    if (n > base && n <= fit) g.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
  }

  /* Settings */
  var settings = null;
  /* the original theme's name in Settings: one place to change when it gets its new name */
  /* Dec 27, 2026 (Toby: "why not change it now, instead of saying classic?"): Copper Ridge, the regular blog */
  var ORIGINAL = 'Copper Ridge';
  var TESTED = (function () {
    var p = { phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>', fold: '<rect x="3" y="3.5" width="18" height="17" rx="2.2"/><path d="M12 3.5v17"/>',
      tab: '<rect x="4" y="2.5" width="16" height="19" rx="2.2"/><path d="M11 18.5h2"/>', lap: '<rect x="4" y="5" width="16" height="11" rx="1.6"/><path d="M2 19h20"/>',
      web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>' }, o = {};
    for (var k in p) o[k] = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p[k] + '</svg>';
    return o;
  })();
  var meTaps = 0, meLast = 0;
  function openSettings() {
    if (!settings) {
      var m = skyMode();
      var avatar = PAGE.avatar || 'https://tobygeeksout.micro.blog/uploads/2026/tobyavatartrans.png';
      settings = sheet('hutch-settings',
        '<div class="hx-scroll hx-set"><h2>Settings</h2>' +
        '<div class="hx-card"><h3>Sky</h3><p>Auto follows the sun where you are. Day and Night stay put. Works in Hutch and ' + esc(ORIGINAL) + ' alike.</p>' +
        '<div class="hx-seg" role="group" aria-label="Sky">' + [['sky', 'Auto'], ['day', 'Day'], ['night', 'Night']].map(function (o) {
          return '<button type="button" data-sky="' + o[0] + '"' + (m === o[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + o[1] + '</button>'; }).join('') + '</div></div>' +
        /* Post fonts (Nov 27, Toby): Look used to hide under Theme > Classic,
           but Hutch shows posts and pages with Classic's fonts too, so it
           gets its own card. Same setting as Classic's (tgo-look). */
        '<div class="hx-card"><h3>Post fonts</h3><p>For posts and pages, here and in ' + esc(ORIGINAL) + ': 70s headlines, or clean and modern.</p>' +
        '<div class="hx-seg" role="group" aria-label="Post fonts">' + [['70s', '70s'], ['modern', 'Modern']].map(function (o) {
          var on = (o[0] === 'modern') === (ls('tgo-look') === 'modern');
          return '<button type="button" data-look="' + o[0] + '"' + (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + o[1] + '</button>'; }).join('') + '</div>' +
        /* Dec 16 (Toby): a link to Under the Hood's "The look", which shows
           both Looks' fonts side by side */
        '<p class="hx-lk"><a href="' + esc(((APPS.colophon && APPS.colophon[2]) || '/colophon/') + '#the-look') + '">See what 70s and Modern look like in Under the Hood</a></p></div>' +
        /* Text size (Dec 15, Toby: "should it be saved in settings"): the Aa
           sizes, all in one place */
        tsCard() +
        /* Window size (Dec 15, Toby, mockup v340: "setting can set for
           universal set up"): computers only, where apps open in windows */
        (DESK.matches ? '<div class="hx-card hx-wszc"><h3>Window size</h3><p>How apps open on a computer. The size button on each window still switches it any time.</p>' +
          '<div class="hx-seg" role="group" aria-label="Window size">' + [['fit', 'Best fit', ''], ['phone', 'Phone', 'wphone'], ['win', 'Window', 'wwin'], ['full', 'Full screen', 'wfull']].map(function (o) {
            var on = szRule() === o[0];
            return '<button type="button" data-wszr="' + o[0] + '"' + (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + (o[2] ? ic(o[2], 1.9) : '') + o[1] + '</button>'; }).join('') + '</div>' +
          '<p class="hx-wszn">Best fit: Blog, the Den, Photos, the Archive, About, Surprise, The Pulse and Uses open as a window, and Memories as a pocket-size book; everything else opens at phone size.</p>' +
          /* Dec 15 (Toby: "how do i default it again"): forget every size
             and spot set by hand */
          '<p class="hx-wszn">Made a window bigger or smaller by dragging its edges? Reset puts every app back to its default size.</p>' +
          '<button type="button" class="hx-btn ghost hx-wsreset" data-wsreset>Reset window sizes</button></div>' : '') +
        /* Snow (Dec 2, Toby): while the Snow fall plugin is on. Same setting
           as Classic's Snow pill (tgo-snow, tgo-flakes.js) */
        (document.querySelector('script[src*="tgo-flakes"]') && !calm ? '<div class="hx-card"><h3>Snow</h3><p>Falling snow for the season. On posts and pages it stays up top, above the words. Works in Hutch and ' + esc(ORIGINAL) + ' alike.</p>' +
        '<div class="hx-seg" role="group" aria-label="Snow">' + [['on', 'On'], ['off', 'Off']].map(function (o) {
          var on = (o[0] === 'off') === (ls('tgo-snow') === 'off');
          return '<button type="button" data-snow="' + o[0] + '"' + (on ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + o[1] + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="hx-card hx-theme"><h3>Theme</h3><p>Hutch, or ' + esc(ORIGINAL) + ', the regular blog. You can come back to Hutch any time.</p>' +
        '<div class="hx-seg" role="group" aria-label="Theme"><button type="button" class="on" aria-pressed="true" data-theme-pick="hutch">Hutch</button><button type="button" aria-pressed="false" data-theme-pick="classic">' + esc(ORIGINAL) + '</button></div>' +
        '<div class="hx-classic" hidden><button type="button" class="hx-btn hx-go" data-classic>Switch to ' + esc(ORIGINAL) + '</button></div></div>' +
        /* Dec 14 (Toby: "logs is for me"): the Micro.blog logs link shows
           only in Toby's browsers. Five taps on "Hutch OS 0.9" at the
           bottom turns it on (or off) in that browser, like Android's
           developer options; visitors never see it */
        '<a class="hx-card hx-upd hx-me" href="https://micro.blog/account/logs" target="_blank" rel="noopener"' + (ls('hutch-me') ? '' : ' hidden') + '><span class="hh-tile hx-full hx-melog">' + ic('wopen', 2) + '</span><span><h3>Micro.blog logs</h3><p>Just for you: site builds and errors, in a new tab.</p></span></a>' +
        '<a class="hx-card hx-upd" href="/changelog/">' + tile('tinkering') + '<span><h3>What\'s new</h3><p>The Tinkering Log: every change to this theme, day by day.</p></span></a>' +
        '<div class="hx-card"><h3>Boot screen</h3><p>Shows once a day when the home screen opens on a phone or tablet.</p><button type="button" class="hx-btn ghost" data-replay>Show it again</button></div>' +
        /* Nov 15 (Toby, v151): the devices and browsers Hutch is checked on,
           (Dec 16, Toby: the computers by name, not "small and large")
           and a note for anyone using something else: their own screen size
           shows right here (it changes when they turn the device), to send
           with a Contact message */
        '<div class="hx-card hx-tested"><h3>Tested on</h3><p>Every change to Hutch is checked on these before it goes live.</p><ul>' +
        [['phone', 'Pixel phone', 'Held upright and sideways'], ['fold', 'Pixel Fold', 'Closed, and open upright or sideways'], ['tab', 'TCL tablet', 'Upright and sideways'], ['tab', 'iPad mini', 'Upright and sideways'], ['tab', 'iPad Pro 12.9″', 'Upright and sideways'], ['lap', 'Mac and Windows', '15″ MacBook Air, 16″ Lenovo laptop and a 27″ Samsung M8 monitor'], ['web', 'Brave / Chrome and Safari', 'Edge works like Brave and Chrome']].map(function (r) {
          return '<li><span class="ti">' + TESTED[r[0]] + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span></li>'; }).join('') +
        '</ul><div class="hx-tnote"><p>Using something not on this list, and something looks off? <a href="' + esc((APPS.contact && APPS.contact[2]) || '/contact/') + '">Contact me</a> with your screen size held upright and sideways. Yours right now:</p>' +
        '<p class="vp"><b data-vp></b> <span data-vpo></span></p><p class="hint">Turn your device and this number changes.</p></div></div>' +
        /* Dec 16 (Toby): 0.9, a release preview; 1.0 on January 30, 2027, the blog's Microblogiversary (moved from Jan 1, Toby, Dec 17) */
        '<div class="hx-card hx-about"><img src="' + esc(avatar) + '" alt=""><div><h3>Hutch OS 0.9</h3><p style="margin:0">Release preview · Dec 2026</p></div></div>' +
        '</div>');
      var vpShow = function () {
        var vb = settings.querySelector('[data-vp]'), vo = settings.querySelector('[data-vpo]'); if (!vb) return;
        vb.textContent = innerWidth + ' × ' + innerHeight; vo.textContent = !(window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'browser window' : innerWidth > innerHeight ? 'sideways' : 'upright';
      };
      vpShow(); window.addEventListener('resize', vpShow);
      tsCardSync(settings); window.addEventListener('hx-ts', function () { tsCardSync(settings); });
      settings.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sky]');
        if (b) { ls('tgo-sky', b.getAttribute('data-sky')); location.reload(); return; }
        if (e.target.closest('[data-replay]')) { ls('hutch-boot-day', null); if (homeEl) { closeSheet(); boot(true); } else location.href = '/'; return; }
        var pick = function (sel, b) { [].forEach.call(settings.querySelectorAll(sel), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); };
        var tp = e.target.closest('[data-theme-pick]');
        if (tp) { pick('[data-theme-pick]', tp); settings.querySelector('.hx-classic').hidden = tp.getAttribute('data-theme-pick') !== 'classic'; return; }
        var wr = e.target.closest('[data-wsreset]');
        if (wr) {
          ls(WS_KEY, null);
          wins.forEach(function (w) { w.auto = true; }); /* open windows don't save their sizes again on close */
          wr.textContent = 'Done: back to default sizes'; setTimeout(function () { wr.textContent = 'Reset window sizes'; }, 2500);
          return;
        }
        var wz = e.target.closest('[data-wszr]');
        if (wz) {
          var zv = wz.getAttribute('data-wszr'); ls(SZ_KEY, zv === 'fit' ? null : zv); pick('[data-wszr]', wz);
          /* a new rule wins over the sizes picked app by app */
          var wm = wsGet(); for (var wk in wm) { if (wm[wk]) { delete wm[wk].sz; delete wm[wk].max; } } ls(WS_KEY, JSON.stringify(wm));
          return;
        }
        var tz = e.target.closest('[data-tsk]');
        if (tz) { var tv = +tz.getAttribute('data-tsv'); ls(tz.getAttribute('data-tsk'), tv === 100 ? null : String(tv)); tsApply(); return; }
        var sn = e.target.closest('[data-snow]');
        if (sn) { var son = sn.getAttribute('data-snow') === 'on'; if (window.tgoSnow) window.tgoSnow.set(son); else ls('tgo-snow', son ? null : 'off'); pick('[data-snow]', sn); snowCaps(); return; }
        var lk = e.target.closest('[data-look]');
        if (lk) { var mod = lk.getAttribute('data-look') === 'modern'; ls('tgo-look', mod ? 'modern' : null); pick('[data-look]', lk); de.classList.toggle('fonts-70s', !mod); return; }
        if (e.target.closest('[data-classic]')) { location.href = classicURL(); }
        if (e.target.closest('.hx-about')) {
          var now = Date.now(); meTaps = (now - meLast < 1500) ? meTaps + 1 : 1; meLast = now;
          if (meTaps >= 5) {
            meTaps = 0; var on = !ls('hutch-me'); ls('hutch-me', on ? '1' : null);
            var mc = settings.querySelector('.hx-me'); if (mc) mc.hidden = !on;
            var ab = settings.querySelector('.hx-about p'); if (ab) { ab.textContent = on ? 'Your tools are on in this browser.' : 'Your tools are off in this browser.'; }
            if (on && mc) mc.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        }
      });
    }
    openSheet(settings);
  }

  /* Hutch Search */
  var search = null, FEED = null, feedLoading = null;
  function loadFeed() {
    if (FEED) return Promise.resolve(FEED);
    if (feedLoading) return feedLoading;
    feedLoading = fetch('/feed.json', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      FEED = (j.items || []).map(function (it) {
        var txt = String(it.content_html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
        var u = it.url || it.id || ''; try { u = new URL(u, location.origin).pathname; } catch (e) {}
        return { t: it.title || '', x: txt, u: u, d: it.date_published || '' };
      }).sort(function (a, b) { return a.d < b.d ? 1 : -1; });
      return FEED;
    }).catch(function () { feedLoading = null; return null; });
    return feedLoading;
  }
  function hi(s, terms) {
    var out = esc(s);
    terms.forEach(function (t) { if (t.length < 2) return; out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); });
    return out;
  }
  function snippet(x, term) {
    var i = x.toLowerCase().indexOf(term);
    if (i < 0) return x.slice(0, 140);
    var a = Math.max(0, i - 50);
    while (a > 0 && x[a - 1] !== ' ') a--;
    var b = Math.min(x.length, i + 110);
    while (b < x.length && x[b] !== ' ') b++;
    return (a > 0 ? '… ' : '') + x.slice(a, b) + (b < x.length ? ' …' : '');
  }
  function fmtDate(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); }
  function renderSearch(q) {
    var box = search.querySelector('.hx-results');
    q = q.trim();
    if (!q) {
      var rec = (IDX.recent || []).map(function (r) { return '<li><a href="' + esc(r.u) + '">' + tile('blog') + '<span><span class="hx-t">' + esc(r.t) + '</span></span><span class="hx-d">' + esc(r.d) + '</span></a></li>'; }).join('');
      var cats = (IDX.cats || []).slice(0, 12).map(function (c) { return '<a class="hx-chip" href="' + esc(c.u) + '">' + esc(c.n) + '</a>'; }).join('');
      box.innerHTML = (rec ? '<div class="hx-lab">Recent Geekouts</div><ul class="hx-res">' + rec + '</ul>' : '') +
        (cats ? '<div class="hx-lab">Browse categories</div><div class="hx-chip-row">' + cats + '</div>' : '') +
        '<p class="hx-note">Search finds apps, Word Nerd words, categories, and every post.</p>';
      return;
    }
    var ql = q.toLowerCase(), terms = ql.split(/\s+/).filter(Boolean), html = '';
    /* other words that find an app (Nov 8) */
    var ALSO = { den: ['watching', 'reading'], mb: ['microblog', 'profile'], follow: ['subscribe', 'newsletter'], longroad: ['the long road here', 'history', 'blogs'], knowember: ['get to know'], memories: ['on this day', 'journal', 'throwback'], directory: ['pages', 'slash', 'find your way', 'sitemap'], uses: ['geek gear', 'gear'] };
    var apps = Object.keys(APPS).filter(function (k) { return (k !== 'reading' && (APPS[k][3] || APPS[k][0]).toLowerCase().indexOf(ql) > -1) || (ALSO[k] || []).some(function (w) { return w.indexOf(ql) === 0; }); });
    if (apps.length) html += '<div class="hx-lab">Apps</div><ul class="hx-res">' + apps.map(function (k) {
      var a = APPS[k], inner = tile(k) + '<span><span class="hx-t">' + hi(a[0], terms) + '</span></span>';
      return '<li>' + (a[2] ? '<a data-app="' + k + '" href="' + a[2] + '"' + (/^https?:/.test(a[2]) ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>' : '<button type="button" data-sheet="' + k + '">' + inner + '</button>') + '</li>'; }).join('') + '</ul>';
    var words = (IDX.words || []).filter(function (w) { return w.w && w.w.toLowerCase().indexOf(ql) > -1; }).slice(0, 6);
    if (words.length) html += '<div class="hx-lab">Word Nerd Alert</div><ul class="hx-res">' + words.map(function (w) {
      return '<li><a href="' + esc(w.u) + '"><span class="hx-wdot">' + esc(w.w.charAt(0).toUpperCase()) + '</span><span><span class="hx-t">' + hi(w.w, terms) + '</span></span></a></li>'; }).join('') + '</ul>';
    var cats = (IDX.cats || []).filter(function (c) { return c.n.toLowerCase().indexOf(ql) > -1; }).slice(0, 6);
    if (cats.length) html += '<div class="hx-lab">Categories</div><ul class="hx-res">' + cats.map(function (c) {
      return '<li><a href="' + esc(c.u) + '"><span class="hh-tile" style="background:#8C6A4F">' + ic('tag') + '</span><span><span class="hx-t">' + hi(c.n, terms) + '</span><span class="hx-sn">' + c.c + ' post' + (c.c === 1 ? '' : 's') + '</span></span></a></li>'; }).join('') + '</ul>';
    html += '<div class="hx-lab">Posts</div><div class="hx-posts"><p class="hx-note">' + (FEED ? '' : 'Looking through every post…') + '</p></div>';
    box.innerHTML = html;
    loadFeed().then(function (feed) {
      if (search.querySelector('input').value.trim() !== q) return;
      var pbox = box.querySelector('.hx-posts');
      if (!pbox) return;
      if (!feed) { pbox.innerHTML = '<p class="hx-note">Posts could not load right now. <a href="/search/" style="color:#C4622D;font-weight:600">Try the Search page</a>.</p>'; return; }
      var hits = [];
      for (var i = 0; i < feed.length && hits.length < 40; i++) {
        var p = feed[i], tl = p.t.toLowerCase(), xl = p.x.toLowerCase(), ok = true, score = 0;
        for (var j = 0; j < terms.length; j++) {
          var inT = tl.indexOf(terms[j]) > -1, inX = xl.indexOf(terms[j]) > -1;
          if (!inT && !inX) { ok = false; break; }
          score += inT ? 3 : 1;
        }
        if (ok) hits.push([score, p]);
      }
      hits.sort(function (a, b) { return b[0] - a[0]; });
      if (!hits.length) { pbox.innerHTML = '<p class="hx-note">No posts match “' + esc(q) + '”.</p>'; return; }
      pbox.innerHTML = '<ul class="hx-res">' + hits.slice(0, 25).map(function (h) {
        var p = h[1], title = p.t || snippet(p.x, '').slice(0, 70);
        /* Nov 27 (Toby): an On This Day post opens on its Memories page */
        var pu = /^[^A-Za-z0-9]*On This Day\b/i.test(p.t || '') ? ((APPS.memories && APPS.memories[2]) || '/memories/') + '#post=' + encodeURIComponent(p.u) : p.u;
        return '<li><a href="' + esc(pu) + '"><span><span class="hx-t">' + hi(title, terms) + '</span><span class="hx-sn">' + hi(snippet(p.x, terms[0]), terms) + '</span></span><span class="hx-d">' + esc(fmtDate(p.d)) + '</span></a></li>';
      }).join('') + '</ul>';
    });
  }
  function openSearch() {
    if (!search) {
      search = sheet('hutch-search',
        '<label class="hx-field"><span class="hs-ic">' + ic('search') + '</span><input type="search" placeholder="Hutch Search" aria-label="Hutch Search" autocomplete="off" enterkeyhint="search"><button type="button" class="hx-x" aria-label="Clear">' + ic('close') + '</button></label>' +
        '<div class="hx-scroll"><div class="hx-results"></div></div>');
      var inp = search.querySelector('input'), t;
      inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { renderSearch(inp.value); }, 140); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { inp.blur(); } });
      search.querySelector('.hx-x').addEventListener('click', function () { inp.value = ''; renderSearch(''); inp.focus(); });
      renderSearch('');
    }
    openSheet(search, 'input');
  }

  /* anything with data-sheet opens its sheet */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sheet]');
    if (!b) return;
    e.preventDefault();
    var k = b.getAttribute('data-sheet');
    if (k === 'settings') openSettings(); else if (k === 'search') openSearch(); else if (k === 'apps') openDrawer();
  });

  /* ---------- home screen ---------- */
  var homeEl = null;
  var isHome = de.classList.contains('hutch-hs');
  function ordinal(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  /* Nov 26 (Toby): US holidays say their own hello all day in place of
     Good morning / afternoon / evening / night. Nothing religious, so the
     end of December is "Happy Holidays". Holidays that move (Thanksgiving,
     Memorial Day...) are worked out from the calendar each year. */
  function holiday(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate(), wd = d.getDay();
    var nth = Math.ceil(day / 7), last = day + 7 > new Date(d.getFullYear(), m, 0).getDate();
    if (m === 1 && day === 1) return 'Happy New Year';
    if (m === 1 && wd === 1 && nth === 3) return 'Happy MLK Day';
    if (m === 2 && day === 14) return 'Happy Valentine\u2019s Day';
    if (m === 2 && wd === 1 && nth === 3) return 'Happy Presidents\u2019 Day';
    if (m === 5 && wd === 1 && last) return 'Remembering on Memorial Day';
    if (m === 6 && day === 19) return 'Happy Juneteenth';
    if (m === 7 && day === 4) return 'Happy Fourth of July';
    if (m === 9 && wd === 1 && nth === 1) return 'Happy Labor Day';
    if (m === 10 && day === 31) return 'Happy Halloween';
    if (m === 11 && day === 11) return 'Thank you, veterans';
    if (m === 11 && wd === 4 && nth === 4) return 'Happy Thanksgiving';
    if (m === 12 && day >= 24 && day <= 26) return 'Happy Holidays';
    if (m === 12 && day === 31) return 'Happy New Year\u2019s Eve';
    return '';
  }
  /* a little picture before the holiday hello (Nov 26, Toby: "fun
     artwork"); drawn, not emoji, so it looks the same on every device */
  var HOLART = {
    'New Year': 'fw', 'New Year\u2019s Eve': 'fw', 'Fourth of July': 'fw4', 'Valentine': 'heart', 'Halloween': 'pumpkin',
    'Thanksgiving': 'leaf', 'Holidays': 'snow', 'Memorial': 'flag', 'veterans': 'flag', 'Presidents': 'flag',
    'Juneteenth': 'star', 'MLK': 'star', 'Labor': 'hammer'
  };
  var ARTS = {
    fw: '<g stroke-linecap="round" stroke-width="2.2"><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" stroke="#E8A317"/><path d="M5.3 5.3l3.4 3.4M15.3 15.3l3.4 3.4M5.3 18.7l3.4-3.4M15.3 8.7l3.4-3.4" stroke="#D2477A"/></g><circle cx="12" cy="12" r="2" fill="#7B5CD6"/>',
    fw4: '<g stroke-linecap="round" stroke-width="2.2"><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" stroke="#C8323C"/><path d="M5.3 5.3l3.4 3.4M15.3 15.3l3.4 3.4M5.3 18.7l3.4-3.4M15.3 8.7l3.4-3.4" stroke="#2E5BB8"/></g><circle cx="12" cy="12" r="2" fill="#C8323C"/>',
    heart: '<path d="M12 21s-8.5-5.4-8.5-11.3A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.7C20.5 15.6 12 21 12 21z" fill="#E0457B"/><path d="M7.2 8.6a2.2 2.2 0 0 1 2.3-1.3" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".7"/>',
    pumpkin: '<ellipse cx="12" cy="14.5" rx="9.5" ry="7" fill="#F28C28"/><path d="M12 8v13.4M7.8 8.6c-1.8 3.2-1.8 8.6 0 11.8M16.2 8.6c1.8 3.2 1.8 8.6 0 11.8" stroke="#D0680C" stroke-width="1.3" fill="none"/><path d="M11.6 8.2c-.2-2.3.6-4 2.8-4.8" stroke="#4E7A2F" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    /* Thanksgiving: a turkey (Nov 26, Toby) */
    leaf: '<g>' + [['-64', '#B83A2A'], ['-32', '#E07B24'], ['0', '#F2B233'], ['32', '#E07B24'], ['64', '#B83A2A']].map(function (f) { return '<ellipse cx="12" cy="7.2" rx="2.7" ry="6" fill="' + f[1] + '" transform="rotate(' + f[0] + ' 12 13.5)"/>'; }).join('') + '</g>' +
      '<path d="M10.4 20.3v1.6M13.6 20.3v1.6" stroke="#E0A030" stroke-width="1.3" stroke-linecap="round"/><circle cx="12" cy="15.6" r="5.2" fill="#8B5A2B"/><circle cx="12" cy="10.6" r="2.7" fill="#A86B34"/>' +
      '<circle cx="11.1" cy="10.1" r=".55" fill="#1F2433"/><circle cx="12.9" cy="10.1" r=".55" fill="#1F2433"/><path d="M11.2 11.4h1.6L12 12.7z" fill="#F2B233"/><path d="M12.7 11.8c.8.5.8 1.6.1 2.1" stroke="#D63A3A" stroke-width="1.1" fill="none" stroke-linecap="round"/>',
    snow: '<g stroke="#3C8DD0" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/></g>',
    flag: '<path d="M4 3v18.5" stroke="#6B5544" stroke-width="1.8" stroke-linecap="round"/><rect x="4.9" y="4" width="15.6" height="10.5" rx=".6" fill="#fff" stroke="#D5DBE5" stroke-width=".8"/><path d="M4.9 5.6h15.6M4.9 8.6h15.6M4.9 11.6h15.6" stroke="#C8323C" stroke-width="1.4"/><rect x="4.9" y="4" width="6.8" height="5.6" fill="#2E4A8B"/>',
    star: '<path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 16.5l-5.5 3 1.2-6.1L3.2 9.2l6.1-.8z" fill="#E8A317" stroke="#C07A0B" stroke-width=".8"/>',
    hammer: '<path d="M5 20.5l8.5-8.5" stroke="#9A6634" stroke-width="2.8" stroke-linecap="round"/><path d="M10.6 6.8l3.3-3.3 6.6 6.6-2.4 2.4-2.6-1-3.6-3.6z" fill="#6B7A8F"/>'
  };
  function holidayArt(hd) {
    for (var k in HOLART) if (hd.indexOf(k) >= 0) return '<span class="hh-hol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">' + ARTS[HOLART[k]] + '</svg></span>';
    return '';
  }
  function greeting() {
    var hd = holiday();
    if (hd) return hd + (/veterans$/.test(hd) ? '.' : '!');
    var h = Math.floor(clockMins() / 60);
    return h >= 5 && h < 12 ? 'Good morning.' : h >= 12 && h < 17 ? 'Good afternoon.' : h >= 17 && h < 21 ? 'Good evening.' : 'Good night.';
  }
  function postsThisWeek() {
    var now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    var key = start.getFullYear() + '-' + ('0' + (start.getMonth() + 1)).slice(-2) + '-' + ('0' + start.getDate()).slice(-2);
    var n = (HOME.dates || []).filter(function (d) { return d >= key; }).length;
    if (n) return n + (n === 1 ? ' post' : ' posts') + ' this week';
    var r = HOME.recent && HOME.recent[0];
    return r ? 'Latest post ' + r.d : 'Welcome to Hutch';
  }
  /* ---------- big desktop widgets (Nov 3, Toby; mockup v52) ----------
     On a big screen (1400 x 820 or more): From the archive (two older
     posts, Shuffle for two more), Currently (watching + reading, from the
     Den data), Top categories, and a Latest photos strip across the
     bottom. The strip holds the photos there, so the big photo widget
     steps aside for Currently; if the strip can't fit above the dock,
     the strip and Currently hide and the big photo comes back (fit()).
     Phones, the Fold and laptops never show these. */
  function agoText(iso) {
    var d = new Date(iso + 'T12:00:00'), now = new Date(), m = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
    if (m < 1) return 'this month'; if (m < 12) return m + (m === 1 ? ' month ago' : ' months ago');
    var y = Math.floor(m / 12); return y + (y === 1 ? ' year ago' : ' years ago');
  }
  var ARCH = (HOME && HOME.arch) || [], archAt = 0, archOrder = null;
  /* Nov 24 (Toby: iPad Safari reloaded the home page, "a problem
     occurred"): photos came in at full size (1800 x 2400) to show 122 x 85,
     about 130 MB once decoded, more than iPad Safari allows a tab. Micro.blog's
     resizer gives a copy about the size shown (twice that, for sharp screens). */
  function hsz(u, w) { return /cdn\.uploads\.micro\.blog/.test(u || '') ? 'https://cdn.micro.blog/photos/' + w + 'x/' + encodeURIComponent(u) : u; }
  /* Nov 24 (Toby): the home Word Nerd card says what else is inside, with the
     Blog card's pills (Example, Roots, Cousins…, ASL sign with its hand);
     wordFitIn() shows them only where they fit, one row, "+N" for the rest */
  function wInside(w) {
    var t = (HOME.tl || []).filter(function (x) { return x.wn && x.u === w.u; })[0], n = t && t.wn;
    if (!n) return '';
    var L = (n.more ? ['More meanings'] : []).concat(n.in || []);
    if (!L.length && !n.na && !n.sp) return '';
    var hand = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10V5.5a1.5 1.5 0 0 1 3 0V13c0 4-2.5 7-6 7-2.7 0-4.2-1.4-5.5-3.6L3.8 13.6a1.5 1.5 0 0 1 2.5-1.6L8 14"/></svg>';
    return '<div class="hh-win"><span class="lbl">Also inside</span><span class="ch">' +
      /* the full word's order (Nov 24, Toby); the ASL pill never folds into "+N" */
      L.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') +
      (n.na ? '<span class="hi">' + hand + (n.na > 1 ? n.na + ' ASL signs' : 'ASL sign') + '</span>' : '') + (n.sp ? '<span>Spotted in</span>' : '') +
      '<span class="pl" hidden></span></span></div>' +
      /* phones (Nov 25, Toby): no room for every pill, but the card still
         says there's more inside: the ASL pill and "+N more" */
      ((L.length + (n.sp ? 1 : 0)) || n.na ? '<div class="hh-wph">' + (n.na ? '<span class="hi">' + hand + 'ASL</span>' : '') +
        ((L.length + (n.sp ? 1 : 0)) ? '<span>+' + (L.length + (n.sp ? 1 : 0)) + ' more</span>' : '') + '</div>' : '');
  }
  /* On This Day (Nov 25, Toby, mockup v219): the newest On This Day post as
     a journal page: the photo as a tilted print, "3 years ago today", the
     title, the place and its first lines. Tapping it opens the post (the
     On This Day app comes next). */
  /* Dec 12 (Toby): the big On This Day card shows its print in the photo's
     own shape (3:4 to 16:9), like the Memories app; hutch.css reads --ar */
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG' || !t.naturalWidth || !t.parentNode || !t.parentNode.classList || !t.parentNode.classList.contains('pr') || !t.closest('.hh-otd')) return;
    t.style.setProperty('--ar', (Math.round(Math.max(0.75, Math.min(16 / 9, t.naturalWidth / t.naturalHeight)) * 1000) / 1000) + '');
  }, true);
  /* Dec 12 (Toby): a YouTube video's wide picture (hq720.jpg, from
     partials/yt-pics.html) that the video doesn't have falls back to the
     picture every video has */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && /i\.ytimg\.com\/vi\/[^/]+\/(hq720|oardefault)\.jpg/.test(t.src)) t.src = t.src.replace(/(hq720|oardefault)\.jpg/, 'hqdefault.jpg');
  }, true);
  /* Dec 27, 2026 (Toby): the "3 new micros this week" line (Dec 15) is
     gone. Micros are rows in Recent Geekouts now, like on Classic, so
     there was nothing left for it to point out. */
  function otdCard() {
    var o = HOME.otd; if (!o || !o.u) return '';
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    /* Dec 5 (Toby, mockup A): a day with no On This Day post says so, like
       the Memories app, and the card shows his latest memory labeled as
       such: "No memory for today yet", then "Latest memory: Dec 5, 6 years
       ago" (", 6 years ago" steps aside where the card is narrow). Its
       first lines ("Took it 6 years ago today ...") stay out, since
       they'd no longer be true. */
    var isToday = o.iso === today, yrs = o.y ? o.y + (o.y === 1 ? ' year ago' : ' years ago') : '';
    var ago = isToday ? (yrs ? yrs + ' today' : 'Today') : 'No memory for today yet', late = isToday ? '' : 'Latest memory: ' + String(o.d || '').replace(/ /g, '\u00a0'); /* Dec 12: the date never splits across two lines */
    var pin = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
    /* Nov 25 (Toby): the label at the top beside the photo, with "Memories ›" at the right like the other widgets */
    /* opens this memory in the Memories app (Nov 25, Toby); Back comes home */
    return '<a class="hh-otd" href="' + esc((APPS.memories[2] || '/memories/') + '#post=' + encodeURIComponent(o.u)) + '" aria-label="On This Day: ' + (isToday ? '' : 'no memory for today yet. Latest memory, ' + esc(o.d) + ': ') + esc(o.t) + ', open in Memories">' +
      (o.img ? '<span class="pr"><img src="' + esc(hsz(o.img, 400)) + '" alt="" decoding="async"></span>' : '') +
      '<span class="tx"><span class="hh-wtag">On This Day<span class="wsee"><span class="wl">Memories </span>›</span></span><span class="ago' + (isToday ? '' : ' none') + '">' + esc(ago) + '</span>' + (late ? '<span class="nl">' + esc(late) + (yrs ? '<span class="ny">, ' + esc(yrs) + '</span>' : '') + '</span>' : '') + '<b>' + esc(o.t) + '</b>' +
      (o.ln ? '<span class="pl">' + pin + '<span>' + esc(o.ln) + '</span></span>' : '') +
      (o.x && isToday ? '<span class="ex">' + esc(o.x) + '</span>' : '') + '</span></a>';
  }
  function archPick(n) {
    if (!archOrder) { archOrder = ARCH.map(function (x, i) { return i; }); for (var i = archOrder.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = archOrder[i]; archOrder[i] = archOrder[j]; archOrder[j] = t; } }
    var out = []; for (var k = 0; k < n && ARCH.length; k++) { out.push(ARCH[archOrder[archAt % archOrder.length]]); archAt++; }
    return out;
  }
  function archRows(n) {
    return archPick(n).map(function (x) {
      /* a micro (Nov 9): its own words where the title goes, then the date */
      if (x.mi) return '<a class="hh-arow mi" href="' + esc(x.u) + '">' + (x.img ? '<img src="' + esc(hsz(x.img, 200)) + '" alt="" loading="lazy" decoding="async">' : '') +
        '<span class="tx"><b>' + esc(x.x) + '</b><small>' + esc(x.m) + ' · ' + esc(agoText(x.iso)) + '</small></span></a>';
      return '<a class="hh-arow" href="' + esc(x.u) + '">' + (x.img ? '<img src="' + esc(hsz(x.img, 200)) + '" alt="" loading="lazy" decoding="async">' : '') +
        '<span class="tx"><b>' + esc(x.t) + '</b><small>' + esc(x.m) + ' · ' + esc(agoText(x.iso)) + '</small>' + (x.x ? '<em>' + esc(x.x) + '</em>' : '') + '</span></a>';
    }).join('');
  }
  /* From the archive shows as many posts as fit its card (Nov 3, Toby:
     "there's room for a third"), like Recent posts */
  function archFit() {
    var l = homeEl && homeEl.querySelector('.hh-alist'); if (!l || !l.offsetParent) return;
    var rows = [].slice.call(l.children), lb = l.getBoundingClientRect().bottom;
    function lay() {
      rows.forEach(function (r) { r.classList.remove('off'); });
      var n = 0;
      rows.forEach(function (r, i) { if (i > 0 && (n < i || r.getBoundingClientRect().bottom > lb + 1)) r.classList.add('off'); else n++; });
      return n;
    }
    /* a smaller picture and a one-line note, when that makes room for one more */
    l.classList.remove('tight', 't2', 't3');
    rows.forEach(function (r) { r.classList.remove('ex', 'm2'); });
    var roomy = lay(), want = Math.min(3, rows.length);
    l.classList.add('tight');
    if (lay() <= roomy) { l.classList.remove('tight'); lay(); }
    /* Nov 24 (Toby: "keep it three, consistent"): still fewer than three
       (long titles)? Step down until three fit: t2 (smaller picture, no
       note, titles up to 2 lines), then t3 (titles on one line) */
    if (Math.max(roomy, lay()) < want) {
      l.classList.add('tight');
      ['t2', 't3'].some(function (c) { l.classList.add(c); return lay() >= want; });
      /* then whatever room is left goes back, top down (Nov 24, Toby: a
         titled post's excerpt line, a micro's second line), as long as all
         three still fit */
      rows.slice(0, want).forEach(function (r) {
        var c = r.classList.contains('mi') ? (l.classList.contains('t3') ? 'm2' : '') : (r.querySelector('em') ? 'ex' : '');
        /* (Nov 24 fix: lay out again after taking it back, or the row that
           didn't fit stayed hidden and only two showed) */
        if (!c) return; r.classList.add(c); if (lay() < want) { r.classList.remove(c); lay(); }
      });
    }
  }
  /* ---------- Currently: skip shows he has finished (Nov 3) ----------
     Toby: American Horror Story showed as Watching after he finished it.
     The Watching page counts a Trakt rating made on or after a Now
     Watching post as "finished" (shortcodes/watching.html, ratedSince).
     The home screen does the same: his Trakt ratings, saved here 30
     minutes, drop finished shows and the next one in Den's list shows. */
  var TRAKT_KEY = 'hutch-trakt-rated', TRAKT_ID = '23c84564f461db4829e7142a226cf1b00b1b1f8a87afb1601b081221f74f29cc';
  function tnorm(t) { try { return String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); } catch (e) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); } }
  /* the newer of this screen's Trakt check and the Watching page's own
     (tgo_watching_v5_..., already filtered by its rules), so the two match */
  var DEN_KEY = 'tgo_watching_v5_technogeek75_90', TRAKT_TTL = 10 * 60 * 1000;
  function traktRated() {
    var a = null, b = null;
    try { a = JSON.parse(localStorage.getItem(TRAKT_KEY) || 'null'); } catch (e) {}
    try { b = JSON.parse(localStorage.getItem(DEN_KEY) || 'null'); } catch (e) {}
    if (a && !a.rated) a = null; if (b && !(b.rated && b.list)) b = null;
    return a && b ? (b.t > a.t ? b : a) : a || b;
  }
  /* Currently, Watching: the newest of his Now Watching posts and his
     Trakt watch history (Nov 3, Toby: "The Final Problem" is what he
     watched last, but it only lives on Trakt), the same lists the
     Watching page merges. A show rated on Trakt since is finished. */
  var MN3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function nowWatch(c, N) {
    var done = function (n, season, at) { return c && (c.rated[n] || []).some(function (q) { return (q.s === 0 || q.s >= (season || 0)) && q.at >= at; }); };
    var posts = (N.ws && N.ws.length ? N.ws : (N.w ? [N.w] : [])).filter(function (x) { return x && x.t; }), best = null, bestAt = -1, byN = {};
    posts.forEach(function (x) {
      var n = x.n || tnorm(x.t), at = +x.at || Date.parse(x.date) || 0;
      if (done(n, x.season, at)) return;
      byN[n] = x;
      if (at > bestAt) { best = x; bestAt = at; }
    });
    ((c && c.list) || []).forEach(function (t) {
      var n = tnorm(t.title), p = byN[n];
      if (t.rv || t.last <= bestAt || done(n, t.season, t.last)) return;
      var d = new Date(t.last);
      best = { t: t.title, kind: 'TV', season: Math.max(t.season || 0, (p && p.season) || 0), ep: t.ep, epn: t.epn, tmdb: t.tmdb,
        cover: (p && p.cover) || ls('tgo_poster_v1_' + t.tmdb) && (JSON.parse(ls('tgo_poster_v1_' + t.tmdb)) || {}).u || '', d: MN3[d.getMonth()] + ' ' + d.getDate() };
      bestAt = t.last;
    });
    return best;
  }
  function traktFresh(done) {
    var c = traktRated(); if (c && c.list && Date.now() - c.t < TRAKT_TTL) return;
    var REV = ((HOME && HOME.now && HOME.now.rev) || []);
    var get = function (path) { return fetch('https://api.trakt.tv/users/technogeek75/' + path, { headers: { 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID } }).then(function (q) { if (!q.ok) throw 0; return q.json(); }); };
    var since = new Date(Date.now() - 90 * 86400000).toISOString();
    Promise.all([get('ratings/shows'), get('ratings/seasons'), get('history/episodes?limit=60&start_at=' + encodeURIComponent(since)).catch(function () { return []; })]).then(function (res) {
      var rated = {}, seen = {}, list = [];
      /* Dec 6: r = his Trakt rating (1-10), for Recently watched's stars */
      res[0].forEach(function (x) { if (x.show) (rated[tnorm(x.show.title)] = rated[tnorm(x.show.title)] || []).push({ s: 0, at: Date.parse(x.rated_at) || 0, r: x.rating || 0 }); });
      res[1].forEach(function (x) { if (x.show && x.season) (rated[tnorm(x.show.title)] = rated[tnorm(x.show.title)] || []).push({ s: x.season.number || 0, at: Date.parse(x.rated_at) || 0, r: x.rating || 0 }); });
      res[2].forEach(function (h) {
        var sh = h.show, e = h.episode; if (!sh || !sh.ids || !e || seen[sh.ids.trakt]) return;
        seen[sh.ids.trakt] = 1;
        /* reviewed = finished: Watching skips it (rv), and Recently
           watched only takes the day he watched its last episode (Dec 6) */
        list.push({ title: sh.title, tmdb: sh.ids.tmdb || 0, slug: sh.ids.slug || '', season: e.season > 0 ? e.season : 1, ep: e.number || 0, epn: e.title || '', last: Date.parse(h.watched_at) || 0, rv: REV.indexOf(tnorm(sh.title)) > -1 ? 1 : 0 });
      });
      try { localStorage.setItem(TRAKT_KEY, JSON.stringify({ t: Date.now(), rated: rated, list: list.slice(0, 16) })); } catch (e) {}
      done();
      /* a show only on Trakt has no poster here: ask Perch once, like the Watching page (shared 30-day cache) */
      var w = nowWatch(traktRated(), (HOME && HOME.now) || {});
      if (w && !w.cover && w.tmdb) fetch('https://perch-app.pages.dev/poster?tmdb=' + w.tmdb).then(function (q) { return q.json(); }).then(function (d) {
        if (d && d.poster) { ls('tgo_poster_v1_' + w.tmdb, JSON.stringify({ t: Date.now(), u: d.poster })); done(); }
      }).catch(function () {});
    }).catch(function () {});
  }
  /* ---------- Laptop Den widget (Dec 1, Toby, mockups v328-v332) ----------
     One card, three shelves of covers: the last three shows he watched
     (Trakt and his Now Watching posts, newest first), the book he's
     reading, and his three latest ratings. Every cover opens its own
     screen in the Den. */
  function nowWatchList(c, N, k) {
    var done = function (n, season, at) { return c && (c.rated[n] || []).some(function (q) { return (q.s === 0 || q.s >= (season || 0)) && q.at >= at; }); };
    var by = {};
    (N.ws && N.ws.length ? N.ws : (N.w ? [N.w] : [])).forEach(function (x) {
      if (!x || !x.t) return;
      var n = x.n || tnorm(x.t), at = +x.at || Date.parse(x.date) || 0;
      if (done(n, x.season, at) || (by[n] && by[n].at >= at)) return;
      by[n] = { at: at, x: x };
    });
    ((c && c.list) || []).forEach(function (t) {
      var n = tnorm(t.title), p = by[n];
      if (t.rv || done(n, t.season, t.last) || (p && p.at >= t.last)) return;
      var pc = ls('tgo_poster_v1_' + t.tmdb), d = new Date(t.last);
      by[n] = { at: t.last, x: { t: t.title, n: n, kind: 'TV', season: Math.max(t.season || 0, (p && p.x.season) || 0), ep: t.ep, epn: t.epn, tmdb: t.tmdb, slug: t.slug,
        cover: (p && p.x.cover) || (pc && (JSON.parse(pc) || {}).u) || '', d: MN3[d.getMonth()] + ' ' + d.getDate() } };
    });
    return Object.keys(by).map(function (n) { return by[n]; }).sort(function (a, b) { return b.at - a.at; }).slice(0, k).map(function (o) { return o.x; });
  }
  /* a season's episodes (saved a day): aired so far, planned, and whether
     a later season has aired (Dec 6: v2 keeps all three) */
  function seasonInfo(x) {
    if (!x.slug || !x.season) return null;
    var c = null; try { c = JSON.parse(ls('tgo_home_eps_v2_' + x.slug) || 'null'); } catch (e) {}
    if (c && Date.now() - c.t < 864e5) {
      var z = c.s[x.season]; if (!z) return null;
      var later = Object.keys(c.s).some(function (k) { return +k > x.season && c.s[k][0] > 0; });
      return { a: z[0] || 0, c: z[1] || 0, later: later };
    }
    if (!seasonInfo.asked[x.slug]) {
      seasonInfo.asked[x.slug] = 1;
      fetch('https://api.trakt.tv/shows/' + encodeURIComponent(x.slug) + '/seasons?extended=full', { headers: { 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID } })
        .then(function (q) { if (!q.ok) throw 0; return q.json(); }).then(function (list) {
          var s = {}; (list || []).forEach(function (z) { if (z.number > 0) s[z.number] = [z.aired_episodes || 0, z.episode_count || 0]; });
          ls('tgo_home_eps_v2_' + x.slug, JSON.stringify({ t: Date.now(), s: s }));
          denSwap();
        }).catch(function () {});
    }
    return null;
  }
  seasonInfo.asked = {};
  /* episodes in the season so far, for the progress bar */
  function seasonEps(x) { var i = seasonInfo(x); return i ? (i.a || i.c) : 0; }
  /* Dec 6 (Toby): a season he has finished (its last episode watched, no
     later season out yet; the Watching page's rule) leaves Watching for
     Recently watched */
  function seasonFin(x) {
    if (!x || x.kind !== 'TV' || !x.ep) return false;
    var i = seasonInfo(x), tot = Math.max(x.eps || 0, i ? i.a : 0, i ? i.c : 0);
    return tot > 0 && x.ep >= tot && !(i && i.later);
  }
  /* Dec 5 (Toby: the Recently watched covers were blank): Perch's lookup
     treats a bare TMDB number as a TV show, and movies need &type=movie
     (TMDB numbers movies and shows separately). Movies get their own
     cache key, the same one as window.tgoPoster (partials/month-review.html),
     so the Den and this screen share it. */
  function posterKey(x) { return 'tgo_poster_v1_' + (x.kind === 'Movie' ? 'm' : '') + x.tmdb; }
  function denPoster(x) {
    var k = posterKey(x);
    if (x.cover || !x.tmdb || denPoster.asked[k]) return;
    denPoster.asked[k] = 1;
    fetch('https://perch-app.pages.dev/poster?tmdb=' + x.tmdb + (x.kind === 'Movie' ? '&type=movie' : '')).then(function (q) { return q.json(); }).then(function (d) {
      if (d && d.poster) { ls(k, JSON.stringify({ t: Date.now(), u: d.poster })); denSwap(); }
    }).catch(function () {});
  }
  denPoster.asked = {};
  function tmdbSz(u) { return String(u || '').replace(/(image\.tmdb\.org\/t\/p\/)w\d+\//, '$1w342/'); }
  /* Dec 6 (Toby: the Reading cover was blank on his Pixel Fold, in Brave):
     book covers from other sites (images.isbndb.com ...) can be blocked by
     a browser's shields or a site that refuses outside pages, so they come
     through Micro.blog's own image server, like the photos. TMDB posters
     and his own uploads load as they are. */
  function coverU(u) { u = String(u || ''); return /^https?:\/\//.test(u) && !/image\.tmdb\.org\/|micro\.blog\//.test(u) ? 'https://cdn.micro.blog/photos/400x/' + encodeURIComponent(u) : u; }
  function denStars(r) {
    var row = function (fill) { var o = ''; for (var i = 0; i < 5; i++) o += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>'; return '<span class="' + fill + '">' + o + '</span>'; };
    return '<span class="hh-dst" role="img" aria-label="' + r + ' out of 5 stars">' + row('o') + '<span class="f" style="width:' + Math.max(0, Math.min(100, r / 5 * 100)) + '%">' + row('i') + '</span></span>';
  }
  /* ---------- Recently watched (Dec 5, Toby) ----------
     The Den widget's third shelf was "Latest ratings"; now it's what he
     watched last, rated or not: his rated movies and TV (HOME.now.h, the
     Den's History) plus the movies on his public Trakt history from the
     last 30 days that have no review yet (the Den's "Not rated yet").
     Sorted by the day he WATCHED it, not the day he rated it (Toby: "I
     watched on December 3 but I rated it today"): Trakt's watch time,
     else the card's Watched line, else the post date. Unrated: "Watched
     Dec 3" where the stars go; Trakt's own rating, if any, shows as stars
     like the Den does. Trakt's list is saved here 30 minutes. */
  var MV_KEY = 'hutch-trakt-movies', MV_DAYS = 30;
  function recentMovies() {
    var c = null; try { c = JSON.parse(ls(MV_KEY) || 'null'); } catch (e) {}
    if (!c || !c.list || Date.now() - c.t > 30 * 60 * 1000) moviesFresh();
    return (c && c.list) || [];
  }
  function moviesFresh() {
    if (moviesFresh.on) return; moviesFresh.on = 1;
    var get = function (path) { return fetch('https://api.trakt.tv/users/technogeek75/' + path, { headers: { 'trakt-api-version': '2', 'trakt-api-key': TRAKT_ID } }).then(function (q) { if (!q.ok) throw 0; return q.json(); }); };
    var since = new Date(Date.now() - MV_DAYS * 86400000).toISOString();
    Promise.all([get('history/movies?limit=50&start_at=' + encodeURIComponent(since)), get('ratings/movies?limit=100').catch(function () { return []; })]).then(function (res) {
      var stars = {}, seen = {}, list = [];
      (res[1] || []).forEach(function (q) { if (q.movie && q.movie.ids) stars[q.movie.ids.trakt] = (q.rating || 0) / 2; });
      (res[0] || []).forEach(function (q) {
        var m = q.movie; if (!m || !m.ids || !m.title || seen[m.ids.trakt]) return;
        seen[m.ids.trakt] = 1;
        list.push({ k: m.ids.trakt, t: m.title, n: tnorm(m.title), slug: m.ids.slug || '', tmdb: m.ids.tmdb || 0, at: Date.parse(q.watched_at) || 0, r: stars[m.ids.trakt] || 0 });
      });
      ls(MV_KEY, JSON.stringify({ t: Date.now(), list: list }));
      denSwap();
    }).catch(function () {});
  }
  function recentWatched(N, k, tk) {
    var rev = N.rev || [], mv = recentMovies(), since = Date.now() - MV_DAYS * 86400000, saw = {}, sawTV = {}, have = {}, out = [];
    mv.forEach(function (m) { if (!saw[m.n] || saw[m.n] < m.at) saw[m.n] = m.at; });
    var tl = (tk && tk.list) || [];
    tl.forEach(function (t) { var n = tnorm(t.title); if (!sawTV[n] || sawTV[n] < t.last) sawTV[n] = t.last; });
    (N.h || []).forEach(function (x) {
      if (!x || !x.t || x.kind === 'Book') return;
      var n = x.n || tnorm(x.t); have[n] = 1;
      out.push({ x: x, at: (x.kind === 'Movie' && saw[n]) || (x.kind === 'TV' && sawTV[n]) || Date.parse(x.wdate || '') || Date.parse((x.iso || '') + 'T12:00:00') || 0 });
    });
    /* Dec 6 (Toby): a season he finished (or rated on Trakt) with no review
       post yet: "Watched Dec 3", or Trakt's stars, dated by the last
       episode he watched; it opens in the Den's History */
    tl.forEach(function (t) {
      var n = tnorm(t.title); if (t.rv || have[n] || t.last < since || !t.slug) return;
      var x = { t: t.title, n: n, kind: 'TV', season: t.season, ep: t.ep, slug: t.slug, tmdb: t.tmdb };
      var q = null; ((tk.rated && tk.rated[n]) || []).forEach(function (z) { if ((z.s === 0 || z.s >= (t.season || 0)) && z.at >= t.last && (!q || z.at > q.at)) q = z; });
      if (!q && !seasonFin(x)) return;
      have[n] = 1;
      var pc = ls('tgo_poster_v1_' + t.tmdb), d = new Date(t.last);
      out.push({ at: t.last, x: { t: t.title, n: n, kind: 'TV', fin: 1, tv: 1, r: q && q.r ? q.r / 2 : 0, season: t.season, tmdb: t.tmdb, d: MN3[d.getMonth()] + ' ' + d.getDate(),
        cover: (pc && (JSON.parse(pc) || {}).u) || '', u: 'https://trakt.tv/shows/' + encodeURIComponent(t.slug) } });
    });
    mv.forEach(function (m) {
      if (m.at < since || !m.slug || have[m.n] || rev.indexOf(m.n) > -1) return;
      have[m.n] = 1;
      var pc = ls('tgo_poster_v1_m' + m.tmdb), d = new Date(m.at);
      out.push({ at: m.at, x: { t: m.t, n: m.n, kind: 'Movie', fin: 1, r: m.r, tmdb: m.tmdb, d: MN3[d.getMonth()] + ' ' + d.getDate(),
        cover: (pc && (JSON.parse(pc) || {}).u) || '', u: 'https://trakt.tv/movies/' + encodeURIComponent(m.slug) } });
    });
    return out.sort(function (a, b) { return b.at - a.at; }).slice(0, k).map(function (o) { return o.x; });
  }
  function denCard() {
    var N = (HOME && HOME.now) || {}, den = APPS.den[2] || '/watching/';
    /* Dec 9 (Toby, mockup v2-den-widget-books): "Last finished", his newest
       rated book, after Reading, once he has one. Then Watching has 2 spots
       instead of 3 (so 2 + 1 + 1 + 3 covers, the same size); Recently
       watched always keeps 3. Without a rated book, nothing changes. */
    var f = N.f && N.f.t && +N.f.r > 0 ? N.f : null;
    var tk = traktRated(), ws = nowWatchList(tk, N, 8).filter(function (x) { return !seasonFin(x); }).slice(0, f ? 2 : 3), r = N.r && N.r.t ? N.r : null, hs = recentWatched(N, 3, tk);
    if (!ws.length && !r && !f && !hs.length) return '';
    var cv = function (u) { return u ? '<img src="' + esc(tmdbSz(coverU(u))) + '" alt="" loading="lazy" decoding="async">' : '<span class="cv"></span>'; };
    /* every cover has the same four rows (cover, name, a line, a bar or
       an empty bar spot), so all the covers line up at one size */
    var bar = function (f) { return f > 0 ? '<span class="bar"><i style="width:' + Math.max(4, Math.min(100, Math.round(f * 100))) + '%"></i></span>' : '<span class="bar no"></span>'; };
    var sec = function (cls, label, items, n) { return '<div class="hh-dsec ' + cls + '"' + (n ? ' style="flex:' + n + ' 1 0"' : '') + '><small>' + label + '</small><div class="hh-dshelf">' + items + '</div></div>'; };
    var out = '';
    if (ws.length) out += sec('w', 'Watching', ws.map(function (x) {
      denPoster(x);
      var eps = x.eps || seasonEps(x), sub = x.kind === 'TV' ? (x.season ? 'S' + x.season + (x.ep ? ' · E' + x.ep : '') : 'TV') : (x.y || 'Movie');
      return '<a class="hh-dp" href="' + esc(den + '#open=w-' + encodeURIComponent(x.n || tnorm(x.t))) + '" aria-label="' + esc(x.t + ', ' + sub) + '">' + cv(x.cover) + '<b>' + esc(x.t) + '</b><span>' + esc(sub) + '</span>' + bar(x.ep && eps ? x.ep / eps : 0) + '</a>';
    }).join(''), f ? 2 : 0);
    if (r) out += sec('r', 'Reading', '<a class="hh-dp" href="' + esc(den + '#open=r-' + encodeURIComponent(r.n || tnorm(r.t))) + '" aria-label="' + esc(r.t) + '">' + cv(r.cover) +
      '<b>' + esc(r.t.replace(/\s*\([^)]*\)\s*$/, '')) + '</b><span>' + (r.page ? 'Page ' + r.page + (r.total ? ' of ' + r.total : '') : esc(r.who ? 'by ' + r.who : '')) + '</span>' + bar(r.pct > 0 ? r.pct / 100 : 0) + '</a>');
    if (f) out += sec('f', 'Last finished', '<a class="hh-dp" href="' + esc(den + '#open=u-' + encodeURIComponent(f.u)) + '" aria-label="' + esc(f.t + ', finished, ' + (+f.r) + ' out of 5 stars') + '">' + cv(f.cover) +
      '<b>' + esc(f.t.replace(/\s*\([^)]*\)\s*$/, '')) + '</b>' + denStars(+f.r) + bar(0) + '</a>');
    if (hs.length) out += sec('h', 'Recently watched', hs.map(function (x) {
      if (x.fin) denPoster(x);
      /* Dec 6 (Toby): "Watched" for a finished season too, like the movies */
      var rt = +x.r || 0, wv = 'Watched ', wd = x.fin && !rt ? wv + x.d : '';
      return '<a class="hh-dp" href="' + esc(den + '#open=u-' + encodeURIComponent(x.u)) + '" aria-label="' + esc(x.t + ', ' + (wd ? wd.toLowerCase() + ', not rated yet' : rt + ' out of 5 stars')) + '">' + cv(x.cover) + '<b>' + esc(x.t) + '</b>' + (wd ? '<span class="wd"><i>' + wv + '</i>' + esc(x.d) + '</span>' : denStars(rt)) + bar(0) + '</a>';
    }).join(''), f ? 3 : 0);
    return '<section class="hh-wg hh-den" aria-label="Movies, TV and Books"><div class="hh-wtag">Movies, TV &amp; Books<a href="' + esc(den) + '">Den ›</a></div><div class="hh-dgrid">' + out + '</div></section>';
  }
  function denSwap() {
    if (!homeEl) return;
    var old = homeEl.querySelector('.hh-den'), html = denCard();
    if (!old || old.outerHTML === html) return;
    old.insertAdjacentHTML('beforebegin', html); old.remove();
  }
  function nowCard() {
    var out = '';
    var N = (HOME && HOME.now) || {}, r = N.r && N.r.t ? N.r : null;
    var w = nowWatch(traktRated(), N);
    if (w || r) {
      var den = APPS.den[2] || '/watching/', item = function (x, kind) {
        var meta = '', by = '', pct = -1, pc = '', sn = '', epn = '';
        if (kind === 'w') {
          by = x.kind === 'TV' ? (x.season ? 'Season ' + x.season : 'TV') : (x.y || 'Movie');
          /* Nov 24 (Toby): the iPad mini sideways shows "Season 1 · Episode 4"
             on one line and leaves out the episode's name (hutch.css, .sn / .epn) */
          if (x.ep) { meta = 'Episode\u00a0' + x.ep + (x.eps ? ' of ' + x.eps : ''); epn = x.epn || ''; if (x.season) sn = 'Season\u00a0' + x.season + ' · '; if (x.eps) pct = Math.round(x.ep / x.eps * 100); }
          else meta = x.d ? 'Since ' + x.d : '';
        } else {
          by = x.who ? 'by ' + x.who : '';
          /* Nov 13 (Toby, v132): the page line stays on one line; the percent sits at the end of the bar */
          if (x.pct >= 0) { pct = x.pct; pc = x.pct + '%'; meta = x.page ? 'Page ' + x.page + (x.total ? ' of ' + x.total : '') : ''; }
        }
        /* Nov 12 (Toby): a tap opens this title's own screen in the Den, not the Den's first screen */
        return '<a class="hh-nitem" href="' + esc(den + '#open=' + kind + '-' + encodeURIComponent(x.n || tnorm(x.t))) + '">' + (x.cover ? '<img src="' + esc(coverU(x.cover)) + '" alt="" loading="lazy" decoding="async">' : '<span class="cv"></span>') +
          '<span class="tx"><small>' + (kind === 'w' ? 'Watching' : 'Reading') + '</small><b>' + esc(x.t) + '</b>' + (by ? '<i>' + esc(by) + '</i>' : '') + (meta ? '<em>' + (sn ? '<span class="sn">' + esc(sn) + '</span>' : '') + esc(meta) + (epn ? '<span class="epn"> · ' + esc(epn) + '</span>' : '') + '</em>' : '') +
          (pct >= 0 ? (pc ? '<span class="brow">' : '') + '<span class="bar"><i style="width:' + Math.max(3, Math.min(100, pct)) + '%"></i></span>' + (pc ? '<span class="pc">' + pc + '</span></span>' : '') : '') + '</span></a>';
      };
      out += '<section class="hh-wg hh-now" aria-label="Currently"><div class="hh-wtag">Currently<a href="' + esc(den) + '">Den ›</a></div><div class="hh-ntwo' + (w && r ? '' : ' one') + '">' +
        (w ? item(w, 'w') : '') + (r ? item(r, 'r') : '') + '</div></section>';
    }
    return out;
  }
  /* the All apps icon (laptops, and upright laptop windows since Dec 16) */
  function allIcon(cls) {
    return '<button type="button" class="hh-ic hh-allic' + (cls ? ' ' + cls : '') + '" data-sheet="apps" aria-label="All apps"><span class="hh-tile hx-full"><svg class="hx-art" viewBox="0 0 48 48" aria-hidden="true">' +
      [15, 24, 33].map(function (y) { return [15, 24, 33].map(function (x) { return '<circle cx="' + x + '" cy="' + y + '" r="3.4" fill="' + (x === 24 && y === 24 ? '#C4622D' : '#5B7A8C') + '"/>'; }).join(''); }).join('') +
      '</svg></span><span>All apps</span></button>';
  }
  function bigDesk() {
    var out = '';
    if (ARCH.length) out += '<section class="hh-wg hh-arch" aria-label="From the archive"><div class="hh-wtag">From the archive<a href="' + esc(APPS.archive[2]) + '">Archive ›</a></div>' +
      '<div class="hh-alist">' + archRows(5) + '</div><div class="hh-afoot"><span>Older posts, picked at random</span>' +
      '<button type="button" class="hh-shuf" aria-label="Shuffle: more older posts">' + ic('surprise') + '<span>Shuffle</span></button></div></section>';
    out += nowCard();
    /* laptops (Dec 1): the Den widget, the five apps with All apps, and a
       big On This Day; CSS shows them only with #hutch-home.dkden */
    out += denCard();
    out += '<div class="hh-dkden">' + DKDEN.map(function (k) { return appIcon(k); }).join('') +
      allIcon('') + DKMORE.map(function (k) { return '<span class="hh-dkm">' + appIcon(k) + '</span>'; }).join('') + '</div>';
    var big = otdCard();
    if (big) out += '<section class="hh-wg hh-otdw" aria-label="On This Day">' + big.replace('/photos/400x/', '/photos/600x/') + '</section>';
    var cats = ((HOME && HOME.cats) || []).filter(function (c) { return !/^micro$/i.test(c.n); }).slice(0, 12);
    if (cats.length) out += '<section class="hh-wg hh-cats" aria-label="Top categories"><div class="hh-wtag">Top categories<a href="' + esc(APPS.archive[2]) + '">See all ›</a></div><div class="hh-chips">' +
      cats.map(function (c) { return '<a href="' + esc(c.u) + '">' + esc(c.n) + '<span>' + c.c + '</span></a>'; }).join('') + '</div></section>';
    var ph = (HOME && HOME.photos) || [];
    if (ph.length > 2) out += '<section class="hh-wg hh-strip" aria-label="Latest photos"><div class="hh-wtag">Latest photos<a href="' + esc(APPS.photos[2]) + '">Photos ›</a></div><div class="hh-thumbs">' +
      ph.slice(0, 10).map(function (p) { return '<a href="/photo/#post=' + encodeURIComponent(p.u) + '" aria-label="' + esc(p.t || 'Photo') + '"><img src="' + esc(hsz(p.src, 600)) + '" alt="" loading="lazy" decoding="async"><small>' + esc(p.d) + '</small></a>'; }).join('') + '</div></section>';
    return out;
  }

  document.addEventListener('click', function (e) {
    var sk = e.target.closest && e.target.closest('.hx-skip'); if (!sk) return;
    e.preventDefault();
    var t = document.getElementById('hh-latest');
    if (!t || !t.getClientRects().length) t = homeEl && [].filter.call(homeEl.querySelectorAll('.hh-wg'), function (x) { return x.getClientRects().length; })[0];
    if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); try { t.focus({ preventScroll: false }); } catch (er) {} }
  });
  function buildHome() {
    var now = new Date();
    var day = now.toLocaleDateString('en-US', { weekday: 'long' }), mon = now.toLocaleDateString('en-US', { month: 'long' });
    /* the featured post's first lines: the Blog list's clean excerpt when it has this post */
    /* Nov 24 (Toby): the next two posts get their first lines too (laptops show one line) */
    /* Dec 1 (Toby): every post on the laptop home gets its first line */
    (HOME.recent || []).forEach(function (r) {
      var tlx = (HOME.tl || []).filter(function (t) { return t.u === r.u; })[0];
      /* Dec 27: a micro's title is its own first words (r.m), and r.x is the rest */
      if (tlx && tlx.x && !r.m && !(tlx.wl && tlx.wl.it)) r.x = tlx.x;
    });
    var rows = (HOME.recent || []).map(function (r, i) {
      /* Nov 5 (v64, Toby): the newest post is featured, its title bigger
         than the rest on every screen; the desktop adds its first lines */
      return '<a class="hh-row' + (i ? '' : ' feat') + '" href="' + esc(r.u) + '">' + (r.img ? '<img src="' + esc(hsz(r.img, i ? 200 : 400)) + '" alt="" loading="' + (i < 3 ? 'eager' : 'lazy') + '" decoding="async">' : '') +
        '<div><div class="t">' + esc(r.t) + '</div><div class="d">' + esc(r.d) + '</div>' + (r.x ? '<div class="x">' + esc(r.x) + '</div>' : '') + '</div></a>';
    }).join('') || '<div class="hh-empty">No posts yet.</div>';
    var p = HOME.photo || {}, w = HOME.word || {};
    var photo = p.src
      /* the photo is never stretched: it fills its box by cropping, and a
         photo much taller (or wider) than its box shows whole instead, on
         a soft blurred copy of itself (Nov 3, Toby) */
      ? '<a class="hh-wg hh-photo" href="/photo/#post=' + encodeURIComponent(p.u || '') + '" aria-label="Photos: ' + esc(p.t || 'latest photo') + '"><img class="bg" src="' + esc(hsz(p.src, 400)) + '" alt="" aria-hidden="true" decoding="async"><img class="main" src="' + esc(hsz(p.src, 1200)) + '" alt="" decoding="async">' + (p.n > 1 ? '<span class="n">+' + (p.n - 1) + '</span>' : '') +
        /* Dec 1 (Toby): "Photos ›" in the top corner on the laptop, like
           Den ›, Word Nerd › and Memories › on the other cards */
        '<span class="pgo" aria-hidden="true">Photos ›</span>' +
        '<div class="cap"><small>' + esc(p.d) + '</small><b>' + esc(p.t || 'Latest photo') + '</b></div></a>'
      : '<a class="hh-wg hh-photo" href="/photo/"><span class="ph"></span><div class="cap"><small>Photos</small><b>Open Photos</b></div></a>';
    /* Dec 6 (Toby, iPad Pro upright: "the photo looks funny, it can have
       several photos in that widget"): the newest photos side by side, each
       opening Photos at its post. Shown instead of the one-photo card only
       on tablets (hutch.css "Several photos"); how many depends on the
       card's width, so each stays about as wide as a Den cover row is tall.
       Like the Den card: a header, and room around the photos (Toby: "i
       dont want a fullblown but i want some room space around it") */
    var phs = ((HOME && HOME.photos) || []).filter(function (x) { return x.src; }).slice(0, 6);
    var photos = phs.length > 1
      ? '<section class="hh-wg hh-photos" aria-label="Latest photos"><div class="hh-wtag">Latest photos<a href="' + esc(APPS.photos[2]) + '">Photos ›</a></div><div class="pt">' + phs.map(function (x, i) {
          return '<a href="/photo/#post=' + encodeURIComponent(x.u || '') + '" aria-label="Photo: ' + esc(x.t || 'Photo') + ', ' + esc(x.d || '') + '"><img src="' + esc(hsz(x.src, 600)) + '" alt="" loading="' + (i < 3 ? 'eager' : 'lazy') + '" decoding="async">' +
            '<span class="cap"><small>' + esc(x.d) + '</small><b>' + esc(x.t || 'Photo') + '</b></span></a>';
        }).join('') + '</div></section>'
      : '';
    var word = w.w
      /* one tap: the whole widget opens Word Nerd, where the latest word's
         card shows every meaning (no Read more button, Nov 2) */
      /* Nov 3 (Toby): on the unfolded screen, upright or sideways, there's
         room for more than one meaning, so they're listed, numbered, as
         many as fit (fit() below). The phone keeps one, with "+2 more". */
      ? '<a class="hh-wg hh-word' + (w.ms && w.ms.length > 1 ? ' multi' : '') + '" href="' + APPS.words[2] + '" aria-label="Word Nerd: ' + esc(w.w) + '"><div class="hh-wtag">Word Nerd Alert<span class="wsee" aria-hidden="true"><span class="wl">Word Nerd </span>›</span></div><div class="w">' + esc(w.w) + '</div>' +
        '<div class="pos"><span class="pt">' + esc(w.pos || '') + '</span>' + (w.pr ? '<span class="pr">' + esc(w.pr) + '</span>' : '') + (w.n > 1 ? '<span class="more">+' + (w.n - 1) + ' more</span>' : '') + '</div><div class="def">' + esc(w.def || '') + '</div>' +
        (w.ms && w.ms.length > 1 ? '<ol class="defs">' + w.ms.map(function (m, i) { return '<li><b>' + (i + 1) + '</b>' + esc(m) + '</li>'; }).join('') + '</ol>' : '') +
        /* Nov 27 (Toby): no example quote on the card any more; the
           "Also inside" pills say there's an example in the post */
        /* Dec 6 (Toby, 27-inch mockup v2): screens 2200px wide and up have
           room for it again (.wx27, hidden everywhere else) */
        (w.ex ? '<div class="wx27"><span>Example</span>' + esc(w.ex) + '</div>' : '') +
        wInside(w) + '</a>'
      : '<a class="hh-wg hh-word" href="' + APPS.words[2] + '"><div class="hh-wtag">Word Nerd Alert</div><div class="hh-empty">Open Word Nerd</div></a>';
    /* the ridge stretches to any screen; the rabbit sits on the tall right peak on its own, so it never stretches */
    var ridge = '<div class="hh-ridgebox" aria-hidden="true"><svg class="hh-ridge hh-ridge-phone" viewBox="0 0 400 260" preserveAspectRatio="none">' +
      '<path fill="var(--r1)" opacity=".45" d="M0 190 L50 164 L100 186 L160 150 L220 180 L262 140 L300 96 L338 132 L370 150 L400 140 L400 260 L0 260Z"/>' +
      '<path class="hh-snow" d="M277.5 122 L300 96 L327.5 122 L322 119 L317 123.5 L311 119 L305 124 L299 119.5 L293 124 L287.5 119.5 L282 123Z M148.3 157 L160 150 L174 157 L168 156 L163 158.5 L157 156 L152.5 158.5Z M40.4 169 L50 164 L61.4 169 L56 168 L52 170 L47.5 168 L43.5 170Z"/>' +
      '<path fill="var(--r2)" opacity=".8" d="M0 220 L70 192 L130 214 L195 184 L255 212 L320 190 L400 210 L400 260 L0 260Z"/></svg>' +
      /* wide screens: the tall peak sits at the far right, clear of the taskbar */
      '<svg class="hh-ridge hh-ridge-wide" viewBox="0 0 400 260" preserveAspectRatio="none">' +
      '<path fill="var(--r1)" opacity=".45" d="M0 200 L50 176 L100 194 L160 166 L220 188 L280 160 L322 132 L360 96 L384 122 L400 130 L400 260 L0 260Z"/>' +
      /* Dec 1 (Toby): snow on the peaks while the Snow fall plugin is on,
         a deeper cap on the tallest one */
      '<path class="hh-snow" d="M332.5 122 L360 96 L384 122 L379 119 L374 123.5 L368 119 L362 124 L356 119.5 L350 124 L344 119.5 L338 123Z M147 172 L160 166 L176 172 L170 171 L165 173.5 L159 171 L153 173.5Z M39.6 181 L50 176 L63.9 181 L58 180 L54 182 L49 180 L44 182Z"/>' +
      '<path fill="var(--r2)" opacity=".8" d="M0 226 L70 202 L130 220 L195 196 L255 216 L320 198 L360 206 L400 196 L400 260 L0 260Z"/></svg>' +
      '<svg class="hh-bunny" viewBox="0 0 20 24"><g fill="var(--r2)" opacity=".8" transform="translate(1 1)"><ellipse cx="9" cy="17" rx="8" ry="6.5"/><circle cx="15" cy="10" r="4.6"/><ellipse cx="13" cy="2" rx="1.6" ry="6"/><ellipse cx="17" cy="2" rx="1.6" ry="6"/><circle cx="2" cy="16" r="2.2"/></g></svg>' +
      /* Dec 27, 2026 (Toby: "my blue house"; mockups v402a-c): his tiny house beside the rabbit,
         laptops and tablets held sideways only (housePlace) */
      '<svg class="hh-house" viewBox="0 0 120 60" aria-hidden="true"><path class="srh-roof" d="M2 20L119 20L112 9L10 9Z"/><path class="srh-rib" d="M20 10V19M30 10V19M40 10V19M50 10V19M60 10V19M70 10V19M80 10V19M90 10V19M100 10V19"/><path class="srh-eave" d="M3 20L118 20"/><rect class="srh-wall" x="6" y="20.7" width="108" height="27"/><path class="srh-bat" d="M11 21V48M16 21V48M21 21V48M26 21V48M31 21V48M36 21V48M41 21V48M46 21V48M51 21V48M56 21V48M61 21V48M66 21V48M71 21V48M76 21V48M81 21V48M86 21V48M91 21V48M96 21V48M101 21V48M106 21V48M111 21V48"/><rect class="srh-skirt" x="46" y="44" width="68" height="8"/><rect class="srh-win srh-frame" x="12" y="25" width="9" height="9"/><rect class="srh-door" x="30" y="25" width="9" height="19"/><rect class="srh-win" x="32" y="27" width="5" height="7"/><rect class="srh-win srh-frame" x="84" y="26" width="12" height="11"/><path class="srh-frame srh-thin" d="M90 26V37M84 31.5H96"/><path class="srh-proof" d="M1 26L46 26L46 22L4 22Z"/><path class="srh-woodline" d="M1 26.4L46 26.4"/><path class="srh-wood" d="M2.5 26h2.2v26h-2.2zM25 26h2v18h-2zM43 26h2.2v26h-2.2zM1.5 43.5h45v2.6h-45zM3 34h22v1.6H3z"/><path class="srh-rail" d="M6.5 35.5V43.5M9.5 35.5V43.5M12.5 35.5V43.5M15.5 35.5V43.5M18.5 35.5V43.5M21.5 35.5V43.5"/><path class="srh-step" d="M28 46.5h14v1.8H28zM27 49.2h16v1.8H27zM26 51.9h18v1.8H26z"/><path class="srh-stair" d="M27.5 45L25.5 54.5M42.5 45L44.5 54.5"/></svg></div>';
    /* Nov 25 (Toby, mockups v215-v219): a status bar across the top, like a
       phone or tablet: the greeting on the left, the date on the right
       (the day in orange, opens Calendar). The corner where the big date
       was holds the newest On This Day post as a journal page instead. */
    var sday = now.toLocaleDateString('en-US', { weekday: 'short' }), smon = now.toLocaleDateString('en-US', { month: 'short' });
    var hol = holiday();
    var status = '<div class="hh-status"><span class="hh-sg">' + (hol ? holidayArt(hol) : '') + '<span>' + greeting().replace(/[.!]$/, '') + '</span></span>' +
      '<a class="hh-sd" href="/calendar/" aria-label="Open Calendar"><span class="dl"><em>' + day + '</em>, ' + mon + ' ' + now.getDate() + '</span><span class="ds"><em>' + sday + '</em>, ' + smon + ' ' + now.getDate() + '</span></a>' +
      /* Dec 16: the Settings gear, after the date with a gap between (v344) */
      '<button type="button" class="hh-gear" data-sheet="settings" aria-label="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div>';
    /* Dec 27 (Hutch audit, Toby: "yes"): a skip link, the home screen's
       first stop for the Tab key, hidden until then. It jumps past the
       status bar, sky and icons to Recent Geekouts (Classic has its own,
       which the home screen hides). */
    homeEl = el('<div id="hutch-home" data-sky="' + PHASE + '" role="main" aria-label="Hutch home screen"><a class="hx-skip" href="#hh-latest">Skip to Recent Geekouts</a><div class="hh-stars"></div>' + ridge + status +
      '<div class="hh-area">' +
        '<div class="hh-hello"><div class="hh-tx">' + (otdCard() || '<div class="hh-g">' + greeting() + '</div><a class="hh-s" href="/calendar/" aria-label="Open Calendar">It\'s <em>' + day + '</em>,<br> <span class="nw">' + mon + ' ' + ordinal(now.getDate()) + '.</span></a><div class="hh-p">' + esc(postsThisWeek()) + '</div>') + '</div>' +
        /* phones show QUAD, unfolded and tablets TQUAD (Nov 8): each icon
           says which (q-p, q-t) and its place in each (--po, --to) */
        '<div class="hh-quad" style="--qn:' + TQUAD.length + '">' + QUAD.concat(TQUAD.filter(function (k) { return QUAD.indexOf(k) < 0; })).map(function (k) {
          var p = QUAD.indexOf(k), t = TQUAD.indexOf(k);
          return '<span class="hh-q' + (p < 0 ? ' q-t' : '') + (t < 0 ? ' q-p' : '') + '" style="--po:' + p + ';--to:' + t + '">' + appIcon(k) + '</span>'; }).join('') +
          /* Dec 16 (Toby): an upright laptop window shows All apps as an icon here (hutch.css) */
          '<span class="hh-q hh-qall" style="--po:99;--to:99">' + allIcon('') + '</span></div>' +
        /* the iPad mini sideways (#hutch-home.dk5, Nov 9) shows ten in two
           rows of five: .hh-dkq = the first row (the unfolded Fold's five),
           .hh-dkx = the ones that step aside into All apps */
        '<div class="hh-dkapps">' + DKAPPS.map(function (k) { return '<span class="' + (TQUAD.indexOf(k) > -1 ? 'hh-dkq' : DK10.indexOf(k) > -1 ? 'hh-dk2' : 'hh-dkx') + '">' + appIcon(k) + '</span>'; }).join('') +
          /* Dec 16 (Toby): All apps at the end of the two rows in an upright laptop window (hutch.css) */
          '<span class="hh-dka">' + allIcon('') + '</span></div></div>' +
        '<section class="hh-wg hh-posts" id="hh-latest" tabindex="-1" aria-label="Recent Geekouts"><div class="hh-wtag">Recent Geekouts<a href="/?app=blog">See all ›</a></div>' + rows + '</section>' +
        photo + photos + word + bigDesk() +
      '</div>' +
      '<button type="button" class="hh-handle" data-sheet="apps" aria-label="All apps">' + ic('up', 2.4) + '<span>All apps</span></button>' +
      '<div class="hh-bottom"><nav class="hh-dock" aria-label="Dock">' + DOCK.map(function (k, i) { return appIcon(k) + (i === 0 && DOCK6 ? '<span class="hh-d6">' + appIcon(DOCK6) + '</span>' : ''); }).join('') + '</nav>' +
        '<button type="button" class="hh-search" data-sheet="search"><span class="hs-ic">' + ic('search') + '</span><span class="lbl"><span class="lb-h">Hutch </span>Search</span><span class="hx-face hs-face">' + RABBIT + '</span></button></div>' +
      '</div>');
    document.body.appendChild(homeEl);

    /* Read more goes to the post; the rest of the widget opens Word Nerd */
    homeEl.querySelectorAll('.rm[data-href]').forEach(function (b) {
      function go(e) { e.preventDefault(); e.stopPropagation(); location.href = b.getAttribute('data-href'); }
      b.addEventListener('click', go);
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(e); });
    });
    /* drag up anywhere on the bottom area (or the handle) opens All apps */
    var y0 = null;
    homeEl.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY > innerHeight * 0.55 ? e.touches[0].clientY : null; }, { passive: true });
    /* Nov 24 (Toby, iPad): no swipe up for All apps where every app is
       already on the home screen (the All apps button is hidden there) */
    var hasDrawer = function () { var hd = homeEl.querySelector('.hh-handle'); return !!(hd && hd.offsetParent && getComputedStyle(hd).display !== 'none'); };
    homeEl.addEventListener('touchend', function (e) { if (y0 !== null && y0 - e.changedTouches[0].clientY > 60 && hasDrawer()) openDrawer(); y0 = null; }, { passive: true });
    homeEl.addEventListener('touchmove', function (e) { if (!e.target.closest('.hh-area')) e.preventDefault(); }, { passive: false });

    homeEl.classList.toggle('nonow', !homeEl.querySelector('.hh-now'));
    /* a show finished since this page was built: swap Currently once his Trakt ratings come in;
       checked again every 10 minutes and whenever he comes back to the screen */
    if (window.matchMedia && (matchMedia('(min-width: 1100px) and (min-height: 540px) and (orientation: landscape)').matches || matchMedia('(min-width:520px) and (min-height:380px) and (max-width:1099px), (min-width:1100px) and (min-height:380px) and (max-width:1399px) and (pointer:coarse), (min-width:1100px) and (min-height:380px) and (max-height:699px) and (pointer:coarse), (min-width:1400px) and (orientation:portrait)').matches) && homeEl.querySelector('.hh-area .hh-cats')) traktFresh(function () {
      denSwap();
      var old = homeEl.querySelector('.hh-now'), html = nowCard();
      if (old && old.outerHTML === html) return;
      if (old) old.remove();
      if (html) homeEl.querySelector('.hh-cats').insertAdjacentHTML('beforebegin', html);
      homeEl.classList.toggle('nonow', !homeEl.querySelector('.hh-now'));
      fit();
    });
    var nowSwap = function () {
      denSwap();
      var old = homeEl.querySelector('.hh-now'), html = nowCard();
      if (old && old.outerHTML === html) return;
      if (old) old.remove();
      if (html) homeEl.querySelector('.hh-cats').insertAdjacentHTML('beforebegin', html);
      homeEl.classList.toggle('nonow', !homeEl.querySelector('.hh-now'));
      fit();
    };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && homeEl.querySelector('.hh-cats')) { nowSwap(); traktFresh(nowSwap); } });
    setInterval(function () { if (document.visibilityState === 'visible' && homeEl.querySelector('.hh-cats')) traktFresh(nowSwap); }, TRAKT_TTL);
    var shuf = homeEl.querySelector('.hh-shuf');
    if (shuf) shuf.addEventListener('click', function () {
      var ac = homeEl.querySelector('.hh-arch'), lst = ac.querySelector('.hh-alist'), n = lst.children.length || 5;
      ac.classList.add('swap');
      setTimeout(function () { lst.innerHTML = archRows(n); ac.classList.remove('swap'); fit(); }, 180);
    });
    /* Desktop wallpaper mark (Nov 3, Toby): a computer has no launch
       screen, so the Toby Geeks Out! logo and his face rest low on the
       left, just above the mountains, the way the rabbit sits on the right
       peak. Day or night logo to match the sky (70s or modern, like the
       Traditional header). Clicking it opens About. Desktop only (CSS). */
    (function () {
      var is70 = de.classList.contains('fonts-70s'), up = 'https://tobygeeksout.micro.blog/uploads/2026/';
      var lg = DARK ? (is70 ? up + 'night-v2-toby-geeks-out-new-logo-1500-x-600-px.png' : up + 'sunset-toby-geeks-out-new-logo.png')
                    : (is70 ? up + 'toby-geeks-out-newest-v2-logo-1500-x-600-px.png' : up + 'tobygeeksoutlogonew.png');
      var av = PAGE.avatar || 'https://tobygeeksout.micro.blog/uploads/2026/tobyavatartrans.png';
      var mark = el('<a class="hh-brand" href="' + esc(APPS.about[2] || '/about/') + '" aria-label="About ' + esc(PAGE.site || 'Toby Geeks Out!') + '">' +
        '<img class="face" src="' + esc(av) + '" alt="" decoding="async" loading="lazy"><img class="logo" src="' + lg + '" alt="' + esc(PAGE.site || 'Toby Geeks Out!') + '" decoding="async" loading="lazy"></a>');
      homeEl.appendChild(mark);
    })();
    /* desktop: every app is already on the screen, so no All apps button */
    DKFULL = Object.keys(APPS).filter(function (k) { return !NOHOME[k] && !NODK[k] && DOCK.indexOf(k) < 0 && k !== DOCK6 && DKAPPS.indexOf(k) < 0; }).length === 0;
    fit();
    /* Nov 11 (Toby: on a refresh the cards flick while they find their
       size): the cards wait out of sight until the fonts and pictures
       are in and the last measuring is done, then fade in once. Never
       longer than 1.2 seconds, and not at all when everything is already
       in (coming back home from an app). */
    (function () {
      var fontsIn = !document.fonts || document.fonts.status === 'loaded';
      if (fontsIn && document.readyState === 'complete') return;
      var hEl = homeEl, done = false;
      hEl.classList.add('settling');
      function settle() {
        if (done) return; done = true;
        if (homeEl === hEl) fit();
        requestAnimationFrame(function () { hEl.classList.remove('settling'); });
      }
      var f = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      var l = document.readyState === 'complete' ? Promise.resolve() : new Promise(function (r) { window.addEventListener('load', r, { once: true }); });
      Promise.all([f, l]).then(function () { setTimeout(settle, 90); }, settle);
      setTimeout(settle, 1200);
    })();
    window.addEventListener('resize', fit);
    /* turning the iPad (Nov 9, Toby: upright, the date kept its sideways
       size and Word Nerd ran under Top categories): Safari can fire resize
       before the new size settles, so fit again when the laptop layout
       switches on or off, and once the turn is done */
    if (DKMQ.addEventListener) DKMQ.addEventListener('change', fit); else if (DKMQ.addListener) DKMQ.addListener(fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 350); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    [].forEach.call(homeEl.querySelectorAll('img'), function (i) { if (!i.complete) i.addEventListener('load', fit, { once: true }); });

    /* browser bar matches the sky; custom_footer.html re-sets it every minute, so keep ours */
    /* The phone's top bar takes the sky color at the top of the home
       screen, and the strip by the gesture bar takes the mountains' color
       at the bottom (Nov 2, Toby: "sometimes it shows the sky color").
       The Traditional sky script re-colors the top bar every minute, so
       Hutch watches for that and puts its own color straight back. */
    var SKYBOT = { day: '#3A4A64', dawn: '#594E68', sunset: '#483744', dusk: '#22263C', night: '#0D1320' };
    de.style.setProperty('background', SKYBOT[PHASE], 'important');
    document.body.style.setProperty('background', SKYBOT[PHASE], 'important');
    setBarColor(SKYTOP[PHASE]);
  }
  /* never scroll: if anything would run past the area, tighten step by step */
  function photoFit() {
    var ph = homeEl && homeEl.querySelector('.hh-photo'), im = ph && ph.querySelector('img.main');
    if (!im || !im.naturalWidth) return;
    var r = ph.getBoundingClientRect(); if (!r.width || !r.height) return;
    var pic = im.naturalWidth / im.naturalHeight, box = r.width / r.height;
    ph.classList.toggle('whole', pic < box * 0.72 || pic > box * 1.6);
  }
  /* the desktop logo never sits on top of a widget or the dock: smaller
     if it has to be, gone if there's no free sky for it */
  /* App names under the icons (Nov 9, Toby): a name too long for its tile
     ("Knowember" on the iPad mini) shrinks just enough to show in full,
     instead of being cut off with "..."; every other name keeps its size */
  /* iPad mini and iPad Air sideways (Nov 9, Toby: twelve apps were too many for that
     column; the names came out in different sizes): five apps by the date
     like the unfolded Fold plus the next five (two rows of five, ten in all),
     the rest in All apps. Laptop-size screens
     under 1200px wide (mini 1133, Air 1180; Toby can't check an Air, so it
     gets the layout where no name ever has to shrink). */
  var DKFULL = false;
  function dkFive() {
    var five = DKMQ.matches && innerWidth < 1200,
      /* the iPad mini sideways (700px tall or less, Nov 24, mockup v212;
         Nov 25, v219: all ten apps again, the date moved to the status bar) */
      fs = five && innerHeight <= 700;
    homeEl.classList.toggle('dk5', five);
    homeEl.classList.toggle('dk5s', fs);
    homeEl.classList.toggle('dk-full', DKFULL && (!five || DKAPPS.length <= DK10.length));
    var lap = LAPMQ.matches && !!homeEl.querySelector('.hh-area .hh-dkden');
    homeEl.classList.toggle('dkden', lap);
    de.classList.toggle('hutch-dkden', lap);
    de.classList.toggle('hutch-dk5', five);
    de.classList.toggle('hutch-dk5s', fs);
  }
  function labelFit() {
    if (!homeEl) return;
    [].forEach.call(homeEl.querySelectorAll('.hh-ic > span:last-child'), function (l) {
      l.style.fontSize = ''; l.style.letterSpacing = '';
      if (!l.offsetParent || l.scrollWidth <= l.clientWidth + 1) return;
      var f = parseFloat(getComputedStyle(l).fontSize) || 12;
      var to = Math.max(8.5, Math.floor(f * (l.clientWidth - 1) / l.scrollWidth * 4) / 4);
      l.style.fontSize = to + 'px';
      while (to > 8.5 && l.scrollWidth > l.clientWidth + 1) { to -= 0.25; l.style.fontSize = to + 'px'; }
      if (l.scrollWidth > l.clientWidth + 1) l.style.letterSpacing = '-.02em';
    });
    /* Dec 23 (Toby: "when i get width narrower the app icon text are not
       consistent why?"): the names in one group of icons all take the size
       of the one that had to shrink most, so Memories, Word Nerd and The
       Pulse no longer look smaller than their neighbors */
    var grp = [];
    [].forEach.call(homeEl.querySelectorAll('.hh-ic > span:last-child'), function (l) {
      if (!l.offsetParent) return;
      var g = l.parentNode.closest('.hh-dkapps, .hh-quad, .hh-dock, .hh-dkden, .hh-grid') || l.parentNode.parentNode, e = null;
      for (var i = 0; i < grp.length; i++) if (grp[i].g === g) { e = grp[i]; break; }
      if (!e) { e = { g: g, ls: [] }; grp.push(e); }
      e.ls.push(l);
    });
    grp.forEach(function (e) {
      var fs = e.ls.map(function (l) { return parseFloat(getComputedStyle(l).fontSize) || 12; }), mn = Math.min.apply(null, fs);
      if (Math.max.apply(null, fs) - mn < 0.2) return;
      var tight = e.ls.some(function (l) { return l.style.letterSpacing; });
      e.ls.forEach(function (l) { l.style.fontSize = mn + 'px'; if (tight) l.style.letterSpacing = '-.02em'; });
    });
  }
  function brandFit() {
    var b = homeEl && homeEl.querySelector('.hh-brand'); if (!b) return;
    b.classList.remove('sm', 'low', 'xs', 'off');
    wPlace();
    if (getComputedStyle(b).display === 'none') return;
    var hit = function () {
      var r = b.getBoundingClientRect();
      return [].some.call(homeEl.querySelectorAll('.hh-area > *, .hh-bottom, .hh-handle'), function (c) {
        var q = c.getBoundingClientRect(); if (!q.width || !q.height) return false;
        return !(r.right + 12 < q.left || r.left - 12 > q.right || r.bottom + 12 < q.top || r.top - 12 > q.bottom);
      });
    };
    /* Dec 1 (Toby): on the laptop "New here?" sits before the face and
       the logo moves over for it; where that would run into the dock, the
       button goes down to its "?" icon first, before the logo shrinks */
    var nb = wChip && wChip.classList.contains('bot');
    var wSet = function () { homeEl.style.setProperty('--wnw', wChip.getBoundingClientRect().width + 'px'); };
    if (nb) { wSet(); if (hit()) { wChip.classList.add('ic'); wSet(); } }
    if (hit()) b.classList.add('sm');
    /* laptops: no free sky above the mountains, so it rests on the
       mountains beside the dock instead */
    if (hit()) b.classList.add('low');
    /* laptops (Nov 9, Toby: in Safari on his 15" Air the logo had shrunk to
       its smallest; "it should be bigger"): the photo strip gives up a little
       height so the logo keeps its "sm" size (the size Brave showed) */
    if (hit() && DKMQ.matches) {
      var st = homeEl.querySelector('.hh-strip'), th = st && st.querySelector('.hh-thumbs a');
      if (th && getComputedStyle(st).display !== 'none') {
        var zz = parseFloat(homeEl.querySelector('.hh-area').style.zoom) || 1,
          nh = Math.floor(th.getBoundingClientRect().height / zz), h1 = nh;
        /* 4px at a time, never more than 40px, never under 96px */
        while (hit() && nh - 4 >= 96 && h1 - nh < 40) { nh -= 4; st.style.setProperty('--sth', nh + 'px'); }
        if (hit()) { if (h1 < nh + 4) st.style.removeProperty('--sth'); else st.style.setProperty('--sth', h1 + 'px'); }
      }
    }
    /* one more, smaller step before it goes away (Nov 3, Toby: the logo
       and face vanished when the photo strip came in) */
    if (hit()) b.classList.add('xs');
    if (hit()) b.classList.add('off');
    /* Dec 6 (Toby, iPad mini in Safari: a stray "?" above the greeting):
       no room for the face and logo means no room for the button beside
       them either, so it goes back to the status bar by the greeting */
    if (nb && b.classList.contains('off')) {
      var sg2 = homeEl.querySelector('.hh-status .hh-sg');
      if (sg2) { sg2.appendChild(wChip); wChip.classList.remove('bot', 'ic'); wChip.style.top = ''; homeEl.classList.remove('wnew'); homeEl.style.removeProperty('--wnw'); nb = false; }
    }
    bunnyPlace(); housePlace();
    /* the button lines up with the middle of the face */
    if (nb) {
      var fc = b.querySelector('.face'), fr = (fc && !b.classList.contains('off') ? fc : b).getBoundingClientRect(), hr = homeEl.getBoundingClientRect();
      wChip.style.top = Math.round((fr.top + fr.bottom) / 2 - hr.top - wChip.getBoundingClientRect().height / 2) + 'px';
    }
  }
  /* Dec 1 (Toby): on the laptop the bunny stands a little right of the dock
     (48px, "too close to the dock"),
     on the front hill, so his "Hey!" has open room on his right (his
     face's side) under the photo card. Height from the front ridge's
     line (the wide ridge's second path) at that spot. */
  var R2 = [[0, 226], [70, 202], [130, 220], [195, 196], [255, 216], [320, 198], [360, 206], [400, 196]];
  function bunnyPlace() {
    var bun = homeEl && homeEl.querySelector('.hh-bunny'); if (!bun) return;
    bun.style.left = bun.style.bottom = '';
    var dk = homeEl.classList.contains('dkden') && homeEl.querySelector('.hh-bottom'), box = homeEl.querySelector('.hh-ridgebox');
    if (!dk || !box) return;
    var bx = box.getBoundingClientRect(), d = dk.getBoundingClientRect(); if (!bx.width || !d.width) return;
    var x = d.right + 48, vx = (x + 10 - bx.left) / bx.width * 400, y = 226;
    for (var i = 1; i < R2.length; i++) if (vx <= R2[i][0]) { var a = R2[i - 1], c = R2[i]; y = a[1] + (c[1] - a[1]) * (vx - a[0]) / (c[0] - a[0]); break; }
    bun.style.left = Math.round(x - bx.left) + 'px';
    bun.style.bottom = ((1 - y / 260) * 100 - 1.2).toFixed(1) + '%';
  }
  /* The blue house (Dec 27, 2026, Toby: "there is room for it on the right
     next to rabbit on desktop ... not on phone"): on the front hill past
     the rabbit and his "Hey!", on laptops and tablets held sideways only.
     Upright tablets, the Fold held upright and phones keep the hills
     behind the dock, so there's no open ground for it there. It never
     sits on the dock or the search bar. */
  function housePlace() {
    var hs = homeEl && homeEl.querySelector('.hh-house'), bun = homeEl && homeEl.querySelector('.hh-bunny'), box = homeEl && homeEl.querySelector('.hh-ridgebox');
    if (!hs) return;
    hs.classList.remove('on');
    if (!bun || !box || innerWidth < 1000 || innerWidth <= innerHeight) return;
    var bx = box.getBoundingClientRect(), br = bun.getBoundingClientRect(); if (!bx.width || !br.width) return;
    var hw = innerWidth >= 1280 ? 96 : 84, x = Math.min(br.right - bx.left + 116, bx.width - hw - 10);
    if (x < br.right - bx.left + 12) return;
    /* the front hill's line under the middle of the house (the same line the rabbit stands on) */
    var vx = (x + hw / 2) / bx.width * 400, y = 226;
    for (var i = 1; i < R2.length; i++) if (vx <= R2[i][0]) { var a = R2[i - 1], c = R2[i]; y = a[1] + (c[1] - a[1]) * (vx - a[0]) / (c[0] - a[0]); break; }
    hs.style.width = hw + 'px';
    hs.style.left = Math.round(x) + 'px';
    hs.style.bottom = Math.max(4, Math.round((1 - y / 260) * bx.height - hw * 0.2)) + 'px'; /* a little into the front hill, steps always on screen */
    hs.classList.add('on');
    var dk = homeEl.querySelector('.hh-bottom'), hr = hs.getBoundingClientRect(), d = dk && dk.getBoundingClientRect();
    if (d && d.width && hr.left < d.right && hr.right > d.left && hr.top < d.bottom && hr.bottom > d.top) hs.classList.remove('on');
  }
  /* "New here?" lives by the greeting, or on the laptop at the bottom
     left before the face and logo (Dec 1, Toby) */
  function wPlace() {
    if (!wChip || !homeEl) return;
    /* Dec 6: only where the face and logo show (narrower laptop-layout
       screens, like the Fold and iPad mini sideways, hide them; the
       button was left stranded at the top edge there) */
    var br = homeEl.querySelector('.hh-brand');
    var bot = homeEl.classList.contains('dkden') && !!br && getComputedStyle(br).display !== 'none';
    wChip.classList.remove('ic'); wChip.style.top = '';
    if (bot) {
      if (wChip.parentNode !== homeEl) homeEl.appendChild(wChip);
      wChip.classList.add('bot'); homeEl.classList.add('wnew');
    } else {
      var sg = homeEl.querySelector('.hh-status .hh-sg');
      if (sg && wChip.parentNode !== sg) sg.appendChild(wChip);
      wChip.classList.remove('bot'); homeEl.classList.remove('wnew'); homeEl.style.removeProperty('--wnw');
    }
  }
  /* Currently on every screen (Nov 9, Toby picked D in mockup v108, then
     "all screens, centered"): each item is centered in its space (.ctr when
     the cover sits beside the words, .ctrc when it sits on top), and where
     the item has room the cover grows into it (up to about 112 x 168, true
     shape, never wider than a third of the item), instead of leaving a gap */
  function coverFit() {
    var items = [].slice.call(homeEl.querySelectorAll('.hh-area .hh-nitem'));
    items.forEach(function (x) {
      var c = x.querySelector('img, .cv'); if (c) { c.style.width = ''; c.style.height = ''; }
      x.classList.remove('ctr', 'ctrc');
    });
    items.forEach(function (x) {
      if (!x.offsetParent) return;
      var cs = getComputedStyle(x), row = cs.flexDirection.indexOf('row') === 0;
      x.classList.add(row ? 'ctr' : 'ctrc');
      var c = x.querySelector('img, .cv'); if (!row || !c || !c.offsetParent) return;
      var room = x.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
        /* Nov 13 (Toby, TCL sideways): on a short screen (under 480px tall) a narrow item (under 220px) keeps its cover to about
           a quarter of its width, so the words beside it are not cut short */
        maxW = Math.min(112, x.clientWidth * (x.clientWidth < 220 && innerHeight < 480 ? 0.26 : 0.34)),
        h = Math.floor(Math.min(room, maxW * 1.5));
      if (h > c.offsetHeight + 4) {
        var fits = x.scrollHeight <= x.clientHeight + 1;
        c.style.height = h + 'px'; c.style.width = Math.round(h / 1.5) + 'px';
        /* a bigger cover never costs the words a line */
        if (fits && x.scrollHeight > x.clientHeight + 1) { c.style.width = ''; c.style.height = ''; }
      }
    });
    /* Dec 23 (Toby, a narrower window on his computer: "why is the movie
       poster smaller than book cover"): the poster and the book cover are
       always the same size, the smaller of the two, since one item can
       grow its cover where the other can't */
    var cvs = items.filter(function (x) { return x.offsetParent && x.classList.contains('ctr'); }).map(function (x) { return x.querySelector('img, .cv'); }).filter(function (c) { return c && c.offsetParent; });
    if (cvs.length > 1) {
      var hs = cvs.map(function (c) { return c.offsetHeight; }), mn = Math.min.apply(null, hs);
      if (Math.max.apply(null, hs) - mn > 2) cvs.forEach(function (c) { c.style.height = mn + 'px'; c.style.width = Math.round(mn / 1.5) + 'px'; });
    }
  }
  /* Currently's items never end cut off: the by/season line goes first,
     then the cover, then the last line (Nov 3, Toby: on the Fold sideways
     the bottom line was cut). Checked again once fonts and images are in. */
  function nitemFit() {
    if (!homeEl) return;
    [].forEach.call(homeEl.querySelectorAll('.hh-nitem'), function (x) { x.classList.remove('t1', 'tt', 't2', 't3'); });
    coverFit();
    /* Dec 6 (Toby: the book cover was missing on the Pixel Fold sideways):
       before the cover goes, the title gets one line (tt), so a two-line
       book title doesn't cost the cover */
    [].forEach.call(homeEl.querySelectorAll('.hh-nitem'), function (x) {
      ['t1', 'tt', 't2', 't3'].forEach(function (t) { if (x.scrollHeight > x.clientHeight + 1) x.classList.add(t); });
    });
  }
  /* once fonts and images are in, every card is measured again (fit() runs nitemFit too) */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(function () { if (homeEl) fit(); }, 50); });
  window.addEventListener('load', function () { setTimeout(function () { if (homeEl) fit(); }, 50); });
  /* Word Nerd's word never breaks in the middle (Nov 5, Toby: "Rhadamanthine"
     split as "Rhadamanthi / ne" on the Pixel 11 Pro XL): a long word shrinks
     until its longest part fits the card's width, down to 60% of its size.
     Two-word phrases still wrap between the words. */
  function wordFit() {
    var w = homeEl.querySelector('.hh-word .w');
    if (!w) return;
    w.style.fontSize = ''; w.style.overflowWrap = 'normal';
    /* measured to the fraction of a pixel, with a pixel to spare, since a
       word a hair too wide still breaks */
    var fs = parseFloat(getComputedStyle(w).fontSize) || 24, min = Math.max(15, fs * 0.6), rg = document.createRange();
    rg.selectNodeContents(w);
    var room = function () { return w.getBoundingClientRect().width - 1; };
    while (rg.getBoundingClientRect().width > room() && fs > min) { fs -= 0.5; w.style.fontSize = fs + 'px'; }
    w.style.overflowWrap = '';
  }
  /* Laptops (Nov 8, Toby: Recent posts had empty space at the bottom and
     Word Nerd wanted more height): the date sits on one line ("It's
     Sunday, November 8th."), as big as fits the column, up to 40px. The
     apps column was the tallest card in the top row, so the whole row gets
     about one line shorter and the cards below get that room. */
  /* Nov 9 (Toby, iPad mini sideways: "the date looks small"): it starts
     at 40px on every laptop-size screen (it was stuck at the short
     tablet's 30px). cap: on screens where the cards were shrunk to fit,
     the date may widen its column by 15% at most (not at all under 650px
     tall, like the iPad mini or a 13" Windows); a long date ("Wednesday,
     September 30th.") had pushed the column so wide that Recent posts
     wrapped and Currently got squashed (iPad Air, iPad mini). */
  function dateFit(cap) {
    var s = homeEl && homeEl.querySelector('.hh-s'); if (!s) return;
    s.style.fontSize = ''; s.style.maxWidth = '';
    /* two lines on every laptop-size screen (Nov 9, Toby: "I would prefer
       two lines for dates"): the day on one line, the month on the next,
       like "It's Monday," / "November 9th.", up to 50px. The "Latest post"
       line under it is gone there (CSS), so the date has the room. */
    var two = DKMQ.matches;
    s.classList.toggle('d2', two);
    if (!DKMQ.matches) return;
    var lim = Infinity;
    if (cap) {
      s.style.fontSize = '22px';
      var pe = s.closest('.hh-hello') || s.parentNode, ps = getComputedStyle(pe);
      lim = Math.floor((pe.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight)) * (innerHeight < 650 ? 1 : 1.15)) - 4;
      s.style.maxWidth = lim + 'px';
    }
    var f = two ? 50 : 40;
    s.style.fontSize = f + 'px';
    while (f > 22 && (s.scrollWidth > s.clientWidth + 1 || s.scrollWidth > lim)) { f -= 1; s.style.fontSize = f + 'px'; }
  }
  function fit() {
    if (!homeEl) return;
    dkFive();
    setTimeout(photoFit, 0);
    setTimeout(brandFit, 0);
    setTimeout(labelFit, 0);
    setTimeout(archFit, 0);
    var a = homeEl.querySelector('.hh-area');
    homeEl.classList.remove('fit1', 'fit2', 'nostrip', 'uf1', 'uf2', 'uf3', 'uf4');
    /* Word Nerd's quote box stays out while the cards are fitted; it comes
       back at the end wherever it fits (Nov 6) */
    homeEl.classList.add('noex', 'nowin');
    /* the upright Fold's short mode, from the height actually visible (Nov 3) */
    var vh = (window.visualViewport && visualViewport.height) || innerHeight;
    homeEl.classList.toggle('short', innerWidth >= 520 && innerWidth < 840 && vh < 760);
    /* every pass starts clean (Nov 3, Toby: the photo strip came and went
       on each refresh, because the last pass's trimmed Word Nerd and
       hidden chips changed the next measurement) */
    [].forEach.call(homeEl.querySelectorAll('.hh-word .defs li, .hh-chips a'), function (x) { x.style.display = ''; x.style.webkitLineClamp = ''; });
    [].forEach.call(homeEl.querySelectorAll('.hh-posts .hh-row.on'), function (x) { x.classList.remove('on'); });
    wordFit();
    var strip = homeEl.querySelector('.hh-strip');
    /* Nov 3 (Toby: at 80% zoom his Mac showed everything at once): on a
       big desktop that's a little short, the cards shrink to fit, never
       below 85%, the way the browser's zoom does. Big monitors stay 100%. */
    /* The words stay full size (Toby: "fonts bigger, 100%"): the text
       blocks zoom back up by 1/z (--tz), so only spacing and pictures shrink. */
    a.style.zoom = ''; a.style.removeProperty('--tz'); homeEl.classList.remove('tight');
    dateFit();
    /* Laptops (Nov 8, Toby): Word Nerd's card is as tall as its word
       needs (every meaning and the example, up to 340px), so its row
       grows; the photo strip below takes what's left (it shrinks, or
       steps aside when too little is left). Not on short laptops (under
       650 tall, like a 13" Windows): there it would squeeze the top row. */
    var wcard = homeEl.querySelector('.hh-area .hh-word');
    if (wcard) wcard.style.minHeight = '';
    /* measured again once the cards are shrunk (Nov 27): the words stay
       full size (--tz), so the card needs a little more room then */
    function wMeasure(zz) {
      wcard.style.minHeight = '';
      homeEl.classList.remove('noex');
      /* two meanings at most here (Nov 27, Toby) */
      [].forEach.call(wcard.querySelectorAll('.defs li'), function (li, i) { li.style.display = i < WMAX() ? '' : 'none'; li.style.webkitLineClamp = ''; });
      wcard.style.alignSelf = 'start';
      var wneed = wcard.getBoundingClientRect().height / zz;
      /* Nov 27 (Toby): room for one row of "Also inside" pills too, so the
         two meanings and the pills both show (the pills used to push a
         meaning out, because they were left out of this measure) */
      var wim = wcard.querySelector('.hh-win');
      if (wim) {
        var wnw = homeEl.classList.contains('nowin'), wps = [].slice.call(wim.querySelectorAll('.ch > span'));
        homeEl.classList.remove('nowin'); wim.classList.remove('line'); wim.classList.add('side');
        wps.forEach(function (sp, i) { sp.hidden = i > 0; });
        wneed = wcard.getBoundingClientRect().height / zz;
        wps.forEach(function (sp) { sp.hidden = sp.classList.contains('pl'); });
        wim.classList.remove('side'); if (wnw) homeEl.classList.add('nowin');
      }
      wcard.style.alignSelf = '';
      homeEl.classList.add('noex');
      wcard.style.minHeight = Math.ceil(Math.min(wneed, 340)) + 'px';
    }
    /* not on the laptop layout (Dec 1): there Word Nerd takes the room
       left by the apps and the Den, and its pills show only if they fit */
    var wMeas = wcard && DKMQ.matches && innerHeight >= 650 && !homeEl.classList.contains('dkden');
    if (wMeas) wMeasure(1);
    var z = 1;
    if (strip && window.matchMedia && matchMedia('(min-width: 1100px) and (min-height: 540px) and (orientation: landscape)').matches) {
      strip.style.removeProperty('--sth');
      var h0 = a.getBoundingClientRect().height;
      for (var zi = 0; zi < 4; zi++) {
        a.style.flex = 'none'; a.style.height = 'auto';
        var need = a.getBoundingClientRect().height;
        a.style.flex = ''; a.style.height = '';
        /* Nov 3 (Toby, Windows at 125%: about 1475 x 810): shorter screens may go to 80% */
        /* Nov 6: a 13" laptop (about 1280 x 600) may go to 75% */
        var zMin = innerHeight < 650 ? 0.75 : innerHeight < 820 ? 0.8 : 0.85;
        if (need <= h0 + 1 || z <= zMin) break;
        /* tight: smaller covers in Currently first (CSS), then shrink */
        if (!homeEl.classList.contains('tight')) { homeEl.classList.add('tight'); zi--; continue; }
        z = Math.max(zMin, Math.floor(z * h0 / need * 100) / 100);
        a.style.zoom = z; a.style.setProperty('--tz', (1 / z).toFixed(3));
      }
    }
    if (wMeas && z < 1) wMeasure(z);
    /* the strip's photos shrink to the room left under the cards (Nov 3,
       Toby: on his Mac there wasn't room for full-size ones, and the
       Photos widget went missing); too little room, no strip */
    if (strip) {
      strip.style.removeProperty('--sth');
      if (getComputedStyle(strip).display !== 'none') {
        var th = strip.querySelector('.hh-thumbs a'), ar = a.getBoundingClientRect(),
          padB = parseFloat(getComputedStyle(a).paddingBottom) || 0, low = 0;
        /* the cards' full height, measured without the strip (the grid
           squeezes them while it's there) */
        /* Word Nerd's example can step aside for the strip, so it's measured without it */
        /* Nov 18 (Toby: on his Windows laptop the photos came out small
           one time and big the next): this used to measure in the no-strip
           layout, where the big Latest photo card joins the second row and
           every column is narrower, so Currently and Word Nerd wrapped to
           more lines and measured taller than they are (about 35px on his
           screen), and the strip got that much less room. Now the strip
           just steps out of the real layout while the cards are measured
           (hh-meas). */
        homeEl.classList.add('noex', 'hh-meas');
        [].forEach.call(a.children, function (c) { if (c !== strip && getComputedStyle(c).display !== 'none') low = Math.max(low, c.getBoundingClientRect().bottom); });
        homeEl.classList.remove('noex', 'hh-meas');
        if (th) {
          /* on-screen sizes are shrunk by z; the strip's own sizes are not */
          var chrome = th.getBoundingClientRect().top - strip.getBoundingClientRect().top + (parseFloat(getComputedStyle(strip).paddingBottom) || 0) * z,
            room = Math.floor((ar.bottom - padB * z - low - (parseFloat(getComputedStyle(a).rowGap) || 18) * z - chrome) / z) - 8;
          /* 8px to spare so the cards above never get squeezed; both sizes unshrunk */
          if (room < th.getBoundingClientRect().height / z) strip.style.setProperty('--sth', Math.max(room, 0) + 'px');
          /* the room above was measured without Word Nerd's example: on a shrunk screen it stays out */
          if (z < 1 || room < th.getBoundingClientRect().height / z) homeEl.classList.add('noex');
          if (room < 96) homeEl.classList.add('nostrip');
        }
      }
    }
    /* the strip stepped aside after the cards were shrunk to make room for
       it: shrink them again only as much as the cards alone need (Nov 6:
       a 15" laptop at 1536 x 730 was left at 80% with a gap under the cards) */
    if (z < 1 && homeEl.classList.contains('nostrip')) {
      a.style.zoom = ''; a.style.removeProperty('--tz'); homeEl.classList.remove('tight'); z = 1;
      var hB = a.getBoundingClientRect().height;
      for (var zj = 0; zj < 4; zj++) {
        a.style.flex = 'none'; a.style.height = 'auto';
        var needB = a.getBoundingClientRect().height;
        a.style.flex = ''; a.style.height = '';
        var zMinB = innerHeight < 650 ? 0.75 : innerHeight < 820 ? 0.8 : 0.85;
        if (needB <= hB + 1 || z <= zMinB) break;
        if (!homeEl.classList.contains('tight')) { homeEl.classList.add('tight'); zj--; continue; }
        z = Math.max(zMinB, Math.floor(z * hB / needB * 100) / 100);
        a.style.zoom = z; a.style.setProperty('--tz', (1 / z).toFixed(3));
      }
    }
    /* the date again with its cap, now the cards are at their final size */
    if (z < 1) dateFit(true);
    if (strip && !homeEl.classList.contains('nostrip') && getComputedStyle(strip).display !== 'none') {
      /* a row squeezed by the grid shows up as a card cut short inside */
      var ab0 = a.getBoundingClientRect();
      /* Top categories shows fewer chips and Word Nerd trims itself (below), so they don't count */
      if ([].some.call(a.children, function (c) { return c.getBoundingClientRect().bottom > ab0.bottom + 1 || (c.classList.contains('hh-wg') && !c.classList.contains('hh-photo') && !c.classList.contains('hh-photos') && !c.classList.contains('hh-cats') && !c.classList.contains('hh-word') && c.scrollHeight > c.clientHeight + 2); })) homeEl.classList.add('nostrip');
    }
    /* the dock's icons match the home screen's apps on laptops, even when
       the cards were shrunk to fit (Nov 6, Toby: the dock looked bigger) */
    /* Dec 1 (Toby): on the laptop layout, the apps by Word Nerd */
    var appT = homeEl.querySelector(homeEl.classList.contains('dkden') ? '.hh-dkden .hh-tile' : '.hh-dkapps .hh-tile');
    /* Dec 13 (Toby, 27 inch: the dock icons were bigger): on a big screen
       the dock is scaled up like the cards, so the size it's given is
       divided by that scale, or it was scaled twice */
    var dkz = 1, dkT = homeEl.querySelector('.hh-dock .hh-tile');
    for (var zx = dkT; zx && zx !== document.documentElement; zx = zx.parentElement) dkz *= parseFloat(getComputedStyle(zx).zoom) || 1;
    if (appT && appT.offsetParent) homeEl.style.setProperty('--dockt', (appT.getBoundingClientRect().width / dkz).toFixed(1) + 'px');
    else homeEl.style.removeProperty('--dockt');
    /* Top categories: as many chips as fit its card (Nov 3) */
    var cc = homeEl.querySelector('.hh-area .hh-cats');
    if (cc && getComputedStyle(cc).display !== 'none') {
      var chips = [].slice.call(cc.querySelectorAll('.hh-chips a')), cb = cc.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(cc).paddingBottom) || 0) * z;
      chips.forEach(function (x) { x.style.display = ''; });
      for (var ci = chips.length - 1; ci > 0 && chips[ci].getBoundingClientRect().bottom > cb + 1; ci--) chips[ci].style.display = 'none';
    }
    /* Word Nerd never ends cut in half (Nov 3, Safari draws text a little
       taller): the example goes first, then meanings from the end */
    var wd = homeEl.querySelector('.hh-area .hh-word.multi');
    if (wd && strip && getComputedStyle(strip).display !== 'none' || wd && homeEl.classList.contains('nostrip') || wd && window.matchMedia && matchMedia('(min-width:1100px) and (max-width:1399px) and (min-height:900px) and (orientation:portrait), (min-width:1400px) and (min-height:900px) and (orientation:portrait)').matches) {
      [].forEach.call(wd.querySelectorAll('.defs li'), function (li) { li.style.display = ''; });
      if (wd.scrollHeight > wd.clientHeight + 2) homeEl.classList.add('noex');
      var lis = wd.querySelectorAll('.defs li');
      for (var k = lis.length - 1; k > 0 && wd.scrollHeight > wd.clientHeight + 2; k--) lis[k].style.display = 'none';
    }
    nitemFit();
    if (innerHeight <= 520) return; /* sideways phone: the area scrolls instead */
    function over() { var ab = a.getBoundingClientRect(); return [].some.call(a.children, function (c) { return c.getBoundingClientRect().bottom > ab.bottom + 1; }); }
    /* Dec 16 (Toby, Mac 15 inch window 745 x 934: Word Nerd and the photo
       were cut off at the bottom): in a laptop window that's taller than
       wide, the words trim in steps until every card fits. 1: On This
       Day's first lines and the first lines of the older posts; 2: the
       newest post's first lines; 3: the "new micros" line; 4: the third
       post. The Mac draws text a little taller, so this is measured, not
       guessed */
    if (UPMQ.matches) {
      /* (Dec 16, Toby, 805 x 923: "define and photo got shorter"): it also
         trims while Word Nerd and the photo would be under 220px tall (200 at first; Toby, 921 x 928: still too short) */
      /* (Toby: "windows are fine as it is"): 220 on a Mac, where the text
         runs a little taller; Windows keeps 200 */
      var ufMin = /Mac/i.test(navigator.platform || '') ? 220 : 200;
      /* (Dec 23, Toby, a window about 560 wide: "the recent geekouts got
         over the widget"): now that the four cards are the same height,
         Recent Geekouts can run past its own card, so that counts too */
      var ufp = homeEl.querySelector('.hh-area .hh-posts'), ufPostsOver = function () {
        if (!ufp || !ufp.offsetParent) return false;
        var pb = ufp.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(ufp).paddingBottom) || 0) + 1;
        return [].some.call(ufp.querySelectorAll('.hh-row, .hh-mfoot'), function (r) { return r.offsetParent && r.getBoundingClientRect().bottom > pb; });
      };
      var ufw = homeEl.querySelector('.hh-area .hh-word'), ufLow = function () { return over() || ufPostsOver() || !!(ufw && ufw.offsetParent && ufw.getBoundingClientRect().height < ufMin); };
      var ufH = function () { return ufw && ufw.offsetParent ? ufw.getBoundingClientRect().height : 0; };
      /* each step is tried in turn: the fewest steps that fit everything
         with Word Nerd at least ufMin; failing that, the fewest that give
         it the most room (a step can give nothing when the Den card beside
         the posts is the taller one) */
      /* Currently's covers start from their own size, not the size they
         were stretched to last time, or the Den card would hold the row tall */
      [].forEach.call(homeEl.querySelectorAll('.hh-area .hh-nitem img, .hh-area .hh-nitem .cv'), function (c) { c.style.width = ''; c.style.height = ''; });
      var ufS = ['uf1', 'uf2', 'uf3', 'uf4'], ufBest = 0, ufMax = -1;
      for (var uk = 0; uk <= ufS.length; uk++) {
        if (uk) homeEl.classList.add(ufS[uk - 1]);
        if (!ufLow()) { ufBest = uk; ufMax = 1e9; break; }
        var uh = over() ? -1 : ufH();
        if (uh > ufMax + 2) { ufMax = uh; ufBest = uk; }
      }
      ufS.forEach(function (c, i) { homeEl.classList.toggle(c, i < ufBest); });
      nitemFit();
    }
    if (over()) homeEl.classList.add('fit1');
    if (over()) homeEl.classList.add('fit2');
    /* the rows just changed size, so Currently is measured again (Nov 6) */
    if (homeEl.classList.contains('fit1')) nitemFit();
    /* Recent posts fills its card (Nov 3, Toby): where the card is taller
       than its three posts (it sits beside the date or Word Nerd), more
       posts are added one at a time, as long as the card doesn't grow and
       nothing runs past the screen. */
    var pc = homeEl.querySelector('.hh-posts'), xr = pc ? [].slice.call(pc.querySelectorAll('.hh-row')).slice(3) : [];
    /* areaOver: the same test as over() above, kept apart because the
       Word Nerd step below reuses the name over for its own test */
    var areaOver = function () { var ab = a.getBoundingClientRect(); return [].some.call(a.children, function (c) { return c.getBoundingClientRect().bottom > ab.bottom + 1; }); };
    var addRows = function () {
      xr.forEach(function (r) { r.classList.remove('on'); });
      if (!xr.length || homeEl.classList.contains('fit2')) return;
      var h0 = pc.getBoundingClientRect().height, padB = parseFloat(getComputedStyle(pc).paddingBottom) || 0;
      /* laptop layout (Dec 1, Toby): a post that's a few pixels short may
         still come in, the Den row below giving up those pixels (up to
         28, Dec 1 so four posts fit at 100% on Toby's Lenovo; never under
         its 248px) */
      var dn = homeEl.classList.contains('dkden') && homeEl.querySelector('.hh-den');
      var slack = dn ? Math.min(28, Math.max(0, dn.getBoundingClientRect().height - 250)) : 0;
      for (var xi = 0; xi < xr.length; xi++) {
        xr[xi].classList.add('on');
        var pr = pc.getBoundingClientRect();
        if (pr.height > h0 + 1 + slack || xr[xi].getBoundingClientRect().bottom > pr.bottom - padB + 1 || areaOver()) { xr[xi].classList.remove('on'); break; }
      }
    };
    addRows();
    /* the Word Nerd card: shorten the definition until it fits its card */
    var wc = homeEl.querySelector('.hh-word'), def = wc && wc.querySelector('.def');
    var defs = wc && wc.querySelector('.defs'), wide = defs && getComputedStyle(defs).display !== 'none';
    if (wide) {
      /* unfolded: list the meanings, dropping from the end until they fit;
         "+N more" counts the ones that didn't */
      var lis = [].slice.call(defs.children), more = wc.querySelector('.pos .more'), total = (HOME.word && HOME.word.n) || lis.length;
      lis.forEach(function (li) { li.style.display = ''; li.style.webkitLineClamp = ''; });
      /* text may use half the bottom padding, so one more line shows when it nearly fits (Nov 3, Toby) */
      var cbot = function () { return wc.getBoundingClientRect().bottom - parseFloat(getComputedStyle(wc).paddingBottom) / 2 + 1; };
      /* as many as fit: the last one shown may be cut to 2 lines (with …)
         rather than dropped, so the card fills up; a single one may go
         down to 1 line */
      var over = function () { return defs.getBoundingClientRect().bottom > cbot(); };
      var vis;
      var place = function () {
        for (vis = Math.min(lis.length, WMAX()); vis >= 1; vis--) {
          lis.forEach(function (li, i) { li.style.display = i < vis ? '' : 'none'; li.style.webkitLineClamp = ''; });
          var last = lis[vis - 1], ok = !over();
          /* the last one may go down to 1 line (…) so a little room still shows it (Nov 3) */
          for (var l2 = 3; !ok && l2 >= 1; l2--) { last.style.webkitLineClamp = String(l2); ok = !over(); }
          if (ok) break;
        }
        if (vis < 1) { vis = 1; lis.forEach(function (li, i) { li.style.display = i < 1 ? '' : 'none'; }); lis[0].style.webkitLineClamp = '1'; }
      };
      /* Nov 3 (Toby, folded Fold): when the next meaning is a few pixels
         short, the lines and gaps tighten a little, kept only if that
         shows one more meaning */
      /* lines shown = how much of the meanings can be read; tighter
         spacing is kept only when it shows more lines (Nov 3, Toby: the
         second meaning had one line with room for most of another) */
      var shown = function () {
        var lh = parseFloat(getComputedStyle(defs).lineHeight) || 17, n = 0;
        lis.forEach(function (li) { if (li.style.display !== 'none') n += Math.round(li.getBoundingClientRect().height / lh); });
        return n;
      };
      wc.classList.remove('snug'); place();
      var fullAll = vis === Math.min(lis.length, WMAX()) && !lis[vis - 1].style.webkitLineClamp;
      if (!fullAll) {
        var n0 = shown(); wc.classList.add('snug'); place();
        if (shown() <= n0) { wc.classList.remove('snug'); place(); }
      }
      if (more) { var left = total - vis; more.textContent = '+' + left + ' more'; more.style.display = left > 0 ? '' : 'none'; }
    } else if (def) {
      def.style.display = ''; def.style.webkitLineClamp = '';
      /* clipped = the Read more button (or the definition) runs past the card's bottom edge */
      var clipped = function () {
        var cb = wc.getBoundingClientRect().bottom - parseFloat(getComputedStyle(wc).paddingBottom) + 1;
        var rm = wc.querySelector('.rm'), last = rm || def;
        return last.getBoundingClientRect().bottom > cb || (rm && def.getBoundingClientRect().bottom > rm.getBoundingClientRect().top);
      };
      /* Nov 3 (Toby: "+2 more" went missing on the phone): the
         definition gets shorter first, a line at a time. Only if it still
         doesn't fit does the part of speech step aside, and the "+2 more"
         count always stays. */
      var pt = wc.querySelector('.pos .pt'); if (pt) pt.style.display = '';
      for (var ln = 4; ln >= 2 && clipped(); ln--) def.style.webkitLineClamp = String(ln);
      if (clipped() && pt) pt.style.display = 'none';
      if (clipped()) def.style.webkitLineClamp = '1';
      if (clipped()) def.style.display = 'none';
    }
    /* Nov 24 (Toby): "Also inside" comes back where it fits without making
       any card taller or cutting anything off; pills that would wrap to a
       second row become "+N" (the ASL pill always stays) */
    var wi = wc && wc.querySelector('.hh-win');
    if (wi) {
      var wb = [getComputedStyle(a).gridTemplateRows, a.getBoundingClientRect().height];
      homeEl.classList.remove('nowin');
      var pills = [].slice.call(wi.querySelectorAll('.ch > span:not(.pl)')), pl = wi.querySelector('.ch > .pl'), hid = 0;
      var row1 = function () { var t0 = wi.querySelector('.ch > span:not([hidden])').offsetTop; return ![].some.call(wi.querySelectorAll('.ch > span:not([hidden])'), function (p) { return p.offsetTop > t0 + 2; }); };
      var wok = function () {
        var wpb0 = parseFloat(getComputedStyle(wc).paddingBottom) || 0, wcr0 = wc.getBoundingClientRect(), abr0 = a.getBoundingClientRect();
        var wcut = [].some.call(a.children, function (c) { return c.getBoundingClientRect().bottom > abr0.bottom + 1; });
        return !wcut && rowsOk(getComputedStyle(a).gridTemplateRows, wb[0]) && Math.abs(abr0.height - wb[1]) <= 1 && wi.getBoundingClientRect().bottom <= wcr0.bottom - wpb0 / 2 + 1;
      };
      /* the grid's rows may stay or get shorter (a meaning stepped aside for
         the pills), never taller (Nov 25) */
      var rowsOk = function (now, was) {
        /* laptop layout (Dec 1): Word Nerd's row may grow, the Den row below
           gives up the room (it never goes under its 248px) */
        if (now === was || homeEl.classList.contains('dkden')) return true;
        var n = now.split(' ').map(parseFloat), w = was.split(' ').map(parseFloat);
        return n.length === w.length && n.every(function (v, i) { return !(v > w[i] + 1); });
      };
      var fold = function (p) { p.hidden = true; hid++; pl.hidden = false; pl.textContent = '+' + hid; };
      var tryPills = function () {
        pills.forEach(function (p) { p.hidden = false; }); pl.hidden = true; hid = 0;
        for (var pk = pills.length - 1; pk > 0 && !row1(); pk--) { if (!pills[pk].classList.contains('hi')) fold(pills[pk]); }
        /* Nov 24 (Toby): the first pill may fold into "+N more" too, as
           long as the ASL pill is still there to show */
        if (!row1() && pills[0] && !pills[0].classList.contains('hi') && wi.querySelector('.ch > span.hi:not([hidden])')) fold(pills[0]);
        return row1() && wok();
      };
      wi.classList.remove('line', 'side');
      /* the label over the pills; if that's too tall, the label beside them
         (Nov 24, Toby: laptops and the iPad mini sideways had lost the pills
         and the ASL icon to the one-line fallback). Still too tall: the
         pills win over a second or third meaning in the list (the "More
         meanings" pill says there are more) */
      var both = function () { wi.classList.remove('side'); if (tryPills()) return true; wi.classList.add('side'); if (tryPills()) return true; wi.classList.remove('side'); return false; };
      var ok2 = both();
      if (!ok2) {
        var lis = [].slice.call(wc.querySelectorAll('.defs li')).filter(function (li) { return li.offsetParent; }), cut2 = [];
        for (var li2 = lis.length - 1; li2 > 0 && !ok2; li2--) { lis[li2].style.display = 'none'; cut2.push(lis[li2]); ok2 = both(); }
        if (!ok2) cut2.forEach(function (li) { li.style.display = ''; });
      }
      if (!ok2) {
        /* no room for pills: one line of words instead ("Also inside
           Cousins · Roots · ASL sign", cut with … if long) */
        wi.classList.add('line'); pills.forEach(function (p) { p.hidden = false; }); pl.hidden = true;
        if (!wok()) { wi.classList.remove('line'); homeEl.classList.add('nowin'); }
      }
      /* Nov 27 (Toby): "+N more" counts any meaning the pills stepped in for */
      var wmo = wc.querySelector('.pos .more');
      if (wmo && wc.classList.contains('multi')) {
        var wtot = (HOME.word && HOME.word.n) || 0, wvis = [].filter.call(wc.querySelectorAll('.defs li'), function (li) { return li.style.display !== 'none'; }).length;
        wmo.textContent = '+' + (wtot - wvis) + ' more'; wmo.style.display = wtot - wvis > 0 ? '' : 'none';
      }
    }
    /* Dec 6 (Toby, iPad mini sideways: the meaning went missing): on the
       laptop layout the meaning was hidden while the row was still short,
       then the pills were let in and grew the row. The meaning comes
       first: it gets another try (one line), and if it still doesn't fit
       the pills go to one line, then step aside, before it does. */
    if (homeEl.classList.contains('dkden') && def && !wide && def.style.display === 'none') {
      var wcl = function () {
        var cb = wc.getBoundingClientRect().bottom - parseFloat(getComputedStyle(wc).paddingBottom) + 1;
        return [def, wi].some(function (k) { return k && k.offsetParent && k.getBoundingClientRect().bottom > cb; });
      };
      def.style.display = ''; def.style.webkitLineClamp = '1';
      if (wcl() && wi && !homeEl.classList.contains('nowin')) {
        wi.classList.remove('side'); wi.classList.add('line'); pills.forEach(function (p) { p.hidden = false; }); pl.hidden = true;
        if (wcl()) { wi.classList.remove('line'); homeEl.classList.add('nowin'); }
      }
      if (wcl()) def.style.display = 'none';
    }
    /* Dec 1 (Toby: the 4th and 5th posts went missing on the laptop):
       Word Nerd's pills make its row taller, and so the Recent Geekouts
       card beside it, so the extra posts are counted again once they're in */
    if (homeEl.classList.contains('dkden')) addRows();
    /* phones (Nov 25): the ASL pill and "+N more" step aside when the
       card has no room left for them (a short phone like the iPhone SE) */
    var wph = homeEl.querySelector('.hh-word .hh-wph');
    if (wph) {
      wph.hidden = false;
      var wpc = wph.closest('.hh-word');
      if (wph.offsetParent && wph.getBoundingClientRect().bottom > wpc.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(wpc).paddingBottom) || 0) / 2 + 1) wph.hidden = true;
      /* then "+N more" still shows, beside the part of speech ("Verb +3 more") */
      var wpos = wpc.querySelector('.pos'), wpm = wpos && wpos.querySelector('.wpm'), wpl = wph.querySelector('span:last-child:not(.hi)');
      if (wpm) wpm.parentNode.removeChild(wpm);
      if (wph.hidden && wpos && wpl && !wpos.querySelector('.more')) wpos.insertAdjacentHTML('beforeend', '<span class="more wpm">' + esc(wpl.textContent) + '</span>');
    }
    /* Word Nerd's example sentence shows on every screen where it fits under the meanings without making the
       card taller or cutting anything off (Nov 6, Toby: a one-meaning word
       left the card half empty) */
    var wx = wc && wc.querySelector('.wex');
    if (wx) {
      /* hidden so far: it may come back only if no card changes size (on a
         laptop its row may grow a little, as long as nothing below is cut
         off). Already shown (the laptop layout sized its rows with it): it
         stays if it fits */
      var base = null;
      if (homeEl.classList.contains('noex')) {
        base = [wc.getBoundingClientRect().height, a.getBoundingClientRect().height];
        homeEl.classList.remove('noex');
      }
      var rt = wx.querySelector('.rt'), wpb = parseFloat(getComputedStyle(wc).paddingBottom) || 0;
      var fits = function () {
        var wcr = wc.getBoundingClientRect(), abr = a.getBoundingClientRect();
        var cut = innerHeight > 520 && [].some.call(a.children, function (c) { return c.getBoundingClientRect().bottom > abr.bottom + 1; });
        return getComputedStyle(wx).display !== 'none' && (!base || (DKMQ.matches || Math.abs(wcr.height - base[0]) <= 1) && Math.abs(abr.height - base[1]) <= 1) &&
          wx.getBoundingClientRect().bottom <= wcr.bottom - wpb / 2 + 1 && !cut;
      };
      /* the whole line, or cut to 3, 2 or 1 lines (…) so a little room still shows it */
      var ok = false;
      /* one line only where the card is wide enough to read a real phrase */
      for (var cl = 0; cl <= (wx.clientWidth >= 280 ? 3 : 2) && !ok; cl++) {
        if (rt) { rt.classList.toggle('cl', cl > 0); rt.style.webkitLineClamp = cl ? String(4 - cl) : ''; }
        ok = fits();
      }
      if (!ok) { if (rt) { rt.classList.remove('cl'); rt.style.webkitLineClamp = ''; } homeEl.classList.add('noex'); }
    }
  }

  /* ---------- welcome card (Nov 29, Toby, mockups v300-v315) ----------
     The first time someone opens the home screen: who Toby is, the apps to
     start with, the bunny and the Directory, Start reading / About me, the
     Classic switch. Closing it leaves a small "New here?" button by the
     greeting that opens it again. "Don't show this again" (or the button's
     own x) puts both away for good, in that browser.
       hutch-welcome  (none) not seen yet   seen  closed, button stays
                      off    put away for good */
  var WDESC = {
    about: 'Who I am', archive: 'Every post, by month', blog: 'Every post, newest first',
    calendar: 'Posts by the day', contact: 'Send me a message', den: 'What I’m watching and reading',
    directory: 'Every page in one place', follow: 'Ways to keep up with me', knowember: 'A November blogging challenge',
    memories: 'Old photos on their day', mb: 'My profile, to follow me there', now: 'What I’m up to these days',
    photos: 'My photos', pulse: 'My blog’s stats', settings: 'Sky, fonts and theme', surprise: 'A random post',
    words: 'A word I’ve learned, most days', uses: 'The gear and apps I use', longroad: 'How I got here',
    tinkering: 'What changed on the site', colophon: 'How this site is built', chipotle: 'My go-to order'
  };
  var WSTART = ['blog', 'den', 'pulse', 'memories'];
  var guideEl = null;
  /* the app guide: every app on the home screen or in All apps, A to Z,
     each one opening its app */
  function appGuide() {
    if (!guideEl) {
      var keys = Object.keys(APPS).filter(function (k) { return !NOHOME[k] && WDESC[k]; })
        .sort(function (a, b) { return APPS[a][0].localeCompare(APPS[b][0]); });
      guideEl = sheet('hutch-guide', '<h2 class="hx-gd-h">What each app does</h2><div class="hx-scroll"><ul class="hx-gd">' + keys.map(function (k) {
        var a = APPS[k], inner = '<span class="hx-gd-i">' + tile(k) + '</span><span class="hx-gd-t"><b>' + esc(a[0]) + '</b><span>' + esc(WDESC[k]) + '</span></span>';
        var ext = a[2] && /^https?:/.test(a[2]) ? ' target="_blank" rel="noopener"' : '';
        return '<li>' + (a[2] ? '<a href="' + esc(a[2]) + '"' + ext + '>' + inner + '</a>' : '<button type="button" data-sheet="' + k + '">' + inner + '</button>') + '</li>';
      }).join('') + '</ul></div>');
      guideEl.setAttribute('aria-label', 'What each app does');
    }
    openSheet(guideEl, '.hx-close');
  }
  var wCard = null, wScrim = null, wChip = null, wBack = null;
  function welcomeChip() {
    if (wChip || !homeEl || ls('hutch-welcome') === 'off') return;
    var sg = homeEl.querySelector('.hh-status .hh-sg'); if (!sg) return;
    wChip = el('<span class="hh-new"><button type="button" class="hh-new-go" aria-label="New here?" title="New here?">' + ic('help', 2.2) + '<span class="t">New here?</span></button>' +
      '<button type="button" class="hh-new-x" aria-label="Don’t show New here again" title="Don’t show again">' + ic('close', 2.4) + '</button></span>');
    sg.appendChild(wChip);
    wChip.querySelector('.hh-new-go').addEventListener('click', function () { welcomeOpen(this); });
    wChip.querySelector('.hh-new-x').addEventListener('click', function () { ls('hutch-welcome', 'off'); wChip.remove(); wChip = null; homeEl.classList.remove('wnew'); homeEl.style.removeProperty('--wnw'); brandFit(); });
    if (homeEl.classList.contains('dkden')) brandFit();
  }
  function welcomeClose(go) {
    if (!wCard) return;
    var off = wCard.querySelector('#hh-wl-dont').checked;
    ls('hutch-welcome', off ? 'off' : 'seen');
    var c = wCard, sc = wScrim; wCard = wScrim = null;
    document.removeEventListener('keydown', welcomeKey);
    if (off) { if (wChip) { wChip.remove(); wChip = null; } }
    else welcomeChip();
    /* Dec 1 (Toby): closing the card, it shrinks into the "New here?"
       button, which then glows, so people see where to find it again.
       Not when it's put away for good, when a link in it was used, or
       when the device asks for less motion (it just fades, as before) */
    var gb = !off && !go && wChip && wChip.querySelector('.hh-new-go'), tr = gb && gb.getBoundingClientRect();
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    sc.classList.remove('on');
    if (gb && tr.width && c.animate && !still) {
      var cr = c.getBoundingClientRect();
      var dx = (tr.left + tr.width / 2) - (cr.left + cr.width / 2), dy = (tr.top + tr.height / 2) - (cr.top + cr.height / 2);
      var sk = Math.max(tr.width / cr.width, 0.04);
      c.style.transformOrigin = '50% 50%'; c.style.pointerEvents = 'none';
      /* the words fade out first and only the card's shape travels, which
         the browser can move smoothly (Dec 1, Toby: "not smooth") */
      c.classList.add('fly');
      /* Dec 1 (Toby: "it did not zoom in to the icon"): an even move the
         whole way, so the eye can follow it to the button, and the card
         stays solid until it's nearly there */
      /* starting from where the card already sits: on wider screens it's
         centered with its own translate(-50%,-50%), kept under the move */
      var base = getComputedStyle(c).transform; if (!base || base === 'none') base = '';
      var to = 'translate(' + dx + 'px,' + dy + 'px) ' + base + ' scale(' + sk + ')';
      var an = c.animate([{ transform: base || 'none', opacity: 1 }, { opacity: 1, offset: 0.8 }, { transform: to, opacity: 0.35 }],
        { duration: 750, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
      var ch = wChip, done = function () {
        c.remove(); sc.remove();
        if (ch) { ch.classList.remove('hi'); void ch.offsetWidth; ch.classList.add('hi'); setTimeout(function () { ch.classList.remove('hi'); }, 1900); }
      };
      an.onfinish = done; setTimeout(function () { if (c.parentNode) done(); }, 1100);
    } else {
      c.classList.remove('on');
      setTimeout(function () { c.remove(); sc.remove(); }, 260);
    }
    if (go) return;
    var f = wBack && document.body.contains(wBack) ? wBack : wChip && wChip.querySelector('.hh-new-go');
    if (f) f.focus();
  }
  function welcomeKey(e) {
    if (e.key === 'Escape') { welcomeClose(); return; }
    if (e.key !== 'Tab' || !wCard) return;
    var f = [].filter.call(wCard.querySelectorAll('a[href],button,input'), function (x) { return x.offsetParent; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  function welcomeOpen(from) {
    if (wCard || !homeEl) return;
    wBack = from || null;
    var av = PAGE.avatar || 'https://tobygeeksout.micro.blog/uploads/2026/tobyavatartrans.png';
    var apps = WSTART.filter(function (k) { return APPS[k]; }).map(function (k) {
      return '<a class="hh-wl-app" href="' + esc(APPS[k][2]) + '"><span class="hh-wl-ai">' + tile(k) + '</span><span class="hh-wl-at"><b>' + esc(APPS[k][0]) + '</b><span>' + esc(WDESC[k]) + '</span></span></a>';
    }).join('');
    wScrim = el('<div class="hh-wl-scrim" aria-hidden="true"></div>');
    wCard = el('<div class="hh-wl" role="dialog" aria-modal="true" aria-labelledby="hh-wl-h">' +
      '<button type="button" class="hh-wl-x" aria-label="Close">' + ic('close', 2.4) + '</button>' +
      '<div class="hh-wl-hd"><img class="hh-wl-face" src="' + esc(av) + '" alt=""><div><div class="hh-wl-tag">Welcome</div><h2 class="hh-wl-h" id="hh-wl-h" tabindex="-1">Hi, I’m Toby.</h2></div></div>' +
      '<p class="hh-wl-p">This is my blog, set up like a home screen full of apps and widgets. I call it Hutch. I write about tech, movies and TV, the words I learn, and whatever’s on my mind.</p>' +
      '<div class="hh-wl-sub">Apps to start with</div><div class="hh-wl-apps">' + apps + '</div>' +
      '<button type="button" class="hh-wl-more">See what every app does <span aria-hidden="true">›</span></button>' +
      /* the bunny tip is for phones and tablets: on a computer apps open in
         windows, which close back to home (Dec 13) */
      '<ul class="hh-wl-tips">' + (DESK.matches ? '' : '<li><span class="hh-wl-bun" aria-hidden="true"><span class="hx-rab">' + RABBIT + '</span><span class="hh-wl-badge">' + ic('house', 2.4) + '</span></span><span>In any app, tap <b>the bunny</b> to come back home.</span></li>') +
      (APPS.directory ? '<li><span class="hh-wl-ai sm" aria-hidden="true">' + tile('directory') + '</span><span><a href="' + esc(APPS.directory[2]) + '"><b>Directory</b></a> has every page in one place.</span></li>' : '') +
      /* Dec 13 (Toby): on a computer, a word about the windows */
      (DESK.matches ? '<li><span class="hh-wl-ai sm hh-wl-wins" aria-hidden="true">' + ic('wrestore', 2) + '</span><span>On a computer, apps open in <b>windows</b>. Keep up to three open at once, and <b>−</b> tucks one into the dock. When a window covers the dock, move your mouse to the bottom edge and the dock slides up.</span></li>' : '') + '</ul>' +
      '<div class="hh-wl-row"><a class="hh-wl-go" href="' + esc(APPS.blog[2]) + '">' + ic('doc', 2.2) + 'Start reading</a><a class="hh-wl-ab" href="' + esc(APPS.about[2] || '/about/') + '">About me</a></div>' +
      '<p class="hh-wl-cl">Prefer a regular blog? <a href="' + esc(classicURL()) + '">Switch to Copper Ridge</a></p>' +
      '<label class="hh-wl-dont"><input type="checkbox" id="hh-wl-dont"> Don’t show this again</label></div>');
    document.body.appendChild(wScrim); document.body.appendChild(wCard);
    void wCard.offsetWidth; wScrim.classList.add('on'); wCard.classList.add('on');
    wScrim.addEventListener('click', function () { welcomeClose(); });
    wCard.querySelector('.hh-wl-x').addEventListener('click', function () { welcomeClose(); });
    wCard.querySelector('.hh-wl-more').addEventListener('click', function () { welcomeClose(true); appGuide(); });
    /* a link out (an app, About, Classic) closes the card the same way */
    wCard.addEventListener('click', function (e) { if (e.target.closest('a[href]')) welcomeClose(true); });
    document.addEventListener('keydown', welcomeKey);
    setTimeout(function () { var h = wCard && wCard.querySelector('#hh-wl-h'); if (h) h.focus({ preventScroll: true }); }, 60);
  }
  /* Dec 1 (Toby): snow on the mountains' peaks while his Snow fall plugin
     is on (baseof.html loads tgo-flakes.js only then), so it comes and
     goes with the falling snow */
  function snowCaps() {
    /* ...and not when the reader turned the snow off (Settings, Dec 2) */
    var on = function () { if (homeEl) homeEl.classList.toggle('snow', !!document.querySelector('script[src*="tgo-flakes"], snow-fall') && ls('tgo-snow') !== 'off'); };
    on(); document.addEventListener('DOMContentLoaded', on); window.addEventListener('load', on);
  }
  /* Dec 1 (Toby): the bunny on the mountain says "Hey!", like the rabbit
     on the Traditional home page: once a day, a little hop and a bubble
     in Caveat to his left for a few seconds. It waits while the welcome
     card is open, so a first-time visitor sees it after closing it. */
  function hey() {
    if (!homeEl || isEmbed) return;
    var KEY = 'hutch-rabbit-greet', last = Number(ls('hutch-rabbit-greet') || 0);
    if (Date.now() - last < 864e5) return;
    var f = document.createElement('link'); f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap'; document.head.appendChild(f);
    var go = function () {
      if (wCard) { setTimeout(go, 900); return; }
      var bun = homeEl.querySelector('.hh-bunny'), r = bun && bun.getBoundingClientRect();
      if (!r || !r.width || getComputedStyle(homeEl.querySelector('.hh-ridgebox')).display === 'none') return;
      ls(KEY, String(Date.now()));
      var hr = homeEl.getBoundingClientRect(), b = el('<span class="hh-hey" aria-hidden="true">Hey!</span>');
      homeEl.appendChild(b);
      /* on his right, the side his face is on (Dec 1, Toby); on his left
         only where the screen's edge is in the way, never on a card */
      var bx = r.right + 9, by = r.top + r.height * 0.3 - b.offsetHeight / 2;
      if (bx + b.offsetWidth > window.innerWidth - 6) { bx = r.left - b.offsetWidth - 9; b.classList.add('lf'); }
      [].forEach.call(homeEl.querySelectorAll('.hh-area > *, .hh-bottom, .hh-handle'), function (c) {
        var q = c.getBoundingClientRect(); if (!q.width || !q.height) return;
        if (bx < q.right + 4 && bx + b.offsetWidth > q.left - 4 && by < q.bottom + 4 && by + b.offsetHeight > q.top - 4) by = Math.max(by, q.bottom + 6);
      });
      if (by > r.top + r.height * 0.5) b.classList.add('lo');
      b.style.left = Math.round(bx - hr.left) + 'px';
      b.style.top = Math.round(by - hr.top) + 'px';
      bun.classList.add('hop');
      requestAnimationFrame(function () { b.classList.add('on'); });
      setTimeout(function () { b.classList.remove('on'); bun.classList.remove('hop'); }, 4600);
      setTimeout(function () { b.remove(); }, 5200);
    };
    setTimeout(go, 1400);
  }
  function welcome() {
    if (!homeEl || isEmbed) return;
    var st = ls('hutch-welcome');
    if (st === 'off') return;
    if (st === 'seen') { welcomeChip(); return; }
    /* after the boot screen, when it plays */
    setTimeout(function () { welcomeOpen(); }, document.getElementById('hutch-boot') ? 2300 : 700);
  }

  /* Nov 29 (Toby): on laptops, the first visit of the day, a short line
     types itself out after the greeting, stays a moment, then fades (phones
     have the boot screen). Not while the welcome card is speaking, and not
     for readers who turn motion off. */
  function hello() {
    if (!homeEl || isEmbed || calm || !DESK.matches) return;
    var st = ls('hutch-welcome');
    if (st !== 'seen' && st !== 'off') return;
    var today = new Date().toDateString();
    if (ls('hutch-hello-day') === today) return;
    var sg = homeEl.querySelector('.hh-status .hh-sg');
    if (!sg) return;
    ls('hutch-hello-day', today);
    var line = 'Movies, tech, words, and whatever\u2019s on my mind.', k = 0;
    var t = el('<span class="hh-typed" aria-hidden="true"><span class="tx"></span><i></i></span>'), tx = t.querySelector('.tx');
    sg.insertBefore(t, sg.querySelector('.hh-new'));
    setTimeout(function step() {
      tx.textContent = line.slice(0, ++k);
      if (k < line.length) { setTimeout(step, 45); return; }
      t.classList.add('done');
      setTimeout(function () { t.classList.add('gone'); setTimeout(function () { t.remove(); }, 700); }, 4000);
    }, 900);
  }

  function boot(force) {
    if (!force) {
      var today = new Date().toDateString();
      if (calm || ls('hutch-boot-day') === today) return;
      /* Nov 3 (Toby: "a splash, then another splash"): opened from the
         phone's home screen icon, the phone already shows its own launch
         screen, so Hutch skips its boot screen there (Settings > Show it
         again still plays it). */
      if (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen)').matches) return;
      /* Nov 5 (Toby): the desktop doesn't need a boot screen, only phones
         and the Fold do. Desktop = a mouse or trackpad on a wide screen. */
      if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) return;
      ls('hutch-boot-day', today);
    }
    var avatar = PAGE.avatar || 'https://tobygeeksout.micro.blog/uploads/2026/tobyavatartrans.png';
    /* 70s or Modern logo, day or night, the same as the desktop home
       screen and the Classic header (Nov 5, Toby: "Boot screen should use
       if it is 70 or modern") */
    var is70 = de.classList.contains('fonts-70s'), up = 'https://tobygeeksout.micro.blog/uploads/2026/';
    var logo = DARK ? (is70 ? up + 'night-v2-toby-geeks-out-new-logo-1500-x-600-px.png' : up + 'sunset-toby-geeks-out-new-logo.png')
                    : (is70 ? up + 'toby-geeks-out-newest-v2-logo-1500-x-600-px.png' : up + 'tobygeeksoutlogonew.png');
    var b = el('<div id="hutch-boot" aria-hidden="true"><img class="face" src="' + esc(avatar) + '" alt=""><img class="logo" src="' + logo + '" alt=""><div class="os">Hutch OS</div><div class="bar"><i></i></div></div>');
    if (homeEl) { var cs = getComputedStyle(homeEl); ['--sky1', '--sky2', '--ht'].forEach(function (v) { b.style.setProperty(v, cs.getPropertyValue(v)); }); }
    document.body.appendChild(b);
    setTimeout(function () { b.classList.add('gone'); }, 1500);
    setTimeout(function () { b.remove(); }, 2100);
  }

  /* ---------- app frame ---------- */
  /* The browser's address bar takes the color of whatever sits at the top
     of the page (Nov 2, Toby): the sky on the home screen, the app bar in
     an app (Den dark, Photos white, Word Nerd cream...). The Traditional
     sky script re-colors it every minute, so Hutch keeps one theme-color
     tag, watches it, and puts its own color back. */
  var tcWant = null, tcMeta = null;
  function hex(c) {
    var m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return c;
    var v = m[1].split(',').map(function (x) { return parseFloat(x); });
    if (v.length > 3 && v[3] === 0) return null;
    return '#' + v.slice(0, 3).map(function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function setBarColor(c) {
    if (!c) return;
    tcWant = c;
    if (!tcMeta) {
      var all = document.querySelectorAll('meta[name="theme-color"]'); tcMeta = all[0];
      for (var i = 1; i < all.length; i++) all[i].parentNode.removeChild(all[i]);
      if (!tcMeta) { tcMeta = document.createElement('meta'); tcMeta.name = 'theme-color'; document.head.appendChild(tcMeta); }
      tcMeta.removeAttribute('media');
      if (window.MutationObserver) new MutationObserver(function () {
        [].forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { if (m !== tcMeta) m.parentNode.removeChild(m); });
        if (tcWant && tcMeta.getAttribute('content') !== tcWant) tcMeta.setAttribute('content', tcWant);
      }).observe(document.head, { attributes: true, subtree: true, childList: true, attributeFilter: ['content'] });
    }
    if (tcMeta.getAttribute('content') !== c) tcMeta.setAttribute('content', c);
  }

  /* Leaving the page (back arrow or Home): show it at once and ignore
     more taps while the next page loads, so a second tap can't skip two
     pages back (Nov 2, Toby: "slow or do I have to tap twice?"). Cleared
     if the page comes back from the browser's back/forward cache. */
  /* btn: the button that was tapped. Only that one lights up (Nov 3,
     Toby: swiping lit the back arrow pink though he never touched it) */
  function leaving(btn) {
    if (de.classList.contains('hx-leaving')) return true;
    de.classList.add('hx-leaving');
    if (btn && btn.classList) btn.classList.add('tapped');
    setTimeout(function () { de.classList.remove('hx-leaving'); if (btn && btn.classList) btn.classList.remove('tapped'); }, 4000);
    return false;
  }
  /* how long the back list was when this page loaded: anything added
     after (an embedded frame, a sheet) is skipped by the back arrow */
  var L0 = history.length, fromBF = false;
  /* Nov 11 (Toby: the back arrow in Archive would not go home): the back
     arrow used to count the steps added inside this page and jump back
     over all of them, even after some were already undone (a folder or a
     sheet opened and closed), so it jumped too far or went nowhere. Every
     step made inside the page now carries its own depth (_hd), so the
     arrow knows exactly how far the page before this one is. */
  var HD = 0, pushes = 0;
  try { HD = (history.state && history.state._hd) || 0; } catch (e) {}
  (function () {
    function stamp(st, d) { var o = {}; if (st && typeof st === 'object') for (var k in st) o[k] = st[k]; o._hd = d; return o; }
    try {
      var ps = history.pushState, rs = history.replaceState;
      history.pushState = function () { var a = [].slice.call(arguments); HD++; pushes++; a[0] = stamp(a[0], HD); return ps.apply(history, a); };
      history.replaceState = function () { var a = [].slice.call(arguments); a[0] = stamp(a[0], HD); return rs.apply(history, a); };
    } catch (e) {}
    window.addEventListener('popstate', function (e) { HD = (e.state && e.state._hd) || 0; }, true);
  })();
  try { var nv = performance.getEntriesByType('navigation')[0]; fromBF = !!nv && nv.type === 'back_forward'; } catch (e) {}
  window.addEventListener('pageshow', function (e) {
    de.classList.remove('hx-leaving');
    [].forEach.call(document.querySelectorAll('#hutch-bar .tapped'), function (b) { b.classList.remove('tapped'); });
    if (e.persisted) fromBF = true;
  });

  /* the nearest screen behind this one in the back list that isn't a post */
  function isPostURL(u) { try { return /^\/\d{4}\/\d{2}\/\d{2}\//.test(new URL(u, location.href).pathname); } catch (e) { return false; } }
  function appBehind() {
    try {
      if (!window.navigation || !navigation.entries || !navigation.currentEntry) return null;
      var ents = navigation.entries(), cur = navigation.currentEntry.index;
      for (var i = cur - 1; i >= 0; i--) if (ents[i] && ents[i].url && !isPostURL(ents[i].url)) return ents[i];
    } catch (e) {}
    return null;
  }

  function buildFrame() {
    var k = appForPage(), a = APPS[k] || APPS.blog;
    var isPost = PAGE.type === 'post' && PAGE.kind === 'page';
    var hasTitle = isPost || isBlogApp;
    var name = a[3] || a[0];
    if (k === 'archive' && path.indexOf('/categories/') === 0 && PAGE.title) name = PAGE.title;
    if (k === 'blog' && !isPost && path !== '/' && PAGE.title) name = PAGE.title;
    /* the app's icon and name open that app's main screen (Nov 3, Toby);
       on a post, that's the Blog list */
    var appHome = a[2] && !/^https?:/.test(a[2]) ? a[2] : null;
    var bar = el('<header id="hutch-bar" role="banner">' +
      '<button type="button" class="hb-btn hb-back" aria-label="Back">' + ic('back') + '</button>' +
      (appHome ? '<a class="hb-app" href="' + esc(appHome) + '" aria-label="' + esc(a[0]) + ': main screen">' : '<div class="hb-app">') +
        '<span class="hb-tile hx-full">' + art(k) + '</span><div class="hb-names"><span class="hb-name">' + esc(name) + '</span>' +
        (hasTitle ? '<span class="hb-title">' + esc(isPost ? PAGE.title || '' : '') + '</span>' : '') + '</div>' + (appHome ? '</a>' : '</div>') +
      (hasTitle ? '<span class="hb-pct">0%</span>' : '') +
      (isBlogApp ? '<button type="button" class="hb-btn hb-expand" aria-label="Full screen" title="Full screen">' + ic('expand') + '</button>' : '') +
      /* no search button here (Nov 2, Toby): inside an app it read as
         "search this app", but it searched the whole site. Hutch Search
         lives on the home screen; Word Nerd and Archive have their own. */
      /* the rabbit is Home; a little house badge says so (Nov 3, Toby:
         "people don't know they can tap the logo to go home") */
      /* Aa text size (Dec 15): the Blog app (the feed's size, or the posts'
         while one is open), the Den, Photos, Word Nerd and a post by itself. Memories adds its own
         (memories.js) */
      (isPost || isBlogApp || { den: 1, photos: 1, words: 1 }[k] === 1 ? '<button type="button" class="hb-btn hb-ts" aria-label="Text size" title="Text size" aria-haspopup="dialog" aria-expanded="false"><span aria-hidden="true">Aa</span></button>' : '') +
      '<a class="hb-btn hb-home" href="/" aria-label="Home" title="Home"><span class="hx-rab">' + RABBIT + '</span><span class="hb-hbadge" aria-hidden="true">' + ic('house', 2.4) + '</span></a>' +
      (hasTitle ? '<span class="hb-prog"></span>' : '') + '</header>');
    document.body.insertBefore(bar, document.body.firstChild);
    var tsB = bar.querySelector('.hb-ts'); if (tsB) tsB.addEventListener('click', function () { tsMenu(tsB, { rows: isPost || k === 'den' || (isBlogApp && de.classList.contains('hbl-reading')) ? ['post'] : ['tl'] }); });
    /* Dec 15 (Toby: "den home page i think it should not change at all, only
       den posts itself"): the Den's shelves keep their size, so its Aa shows
       only while a movie, show or book is open, and sets the posts' size */
    if (tsB && k === 'den' && window.MutationObserver) {
      var denT = 0, denAa = function () {
        var v = document.querySelector('.hx-den .hxd-detail:not(.off) .dx') || document.querySelector('.hx-den .hxd-list:not(.off) .rdet .dx');
        var on = !!(v && v.offsetHeight);
        if (tsB.classList.contains('off') === on) { tsB.classList.toggle('off', !on); if (!on && tsBtn === tsB) tsClose(); }
      };
      tsB.classList.add('off');
      new MutationObserver(function () { clearTimeout(denT); denT = setTimeout(denAa, 150); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    var appLink = bar.querySelector('a.hb-app');
    if (appLink) appLink.addEventListener('click', function (e) {
      var u = new URL(appLink.href);
      if (u.pathname + u.search === location.pathname + location.search) { e.preventDefault(); window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); var lf = document.querySelector('.hbl-left'); if (lf) lf.scrollTop = 0; return; }
      if (de.classList.contains('hx-leaving')) { e.preventDefault(); return; }
      /* from a post, the Blog list opens with this post lit */
      if (isPost) try { sessionStorage.setItem('hutch-lastpost', location.pathname); } catch (er) {}
      leaving(appLink);
    });
    bar.querySelector('.hb-back').addEventListener('click', function () {
      /* On a post, back never goes to another post (Nov 3, Toby: "swipe
         takes care of older and newer"): it goes straight to the app
         screen you came from (the Blog list, Photos, Word Nerd, the home
         screen), skipping any posts in between, as you left it. Opened
         from outside the site, it goes to the Blog list. */
      if (isPost) {
        var tgt = appBehind();
        if (de.classList.contains('hx-leaving')) { location.href = tgt ? tgt.url : APPS.blog[2]; return; }
        leaving(this);
        if (tgt && window.navigation && navigation.traverseTo) {
          var g = false;
          window.addEventListener('pagehide', function () { g = true; }, { once: true });
          try { navigation.traverseTo(tgt.key); } catch (er) { location.href = tgt.url; return; }
          setTimeout(function () { if (!g && document.visibilityState === 'visible') location.href = tgt.url; }, 1200);
          return;
        }
        if (!window.navigation || !navigation.entries) { /* older browsers: the usual way below */ de.classList.remove('hx-leaving'); }
        else { location.href = APPS.blog[2]; return; }
      }
      var same = false;
      try { same = document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
      /* a second tap while waiting never gets ignored: it goes straight back */
      if (leaving(this)) { location.href = same ? document.referrer : '/'; return; }
      if (!(same && history.length > 1)) { location.href = '/'; return; }
      /* skip any steps inside this page (an open photo, a Den list) and go
         to the page before it */
      try {
        if (window.navigation && navigation.entries && navigation.currentEntry) {
          var ents = navigation.entries(), ci = navigation.currentEntry.index, here = location.pathname + location.search;
          for (var j = ci - 1; j >= 0; j--) {
            var eu = new URL(ents[j].url);
            if (eu.pathname + eu.search !== here) {
              var gone1 = false;
              window.addEventListener('pagehide', function () { gone1 = true; }, { once: true });
              navigation.traverseTo(ents[j].key);
              var back1 = ents[j].url;
              setTimeout(function () { if (!gone1 && document.visibilityState === 'visible') location.href = back1; }, 1200);
              return;
            }
          }
        }
      } catch (er) {}
      /* steps inside this page that are still behind us (HD), plus any
         an embedded frame added (the back list grew without our own steps) */
      var extra = HD + (fromBF ? 0 : Math.max(0, history.length - L0 - pushes));
      if (extra > 0) {
        var gone0 = false;
        window.addEventListener('pagehide', function () { gone0 = true; }, { once: true });
        history.go(-(extra + 1));
        setTimeout(function () { if (!gone0 && document.visibilityState === 'visible') location.href = document.referrer; }, 1200);
        return;
      }
      /* Nov 3 (Toby: back on a post "gets stuck" behind a dimmed page):
         history.back() can land on a step inside this same page (a sheet,
         a #link, a step the browser kept) and never leave. If that happens,
         or nothing has left after a moment, go to the page we came from. */
      var gone = false, tries = 0;
      function away() { gone = true; }
      function stay() {
        if (gone) return;
        if (tries++ < 3) { history.back(); return; }
        location.href = document.referrer;
      }
      window.addEventListener('pagehide', away, { once: true });
      window.addEventListener('popstate', function pop() { setTimeout(stay, 60); });
      history.back();
      setTimeout(function () { if (!gone && document.visibilityState === 'visible') location.href = document.referrer; }, 1200);
    });
    bar.querySelector('.hb-home').addEventListener('click', function (e) { if (de.classList.contains('hx-leaving')) e.preventDefault(); else { ls('hutch-home-tip', '9'); leaving(this); } });
    /* first few app opens: a small "Home" bubble under the rabbit, until
       the reader has used it once */
    var tipN = +(ls('hutch-home-tip') || 0);
    if (tipN < 3 && !isEmbed) {
      ls('hutch-home-tip', String(tipN + 1));
      var tip = el('<div class="hb-tip" role="status">Tap the bunny for Home</div>');
      bar.appendChild(tip);
      setTimeout(function () { tip.classList.add('on'); }, 500);
      setTimeout(function () { tip.classList.remove('on'); setTimeout(function () { tip.remove(); }, 400); }, 4500);
      tip.addEventListener('click', function () { tip.remove(); });
    }
    /* custom_footer.html writes an inline !important padding-top on <main>
       for the Traditional header (32px once the header is hidden). Pages
       that pad themselves (posts, the newsletter reader) get 0 and keep it;
       everything else clears the app bar instead, every time it is re-set. */
    var main = document.getElementById('main-content');
    if (main && !isBlogApp && !document.querySelector('.post-header, .newsletter-single')) {
      var want = 'calc(var(--h-bar) + 20px)';
      var fixPad = function () { if (main.style.getPropertyValue('padding-top') !== want || main.style.getPropertyPriority('padding-top') !== 'important') main.style.setProperty('padding-top', want, 'important'); };
      fixPad();
      new MutationObserver(fixPad).observe(main, { attributes: true, attributeFilter: ['style'] });
    }
    var h1 = isPost ? document.querySelector('.post-header-title') : null;
    var pct = bar.querySelector('.hb-pct'), prog = bar.querySelector('.hb-prog'), ticking = false;
    function onScroll() {
      ticking = false;
      var y = window.scrollY || de.scrollTop;
      bar.classList.toggle('scrolled', y > 4);
      if (!isPost) return;
      var past = h1 ? h1.getBoundingClientRect().bottom < 56 : y > 160;
      bar.classList.toggle('titled', past);
      var body = document.querySelector('.post-content, .e-content, article') || document.body;
      var r = body.getBoundingClientRect(), total = r.height - innerHeight + 120;
      var p = total > 0 ? Math.min(100, Math.max(0, Math.round((-r.top + 60) / total * 100))) : 100;
      pct.textContent = p + '%';
      prog.style.width = p + '%';
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    /* App modules (hutch-apps.js): each app registers itself on
       window.HutchApps under its key (words, den, photos, ...). If this
       page belongs to one, it gets the bar, its data and the helpers. */
    function syncBar() { var c = hex(getComputedStyle(bar).backgroundColor); if (c) setBarColor(c); }
    syncBar();
    requestAnimationFrame(syncBar);
    setTimeout(syncBar, 400);
    if (window.MutationObserver) new MutationObserver(function () { requestAnimationFrame(syncBar); })
      .observe(de, { attributes: true, attributeFilter: ['class', 'style'] });
    bar.addEventListener('transitionend', syncBar);

    /* Each app's code and styles load only on its own page (Nov 5, Toby:
       speed). head.html and baseof.html load the right ones from the
       address; an app found another way (a renamed About page from the
       menu) fetches its part here first. */
    var MODFILE = { den: 'den', photos: 'photos', memories: 'memories', words: 'words', calendar: 'calendar', archive: 'archive', now: 'now', about: 'small', contact: 'small', follow: 'small' }; /* Uses: Toby's Classic page as is (Nov 8) */
    /* Nov 18 (Toby, mockup v168): an app opened from a Blog card's link
       (Open in Den, Open in Word Nerd). The app shows "Blog" on the Back
       button while the next Back goes to the Blog. */
    var fromBlog = false;
    try { var rf = document.referrer ? new URL(document.referrer) : null; fromBlog = !!rf && rf.origin === location.origin && rf.pathname === '/' && /[?&]app=blog\b/.test(rf.search); } catch (e) {}
    function backTo(t) {
      var b = bar.querySelector('.hb-back'); if (!b) return;
      var s = b.querySelector('.hb-blbl');
      if (t) {
        if (!s) { s = el('<span class="hb-blbl"></span>'); b.appendChild(s); }
        s.textContent = t; b.classList.add('hb-lbl'); b.setAttribute('aria-label', 'Back to ' + t);
      } else if (s) { s.parentNode.removeChild(s); b.classList.remove('hb-lbl'); b.setAttribute('aria-label', 'Back'); }
    }
    function runApp(mod) {
      try {
        mod({
          key: k, app: a, bar: bar, page: PAGE, data: J('hutch-app-data'), path: path,
          ic: ic, art: art, esc: esc, el: el, ls: ls, phase: PHASE, dark: DARK, calm: calm, md: mdLink,
          own: function () { de.classList.add('hutch-own'); }, /* hide the Traditional page */
          openSheet: openSheet, closeSheet: closeSheet,
          swipe: addSwipe, /* the same older / newer swipe as posts (Nov 3) */
          arrows: addArrows,
          fromBlog: fromBlog, backTo: backTo
        });
      } catch (err) { de.classList.remove('hutch-own'); if (window.console) console.error('Hutch app ' + k, err); }
    }
    var mod = window.HutchApps && window.HutchApps[k];
    if (!isBlogApp) {
      if (mod) runApp(mod);
      else if (MODFILE[k]) {
        var mf = MODFILE[k], base = (window.hxBase || '/'), v = window.hxVer || '';
        if (!document.querySelector('link[data-hxmod="' + mf + '"]')) document.head.appendChild(el('<link rel="stylesheet" data-hxmod="' + mf + '" href="' + base + 'css/hx/' + mf + '.css?' + v + '">'));
        var sc = document.createElement('script'); sc.src = base + 'js/hx/' + mf + '.js?' + v;
        sc.onload = function () { var m2 = window.HutchApps && window.HutchApps[k]; if (m2) runApp(m2); };
        document.head.appendChild(sc);
      }
    }
  }

  /* ---------- Blog app (/?app=blog), Nov 14 (Toby, mockups v136-v140) ----------
     A feed of every post from the last 30 days, newest first: titled
     posts, micros, reviews, Watch Logs, Currently Reading / Watching
     posts and Word Nerd words. Only real posts; day-to-day watching from
     Trakt stays in the Den and on the home screen.
       Header: avatar, name, the same cycling tagline as Classic
         (window.tgoTaglines, custom_footer.html), About me.
       Tabs: All / Posts (titled) / Micros / Photos (posts with pictures).
       More (in the bar): Series and the main categories; a pick filters
         the feed ("Showing: X" with an X to clear it), still in Blog.
       Cards: date and category on top (no name: it's his blog). Reviews,
         reading / watching posts and Watch Logs get "Open in Den", words
         get "Open in Word Nerd". Every card ends with "Reply", or "View
         replies" when Micro.blog says the post has a conversation (one
         request for the whole feed). Both open the post at #replies.
         Nov 22 (Toby, mockups v176-v189): a review, a book and a word
         open in the Den or Word Nerd when tapped (a label on the card
         names the app; no "Open in..." buttons); the date opens the
         original post (no Permalink button); Reply only where the card
         shows the whole post; "View replies" is now "2 replies".
       A photo opens a viewer inside Blog; "See all photos" opens Photos.
     Layouts:
       phone / upright: one column; a card opens the post itself.
       840-1199 wide and sideways (Fold, TCL, iPad mini): the feed on the
         left, the post on the right (the real post page in a pane).
       1200+ wide and sideways (laptops, iPad Pro): three columns. Left:
         you, the Show list, follow links. Middle: the feed, or the post
         with "Back to the feed" and Newer / Older. Right: Categories and
         Series. Only the middle changes. */
  function buildBlog() {
    var TL = HOME.tl || [], ME = HOME.me || {}, CATS = HOME.cats || [], ARCH = HOME.arch || [];
    de.classList.add('hutch-blog');
    var tab = 'all', cat = null, sel = null, full = false, conv = {};
    /* Dec 15: ?show=micro (the Home screen's "new micros" line) opens on that tab */
    /* and the "Showing: Micros" bar says how to get back to everything (Dec 15,
       Toby: "how do they know to go back to the full timeline?"), until
       another tab is picked */
    var fromShow = false;
    (function () { var m = location.search.match(/[?&]show=(posts|micro|photos|reel)\b/); if (m) { tab = m[1]; fromShow = true; } })();
    /* Dec 12 (Toby: "when Winter in Focus is over on the 19th remove it from
       that list, it is already under Prompts I joined"): a challenge with an
       end date leaves the list the day after it ends (the reader's own
       date). Its page and its row in Prompts I joined stay. */
    var CH_END = { winterinfocus: '2026-12-19' };
    var today0 = (function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })(new Date());
    var SERIES = CATS.filter(function (c) {
      if (!/blaugust|blogvent|100\s*days|winterinfocus/i.test(c.n)) return false;
      for (var k in CH_END) if (new RegExp(k, 'i').test(String(c.n).replace(/\s+/g, '')) && today0 > CH_END[k]) return false;
      return true;
    }); /* Dec 2: Blogvent joins the Series list. Dec 12 (Toby): so does #WinterinFocus, and the list is called Challenges */
    var MAINCATS = CATS.filter(function (c) { return SERIES.indexOf(c) < 0; }).slice(0, 8);
    var aboutU = APPS.about[2] || '/about/', den = APPS.den[2] || '/watching/', wordsU = APPS.words[2] || '/categories/word-of-the-day/';
    var av = ME.av || PAGE.avatar || ((document.querySelector('link[rel="icon"]') || {}).href || '');
    /* Nov 14 (Toby: "Blog opens longer than before"): his avatar file is
       about 280 KB, and the Blog header now shows it. Micro.blog's own
       resizer hands back a 200px copy, plenty for a 56px circle. */
    if (/^https?:\/\//.test(av) && av.indexOf('cdn.micro.blog/photos/') < 0) av = 'https://cdn.micro.blog/photos/200x/' + encodeURIComponent(av);
    /* Nov 14 (Toby, v141): the Toby Geeks Out! logo tops the "you" box,
       the same day / night pair as the About app and the Classic header.
       Blog and About are the only apps that carry the logo. */
    var is70 = de.classList.contains('fonts-70s'), upl = 'https://tobygeeksout.micro.blog/uploads/2026/';
    var LOGO = DARK ? (is70 ? upl + 'night-v2-toby-geeks-out-new-logo-1500-x-600-px.png' : upl + 'sunset-toby-geeks-out-new-logo.png')
                    : (is70 ? upl + 'toby-geeks-out-newest-v2-logo-1500-x-600-px.png' : upl + 'tobygeeksoutlogonew.png');
    var logoImg = '<img class="hbl-logo" src="' + LOGO + '" alt="' + esc(PAGE.site || 'Toby Geeks Out!') + '" width="1500" height="600" decoding="async">';
    var tg = (window.tgoTaglines && window.tgoTaglines[0]) || '';
    /* Nov 24 (Toby, v214): Reel and Remote, his movie and TV posts; the
       tabs on phones say "Watch" (the fourth item; Nov 25, Toby: shorter) */
    var TABS = [['all', 'All', 'everything'], ['posts', 'Posts', 'with a title'], ['micro', 'Micros', 'short notes'], ['photos', 'Photos', 'posts with pictures'], ['reel', 'Reel and Remote', 'movies and TV', 'Watch']];
    var I = {
      more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
      reply: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
      big: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
      den: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 21h6"/>',
      word: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6"/>',
      mem: '<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><rect x="7" y="6.5" width="10" height="9" rx=".5"/>',
      chev: '<path d="M9 6l6 6-6 6"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>',
      photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
      tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3" fill="currentColor"/>',
      pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
      open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
      hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10V5.5a1.5 1.5 0 0 1 3 0V13c0 4-2.5 7-6 7-2.7 0-4.2-1.4-5.5-3.6L3.8 13.6a1.5 1.5 0 0 1 2.5-1.6L8 14"/>'
    };
    function sv(k, w) { return '<svg viewBox="0 0 24 24" fill="' + (k === 'more' ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; }

    var wrap = el('<div id="hutch-blog">' +
      '<aside class="hbl-side l" aria-label="About and show">' +
        /* Nov 15 (Toby, v155): set up like the Photos app: the avatar at
           Photos' size beside the Toby Geeks Out! logo, which takes the
           name's place (his name stays on the About page); no logo on top */
        '<div class="hbl-box hbl-me"><div class="hbl-row">' + (av ? '<img class="hbl-av" src="' + esc(av) + '" alt="">' : '') + '<div class="hbl-who">' + logoImg +
          '<p class="hbl-tg tgo-tagline-cycle" aria-live="polite">' + esc(tg) + '</p></div></div>' +
          '<a class="hbl-lnk" href="' + esc(aboutU) + '">About me' + sv('chev', 2.4) + '</a></div>' +
        /* Dec 6 (Toby, mockup v2-read-buttons): Readdown, the clean reader for
           the last two weeks (/reader/), right under About and in the warm
           accent, so it gets noticed */
        '<div class="hbl-box hbl-rdbox"><a class="hbl-rd" href="/reader/"><span class="rdt"><svg class="rdm" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg><span>Readdown</span></span>' + sv('chev', 2.4) + '<small>Read the last two weeks, clean.</small></a></div>' +
        '<div class="hbl-box"><h4>Show</h4><div class="hbl-show" role="group" aria-label="Show">' + TABS.map(function (t) { return '<button type="button" data-f="' + t[0] + '"><span>' + t[1] + '</span><small>' + t[2] + '</small></button>'; }).join('') + '</div></div>' +
        /* Nov 14 (Toby, v141): one row that opens the Follow app, which
           already has every way to follow; the icons hint at what's there */
        (APPS.follow ? '<div class="hbl-box"><a class="hbl-follow" href="' + esc(APPS.follow[2]) + '"><span>Follow along</span><span class="fic" aria-hidden="true">' +
          (ME.fm || []).map(function (f) { return f.ic || ''; }).join('') + (ME.fx || []).join('') + '</span>' + sv('chev', 2.4) + '</a></div>' : '') +
      '</aside>' +
      '<div class="hbl-left">' +
        '<div class="hbl-head"><div class="hbl-row"><a class="hbl-me1" href="' + esc(aboutU) + '" aria-label="About me">' + (av ? '<img class="hbl-av" src="' + esc(av) + '" alt="">' : '') + '</a>' +
          '<div class="hbl-who">' + logoImg + '<p class="hbl-tg tgo-tagline-cycle" aria-live="polite">' + esc(tg) + '</p></div>' +
          '<a class="hbl-lnk" href="' + esc(aboutU) + '">About me' + sv('chev', 2.4) + '</a></div></div>' +
        '<div class="hbl-tabs" role="tablist" aria-label="Show">' + TABS.map(function (t) { return '<button type="button" role="tab" data-f="' + t[0] + '">' + (t[3] || t[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="hbl-filt" hidden><span>Showing: <b></b></span><button type="button" class="hbl-fx" aria-label="Show everything again" title="Show everything again"><span class="hbl-fxt">Show everything</span>' + sv('x', 2.2) + '</button></div>' +
        ''+'<a class="hbl-pin" href="/reader/"><span class="pi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/></svg></span><span class="t"><small>Pinned</small><span>Prefer plain reading? The last two weeks, clean, in <b>Readdown</b></span></span>'+sv('chev', 2.4)+'</a>'+'<div class="hbl-tl"></div></div>' +
      '<div class="hbl-right"><div class="hbl-pbar"><button type="button" class="hbl-pback">' + ic('back') + '<span>Back to the feed</span></button>' +
        '<span class="hbl-pnav"><button type="button" data-d="1">' + ic('back', 2.4) + '<span>Newer</span></button><button type="button" data-d="-1"><span>Older</span>' + ic('fwd', 2.4) + '</button></span></div></div>' +
      '<aside class="hbl-side r" aria-label="Categories and series">' +
        /* Dec 12 (Toby: "categories can be pills instead of a list, so Community
           prompts can be shown without scrolling on 13 inch and up laptops"):
           a category is a pill with its name and count */
        '<div class="hbl-box"><h4>Categories</h4><div class="hbl-cats hbl-pills">' + MAINCATS.map(function (c) { return '<button type="button" data-cat="' + esc(c.n) + '" aria-label="' + esc(c.n) + ', ' + c.c + ' post' + (c.c === 1 ? '' : 's') + '"><span>' + esc(c.n) + '</span><small>' + c.c + '</small></button>'; }).join('') + '</div>' +
          '<a class="hbl-lnk" href="' + esc(APPS.archive[2] || '/archive/') + '">See all categories' + sv('chev', 2.4) + '</a></div>' +
        (SERIES.length ? '<div class="hbl-box"><h4>Challenges</h4><div class="hbl-cats">' + SERIES.map(function (c) { var in1 = serIcon(c) + '<span class="t"><span>' + esc(c.n) + '</span><small>' + c.c + ' post' + (c.c === 1 ? '' : 's') + '</small></span>'; return '<a class="hbl-ser" href="' + esc(seriesU(c)) + '">' + in1 + sv('chev', 2.4) + '</a>'; }).join('') + '</div></div>' : '') +
        /* Dec 7 (Toby, mockup v1-blog-hero): his new Community Prompts page,
           under Series (no count, so it never goes stale) */
        '<div class="hbl-box hbl-cpbox"><h4>Community prompts</h4><div class="hbl-cats"><a class="hbl-ser hbl-cp" href="/community-prompts/"><span class="hh-tile hbl-cpt" aria-hidden="true">' + sv('hand', 2) + '</span><span class="t"><span>Prompts I joined</span><small>My take, and everyone else\'s</small></span>' + sv('chev', 2.4) + '</a></div></div>' +
      '</aside></div>');
    document.body.appendChild(wrap);
    var list = wrap.querySelector('.hbl-tl'), right = wrap.querySelector('.hbl-right'), left = wrap.querySelector('.hbl-left');
    var filt = wrap.querySelector('.hbl-filt');
    /* a single photo holds a little room until it loads, then takes its own height */
    var bar = document.getElementById('hutch-bar'), expandBtn = bar.querySelector('.hb-expand');
    /* More, in the bar, before Home */
    var moreBtn = el('<button type="button" class="hb-btn hb-more" aria-label="More: categories and series" title="Categories and series">' + sv('more') + '<span>More</span></button>');
    bar.insertBefore(moreBtn, bar.querySelector('.hb-home'));
    function catRows(L) { return L.map(function (c) { return '<button type="button" class="hbl-opt" data-cat="' + esc(c.n) + '"><span>' + esc(c.n) + '</span><small>' + c.c + '</small></button>'; }).join(''); }
    /* a series opens its own page (Blaugust's lives in the Blaugust app):
       its posts are mostly older than the feed's 30 days */
    /* Dec 3 (Toby): Blogvent opens his Blogvent 2026 page and gets its snow globe, like Blaugust */
    function serApp(c) { var k = /blaugust/i.test(c.n) ? 'blaugust' : /blogvent/i.test(c.n) ? 'blogvent' : /winterinfocus/i.test(c.n) ? 'winterinfocus' : ''; return k && APPS[k] && APPS[k][2] ? k : ''; }
    function seriesU(c) { var k = serApp(c); return k ? APPS[k][2] : c.u; }
    /* Nov 14 (Toby, v141): a series opens somewhere else, so it gets an arrow; Blaugust also gets its app icon */
    function serIcon(c) { var k = serApp(c); return k ? tile(k) : /winterinfocus/i.test(c.n) ? '<span class="hh-tile hbl-wft" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg></span>' : '<span class="hbl-noic" aria-hidden="true"></span>'; }
    /* Dec 12 (Toby: "it is better to refer to the page instead of tag or
       category in the Blog app because of 30 days"): the timeline only holds
       the last 30 days, so a challenge always opens its page. One without a
       page of its own yet (#WinterinFocus) opens its tag page, every post */
    function seriesRows(L) { return L.map(function (c) { return '<a class="hbl-opt ser" href="' + esc(seriesU(c)) + '">' + serIcon(c) + '<span>' + esc(c.n) + '</span><small>' + c.c + '</small>' + sv('chev', 2.4) + '</a>'; }).join(''); }
    var moreSheet = sheet('hbl-more', '<div class="hx-scroll hbl-sh">' +
      (SERIES.length ? '<h4>Challenges</h4>' + seriesRows(SERIES) : '') +
      /* Dec 7 (Toby): Community Prompts where there's no third column */
      '<h4>Community prompts</h4><a class="hbl-opt ser cp" href="/community-prompts/"><span class="hh-tile hbl-cpt" aria-hidden="true">' + sv('hand', 2) + '</span><span>Prompts I joined</span>' + sv('chev', 2.4) + '</a>' +
      '<h4>Categories</h4>' + catRows(MAINCATS) +
      '<a class="hbl-opt all" href="' + esc(APPS.archive[2] || '/archive/') + '">See all categories' + sv('chev', 2.4) + '</a></div>');
    moreBtn.addEventListener('click', function () { openSheet(moreSheet); });

    /* Nov 26 (Toby): the big iPad Pro held upright (1000+ wide, 1100+ tall)
       gets the same two columns as sideways tablets: your column and the
       feed, Categories and Series in More (hbl-mid, since mq3 is sideways only) */
    var mq2 = window.matchMedia('(min-width: 840px) and (orientation: landscape), (min-width: 1000px) and (min-height: 1100px) and (orientation: portrait)');
    var mq3 = window.matchMedia('(min-width: 1200px) and (min-height: 600px) and (orientation: landscape)');
    /* Nov 14 (Toby, v144): every sideways screen 840+ wide (Fold, TCL,
       iPads, laptops) uses the laptop layout: your column, the feed, and a
       post opens in the feed's place. Under 1200 (or a short screen) there
       is no room for Categories and Series, so they stay in More (hbl-mid). */
    function three() { return mq2.matches; }
    function two() { return false; }
    function paned() { return mq2.matches; } /* a post opens beside or inside the feed, not as its own page */

    /* ---- dates: "Today at 11:40 AM", "Yesterday at...", "Nov 11" ---- */
    function dayDiff(iso) { if (!iso) return 99; var t = new Date(), a = new Date(iso + 'T12:00:00'), b = new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12); return Math.round((b - a) / 864e5); }
    function when(x) {
      var dd = dayDiff(x.iso), y = new Date().getFullYear();
      var d = dd === 0 ? 'Today' : dd === 1 ? 'Yesterday' : x.d + (x.y && +x.y !== y ? ', ' + x.y : '');
      return d + (x.tm && (dd <= 1 || x.k === 'm') ? ' at ' + x.tm : '');
    }
    function stars(r) { r = +r || 0; var s = ''; for (var i = 1; i <= 5; i++) s += r >= i ? '★' : r >= i - 0.5 ? '½' : '☆'; return s; }
    /* Nov 15 (Toby): reviews open in the Den and words in Word Nerd; every
       other card (reading, watching, Watch Logs, micros, posts) gets "Read
       the post". Older reading and watching posts may no longer be in the
       Den, so those cards don't send him there. */
    /* Nov 22 (Toby, mockup v190 C): "Read the post" is a rounded box with an arrow */
    function goLink(x, min) { return '<a class="hbl-kr" href="' + esc(x.u) + '" data-op="1">Read the post' + (min ? ' · ' + min + ' min' : '') + sv('chev', 2.4) + '</a>'; }
    function denLink(x) { return den + '#open=u-' + encodeURIComponent(x.u); }
    function wordLink(x) { return wordsU + '#w=' + encodeURIComponent(x.u); }
    /* Nov 22 (Toby, mockup v183): a review, a book in the Den, and a Word
       Nerd word belong to an app, so tapping the card opens it there (no
       "Open in..." button). A small label on the card names the app; the
       date opens the original post. */
    /* Nov 27 (Toby): an On This Day post opens on its Memories page, like
       Den and Word Nerd posts open in their apps (Memories finds it by its
       address; one Memories doesn't have, with no photo, opens the post) */
    var memU = (APPS.memories && APPS.memories[2]) || '/memories/';
    function isOtd(x) { return /^[^A-Za-z0-9]*On This Day\b/i.test(x.t || '') || (x.cs || [x.c]).some(function (c) { return /^on this day$/i.test(c || ''); }); }
    function appOf(x) { return x.k === 'wd' ? 'words' : x.k === 'rv' || (x.k === 'rd' && x.dn && x.dn.kind === 'Book') ? 'den' : isOtd(x) ? 'memories' : ''; }
    function appLink(x) { var a = appOf(x); return a === 'den' ? denLink(x) : a === 'words' ? wordLink(x) : a === 'memories' ? memU + '#post=' + encodeURIComponent(x.u) : ''; }
    /* a word whose post has more than its card (v179 B+A): the chips */
    function wordIn(x) {
      var w = x.wn || {}, L = (w.more ? ['More meanings'] : []).concat(w.in || []);
      return { L: L, na: +w.na || 0, sp: !!w.sp, more: !!(L.length || w.na || w.sp || w.pm) };
    }
    /* v176 / v177: Reply only on a card that shows the whole post: a
       micro (Show more opens it in place), a Watch Log, a short post, a
       word with nothing more, a book's progress update. Elsewhere people
       reply after reading, in the post or in its app. */
    function whole(x) {
      if (x.cut) return false;
      return x.k === 'm' || x.k === 'wl' || (x.k === 'p' && !x.mo) || (x.k === 'wd' && !wordIn(x).more) || (x.k === 'rd' && x.dn && x.dn.kind === 'Book');
    }
    /* Nov 22 (Toby): a post with a check-in shows its place, the same pill
       as the Photos app (a link to the map when there is one) */
    function place(x, cls, ext) {
      if (!x.ln) return '';
      var inner = sv('pin', 2) + '<span>' + esc(x.ln) + '</span>' + (ext && x.lu ? sv('open', 2) : '');
      return x.lu ? '<a class="' + cls + '" href="' + esc(x.lu) + '" target="_blank" rel="noopener" aria-label="' + esc(x.ln + ', open the map') + '">' + inner + '</a>' : '<span class="' + cls + '">' + inner + '</span>';
    }
    /* the micro's first photo as a small snapshot with a paper clip (wide
       cards only, by CSS). Only his own uploads: not a video's picture,
       On This Day prints or Winter in Focus stamps */
    /* Dec 15 (Toby: "the clip does not look like it is clipped"; mockup
       v336, "YES!"): the clip grips the photo's top edge. The front loop
       and the rounded end are on top; the back wire (.mclp-b) sits behind
       the photo, so it only shows above the white edge */
    var MCLIP = '<svg class="mclp-b" viewBox="0 0 28 76" aria-hidden="true"><path d="M6 14V66" fill="none" stroke="#4E535C" stroke-width="3.8" stroke-linecap="round"/><path d="M6 14V66" fill="none" stroke="#A9AEB6" stroke-width="2.2" stroke-linecap="round"/></svg>' +
      '<svg class="mclp" viewBox="0 0 28 76" aria-hidden="true"><path d="M12 22V58a5 5 0 0 0 10 0V14a8 8 0 0 0-16 0" fill="none" stroke="#5F6570" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 22V58a5 5 0 0 0 10 0V14a8 8 0 0 0-16 0" fill="none" stroke="#C9CED6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.4 15.5a6.6 6.6 0 0 1 4.2-6" fill="none" stroke="#F4F6F8" stroke-width="1" stroke-linecap="round"/></svg>';
    /* Dec 27, 2026 (Toby: photos in micros load slowly): Micro.blog makes a
       smaller copy the first time anyone asks for that size (1 to 2 seconds),
       then keeps it. The cards used to ask for 600, 700 and 1200, sizes
       nothing else used. Now they share the Photos app's: 400 for the paper
       clip and blurs, 800 for phones and grids, 1200 for one big photo. */
    function pw(one) { return one && innerWidth >= 520 ? 1200 : 800; }
    function microSnap(x) {
      var im = x.imgs || [], u = im[0];
      if (!u || isOtd(x) || isWif(x) || !/cdn\.uploads\.micro\.blog|\/uploads\//.test(u) || (x.em || []).some(function (e) { return e.i === u; })) return '';
      var n = x.ni || im.length;
      return '<button type="button" class="hbl-pc mclip" data-pi="0" aria-label="' + (n > 1 ? 'Photo 1 of ' + n : 'Open the photo') + '"><img src="' + esc(hsz(u, 400)) + '" alt="" loading="lazy" decoding="async">' + (n > 1 ? '<em>+' + (n - 1) + '</em>' : '') + MCLIP + '</button>';
    }
    function pics(x) {
      var im = x.imgs || [], n = x.ni || im.length;
      if (!im.length) return '';
      var cls = im.length === 1 ? 'one' : im.length === 2 ? 'two' : 'many';
      /* Dec 12 (Toby, mockup v1-otd-print-timeline, an experiment): an On
         This Day post's one photo shows whole as a print, like in Memories
         (thin white border, tape on the top corners, a slight tilt, the
         orange date stamp from the day it was first shared), on a soft
         blurred copy of itself. His other photo posts stay as they are. */
      if (im.length === 1 && isOtd(x)) {
        var one = pics1(x, im, n);
        return '<div class="hbl-pics one hbl-otdp"><span class="hbl-obg" aria-hidden="true" style="background-image:url(&quot;' + esc(hsz(im[0], 400)) + '&quot;)"></span>' +
          '<span class="hbl-opr">' + one + otdStamp(x) + '</span></div>';
      }
      /* Dec 12 (Toby, mockup v1-photo-styles): a #WinterinFocus post's one
         photo is a postage stamp on an icy panel, with a postmark (the
         date, "Day 3 of 12", the prompt word); same as the post page
         (partials/wif-stamp.html) */
      /* Dec 13 (Toby: Day 6 had three photos and showed the plain grid):
         a post with more photos gets the stamp too, with its first photo,
         like the post page; tapping it still shows them all */
      if (isWif(x)) return wifPics(x, im.slice(0, 1), n);
      return '<div class="hbl-pics ' + cls + '">' + pics1(x, im, n) + '</div>';
    }
    var wifN = 0;
    function isWif(x) { return (x.tg || []).some(function (t) { return /^#winterinfocus$/i.test(t); }); }
    function wifPics(x, im, n) {
      var t = String(x.t || ''), d = /\bday\s+(\d{1,2})\b/i.exec(t), w = /[:\-\u2013\u2014]\s*([^:\-\u2013\u2014]+)$/.exec(t);
      var word = w ? w[1].replace(/[^\p{L}\p{N}' ]+/gu, '').trim() : '';
      /* Dec 12 (Toby: on a phone the date and the word spilled past the
         ring): the postmark is one SVG, the date curved along the top and
         the word along the bottom, the same as partials/wif-stamp.html */
      var pid = 'wpm' + (++wifN), wl = word.length, wfs = wl <= 10 ? 11 : wl <= 14 ? 9.5 : 8;
      if (wl > 18) word = word.slice(0, 17) + '…';
      var mid = d ? '<text x="50" y="49" text-anchor="middle" font-size="15" font-weight="800" letter-spacing=".6">DAY ' + d[1] + '</text><text x="50" y="63" text-anchor="middle" font-size="12.5" font-weight="800" letter-spacing=".6">OF 12</text>'
        : '<text x="50" y="49" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing=".5">WINTER</text><text x="50" y="62" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing=".5">IN FOCUS</text>';
      var pm = '<svg viewBox="0 0 100 100"><defs><path id="' + pid + '-t" d="M19 50A31 31 0 0 1 81 50"/><path id="' + pid + '-b" d="M13 50A37 37 0 0 0 87 50"/></defs>' +
        '<circle cx="50" cy="50" r="47" fill="#F4F8FC" fill-opacity=".92" stroke="currentColor" stroke-width="2.6"/><circle cx="50" cy="50" r="40.5" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
        '<g fill="currentColor" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif"><text font-size="8.5" font-weight="700" letter-spacing="1.1" text-anchor="middle"><textPath href="#' + pid + '-t" startOffset="50%">' + esc(String((x.d || '') + ' ' + (x.y || '')).toUpperCase().trim()) + '</textPath></text>' + mid + '</g>' +
        (word ? '<text fill="currentColor" font-size="' + wfs + '" font-style="italic" font-weight="700" font-family="Georgia,Times New Roman,serif" text-anchor="middle"><textPath href="#' + pid + '-b" startOffset="50%">' + esc(word) + '</textPath></text>' : '') + '</svg>';
      var flake = '<svg class="wif-flake" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg>';
      var waves = '<svg class="wif-waves" viewBox="0 0 96 44" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M0 8q8-6 16 0t16 0 16 0 16 0 16 0 16 0"/><path d="M0 22q8-6 16 0t16 0 16 0 16 0 16 0 16 0"/><path d="M0 36q8-6 16 0t16 0 16 0 16 0 16 0 16 0"/></svg>';
      return '<div class="hbl-pics one hbl-wifp">' + flake + '<span class="wif-stampw"><span class="wif-perf"><span class="wif-in">' + pics1(x, im, n) + '</span></span><span class="wif-pm' + (d && +d[1] === 12 ? ' is-final' : '') + '" aria-hidden="true">' + pm + '</span>' + waves + '</span></div>';
    }
    /* the date stamp: the post's date, less the "10 years ago" its words give */
    function otdStamp(x) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x.iso || ''); if (!m) return '';
      var w = /\b(\d{1,3})\s+years?\s+ago\b/i.exec((x.t || '') + ' ' + (x.x || '') + ' ' + String(x.xh || '').replace(/<[^>]*>/g, ' '));
      var yr = +m[1] - (w ? +w[1] : 0);
      return '<span class="hbl-ostamp" aria-hidden="true">\'' + String(yr).slice(-2) + ' ' + m[2] + ' ' + m[3] + '</span>';
    }
    function pics1(x, im, n) {
      return im.map(function (u, j) {
        var extra = j === 2 && n > 3 ? '<em>+' + (n - 3) + '</em>' : '';
        /* Nov 14 (Toby, v146): one photo shows whole; a tall one sits in a
           square (640px high at most) with a soft blur of itself in the gaps */
        /* Nov 29 (Toby): a small tag on a picture that isn't his own photo */
        var src = /(^|\/\/)images\.unsplash\.com\//i.test(u) ? 'Unsplash' : x.ai && x.ai.indexOf(u) > -1 ? 'AI-generated' : '';
        if (src) extra += '<span class="hbl-src">' + src + '</span>';
        /* Dec 9 (Toby, mockup v1-embed-label): a picture from an Instagram
           reel, a YouTube video and such says so in its corner, and opens
           it on that site */
        var em = (x.em || []).filter(function (e) { return e.i === u; })[0];
        if (em) return '<a class="hbl-pc hbl-pce" href="' + esc(em.u) + '" target="_blank" rel="noopener" aria-label="Watch on ' + esc(em.s) + ' (opens ' + esc(em.s) + ')"><img src="' + esc(hsz(u, pw(im.length === 1))) + '" alt="" loading="lazy" decoding="async">' + (j === 2 && n > 3 ? '<em>+' + (n - 3) + '</em>' : '') + '<span class="hbl-emb" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5l12.5 7.5L7 19.5z"/></svg>' + esc(em.s) + '</span></a>';
        return '<button type="button" class="hbl-pc" data-pi="' + j + '" aria-label="Photo ' + (j + 1) + ' of ' + n + '">' + (j === 0 ? '<span class="hbl-big" aria-hidden="true">' + sv('big', 2.2) + '</span>' : '') + '<img src="' + esc(hsz(u, pw(im.length === 1))) + '" alt="" loading="lazy" decoding="async">' + extra + '</button>';
      }).join('');
    }
    function inside(x) {
      var w = wordIn(x);
      if (!w.L.length && !w.na && !w.sp) return '';
      return '<div class="hbl-win"><span class="lbl">Also inside</span><span class="ch">' + w.L.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') +
        (w.na ? '<span class="hi">' + sv('hand', 1.8) + (w.na > 1 ? w.na + ' ASL signs' : 'ASL sign') + '</span>' : '') + (w.sp ? '<span>Spotted in</span>' : '') + '</span></div>';
    }
    function body(x) {
      var dn = x.dn || {}, h = '';
      if (x.k === 'wd' && x.wn) {
        var multi = (x.wn.m || []).length > 1;
        return '<div class="hbl-df"><div class="k">Word Nerd Alert</div><b>' + esc(x.wn.w) + '</b>' + (x.wn.pos ? '<i>' + esc(x.wn.pos) + '</i>' : '') +
          (x.wn.m || []).map(function (m, j) { return '<p>' + (multi ? '<span>' + (j + 1) + '</span>' : '') + esc(m) + '</p>'; }).join('') + inside(x) + '</div>';
      }
      if (x.k === 'wl' && x.wl && x.wl.it) {
        /* Nov 14 (Toby): each title with its small poster from the post */
        return '<div class="hbl-wl"><b>Watch Log</b>' + (x.wl.h ? '<small>' + esc(x.wl.h) + '</small>' : '') + '<ul>' +
          x.wl.it.map(function (w, j) { return '<li' + (j >= 5 ? ' hidden' : '') + '>' + (w.p ? '<img class="wp" src="' + esc(w.p) + '" alt="" loading="lazy" decoding="async">' : '<span class="wp"></span>') + '<span class="wt"><span class="t">' + esc(w.t) + '</span>' + (w.e ? '<span class="e">' + esc(w.e) + '</span>' : '') + '</span></li>'; }).join('') +
          '</ul>' +
          /* Nov 16 (Toby): the card is the whole Watch Log, so no "Read the post". The first 5
             show; Show more opens the rest right here (like a micro), and Permalink sits by Reply */
          (x.wl.it.length > 5 ? '<button type="button" class="hbl-rm hbl-wlm">Show more</button>' : '') + '</div>';
      }
      /* Nov 15 (Toby, v148 A): one Watching card for every Now Watching
         post: WATCHING, the show, "Season N · Episode N", a line of the
         story, Read the post, then the backdrop from the post (16:9). No
         backdrop: the poster sits on the left. */
      if (x.k === 'nw' && x.nw && x.nw.t) {
        var nw = x.nw, nbd = x.bd ? x.bd.replace(/(image\.tmdb\.org\/t\/p\/)(?:w1280|original)\//, '$1w780/') : '';
        var ncv = nbd ? '' : (nw.cv || '').replace(/(image\.tmdb\.org\/t\/p\/)(?:w500|w780|w1280|original)\//, '$1w342/');
        /* Nov 15 (Toby): the backdrop sits at the bottom, like reviews and photo posts */
        /* Dec 7 (Toby, mockup v1-blog-hero): the backdrop moved to the top
           of the card (hero(), in card()) */
        return '<div class="hbl-nw' + (ncv ? ' po' : '') + '">' +
          '<div class="nt">' + (ncv ? '<img class="po" src="' + esc(ncv) + '" alt="" loading="lazy" decoding="async">' : '') + '<div class="ntx"><span class="lab">Watching</span><b>' + esc(nw.t) + '</b>' +
          (nw.se ? '<small>' + esc(nw.se) + '</small>' : '') + (nw.syn ? '<p>' + esc(nw.syn) + '</p>' : '') + '</div></div></div>';
      }
      if ((x.k === 'rv' || x.k === 'rd') && dn.t) {
        var meta = [], kind = dn.kind === 'TV' ? 'TV' : dn.kind || '';
        if (x.k === 'rv') {
          if (kind) meta.push(kind === 'TV' && dn.season ? 'Season ' + dn.season : kind);
          if (dn.y) meta.push(dn.y);
          if (dn.who) meta.push(dn.who);
        } else if (kind === 'Book') {
          if (dn.who) meta.push('by ' + dn.who);
        } else if (dn.season) meta.push('Season ' + dn.season);
        var lab = x.k === 'rv' ? '' : kind === 'Book' ? 'Reading' : 'Watching';
        var prog = x.k === 'rd' && kind === 'Book' && dn.page ? '<small class="pg">Page ' + dn.page + (dn.total ? ' of ' + dn.total : '') + '</small>' +
          /* Jan 1, 2027 (Toby): the progress as a line with the percent at its end, like the Den */
          (dn.pct >= 0 && dn.total ? '<span class="pgb"><span class="tr" aria-hidden="true"><i style="width:' + Math.min(100, dn.pct) + '%"></i></span><em>' + dn.pct + '%</em></span>' : '') : '';
        var line = x.k === 'rv' ? (dn.sum || '') : '';
        /* Nov 14 (Toby): a review with a wide backdrop shows it whole at the
           bottom of the card; otherwise the poster or book cover sits on the
           left at its own shape, never cut to fit */
        /* Dec 7 (Toby, mockup v1-blog-hero): the backdrop is the big
           picture across the top of the card (hero()); a Watching post
           with one gets it too. Books keep the cover on the left. */
        var bd = heroSrc(x);
        var cov = bd ? '' : (dn.cover || '').replace(/(image\.tmdb\.org\/t\/p\/)(?:w500|w780|w1280|original)\//, '$1w342/');
        h = '<div class="hbl-rv' + (cov ? '' : ' nopo') + '">' + (cov ? '<img class="po" src="' + esc(cov) + '" alt="" loading="lazy" decoding="async">' : bd ? '' : '<span class="po"></span>') +
          '<div class="rt">' + (lab ? '<span class="lab">' + lab + '</span>' : '') + '<b>' + esc(dn.t) + '</b>' + (meta.length ? '<small>' + esc(meta.join(' · ')) + '</small>' : '') +
          (x.k === 'rv' ? '<span class="st" aria-label="' + (+dn.r || 0) + ' out of 5 stars">' + stars(dn.r) + '</span>' : '') + prog +
          (line ? '<p>' + esc(line) + '</p>' : '') + '</div></div>';
        /* Nov 15 (Toby): reading and watching cards keep "Read the post";
           a book in the Den's Currently reading also gets Open in Den */
        return h;
      }
      /* Nov 14 (Toby): micros and titled posts keep their own formatting
         (bold, italics, links, lists, quotes); a long micro folds at
         "Read more" */
      /* Dec 15 (Toby, mockups v325-v335): a micro is a typed note on
         paper inside its card, with a red MICRO stamp. On a wide card its
         photo is a small snapshot paper-clipped to the note's top right and
         the words wrap beside it; on a phone the note has no clip and the
         photo sits full width under it. A long one closes with a fade, no
         bottom edge, and "Show more" under the note. */
      if (x.m) {
        var sn = microSnap(x), mst = '<span class="mst" aria-hidden="true">Micro</span>';
        /* the snapshot first, then the stamp, so the photo's top lines up with the stamp's at the top right (Dec 15, Toby) */
        if (x.xh) return '<div class="hbl-tx hbl-mn"><div class="mnote"><div class="mbody"><div class="hbl-html mx fold">' + sn + mst + x.xh + '</div></div></div><button type="button" class="hbl-rm" hidden>Show more</button>' + place(x, 'hbl-loc', true) + '</div>' + pics(x);
        return '<div class="hbl-tx hbl-mn"><div class="mnote"><div class="mbody">' + sn + mst + '<p class="mx">' + esc(x.x) + '</p></div></div>' + (x.xf ? '<button type="button" class="hbl-rm">Show more</button>' : '') + place(x, 'hbl-loc', true) + '</div>' + pics(x);
      }
      /* Nov 22 (Toby, v199): a short post with a reblog box shows two lines,
         and Show more opens the rest here, box and all (like a micro). A
         longer one keeps its preview without the box. */
      if (x.xh && x.rb && !x.mo) return '<div class="hbl-tx"><h3>' + esc(x.t) + '</h3><div class="hbl-html mx fold two">' + x.xh + '</div><button type="button" class="hbl-rm" hidden>Show more</button>' + place(x, 'hbl-loc', true) + '</div>' + pics(x);
      var xh = x.xh && x.rb ? x.xh.replace(/<blockquote\b[^>]*class=["'][^"']*\breblog[\s\S]*?<\/blockquote>/gi, '') : x.xh;
      /* Dec 21 (Toby: "This is a short post. It seems silly to open to a
         single post when it is only few line to read after excerpt ...
         same with memories"): the rules for every card are now
           1. the whole post fits: it shows whole, no button
           2. the card holds the whole post but it runs long: Show more
              opens the rest right in the card (like a micro)
           3. the post has more than the card holds (more words, more than
              3 photos, a video or embed): Read the post opens its page
         A rule 2 card starts at the same height as before (about four
         lines), so it still fits on a 6.3 to 6.9 inch phone. A post of
         one long paragraph (over 1,000 letters) counts as rule 3. */
      if (xh && !x.mo && xh.replace(/<[^>]+>/g, '').length <= 1000) return '<div class="hbl-tx"><h3>' + esc(x.t) + '</h3><div class="hbl-html mx fold fx">' + xh + '</div><button type="button" class="hbl-rm" hidden>Show more</button>' + place(x, 'hbl-loc', true) + '</div>' + pics(x);
      return '<div class="hbl-tx"><h3>' + esc(x.t) + '</h3>' + (xh ? '<div class="hbl-html ex">' + xh + '</div>' : x.x ? '<p>' + esc(x.x) + '</p>' : '') + place(x, 'hbl-loc', true) + '</div>' + pics(x);
    }
    /* Nov 22 (Toby, v189): the Micro.blog timeline's words, "Reply" and
       "2 replies". "Replies" while the count is still on its way. */
    function rlab(v) { return v > 0 ? hxConv.label(v) : v ? 'Replies' : 'Reply'; }
    /* Dec 6 (Toby, mockup v2-read-buttons): every card offers the post in
       Readdown and, when the post is plain Markdown, in BonBon, after a
       small "or read in". They're extras: the title and the card still
       open the post (or the Den, Word Nerd or Memories). */
    function alts(x, lead) {
      var r = rdLink(x.u), m = mdLink(x.u);
      if (!r && !m) return '';
      return '<span class="hbl-alts"><span class="or">' + (lead ? 'or read in' : 'Or read in') + '</span>' +
        (r ? '<a class="hbl-a alt rd" href="' + esc(r) + '" aria-label="Read this post in Readdown, the clean reader">' + '<svg class="rdm" viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="2.5"/><path d="M5.5 12V4h2.8a2 2 0 0 1 0 4H5.5m2.8 0l2.4 4"/><path d="M16.5 4.5v6.2m-2.3-2.4l2.3 2.6 2.3-2.6"/></svg>' + '<span>Readdown</span></a>' : '') +
        (m ? '<a class="hbl-a alt bb" href="' + esc(m) + '" target="_blank" rel="noopener" aria-label="Read this post as Markdown in BonBon (opens in a new tab)">' + '<svg class="mdm" viewBox="0 0 208 128" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M15 0h178a15 15 0 0 1 15 15v98a15 15 0 0 1-15 15H15A15 15 0 0 1 0 113V15A15 15 0 0 1 15 0zM30 98V30h20l20 25 20-25h20v68H90V59L70 84 50 59v39zm125 0l-30-33h20V30h20v35h20z"/></svg>' + '<span>BonBon</span></a>' : '') + '</span>';
    }
    function actions(x) {
      /* Nov 22 (Toby, v183): no "Open in Den" / "Open in Word Nerd" (the card
         opens the app) and no Permalink (the date opens the post) */
      var v = conv[x.u], al = appLink(x), go = '';
      /* Dec 6 (Toby): no "See the full word / review / memory / book
         details" any more; the title and the card already go there */
      /* Nov 22 (Toby): "Read the post" moves down into this row too, in the
         same place as the cards' other buttons, above the divider line */
      if (!(al && appOf(x) === 'memories') && ((x.k === 'p' && (x.mo || x.cut)) || (x.k === 'm' && x.mo) || x.k === 'nw' || (x.k === 'rd' && !al))) go = goLink(x, x.k === 'p' ? (x.min || 1) : 0);
      var alt = alts(x, !!go);
      if (!v && !whole(x) && !go && !alt) return '';
      /* a Den or Word Nerd post: its conversation opens in the app (Nov 22, Toby) */
      return '<div class="hbl-act' + (go ? ' wgo' : '') + '">' + go + alt + (v || whole(x) ? '<a class="hbl-a rp' + (v ? ' vr' : '') + '" href="' + esc(al && appOf(x) !== 'memories' ? al : x.u + '#replies') + '"' + (al && appOf(x) !== 'memories' ? ' data-rapp="1"' : ' data-rp="1"') + '>' + sv('reply') + '<span>' + rlab(v) + '</span></a>' : '') + '</div>';
    }
    /* Dec 7 (Toby, mockup v1-blog-hero): a movie or TV card with a wide
       backdrop shows it big across the top, before the date and title
       (21:9 on wide screens, never taller than 250px; 16:9 on phones).
       Reviews, Now Watching and Watching posts; never books. */
    function heroSrc(x) {
      if (!x.bd || !(x.k === 'rv' || x.k === 'nw' || x.k === 'rd')) return '';
      if (x.dn && x.dn.kind === 'Book') return '';
      return x.bd.replace(/(image\.tmdb\.org\/t\/p\/)(?:w1280|original)\//, '$1w780/');
    }
    function hero(x) {
      var u = heroSrc(x);
      return u ? '<div class="hbl-hero"><img src="' + esc(u) + '" alt="" loading="lazy" decoding="async"></div>' : '';
    }
    /* Dec 9 (Toby, mockup v2-blog-tags): a post's hashtags as one quiet gray
       line above the card's buttons, long post or short: the first 3, then
       "+N" (tap it for the rest). A tag filters the timeline the way a
       category does ("Showing: #WinterinFocus"). */
    function tagLine(x) {
      var T = x.tg || []; if (!T.length) return '';
      var b = function (t) { return '<button type="button" class="hbl-tg" data-cat="' + esc(t) + '" aria-label="Show only posts tagged ' + esc(t) + '">' + esc(t) + '</button>'; };
      return '<div class="hbl-tags">' + T.slice(0, 3).map(b).join('<span class="d" aria-hidden="true">·</span>') +
        (T.length > 3 ? '<button type="button" class="hbl-tmore" aria-label="Show ' + (T.length - 3) + ' more tags">+' + (T.length - 3) + '</button><span class="hbl-trest" hidden>' + T.slice(3).map(function (t) { return '<span class="d" aria-hidden="true">·</span>' + b(t); }).join('') + '</span>' : '') + '</div>';
    }
    function card(x, i) {
      /* Nov 22 (Toby, mockup v191 B): the category wears a tag in a soft box, so it
         reads as a category (it shows that category's posts), not as the app */
      var c = x.c ? '<span class="hbl-dot" aria-hidden="true"> · </span><button type="button" class="hbl-cat" data-cat="' + esc(x.c) + '" aria-label="Show only ' + esc(x.c) + ' posts">' + sv('tag', 2) + '<span>' + esc(x.c) + '</span></button>' : '';
      var app = appOf(x), km = (x.k || (x.m ? 'm' : 'p')) === 'm';
      /* Dec 15 (Toby, mockups v331-v335: "if it is micro clearly we do not
         need a category to show that"): a micro's top row has a small red
         MICRO stamp instead of the category pill (it shows on phones; on
         wider cards the big stamp sits on the note) */
      if (km) c = '<span class="mst mst-s" aria-hidden="true">Micro</span>';
      return '<article tabindex="0" class="hbl-it k-' + (x.k || (x.m ? 'm' : 'p')) + (km && microSnap(x) ? ' mnsnap' : '') + (app ? ' app' : '') + (x.u === sel ? ' sel' : '') + (heroSrc(x) ? ' hero' : '') + '" data-i="' + i + '" data-u="' + esc(x.u) + '">' + hero(x) +
        '<div class="hbl-k"><span class="hbl-kl"><a class="hbl-dt" href="' + esc(x.u) + '" data-op="1" title="Open the post">' + sv('link', 2.2) + '<span>' + esc(when(x)) + '</span></a>' + c + '</span>' +
        (app ? '<span class="hbl-app">' + sv(app === 'den' ? 'den' : app === 'memories' ? 'mem' : 'word', 2.2) + '<span>' + (app === 'den' ? 'Den' : app === 'memories' ? 'Memories' : 'Word Nerd') + '</span></span>' : '') + '</div>' + body(x) + tagLine(x) + actions(x) + '</article>';
    }
    function archCard(x) {
      if (!x) return '';
      var mi = x.mi;
      return '<article tabindex="0" class="hbl-it hbl-arch" data-u="' + esc(x.u) + '"><div class="hbl-mem">' + sv('hist') + '<span>From the archive ·</span>' +
        /* Nov 22 (Toby): the month opens the post, like the date on every other card (no Permalink button) */
        '<a class="hbl-dt" href="' + esc(x.u) + '" data-op="1" title="Open the post">' + sv('link', 2.2) + '<span>' + esc(x.m) + '</span></a></div>' +
        /* Nov 15 (Toby): an archive micro works like the feed's: Show more
           opens the rest in the card, Permalink beside Reply */
        '<div class="hbl-tx">' + (mi ? '' : '<h3>' + esc(x.t) + '</h3>') +
        /* a short titled one: two lines, Show more opens the rest here (Nov 22,
           Toby); one with a reblog box keeps its HTML, so the box shows too (v199) */
        /* Nov 22 (Toby): a post the card shows whole keeps its formatting (xh),
           like the feed: a short titled one folds at two lines, a micro at the
           feed's micro height; folds() hides Show more when it all fits */
        (x.xh ? '<div class="hbl-html mx fold' + (mi ? '' : ' two') + '">' + x.xh + '</div><button type="button" class="hbl-rm" hidden>Show more</button>' :
        (x.x ? '<p' + (mi ? ' class="mx"' : x.sh ? ' class="mx fold"' : '') + '>' + esc(x.x) + '</p>' : '') +
        (x.sh ? '<button type="button" class="hbl-rm">Show more</button>' : '') +
        (mi && x.xf ? '<button type="button" class="hbl-rm">Show more</button>' : '')) + '</div>' +
        (x.imgs && x.imgs.length ? pics(x) : x.img ? '<div class="hbl-pics one"><span class="hbl-pc"><img src="' + esc(hsz(x.img, pw(true))) + '" alt="" loading="lazy" decoding="async"></span></div>' : '') +
        archActs(x) + '</article>';
    }
    /* Nov 22 (Toby): the same Reply rule as the feed. A titled archive post
       says "Read the post", so it gets no Reply (only "2 replies" when it
       has some); an archive micro shows it all and keeps Reply. */
    function archActs(x) {
      var v = conv[x.u];
      /* Nov 22 (Toby): "Read the post" sits in the bottom row like every card's button */
      /* a short titled one (sh, 600 characters or less) shows whole: Reply, like a micro */
      if (!x.mi && !x.sh) return '<div class="hbl-act wgo">' + goLink(x, x.min || 1) + alts(x, true) + (v ? '<a class="hbl-a rp vr" href="' + esc(x.u) + '#replies" data-rp="1">' + sv('reply') + '<span>' + rlab(v) + '</span></a>' : '') + '</div>';
      return '<div class="hbl-act">' + alts(x) + '<a class="hbl-a rp' + (v ? ' vr' : '') + '" href="' + esc(x.u) + '#replies" data-rp="1">' + sv('reply') + '<span>' + rlab(v) + '</span></a></div>';
    }
    function match(x) {
      if (cat && (x.cs || [x.c]).indexOf(cat) < 0 && (x.tg || []).indexOf(cat) < 0) return false;
      /* Nov 15 (Toby): Posts is every post with a title, however it was
         posted; Micros and Photos go by his Micro and Photos categories (a
         movie poster uploaded into a Reel and Remote post had slipped into
         Photos) */
      var inCat = function (re) { return (x.cs || [x.c]).some(function (c) { return re.test(c || ''); }); };
      /* Dec 6 (Toby): every micro is in the data now, however old (om: older
         than the Blog's 30 days); those show only under Micros. A Watch Log
         filed under Micro stays under Reel and Remote */
      if (x.om && tab !== 'micro' && !(cat && /^micro$/i.test(cat))) return false;
      return tab === 'all' || (tab === 'posts' ? !!x.t : tab === 'micro' ? inCat(/^micro$/i) && x.k !== 'wl' : tab === 'reel' ? inCat(/^reel and remote$/i) : inCat(/^photos$/i));
    }
    function shown() { return TL.filter(match); }
    /* Nov 15 (Toby, the Knowember micro): the fade showed on a micro that
       fit, with no Read more. Now a micro is faded and gets Read more only
       when it is really cut; one that runs just a line or two over shows
       whole. Checked again once fonts and pictures have loaded. */
    /* Aa text size changed (Dec 15): measure the folds again */
    window.addEventListener('hx-ts', function () { setTimeout(folds, 60); });
    /* Dec 16 (Toby: the Blog was the slowest app to open): every check
       below measures first and changes afterwards, all cards at once. It
       used to measure one card, change it, then measure the next, which
       made the browser lay out the whole page again for every card: about
       4.5 seconds for a month of posts. Now it's a handful of layouts. */
    function folds() {
      var Q = function (sel) { return [].slice.call(list.querySelectorAll(sel)); };
      /* measure everything first */
      var arch = Q('.hbl-arch p.mx.fold').map(function (f) { return { f: f, fits: f.scrollHeight <= f.clientHeight + 2 }; });
      /* a post's preview fades only when there's more than it shows (Dec 15) */
      var ex = Q('.hbl-html.ex').map(function (f) { return { f: f, cut: f.scrollHeight > f.clientHeight + 2 }; });
      var fo = Q('.hbl-html.fold').map(function (f) { return { f: f, over: f.scrollHeight - f.clientHeight, lh: f.classList.contains('fx') ? (parseFloat(getComputedStyle(f).lineHeight) || 24) : 0 }; });
      /* then change */
      arch.forEach(function (a) { if (!a.fits) return; a.f.classList.remove('fold'); var b = a.f.parentNode.querySelector('.hbl-rm'); if (b) b.remove(); });
      ex.forEach(function (a) { a.f.classList.toggle('cut', a.cut); });
      fo.forEach(function (a) {
        var f = a.f, b = (f.closest('.hbl-tx') || f.parentNode).querySelector('.hbl-rm');
        /* a two-line fold (short titled posts) shows Show more as soon as there's a third line */
        /* a short titled post (fx) shows whole when only one more line is hidden:
           no button just to show a line, and the card still fits on a phone */
        if (a.over <= (f.classList.contains('two') ? 2 : a.lh ? a.lh * 1.3 : 48)) { f.classList.remove('fold', 'cut'); if (b) b.hidden = true; return; }
        f.classList.add('cut'); if (b) b.hidden = false;
      });
      /* a line-clamped box reports its cut height, so it's measured once
         unclamped: all of them clamped, then all of them unclamped */
      var ks = [];
      Q('.hbl-it.k-p[data-i]').forEach(function (cd) {
        var xi = TL[+cd.getAttribute('data-i')]; if (!xi || xi.mo || xi.cut) return;
        if (cd.querySelector('.hbl-tx .hbl-html.fold')) return;
        var t = cd.querySelector('.hbl-tx .hbl-html.ex, .hbl-tx p'); if (!t) return;
        ks.push({ cd: cd, xi: xi, els: [t].concat([].slice.call(t.querySelectorAll('p, li, blockquote'))).map(function (e) { return { e: e, cl: getComputedStyle(e).webkitLineClamp !== 'none' }; }) });
      });
      ks.forEach(function (k) { k.els.forEach(function (m) { if (m.cl) m.h0 = m.e.clientHeight; else m.cut = m.e.scrollHeight > m.e.clientHeight + 2; }); });
      ks.forEach(function (k) { k.els.forEach(function (m) { if (m.cl) { m.e.style.webkitLineClamp = 'unset'; m.e.style.display = 'block'; } }); });
      ks.forEach(function (k) { k.els.forEach(function (m) { if (m.cl) m.cut = m.e.clientHeight > m.h0 + 2; }); });
      ks.forEach(function (k) { k.els.forEach(function (m) { if (m.cl) { m.e.style.webkitLineClamp = ''; m.e.style.display = ''; } }); });
      ks.forEach(function (k) { if (k.els.some(function (m) { return m.cut; })) { k.xi.cut = true; actsFor(k.cd, k.xi); } });
      fitPics();
    }
    /* Dec 21 (Toby, Day 12 on his phone: the stamp made the card taller
       than the screen, so Read the post fell below it; "we can fix it on
       phone"): on a phone, a Winter in Focus stamp or an On This Day print
       shrinks just enough for its whole card to fit on the screen under
       the Blog's header (never below 170px). The computer already does
       this with the window's height (hbl-three). */
    function fitPics() {
      var ims = [].slice.call(list.querySelectorAll('.hbl-wifp .hbl-pc img, .hbl-otdp .hbl-pc img'));
      ims.forEach(function (im) { im.style.maxHeight = ''; });
      if (three() || innerWidth > 699 || !ims.length) return;
      var tb = document.querySelector('.hbl-tabs'), bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--h-bar')) || 0;
      var room = innerHeight - bar - (tb ? tb.offsetHeight : 0) - 16;
      var fx = ims.map(function (im) { var cd = im.closest('.hbl-it'); return { im: im, over: cd ? cd.getBoundingClientRect().height - room : 0, h: im.getBoundingClientRect().height }; });
      fx.forEach(function (f) { if (f.over > 0 && f.h) f.im.style.maxHeight = Math.max(170, Math.floor(f.h - f.over)) + 'px'; });
    }
    var fitT = 0;
    window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(fitPics, 150); });
    /* pictures further down load later (lazy), so fit again as each one arrives */
    list.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.closest('.hbl-wifp, .hbl-otdp')) { clearTimeout(fitT); fitT = setTimeout(fitPics, 80); } }, true);
    function render() {
      var items = TL.map(function (x, i) { return [x, i]; }).filter(function (p) { return match(p[0]); });
      var out = '', n = 0;
      items.forEach(function (p) {
        out += card(p[0], p[1]); n++;
        /* an older post, picked at random, about every dozen cards (All, no category) */
        if (tab === 'all' && !cat && n % 12 === 6) out += archCard(picks[(n - 6) / 12]);
      });
      var cu = cat ? (CATS.filter(function (c) { return c.n === cat; })[0] || {}).u : null;
      /* Dec 9: a tag's own page (Micro.blog's /categories/tag-name/) */
      if (cat && !cu && cat.charAt(0) === '#') TL.some(function (x) { var k = (x.tg || []).indexOf(cat); if (k > -1 && x.tgu && x.tgu[k]) { cu = x.tgu[k]; return true; } return false; });
      var none = cat ? 'No ' + esc(cat) + ' posts in the last 30 days.' : 'Nothing here in the last 30 days.';
      list.innerHTML = (out || '<p class="hbl-none">' + none + '</p>') +
        '<div class="hbl-more"><p>That’s everything ' + (cat ? 'in ' + esc(cat) + ' ' : '') + 'from the last 30 days.</p><a href="' + esc(cu || APPS.archive[2] || '/archive/') + '">' + (cat ? 'See every ' + esc(cat) + ' post in Archive' : 'Everything older is in Archive') + ' ›</a></div>';
      [].forEach.call(wrap.querySelectorAll('[data-f]'), function (b) { var on = b.getAttribute('data-f') === tab; b.classList.toggle('on', on); b.setAttribute(b.getAttribute('role') === 'tab' ? 'aria-selected' : 'aria-pressed', on ? 'true' : 'false'); });
      [].forEach.call(wrap.querySelectorAll('.hbl-side [data-cat]'), function (b) { var on = b.getAttribute('data-cat') === cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var tb = fromShow && tab !== 'all' && !cat, tn = TABS.filter(function (t) { return t[0] === tab; })[0];
      filt.hidden = !cat && !tb; filt.classList.toggle('hbl-ftab', tb);
      if (cat || tb) filt.querySelector('b').textContent = cat || (tn ? tn[1] : tab);
      requestAnimationFrame(folds);
      if (paneArrows) paneArrows.refresh();
      archConv();
      loadAhead();
    }
    /* Dec 27, 2026: photos a few screens down start loading before you reach
       them, so the first-time wait happens out of sight. A hidden copy (a
       card can hold two layouts of its photo) is left alone, and so is
       everything when the reader asked to save data. */
    var laIO = null;
    function loadAhead() {
      if (!window.IntersectionObserver) return;
      if (laIO) laIO.disconnect();
      var cn = navigator.connection; if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ''))) return;
      laIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          laIO.unobserve(e.target);
          [].forEach.call(e.target.querySelectorAll('img[loading="lazy"]'), function (im) { if (im.getClientRects().length) im.loading = 'eager'; });
        });
      }, { root: paned() ? left : null, rootMargin: '0px 0px 3500px 0px' });
      [].forEach.call(list.querySelectorAll('.hbl-it'), function (c) { if (c.querySelector('img[loading="lazy"]')) laIO.observe(c); });
    }
    /* Nov 22 (Toby: "every post should include if it has replies"): an
       archive post is older than Micro.blog's list covers, so each one on
       screen (one per dozen cards) asks for its own conversation and shows
       "2 replies" when it has some */
    function archConv() {
      [].forEach.call(list.querySelectorAll('.hbl-arch'), function (c) {
        var u = c.getAttribute('data-u'); if (!u || conv[u] > 0) return;
        setTimeout(function () { hxConv.get(u).then(function (d) { if (d.n > 0 && conv[u] !== d.n) { conv[u] = d.n; applyConv(); } }, function () {}); }, 800);
      });
    }
    /* a different random pick for each spot, the same ones until the page reloads */
    var picks = ARCH.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 12);

    /* ---- a post beside the feed (840+) or in the middle column (1200+) ---- */
    var paneArrows = null;
    function openInPane(x, toReplies) {
      sel = x.u;
      [].forEach.call(list.querySelectorAll('.hbl-it'), function (a) { a.classList.toggle('sel', a.getAttribute('data-u') === sel); });
      var u = x.u + (toReplies ? '#replies' : '');
      var f = right.querySelector('iframe');
      if (!f) {
        f = document.createElement('iframe'); f.title = 'Post'; right.appendChild(f);
        /* Nov 14 (Toby: an archive post opened blank): a post that isn't
           saved yet takes a moment, so the pane says so until it arrives */
        right.appendChild(el('<div class="hbl-wait" aria-hidden="true"><span></span>Opening the post…</div>'));
        f.addEventListener('load', function () { right.classList.remove('hbl-loading'); });
      }
      if (f.getAttribute('data-u') !== u) { right.classList.add('hbl-loading'); clearTimeout(right.__lt); right.__lt = setTimeout(function () { right.classList.remove('hbl-loading'); }, 15000); }
      /* replace(), not a new src: keeps the browser's back list short (Nov 3) */
      if (!f.getAttribute('src')) f.setAttribute('src', u);
      else if (f.getAttribute('data-u') !== u) { try { f.contentWindow.location.replace(u); } catch (er) { f.setAttribute('src', u); } }
      f.setAttribute('data-u', u);
      bar.classList.remove('titled');
      var tt = bar.querySelector('.hb-title'); if (tt) tt.textContent = x.t || when(x);
      var pg = bar.querySelector('.hb-prog'); if (pg) pg.style.width = '0';
      de.classList.add('hbl-reading');
      if (paneArrows) paneArrows.refresh();
      /* Dec 15 (Toby: "i go on two more posts, and it does not have a
         newer why?"): Newer and Older at the top of the post update with
         every post, from those buttons too (they kept the first post's state) */
      navState();
    }
    function backToFeed() {
      de.classList.remove('hbl-reading');
      var c = list.querySelector('.hbl-it.sel');
      if (c) c.scrollIntoView({ block: 'center' });
    }
    function nb(d) { var L = shown(), i = -1; for (var j = 0; j < L.length; j++) if (L[j].u === sel) { i = j; break; } return i < 0 ? null : L[i - d] || null; }
    right.style.position = 'relative';
    paneArrows = addArrows({
      host: right,
      active: function () { return two() || (three() && de.classList.contains('hbl-reading')); },
      has: function (d) { return (two() || (three() && de.classList.contains('hbl-reading'))) && !!nb(d); },
      go: function (d) {
        var x = nb(d); if (!x) return;
        openInPane(x);
        var c = list.querySelector('.hbl-it.sel'); if (c && two()) c.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      },
      label: function (d) { var x = nb(d); return (d < 0 ? 'Older · ' : 'Newer · ') + (x ? (x.t || when(x)) : ''); }
    });
    right.querySelector('.hbl-pback').addEventListener('click', backToFeed);
    /* Nov 15 (Toby): with a post open in the middle, the top-left arrow
       goes back to the feed first, like the Den and Word Nerd; the next
       tap goes Home */
    bar.addEventListener('click', function (e) {
      if (three() && de.classList.contains('hbl-reading') && e.target.closest('.hb-back')) { e.preventDefault(); e.stopPropagation(); backToFeed(); }
    }, true);
    right.querySelector('.hbl-pnav').addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]'); if (!b) return;
      var x = nb(+b.getAttribute('data-d')); if (x) openInPane(x);
    });
    function navState() {
      var nw = right.querySelector('[data-d="1"]'), od = right.querySelector('[data-d="-1"]');
      if (nw) nw.disabled = !nb(1); if (od) od.disabled = !nb(-1);
    }
    function layout() {
      de.classList.toggle('hbl-two', two());
      de.classList.toggle('hbl-three', three());
      de.classList.toggle('hbl-mid', three() && !mq3.matches);
      if (!paned()) { de.classList.remove('hbl-full', 'hbl-reading', 'hbl-mid'); bar.classList.remove('titled'); return; }
      if (two()) { de.classList.remove('hbl-reading'); if (!sel && TL.length) openInPane(TL[0]); de.classList.remove('hbl-reading'); }
      if (three()) de.classList.remove('hbl-full');
    }

    /* ---- taps ---- */
    function setTab(f) { tab = f; fromShow = false; render(); left.scrollTop = 0; if (!paned()) window.scrollTo(0, 0); if (three()) backToFeed(); }
    /* Dec 19 (Toby: "when open #tag it should go to the top not stay where
       you are"): with three columns, going back to the timeline scrolled
       to the post that was open; a new tag or category now starts at the
       top, so the whole list for it shows from the newest */
    function setCat(c) { cat = c; render(); if (three()) backToFeed(); left.scrollTop = 0; list.scrollTop = 0; window.scrollTo(0, 0); }
    /* Dec 19 (Toby: "#tag in the timeline does open in the blog app"): a
       tag or category link inside a post in the reading side filters the
       timeline the same way, instead of leaving the Blog app */
    window.hutchBlogCat = function (p) {
      var pth = function (u) { try { return new URL(u, location.href).pathname.replace(/\/$/, ''); } catch (e) { return ''; } }, n = null;
      p = pth(p); if (!p) return false;
      CATS.some(function (c) { if (c.u && pth(c.u) === p) { n = c.n; return true; } return false; });
      if (!n) TL.some(function (x) { return (x.tgu || []).some(function (u, k) { if (u && pth(u) === p) { n = x.tg[k]; return true; } return false; }); });
      if (!n) return false;
      setCat(n); return true;
    };
    wrap.addEventListener('click', function (e) {
      var t = e.target;
      var f = t.closest('[data-f]'); if (f) { setTab(f.getAttribute('data-f')); return; }
      var tm = t.closest('.hbl-tmore'); if (tm) { e.preventDefault(); var tl = tm.parentNode; tl.classList.add('all'); tm.nextElementSibling.hidden = false; tm.remove(); return; }
      var cb = t.closest('[data-cat]'); if (cb) { e.preventDefault(); setCat(cb.getAttribute('data-cat') === cat && cb.closest('.hbl-side') ? null : cb.getAttribute('data-cat')); return; }
      if (t.closest('.hbl-fx')) { if (cat) setCat(null); else setTab('all'); return; }
      var rm = t.closest('.hbl-rm');
      if (rm) {
        var cr = rm.closest('.hbl-it'), it0 = cr.hasAttribute('data-i') ? TL[+cr.getAttribute('data-i')] : picks.filter(function (q) { return q.u === cr.getAttribute('data-u'); })[0], mx = rm.parentNode.querySelector('.mx');
        if (rm.classList.contains('hbl-wlm')) { [].forEach.call(cr.querySelectorAll('.hbl-wl li[hidden]'), function (l) { l.hidden = false; }); rm.remove(); return; }
        if (mx && mx.classList.contains('fold')) { mx.classList.remove('fold', 'cut'); rm.remove(); }
        else if (it0 && mx) { mx.textContent = it0.xf; rm.remove(); }
        return;
      }
      var pc = t.closest('.hbl-pc[data-pi]');
      if (pc) {
        var c1 = pc.closest('.hbl-it'), it1 = c1.hasAttribute('data-i') ? TL[+c1.getAttribute('data-i')] : picks.filter(function (q) { return q.u === c1.getAttribute('data-u'); })[0];
        if (it1) viewer(it1, +pc.getAttribute('data-pi'));
        return;
      }
      var card0 = t.closest('.hbl-it'); if (!card0) return;
      var a = t.closest('a[href]');
      var x = card0.hasAttribute('data-i') ? TL[+card0.getAttribute('data-i')] : picks.filter(function (q) { return q.u === card0.getAttribute('data-u'); })[0] || null;
      if (a) {
        /* Reply / View replies: beside the feed, the post opens there at its conversation */
        if (a.hasAttribute('data-rp') && paned() && x && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); openInPane(x, true); navState(); }
        else if (a.hasAttribute('data-op') && paned() && x && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); openInPane(x); navState(); }
        else if (!a.hasAttribute('data-rp')) try { sessionStorage.setItem('hutch-lastpost', card0.getAttribute('data-u')); sessionStorage.setItem('hutch-lasttop', String(Math.round(card0.getBoundingClientRect().top))); if (a.hasAttribute('data-rapp') && !(e.ctrlKey || e.metaKey || e.shiftKey)) sessionStorage.setItem('hx-replies-open', JSON.stringify({ t: Date.now(), u: card0.getAttribute('data-u') })); } catch (er) {}
        return;
      }
      if (t.closest('button')) return;
      if (!x) return;
      /* Nov 22 (Toby, v183): a Den or Word Nerd card opens in its app, on every screen */
      var al = appLink(x);
      if (al) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) { window.open(al, '_blank'); return; }
        /* Dec 19 (Toby: "i accidentally opened the word nerd define, kvell --
           and it has no back to blog ... should be smaller than blog app if
           we are doing new window"): when the Blog app is in a window, the
           word (or the Den, or Memories) opens in that app's own window, at
           its own size (Word Nerd stays phone size), and the Blog stays
           where it was behind it */
        var Wn = null; try { if (window.parent !== window && window.parent.hutchWin && window.parent.hutchWin.kind && window.parent.hutchWin.kind(window)) Wn = window.parent.hutchWin; } catch (er) {}
        if (Wn) { Wn.app(al, window); return; }
        try { sessionStorage.setItem('hutch-lastpost', x.u); sessionStorage.setItem('hutch-lasttop', String(Math.round(card0.getBoundingClientRect().top))); } catch (er) {}
        leaving(); location.href = al; return;
      }
      /* Nov 15 (Toby): a micro that is cut short opens up right there; Read the post opens the post */
      var rm1 = (card0.classList.contains('k-m') || card0.classList.contains('k-wl') || card0.classList.contains('hbl-arch') || (card0.classList.contains('k-p') && !x.mo)) && card0.querySelector('.hbl-rm:not([hidden])');
      if (rm1) { rm1.click(); return; }
      if (e.ctrlKey || e.metaKey || e.shiftKey) { window.open(x.u, '_blank'); return; }
      if (paned()) { openInPane(x); navState(); return; }
      try { sessionStorage.setItem('hutch-lastpost', x.u); sessionStorage.setItem('hutch-lasttop', String(Math.round(card0.getBoundingClientRect().top))); } catch (er) {}
      leaving(); location.href = x.u;
    });
    /* cards are articles, not links (they hold buttons and links of their
       own), so Enter on a focused card opens it too */
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.classList || !e.target.classList.contains('hbl-it')) return;
      e.target.click();
    });
    /* Dec 15 (Toby: "j and k shortcuts for blog app timeline"), like Photos:
       J is the next (older) post, K the one before (newer). With a post open
       in the middle column they step through posts there (Older / Newer);
       otherwise the feed moves so that card's top sits just under the bar */
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'j' && e.key !== 'k')) return;
      var tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || ''))) return;
      if (de.classList.contains('hbl-viewing') || document.querySelector('.hx-sheet.open')) return;
      e.preventDefault();
      var d = e.key === 'j' ? 1 : -1;
      if (three() && de.classList.contains('hbl-reading')) { var nx = nb(-d); if (nx) { openInPane(nx); var sc0 = list.querySelector('.hbl-it.sel'); if (sc0) sc0.scrollIntoView({ block: 'nearest' }); } return; }
      var cards = [].filter.call(list.querySelectorAll('.hbl-it'), function (c) { return c.offsetParent; }); if (!cards.length) return;
      var sc = paned() ? left : null, top = sc ? sc.getBoundingClientRect().top : 0;
      [bar, wrap.querySelector('.hbl-tabs')].forEach(function (b) { if (b && b.offsetParent !== null && /sticky|fixed/.test(getComputedStyle(b).position)) top = Math.max(top, b.getBoundingClientRect().bottom); });
      /* the card at the top now: the last one whose top is at or above the spot cards stop at */
      var A = top + 10, cur = -1;
      for (var k = 0; k < cards.length; k++) if (cards[k].getBoundingClientRect().top <= A + 2) cur = k;
      /* K on a card that's partly scrolled past brings its own top back first */
      var to = d > 0 ? cur + 1 : (cur >= 0 && cards[cur].getBoundingClientRect().top < A - 2 ? cur : cur - 1);
      to = Math.max(0, Math.min(cards.length - 1, to));
      var c = cards[to], dy = c.getBoundingClientRect().top - A, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (sc) sc.scrollBy({ top: dy, behavior: calm ? 'auto' : 'smooth' }); else window.scrollBy({ top: dy, behavior: calm ? 'auto' : 'smooth' });
      try { c.focus({ preventScroll: true }); } catch (er) {}
    });
    moreSheet.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      closeSheet(); setCat(b.getAttribute('data-cat'));
    });
    if (expandBtn) expandBtn.addEventListener('click', function () {
      full = !de.classList.contains('hbl-full');
      de.classList.toggle('hbl-full', full);
      expandBtn.innerHTML = ic(full ? 'shrink' : 'expand');
      expandBtn.setAttribute('aria-label', full ? 'Show the feed' : 'Full screen');
      expandBtn.title = expandBtn.getAttribute('aria-label');
    });
    /* the post in the pane reports its title and how far you've read */
    window.hutchPane = function (info) {
      if (!paned()) return;
      var tt = bar.querySelector('.hb-title');
      if (info.title && tt) tt.textContent = info.title;
      bar.classList.toggle('titled', !!info.past);
      var pc = bar.querySelector('.hb-pct'), pg = bar.querySelector('.hb-prog');
      if (pc) pc.textContent = (info.pct || 0) + '%';
      if (pg) pg.style.width = (info.pct || 0) + '%';
      if (info.path && info.path !== sel && TL.some(function (x) { return x.u === info.path; })) {
        sel = info.path;
        [].forEach.call(list.querySelectorAll('.hbl-it'), function (a) { a.classList.toggle('sel', a.getAttribute('data-u') === sel); });
        navState();
      }
    };

    /* ---- the photo viewer: full screen, still inside Blog ---- */
    /* Nov 15 (Toby: swipe didn't work on a multi-photo post): the viewer is
       built once, so its swipe, arrows, keys and strip used to remember the
       FIRST post opened. Open a one-photo post first and every later post
       was stuck on photo 1. The photos and place now live out here, shared. */
    var vw = null, srcs = [], at = 0, n = 0, vwFor = 0;
    function step(d) { var k = at + d; if (k >= 0 && k < srcs.length) { at = k; draw(); } }
    /* Nov 16 (Toby, iPad: "the preview on the bottom is not showing photos,
       when I go next it refreshes them again"): the strip was rebuilt on every
       step, and every thumbnail was the full-size original. Now the strip is
       built once per post and only its highlight moves; thumbnails are small
       copies from Micro.blog's resizer, the big photo is screen-sized (like the
       Photos viewer), and the photos either side load ahead. */
    function vsz(u, w) { return /cdn\.uploads\.micro\.blog/.test(u) ? 'https://cdn.micro.blog/photos/' + w + 'x/' + encodeURIComponent(u) : u; }
    var VWB = (function () { var t = Math.max(innerWidth, innerHeight) * Math.min(window.devicePixelRatio || 1, 2); return t <= 900 ? 800 : t <= 1300 ? 1200 : t <= 1700 ? 1600 : 2000; })();
    var stripKey = '';
    function draw() {
      /* Nov 16 (Toby: "sometimes it stalls a few seconds"): Micro.blog makes a
         resized copy the first time it is asked for, which can take a moment.
         The strip's small copy (already loaded) shows at once, softly, and the
         sharp photo takes its place as soon as it arrives. Two ahead load early. */
      var im = vw.querySelector('.vimg img'), want = srcs[at] || '', big = want ? vsz(want, VWB) : '';
      if (!big) { im.removeAttribute('src'); }
      else {
        var pre = new Image(); pre.src = big;
        if (pre.complete && pre.naturalWidth) { im.src = big; im.classList.remove('soft'); }
        else {
          im.src = vsz(want, 200); im.classList.add('soft');
          pre.onload = function () { if (srcs[at] === want) { im.src = big; im.classList.remove('soft'); } };
          pre.onerror = function () { if (srcs[at] === want) { im.src = want; im.classList.remove('soft'); } };
        }
      }
      [at + 1, at + 2, at - 1].forEach(function (k) { if (srcs[k]) (new Image()).src = vsz(srcs[k], VWB); });
      vw.querySelector('.vn').textContent = (at + 1) + ' of ' + Math.max(n, srcs.length);
      vw.querySelector('.vgo.l').hidden = at <= 0; vw.querySelector('.vgo.r').hidden = at >= srcs.length - 1;
      var strip = vw.querySelector('.vstrip'), key = srcs.join('|');
      if (key !== stripKey) {
        stripKey = key;
        strip.innerHTML = srcs.map(function (u, j) { return '<button type="button" data-vi="' + j + '" aria-label="Photo ' + (j + 1) + '"><img src="' + esc(vsz(u, 200)) + '" alt="" decoding="async"></button>'; }).join('');
      }
      [].forEach.call(strip.children, function (b, j) { var on = j === at; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      var cur = strip.children[at];
      if (cur && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2, behavior: 'smooth' });
    }
    function viewer(x, start) {
      srcs = (x.imgs || []).slice(); at = start || 0; n = Math.max(x.ni || 0, srcs.length);
      var me = ++vwFor;
      if (!vw) {
        vw = el('<div class="hbl-view" role="dialog" aria-modal="true" aria-label="Photo"><div class="vtop"><button type="button" class="vx" aria-label="Close">' + sv('x', 2.4) + '</button><span class="vn"></span><span class="vsp"></span></div>' +
          '<div class="vimg"><img alt=""><button type="button" class="vgo l" aria-label="Previous photo">' + ic('back', 2.4) + '</button><button type="button" class="vgo r" aria-label="Next photo">' + ic('fwd', 2.4) + '</button></div>' +
          '<div class="vcap"><b></b><small></small></div><div class="vstrip"></div>' +
          '<div class="vlinks"><a class="vpost">Open the post</a><a class="vall" href="' + esc(APPS.photos[2] || '/photo/') + '">' + sv('photo', 2) + 'See all photos</a></div></div>');
        document.body.appendChild(vw);
        vw.querySelector('.vx').addEventListener('click', function () { closeViewer(); });
        vw.addEventListener('click', function (e) {
          var g = e.target.closest('.vgo'); if (g) { step(g.classList.contains('r') ? 1 : -1); return; }
          var th = e.target.closest('[data-vi]'); if (th) { at = +th.getAttribute('data-vi'); draw(); }
        });
        /* Nov 16 (Toby: iPad Safari would not swipe): the viewer keeps a
           sideways move for itself (Safari otherwise takes it as a page pan
           and may cancel the touch), counts a cancelled swipe too, and lets
           a two-finger pinch go */
        var x0 = null, y0 = 0, xl = 0, side = false;
        function swipeEnd() { if (x0 !== null && side && Math.abs(xl - x0) > 50) step(xl < x0 ? 1 : -1); x0 = null; side = false; }
        vw.addEventListener('touchstart', function (e) {
          if (e.touches.length !== 1 || e.target.closest('.vstrip,.vgo,.vx')) { x0 = null; return; }
          x0 = xl = e.touches[0].clientX; y0 = e.touches[0].clientY; side = false;
        }, { passive: true });
        vw.addEventListener('touchmove', function (e) {
          if (x0 === null) return;
          if (e.touches.length !== 1) { x0 = null; return; }
          var t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0; xl = t.clientX;
          if (!side && Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) side = true;
          if (side && e.cancelable) e.preventDefault();
        }, { passive: false });
        vw.addEventListener('touchend', function (e) { if (x0 !== null && e.changedTouches[0]) { xl = e.changedTouches[0].clientX; if (Math.abs(xl - x0) > 50) side = true; } swipeEnd(); }, { passive: true });
        vw.addEventListener('touchcancel', swipeEnd, { passive: true });
        document.addEventListener('keydown', function (e) {
          if (!de.classList.contains('hbl-viewing')) return;
          if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
        });
        window.addEventListener('popstate', function () { if (de.classList.contains('hbl-viewing')) closeViewer(true); });
      }
      vw.__step = step;
      vw.querySelector('.vcap b').textContent = x.t || (x.x || '').slice(0, 80);
      /* Nov 22 (Toby): the place too, like the Photos app's viewer */
      vw.querySelector('.vcap small').innerHTML = '<span>' + esc(when(x) + (x.c ? ' · ' + x.c : '')) + '</span>' + (x.ln ? '<span class="vsep" aria-hidden="true">·</span>' + place(x, 'vloc') : '');
      vw.querySelector('.vpost').href = x.u;
      de.classList.add('hbl-viewing');
      try { history.pushState({ hblView: 1 }, ''); } catch (e) {}
      draw();
      /* the card only carries 3 photos: the rest come from the post itself
         (usually already saved by the page helper) */
      if (n > srcs.length) fetch(x.u, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
        var post = (h.match(/<div[^>]*class="[^"]*\b(?:post-content|e-content)\b[\s\S]*?(?=<div[^>]*class="[^"]*\b(?:post-conversation|keep-reading|connect-share)\b|$)/) || [h])[0];
        var seen = {}, all = [];
        (post.match(/<img[^>]+src="[^"]+"/g) || []).forEach(function (m) {
          var u = m.replace(/^[\s\S]*?src="([^"]+)"[\s\S]*$/, '$1').replace(/&amp;/g, '&');
          if ((/cdn\.uploads\.micro\.blog|\/uploads\/|images\.unsplash\.com/.test(u)) && !seen[u]) { seen[u] = 1; all.push(u); }
        });
        /* only if this is still the post on screen */
        if (me === vwFor && all.length > srcs.length && de.classList.contains('hbl-viewing')) { srcs = all; n = all.length; draw(); }
      }).catch(function () {});
    }
    function closeViewer(viaPop) {
      if (!vw || !de.classList.contains('hbl-viewing')) return;
      de.classList.remove('hbl-viewing');
      if (!viaPop && history.state && history.state.hblView) { try { history.back(); } catch (e) {} }
    }

    /* ---- Reply → View replies: one request to Micro.blog for the whole
       feed (Nov 14, tested on his account: its list marks every post that
       has a conversation). Saved for 30 minutes. ---- */
    function actsFor(c, x) {
      var old = c.querySelector('.hbl-act'), h = actions(x);
      if (old) { if (h) old.outerHTML = h; else old.remove(); }
      else if (h) c.insertAdjacentHTML('beforeend', h);
    }
    function applyConv() {
      [].forEach.call(list.querySelectorAll('.hbl-it[data-i]'), function (c) { var x = TL[+c.getAttribute('data-i')]; if (x) actsFor(c, x); });
      [].forEach.call(list.querySelectorAll('.hbl-arch'), function (c) {
        var x = picks.filter(function (q) { return q.u === c.getAttribute('data-u'); })[0]; if (!x) return;
        var old = c.querySelector('.hbl-act'), h = archActs(x);
        if (old) { if (h) old.outerHTML = h; else old.remove(); } else if (h) c.insertAdjacentHTML('beforeend', h);
      });
    }
    /* Nov 22 (Toby, v189): how many replies. Micro.blog's list only says a
       post has a conversation, so each of those (a few at most) asks for
       its own conversation, the same one the post shows, and counts. */
    function countConv() {
      var ks = Object.keys(conv).filter(function (k) { return conv[k] === -1 && TL.some(function (x) { return x.u === k; }); }), left = ks.length;
      ks.forEach(function (k) {
        hxConv.get(k).then(function (d) { conv[k] = d.n || -1; }, function () {}).then(function () {
          applyConv();
          if (--left === 0) { var done = {}; Object.keys(conv).forEach(function (q) { if (conv[q] > 0) done[q] = conv[q]; }); ls('hbl-conv-v2', JSON.stringify({ t: Date.now(), c: done, all: Object.keys(conv) })); }
        });
      });
    }
    (function loadConv() {
      if (!ME.user) { var rm = document.querySelector('link[rel="me"][href*="micro.blog/"]'); if (rm) ME.user = (rm.getAttribute('href').match(/micro\.blog\/([^\/?#]+)/) || [])[1] || ''; }
      if (!ME.user) return;
      /* v2 (Nov 22): the counts too; "all" lists every post with a conversation */
      var KEY = 'hbl-conv-v2', got = null;
      try { got = JSON.parse(ls(KEY) || 'null'); } catch (e) {}
      if (got && got.t && Date.now() - got.t < 30 * 60000 && got.all) { conv = {}; got.all.forEach(function (k) { conv[k] = (got.c || {})[k] || -1; }); applyConv(); countConv(); return; }
      fetch('https://micro.blog/posts/' + encodeURIComponent(ME.user) + '?count=' + Math.min(200, TL.length + 20), { credentials: 'omit' })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (!j || !j.items) return;
          var c = {};
          j.items.forEach(function (it) {
            if (!it._microblog || !it._microblog.is_conversation || !it.url) return;
            try { var u = new URL(it.url); if (u.host !== 'micro.blog') c[u.pathname] = -1; } catch (e) {} /* micro.blog/user/123 are his replies to others */
          });
          conv = c; try { ls(KEY, JSON.stringify({ t: Date.now(), c: {}, all: Object.keys(c) })); } catch (e) {}
          applyConv(); countConv();
        }).catch(function () {});
    })();

    render(); layout();
    /* /?app=blog#open=/2026/08/19/a-post.html opens that post beside the
       feed or in the middle column (Nov 14, Toby: a way to check any post,
       an older Blaugust one too, without waiting for it to come up) */
    var ho = location.hash.match(/^#open=(\/.+)$/);
    if (ho && paned()) {
      var hu = ''; try { hu = decodeURIComponent(ho[1]); } catch (e) { hu = ho[1]; }
      var hx = TL.filter(function (q) { return q.u === hu; })[0] || { u: hu, t: 'Post' };
      openInPane(hx); navState();
    }
    /* Nov 15 (Toby): one line, always: a longer tagline steps its size
       down a little (never under 13px) to fit before it would be cut */
    function fitTg() {
      [].forEach.call(wrap.querySelectorAll('.hbl-tg.tgo-tagline-cycle'), function (t) {
        if (!t.offsetParent) return;
        t.style.fontSize = '';
        var s = parseFloat(getComputedStyle(t).fontSize) || 15;
        while (t.scrollWidth > t.clientWidth + 1 && s > 13) { s -= 0.5; t.style.fontSize = s + 'px'; }
      });
    }
    if (window.MutationObserver) [].forEach.call(wrap.querySelectorAll('.hbl-tg.tgo-tagline-cycle'), function (t) { new MutationObserver(fitTg).observe(t, { childList: true, characterData: true, subtree: true }); });
    window.addEventListener('resize', fitTg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTg);
    setTimeout(fitTg, 50);
    /* the tagline list (custom_footer.html) can arrive after the Blog is drawn */
    if (!tg) window.addEventListener('load', function () {
      var w = window.tgoTaglines; if (!w || !w.length) return;
      [].forEach.call(wrap.querySelectorAll('.hbl-tg.tgo-tagline-cycle'), function (e) { if (!e.textContent) e.textContent = w[0]; });
    });
    /* back from a post: the feed scrolls to the post you came from and lights it up */
    /* Nov 15 (Toby): back from the Den or Word Nerd too, and the card comes
       back to the same spot on the screen it was tapped at. Photos above it
       finish loading after the feed is drawn and push it down (Nov 22:
       see below, no more sliding). */
    /* Nov 22 (Toby: going back "acts weird, moving then finding the
       location"): the feed used to be put back a few times over two
       seconds while photos loaded, so it visibly slid around. Now:
       - back from the browser's memory (most of the time): the feed is
         exactly as he left it, so nothing moves at all;
       - otherwise the card is put in place once, before the feed shows,
         and the browser's scroll anchoring keeps it there while photos
         above it load (one quiet check when the page has fully loaded,
         only if something still pushed it far off). */
    function lastKeys() {
      var u = null, y = null; try { u = sessionStorage.getItem('hutch-lastpost'); y = sessionStorage.getItem('hutch-lasttop'); sessionStorage.removeItem('hutch-lastpost'); sessionStorage.removeItem('hutch-lasttop'); } catch (e) {}
      return { u: u, y: y };
    }
    function showLast() {
      var k = lastKeys(), u = k.u, y = k.y;
      if (!u) return;
      var c = list.querySelector('.hbl-it[data-u="' + u.replace(/"/g, '') + '"]');
      if (!c) return;
      try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
      var top = y !== null && !isNaN(+y) ? Math.max(70, Math.min(+y, innerHeight - 140)) : null, moved = false;
      var place = function (far) {
        if (moved || !c.isConnected) return;
        if (top === null) { if (!far) c.scrollIntoView({ block: 'center', behavior: 'instant' }); return; }
        var d = c.getBoundingClientRect().top - top;
        if (Math.abs(d) < (far ? 60 : 2)) return;
        /* 'instant': Classic's custom.css asks for smooth scrolling on the whole
           page, which made the timeline slide down to the card (Nov 22) */
        if (paned()) left.scrollBy({ top: d, behavior: 'instant' }); else window.scrollBy({ top: d, behavior: 'instant' });
      };
      place(false);
      var stop = function () { moved = true; };
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true, once: true }); });
      if (document.readyState === 'complete') setTimeout(function () { place(true); }, 50);
      else window.addEventListener('load', function () { place(true); }, { once: true });
      c.classList.add('hl'); setTimeout(function () { c.classList.remove('hl'); }, 2400);
    }
    window.addEventListener('load', folds);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(folds);
    showLast();
    /* from the browser's memory: already where he left it; just tidy up */
    window.addEventListener('pageshow', function (e) { if (e.persisted) lastKeys(); });
    /* new posts arrive without a refresh: redrawn from the newer copy, staying on the card in view */
    window.hutchBlogFresh = function (tl) {
      if (!tl || !tl.length) return;
      var top = null, off = 0, cards = list.querySelectorAll('.hbl-it[data-i]');
      for (var i = 0; i < cards.length; i++) { var r = cards[i].getBoundingClientRect(); if (r.bottom > 70) { top = cards[i].getAttribute('data-u'); off = r.top; break; } }
      TL = tl; render(); applyConv();
      if (top) { var c = list.querySelector('.hbl-it[data-u="' + top.replace(/"/g, '') + '"]'); if (c) { var sc = paned() ? left : null, d = c.getBoundingClientRect().top - off; if (sc) sc.scrollTop += d; else window.scrollBy(0, d); } }
    };
    [mq2, mq3].forEach(function (m) { if (m.addEventListener) m.addEventListener('change', layout); else m.addListener(layout); });
  }

  /* ---------- land on the conversation (Nov 14, Blog app) ----------
     "Reply" and "View replies" on a Blog card open the post at #replies.
     Micro.blog fills the conversation in a moment after the page shows,
     and photos above it can still be loading, so the page settles on it
     a few times over the first few seconds, until the reader scrolls. */
  function toReplies() {
    if (location.hash !== '#replies') return;
    var t = document.getElementById('replies'); if (!t) return;
    var stop = false, n = 0;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, function () { stop = true; }, { passive: true, once: true }); });
    function go() { if (!stop) t.scrollIntoView({ block: 'start' }); }
    go();
    var iv = setInterval(function () { if (++n > 16 || stop) { clearInterval(iv); return; } go(); }, 250);
  }

  /* a page shown inside the Blog app's right pane: no app bar of its own,
     it tells the Blog app which post it is and how far down you are */
  /* a link from a post in the Blog app's reading side (Dec 19): on a
     computer with the home screen's windows behind, a tag or category the
     Blog app has filters its timeline; another page of this site opens in
     a Hutch window (another app in its own window, any other page in the
     pop-up on top) instead of the whole site leaving the home screen.
     True when it took the click */
  function paneLink(u, e) {
    var T = null, B = null;
    try { if (window.top !== window && window.top.hutchWin && window.top.document.documentElement.classList.contains('hutch-hs') && window.top.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) T = window.top.hutchWin; } catch (er) {}
    try { B = window.parent !== window && window.parent.hutchBlogCat ? window.parent : null; } catch (er) {}
    if (!T || !B || u.origin !== location.origin || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return false;
    if (/^\/\d{4}\/\d{2}\/\d{2}\//.test(u.pathname)) return false;
    e.preventDefault(); u.searchParams.delete('win');
    try { if (B.hutchBlogCat(u.pathname)) return true; } catch (er) {}
    var go = u.pathname + u.search + u.hash;
    if (appAddr(u) && appForUrl(u.href) !== 'blog') T.app(go, B); else T.page(go);
    return true;
  }
  function buildEmbed() {
    var isPost = PAGE.type === 'post' && PAGE.kind === 'page';
    /* Nov 14 (Toby: "Classic single body is smaller than Hutch"): in a
       laptop's middle column the post is drawn about 780px wide, where
       Classic uses its phone / foldable reading size. The laptop gets
       the desktop size instead (hutch.css), the same as Classic there. */
    try { if (window.parent !== window && window.parent.document.documentElement.classList.contains('hbl-three')) de.classList.add('hutch-embed-wide'); } catch (e) {}
    var h1 = document.querySelector('.post-header-title'), tick = false;
    var main = document.getElementById('main-content');
    if (main && !document.querySelector('.post-header, .newsletter-single')) {
      var fixPad = function () { if (main.style.getPropertyValue('padding-top') !== '20px') main.style.setProperty('padding-top', '20px', 'important'); };
      fixPad(); new MutationObserver(fixPad).observe(main, { attributes: true, attributeFilter: ['style'] });
    }
    function report() {
      tick = false;
      var p = 0, body = document.querySelector('.post-content, .e-content, article') || document.body;
      var r = body.getBoundingClientRect(), total = r.height - innerHeight + 120;
      p = total > 0 ? Math.min(100, Math.max(0, Math.round((-r.top + 60) / total * 100))) : 100;
      try { window.parent.hutchPane && window.parent.hutchPane({ title: PAGE.title, path: path, pct: isPost ? p : 0, past: h1 ? h1.getBoundingClientRect().bottom < 8 : false }); } catch (e) {}
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(report); } }, { passive: true });
    report();
    toReplies();
    /* links that leave the posts open in the full window */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]'); if (!a) return;
      var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
      var postLike = u.origin === location.origin && /^\/\d{4}\/\d{2}\/\d{2}\//.test(u.pathname);
      /* Dec 19 (Toby: "when i open #blogvent it opens to a full but not
         inside the hutch os ... i want to stay in hutch"): on a computer,
         where the home screen has windows, a page of this site opened from
         a post in the Blog app (a tag, a challenge, an About link) opens in
         a Hutch window instead of leaving the home screen: another app in
         its own window, any other page in the pop-up on top */
      if (!postLike && !a.target && !/[?&]hutch=/.test(u.search) && paneLink(u, e)) return;
      if (!postLike && !a.target) { e.preventDefault(); window.top.location.href = u.href; }
      else if (postLike && !a.target && u.pathname !== location.pathname) { e.preventDefault(); location.replace(u.href); }
    });
  }

  /* ---------- save posts ahead as they come into view (Nov 3) ----------
     Toby: tapping a post in the Blog list took 1-2 seconds. Only the home
     screen's apps and a post's neighbours were saved on the phone ahead
     of time, so a post picked from a list waited on Micro.blog. Now, in
     every app (Blog, Archive, Den, Calendar, Word Nerd, Photos...), post
     links that come into view are handed to the page helper a few at a
     time to save ahead, up to 40 per screen, so a tap opens at once.
     Skipped when the phone is in data saver mode or on a slow (2G)
     connection. */
  function warmLinks() {
    if (!swOK || !window.IntersectionObserver) return;
    var cn = navigator.connection;
    if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ''))) return;
    var seen = {}, queue = [], sent = 0, MAX = 40, t = null;
    seen[location.pathname] = 1;
    function flush() {
      t = null;
      var batch = queue.splice(0, 6);
      if (!batch.length) return;
      sent += batch.length;
      navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: 'hutch-preload', urls: batch }); }).catch(function () {});
      if (queue.length) t = setTimeout(flush, 700);
    }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var u; try { u = new URL(en.target.href, location.href); } catch (e) { return; }
        if (u.origin !== location.origin || !isPostURL(u.href) || seen[u.pathname] || sent + queue.length >= MAX) return;
        seen[u.pathname] = 1; queue.push(u.pathname);
        if (!t) t = setTimeout(flush, 350);
      });
    }, { rootMargin: '200px 0px' });
    function scan(root) { [].forEach.call((root || document).querySelectorAll('a[href]'), function (a) { if (!a.__hw) { a.__hw = 1; io.observe(a); } }); }
    scan();
    /* lists drawn or redrawn later (filters, new posts, tabs, open cards) */
    var pend = false;
    if (window.MutationObserver) new MutationObserver(function () { if (pend) return; pend = true; setTimeout(function () { pend = false; scan(); }, 300); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- back to top (Nov 3, Toby) ----------
     A small round up arrow in the bottom right corner (above Surprise me
     on posts), on every app screen that can
     get long (posts, the Blog list, Archive, Den, Word Nerd...). It shows
     once you're about a screen down and stays there, scrolling up or
     down, until you're back near the top (Toby). When Surprise me tucks
     away while scrolling down, it drops into the corner. It takes you to
     the top of whatever you were scrolling (the page, or a pane that
     scrolls on its own, like the Blog list or a Word Nerd card). */
  function topButton() {
    /* Dec 6 (Toby: no up arrow in the Blog app): it was there but hidden.
       Ad blockers' "annoyances" lists (Brave, uBlock) hide anything
       labeled exactly "Back to top", so it says "To the top" */
    var b = el('<button type="button" class="hx-top" aria-label="To the top" title="To the top">' + ic('up', 2.6) + '</button>');
    document.body.appendChild(b);
    var cur = null;
    function y(t) { return t === document || t === de || t === document.body ? (window.scrollY || de.scrollTop) : t.scrollTop; }
    function h(t) { return t === document || t === de || t === document.body ? window.innerHeight : t.clientHeight; }
    document.addEventListener('scroll', function (e) {
      var t = e.target; if (t.nodeType !== 1 && t !== document) return;
      if (t !== document && (t.closest && t.closest('.hx-sheet'))) return;
      /* Nov 3 (Toby): once you're about a screen down it stays, scrolling
         up or down, and goes away only back near the top */
      var now = y(t);
      if (now > h(t) * 0.9) { cur = t; b.classList.add('on'); }
      else if (now < h(t) * 0.4 && (cur === t || !cur)) b.classList.remove('on');
    }, { passive: true, capture: true });
    b.addEventListener('click', function () {
      var t = cur || document;
      if (t === document || t === de || t === document.body) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      else t.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      b.classList.remove('on');
    });
  }

  /* ---------- arrows for older / newer on desktop (Nov 3, Toby) ----------
     A mouse can't swipe, so on a computer a post gets a quiet arrow on
     each side, carousel style: left = newer, right = older (the same as
     the swipe). Hovering shows where it goes ("Older · title"). The ← and
     → keys do the same anywhere (not while typing). Touch screens keep the
     swipe and don't get the arrows.
     opts: has(dir), go(dir), label(dir); dir 1 = newer, -1 = older.
     host: where the arrows sit (default: the window's edges);
     buttons: false for keys only; active(): keys count only while yes. */
  var FINE = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  function addArrows(opts) {
    var btns = [];
    if (opts.buttons !== false && FINE) {
      [['l', 1], ['r', -1]].forEach(function (p) {
        var b = el('<button type="button" class="hx-arr ' + p[0] + '">' + ic(p[0] === 'l' ? 'back' : 'fwd', 2.4) + '<span class="tip"></span></button>');
        b.addEventListener('click', function () { if (opts.has(p[1])) opts.go(p[1]); });
        (opts.host || document.body).appendChild(b);
        btns.push([b, p[1]]);
      });
    }
    function refresh() {
      btns.forEach(function (p) {
        var on = opts.has(p[1]); p[0].hidden = !on;
        if (on) { var t = opts.label(p[1]); p[0].setAttribute('aria-label', t); p[0].querySelector('.tip').textContent = t; }
      });
    }
    refresh();
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || openSheetEl) return;
      var t = e.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (opts.active && !opts.active()) return;
      /* J and K too, like Gmail and most readers (Nov 3, Toby): J = next
         (older), K = previous (newer) */
      var d = e.key === 'ArrowLeft' || e.key === 'k' ? 1 : e.key === 'ArrowRight' || e.key === 'j' ? -1 : 0;
      if (!d || !opts.has(d)) return;
      e.preventDefault(); opts.go(d);
    });
    return { refresh: refresh };
  }

  /* ---------- swipe for older / newer (posts, Word Nerd cards) ----------
     Nov 3 (Toby): one swipe that works the same everywhere you read one
     thing at a time. Finger to the left = older, to the right = newer.
       - Only a clear sideways swipe counts: it has to start away from the
         screen edges (Android's own back swipe lives there) and move
         mostly sideways. Scrolling never triggers it; anything under the
         finger that can really scroll sideways keeps its own swipe.
       - While dragging, a quiet round arrow slides in from that side and
         turns orange past the line. Let go there and it goes; let go
         early and nothing happens.
     opts: has(dir) is there something that way? go(dir) go there;
     active() optional, swipes count only while it says yes. */
  var peekEls = null;
  function addSwipe(opts) {
    var W = function () { return window.innerWidth; };
    if (!peekEls) {
      peekEls = { r: el('<div class="hx-peek r" aria-hidden="true">' + ic('fwd', 2.4) + '</div>'), l: el('<div class="hx-peek l" aria-hidden="true">' + ic('back', 2.4) + '</div>') };
      document.body.appendChild(peekEls.r); document.body.appendChild(peekEls.l);
    }
    var peekR = peekEls.r, peekL = peekEls.l;
    function line() { return Math.min(130, W() * 0.3); }
    function place(pk, px, anim) {
      if (!pk) return;
      pk.style.transition = anim ? 'transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s, background-color .15s' : 'background-color .15s';
      var k = Math.max(0, Math.min(1, px / line())), x = -60 + 76 * k;
      pk.style.transform = pk.classList.contains('r') ? 'translate(' + (-x) + 'px,-50%)' : 'translate(' + x + 'px,-50%)';
      pk.style.opacity = px > 4 ? String(0.35 + 0.65 * k) : '0';
      pk.classList.toggle('go', px >= line());
    }
    /* stands down only when the thing under the finger can really scroll
       sideways that way, by more than a sliver (a review card a few
       pixels too wide used to block it, Nov 3) */
    var scrollers = [];
    function findScrollers(t) {
      var out = [];
      for (var e = t; e && e !== document.body && e !== de; e = e.parentElement) {
        if (/^(INPUT|TEXTAREA|SELECT|VIDEO|IFRAME)$/.test(e.tagName)) return null;
        if (e.scrollWidth > e.clientWidth + 24) { var o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') out.push(e); }
      }
      return out;
    }
    function canScroll(dir) {
      for (var i = 0; i < scrollers.length; i++) {
        var e = scrollers[i], max = e.scrollWidth - e.clientWidth;
        if (dir < 0 ? e.scrollLeft < max - 2 : e.scrollLeft > 2) return true;
      }
      return false;
    }
    var x0 = 0, y0 = 0, mode = null, dx = 0, EDGE = 28;
    document.addEventListener('touchstart', function (e) {
      mode = null; dx = 0;
      if (e.touches.length !== 1 || openSheetEl || de.classList.contains('hx-leaving') || (opts.active && !opts.active(e.target))) { mode = 'off'; return; }
      var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY;
      scrollers = findScrollers(e.target);
      if (!scrollers || x0 < EDGE || x0 > W() - EDGE || (window.getSelection && String(window.getSelection()).length)) mode = 'off';
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (mode === 'off' || mode === 'v') return;
      var t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
      if (!mode) {
        if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { mode = 'v'; return; }
        if (Math.abs(mx) > 14 && Math.abs(mx) > Math.abs(my) * 1.8) mode = canScroll(mx) || !opts.has(mx < 0 ? -1 : 1) ? 'off' : 'h'; else return;
        if (mode === 'off') return;
      }
      dx = mx;
      var pk = dx < 0 ? peekR : peekL, other = dx < 0 ? peekL : peekR;
      if (!opts.has(dx < 0 ? -1 : 1)) { place(pk, 0, false); place(other, 0, false); return; }
      e.preventDefault();
      place(pk, Math.abs(dx) * 0.9, false); place(other, 0, false);
    }, { passive: false });
    function end() {
      if (mode !== 'h') { mode = null; return; }
      mode = null;
      var dir = dx < 0 ? -1 : 1, pk = dir < 0 ? peekR : peekL;
      if (opts.has(dir) && Math.abs(dx) * 0.9 >= line()) {
        ls('hutch-swipe-tip', '9');
        place(pk, 9999, true);
        opts.go(dir);
        setTimeout(function () { place(peekR, 0, true); place(peekL, 0, true); }, 220);
      } else { place(peekR, 0, true); place(peekL, 0, true); }
      dx = 0;
    }
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
    window.addEventListener('pageshow', function () { place(peekR, 0, false); place(peekL, 0, false); });
    return { place: place, peekR: peekR, peekL: peekL, busy: function () { return !!mode; } };
  }

  /* ---------- single posts: swipe for older / newer, Surprise me ----------
     Nov 3 (Toby). Swipe left = older post, swipe right = newer post
     (titled posts by date, from partials/hutch-data/post.html).
       - Only a clear sideways swipe counts: it has to start away from the
         screen edges (Android's own back swipe lives there) and move
         mostly sideways. Scrolling never triggers it; photo mosaics,
         wide tables and code that scroll sideways keep their own swipe.
       - While dragging, a small round arrow slides in from the side and
         turns orange past the line. Let go there and it opens; let go
         early and nothing happens.
       - Swiping replaces the page instead of adding a step, so back goes
         straight to the app you came from.
       - The first two posts someone opens show a one-time nudge: the
         arrow peeks in and back, with "Swipe for older and newer
         posts". Never again once they've swiped.
       - Both neighbours are saved ahead, so they open at once.
     Surprise me: a round shuffle button, bottom right, in the Surprise
     app's gold. It tucks away while scrolling down and comes back when
     scrolling up or at the end of the post. */
  function postExtras() {
    var N = J('hutch-app-data') || {}, older = N.o && N.o.u ? N.o : null, newer = N.n && N.n.u ? N.n : null;
    var W = function () { return window.innerWidth; };

    /* Surprise me */
    var fab = el('<a class="hx-fab" href="' + (APPS.surprise[2] || '/surprise-me/') + '" aria-label="Surprise me: a random post" title="Surprise me">' + ic('surprise') + '</a>');
    document.body.appendChild(fab);
    de.classList.add('hx-hasfab');
    var lastY = window.scrollY, hideT;
    window.addEventListener('scroll', function () {
      var y = window.scrollY, end = y + window.innerHeight >= document.documentElement.scrollHeight - 140;
      if (end || y < lastY - 6 || y < 80) fab.classList.remove('away'); else if (y > lastY + 6) fab.classList.add('away');
      /* the back-to-top button drops into the corner while Surprise me is tucked away */
      de.classList.toggle('hx-fab-away', fab.classList.contains('away'));
      lastY = y;
    }, { passive: true });

    /* the "All posts" row of Keep reading at the bottom goes to the same
       posts as the swipe (Nov 3, Toby): micros and Watchlist cards are
       skipped there too. Hutch only; the Traditional theme is untouched. */
    var allRow = document.querySelector('.kr-row--all');
    /* "All posts" opens the Blog list, this post lit (Nov 3, Toby: "people
       don't know they can tap Blog to go back to the list") */
    var allLink = allRow && allRow.querySelector('.kr-row-cat a');
    if (allLink) {
      allLink.href = APPS.blog[2];
      allLink.addEventListener('click', function () { try { sessionStorage.setItem('hutch-lastpost', location.pathname); } catch (er) {} });
    }
    if (allRow) {
      var mk = function (cls, k, x) { return '<a class="' + cls + '" href="' + esc(x.u) + '"><span class="kr-row-k">' + k + '</span><span class="kr-row-v">' + esc(x.t) + '</span></a>'; };
      [].forEach.call(allRow.querySelectorAll('.kr-row-prev, .kr-row-next, .kr-row-gap'), function (n) { n.remove(); });
      allRow.insertAdjacentHTML('beforeend', (older ? mk('kr-row-prev', '← Older', older) : '<span class="kr-row-gap" aria-hidden="true"></span>') + (newer ? mk('kr-row-next', 'Newer →', newer) : ''));
      if (!older && !newer) allRow.remove();
    }
    if (!older && !newer) return;
    /* save both neighbours ahead */
    if (swOK) navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: 'hutch-preload', urls: [older, newer].filter(Boolean).map(function (x) { return x.u; }) }); }).catch(function () {});

    var sw = addSwipe({
      has: function (dir) { return !!(dir < 0 ? older : newer); },
      go: function (dir) {
        var x = dir < 0 ? older : newer;
        leaving();
        try { sessionStorage.setItem('hutch-lastpost', x.u); } catch (er) {}
        /* replace, not a new step: back (the arrow or Android's edge
           swipe) goes straight to the app you started from, however many
           posts you swiped through (Nov 3, Toby) */
        location.replace(x.u);
      }
    });
    var place = sw.place, peekR = older ? sw.peekR : null, peekL = newer ? sw.peekL : null, mode = null;
    /* desktop: the same thing as arrows and the ← → keys */
    addArrows({
      has: function (d) { return !!(d < 0 ? older : newer); },
      go: function (d) {
        var x = d < 0 ? older : newer; leaving();
        try { sessionStorage.setItem('hutch-lastpost', x.u); } catch (er) {}
        location.replace(x.u);
      },
      label: function (d) { var x = d < 0 ? older : newer; return (d < 0 ? 'Older · ' : 'Newer · ') + x.t; }
    });

    /* one-time nudge: first two posts on a touch screen */
    var n = +(ls('hutch-swipe-tip') || 0), touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (n < 2 && touch && !calm) {
      ls('hutch-swipe-tip', String(n + 1));
      var demo = peekR || peekL;
      setTimeout(function () {
        if (sw.busy() || window.scrollY > 200) return;
        var tip = el('<div class="hx-swipetip" role="status">' + ic('back') + '<span>Swipe for older and newer posts</span>' + ic('fwd') + '</div>');
        document.body.appendChild(tip);
        requestAnimationFrame(function () { tip.classList.add('on'); });
        place(demo, 70, true);
        setTimeout(function () { place(demo, 0, true); }, 900);
        setTimeout(function () { tip.classList.remove('on'); setTimeout(function () { tip.remove(); }, 400); }, 4200);
      }, 1400);
    }
  }

  /* (Nov 2) An app-launch animation was tried here and taken out at
     Toby's request; apps simply open. */

  /* ---------- the page helper (static/hutch-sw.js) ----------
     Nov 2 (Toby: "any app I tap opens slowly"). It keeps a copy of each
     page on the phone and opens that copy at once. Here Hutch turns it
     on, asks it to save the home screen's apps ahead of time, and after
     a page opens from a saved copy, quietly fetches the fresh one and
     offers "New posts · Refresh" if anything changed. */
  var SW_CACHE = 'hutch-pages-v2';
  var swOK = 'serviceWorker' in navigator && 'caches' in window && (location.protocol === 'https:' || location.hostname === 'localhost');
  if (swOK && !de.classList.contains('hutch-embed')) {
    try { navigator.serviceWorker.register('/hutch-sw.js', { scope: '/' }).catch(function () {}); } catch (e) { swOK = false; }
  }
  /* Surprise me, straight to a post (Nov 5, Toby: "Surprise me takes too
     long to open a single post"). The /surprise-me/ page can't be saved
     on the phone (it's a different post every time), so a tap waited for
     that page and then for the post. Hutch keeps the list of every post
     (from the Archive app's page, refreshed twice a day in the
     background) and goes straight to a random one. With no list yet, the
     link works as before. Watchlist posts stay out (private). */
  var POSTS_KEY = 'hutch-posts';
  function postList() { try { var o = JSON.parse(ls(POSTS_KEY) || 'null'); return o && o.u && o.u.length ? o : null; } catch (e) { return null; } }
  function refreshPosts(force) {
    if (de.classList.contains('hutch-embed') || de.classList.contains('hutch-win')) return;
    var o = postList();
    if (!force && o && Date.now() - o.t < 12 * 3600e3) return;
    fetch('/archive/', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = t.match(/<script[^>]*id="hutch-app-data"[^>]*>([\s\S]*?)<\/script>/); if (!m) return;
      var d = JSON.parse(m[1]), u = [];
      (d.years || []).forEach(function (y) { (y.months || []).forEach(function (mo) { (mo.p || []).forEach(function (p) {
        if (p.u && !/^\W*(watchlist|on my radar|want to (watch|read))\b/i.test(p.t || '')) u.push(p.u);
      }); }); });
      if (u.length > 10) ls(POSTS_KEY, JSON.stringify({ t: Date.now(), u: u }));
    }).catch(function () {});
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var a = e.target.closest && e.target.closest('a[href*="/surprise-me"]'); if (!a || a.target === '_blank') return;
    var o = postList(); if (!o) return; /* no list yet: the normal page */
    var here = location.pathname, last = ''; try { last = sessionStorage.getItem('hutch-last-surprise') || ''; } catch (er) {}
    var pick = '', tries = 0;
    while (tries++ < 8) { pick = o.u[Math.floor(Math.random() * o.u.length)]; if (pick !== here && pick !== last) break; }
    if (!pick) return;
    e.preventDefault();
    try { sessionStorage.setItem('tgo-surprise', String(Date.now())); sessionStorage.setItem('hutch-last-surprise', pick); } catch (er) {}
    if (a.hasAttribute('data-app') && !DESK.matches) { splashOut('surprise', a, pick); setTimeout(function () { location.href = pick; }, SPLASH_MS); return; }
    if (a.hasAttribute('data-app')) pressIcon(a);
    loadBar(APPS.surprise[1]);
    location.href = pick;
  });
  setTimeout(function () { refreshPosts(false); }, 2500);

  /* Dec 13 (Toby: "it opens the photo slowly"): two head starts for the
     apps. Each app's own part (js/hx/, css/hx/) is fetched while the home
     screen sits idle, so the first open after a Hutch update doesn't wait
     for it; and pointing at (or touching) a photo on the home screen
     fetches the size the Photos app shows, before the tap. */
  function warmApps() {
    try {
      var hb = window.hxBase, hv = window.hxVer; if (!hb || !hv) return;
      var cn = navigator.connection; if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ''))) return;
      ['photos', 'memories', 'den', 'now', 'archive', 'words', 'calendar', 'small'].forEach(function (m) {
        ['css/hx/' + m + '.css', 'js/hx/' + m + '.js'].forEach(function (u) {
          var l = document.createElement('link'); l.rel = 'prefetch'; l.href = hb + u + '?' + hv; document.head.appendChild(l);
        });
      });
    } catch (e) {}
  }
  var warmed = {};
  function warmPhoto(e) {
    var a = e.target.closest && e.target.closest('a[href^="/photo/#post="]'); if (!a) return;
    var im = a.querySelector('img.main') || a.querySelector('img'); if (!im) return;
    var src = im.getAttribute('src') || '', m = /cdn\.micro\.blog\/photos\/\d+x\/(.+)$/.exec(src), orig = m ? decodeURIComponent(m[1]) : src;
    if (!orig || warmed[orig]) return; warmed[orig] = 1;
    var w = innerWidth, big = (w >= 800 && w > innerHeight) || w >= 1000 || w >= 520 ? 1200 : 800;
    [hsz(orig, big), hsz(orig, 400)].forEach(function (u) { var x = new Image(); x.decoding = 'async'; x.src = u; });
  }
  function preload() {
    warmApps();
    if (homeEl && !homeEl.__warm) { homeEl.__warm = 1; homeEl.addEventListener('pointerover', warmPhoto, { passive: true }); homeEl.addEventListener('focusin', warmPhoto); homeEl.addEventListener('touchstart', warmPhoto, { passive: true }); }
    if (!swOK || !homeEl) return;
    /* Dec 27 (Hutch audit): not on Data Saver or a very slow (2G)
       connection, the same rule as the post links (warmLinks) */
    var cn = navigator.connection; if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ''))) return;
    /* the apps first (dock and home icons), then the cards' links: the
       page helper now renews old copies too, so every app should be on
       the list (Nov 11; the dock's apps used to fall past the cut) */
    var urls = [].map.call(homeEl.querySelectorAll('a[data-app][href^="/"]'), function (a) { return a.getAttribute('href').split('#')[0]; })
      .concat([].map.call(homeEl.querySelectorAll('a[href^="/"]'), function (a) { return a.getAttribute('href').split('#')[0]; }))
      .filter(function (u, i, all) { return u && all.indexOf(u) === i; }).slice(0, 24);
    navigator.serviceWorker.ready.then(function (reg) { if (reg.active) reg.active.postMessage({ type: 'hutch-preload', urls: urls }); }).catch(function () {});
  }
  /* strip what changes on every site rebuild without the page changing
     (cache-busting numbers), so only real changes count */
  /* Only what the app actually shows counts (Nov 3, Toby: every app was
     asking to refresh): the page's main content and its Hutch app data.
     The side rail, footer and header carry site-wide bits (latest posts,
     counts) that change on every new post and would make every page look
     "new". */
  function norm(t) {
    t = String(t || '');
    var m = t.match(/<main\b[^>]*id="main-content"[\s\S]*?<\/main>/);
    var j = t.match(/<script[^>]*id="hutch-(?:app|home)-data"[^>]*>[\s\S]*?<\/script>/g) || [];
    return ((m ? m[0] : t) + j.join('')).replace(/\?\d{9,11}\b/g, '').replace(/\s+/g, ' ');
  }
  var fcLater = null, fcLast = 0;
  function freshCheck() {
    if (!swOK || isEmbed || /[?&](hutch|sky|season|fonts)=/.test(location.search)) return;
    fcLast = Date.now();
    var k = location.href.split('#')[0];
    caches.open(SW_CACHE).then(function (c) {
      return c.match(k).then(function (hit) {
        /* a copy the page helper saved moments ago (this very page load,
           or the home screen's renewal) needs no second look (Nov 11) */
        var ht = hit ? +(hit.headers.get('x-hutch-t') || 0) : 0;
        /* Nov 15 (Toby, on the TCL: the Blog didn't show what was new until
           he refreshed): a copy saved moments ago can still be from just
           before Micro.blog finished rebuilding, so instead of skipping the
           look, it is taken once the copy is a minute old */
        if (ht && Date.now() - ht < 60000) { if (!fcLater) fcLater = setTimeout(function () { fcLater = null; freshCheck(); }, 60000 - (Date.now() - ht) + 3000); return; }
        var was = hit ? hit.text() : Promise.resolve(null);
        return was.then(function (old) {
          return fetch(k, { cache: 'no-store', credentials: 'same-origin' }).then(function (res) {
            if (!res.ok || !/text\/html/i.test(res.headers.get('content-type') || '')) return;
            return res.clone().text().then(function (fresh) {
              /* saved with the time, so the page helper knows how old it is */
              c.put(k, new Response(fresh, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'x-hutch-t': String(Date.now()) } }));
              /* tell the page helper the newest theme build, so every saved
                 page loads the newest theme files from now on */
              try { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'hutch-learn', text: fresh.slice(0, 60000) }); } catch (e) {}
              if (old !== null && norm(old) !== norm(fresh)) gotFresh(fresh);
            });
          });
        });
      });
    }).catch(function () {});
  }
  /* Fully automatic (Nov 3, Toby: "it should be automatic, as I
     asked"): no chip, no tap.
       - Not touched yet (no scroll, tap or key): the newer copy loads
         at once. It is already saved, so it is instant.
       - Already reading in the Blog app: new posts slide into the
         timeline where they belong, and you stay where you were.
       - Already reading anything else: nothing moves under you; the
         newer copy is saved and shows next time.
     At most one automatic reload a minute per page, so a page that never
     matches can't keep reloading. */
  var touched = false;
  /* not "once": coming back to the page clears touched, so it must be able to turn on again */
  ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { touched = true; }, { passive: true }); });
  function gotFresh(fresh) {
    var key = 'hutch-auto:' + location.pathname + location.search, last = 0;
    try { last = +(sessionStorage.getItem(key) || 0); } catch (e) {}
    if (!touched && !openSheetEl && Date.now() - last > 60000) {
      try { sessionStorage.setItem(key, String(Date.now())); } catch (e) {}
      location.reload(); return;
    }
    if (window.hutchBlogFresh) {
      var m = fresh.match(/<script[^>]*id="hutch-home-data"[^>]*>([\s\S]*?)<\/script>/);
      if (m) { try { window.hutchBlogFresh(JSON.parse(m[1]).tl); } catch (e) {} }
    }
  }

  /* ---------- go ---------- */
  var isEmbed = de.classList.contains('hutch-embed');
  var isWin = de.classList.contains('hutch-win');
  /* inside an app window (Dec 13): links to this site stay in the window
     (the next page opens with ?win=1 too, in place, so the browser's back
     list doesn't grow), Home closes the window, other sites open in a new
     tab, and Esc closes the window when nothing inside is open */
  var winTop = null; try { winTop = isWin && window.parent !== window && window.parent.hutchWin ? window.parent.hutchWin : null; } catch (e) {}
  /* (Dec 15) a BonBon link inside a window opens the BonBon window, not a
     new tab; also from a post in the Blog app's reading side, a frame
     inside the Blog window (Toby: "bonbon still opens a new tab in blog
     app"). Only while the home screen behind uses windows (a computer) */
  (function () {
    var T = null;
    try { if (window.top !== window && window.top.hutchWin && window.top.document.documentElement.classList.contains('hutch-hs') && window.top.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) T = window.top.hutchWin; } catch (er) {}
    if (!T) return;
    window.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
      if (!/(^|\.)bonbonweb\.org$/i.test(u.hostname)) return;
      e.preventDefault(); e.stopImmediatePropagation(); T.open(u.href, 'bonbon');
    }, true);
  })();
  if (isWin) document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || a.target || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (/^(mailto|tel|sms):/i.test(a.getAttribute('href') || '')) return;
    var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin !== location.origin) { e.preventDefault(); window.open(u.href, '_blank', 'noopener'); return; }
    /* Dec 19 (Toby): in the Blog app's reading side, a tag or category
       filters the Blog timeline, and another page of the site opens in a
       Hutch window (see the same rule in buildEmbed) */
    if (!/[?&]hutch=/.test(u.search) && paneLink(u, e)) return;
    if (/[?&]hutch=/.test(u.search) || !winTop) { e.preventDefault(); try { window.top.location.href = u.href; } catch (er) { location.href = u.href; } return; }
    if ((u.pathname === '/' || u.pathname === '/index.html') && !/[?&]app=/.test(u.search)) { e.preventDefault(); winTop.close(window); return; }
    if (u.pathname === location.pathname && u.search.replace(/[?&]win=1\b/, '') === location.search.replace(/[?&]win=1\b/, '') && u.hash) return;
    /* Dec 15: another app opens its own window; a page that leaves this
       app opens in the pop-up on top, so this window stays put (from the
       Directory too: "it has a lot of pages in it"). Pages of the same app
       (a year in Memories, a category in the Archive) and links inside the
       page pop-up stay in place */
    var wk = winTop.kind ? winTop.kind(window) : null;
    if (wk) {
      u.searchParams.delete('win');
      var tk = appForUrl(u.href), isApp = appAddr(u), go = u.pathname + u.search + u.hash;
      if (isApp && tk !== wk.app) { e.preventDefault(); winTop.app(go, window); return; }
      if (wk.app !== 'page' && !(tk === wk.app && (isApp || !isBlogApp))) { e.preventDefault(); winTop.page(go); return; }
    }
    e.preventDefault(); u.searchParams.set('win', '1'); winTop.carry(HD, window); location.replace(u.pathname + u.search + u.hash);
  });
  if (isWin) {
    window.hutchDepth = function () { return HD; };
    var escOpen = false;
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') escOpen = !!(openSheetEl || de.classList.contains('hbl-viewing') || document.querySelector('.hx-sheet.open') || tsPop); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !escOpen && winTop) winTop.close(window); });
  }
  /* a form sent from the window (the newsletter signup) answers in the full window too */
  if (isWin) document.addEventListener('submit', function (e) { if (e.target && e.target.tagName === 'FORM' && !e.target.target) e.target.target = '_top'; }, true);
  /* Replying comes back to Hutch (Dec 27, Toby: "can it stay in hutch
     without leaving?", picked B). Signing in to reply has to happen on
     Micro.blog's own page, and Micro.blog then sends you to the post by
     itself (with a one-time pass in the address, #microblog_reply=...).
     Posting a reply also ends on Micro.blog's side. So when either starts
     in a desktop window, a note remembers where Hutch was; when the post
     comes back with the pass (or right after posting), head.html takes you
     back there, and the post opens in its window again, pass and all,
     signed in and scrolled to the reply box. */
  if (isWin) {
    var replyNote = function (kind, from) {
      var cv = from && from.closest && from.closest('[data-cvbox]'), post = cv ? cv.getAttribute('data-cvbox') : location.pathname;
      /* which window it was (Dec 27, Toby: "why does blog set as phone,
         should be window"): the post comes back in the same kind, so a
         Blog window opens at the Blog's Window size again */
      var wk = null; try { wk = winTop && winTop.kind(window); } catch (er) {}
      try { sessionStorage.setItem('hx-reply-back', JSON.stringify({ t: Date.now(), kind: kind, post: post, app: wk ? wk.app : '', back: window.top.location.pathname + window.top.location.search })); } catch (er) {}
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="https://micro.blog/account/comments/"]');
      if (a) { replyNote('in', a); a.target = '_top'; }
    }, true);
    document.addEventListener('submit', function (e) {
      var f = e.target; if (f && f.classList && f.classList.contains('microblog_reply_form')) replyNote('post', f);
    }, true);
  }
  /* back on the home screen (or the page you were on): the post's window again */
  if (!isWin && !isEmbed) (function () {
    var ro = null; try { ro = JSON.parse(sessionStorage.getItem('hx-reply-open') || 'null'); sessionStorage.removeItem('hx-reply-open'); } catch (e) {}
    if (!ro || Date.now() - ro.t > 60000 || !ro.post) return;
    var go = ro.post + (ro.hash || '#replies'), hw = window.hutchWin;
    setTimeout(function () { if (hw && hw.open) { if (ro.app === 'page') hw.page(go); else hw.open(go); } else location.href = go; }, 400);
  })();
  var isBlogApp = !isEmbed && path === '/' && /[?&]app=blog\b/.test(location.search) && HOME && HOME.tl && HOME.tl.length > 0;
  if (isEmbed) buildEmbed();
  else if (isHome && HOME) { buildHome(); boot(false); welcome(); hello(); snowCaps(); hey(); setTimeout(preload, 1500); }
  else { if (isHome) { de.classList.remove('hutch-hs'); de.classList.add('hutch-app'); } buildFrame(); if (isBlogApp) buildBlog(); else if (PAGE.type === 'post' && PAGE.kind === 'page' && PAGE.title) postExtras(); if (PAGE.type === 'post' && PAGE.kind === 'page') toReplies(); topButton(); if (!(PAGE.type === 'post' && PAGE.kind === 'page')) setTimeout(warmLinks, 600); }

  de.classList.add('hutch-ready'); /* lets hutch.css show the page if no app took it over */
  /* tap to open: the splash this page painted from its first frame (see
     head.html) fades once the app is built */
  if (de.classList.contains('hx-splashing')) requestAnimationFrame(function () { requestAnimationFrame(function () {
    de.classList.add('hx-splash-out');
    setTimeout(function () { de.classList.remove('hx-splashing', 'hx-splash-out'); }, 300);
  }); });
  /* remember this app's background (it changes with the sky), so the next
     tap on its icon grows exactly this color */
  if (!isEmbed && !isWin && (!isHome || isBlogApp)) setTimeout(function () {
    var c = getComputedStyle(document.body).backgroundColor;
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) return;
    var m = {}; try { m = JSON.parse(ls('hutch-bg') || '{}') || {}; } catch (er) {}
    var key = bgKeyFor(appForPage(), location.pathname);
    if (m[key] !== c) { m[key] = c; ls('hutch-bg', JSON.stringify(m)); }
  }, 400);

  /* Night safety net (Nov 3, Toby: the Follow page's white signup box had
     white words at night). A page's own boxes can keep a light background
     while the night theme turns words light. Any words that end up nearly
     invisible on what is behind them get a readable color instead. Only
     at night or dusk, once the page is up. */
  function readable(root) {
    if (!root || !window.getComputedStyle) return;
    function rgb(c) { var m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return null; return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 }; }
    function L(c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
    function bgL(e) { for (; e && e.nodeType === 1; e = e.parentElement) { var c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return L(c); } return DARK ? 0.01 : 1; }
    var els = root.querySelectorAll('*'), n = 0;
    for (var i = 0; i < els.length && n < 3000; i++) {
      var e = els[i]; n++;
      if (/^(SCRIPT|STYLE|SVG|PATH|IMG|VIDEO|IFRAME|INPUT|SELECT|TEXTAREA|BR|HR)$/i.test(e.tagName)) continue;
      var own = false;
      for (var k = e.firstChild; k; k = k.nextSibling) if (k.nodeType === 3 && k.nodeValue.trim()) { own = true; break; }
      if (!own) continue;
      var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var fc = rgb(cs.color); if (!fc || fc.a < 0.3) continue;
      var b = bgL(e), f = L(fc), ratio = (Math.max(b, f) + 0.05) / (Math.min(b, f) + 0.05);
      if (ratio < 2.2) e.style.setProperty('color', b > 0.4 ? '#1E2D4A' : '#F3EDE4', 'important');
    }
  }
  if (DARK && !isHome) {
    var runReadable = function () { readable(document.querySelector('.hx-sm-doc') || (de.classList.contains('hutch-own') || de.classList.contains('hutch-blog') ? null : document.getElementById('main-content'))); };
    if (window.requestIdleCallback) requestIdleCallback(runReadable, { timeout: 1500 }); else setTimeout(runReadable, 300);
  }
  if (document.readyState === 'complete') setTimeout(freshCheck, 1200);
  else window.addEventListener('load', function () { setTimeout(freshCheck, 1200); });
  /* Nov 15 (Toby): coming back to an app that was still open (switching
     back on a phone or tablet, or returning to the tab) counts as opening
     it: after a minute or more away it looks for something newer. Outside
     the Blog, a newer copy shows at once if he hasn't touched the screen
     since coming back; in the Blog, new posts slide in and his spot stays. */
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (!hiddenAt || Date.now() - hiddenAt < 60000) return;
    hiddenAt = 0;
    if (!window.hutchBlogFresh) touched = false;
    setTimeout(freshCheck, 600);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { if (!window.hutchBlogFresh) touched = false; setTimeout(freshCheck, 600); } });
  /* Nov 23 (Toby): a tab left open on screen (a laptop on the desk) never
     "comes back", so it looks for something newer every 5 minutes, only
     while it's on screen (in the background or closed, nothing runs; coming
     back is handled above). Same rules: new posts slide into the Blog;
     elsewhere the page updates only if the reader hasn't touched it. */
  setInterval(function () { if (document.visibilityState === 'visible' && Date.now() - fcLast > 270000) freshCheck(); }, 300000);
  /* ---------- tap to open (Nov 5, 2026; Toby picked B from mockup v67) ----------
     Phone and Fold only; laptops get the line (see pressIcon below).
     Toby: "i just dont [want] people think that clicking is not working
     then they would have to click again and again". An app icon tapped on
     the home screen, the dock, All apps or app search grows the app's own
     background out of the icon, with the icon gliding to the middle (like
     Android), and the next page paints the same splash and fades it
     (head.html). Any other link gets a thin line in the app's color across
     the top until the next page shows. Back and the desktop windows
     (Follow, Contact) don't use either: they're already instant. */
  var HXN = /dusk|night/.test(de.getAttribute('data-hsky') || '');
  var BGDEF = { den: '#15110E', photos: '#FFFFFF', words: HXN ? '#141A26' : '#FFF9F2' };
  function bgKeyFor(k, p) { return (isPostURL(p) ? 'post' : k) + (HXN ? '|n' : '|d'); }
  function bgFor(k, p) {
    var m = {}; try { m = JSON.parse(ls('hutch-bg') || '{}') || {}; } catch (e) {}
    return m[bgKeyFor(k, p)] || BGDEF[k] || (HXN ? '#1B2130' : '#F0D7B8');
  }
  function isLight(c) {
    var r, g, b, m;
    if (/^#/.test(c)) { var h = c.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); r = parseInt(h.substr(0, 2), 16); g = parseInt(h.substr(2, 2), 16); b = parseInt(h.substr(4, 2), 16); }
    else if ((m = String(c).match(/[\d.]+/g)) && m.length > 2) { r = +m[0]; g = +m[1]; b = +m[2]; }
    else return true;
    return (r * 299 + g * 587 + b * 114) / 1000 > 150;
  }
  function splashOut(k, a, url) {
    if (document.getElementById('hx-splash') || !APPS[k]) return;
    var u; try { u = new URL(url, location.href); } catch (e) { return; }
    var r = (a.querySelector('.hh-tile') || a).getBoundingClientRect();
    if (!r.width) return;
    var bg = bgFor(k, u.pathname), lt = isLight(bg), big = innerWidth >= 1000 ? 120 : 104;
    var el = document.createElement('div'); el.id = 'hx-splash'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'background:' + bg + ';--cx:' + (r.left + r.width / 2) + 'px;--cy:' + (r.top + r.height / 2) + 'px;--r0:' + (r.width / 2) + 'px;--big:' + big + 'px;' +
      '--wt:' + (lt ? 'rgba(30,45,74,.12)' : 'rgba(255,255,255,.18)') + ';--wi:' + (lt ? APPS[k][1] : '#fff');
    el.innerHTML = '<span class="hx-sic" style="left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px">' + art(k) + '</span><span class="hx-swait"><i></i></span>';
    document.body.appendChild(el);
    void el.offsetWidth; el.classList.add('go');
    setTimeout(function () { el.classList.add('slow'); }, 550);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 12000);
    try {
      sessionStorage.setItem('hutch-splash', JSON.stringify({ t: Date.now(), u: u.pathname + u.search, bg: bg,
        ic: 'data:image/svg+xml,' + encodeURIComponent(art(k).replace('<svg class="hx-art"', '<svg xmlns="http://www.w3.org/2000/svg"')) }));
    } catch (e) {}
  }
  /* laptops (Nov 5, Toby picked "line only"): a big screen gets no splash,
     just a quick press on the icon and the line across the top */
  /* Nov 15 (Toby): 290 ms down to 170, so phones start loading the app sooner (the circle grows in .16s) */
  var SPLASH_MS = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170;
  function pressIcon(a) { a.classList.remove('hx-press'); void a.offsetWidth; a.classList.add('hx-press'); }
  function loadBar(color) {
    if (document.getElementById('hx-load')) return;
    var b = document.createElement('div'); b.id = 'hx-load'; b.style.background = color;
    document.body.appendChild(b);
    void b.offsetWidth; b.style.opacity = '1'; b.style.width = '62%';
    setTimeout(function () { b.style.transition = 'width 6s cubic-bezier(.1,.6,.3,1)'; b.style.width = '90%'; }, 380);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 12000);
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || isEmbed || isWin) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    if (/\.(xml|json|rss|pdf|jpe?g|png|gif|webp|zip)$/i.test(u.pathname)) return;
    var k = a.getAttribute('data-app');
    if (k && APPS[k] && !DESK.matches) {
      /* the splash finishes growing before the page changes (Nov 5, Toby:
         pages now open so fast that the circle was cut off halfway) */
      e.preventDefault();
      if (document.getElementById('hx-splash')) return;
      splashOut(k, a, a.href);
      setTimeout(function () { location.href = a.href; }, SPLASH_MS);
    } else if (k && APPS[k]) { pressIcon(a); loadBar(APPS[k][1]); }
    else loadBar((APPS[appForPage()] || APPS.blog)[1]);
  });
  /* coming back to a page from the browser's memory: no leftovers */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    ['hx-splash', 'hx-load'].forEach(function (id) { var x = document.getElementById(id); if (x) x.remove(); });
  });

  window.hutch = { openSearch: openSearch, openDrawer: openDrawer, openSettings: openSettings, phase: PHASE, boot: function () { boot(true); } };
})();
