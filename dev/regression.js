// Local, same-origin regression checks. Leave reader preferences intact.
// run=tour checks the research tour at the root (index.html); run=home checks
// the lab overview (overview.html): a paged deck at deck sizes (one panel per
// screen, the tour's engine and rail), the scrolling page below the threshold,
// with ?mode=flow and with scripts disabled. Its seven photographs are checked
// in every mode (markup, size, no dimming) and, in the deck, pixel by pixel:
// no lit pixel within 24px of any text, link or button.
const run = new URLSearchParams(location.search).get('run');
const home = run === 'home';
const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const results = document.querySelector('#results');
const root = new URL('../', location.href);
const tour = root;
const overview = new URL('overview.html', root);
const sections = ['overview', 'research', 'framework', 'experiments', 'team', 'resources'];
const steps = {
  top: 1, question: 2, ladder: 4, record: 2, rq: 1, loop: 7, demo: 6, system: 7,
  memory: 3, evaluation: 3, measure: 2, outputs: 1, publications: 1, collaboration: 1, references: 1,
};
const profiles = [
  'https://www.linkedin.com/in/jingyu-sun-6747741b5/',
  'https://profiles.imperial.ac.uk/j.feng19',
  'https://www.hongpengzhou.com/',
  'https://github.com/YuyangXueEd',
];
const sizes = [[360, 800], [390, 844], [640, 360], [768, 560], [1024, 640], [1024, 768], [1280, 720], [1363, 936], [1440, 900]];
// The overview is also checked on the two large windows its panels must fit,
// and on a wide, short one, where its first photograph comes nearest the header
const homeSizes = [...sizes, [1280, 640], [1920, 1080], [2133, 1012]];
// The overview's panels, in order. In the deck each one is a screen.
const overviewPanels = ['overview', 'case-preview', 'research', 'framework', 'branch-audit', 'experiments',
  'case-reading', 'memory-example', 'evaluation-plan', 'evaluation-groups', 'team', 'institutions',
  'resources', 'decision-example', 'roadmap', 'related-research'];
// The panels that carry a photograph (brief 4b), in order
const photoPanels = ['overview', 'case-preview', 'branch-audit', 'case-reading', 'memory-example', 'resources', 'roadmap'];
const pageColour = [9, 20, 25];
const litLevel = 40;   // a pixel is lit when a channel exceeds this once the edge mask is applied
const clearance = 24;  // px between a lit pixel and any text, link or button
// The mode a window should get: the tour's rule (js/deck.js decideMode)
function expectsDeck(w, staticOnly) {
  if (staticOnly) return false;
  const forced = new URL(w.location.href).searchParams.get('mode');
  return forced === 'deck' || (forced !== 'flow' && w.innerWidth >= 1024 && w.innerHeight >= 640);
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// Wait for something the page does on its next frame. A window that is not
// on screen gets about one frame a second, so a fixed short wait can miss it.
const until = async (ready, limit = 1500) => {
  const stop = performance.now() + limit;
  while (!ready() && performance.now() < stop) await wait(25);
};
const all = (root, selector) => [...root.querySelectorAll(selector)];

async function loadFrame(width, height, lang, staticOnly, forced) {
  const frame = document.createElement('iframe');
  frame.width = width;
  frame.height = height;
  frame.title = 'Page under test';
  frame.style.transform = 'scale(' + preview.clientWidth / Math.max(width, height) + ')';
  if (staticOnly) frame.setAttribute('sandbox', 'allow-same-origin');
  const url = new URL(home ? overview : tour);
  if (!staticOnly) {
    url.searchParams.set('lang', lang);
    if (forced) url.searchParams.set('mode', forced);
    if (!home && width !== 1280) url.searchParams.set('rm', '1');
  }
  const loaded = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Page load timed out')), 12000);
    frame.onload = () => { clearTimeout(timeout); resolve(); };
  });
  frame.src = url.href;
  preview.replaceChildren(frame);
  await loaded;
  const w = frame.contentWindow, doc = frame.contentDocument;
  if (!home && !staticOnly) {
    const stop = performance.now() + 6000;
    while (doc.querySelector('[data-viz-state="loading"]') && performance.now() < stop) await wait(40);
  }
  await doc.fonts.ready;
  await wait(70);
  return { w, doc };
}

