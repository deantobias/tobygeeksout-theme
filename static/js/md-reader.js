/* Markdown Reader (Dec 6, 2026) — the page at /reader/.
   Needs: marked.min.js, purify.min.js, md-reader-boot.js, and
   window.tgoMd (md-list.html: posts that pass the Markdown rule).

   Addresses inside the reader use the hash, so links can be shared:
     /reader/                                  -> the post list
     /reader/#/2026/12/05/some-post.md         -> that post */
(function () {
  'use strict';

  var HOST = location.host;
  var POST_RE = /^\/\d{4}\/\d{2}\/\d{2}\/[^\/?#]+\.md$/;
  var HTML_RE = /^\/\d{4}\/\d{2}\/\d{2}\/[^\/?#]+\.html$/;
  /* Two lists from the theme: window.tgoReader = posts the reader shows
     cleanly (reader-list.html); window.tgoMd = posts that also pass the
     stricter BonBon rule (md-list.html), which get the BonBon link. */
  var MD_OK = {}, BB_OK = {};
  (window.tgoReader || window.tgoMd || []).forEach(function (p) { MD_OK[p] = true; });
  (window.tgoMd || []).forEach(function (p) { BB_OK[p] = true; });

  var view = document.getElementById('view');
  var urlBox = document.getElementById('url');
  var bar = document.getElementById('progress');

  function htmlPath(mdPath) { return mdPath.replace(/\.md$/, '.html'); }
  function isMarkdownPost(mdPath) { return !!MD_OK[htmlPath(mdPath)]; }
  function isBonbonPost(mdPath) { return !!BB_OK[htmlPath(mdPath)]; }
  /* Every post opens clean in Readdown from its .md copy (Toby, Dec 6).
     The .html address shows the true blog version in the frame. */
  function readerHref(mdPath) { return '#' + mdPath; }
  function dateOf(path) {
    var m = path.match(/^\/(\d{4})\/(\d{2})\/(\d{2})\//);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function longDate(d) {
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) { n[k] = props[k]; });
    (kids || []).forEach(function (c) { n.append(c); });
    return n;
  }
  var BONBON_ICON = 'https://cdn.uploads.micro.blog/95313/2026/96d2b976df.jpg';
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

  /* ---------- Markdown -> clean HTML ---------- */
  /* Content tags only. HTML posts come through too: tables, figures and
     video embeds stay, classes and styles go, so every post reads clean. */
  var ALLOWED_TAGS = ['p', 'br', 'em', 'strong', 'b', 'i', 'u', 'blockquote', 'img', 'a', 'div', 'span',
    'h1', 'h2', 'h3', 'h4', 'h5', 'ul', 'ol', 'li', 'hr', 'code', 'pre', 'del', 's', 'sup', 'sub', 'small', 'mark',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'figure', 'figcaption', 'iframe'];
  var ALLOWED_ATTR = ['href', 'src', 'alt', 'title', 'class', 'style', 'colspan', 'rowspan', 'allow', 'allowfullscreen'];
  var VIDEO_RE = /^https:\/\/(www\.)?(youtube(-nocookie)?\.com|player\.vimeo\.com)\//;

  /* HTML posts, tidied for reading:
     - Markdown written inside HTML (a photo or link in a table cell) shows
       as text there, so it gets turned into the real thing.
     - Layout tables (one cell per row, like a review card's frame) become
       plain blocks; real tables (two or more columns) stay as tables.
     - Only YouTube and Vimeo players stay; other embeds become a link. */
  function tidy(box) {
    var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), hits = [];
    while (w.nextNode()) if (/!?\[[^\]]*\]\([^)\s]+\)|\*\*[^*]+\*\*/.test(w.currentNode.nodeValue)) hits.push(w.currentNode);
    hits.forEach(function (n) {
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('code, pre')) return;
      var tmp = document.createElement('span');
      tmp.innerHTML = DOMPurify.sanitize(marked.parseInline(n.nodeValue), { ALLOWED_TAGS: ['a', 'img', 'em', 'strong', 'b', 'i', 'code', 'br'], ALLOWED_ATTR: ['href', 'src', 'alt', 'title'] });
      n.replaceWith.apply(n, Array.prototype.slice.call(tmp.childNodes));
    });
    /* Cleanup (Toby, Dec 6): blog-only bits that show up empty once the
       styling comes off, like the book card's progress bar.
       1. Tables, rows and cells with no words, photo or video go.
       2. Layout tables (one cell per row, or cells holding photos, lists,
          headings or other tables) become plain blocks, outermost first,
          so a data table inside (Author / Published) stays a table.
       3. Real data tables (short text in cells) stay, with thin lines. */
    var slice = function (list) { return Array.prototype.slice.call(list); };
    function stuff(n) {
      return (n.textContent || '').replace(/\u00a0/g, ' ').trim().length > 0 || !!n.querySelector('img, iframe, video');
    }
    slice(box.querySelectorAll('table')).forEach(function (t) { if (!stuff(t)) t.remove(); });
    slice(box.querySelectorAll('tr')).forEach(function (r) { if (!stuff(r)) r.remove(); });
    slice(box.querySelectorAll('td, th')).forEach(function (c) { if (!stuff(c)) c.remove(); });
    function cellsOf(t) {
      return slice(t.rows).reduce(function (all, r) { return all.concat(slice(r.cells)); }, []);
    }
    function isLayout(t) {
      var rows = slice(t.rows);
      if (!rows.length) return true;
      if (rows.every(function (r) { return r.cells.length <= 1; })) return true;
      return cellsOf(t).some(function (c) { return !!c.querySelector('img, figure, iframe, table, ul, ol, blockquote, h1, h2, h3, h4'); });
    }
    var guard = 0, lay;
    while (guard++ < 60 && (lay = slice(box.querySelectorAll('table')).filter(isLayout)[0])) {
      var frag = document.createDocumentFragment();
      cellsOf(lay).forEach(function (c) {
        if (!stuff(c)) return;
        var d = el('div', { className: 'cell' });
        while (c.firstChild) d.append(c.firstChild);
        frag.append(d);
      });
      lay.replaceWith(frag);
    }
    box.querySelectorAll('iframe').forEach(function (f) {
      var src = f.getAttribute('src') || '';
      if (VIDEO_RE.test(src)) { f.removeAttribute('width'); f.removeAttribute('height'); f.setAttribute('loading', 'lazy'); return; }
      f.replaceWith(el('p', { className: 'embed-note', textContent: 'An embed lives here in the original post.' }));
    });
    /* Whatnots: empty paragraphs, boxes, links and headings left behind
       (spacers, icon-only bits), and runs of line breaks, go too. */
    slice(box.querySelectorAll('p, div, span, a, h1, h2, h3, h4, h5, blockquote, figure, figcaption, li, ul, ol')).reverse().forEach(function (n) {
      if (!stuff(n)) n.remove();
    });
    slice(box.querySelectorAll('br')).forEach(function (br) {
      var prev = br.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.nodeValue.trim()) prev = prev.previousSibling;
      if (prev && prev.nodeName === 'BR') br.remove();
    });
  }

  /* Keep only centering: class="center" or text-align:center become
     class="center". Every other class and style is dropped. */
  DOMPurify.addHook('afterSanitizeAttributes', function (n) {
    var centered = (n.classList && n.classList.contains('center')) ||
      /text-align\s*:\s*center/i.test(n.getAttribute('style') || '');
    n.removeAttribute('style');
    n.removeAttribute('class');
    if (centered) n.className = 'center';
  });

  function splitFrontMatter(md) {
    var m = md.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
    if (!m) return { meta: {}, body: md };
    var meta = {};
    m[1].split('\n').forEach(function (line) {
      var k = line.match(/^(\w+):\s*(.*)$/);
      if (k) meta[k[1]] = k[2].replace(/^["']|["']$/g, '');
    });
    return { meta: meta, body: md.slice(m[0].length) };
  }

  /* Send each link to the right place: Markdown posts stay in the
     reader, other posts and pages open on the blog, other sites open
     in a new tab. */
  function routeLink(a) {
    var url;
    try { url = new URL(a.getAttribute('href'), location.origin + '/'); } catch (e) { return; }
    if (url.host === HOST && /^\/\d{4}\/\d{2}\/\d{2}\/[^\/]+\.(md|html)$/.test(url.pathname)) {
      var md = url.pathname.replace(/\.html$/, '.md');
      a.href = readerHref(md);
      return;
    }
    if (url.host === HOST && /\.md$/.test(url.pathname)) a.href = url.pathname.replace(/\.md$/, '.html');
    if (a.getAttribute('href').charAt(0) === '#') return;
    /* Own blog: same tab, so Back returns to the reader (Toby, Dec 6). */
    if (url.host === HOST) return;
    a.target = '_blank';
    a.rel = 'noopener';
    a.append(el('span', { className: 'sr', textContent: ' (opens in a new tab)' }));
  }

  function render(md) {
    var parts = splitFrontMatter(md);
    var text = parts.body;
    if (parts.meta.title && !/^\s*#\s/.test(text)) text = '# ' + parts.meta.title + '\n\n' + text;
    var box = el('article');
    box.innerHTML = DOMPurify.sanitize(marked.parse(text), { ALLOWED_TAGS: ALLOWED_TAGS, ALLOWED_ATTR: ALLOWED_ATTR });
    tidy(box);
    box.querySelectorAll('a[href]').forEach(routeLink);
    box.querySelectorAll('img').forEach(function (img) {
      img.loading = 'lazy';
      img.addEventListener('click', function () { window.open(img.src, '_blank', 'noopener'); });
      photoExtras(img);
    });
    return box;
  }

  /* ---------- Captions and ALT badges (Toby, Dec 6) ----------
     1. A photo's own caption shows under it: a <figcaption> already does
        (CSS), and a Markdown title, ![alt](photo.jpg "caption"), becomes one.
     2. Photos with real alt text get a small ALT badge; tap it to see the
        description. The pop-up is hidden from screen readers, which already
        read the alt text from the photo, so nobody gets it twice. No badge
        for empty alt or a bare filename like IMG_2041.jpg. */
  function realAlt(t) {
    t = (t || '').trim();
    if (t.length < 3) return '';
    if (/\.(jpe?g|png|gif|webp|heic|avif)$/i.test(t)) return '';
    if (/^(img|image|photo|pic|picture|dsc|pxl|screenshot)[\s_-]*\d*$/i.test(t)) return '';
    if (/^(img|dsc|pxl)[_-]?\d{3,}/i.test(t)) return '';
    return t;
  }
  /* Dec 6 (Toby): how photos sit on the page. Readdown only changes how
     they look, never the post itself; the full-size photo is a tap away.
     (Dec 6, Toby: no special Watch Log layout; posters follow the same
     tall-photo rule as every photo, plain Markdown with smaller images.)
     - A tall photo (taken upright, posters) shows smaller, so it doesn't
       fill the screen. Wide photos stay full width.
     - A photo alone on its line is centered, no center div needed. */
  function photoLook(img) {
    var p = img.parentNode;
    if (p && p.tagName === 'P' && !(p.textContent || '').trim() && p.querySelectorAll('img').length === 1) p.classList.add('solo');
    function size() { if (img.naturalWidth && img.naturalHeight > img.naturalWidth * 1.15) img.classList.add('tall'); }
    if (img.complete) size(); else img.addEventListener('load', size, { once: true });
    return false;
  }
  function photoExtras(img) {
    photoLook(img);
    var cap = (img.getAttribute('title') || '').trim(), alt = realAlt(img.getAttribute('alt'));
    img.removeAttribute('title');
    if (cap && cap !== (img.getAttribute('alt') || '').trim() && !img.closest('figure')) {
      var fig = el('figure', { className: 'photo' });
      img.parentNode.insertBefore(fig, img);
      fig.append(img, el('figcaption', { textContent: cap }));
    }
    if (!alt) return;
    var wrap = el('span', { className: 'altwrap' });
    img.parentNode.insertBefore(wrap, img);
    var btn = el('button', { type: 'button', className: 'altbtn' });
    btn.setAttribute('aria-label', 'Photo description');
    btn.setAttribute('aria-expanded', 'false');
    var pop = el('span', { className: 'altpop', hidden: true });
    pop.setAttribute('aria-hidden', 'true');
    wrap.append(img, btn, pop);
    function toggle(e) {
      e.preventDefault(); e.stopPropagation();
      /* the words go in only when opened, so they never count toward the
         reading time or show up in a list excerpt */
      var on = pop.hidden; pop.textContent = on ? alt : ''; pop.hidden = !on;
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      btn.classList.toggle('on', on);
    }
    btn.addEventListener('click', toggle);
    pop.addEventListener('click', toggle);
    btn.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) toggle(e); });
  }

  /* ---------- Loading ---------- */
  function loading(on) { bar.className = 'progress' + (on ? ' go' : ' done'); }
  function setAddress(path) { urlBox.value = location.protocol + '//' + HOST + (path === '/' ? '/index.md' : path); }

  function fetchText(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    });
  }

  function showMessage(title, text) {
    view.replaceChildren(
      el('a', { href: '#/', className: 'back', textContent: '← All posts' }),
      el('h1', { textContent: title }),
      el('p', { textContent: text })
    );
    document.title = title;
  }

  /* ---------- Post list (from Micro.blog's /index.md) ---------- */
  var indexCache = null;

  /* View: full posts (default, Toby Dec 6) or a title list. Remembered
     per reader. */
  var VIEW_KEY = 'tgo-reader-view';
  function getView() {
    try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'full'; } catch (e) { return 'full'; }
  }
  function setView(v) { try { localStorage.setItem(VIEW_KEY, v); } catch (e) {} }

  /* Split /index.md into posts: each "## [Title](</...md>)" heading starts
     one, and its body runs to the next post heading. */
  function splitIndex(md) {
    var re = /^##\s+\[(.+?)\]\(<?(\/\d{4}\/\d{2}\/\d{2}\/[^)\s>]+\.md)>?\)\s*$/gm, m, heads = [];
    while ((m = re.exec(md))) heads.push({ title: m[1].replace(/\\([\[\]()*_`])/g, '$1'), path: m[2], start: m.index, after: re.lastIndex });
    var seen = {};
    return heads.map(function (h, i) {
      var body = md.slice(h.after, i + 1 < heads.length ? heads[i + 1].start : md.length);
      /* Micros: Micro.blog's index.md labels untitled posts with their date
         (2026-12-05). They get no title here, like on the home page. */
      return { title: h.title, path: h.path, body: body, micro: /^\d{4}-\d{2}-\d{2}$/.test(h.title) };
    }).filter(function (p) { if (seen[p.path]) return false; seen[p.path] = true; return true; });
  }

  function excerpt(md) {
    var box = render(md), t = (box.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) return box.querySelector('img') ? 'Photo' : 'Micro post';
    if (t.length <= 90) return t;
    var cut = t.slice(0, 90), sp = cut.lastIndexOf(' ');
    return (sp > 60 ? cut.slice(0, sp) : cut) + '…';
  }

  function viewSwitch(current) {
    var g = el('div', { className: 'seg viewseg' });
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', 'Show posts as');
    [['full', 'Full posts'], ['list', 'List']].forEach(function (o) {
      var b = el('button', { type: 'button', textContent: o[1] });
      b.setAttribute('aria-pressed', String(o[0] === current));
      b.addEventListener('click', function () { setView(o[0]); showIndex(); });
      g.append(b);
    });
    return g;
  }

  /* Reading time (Toby, Dec 6): minutes, not words, like "N min read"
     on the blog. Shown only for posts of 2 minutes or more. */
  function readMins(node) {
    var words = ((node && node.textContent) || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  }

  /* Classic or Hutch (Toby, Dec 6): Readdown reads the reader's own
     Classic/Hutch setting, the same one the theme uses (tgo-hutch = on).
     Hutch readers' "Original post" for reviews and books, words and On
     This Day posts opens that post inside the Den, Word Nerd or Memories
     (those apps show more, like a book's progress). Everyone else, and
     every other post, gets the single post. */
  function hutchOn() { try { return localStorage.getItem('tgo-hutch') === 'on'; } catch (e) { return false; } }
  var APP_OF = {};
  (window.tgoReaderPosts || []).forEach(function (x) { if (x.a) APP_OF[x.p] = x.a; });
  /* Opened from a Hutch app's R↓ button (?from=den, Dec 6): the post it
     opened on is that app's, however old, so its bottom link says Open in Den */
  (function () {
    try {
      var f = new URLSearchParams(location.search).get('from'), h = decodeURIComponent(location.hash.slice(1));
      if (/^(den|words|memories)$/.test(f || '') && /^\/\d{4}\/\d{2}\/\d{2}\/[^\/]+\.md$/.test(h) && !APP_OF[h]) APP_OF[h] = f;
    } catch (e) {}
  })();
  function originalHref(path) {
    var app = hutchOn() && APP_OF[path], u = htmlPath(path);
    if (app === 'den') return '/watching/#open=u-' + encodeURIComponent(u);
    if (app === 'words') return '/categories/word-of-the-day/#w=' + encodeURIComponent(u);
    if (app === 'memories') return '/memories/#post=' + encodeURIComponent(u);
    return '#' + u;
  }

  function postFoot(path, mins) {
    var d = dateOf(path), foot = el('p', { className: 'foot' });
    if (d) foot.append(el('time', { dateTime: path.slice(1, 11).replace(/\//g, '-'), textContent: longDate(d) }), el('span', { className: 'dot', textContent: ' · ', ariaHidden: 'true' }));
    if (mins >= 2) foot.append(document.createTextNode(mins + ' min read'), el('span', { className: 'dot', textContent: ' · ', ariaHidden: 'true' }));
    /* Hutch readers see the app's name instead ("Open in Den"): the app
       has its own link to the original post (Toby, Dec 6). */
    var app = hutchOn() && APP_OF[path];
    var label = app === 'den' ? 'Open in Den' : app === 'words' ? 'Open in Word Nerd' : app === 'memories' ? 'Open in Memories'
      : isMarkdownPost(path) ? 'Original post' : 'Original post (full design)';
    foot.append(el('a', { href: originalHref(path), textContent: label }));
    /* Open in BonBon (Dec 6): same .md file in a true Markdown browser.
       Icon: Toby's copy of BonBon's dog favicon in his uploads. */
    if (isBonbonPost(path)) {
      var bb = el('a', { className: 'bonbon', href: 'https://demo.bonbonweb.org/?url=' + encodeURIComponent(location.origin + path), target: '_blank', rel: 'noopener' });
      bb.append(el('img', { src: BONBON_ICON, alt: '', width: 16, height: 16 }), document.createTextNode('BonBon'), el('span', { className: 'sr', textContent: ' (opens in a new tab)' }));
      foot.append(el('span', { className: 'dot', textContent: ' · ', ariaHidden: 'true' }), bb);
    }
    return foot;
  }
  /* Dec 15 (Toby: BonBon should stay inside Hutch): when Readdown is open in
     a Hutch window on a computer, BonBon opens in Hutch's BonBon window
     instead of a new tab */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (!/^https:\/\/([a-z0-9-]+\.)*bonbonweb\.org\//i.test(a.href)) return;
    var T = null;
    try { if (window.top !== window && window.top.hutchWin && window.top.document.documentElement.classList.contains('hutch-hs') && window.top.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1000px)').matches) T = window.top.hutchWin; } catch (er) {}
    if (!T) return;
    e.preventDefault(); T.open(a.href, 'bonbon');
  }, true);

  /* ---------- Which posts: the last two weeks (Toby, Dec 6) ----------
     The theme bakes in the last three weeks of posts (reader-list.html,
     window.tgoReaderPosts: path, title, date), and the reader keeps the
     last 14 days by today's date. Micro.blog's /index.md only holds the
     newest 25, so it's used just for the post bodies it has; every other
     post loads its own .md file as you scroll to it. If the theme's list
     is missing, the reader falls back to /index.md alone. */
  var DAYS = 14;
  function recentPosts() {
    var data = window.tgoReaderPosts;
    if (!Array.isArray(data) || !data.length) return null;
    var c = new Date(); c.setDate(c.getDate() - DAYS);
    var cut = c.getFullYear() + '-' + ('0' + (c.getMonth() + 1)).slice(-2) + '-' + ('0' + c.getDate()).slice(-2);
    return data.filter(function (x) { return x.d >= cut; }).map(function (x) {
      return { title: x.t || '', path: x.p, micro: !x.t };
    });
  }
  var indexBodies = null;
  function bodyFor(p) {
    if (p.body !== undefined) return Promise.resolve(p.body);
    if (!indexBodies) indexBodies = fetchText('/index.md').then(function (md) {
      var map = {};
      splitIndex(md).forEach(function (q) { map[q.path] = q.body; });
      return map;
    }).catch(function () { return {}; });
    return indexBodies.then(function (map) {
      if (map[p.path] !== undefined) return map[p.path];
      /* A post's own .md starts with "# Title"; the list shows the title
         itself, so drop that line. */
      return fetchText(p.path).then(function (md) { return p.micro ? md : md.replace(/^\s*#\s[^\n]*\n+/, ''); });
    }).then(function (md) { p.body = md; return md; });
  }
  var bodyObs = null;

  /* Long posts in the full-posts view (Toby, Dec 6, option B): a post
     taller than about a screen and a half shows its first two paragraphs
     whole (photos in between too), stops at that clean break, and gets a
     "Read more" button that opens the rest right there. Nothing is cut
     mid-sentence. Short posts and micros show whole. Photos still loading
     can make a post grow, so it checks again once they're in. */
  var CLAMP = 560, KEEP = 2;
  /* Dec 6 (Toby): Read more opens the full post on its own page, like the
     title does (most blogs work that way, and a reader who changes their
     mind just taps Back and lands where they left off in the list). */
  function clampLong(slot, key) {
    function check() {
      if (slot.classList.contains('open') || slot.querySelector('.later')) return;
      if (slot.scrollHeight <= CLAMP * 1.35) return;
      var kids = Array.prototype.slice.call(slot.children), shown = 0, cut = -1;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i], text = (k.textContent || '').trim();
        if (text.length > 0 && !/^(IMG|FIGURE)$/.test(k.tagName)) shown++;
        if (shown >= KEEP) { cut = i + 1; break; }
      }
      if (cut < 0 || kids.length - cut < 2) return;
      kids.slice(cut).forEach(function (k) { k.classList.add('later'); });
      slot.classList.add('clamped');
      var mins = readMins(slot);
      var label = mins >= 2 ? 'Read more · ' + mins + ' min' : 'Read more';
      var btn = key ? el('a', { className: 'readmore', href: readerHref(key), textContent: label })
        : el('button', { type: 'button', className: 'readmore', textContent: label });
      if (!key) btn.addEventListener('click', function () {
        slot.querySelectorAll('.later').forEach(function (k) { k.classList.remove('later'); });
        slot.classList.remove('clamped');
        slot.classList.add('open');
        btn.remove();
      });
      slot.after(btn);
    }
    check();
    slot.querySelectorAll('img').forEach(function (img) { if (!img.complete) img.addEventListener('load', check, { once: true }); });
  }

  function showIndex() {
    /* Back from a post: put the list back exactly as it was, at the same
       spot, so the next post is right there (Toby, Dec 6) */
    if (cameBack && saved) {
      view.replaceChildren.apply(view, saved.nodes);
      setAddress('/');
      document.title = 'Readdown · Toby Geeks Out!';
      var y = saved.y; saved = null;
      window.scrollTo(0, y);
      requestAnimationFrame(function () { window.scrollTo(0, y); });
      return;
    }
    saved = null;
    setAddress('/');
    document.title = 'Readdown · Toby Geeks Out!';
    if (bodyObs) { bodyObs.disconnect(); bodyObs = null; }
    var baked = recentPosts();
    var got = baked ? Promise.resolve(baked)
      : (indexCache ? Promise.resolve(splitIndex(indexCache)) : (loading(true), fetchText('/index.md').then(function (md) { indexCache = md; return splitIndex(md); })));
    got.then(function (posts) {
      loading(false);
      var mode = getView();
      var frag = document.createDocumentFragment();
      frag.append(el('div', { className: 'index-head' }, [
        /* "Full blog" link removed Dec 6 (Toby): the blog's name in the
           strip at the top goes home now, on every view */
        el('h1', { textContent: 'Latest from Toby Geeks Out!' })
      ]));
      frag.append(el('div', { className: 'index-bar' }, [
        el('p', { className: 'intro', textContent: baked ? 'The last two weeks, clean and simple.' : 'The newest posts, clean and simple.' }),
        viewSwitch(mode)
      ]));

      var box = el('div', { className: mode === 'full' ? 'feed' : 'index' });
      if (mode === 'full') {
        if ('IntersectionObserver' in window) {
          bodyObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              if (!en.isIntersecting) return;
              bodyObs.unobserve(en.target);
              en.target._load();
            });
          }, { rootMargin: '800px 0px' });
        }
        posts.forEach(function (p) {
          var art = el('article');
          if (p.micro) art.classList.add('micro');
          if (!p.micro) art.append(el('h2', { className: 'post-title' }, [el('a', { href: readerHref(p.path), textContent: p.title })]));
          var slot = el('div', { className: 'pbody' }, [el('p', { className: 'loadingtext', textContent: 'Loading…' })]);
          slot._load = function () {
            bodyFor(p).then(function (md) {
              var body = render(md);
              slot.replaceChildren();
              while (body.firstChild) slot.append(body.firstChild);
              clampLong(slot, p.path);
            }).catch(function () {
              slot.replaceChildren(el('p', { className: 'skip' }, [
                document.createTextNode('This post didn’t load. '),
                el('a', { href: '#' + htmlPath(p.path), textContent: 'See the original' })
              ]));
            });
          };
          art.append(slot);
          if (bodyObs) bodyObs.observe(slot); else slot._load();
          art.append(postFoot(p.path));
          box.append(art);
        });
      } else {
        var lastDay = '', ul = null;
        posts.forEach(function (p) {
          var d = dateOf(p.path), day = d ? longDate(d) : '';
          if (day !== lastDay || !ul) {
            box.append(el('h2', { textContent: day }));
            ul = el('ul');
            box.append(ul);
            lastDay = day;
          }
          var t = el('span', { className: p.micro ? 't micro' : 't', textContent: p.micro ? 'Micro post' : p.title });
          if (p.micro) bodyFor(p).then(function (md) { t.textContent = excerpt(md); }).catch(function () {});
          ul.append(el('li', null, [el('a', { href: readerHref(p.path) }, [t])]));
        });
      }
      if (!posts.length) box.append(el('p', { textContent: 'No posts in the last two weeks.' }));
      box.append(el('p', { className: 'more' }, [
        document.createTextNode(baked ? 'That’s the last two weeks. Older posts are in the ' : 'These are the newest posts. Older ones are in the '),
        el('a', { href: '/archive/', textContent: 'Archive' }),
        document.createTextNode(' on the full blog.')
      ]));
      frag.append(box);
      view.replaceChildren(frag);
      window.scrollTo(0, 0);
      restoreSpot();
    }).catch(function () {
      loading(false);
      showMessage('Couldn’t load the post list', 'Check your connection and tap reload.');
    });
  }

  /* Coming back from the full blog with Back: put the reader where it
     was (the list or full posts load after the page does, so the browser
     can't do it alone). */
  var SPOT_KEY = 'tgo-reader-spot';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.getAttribute('href').charAt(0) === '#') return;
    try { sessionStorage.setItem(SPOT_KEY, JSON.stringify({ at: current(), y: window.scrollY })); } catch (err) {}
  });
  function restoreSpot() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SPOT_KEY) || 'null');
      sessionStorage.removeItem(SPOT_KEY);
      if (s && s.at === current()) window.scrollTo(0, s.y);
    } catch (e) {}
  }

  /* ---------- One post ---------- */
  function showPost(path) {
    setAddress(path);
    loading(true);
    fetchText(path).then(function (md) {
      loading(false);
      var box = render(md);
      var frag = document.createDocumentFragment();
      /* "← All posts" removed Dec 6 (Toby): the house button goes to the
         list, and Back returns to your spot in it */
      frag.append(box);
      /* Title stays on top, bold. The date sits quietly at the end with
         the link to the original post (Toby, Dec 6). */
      var h1 = box.querySelector('h1'), d = dateOf(path);
      document.title = h1 ? h1.textContent : (d ? longDate(d) : 'Toby Geeks Out!');
      /* Reading time on titled posts only (micros skip it, like the blog). */
      var foot = postFoot(path, h1 ? readMins(box) : 0);
      frag.append(foot);
      view.replaceChildren(frag);
      window.scrollTo(0, 0);
      restoreSpot();
    }).catch(function () {
      loading(false);
      showMessage('Post not found', 'That post doesn’t have a Markdown version, or it couldn’t load. Try the post list instead.');
    });
  }

  /* ---------- HTML posts, inside the reader (Toby, Dec 6) ----------
     The blog's own page in a frame, with the blog's header, rail, tab bar
     and footer hidden, so the post looks exactly like the blog. Same site,
     so the reader can tidy the page and size the frame to fit. */
  /* Dec 6: the post's own R↓ Readdown pill is hidden too (we're already in Readdown) */
  var HIDE_CHROME = '.site-header,.site-rail,.mobile-tab-bar,.site-footer,#scroll-bar,.skip-link,.post-rd{display:none!important}' +
    'html,body{padding-top:0!important;padding-bottom:0!important;margin-top:0!important}';
  var wrapEl = document.querySelector('.wrap');
  var frameObs = null;
  function plainView() {
    wrapEl.classList.remove('wide');
    if (frameObs) { frameObs.disconnect(); frameObs = null; }
  }
  function showHtmlPost(path) {
    setAddress(path);
    loading(true);
    wrapEl.classList.add('wide');
    var f = el('iframe', { className: 'blogframe', src: path, title: 'Blog post' });
    f.addEventListener('load', function () {
      loading(false);
      var d;
      try { d = f.contentDocument; } catch (e) { return; }
      if (!d || !d.documentElement) return;
      var st = d.createElement('style');
      st.textContent = HIDE_CHROME;
      d.head.appendChild(st);
      if (d.title) document.title = d.title;
      function fit() { f.style.height = d.documentElement.scrollHeight + 'px'; }
      fit();
      if (window.ResizeObserver) { frameObs = new ResizeObserver(fit); frameObs.observe(d.documentElement); }
      setTimeout(fit, 600);
      /* Links in the post: posts stay in the reader, the rest of the blog
         opens in this tab, other sites in a new tab. */
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || e.defaultPrevented || a.getAttribute('href').charAt(0) === '#') return;
        var u;
        try { u = new URL(a.href); } catch (err) { return; }
        e.preventDefault();
        if (u.host === HOST && /^\/\d{4}\/\d{2}\/\d{2}\/[^\/]+\.(md|html)$/.test(u.pathname)) {
          location.hash = readerHref(u.pathname.replace(/\.html$/, '.md')).slice(1);
        } else if (u.host === HOST) {
          window.location.href = u.href;
        } else {
          window.open(u.href, '_blank', 'noopener');
        }
      });
      restoreSpot();
    });
    var back = el('div', { className: 'framebar' }, [el('a', { href: '#' + path.replace(/\.html$/, '.md'), className: 'back', textContent: '← Clean version' })]);
    view.replaceChildren(back, f);
    window.scrollTo(0, 0);
  }

  /* ---------- Back / forward ----------
     Dec 6 (Toby): the arrows go by the browser's own history. Each page
     the reader shows gets a number stamped on its history entry, so Back
     is only lit when there's a reader page behind this one, and Forward
     only when there's one ahead. (The old guess-the-list version got it
     wrong after the Home button: Back went gray while Forward lit up.) */
  var pos = 0, last = -1, MAX_KEY = 'tgo-reader-max';
  function current() {
    var h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    return h || '/';
  }
  function getMax() { try { return +sessionStorage.getItem(MAX_KEY) || 0; } catch (e) { return 0; } }
  function setMax(n) { try { sessionStorage.setItem(MAX_KEY, String(n)); } catch (e) {} }
  function stamp() {
    var st = history.state;
    if (st && typeof st.rd === 'number') { pos = st.rd; }
    else {
      /* a new page: one past the last one shown (the first page is 0),
         and nothing is ahead of it any more */
      pos = last + 1;
      setMax(pos);
      try { history.replaceState({ rd: pos }, '', location.href); } catch (e) {}
    }
    last = pos;
  }
  /* Dec 6 (Toby): opened from the blog (the R↓ button on a post, or the
     home page link), the first Readdown page can still go Back: it takes
     you back to the blog page you came from, like a real browser. */
  var fromBlog = false;
  try { fromBlog = history.length > 1 && !!document.referrer && new URL(document.referrer).origin === location.origin && !/\/reader\/?$/.test(new URL(document.referrer).pathname); } catch (e) {}
  function updateButtons() {
    var b = document.getElementById('back');
    b.disabled = pos <= 0 && !fromBlog;
    b.setAttribute('aria-label', pos <= 0 && fromBlog ? 'Back to the blog' : 'Back');
    document.getElementById('fwd').disabled = pos >= getMax();
  }
  function route() {
    var h = current();
    if (onList && h !== '/') saved = { nodes: Array.prototype.slice.call(view.childNodes), y: window.scrollY };
    onList = h === '/';
    stamp();
    updateButtons();
    if (HTML_RE.test(h)) showHtmlPost(h);
    else {
      plainView();
      if (POST_RE.test(h)) showPost(h);
      else showIndex();
    }
    cameBack = false;
  }
  function go(path) {
    if (current() === path) route();
    else location.hash = path;
  }
  /* Back / Forward (not a tap on a link or Home): the list may be put
     back as it was. Leaving the list keeps it, with where you were. */
  var cameBack = false, saved = null, onList = false;
  window.addEventListener('popstate', function () { cameBack = true; });
  /* Readdown puts the list's spot back itself */
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  window.addEventListener('hashchange', route);
  document.getElementById('back').addEventListener('click', function () { history.back(); });
  document.getElementById('fwd').addEventListener('click', function () { history.forward(); });
  document.getElementById('home').addEventListener('click', function () { go('/'); });
  document.getElementById('reload').addEventListener('click', function () { indexCache = null; indexBodies = null; route(); });

  /* ---------- Address box ---------- */
  document.getElementById('addr').addEventListener('submit', function (e) {
    e.preventDefault();
    var raw = urlBox.value.trim();
    if (!raw) return;
    if (!/^https?:\/\//i.test(raw)) raw = raw.charAt(0) === '/' ? location.origin + raw : 'https://' + raw;
    var url = null;
    try { url = new URL(raw); } catch (err) {}
    urlBox.blur();
    if (!url || url.host !== HOST) {
      setAddress(current());
      showMessage('Only Toby Geeks Out! here', 'This reader opens Markdown files from ' + HOST + ' only.');
      return;
    }
    var path = url.pathname.replace(/\.html$/, '.md');
    if (path === '/' || path === '/index.md' || path === '/reader/') return go('/');
    if (POST_RE.test(path)) return go(readerHref(path).slice(1));
    showMessage('Not a post', 'That address isn’t one of the posts. Try the post list instead.');
  });
  urlBox.addEventListener('focus', function () { urlBox.select(); });

  /* ---------- Fonts and text size ----------
     Dec 6 (Toby): Aa moved through the fonts, 70s -> Modern -> Typewriter.
     Dec 15 (Toby, Hutch's Aa menu): Aa opens a small menu with both, Font
     (70s, Modern, Typewriter) and Text size (100, 115, 125, 150%, only the
     words grow). Readdown keeps its own size, apart from Hutch's. The menu
     stays open to try them, and closes on a tap outside, Aa again, or Esc. */
  var FONTS = ['70s', 'modern', 'plain'];
  var FONT_NAMES = { '70s': '70s', 'modern': 'Modern', 'plain': 'Typewriter' };
  var SIZES = [100, 115, 125, 150];
  var fontBtn = document.getElementById('fontbtn');
  var aaPop = null;
  fontBtn.setAttribute('aria-label', 'Font and text size');
  fontBtn.setAttribute('aria-haspopup', 'dialog');
  fontBtn.setAttribute('aria-expanded', 'false');
  function aaClose() {
    if (!aaPop) return;
    aaPop.remove(); aaPop = null; fontBtn.setAttribute('aria-expanded', 'false');
  }
  function aaRow(label, items, cur, attr) {
    return '<div class="aa-k">' + label + '</div><div class="aa-row" role="group" aria-label="' + label + '">' +
      items.map(function (it) { var on = String(it[0]) === String(cur);
        return '<button type="button" ' + attr + '="' + it[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + it[1] + '</button>'; }).join('') + '</div>';
  }
  function aaOpen() {
    var curF = document.documentElement.getAttribute('data-font') || '70s';
    var curS = +(document.documentElement.getAttribute('data-rts') || 100);
    var p = document.createElement('div');
    p.className = 'aa-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Font and text size');
    p.innerHTML = aaRow('Font', FONTS.map(function (f) { return [f, FONT_NAMES[f]]; }), curF, 'data-font') +
      aaRow('Text size', SIZES.map(function (v) { return [v, v + '%']; }), curS, 'data-size') +
      '<p>Only the words get bigger.</p>';
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(b.parentNode.querySelectorAll('button'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      if (b.hasAttribute('data-font')) window.tgoReaderFont(b.getAttribute('data-font'), true);
      else window.tgoReaderSize(b.getAttribute('data-size'), true);
    });
    document.body.appendChild(p);
    var r = fontBtn.getBoundingClientRect(), w = p.offsetWidth;
    p.style.top = Math.round(r.bottom + 6) + 'px';
    p.style.left = Math.round(Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))) + 'px';
    aaPop = p; fontBtn.setAttribute('aria-expanded', 'true');
    var f = p.querySelector('button.on'); if (f) try { f.focus({ preventScroll: true, focusVisible: false }); } catch (er) {}
  }
  fontBtn.addEventListener('click', function () { if (aaPop) aaClose(); else aaOpen(); });
  document.addEventListener('pointerdown', function (e) { if (aaPop && !aaPop.contains(e.target) && !fontBtn.contains(e.target)) aaClose(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aaPop) { aaClose(); fontBtn.focus(); } });
  window.addEventListener('resize', aaClose);

  /* ---------- Welcome / About (Dec 6) ----------
     Opens by itself on a reader's first visit, until they tick "Don't
     show this again". The (i) button opens it any time. Text lives in
     static/about-reader.md. */
  var WELCOME_KEY = 'tgo-reader-welcome';
  var dlg = document.getElementById('welcome');
  var dlgBody = document.getElementById('welcome-body');
  var dlgHide = document.getElementById('welcome-hide');
  var aboutLoaded = false;
  function openWelcome() {
    if (!dlg || !dlg.showModal) return;
    var ready = aboutLoaded ? Promise.resolve() : fetchText('/about-reader.md').then(function (md) {
      var art = render(md);
      var h = art.querySelector('h1');
      if (h) h.id = 'welcome-title';
      dlgBody.replaceChildren(art);
      aboutLoaded = true;
    });
    ready.then(function () {
      try { dlgHide.checked = localStorage.getItem(WELCOME_KEY) === 'hide'; } catch (e) {}
      if (!dlg.open) dlg.showModal();
      dlgBody.scrollTop = 0;
    }).catch(function () {});
  }
  function closeWelcome() { if (dlg.open) dlg.close(); }
  if (dlg) {
    dlg.addEventListener('close', function () {
      try {
        if (dlgHide.checked) localStorage.setItem(WELCOME_KEY, 'hide');
        else localStorage.removeItem(WELCOME_KEY);
      } catch (e) {}
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeWelcome(); });
    document.getElementById('welcome-close').addEventListener('click', closeWelcome);
    document.getElementById('welcome-ok').addEventListener('click', closeWelcome);
    document.getElementById('infobtn').addEventListener('click', openWelcome);
    var hidden = false;
    try { hidden = localStorage.getItem(WELCOME_KEY) === 'hide'; } catch (e) {}
    if (!hidden) openWelcome();
  }

  route();
})();
