# AAA Lab · Agentic AI for Automated Laboratories

AAA Lab brings together researchers at the University of Manchester and the DIGIBAT team at Imperial College London. We study how evidence from past battery experiments can help an AI agent choose the next test.

| Page | English | 简体中文 |
| --- | --- | --- |
| Project overview | [Overview](https://aaalab-uk.github.io/AAA-Lab/) | [项目概览](https://aaalab-uk.github.io/AAA-Lab/?lang=zh) |
| Guided tour | [Research tour](https://aaalab-uk.github.io/AAA-Lab/tour.html) | [研究导览](https://aaalab-uk.github.io/AAA-Lab/tour.html?lang=zh) |

The [worked example](https://aaalab-uk.github.io/AAA-Lab/#experiments) uses cell counts from Hunter et al., [Discovery Benchmark v01](https://doi.org/10.5281/zenodo.20532539). The two observed combinations account for 127 and 132 cells. The two unobserved combinations have no records. The curves, predictions and agent decisions are illustrative. The [separate memory example](https://aaalab-uk.github.io/AAA-Lab/#memory-example) uses a fictional note about a repeat test. The [evaluation plan](https://aaalab-uk.github.io/AAA-Lab/#evaluation-plan) explains how to test the contribution of decision reasons while holding corrections fixed. The [original proposal](assets/DIGIBAT_Research_Proposal_Jingyu_Sun.pdf) is archived under Resources.

## Preview locally

Check the branch and working tree first. Make website changes on `feature/website-update` and preserve existing work.

```sh
git branch --show-current
git status --short --branch
```

Reuse a running preview if it serves this checkout. Otherwise, from the repository root, start a local static server on a free port.

```sh
python -m http.server 5173 --bind 127.0.0.1
```

Open [the homepage](http://localhost:5173/) or [the tour](http://localhost:5173/tour.html). The site uses native HTML, CSS and JavaScript modules. It requires HTTP and has no package installation or compilation step for a normal preview.

## Pages and navigation

- `index.html` is a scrolling page with `#overview`, `#research`, `#framework`, `#experiments`, `#team` and `#resources`. It uses `css/project.css` and `js/project.js`. Keep the tour controller off this page.
- `tour.html` has 15 panels and 42 presentation states in Deck mode. At 1024 × 640 CSS pixels or larger, navigate with the wheel, swipes, Up/Down or Page Up/Down. Space advances and Shift+Space goes back. Scroll to the edge of a tall panel first. Home and End jump to the start and finish. Smaller viewports use Flow for continuous reading.
- In Deck mode the example has Previous and Next buttons. Reading mode keeps the language and panel and shows all six steps in sequence. Use `?mode=deck` or `?mode=flow` to force a layout. The tour follows the system motion preference unless a reader makes a choice in the menu. URL overrides take priority. `?rm=1` reduces motion. `?rm=0` requests full motion and clears the saved choice. Try [the example in reading mode](http://localhost:5173/tour.html?lang=zh&mode=flow&rm=1#demo).
- The homepage opens `#decision-example` and `#evaluation-plan` on arrival. Keep their summaries in place when translating with both sections open. The final tour panel links directly to `#archive`.
- The language priority is `?lang=en` or `?lang=zh`, then the saved language, then English. Keep query parameters before the fragment. Mark links between pages with `data-cross-page` and keep in-page links as plain fragments. Both pages include English HTML for readers without JavaScript.
- The homepage retains `#top`. With JavaScript enabled, the other 14 original panel bookmarks forward to the tour on load and hash changes, preserving the query string. For example, [the old system link](http://localhost:5173/?lang=zh#system) opens [the system panel](http://localhost:5173/tour.html?lang=zh#system). Keep these IDs stable, including `#publications` for Research themes.

## Editing content and diagrams

- Shared typography and colours live in `css/tokens.css`. The tour uses `css/base.css`, `js/main.js`, `js/deck.js` and local copies of GSAP and Observer in `vendor/`.
- `js/i18n.js` combines the `home.*` dictionaries in `js/strings/home-en.js` and `home-zh.js` with the tour dictionaries in `js/strings/en.js` and `zh.js`. Update both languages and the English fallback markup together. Reserve `data-i18n-html` for trusted, reviewed emphasis markup.
- Nine tour diagrams pair a `data-viz` mount with matching files in `js/viz/` and `css/viz/`. Check module text, accessible summaries and all steps in both languages. The research question and evaluation stages are handled in `js/main.js`.
- Keep the page titles, descriptions, canonical and alternate URLs, social cards, JSON-LD and `sitemap.xml` in sync. Use the actual content modification date for each pair of sitemap entries.

After a Chinese text change, rebuild the Noto Serif SC 500 heading subset. Put the [variable source font](https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf) at `tools/.cache/NotoSerifSC-VF.ttf` or pass `--source PATH`. Install the dependencies once in your Python environment and run the script from the repository root.

```sh
python -m pip install fonttools brotli
python tools/build-cjk-subset.py
```

The script scans both HTML pages, the Chinese dictionaries and the diagram modules. Check the regenerated `assets/fonts/NotoSerifSC-500-subset.woff2` and test the fallback fonts.

## Browser checks

1. Run the local [homepage checks](http://localhost:5173/dev/regression.html?run=home) and [tour checks](http://localhost:5173/dev/regression.html?run=tour). Each batch covers English and Chinese at widths of 360, 390, 640 (the effective size of 1280 × 720 at 200% zoom), 768, 1024, 1280, 1363 and 1440 CSS pixels, plus two English checks with scripts disabled. Review any failures and panels that require extra scrolling.
2. Use the [single-diagram harness](http://localhost:5173/dev/harness.html?viz=loop&lang=zh&mode=deck&rm=1) to change the diagram, language, mode or motion setting. Recheck it in the full tour.
3. In the browser console on `tour.html` in Deck mode, run the relevant diagnostics below individually. Start the hero probe on `#top` after the photo loads. For the synthetic touch test, enable touch emulation before opening `tour.html?mode=deck`.

```js
await import('./dev/audit.js').then(m => m.both())
await import('./dev/contrast.js').then(m => m.contrast({ steps: 'all' }))
await import('./dev/hero-probe.js').then(m => m.probe())
await import('./dev/leave-return.js').then(m => m.run())
await import('./dev/touch-test.js').then(m => m.run())
```

Manually check keyboard focus, menu dismissal, 200% zoom, touch gestures, text over photographs, reverse steps and returning to a panel. Verify both languages, reduced motion, old bookmarks, team links, the PDF and any failed network requests. The browser checks do not run in the deployment workflow.

## Assets and publication

The [team affiliations](index.html#institutions) section pairs the four university logos approved for this website with translated institution names. Keep the originals in `assets/institutions/` at their natural proportions on white, including their existing margins. Each logo has empty alt text because its caption names the institution. Affiliations do not imply endorsement or funding. Portraits and logos have separate permissions from the site code. Preserve the font notices in `assets/fonts/` and the [vendor information](vendor/README.md).

Keep `AAA_Lab_Kit/`, review copies, internal previews, portrait source records and font caches out of the public repository. Copy only approved website assets into `assets/`. Inspect the staged file list as well as the working tree before any authorised commit.

[GitHub Pages deployment](.github/workflows/pages.yml) runs on pushes to `main` or a manual workflow dispatch. It copies only `index.html`, `tour.html`, `404.html`, `sitemap.xml`, `.nojekyll`, `assets/`, `css/`, `js/` and `vendor/` to `_site/`. Keep runtime paths relative to support the production `/AAA-Lab/` prefix. The local `dev/` and `tools/` directories are excluded.

Share local previews and test results for review. Commits, pushes, merges and publication each require explicit authorisation. After an authorised release, verify the Pages workflow and both public pages, including a Chinese deep link and the archived PDF.