function checkLinks(doc, lang, staticOnly, check) {
  for (const a of all(doc, 'a[href^="#"]')) {
    check(doc.getElementById(a.hash.slice(1)), 'Missing destination ' + a.getAttribute('href'));
  }
  const cross = all(doc, 'a[data-cross-page]').map(a => new URL(a.href));
  const destinations = home ? Object.keys(steps) : [...sections, 'archive'];
  for (const url of cross) {
    check(url.origin === root.origin && url.pathname === (home ? tour : overview).pathname &&
      destinations.includes(url.hash.slice(1)), 'Incorrect cross-page link ' + url.href);
    if (!staticOnly) check(url.searchParams.get('lang') === lang, 'Language lost in ' + url.href);
  }
  for (const id of home ? ['top', 'rq', 'loop', 'memory', 'measure', 'system', 'demo', 'evaluation'] : ['overview', 'research', 'team', 'resources', 'archive']) {
    check(cross.some(url => url.hash === '#' + id), 'Missing cross-page link to #' + id);
  }
  if (home) {
    check(cross.some(url => url.searchParams.get('mode') === 'flow' && url.searchParams.get('rm') === '1'),
      'Reading link must open Flow with reduced motion');
    check(doc.querySelector('#archive a[href$=".pdf"]'), 'Missing proposal archive');
    // The case's two onward links sit on its second panel, "Reading the table"
    for (const id of ['evaluation-plan', 'decision-example']) {
      check(doc.querySelector('#case-reading a[href="#' + id + '"]'), 'Case missing link to #' + id);
    }
  } else {
    check(doc.querySelector('#references [data-cross-page]')?.hash === '#archive', 'Wrong archive destination');
    // Every link that leaves the tour is marked as leaving
    for (const a of all(doc, 'a[data-cross-page]')) {
      check(a.matches('[data-leaves]') && a.querySelector('.out-icon'), 'Unmarked link out of the tour ' + a.getAttribute('href'));
    }
    // The amber primary style is reserved for the hero's way into the tour
    const primary = all(doc, 'a.btn--primary');
    check(primary.length === 1 && primary[0].getAttribute('href') === '#question', 'Primary links ' + primary.map(a => a.getAttribute('href')));
  }
  const cards = all(doc, home ? '#team [data-member]' : '#collaboration [data-person]');
  check(cards.length === profiles.length, 'Expected four team cards');
  profiles.forEach((profile, index) => {
    const link = cards[index]?.querySelector('a');
    const portrait = link?.querySelector('img')?.src;
    const name = ['jingyu-sun', 'jingyu-feng', 'hongpeng-zhou', 'yuyang-xue'][index];
    check(link?.href === profile && portrait?.endsWith('/team/' + name + '.jpg'),
      'Incorrect profile link or portrait for ' + name);
  });
}

function checkThemes(doc, lang, check) {
  const research = doc.querySelector(home ? '#research' : '#publications');
  const titles = all(research, 'h3');
  check(titles.length === 3, 'Expected three research themes');
  if (lang === 'en') {
    check(!/\p{Script=Han}/u.test(research.textContent), 'Chinese text in English research themes');
  } else {
    check(titles.every(el => /\p{Script=Han}/u.test(el.textContent)), 'Missing Chinese research title');
  }
}

async function checkTeamImages(doc, check) {
  const portraits = all(doc, home ? '#team .profile img' : '#collaboration [data-person] img');
  const logos = all(doc, '#institutions img');
  check(portraits.length === 4, 'Expected four team portraits');
  if (home) check(logos.length === 4, 'Expected four institution logos');
  for (const image of [...portraits, ...logos]) {
    image.loading = 'eager';
    try {
      await image.decode();
      const { width, height } = image.getBoundingClientRect();
      const ratio = image.naturalWidth / image.naturalHeight;
      check(width > 0 && Math.abs(width - ratio * height) < 1, 'Missing or distorted image ' + image.src);
    } catch {
      check(false, 'Cannot decode ' + image.src);
    }
  }
}

function checkPage(w, doc, lang, staticOnly, check) {
  const html = doc.documentElement;
  check(doc.body.dataset.page === (home ? 'project' : 'tour'), 'Unexpected document');
  check(html.lang === (lang === 'zh' ? 'zh-Hans' : 'en'), 'Language is ' + html.lang);
  check(doc.querySelector('h1')?.getBoundingClientRect().height > 0, 'Missing visible heading');
  check(html.scrollWidth <= html.clientWidth + 1, 'Page width ' + html.scrollWidth + ' exceeds ' + html.clientWidth);
  check(!html.classList.contains('i18n-pending'), 'Page still waiting for translation');
  for (const node of all(doc, '[data-i18n], [data-i18n-html]')) {
    const key = node.dataset.i18n || node.dataset.i18nHtml;
    check(node.textContent.trim() !== key, 'Untranslated ' + key);
  }
  checkLinks(doc, lang, staticOnly, check);
  checkThemes(doc, lang, check);
  if (home) {
    const ids = all(doc, '[data-panel]').map(el => el.id);
    check(ids.join() === overviewPanels.join(), 'Panel order ' + ids.join());
    if (expectsDeck(w, staticOnly)) {
      // Deck sizes: one panel per screen, the document itself never scrolls
      check(w.deck?.mode === 'deck' && html.classList.contains('is-deck'), 'No deck at a deck size');
      check(html.scrollHeight <= w.innerHeight + 1, 'Deck page scrolls: ' + html.scrollHeight + ' > ' + w.innerHeight);
    } else {
      // Below the threshold, with ?mode=flow and without scripts: the scrolling page
      check(!w.deck && !html.classList.contains('is-deck'), 'Deck mounted on the scrolling page');
      check(html.scrollHeight > w.innerHeight, 'Page does not scroll');
      check(w.getComputedStyle(doc.querySelector('[data-rail]')).display === 'none', 'Rail shown on the scrolling page');
    }
    if (staticOnly) {
      // Without scripts every panel is laid out; the comparison groups belong
      // to the evaluation plan and show once that disclosure is open
      const plan = doc.querySelector('#evaluation-plan details');
      for (const panel of all(doc, '[data-panel]')) {
        if (panel.dataset.needs) check(!panel.offsetHeight && !plan.open, 'Dependent panel #' + panel.id + ' shown while the plan is closed');
        else check(panel.offsetHeight > 0 && w.getComputedStyle(panel).visibility === 'visible', 'Missing static panel #' + panel.id);
      }
      plan.open = true;
      check(doc.getElementById('evaluation-groups').offsetHeight > 0, 'Comparison groups missing with the plan open');
      plan.open = false;
      // The hero's CSS entrance runs without scripts too: judge its end state
      for (const animation of doc.getAnimations()) animation.finish();
      for (const el of all(doc, '[data-enter]')) {
        check(w.getComputedStyle(el).opacity === '1', 'Block hidden without scripts in #' + el.closest('[data-panel]')?.id);
      }
    } else if (!w.location.search.includes('rm=') && w.localStorage.getItem('motion') !== 'reduced') {
      // Motion is on by default, whatever the system setting
      check(!html.classList.contains('reduced-motion'), 'Motion off without ?rm=1 or a stored choice');
    }
    check(parseFloat(w.getComputedStyle(doc.querySelector('.hero-copy .eyebrow')).fontSize) >= 13,
      'Project name under 13px');
    for (const id of sections) {
      const section = doc.getElementById(id);
      check(section && section.offsetHeight && section.textContent.trim(), 'Missing or hidden #' + id);
    }
    const cells = all(doc, '#experiments tbody td').map(td =>
      td.classList.contains('missing') && td.textContent.trim() ? 'missing' : td.querySelector('strong')?.textContent);
    check(cells.join() === '127,missing,missing,132', 'Unexpected case matrix ' + cells.join());
    check(doc.getElementById('case-total')?.textContent.includes('259'), 'Incorrect case total');
  } else {
    const ids = all(doc, '[data-panel]').map(el => el.id);
    check(ids.join() === Object.keys(steps).join(), 'Panel order ' + ids.join());
    if (staticOnly) {
      for (const panel of all(doc, '[data-panel]')) {
        check(panel.offsetHeight > 0, 'Missing static panel #' + panel.id);
      }
    }
  }
}

