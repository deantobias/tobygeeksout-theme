/* ------------------------------------------------------------------
   build-css.mjs (Dec 25, 2026, Toby + Claude)

   static/css/custom.css is the file to EDIT. It keeps every note and
   every section. Visitors never download it; the site loads the small
   copies this script makes from it:

     static/css/custom.min.css   what every page needs, no comments
     static/css/pg-<name>.css    one page's own styles, loaded only there
                                 (partials/page-css.html decides)

   Run it after EVERY custom.css change (and after a page shortcode
   gains or loses class names), then bump layouts/partials/hutch-ver.html:

     npm install --no-save postcss postcss-selector-parser esbuild
     node tools/build-css.mjs

   How a rule is sorted: it moves to a page file only when every one of
   its selectors needs a class that is written in that page's shortcode
   and nowhere else in the theme, so it could never match on any other
   page. Everything else stays in custom.min.css. The theme can't see
   classes written inside posts, so when a NEW page is added to PAGES,
   give it its own names in OWN_NAMES and check that no
   live post uses them. The order inside each
   file is the order in custom.css.
   ------------------------------------------------------------------ */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const postcss = require('postcss');
const sp = require('postcss-selector-parser');
const { transformSync } = require('esbuild');

const ROOT = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..'));
const CSS = path.join(ROOT, 'static/css');

/* page file name -> the shortcode (or partial) that draws the page.
   Keep this list the same as partials/page-css.html. */
const PAGES = {
  'winter-in-focus': 'shortcodes/winter-in-focus.html',
  colophon: 'shortcodes/colophon.html',
  bookmark: 'shortcodes/bookmark.html',
  pulse: 'shortcodes/pulse.html',
  blogvent: 'shortcodes/blogvent.html',
  'blaugust-stats': 'shortcodes/blaugust-stats.html',
  feeds: 'shortcodes/feeds.html',
  uses: 'shortcodes/uses.html',
  now: 'shortcodes/now.html',
  directory: 'shortcodes/directory.html',
  chipotle: 'shortcodes/chipotle.html',
  'community-prompts': 'shortcodes/community-prompts.html',
  changelog: 'shortcodes/changelog.html',
  photo: 'shortcodes/photo.html',
  memories: 'shortcodes/memories.html',
  queue: 'shortcodes/queue.html',
  watched: 'shortcodes/watched.html',
  postcalendar: 'shortcodes/postcalendar.html',
  search: 'partials/search-page.html',
};
/* Hutch's own part for a page only ever runs on that page */
const SAME_PAGE = { 'js/apps/now.js': 'now' };
/* ...and a partial that only one page's shortcode draws */
const SAME_PARTIAL = { 'pulse-year.html': 'pulse' };
/* built copies and joined sources: the originals are read instead */
const SKIP = /\.min\.js$|js\/hx\/|js\/hutch-apps\.js$/;
/* Never moved. A page file loads after custom.min.css, so a moved rule
   beats an equally strong rule that sat BELOW it in custom.css. Where
   that would change the look, name the class here and it stays put.
   - fact--photo: The Pulse's phone padding for .fact must win over it */
const KEEP = ['fact--photo'];
/* these classes are put on <html> by head.html, only in season */
const SEASON = new Set(['season-in', 'season-hal']);

function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.(html|js)$/.test(e.name)) out.push(p);
  }
  return out;
}
/* The class names that are a page's own. A shortcode can also mention
   styles that POSTS use (replying-to, dropcap, link-desc ...), and the
   theme can't see inside posts, so any other name counts as shared. */
