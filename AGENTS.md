## Imported Claude Cowork project instructions

Will work on Micro.blog Theme including css and will update session logs to Theme Work Logs after fixing,  I will always send you a copy of anything including CSS and you verify what is in there to make sure it matches and update to current.

## Before you change anything (Dec 27, 2026)

These notes are for any AI assistant (Claude, ChatGPT/Codex, Copilot, Gemini) working in this repo.

**The live site is built by Micro.blog from this repo.** Toby commits in GitHub Desktop, then clones the theme again in Micro.blog. Edit the files, tell him what changed, and give him a commit message (summary + description). Don't commit or push for him.

### Files you edit, and files that are made from them

Never edit a file in the right column by hand. If you change the left one and don't remake the right one, visitors keep getting the old version.

| Edit this | It makes this | How |
|---|---|---|
| `static/css/custom.css` | `static/css/custom.min.css` and `static/css/pg-*.css` | `node tools/build-css.mjs` |
| `static/css/hutch.css` | `static/css/hutch.min.css` | minify |
| `static/css/apps/*.css` | `static/css/hx/*.css` (same names) | `esbuild FILE --minify` |
| `static/js/hutch.js` | `static/js/hutch.min.js` | `terser FILE -c -m` |
| `static/js/apps/*.js` | `static/js/hx/*.js` (same names) | `terser FILE -c -m` |

`tools/build-css.mjs` needs: `npm install --no-save postcss postcss-selector-parser esbuild`. Install packages outside this repo.

`static/js/tgo-alt.js`, `static/js/tgo-flakes.js` and `static/js/md-reader.js` are used as they are; nothing to remake. `static/js/hutch-apps.js` is an old combined copy that the site no longer loads.

### Always bump the version number

After ANY change to CSS or JavaScript, raise the number in `layouts/partials/hutch-ver.html`. Browsers keep the old files until it changes. Keep the file to just the number. It must always be 11 digits and BIGGER than every number before it (add 1 each time): Hutch's page helper (`static/hutch-sw.js`) keeps the biggest number it has seen, so a smaller one leaves people on old code. That happened December 28, 2026 to January 1, 2027, when it dropped to 10 digits.

### Things that break easily

- **Loops over every post** (`range .Site.RegularPages` and similar): use `{{- ... -}}` on every line inside. Without the dashes each post adds empty lines, and the page grew by 100 to 300 KB.
- **`#page-end` and `rel="expect"`** in `head.html` / `baseof.html` hold the page until it is ready, so page changes don't flash. Don't move or remove them. Don't add slow scripts above `#page-end`.
- **Template comments**: never write `*/` inside a `{{/* */}}` comment. The whole site stops building.
- **Plugins**: the Snow fall plugin is the on/off switch for `tgo-flakes.js`. Older posts use the `instagram` shortcode. Ask Toby before saying a plugin can go.
- **No button inside another button.** Text colors must pass WCAG AA in every sky color, day and night.
- **`_to_delete/`, `recovery/`, `_backup/`, `Claude outputs/`** and the big `index.html` in the root are old copies, not the live theme.

### Two themes in one

- **Copper Ridge** (the regular blog) is what readers see. It was called Classic until December 27, 2026; Toby says "Copper" for short. Use "Copper Ridge" in anything readers see, never "Classic".
- **Hutch** is not public until January 30, 2027. Turn it on with `?hutch=on` and off with `?hutch=off`. Don't mention it on the Tinkering page (`layouts/shortcodes/changelog.html`) or in posts before then.

### Comments

Dated comments explain why something was done. Read them before changing the code under them, and add one when you change something.