async function checkLanguageSwitch(w, doc, lang, check) {
  const team = doc.querySelector('#team');
  w.history.replaceState(null, '', '#team');
  team.scrollIntoView();
  const before = team.getBoundingClientRect().top;
  const saved = w.localStorage.getItem('lang');
  try {
    doc.querySelector('[data-lang-toggle]').click();
  } finally {
    if (saved === null) w.localStorage.removeItem('lang');
    else w.localStorage.setItem('lang', saved);
  }
  await doc.fonts.ready;
  await wait(75);
  await until(() => doc.querySelector('.nav-link[aria-current]')?.hash === '#team');
  const next = lang === 'zh' ? 'en' : 'zh';
  check(doc.documentElement.lang.startsWith(next), 'Language switch failed');
  const delta = Math.round(team.getBoundingClientRect().top - before);
  check(Math.abs(delta) < 3, 'Team position shifted by ' + delta + 'px after translation');
  check(doc.querySelector('.nav-link[aria-current]')?.hash === '#team', 'Wrong active section');
  checkLinks(doc, next, false, check);
  checkThemes(doc, next, check);

  // The two disclosures can stay open together. Translating content above
  // the decision should leave the reader at the same line in either language.
  // Each link target is a panel now; its disclosure is the details inside.
  const record = doc.getElementById('decision-example');
  const plan = doc.getElementById('evaluation-plan');
  const groups = doc.getElementById('evaluation-groups');
  const disclosure = target => target.querySelector('details');
  check(!disclosure(plan).open && !groups.offsetHeight, 'Comparison groups shown while the evaluation plan is closed');
  for (const target of [plan, record]) {
    doc.querySelector('#case-reading a[href="#' + target.id + '"]').click();
    await wait(60);
    check(w.location.hash === '#' + target.id && disclosure(target).open, 'Failed to open #' + target.id);
  }
  check(groups.offsetHeight > 0, 'Comparison groups missing with the evaluation plan open');
  disclosure(record).open = false;
  doc.querySelector('#case-reading a[href="#decision-example"]').click();
  await wait(65);
  const y = record.getBoundingClientRect().top;
  check(y >= 0 && y < w.innerHeight / 2, 'Decision record off screen at ' + Math.round(y));
  check(disclosure(record).open, 'Decision record closed after its link');
  try {
    for (const expected of [lang, next]) {
      // A focus change to the sticky language control can scroll the page
      // before the click is dispatched. Exercise both paths.
      if (expected === next) w.scrollBy({ top: -w.innerHeight / 2, behavior: 'instant' });
      doc.querySelector('[data-lang-toggle]').click();
      await doc.fonts.ready;
      await wait(85);
      check(doc.documentElement.lang.startsWith(expected), 'Record language switch failed');
      check(disclosure(plan).open && disclosure(record).open, 'Translation closed a disclosure');
      const shift = Math.round(record.getBoundingClientRect().top - y);
      check(Math.abs(shift) < 3, 'Decision shifted by ' + shift + 'px in ' + expected);
    }
  } finally {
    if (saved === null) w.localStorage.removeItem('lang');
    else w.localStorage.setItem('lang', saved);
  }
}

