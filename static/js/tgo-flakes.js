/* Dec 1, 2026 (Toby): falling snow for Classic and Hutch.
   Turned on and off by the Micro.blog "Snow fall" plugin (baseof.html
   only loads this file while that plugin is on).

   Why this file exists: many ad and annoyance blockers block any file
   named snowfall.js, so the plugin's own copy never ran for those
   readers (Toby's Chrome included). This is the same snow under a name
   blockers leave alone, and it also:
   - adds the snow itself if the plugin's add-snow.js missed its start
     signal (Hutch loads plugin scripts late)
   - picks the flake color from the page: pale on dark skies, soft
     blue-gray on the cream page by day, checked each minute and after
     the Sky button
   - Dec 2 (Toby): where the snow falls. Full snow on the home screens
     (Classic's and Hutch's) and in Den (/watching/, /watched/,
     /the-queue/). On reading pages (posts, pages, Word Nerd, Photos,
     the other apps) it falls only in the band above the words: behind
     a header that stays put, or across the top of the page, fading out
     and scrolling away with it; on a post, down to its date line. None in Memories (a book to read), on a
     photo opened full size (custom.css), or when the reader turns it
     off: the Snow pill beside Look in Classic, or Settings in Hutch
     (localStorage tgo-snow = off; window.tgoSnow for Hutch).
   - Dec 6 (Toby): Hutch's Blog app on a screen with columns (sideways
     Fold, TCL and iPads, laptops: html.hbl-three) also gets snow behind
     the posts. It sits under the cards, so it shows only in the gaps
     around them and never over his words or photos. Phones and tablets
     held upright have no room on both sides, so there the band comes
     down over his logo, photo and name to the All / Posts / Micros tabs.
   - Dec 9 (Toby): the Den keeps full snow on its shelves, but a single
     movie, show or book open in it gets only the band, down to its title,
     and the band scrolls away with the page. Back on the shelves, full
     snow again.
   - Dec 12 (Toby): a page inside the Blog app's post pane gets no snow of
     its own (the app around it already snows). For a few minutes snow was
     Home-screen-only in Hutch, but the jelly scrolling turned out to be a
     Brave setting (Smooth Scrolling flag), so the apps snow again.
   Styles (layering, reduced motion) are in custom.css section 142.

   The <snow-fall> element below is Zach Leatherman's snow-fall
   (github.com/zachleat/snow-fall), MIT License. */
