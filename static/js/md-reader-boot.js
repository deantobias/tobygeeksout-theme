/* Markdown Reader boot (Dec 6, 2026). Runs in <head> before first paint:
   picks the font set and light/dark so the page never flashes.

   Font: the reader's own pick (tgo-reader-font), else the site's Look
   toggle (tgo-look = modern -> Modern, otherwise 70s).
   Sky: the site's Sky setting (tgo-sky). night -> dark, day/off -> light,
   anything else (the automatic Sky) -> dark from sunset to sunrise,
   using the same sun estimate as head.html. */
(function () {
  var de = document.documentElement;
  var FONT_CSS = {
    '70s': 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..900,0..100,0..1;1,9..144,100..900,0..100,0..1&display=swap',
    'modern': 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap',
    /* Typewriter (Dec 6): the third choice, stored as 'plain' so earlier
       picks still work. Courier Prime is a typewriter face made for
       reading long text. */
    'plain': 'https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&display=swap'
  };
  var loaded = {};

  function loadFont(name) {
    var href = FONT_CSS[name];
    if (!href || loaded[name]) return;
    loaded[name] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }

  /* Shared with md-reader.js */
  window.tgoReaderFont = function (name, save) {
    if (name !== '70s' && name !== 'modern' && name !== 'plain') name = '70s';
    loadFont(name);
    de.setAttribute('data-font', name);
    if (save) { try { localStorage.setItem('tgo-reader-font', name); } catch (e) {} }
    return name;
  };

  var font = '70s';
  try {
    var saved = localStorage.getItem('tgo-reader-font');
    var look = localStorage.getItem('tgo-look');
    if (saved) font = saved;
    else if (look === 'modern' || look === 'classic') font = 'modern';
  } catch (e) {}
  window.tgoReaderFont(font, false);

  /* Text size (Dec 15, Toby): 100, 115, 125 or 150%, Readdown's own
     (tgo-reader-ts), set before first paint. Only the words grow
     (md-reader.css, "Text size"); md-reader.js has the Aa menu. */
  window.tgoReaderSize = function (v, save) {
    v = +v; if ([100, 115, 125, 150].indexOf(v) < 0) v = 100;
    if (v === 100) de.removeAttribute('data-rts'); else de.setAttribute('data-rts', String(v));
    de.style.setProperty('--rts', String(v / 100));
    if (save) { try { if (v === 100) localStorage.removeItem('tgo-reader-ts'); else localStorage.setItem('tgo-reader-ts', String(v)); } catch (e) {} }
    return v;
  };
  var rts = 100;
  try { rts = +localStorage.getItem('tgo-reader-ts') || 100; } catch (e) {}
  window.tgoReaderSize(rts, false);

  var dark = false;
  try {
    var mode = localStorage.getItem('tgo-sky');
    if (mode === 'night') dark = true;
    else if (mode !== 'day' && mode !== 'off') {
      var n = new Date(), mins = n.getHours() * 60 + n.getMinutes();
      var rad = Math.PI / 180, tz = -n.getTimezoneOffset(), lon = tz / 4, lat = 38;
      var doy = Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (doy - 1);
      var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
      var dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
      var cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec);
      var R = 360, S = 1080;
      if (cosHa <= 1 && cosHa >= -1) { var ha = Math.acos(cosHa) / rad; R = 720 - 4 * (lon + ha) - eq + tz; S = 720 - 4 * (lon - ha) - eq + tz; }
      dark = mins < R || mins >= S;
    }
  } catch (e) {}
  de.setAttribute('data-sky', dark ? 'night' : 'day');
})();