// Inspect visible text and mount boxes. Ignore intentional bleed of the
// decorative photos, SVG drawing layers and screen-reader-only summaries.
function checkPanel(w, panel, inDeck, check) {
  // A tall deck panel may scroll internally. Verify that the bottom can
  // actually be reached and record that case separately from clipping.
  let bottom = w.innerHeight;
  if (inDeck && panel.scrollHeight > panel.clientHeight + 2 &&
      ['auto', 'scroll'].includes(w.getComputedStyle(panel).overflowY)) {
    panel.scrollTo({ top: panel.scrollHeight, behavior: 'instant' });
    bottom += panel.scrollTop;
    panel.scrollTo({ top: 0, behavior: 'instant' });
  }
  const candidates = all(panel, '.panel__inner :is(h1, h2, h3, p, li, a, button, .section-label, [data-viz])');
  for (const el of candidates) {
    if (el.closest('.sr-only, .viz *')) continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || w.getComputedStyle(el).visibility === 'hidden') continue;
    const label = '#' + panel.id + ' ' + (el.classList[0] || el.tagName);
    if (box.left < -2 || box.right > w.innerWidth + 2) {
      check(false, label + ' x=' + Math.round(box.left) + '…' + Math.round(box.right));
    }
    if (inDeck && (box.top < -2 || box.bottom > bottom + 2)) {
      check(false, label + ' y=' + Math.round(box.top) + '…' + Math.round(box.bottom));
    }
  }
  return bottom > w.innerHeight;
}

// One overview panel in the deck: nothing scrolls inside it, and every visible
// piece of text, control and image sits inside the panel box, inside the
// viewport and clear of the rail's current panel name.
function checkOverviewPanel(w, panel, state, check) {
  const doc = w.document;
  const box = panel.getBoundingClientRect();
  const now = doc.querySelector('.rail__now').getBoundingClientRect();
  check(panel.scrollHeight <= panel.clientHeight + 1,
    '#' + panel.id + ' scrolls inside (' + state + '): ' + panel.scrollHeight + ' > ' + panel.clientHeight);
  for (const el of all(panel, 'h1, h2, h3, p, li, a, summary, dt, dd, th, td, img, blockquote')) {
    if (el.closest('.sr')) continue;
    if (el.closest('details:not([open])') && !el.closest('summary')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || w.getComputedStyle(el).visibility === 'hidden') continue;
    const label = '#' + panel.id + ' ' + (el.classList[0] || el.tagName) + ' (' + state + ')';
    if (r.left < box.left - 1 || r.right > box.right + 1 || r.right > w.innerWidth + 1) {
      check(false, label + ' x=' + Math.round(r.left) + '…' + Math.round(r.right));
    }
    if (r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.bottom > w.innerHeight + 1) {
      check(false, label + ' y=' + Math.round(r.top) + '…' + Math.round(r.bottom));
    }
    // A photograph's box may pass under the rail name where the picture is
    // dark: checkOverviewPhotos tests its lit pixels instead
    if (!el.matches('.photo') && r.right > now.left && r.left < now.right && r.bottom > now.top && r.top < now.bottom) {
      check(false, label + ' under the rail name');
    }
  }
}

