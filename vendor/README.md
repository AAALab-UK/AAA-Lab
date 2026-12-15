# Vendored libraries

Loaded with plain `<script>` tags before the module scripts. No CDN at runtime.

| File | Package | Version | Global | Source |
|---|---|---|---|---|
| `gsap.min.js` | `gsap` | 3.15.1 | `window.gsap` | `npm pack gsap` → `dist/gsap.min.js` |
| `Observer.min.js` | `gsap` | 3.15.1 | `window.Observer` | `npm pack gsap` → `dist/Observer.min.js` |

No Lenis and no ScrollTrigger: the page is a paged deck (see `docs/brief.md` 2b), driven by `js/deck.js`.

Fonts (in `assets/fonts/`, not here): `Geist-Variable.woff2` and `GeistMono-Variable.woff2` from the `geist` npm package, version 1.10.0 (`dist/fonts/`). SIL Open Font License 1.1, see `assets/fonts/OFL.txt`.

GSAP is distributed under the GreenSock standard license (free for this use).