(function () {
  if (!customElements.get('snow-fall') && 'replaceSync' in CSSStyleSheet.prototype) {
    var rand = function (min, max) { return min + Math.floor(Math.random() * (max - min) + 1); };
    class Snow extends HTMLElement {
      generateCss(mode, count) {
        var css = [':host([mode="element"]){display:block;position:relative;overflow:hidden}' +
          ':host([mode="page"]){position:fixed;top:0;left:0;right:0}' +
          ':host([mode="page"]),:host([mode="element"])>*{pointer-events:none}' +
          ':host([mode="element"]) ::slotted(*){pointer-events:all}' +
          '*{position:absolute}' +
          ':host([text]) *{font-size:var(--snow-fall-size,1em)}' +
          ':host(:not([text])) *{width:var(--snow-fall-size,10px);height:var(--snow-fall-size,10px);' +
          'background:var(--snow-fall-color,rgba(255,255,255,.5));border-radius:50%}'];
        var w = 100, h = 100, ux = 'vw', uy = 'vh';
        if (mode === 'element') { w = this.firstElementChild.clientWidth; h = this.firstElementChild.clientHeight; ux = uy = 'px'; }
        for (var j = 1; j <= count; j++) {
          var x = rand(1, 100) * w / 100, off = rand(-10, 10) * w / 100;
          var yoyo = Math.round(rand(30, 100)), y1 = yoyo * h / 100;
          var sc = rand(1, 10000) * 0.0001, dur = rand(10, 30), delay = rand(0, 30) * -1;
          css.push(':nth-child(' + j + '){opacity:' + rand(0, 1000) * 0.001 + ';transform:translate(' + x + ux + ',-10px) scale(' + sc + ');' +
            'animation:fall-' + j + ' ' + dur + 's ' + delay + 's linear infinite}' +
            '@keyframes fall-' + j + '{' + yoyo + '%{transform:translate(' + (x + off) + ux + ',' + y1 + uy + ') scale(' + sc + ')}' +
            'to{transform:translate(' + (x + off / 2) + ux + ',' + h + uy + ') scale(' + sc + ')}}');
        }
        return css.join('\n');
      }
      connectedCallback() {
        if (this.shadowRoot) return;
        var count = parseInt(this.getAttribute('count')) || 100;
        var mode = this.getAttribute('mode');
        if (!mode) { mode = this.firstElementChild ? 'element' : 'page'; this.setAttribute('mode', mode); }
        var sheet = new CSSStyleSheet();
        sheet.replaceSync(this.generateCss(mode, count));
        var root = this.attachShadow({ mode: 'open' });
        root.adoptedStyleSheets = [sheet];
        var d = document.createElement('div');
        d.innerText = this.getAttribute('text') || '';
        for (var k = 0; k < count; k++) root.appendChild(d.cloneNode(true));
        root.appendChild(document.createElement('slot'));
      }
    }
    customElements.define('snow-fall', Snow);
  }

  function tint() {
    var all = document.querySelectorAll('snow-fall[data-tgo]');
    if (!all.length) all = document.querySelectorAll('snow-fall');
    if (!all.length) return;
    var c = getComputedStyle(document.body).backgroundColor;
    if (/^rgba\(0, 0, 0, 0\)$|transparent/.test(c)) c = getComputedStyle(document.documentElement).backgroundColor;
    var m = c.match(/[\d.]+/g);
    if (!m || m.length < 3) return;
    var light = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 > 0.5;
    [].forEach.call(all, function (s) { s.style.setProperty('--snow-fall-color', light ? '#8FA6C0' : '#E0F7FA'); });
  }

  var KEY = 'tgo-snow', mine = null;
  function isOff() { try { return localStorage.getItem(KEY) === 'off'; } catch (e) { return false; } }
  function kind() {
    var p = location.pathname, de = document.documentElement;
    if (/^\/memories\//.test(p)) return 'none';
    /* Dec 12 (Toby: a post open in the Blog app scrolled like jelly): a page
       shown inside Hutch (the Blog app's post pane) gets no snow of its own.
       The app around it already snows, behind the columns and at the top,
       so the pane made a third layer of about 120 flakes on top of the two */
    /* Dec 15 (Toby: "inside if it is in a blog post, it should show snow on
       the top through to the body, like it does classic"; "home apps, like
       blog, den should not have snow, only on posts itself"; "like in den no
       snow, but den posts show on the top ... but not body itself"; "photos
       ... no snow"; "for pages only on the top in a window"): in a Hutch
       desktop window the true apps get no snow on their own screens: the
       Blog app's timeline, the Den's shelves, Photos (and Memories, above).
       A post gets the band at the top, down to its date line, also when it
       opens in the Blog app's reading pane. A title open in the Den gets
       the band down to its title. Pages (About, Now, Archive, Word Nerd...)
       get the band at the top. The home screen's own snow goes behind the
       windows (custom.css section 142) */
    if (inWin()) {
      if (/^\/(watching|watched|the-queue)\/?$/.test(p)) return denDx() ? 'top' : 'none';
      if (p === '/' || p === '/index.html' || /^\/photo\//.test(p)) return 'none';
      return 'top';
    }
    if (de.classList.contains('hutch-embed')) return 'none';
    if (/^\/(watching|watched|the-queue)\/?$/.test(p)) return denDx() ? 'top' : 'full';
    if ((p === '/' || p === '/index.html') && !/[?&]app=/.test(location.search)) return 'full';
    return 'top';
  }
  /* a page shown in one of Hutch's desktop windows (not the Blog app's
     post pane, which is also marked hutch-embed) */
  function inWin() {
    try {
      var f = window.frameElement;
      if (f && f.closest && f.closest('.hx-win')) return true;
      /* the Blog app's reading pane inside a window */
      var g = f && window.parent.frameElement;
      return !!(g && g.closest && g.closest('.hx-win'));
    } catch (e) { return false; }
  }
  /* Dec 9 (Toby): the single title open in the Den, if any: the detail view
     (phones, tablets upright) or the right-hand pane beside the list (wide
     screens). Its title is the h2 in its header (.dxhead). */
  function denDx() {
    var v = document.querySelector('.hx-den .hxd-detail:not(.off) .dx') || document.querySelector('.hx-den .hxd-list:not(.off) .rdet .dx');
    return v && v.offsetHeight && v.querySelector('.dxhead h2') ? v : null;
  }
  function denKey() {
    var dx = denDx(); if (!dx) return '';
    var h = dx.querySelector('.dxhead h2').getBoundingClientRect();
    return dx.getAttribute('data-dx') + '|' + Math.round(h.bottom) + '|' + Math.round(h.left);
  }
  /* the band above the words: a header that stays put (Hutch's app bar,
     Classic's phone header), or else the top of the page down to where
     the first words start */
  function band() {
    /* a title in the Den: from the top down to its title, over its own pane */
    var dx = denDx();
    if (dx) {
      var ttl = dx.querySelector('.dxhead h2').getBoundingClientRect(), pane = (dx.closest('.pscroll') || dx).getBoundingClientRect();
      return { fixed: false, h: Math.round(ttl.bottom + 12), side: pane.width < window.innerWidth * 0.8 ? { l: Math.round(pane.left), w: Math.round(pane.width) } : null, scroller: dx.closest('.pscroll') };
    }
    /* Dec 2 (Toby): on a post, from the top of the page down to the date
       line, title and all; on a page or category page, to the bottom of
       its title header. It scrolls away with the page. */
    /* Word Nerd (Dec 2, Toby): over the word, down to its "verb" line
       (or how to say it, or the word itself) */
    /* Blogvent page (Dec 3, Toby): over the whole header art, down to
       its snowy ground. Its page title is hidden, so this comes first. */
    /* Hutch's Blog app on a phone or a tablet held upright (Dec 6, Toby):
       over his logo, photo and name, down to the All / Posts / Micros
       tabs, scrolling away with the page. The columns layout hides this
       header, so there it skips to the app bar band. */
    var bh = document.querySelector('#hutch-blog .hbl-head');
    if (bh && bh.offsetHeight && !document.documentElement.classList.contains('hbl-three')) {
      return { fixed: false, h: Math.round(bh.getBoundingClientRect().bottom + window.scrollY), side: null, art: true };
    }
    /* Winter in Focus page (Dec 12, Toby): from the top down through the
       title and intro to the row of 12 mini stamps ("5 of 12 stamps
       collected"), never over the prompt card or the album. Its page
       title is hidden, so this comes before .page-header. */
    var heroes = ['.bv-hero', '.wf-prog', '.post-header-meta', '.post-header', '.page-header', '.category-page-header',
      '.hxw-dbody .hxw-pos', '.hxw-dbody .hxw-syl', '.hxw-dbody .hxw-word', '.hxw-today .hxw-pos', '.hxw-today .hxw-syl', '.hxw-today .hxw-word',
      /* Photos (Dec 2, Toby): over the profile, down to the "Newest" line */
      '.hxp-nhead', '.hxp-prof',
      /* Archive and category pages (Dec 3, Toby): down to the line with the
         post count, under the title. Hutch's Archive app and its folders
         (.ar-catpane), and Classic's archive and category pages (.cat-mast) */
      '.ar-catpane .ar-dateline', '.ar-catpane .ar-mast', '.cat-mast'];
    for (var j = 0; j < heroes.length; j++) {
      var e = document.querySelector(heroes[j]);
      if (!e || !e.offsetHeight || !e.getClientRects().length) continue;
      var hb = e.getBoundingClientRect().bottom + window.scrollY;
      if (hb > 40 && hb < 1100) {
        /* in Word Nerd on a wide screen, only over the word's own side,
           not the list of words beside it */
        var col = e.closest('.hxw-detail'), cr = col && col.getBoundingClientRect();
        var side = cr && cr.width < window.innerWidth * 0.8 ? { l: Math.round(cr.left), w: Math.round(cr.width) } : null;
        if (heroes[j] === '.bv-hero') return { fixed: false, h: Math.round(hb + 4), side: null, art: true };
        /* Winter in Focus: keep falling all the way to the mini stamps,
           fading only in the last few pixels (is-art), not the last quarter */
        if (heroes[j] === '.wf-prog') return { fixed: false, h: Math.round(hb + 10), side: null, art: true };
        return { fixed: false, h: Math.round(hb + 10), side: side };
      }
    }
    var cands = [document.getElementById('hutch-bar'), document.querySelector('.site-header')];
    for (var i = 0; i < cands.length; i++) {
      var h = cands[i]; if (!h || !h.offsetHeight) continue;
      var cs = getComputedStyle(h); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (/fixed|sticky/.test(cs.position) && h.getBoundingClientRect().top <= 1) return { fixed: true, h: Math.round(h.getBoundingClientRect().bottom) };
    }
    var m = document.getElementById('main-content') || document.querySelector('main') || document.body;
    var w = m.querySelector('h1, h2, .post-header, .p-name, p, article'), t = w ? w.getBoundingClientRect().top + window.scrollY : 120;
    return { fixed: false, h: Math.round(Math.max(24, Math.min(t - 6, 240))) };
  }
  /* Dec 6 (Toby): the Blog app with its columns showing */
  /* Dec 15 (Toby: "inside window should show snow on the top only"): not
     when the Blog app is open in a Hutch window, which keeps just the band */
  function behindOn() {
    var de = document.documentElement;
    return de.classList.contains('hutch-blog') && de.classList.contains('hbl-three') && !inWin() && !!document.getElementById('hutch-blog');
  }
  var unScroll = null;
  function clear() {
    [].forEach.call(document.querySelectorAll('snow-fall'), function (s) { s.remove(); });
    mine = null;
    if (unScroll) { unScroll(); unScroll = null; }
  }
  function build() {
    clear();
    var k = kind();
    document.documentElement.classList.toggle('tgo-snow-off', isOff());
    if (isOff() || k === 'none') return;
    var s = document.createElement('snow-fall');
    s.setAttribute('data-tgo', k);
    if (k === 'top') {
      var b = band(), d = document.createElement('div');
      /* pointer-events: the snow-fall code lets a wrapped element take taps;
         this one only sizes the band, so taps go through to the links and
         buttons under it (Dec 2, Toby: Back and Home didn't work) */
      d.style.cssText = 'width:100%;height:' + b.h + 'px;pointer-events:none !important';
      s.appendChild(d);
      s.setAttribute('count', String(Math.round(Math.max(12, Math.min(120, window.innerWidth / 26 * Math.min(3, Math.max(1, b.h / 150)))))));
      s.className = 'tgo-snow-top' + (b.fixed ? ' is-fixed' : '') + (b.art ? ' is-art' : '');
      s.style.height = b.h + 'px';
      if (b.side) { s.style.left = b.side.l + 'px'; s.style.right = 'auto'; s.style.width = b.side.w + 'px'; }
      /* the Den's title page scrolls inside its own pane, not the page:
         the band moves up with it */
      if (b.scroller) {
        var sc = b.scroller, onS = function () { s.style.transform = 'translateY(' + (-sc.scrollTop) + 'px)'; };
        sc.addEventListener('scroll', onS, { passive: true }); onS();
        unScroll = function () { sc.removeEventListener('scroll', onS); };
      }
    }
    mine = s;
    document.body.appendChild(s);
    /* Dec 6 (Toby): snow behind the posts in the Blog app's columns. It
       goes inside the feed's own layer, under everything in it (custom.css
       section 142), so the cards, boxes and an open post cover it. */
    if (k === 'top' && behindOn()) {
      var bs = document.createElement('snow-fall');
      bs.setAttribute('data-tgo', 'behind');
      bs.className = 'tgo-snow-behind';
      bs.setAttribute('count', String(Math.round(Math.max(40, Math.min(110, window.innerWidth / 14)))));
      var feed = document.getElementById('hutch-blog');
      feed.insertBefore(bs, feed.firstChild);
    }
    tint();
  }
  /* the plugin's own add-snow.js may add its full-page snow after us
     (Hutch loads plugin scripts late): ours stays, its goes */
  function guard() {
    if (!window.MutationObserver) return;
    new MutationObserver(function () {
      [].forEach.call(document.querySelectorAll('snow-fall:not([data-tgo])'), function (s) { s.remove(); });
    }).observe(document.body, { childList: true });
  }
  window.tgoSnow = {
    on: function () { return !isOff(); },
    set: function (on) {
      try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch (e) {}
      build(); label();
      try { window.dispatchEvent(new CustomEvent('tgo-snow', { detail: { on: !!on } })); } catch (e) {}
    }
  };

  /* Classic: a Snow pill beside the Look pill (desktop rail and footer),
     shaped like Look's. Hutch has its own switch in Settings. */
  var pills = [];
  function label() {
    pills.forEach(function (b) {
      var on = !isOff();
      b.querySelector('.tgo-look-word').textContent = on ? 'On' : 'Off';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Snow is on. Turn it off' : 'Snow is off. Turn it on');
    });
  }
  function pill(extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tgo-look-btn tgo-snow-btn ' + extra;
    b.innerHTML = '<span class="tgo-look-k" aria-hidden="true">Snow</span><span class="tgo-look-word" aria-hidden="true"></span>';
    b.addEventListener('click', function () { window.tgoSnow.set(isOff()); });
    pills.push(b);
    return b;
  }
  function pillsIn() {
    if (document.documentElement.classList.contains('hutch')) return;
    var slot = document.querySelector('.rail-sky-slot');
    if (slot) slot.appendChild(pill('tgo-snow-btn--rail'));
    var fl = document.querySelector('.site-footer .footer-look');
    if (fl) fl.appendChild(pill('tgo-snow-btn--footer'));
    label();
  }

  /* Word Nerd shows a different word without leaving the page: measure
     again when it does */
  function follow() {
    var wb = document.querySelector('.hxw-dbody');
    if (!wb || !window.MutationObserver) return;
    var t = 0;
    new MutationObserver(function () {
      if (!mine || mine.getAttribute('data-tgo') !== 'top') return;
      clearTimeout(t); t = setTimeout(build, 250);
    }).observe(wb, { childList: true });
  }
  /* Dec 6 (Toby): Hutch builds the Blog app and switches its columns on
     and off (turning a tablet, unfolding the Fold) after this file has
     started, so build again when the Blog app arrives and whenever the
     columns come or go */
  function blogState() { return (document.documentElement.classList.contains('hutch-blog') ? 'b' : '') + (behindOn() ? 'c' : ''); }
  function watchBlog() {
    if (!window.MutationObserver) return;
    var was = blogState(), t = 0;
    new MutationObserver(function () {
      var now = blogState();
      if (now === was) return;
      was = now;
      clearTimeout(t); t = setTimeout(build, 200);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  /* Dec 9 (Toby): build again when a title opens or closes in the Den, or
     another title takes its place */
  function watchDen() {
    if (!window.MutationObserver || !/^\/(watching|watched|the-queue)\/?$/.test(location.pathname)) return;
    var was = denKey(), t = 0;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { var now = denKey(); if (now === was) return; was = now; build(); }, 350);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  function start() {
    build();
    watchDen();
    guard();
    follow();
    pillsIn();
    setInterval(tint, 60000);
    watchBlog();
    var rt = 0;
    window.addEventListener('resize', function () {
      if (!mine || mine.getAttribute('data-tgo') !== 'top') return;
      clearTimeout(rt); rt = setTimeout(build, 300);
    });
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.tgo-sky-btn')) setTimeout(tint, 1200);
  });
})();