// The overview as a deck. A deck forced below the threshold (?mode=deck on a
// small window) is not expected to fit: there a panel may scroll inside.
async function checkOverviewDeck(w, doc, lang, check) {
  const deck = w.deck;
  if (!deck) throw new Error('Missing window.deck');
  const fits = w.innerWidth >= 1024 && w.innerHeight >= 640;
  const go = target => deck.goTo(target, 0, { immediate: true });
  check(deck.panels.map(panel => panel.id).join() === overviewPanels.join(), 'Deck panels ' + deck.panels.map(panel => panel.id).join());
  check(deck.panels.every(panel => panel.steps === 1), 'Unexpected steps on the overview');

  // The rail: one labelled tick per panel, the tour's markup
  const rail = doc.querySelector('[data-rail]');
  const ticks = all(rail, '.rail__tick');
  check(!rail.hidden && ticks.length === deck.panels.length, ticks.length + ' rail ticks for ' + deck.panels.length + ' panels');
  check(ticks.every(tick => tick.getAttribute('aria-label')?.trim() && tick.querySelector('.rail__label')?.textContent.trim()),
    'Rail tick without a label');

  // Every id opens the panel that holds it; the hash, the header's section
  // pill, the rail and the inert state of the other panels follow.
  const targets = all(doc, '[id]').filter(el => !el.closest('svg') && el.closest('[data-panel]'));
  for (const el of targets) {
    const panel = el.closest('[data-panel]');
    go(panel === deck.panels[0].el ? 1 : 0);
    go(el.id);
    check(deck.panel.el === panel && panel.classList.contains('is-active'), '#' + el.id + ' opened #' + deck.panel.id);
    check(w.location.hash === (deck.index ? '#' + panel.id : ''), 'Hash ' + w.location.hash + ' on #' + panel.id);
    check(doc.querySelector('.nav-link[aria-current]')?.hash === '#' + panel.dataset.navGroup, 'Wrong header section on #' + panel.id);
    check(all(doc, '[data-panel]').every(other => other.inert === (other !== panel)), 'A hidden panel is reachable from #' + panel.id);
    check(ticks.filter(tick => tick.getAttribute('aria-current') === 'step').length === 1 &&
      ticks[deck.index].getAttribute('aria-current') === 'step', 'Rail out of step on #' + panel.id);
    check(doc.querySelector('[data-rail-name]').textContent === ticks[deck.index].querySelector('.rail__label').textContent,
      'Rail name out of step on #' + panel.id);
  }
  go(0);
  ticks[7].click();
  check(deck.index === 7 && w.location.hash === '#' + overviewPanels[7], 'Rail click landed on #' + deck.panel.id);
  deck.settleTransitions();

  // Fit: every panel with all disclosures closed, then each disclosure open
  // in turn. A disclosure keeps the room its open content needs, so opening
  // it must not move anything else on the panel.
  const disclosures = all(doc, 'details');
  const saved = disclosures.map(item => item.open);
  let states = 0;
  const inspect = (panel, state) => {
    go(panel.id);
    states++;
    if (fits) return checkOverviewPanel(w, panel.el, state, check);
    // Forced deck on a small window: content may scroll, never clip
    check(panel.el.scrollHeight <= panel.el.clientHeight + 2 || ['auto', 'scroll'].includes(w.getComputedStyle(panel.el).overflowY),
      '#' + panel.id + ' is clipped (' + state + ')');
  };
  disclosures.forEach(item => { item.open = false; });
  for (const panel of deck.panels) inspect(panel, 'disclosures closed');
  for (const item of disclosures) {
    const panel = deck.panels[deck.indexOf(item)];
    const name = item.querySelector('summary').textContent.trim().replace(/\s+/g, ' ').slice(0, 32);
    go(panel.id);
    const marks = all(panel.el, 'h1, h2, h3, p, a, li, summary, table, img').filter(el => !item.contains(el) || el.matches('summary'));
    const place = () => marks.map(el => Math.round(el.getBoundingClientRect().top)).join();
    const before = place();
    item.open = true;
    if (fits) check(place() === before, 'Opening "' + name + '" moved content on #' + panel.id);
    inspect(panel, 'open: ' + name);
    item.open = false;
  }
  disclosures.forEach((item, i) => { item.open = saved[i]; });

  // In-page links open the panel that holds their target, and its disclosure
  for (const id of ['evaluation-plan', 'decision-example']) {
    const item = doc.getElementById(id).querySelector('details');
    item.open = false;
    go('case-reading');
    doc.querySelector('#case-reading a[href="#' + id + '"]').click();
    check(deck.panel.id === id && w.location.hash === '#' + id && item.open, 'Link failed to open #' + id);
    deck.settleTransitions();
  }
  for (const link of all(doc, '.mast .nav-link')) {
    go(link.hash === '#overview' ? 'team' : 'overview');
    link.click();
    check(deck.panel.id === link.hash.slice(1) && link.getAttribute('aria-current') === 'location', 'Header link ' + link.hash + ' landed on #' + deck.panel.id);
    deck.settleTransitions();
  }

  // Translating in place keeps the panel, the hash and the open disclosures,
  // renames the rail and still fits.
  const stored = w.localStorage.getItem('lang');
  const next = lang === 'zh' ? 'en' : 'zh';
  const toggle = async () => {
    doc.querySelector('[data-lang-toggle]').click();
    await doc.fonts.ready;
    await wait(250);
  };
  try {
    go('team');
    const name = doc.querySelector('[data-rail-name]').textContent;
    await toggle();
    check(doc.documentElement.lang.startsWith(next), 'Language switch failed');
    check(deck.panel.id === 'team' && w.location.hash === '#team', 'Language switch left #team for #' + deck.panel.id);
    check(doc.querySelector('.nav-link[aria-current]')?.hash === '#team', 'Wrong active section');
    check(doc.querySelector('[data-rail-name]').textContent !== name, 'Rail name not translated');
    checkLinks(doc, next, false, check);
    checkThemes(doc, next, check);
    disclosures.forEach(item => { item.open = true; });
    for (const panel of deck.panels) inspect(panel, next + ', disclosures open');
    go('decision-example');
    await toggle();
    check(doc.documentElement.lang.startsWith(lang), 'Record language switch failed');
    check(deck.panel.id === 'decision-example' && disclosures.every(item => item.open), 'Translation closed a disclosure or left the panel');
    for (const panel of deck.panels) inspect(panel, lang + ', disclosures open');
    disclosures.forEach((item, i) => { item.open = saved[i]; });
  } finally {
    if (stored === null) w.localStorage.removeItem('lang');
    else w.localStorage.setItem('lang', stored);
  }
  return 'Deck · ' + deck.panels.length + ' panels · ' + states + ' states' + (fits ? '' : ' · forced below the threshold, fit not required');
}

