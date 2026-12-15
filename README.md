# From laboratory automation to autonomous scientific discovery

Project page for a research proposal (for discussion, 14 December 2026): AI research agents that would learn from battery experiments in an automated laboratory, through a closed loop of hypothesis, experiment and revision.

Live page: https://jingyusunuoe.github.io/AAA-Lab/ (English) · https://jingyusunuoe.github.io/AAA-Lab/?lang=zh (简体中文)

This is not an official page of DIGIBAT, Imperial College London or The University of Manchester. Diagrams and photographs on the page are illustrations.

## Structure

- `index.html`: the page (15 full-screen panels; one wheel flick, key press or swipe moves one step)
- `css/`, `js/`: styles, the deck controller, translations (`js/strings/`) and one module per animated diagram (`js/viz/`)
- `assets/`: fonts, images and the proposal PDF
- `vendor/`: GSAP and its Observer plugin
- `dev/`: a harness for viewing one diagram at a time and a layout audit script
- `tools/build-cjk-subset.py`: rebuilds the Chinese heading font subset after Chinese copy changes

## Run locally

No build step. Serve the folder with any static server, for example:

```
python -m http.server 5173
```

then open http://localhost:5173/. Useful query parameters: `?lang=zh`, `?rm=1` (reduced motion), `?mode=flow` (scrolling layout).