const OWN_NAMES = {
  'winter-in-focus': /^wf(-|$)/,
  colophon: /^(colo-|colophon-page$)/,
  bookmark: /^bm-/,
  pulse: /^(pulse-|fact|catmap$|mo-bar$|longview-link$)/,
  blogvent: /^(bv(-|$)|bstats?(-|$))/,
  'blaugust-stats': /^bstats?(-|$)/,
  feeds: /^(fd-|feeds-page$)/,
  uses: /^uses(-|$)/,
  now: /^(tgn-|tg-now$)/,
  directory: /^(dr-|dir-page$)/,
  chipotle: /^(chip-|chipotle$)/,
  'community-prompts': /^cp-/,
  changelog: /^(clog-|tg-changelog$)/,
  photo: /^(tgp-|tg-photo$)/,
  memories: /^tgm-/,
  queue: /^queue(-|$)/,
  watched: /^(queue|watched|wm)(-|$)/,
  postcalendar: /^tgo-cal(-|$)/,
  search: /^sr-/,
};
const owner = {};
for (const [k, v] of Object.entries(PAGES)) owner['layouts/' + v] = k;
for (const [k, v] of Object.entries(SAME_PAGE)) owner['static/' + k] = v;
for (const [k, v] of Object.entries(SAME_PARTIAL)) owner['layouts/partials/' + k] = v;
const where = new Map(); /* word -> Set of pages, or 'ALL' */
for (const f of [...walk(path.join(ROOT, 'layouts')), ...walk(path.join(ROOT, 'static'))]) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  if (SKIP.test(rel)) continue;
  const own = owner[rel];
  for (const w of new Set(fs.readFileSync(f, 'utf8').match(/-?[A-Za-z_][\w-]*/g) || [])) {
    if (where.get(w) === 'ALL') continue;
    if (!own || !OWN_NAMES[own].test(w)) where.set(w, 'ALL');
    else { if (!where.has(w)) where.set(w, new Set()); where.get(w).add(own); }
  }
}
for (const c of KEEP) where.set(c, 'ALL');
const inter = (a, b) => (a === 'ALL' ? b : b === 'ALL' ? a : new Set([...a].filter(x => b.has(x))));
const union = (a, b) => (a === 'ALL' || b === 'ALL' ? 'ALL' : new Set([...a, ...b]));

/* the pages one selector can match on */
function pagesOf(sel) {
  let r = 'ALL';
  sel.each(n => {
    if (n.type === 'class') r = inter(r, SEASON.has(n.value) ? new Set(['halloween']) : where.get(n.value) || 'ALL');
    else if (n.type === 'pseudo' && /^:(is|where|has)$/.test(n.value) && n.nodes.length)
      r = inter(r, n.nodes.map(pagesOf).reduce(union, new Set()));
    /* :not() and the rest say nothing about where a rule applies */
  });
  return r;
}
function rulePages(rule) {
  let r = new Set();
  sp(root => { root.each(s => { r = union(r, pagesOf(s)); }); }).processSync(rule.selector);
  return r;
}

const names = [...Object.keys(PAGES), 'halloween'];
const out = Object.fromEntries(['core', ...names].map(n => [n, postcss.root()]));
const frames = [];
const from = new Map(); /* copied at-rule -> the original it came from */
function put(n, chain, targets) {
  for (const t of targets) {
    let at = out[t];
    for (const c of chain) {
      if (at.last && from.get(at.last) === c) at = at.last;
      else { const k = c.clone({ nodes: [] }); at.append(k); from.set(at.last, c); at = at.last; }
    }
    at.append(n.clone());
  }
}
const src = postcss.parse(fs.readFileSync(path.join(CSS, 'custom.css'), 'utf8'));
src.walkComments(c => { c.remove(); });
(function split(node, chain) {
  node.each(n => {
    if (n.type === 'atrule' && /keyframes$/.test(n.name)) { frames.push({ n, chain }); return; }
    if (n.type === 'atrule' && n.nodes && /^(media|supports|layer|container)$/.test(n.name)) { split(n, [...chain, n]); return; }
    const to = n.type === 'rule' ? rulePages(n) : 'ALL';
    put(n, chain, to === 'ALL' || !to.size ? ['core'] : [...to]);
  });
})(src, []);
/* a keyframes block goes where it is used; unknown or shared = core */
for (const { n, chain } of frames) {
  const id = n.params.trim();
  const re = new RegExp('(^|[^\\w-])' + id + '($|[^\\w-])');
  const uses = t => { let hit = false; out[t].walkDecls(/^(-webkit-)?animation|^--/, d => { if (re.test(d.value)) hit = true; }); return hit; };
  const by = names.filter(uses);
  put(n, chain, uses('core') || where.get(id) === 'ALL' || !by.length ? ['core'] : by);
}

const rows = [];
for (const [k, root] of Object.entries(out)) {
  const min = transformSync(root.toString(), { loader: 'css', minify: true, logLevel: 'warning' }).code;
  const file = k === 'core' ? 'custom.min.css' : `pg-${k}.css`;
  fs.writeFileSync(path.join(CSS, file), min);
  rows.push([Buffer.byteLength(min), file]);
}
for (const [n, f] of rows) console.log(String(n).padStart(8), f);