// The lit pixels of a photograph as the reader sees them: the file drawn in
// the picture's box, faded by the edge mask (--fade-l/t/r/b in project.css)
// over the page colour.
function litPixels(w, image) {
  const box = image.getBoundingClientRect();
  const width = Math.round(box.width), height = Math.round(box.height);
  const canvas = w.document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const data = context.getImageData(0, 0, width, height).data;
  const style = w.getComputedStyle(image);
  const fade = side => parseFloat(style.getPropertyValue('--fade-' + side)) / 100 || 0;
  const ramp = (u, a, b) => Math.min(a > 0 ? Math.min(1, u / a) : 1, b > 0 ? Math.min(1, (1 - u) / b) : 1);
  const lit = new Uint8Array(width * height);
  let count = 0;
  for (let y = 0; y < height; y++) {
    const alphaY = ramp((y + 0.5) / height, fade('t'), fade('b'));
    for (let x = 0; x < width; x++) {
      const alpha = alphaY * ramp((x + 0.5) / width, fade('l'), fade('r'));
      const i = (y * width + x) * 4;
      let top = 0;
      for (let k = 0; k < 3; k++) top = Math.max(top, pageColour[k] + (data[i + k] - pageColour[k]) * alpha);
      if (top > litLevel) { lit[y * width + x] = 1; count++; }
    }
  }
  return { box, width, height, lit, count };
}

// Every piece of visible text and every control of a panel and the header
function textBoxes(w, roots) {
  const boxes = [];
  for (const root of roots) {
    const walker = w.document.createTreeWalker(root, w.NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (!node.nodeValue.trim() || !el || el.closest('.sr, .skip, [hidden], svg')) continue;
      const style = w.getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      if (el.closest('details:not([open])') && !el.closest('summary')) continue;
      const range = w.document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width && r.height) boxes.push({ r, what: node.nodeValue.trim().slice(0, 28) });
    }
    for (const el of all(root, 'a, button, summary')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height && w.getComputedStyle(el).visibility !== 'hidden') boxes.push({ r, what: el.textContent.trim().slice(0, 28) });
    }
  }
  return boxes;
}

// Distance from the nearest lit pixel to the nearest box (looks 60px around each box)
function nearestLit(map, boxes) {
  const reach = 60;
  let best = { distance: Infinity, what: '' };
  for (const { r, what } of boxes) {
    const x0 = Math.max(0, Math.floor(r.left - reach - map.box.left)), x1 = Math.min(map.width - 1, Math.ceil(r.right + reach - map.box.left));
    const y0 = Math.max(0, Math.floor(r.top - reach - map.box.top)), y1 = Math.min(map.height - 1, Math.ceil(r.bottom + reach - map.box.top));
    for (let y = y0; y <= y1; y++) {
      const py = map.box.top + y + 0.5;
      const dy = py < r.top ? r.top - py : py > r.bottom ? py - r.bottom : 0;
      if (dy >= best.distance) continue;
      for (let x = x0; x <= x1; x++) {
        if (!map.lit[y * map.width + x]) continue;
        const px = map.box.left + x + 0.5;
        const dx = px < r.left ? r.left - px : px > r.right ? px - r.right : 0;
        const distance = Math.hypot(dx, dy);
        if (distance < best.distance) best = { distance, what };
      }
    }
  }
  return best;
}

// The overview's photographs. Everywhere: seven of them, described in the
// page's language as illustrations, with the file's proportions, never dimmed.
// Scrolling page: a block no taller than half the window. Deck at a fitting
// size: the picture is large enough to read, no lit pixel lies within 24px of
// any text or control or under the rail name, and a panel whose file is
// missing still fits.
async function checkOverviewPhotos(w, doc, lang, staticOnly, check) {
  const images = all(doc, '.photo-frame > img.photo');
  check(images.map(image => image.closest('[data-panel]')?.id).join() === photoPanels.join(),
    'Photographs on ' + images.map(image => image.closest('[data-panel]')?.id).join());
  const deck = expectsDeck(w, staticOnly) ? w.deck : null;
  const fits = deck && w.innerWidth >= 1024 && w.innerHeight >= 640;
  // The language the page is in now (the scrolling page's checks leave it translated)
  const prefix = doc.documentElement.lang.startsWith('zh') ? '示意图：' : 'Illustration: ';
  let shown = 0;
  for (const [i, image] of images.entries()) {
    const frame = image.parentElement, panel = image.closest('[data-panel]');
    const label = '#' + panel.id + ' photograph';
    check(image.alt.startsWith(prefix) && image.alt.length > prefix.length + 8, label + ' alt: ' + image.alt);
    check(image.getAttribute('onerror') === 'this.remove()', label + ' has no fallback for a missing file');
    // project.js makes a photograph eager when it releases it in the deck
    if (!deck) check(i ? image.loading === 'lazy' && image.decoding === 'async' : image.loading !== 'lazy', label + ' loading: ' + image.loading);
    if (deck) {
      deck.goTo(panel.id, 0, { immediate: true });
      deck.settleTransitions();
      for (const item of all(panel, 'details')) item.open = true;
    }
    image.loading = 'eager';
    try {
      await image.decode();
    } catch {
      check(false, 'Cannot decode ' + image.src);
      continue;
    }
    const ratio = image.naturalWidth / image.naturalHeight;
    check(Math.abs(image.getAttribute('width') / image.getAttribute('height') / ratio - 1) < 0.01, label + ' width and height do not match the file');
    const style = w.getComputedStyle(image), box = image.getBoundingClientRect();
    check(box.width > 0 && box.height > 0, label + ' is not shown');
    check(style.filter === 'none' && w.getComputedStyle(frame).filter === 'none' && style.mixBlendMode === 'normal', label + ' is filtered');
    if (deck || staticOnly) check(style.opacity === '1' && w.getComputedStyle(frame).opacity === '1', label + ' is dimmed');
    if (style.objectFit === 'contain') check(Math.abs(box.width / box.height / ratio - 1) < 0.02, label + ' is distorted');
    if (!deck) {
      check(box.height <= w.innerHeight * 0.5, label + ' is ' + Math.round(box.height) + 'px high in a ' + w.innerHeight + 'px window');
      check(box.left >= -1 && box.right <= doc.documentElement.clientWidth + 1, label + ' leaves the page: ' + Math.round(box.left) + '…' + Math.round(box.right));
    } else if (fits) {
      const share = 100 * box.width * box.height / (w.innerWidth * w.innerHeight);
      check(share >= 5, label + ' covers only ' + share.toFixed(1) + '% of the window');
      const map = litPixels(w, image);
      check(map.count > 0, label + ' has no lit pixel');
      const near = nearestLit(map, textBoxes(w, [panel, doc.querySelector('.mast')]));
      check(near.distance >= clearance, label + ' is lit ' + near.distance.toFixed(1) + 'px from "' + near.what + '"');
      const name = nearestLit(map, [{ r: doc.querySelector('.rail__now').getBoundingClientRect(), what: 'rail name' }]);
      check(name.distance > 0, label + ' is lit under the rail name');
    }
    if (deck) for (const item of all(panel, 'details')) item.open = item.hasAttribute('data-own-panel');
    shown++;
  }
  if (fits) {
    // A missing file: onerror removes the <img>, the frame leaves the layout
    for (const image of images) {
      const frame = image.parentElement, panel = image.closest('[data-panel]');
      image.remove();
      deck.goTo(panel.id, 0, { immediate: true });
      check(w.getComputedStyle(frame).display === 'none', 'Empty photograph frame still laid out on #' + panel.id);
      checkOverviewPanel(w, panel, 'photograph missing', check);
    }
  }
  return shown + ' photographs';
}

