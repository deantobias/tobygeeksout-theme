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
  var MD_OK = {};
  (window.tgoMd || []).forEach(function (p) { MD_OK[p] = true; });

  var view = document.getElementById('view');
  var urlBox = document.getElementById('url');
  var bar = document.getElementById('progress');

  function htmlPath(mdPath) { return mdPath.replace(/\.md$/, '.html'); }
  function isMarkdownPost(mdPath) { return !!MD_OK[htmlPath(mdPath)]; }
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
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';

  /* ---------- Markdown -> clean HTML ---------- */
  var ALLOWED_TAGS = ['p', 'br', 'em', 'strong', 'b', 'i', 'blockquote', 'img', 'a', 'div',
    'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'hr', 'code', 'pre', 'del'];
  var ALLOWED_ATTR = ['href', 'src', 'alt', 'title', 'class', 'style'];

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
      if (isMarkdownPost(md)) { a.href = '#' + md; return; }
      a.href = htmlPath(md);
    }
    if (url.host === HOST && /\.md$/.test(url.pathname)) a.href = url.pathname.replace(/\.md$/, '.html');
    if (a.getAttribute('href').charAt(0) === '#') return;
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
    box.querySelectorAll('a[href]').forEach(routeLink);
    box.querySelectorAll('img').forEach(function (img) {
      img.loading = 'lazy';
      img.addEventListener('click', function () { window.open(img.src, '_blank', 'noopener'); });
    });
    return box;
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
      return { title: h.title, path: h.path, body: md.slice(h.after, i + 1 < heads.length ? heads[i + 1].start : md.length) };
    }).filter(function (p) { if (seen[p.path]) return false; seen[p.path] = true; return true; });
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

  function blogTag() {
    var tag = el('span', { className: 'tag' });
    tag.innerHTML = ARROW;
    tag.append(document.createTextNode('on the blog'));
    tag.append(el('span', { className: 'sr', textContent: ', opens in a new tab' }));
    return tag;
  }

  function postFoot(path) {
    var d = dateOf(path), foot = el('p', { className: 'foot' });
    if (d) foot.append(el('time', { dateTime: path.slice(1, 11).replace(/\//g, '-'), textContent: longDate(d) }), el('span', { className: 'dot', textContent: ' · ', ariaHidden: 'true' }));
    foot.append(el('a', { href: htmlPath(path), textContent: 'Original post' }));
    return foot;
  }

  function showIndex() {
    setAddress('/');
    document.title = 'Toby Geeks Out! in Markdown';
    var got = indexCache ? Promise.resolve(indexCache) : (loading(true), fetchText('/index.md'));
    got.then(function (md) {
      indexCache = md;
      loading(false);
      var posts = splitIndex(md), mode = getView();
      var frag = document.createDocumentFragment();
      frag.append(el('div', { className: 'index-head' }, [
        el('h1', { textContent: 'Toby Geeks Out! in Markdown' }),
        el('a', { href: '/', textContent: 'Full blog' })
      ]));
      frag.append(el('div', { className: 'index-bar' }, [
        el('p', { className: 'intro', textContent: 'Posts in gray read best on the full blog.' }),
        viewSwitch(mode)
      ]));

      var box = el('div', { className: mode === 'full' ? 'feed' : 'index' });
      if (mode === 'full') {
        posts.forEach(function (p) {
          var ok = isMarkdownPost(p.path);
          var art = el('article', { className: ok ? 'md' : 'blog' });
          var link = el('a', { href: ok ? '#' + p.path : htmlPath(p.path), textContent: p.title });
          var h2 = el('h2', { className: 'post-title' }, [link]);
          art.append(h2);
          if (ok) {
            var body = render(p.body);
            while (body.firstChild) art.append(body.firstChild);
          } else {
            link.target = '_blank';
            link.rel = 'noopener';
            h2.append(blogTag());
            art.append(el('p', { className: 'skip', textContent: 'This one has extra formatting that only shows on the full blog.' }));
          }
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
          var ok = isMarkdownPost(p.path);
          var a = el('a', { href: ok ? '#' + p.path : htmlPath(p.path) }, [el('span', { className: 't', textContent: p.title })]);
          if (!ok) { a.target = '_blank'; a.rel = 'noopener'; a.append(blogTag()); }
          ul.append(el('li', { className: ok ? 'md' : 'blog' }, [a]));
        });
      }
      if (!posts.length) box.append(el('p', { textContent: 'No posts found.' }));
      box.append(el('p', { className: 'more' }, [
        document.createTextNode('These are the newest posts. Older ones are in the '),
        el('a', { href: '/archive/', textContent: 'Archive' }),
        document.createTextNode(' on the full blog.')
      ]));
      frag.append(box);
      view.replaceChildren(frag);
    }).catch(function () {
      loading(false);
      showMessage('Couldn’t load the post list', 'Check your connection and tap reload.');
    });
  }

  /* ---------- One post ---------- */
  function showPost(path) {
    setAddress(path);
    loading(true);
    fetchText(path).then(function (md) {
      loading(false);
      var box = render(md);
      var frag = document.createDocumentFragment();
      frag.append(el('a', { href: '#/', className: 'back', textContent: '← All posts' }));
      if (!isMarkdownPost(path)) {
        frag.append(el('p', { className: 'note', textContent: 'This post has extra formatting that doesn’t carry over to Markdown, so parts may be missing. It reads best on the full blog.' }));
      }
      frag.append(box);
      /* Title stays on top, bold. The date sits quietly at the end with
         the link to the original post (Toby, Dec 6). */
      var h1 = box.querySelector('h1'), d = dateOf(path);
      document.title = h1 ? h1.textContent : (d ? longDate(d) : 'Toby Geeks Out!');
      var foot = postFoot(path);
      frag.append(foot);
      view.replaceChildren(frag);
      window.scrollTo(0, 0);
    }).catch(function () {
      loading(false);
      showMessage('Post not found', 'That post doesn’t have a Markdown version, or it couldn’t load. Try the post list instead.');
    });
  }

  /* ---------- Back / forward (the reader keeps its own list) ---------- */
  var stack = [], pos = -1;
  function current() {
    var h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    return h || '/';
  }
  function updateButtons() {
    document.getElementById('back').disabled = pos <= 0;
    document.getElementById('fwd').disabled = pos >= stack.length - 1;
  }
  function route() {
    var h = current();
    if (stack[pos - 1] === h) pos--;
    else if (stack[pos + 1] === h) pos++;
    else if (stack[pos] !== h) { stack.splice(pos + 1); stack.push(h); pos++; }
    updateButtons();
    if (POST_RE.test(h)) showPost(h);
    else showIndex();
  }
  function go(path) {
    if (current() === path) route();
    else location.hash = path;
  }
  window.addEventListener('hashchange', route);
  document.getElementById('back').addEventListener('click', function () { history.back(); });
  document.getElementById('fwd').addEventListener('click', function () { history.forward(); });
  document.getElementById('home').addEventListener('click', function () { go('/'); });
  document.getElementById('reload').addEventListener('click', function () { indexCache = null; route(); });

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
    if (POST_RE.test(path)) return go(path);
    showMessage('Not a post', 'That address isn’t one of the posts. Try the post list instead.');
  });
  urlBox.addEventListener('focus', function () { urlBox.select(); });

  /* ---------- Fonts ---------- */
  var fontBtn = document.getElementById('fontbtn');
  var fontMenu = document.getElementById('fontmenu');
  var segBtns = document.querySelectorAll('.seg button');
  function markFont(name) {
    segBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.font === name)); });
  }
  markFont(document.documentElement.getAttribute('data-font'));
  segBtns.forEach(function (b) {
    b.addEventListener('click', function () { markFont(window.tgoReaderFont(b.dataset.font, true)); });
  });
  fontBtn.addEventListener('click', function () {
    var open = fontMenu.hidden;
    fontMenu.hidden = !open;
    fontBtn.setAttribute('aria-expanded', String(open));
  });

  route();
})();
