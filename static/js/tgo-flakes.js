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
    var s = document.querySelector('snow-fall');
    if (!s) return;
    var c = getComputedStyle(document.body).backgroundColor;
    if (/^rgba\(0, 0, 0, 0\)$|transparent/.test(c)) c = getComputedStyle(document.documentElement).backgroundColor;
    var m = c.match(/[\d.]+/g);
    if (!m || m.length < 3) return;
    var light = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255 > 0.5;
    s.style.setProperty('--snow-fall-color', light ? '#8FA6C0' : '#E0F7FA');
  }

  function start() {
    if (!document.querySelector('snow-fall')) document.body.appendChild(document.createElement('snow-fall'));
    tint();
    setInterval(tint, 60000);
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.tgo-sky-btn')) setTimeout(tint, 1200);
  });
})();