// Homepage bookmarks: the tour forwards every overview-only id. The list in
// index.html must equal the ids of overview.html that the tour lacks (SVG
// icon symbols excluded).
let overviewIds = null;
async function checkForwarding(w, check) {
  if (!overviewIds) {
    const html = await fetch(overview, { cache: 'no-store' }).then(r => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    overviewIds = all(doc, '[id]').map(el => el.id).filter(id => !doc.getElementById(id).closest('svg'));
  }
  const expected = overviewIds.filter(id => !w.document.getElementById(id)).sort();
  const listed = [...(w.OVERVIEW_IDS || [])].sort();
  check(expected.join() === listed.join(), 'Forwarded ids ' + listed.join() + ' differ from ' + expected.join());
}

async function checkTour(w, doc, check) {
  const deck = w.deck;
  if (!deck) throw new Error('Missing window.deck');
  const forced = new URL(w.location.href).searchParams.get('mode');
  const inDeck = forced ? forced === 'deck' : w.innerWidth >= 1024 && w.innerHeight >= 640;
  check(deck.mode === (inDeck ? 'deck' : 'flow'), 'Unexpected mode ' + deck.mode);
  const nav = doc.querySelector('.nav');
  check(nav.scrollWidth <= nav.clientWidth + 1, 'Tour navigation overflows');
  if (w.location.search.includes('rm=1')) {
    check(doc.documentElement.classList.contains('reduced-motion'), 'Reduced motion override ignored');
  } else if (!w.location.search.includes('rm=') && w.localStorage.getItem('motion') !== 'reduced') {
    // Motion is on by default, whatever the system setting
    check(!doc.documentElement.classList.contains('reduced-motion'), 'Motion off without ?rm=1 or a stored choice');
  }
  await checkForwarding(w, check);
  const ready = all(doc, '[data-viz-state="ready"]');
  check(ready.length === 9, 'Only ' + ready.length + ' of 9 diagrams ready');
  const gaps = all(doc, '#demo .ad-node--gap .ad-node__count');
  check(gaps.length >= 2 && gaps.every(node => /^(No records|无记录)$/.test(node.textContent)),
    'Both unobserved combinations need explicit missing labels');
  const finalTree = inDeck ? doc.querySelector('#demo') : doc.querySelector('#demo .ad__flowstep:last-child');
  check(finalTree?.querySelector('.ad-action--first + .ad-action--fallback'), 'Incorrect order of search and conditional request');
  for (const el of all(doc, '[data-viz]:not([data-viz-state="ready"])')) {
    check(false, el.dataset.viz + ' ' + (el.dataset.vizState || 'unmounted'));
  }
  if (!inDeck) {
    check(all(doc, '#demo .ad__flowstep .viz-caption__text').length === 6, 'Incomplete reading mode example');
    check(doc.querySelector('[data-demo-controls]').hidden, 'Deck controls shown in Flow');
    for (const label of all(doc, '#demo .ad__view text')) {
      if (!label.textContent || w.getComputedStyle(label).visibility === 'hidden') continue;
      const box = label.getBoundingClientRect();
      const frame = label.closest('.ad__frame').getBoundingClientRect();
      check(box.left >= frame.left - 1 && box.right <= frame.right + 1 &&
        box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1, 'Example label clipped: ' + label.textContent);
    }
    for (const panel of deck.panels) checkPanel(w, panel.el, false, check);
    for (const id of ['system', 'demo']) {
      deck.goTo(id, { immediate: true });
      await wait(110);
      check(deck.panel.id === id && w.location.hash === '#' + id,
        'Flow navigation landed at ' + w.location.hash + ' instead of #' + id);
      check(doc.querySelector('[data-nav-link][aria-current]')?.hash === '#' + id,
        'Wrong Flow menu highlight at #' + id);
    }
    return 'Flow · ' + ready.length + ' diagrams · ' + deck.panels.length + ' panels';
  }
  let visited = 0;
  const scrollable = new Set();
  deck.settleTransitions();
  deck.goTo('demo', 0, { immediate: true });
  const reading = new URL(doc.querySelector('.nav [data-reading-link]').href);
  check(reading.hash === '#demo' && reading.searchParams.get('mode') === 'flow' &&
    reading.searchParams.get('lang') === new URL(w.location.href).searchParams.get('lang'), 'Invalid reading mode link');
  const prev = doc.querySelector('[data-demo-prev]');
  const next = doc.querySelector('[data-demo-next]');
  check(!doc.querySelector('[data-demo-controls]').hidden, 'Missing example controls');
  for (const [button, end] of [[next, 5], [prev, 0]]) {
    for (let i = 0; i < 6; i++) button.click();
    check(deck.panel.id === 'demo' && deck.step === end && button.getAttribute('aria-disabled') === 'true',
      'Incorrect step boundary for ' + button.innerText);
    check(doc.querySelector('[data-demo-status]').textContent === (end + 1) + ' / 6', 'Step counter out of sync');
  }
  for (const panel of deck.panels) {
    check(panel.steps === steps[panel.id], '#' + panel.id + ' ' + panel.steps + ' steps');
    for (let step = 0; step < panel.steps; step++) {
      deck.goTo(panel.id, step, { immediate: true });
      check(deck.panel === panel && deck.step === step && panel.el.classList.contains('is-active'),
        'Navigation missed #' + panel.id + ' step ' + (step + 1));
      visited++;
      if (step === 0 || step === panel.steps - 1) {
        await wait(20);
        if (checkPanel(w, panel.el, true, check)) scrollable.add(panel.id);
      }
    }
  }
  check(visited === 42, 'Expected 42 states, visited ' + visited);
  for (const panel of [...deck.panels].reverse()) {
    for (let step = panel.steps - 1; step >= 0; step--) {
      deck.goTo(panel.id, step, { immediate: true });
      check(deck.panel === panel && deck.step === step, 'Return missed #' + panel.id + ' step ' + (step + 1));
    }
  }
  const extra = scrollable.size ? ' · scrollable panels ' + [...scrollable].join(', ') : '';
  return 'Deck · ' + ready.length + ' diagrams · ' + visited + ' states' + extra;
}

async function batch() {
  const cases = (home ? homeSizes : sizes).flatMap(([width, height]) => ['en', 'zh'].map(lang => [width, height, lang, false]));
  for (const lang of ['en', 'zh']) {
    cases.push([768, 560, lang, false, 'deck'], [1440, 900, lang, false, 'flow']);
  }
  cases.push([390, 844, 'en', true], [1280, 720, 'en', true]);
  let failed = 0;
  for (const [width, height, lang, staticOnly, forced] of cases) {
    const title = width + '×' + height + ' · ' + lang + (staticOnly ? ' · scripts disabled' : '') +
      (forced ? ' · forced ' + forced : '');
    status.textContent = 'Running ' + (results.children.length + 1) + '/' + cases.length + ' · ' + title;
    const errors = new Set();
    const check = (ok, issue) => { if (!ok) errors.add(issue); };
    let detail = home ? '16 static panels' : '15 static panels';
    try {
      const { w, doc } = await loadFrame(width, height, lang, staticOnly, forced);
      check(w.innerWidth === width && w.innerHeight === height, 'Frame dimensions differ from request');
      checkPage(w, doc, lang, staticOnly, check);
      await checkTeamImages(doc, check);
      if (home && !staticOnly) {
        if (expectsDeck(w, false)) detail = await checkOverviewDeck(w, doc, lang, check);
        else {
          await checkLanguageSwitch(w, doc, lang, check);
          detail = 'Flow · 6 sections · 16 panels';
        }
      }
      if (!home && !staticOnly) detail = await checkTour(w, doc, check);
      if (home) detail += ' · ' + await checkOverviewPhotos(w, doc, lang, staticOnly, check);
    } catch (error) {
      errors.add(error.message);
    } finally {
      preview.replaceChildren();
    }
    const row = document.createElement('li');
    row.className = errors.size ? 'fail' : 'pass';
    row.textContent = title + (errors.size ? ' · FAIL' : ' · PASS · ' + detail);
    if (errors.size) {
      failed++;
      const log = document.createElement('pre');
      log.textContent = [...errors].join('\n');
      row.append(log);
    }
    results.append(row);
  }
  preview.hidden = true;
  status.className = failed ? 'fail' : 'pass';
  status.textContent = 'Complete · ' + run + ' · ' + (cases.length - failed) + '/' + cases.length + ' passed · ' + failed + ' failed';
}
if (home || run === 'tour') batch();
