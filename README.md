# AAA Lab · Agentic AI for Automated Laboratories

**Can an AI agent choose a better experiment if it knows why researchers ran earlier tests?**

AAA Lab brings together researchers at the University of Manchester and the DIGIBAT team at Imperial College London. Our bilingual website explores how AI agents choose the next battery experiment.

| Explore the website | English | 简体中文 |
| --- | --- | --- |
| How agents choose experiments | [Guided tour](https://aaalab-uk.github.io/AAA-Lab/?lang=en) | [研究导览](https://aaalab-uk.github.io/AAA-Lab/?lang=zh) |
| A decision in six steps | [Battery example](https://aaalab-uk.github.io/AAA-Lab/?lang=en#demo) | [电池案例](https://aaalab-uk.github.io/AAA-Lab/?lang=zh#demo) |
| Research questions and team | [Project overview](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en) | [项目概览](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=zh) |
| How we plan to assess agents | [Evaluation plan](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#evaluation-plan) | [评测计划](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=zh#evaluation-plan) |

## Which comparison is missing?

Does the amount of electrolyte affect battery capacity? We counted 259 cells with IDs in the *Automated cells* worksheet of [Discovery Benchmark v01](https://doi.org/10.5281/zenodo.20532539) by Hunter et al.

| Separator | 60 µL of electrolyte | 100 µL of electrolyte |
| --- | ---: | ---: |
| Celgard | 127 cells | No records |
| Glass fibre | No records | 132 cells |

The cells with more electrolyte also used a different separator. Either change could explain a difference in capacity.

In the [worked example](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#experiments), the agent looks for **cells with Celgard separators and 100 µL of electrolyte** in other records. If the other conditions match, it can compare them with the 127 cells in the first row.

## Why record the reason for a test?

Two entries with the same settings look like duplicates. In our [lab notebook example](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#memory-example), a note explains that the researcher tested a fresh batch to see if the result held up. Both entries matter.

Would that note change an agent’s decision? We plan to give two groups of agents the same measurements and corrections. Only one group will see why researchers chose each test.

[Meet the team](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#team) · [Browse research resources](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#resources) · [Read the original proposal (PDF)](assets/DIGIBAT_Research_Proposal_Jingyu_Sun.pdf)

---

## Preview locally

The site uses plain HTML, CSS and JavaScript modules. Python 3 is enough for a local preview.

Check your branch and existing changes from the repository root. Make edits on `feature/website-update` and follow [AGENTS.md](AGENTS.md).

```sh
git branch --show-current
git status --short --branch
```

Reuse an existing server for this checkout, or start one from the repository root.

```sh
python -m http.server 5173 --bind 127.0.0.1
```

| Local preview | English | 简体中文 |
| --- | --- | --- |
| Tour (home page) | [Guided tour](http://localhost:5173/?lang=en) | [研究导览](http://localhost:5173/?lang=zh) |
| Overview | [Overview](http://localhost:5173/overview.html?lang=en) | [项目概览](http://localhost:5173/overview.html?lang=zh) |

If port 5173 is busy, use a free port in the command and links.

<details>
<summary><strong>Tour controls, language and direct links</strong></summary>

At 1024 × 640 CSS pixels or larger, the tour opens in **Deck mode** with 15 panels and 42 steps. Smaller screens use **Flow mode** for continuous reading.

Use the wheel, swipes, ↑ / ↓ or Page Up / Page Down. Scroll to the edge of a tall panel first.

- Space advances, Shift+Space goes back, and Home and End jump to the first and last panels.
- The battery example also has **Previous** and **Next** buttons.
- **Reading mode** keeps the current language and panel and shows all six steps together.

| URL option | Effect |
| --- | --- |
| `lang=en` or `lang=zh` | Overrides the saved language. English is the default. |
| `mode=deck` or `mode=flow` | Forces presentation or continuous reading mode. |
| `rm=1` | Reduces motion. |
| `rm=0` | Requests full motion and clears the saved motion preference. |

Motion is on by default. `?rm=1` or the motion button turns it down and the choice is saved; `?rm=0` clears it. A system request for reduced motion only highlights the button. Put options before the fragment, as in [this Chinese reading view](http://localhost:5173/?lang=zh&mode=flow&rm=1#demo).

</details>

## Where to make changes

| Task | Files |
| --- | --- |
| Edit the tour (the home page) and its controls | [index.html](index.html), [css/base.css](css/base.css), [js/main.js](js/main.js), [js/deck.js](js/deck.js) |
| Edit the scrolling overview | [overview.html](overview.html), [css/project.css](css/project.css), [js/project.js](js/project.js) |
| Change colours for both pages | [css/tokens.css](css/tokens.css) |
| Translate overview content | [home-en.js](js/strings/home-en.js), [home-zh.js](js/strings/home-zh.js) |
| Translate tour content | [en.js](js/strings/en.js), [zh.js](js/strings/zh.js) |
| Change shared colours and type | [css/tokens.css](css/tokens.css) |
| Edit an interactive diagram | Match its `data-viz` name to files in [js/viz/](js/viz/) and [css/viz/](css/viz/) |

Update both translations and the English HTML fallback together. [js/i18n.js](js/i18n.js) uses `data-i18n` for text and `data-i18n-html` for trusted markup.

<details>
<summary><strong>Rebuild the heading font after changing Chinese text</strong></summary>

Save the [Noto Serif SC variable font](https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf) as `tools/.cache/NotoSerifSC-VF.ttf`, or pass its path with `--source PATH`.

```sh
# First use only
python -m pip install fonttools brotli

# After each Chinese text change
python tools/build-cjk-subset.py
```

The [script](tools/build-cjk-subset.py) scans both pages, Chinese translations and diagrams. Check the regenerated `assets/fonts/NotoSerifSC-500-subset.woff2` and the fallback fonts.

</details>

<details>
<summary><strong>Preserve bookmarks, diagrams and page metadata</strong></summary>

- Preserve `#overview`, `#research`, `#framework`, `#experiments`, `#team` and `#resources` on the overview page. Load the tour controller only on `index.html`.
- A link to `#decision-example` or `#evaluation-plan` opens the corresponding section. Test language switching with both open. The final tour panel links to `#archive`.
- Use `data-cross-page` for links between pages and plain fragments within a page. Links that leave the tour also carry `data-leaves` and the out arrow. Keep asset paths relative so they work under `/AAA-Lab/`.
- The tour is the home page. Its head forwards bookmarks to overview sections (the `OVERVIEW_IDS` list in [index.html](index.html)) to `overview.html`, preserving the query string and hash. Update that list when an overview id changes; the tour regression checks it. `#top` stays in the tour. Test [an old overview link](http://localhost:5173/?lang=zh#team) and [an old tour link](http://localhost:5173/tour.html?lang=zh#demo); `tour.html` only redirects to the root.
- Check the labels, accessible summaries and steps of all nine diagrams in both languages. The research question and evaluation stages use [js/main.js](js/main.js).
- Keep titles, descriptions, canonical and alternate URLs, social cards, JSON-LD and [sitemap.xml](sitemap.xml) consistent. Use each page’s actual modification date for both language entries.

</details>

## Test the changes

Open both local test pages. The browser runs the checks automatically.

| Browser checks | Expected result | Coverage |
| --- | --- | --- |
| [Overview](http://localhost:5173/dev/regression.html?run=home) | 20/20 | Six sections, language switching, links and images |
| [Tour](http://localhost:5173/dev/regression.html?run=tour) | 24/24 | Nine diagrams, forward and reverse navigation, forced Deck and Flow layouts |

Each suite covers nine screen sizes in both languages and two English cases without JavaScript. The tour adds four forced layout checks.

### Manual checks

- Try keyboard navigation, menus and touch gestures. Step backwards, leave a panel and return.
- Check 200% zoom, reduced motion, text over photos and panels with extra scrolling.
- Open old bookmarks, team profiles and the PDF. Look for failed network requests.

<details>
<summary><strong>Debug a diagram or investigate a layout issue</strong></summary>

Use the [diagram harness](http://localhost:5173/dev/harness.html?viz=loop&lang=zh&mode=deck&rm=1) to isolate a diagram. Check it again in the full tour.

Run individual commands in the browser console on the [local tour in Deck mode](http://localhost:5173/?mode=deck).

```js
// Layout in both languages
await import('./dev/audit.js').then(m => m.both())

// Contrast across all steps
await import('./dev/contrast.js').then(m => m.contrast({ steps: 'all' }))

// Hero layout. Start at #top after the photo loads.
await import('./dev/hero-probe.js').then(m => m.probe())

// Navigation away from a panel and back
await import('./dev/leave-return.js').then(m => m.run())

// Touch gestures. Enable touch emulation before opening the tour.
await import('./dev/touch-test.js').then(m => m.run())
```

</details>

## Review and release

Share local and live links in both languages with the test results. **Get explicit approval before committing, pushing, merging or deploying.**

- Review the working tree and staged files. Exclude `AAA_Lab_Kit/`, `.idea/`, internal reviews, portrait originals and font caches.
- Pushing to `main` triggers the [GitHub Pages workflow](.github/workflows/pages.yml). It also supports manual deployment. Browser tests run separately.
- After deployment, verify the workflow result, both live pages, a Chinese deep link and the archived PDF.

<details>
<summary><strong>Published files and asset permissions</strong></summary>

The workflow copies `index.html`, `overview.html`, `tour.html`, `404.html`, `sitemap.xml`, `.nojekyll`, `assets/`, `css/`, `js/` and `vendor/` into `_site/`. The README, `dev/` and `tools/` stay in the repository.

Keep the four approved [university logos](https://aaalab-uk.github.io/AAA-Lab/overview.html?lang=en#institutions) on white with their original proportions and margins. Captions identify each affiliation, so the logo images use empty alt text.

Use only approved assets. Portraits and logos have separate permissions from the code. Preserve the notices in [assets/fonts/](assets/fonts/) and the [GSAP and Observer documentation](vendor/README.md).

</details>
