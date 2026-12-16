// Local, same-origin regression checks. Leave reader preferences intact.
const run = new URLSearchParams(location.search).get('run');
const home = run === 'home';
const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const results = document.querySelector('#results');
const root = new URL('../', location.href);
const tour = new URL('tour.html', root);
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
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const all = (root, selector) => [...root.querySelectorAll(selector)];

async function loadFrame(width, height, lang, staticOnly, forced) {
  const frame = document.createElement('iframe');
  frame.width = width;
  frame.height = height;
  frame.title = 'Page under test';
  frame.style.transform = 'scale(' + preview.clientWidth / Math.max(width, height) + ')';
  if (staticOnly) frame.setAttribute('sandbox', 'allow-same-origin');
  const url = new URL(home ? root : tour);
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
    check(url.origin === root.origin && url.pathname === (home ? tour : root).pathname &&
      destinations.includes(url.hash.slice(1)), 'Incorrect cross-page link ' + url.href);
    if (!staticOnly) check(url.searchParams.get('lang') === lang, 'Language lost in ' + url.href);
  }
  for (const id of home ? ['top', 'rq', 'loop', 'memory', 'measure', 'system', 'demo', 'evaluation'] : ['overview', 'resources', 'archive']) {
    check(cross.some(url => url.hash === '#' + id), 'Missing cross-page link to #' + id);
  }
  if (home) {
    check(cross.some(url => url.searchParams.get('mode') === 'flow' && url.searchParams.get('rm') === '1'),
      'Reading link must open Flow with reduced motion');
    check(doc.querySelector('#archive a[href$=".pdf"]'), 'Missing proposal archive');
    for (const id of ['evaluation-plan', 'decision-example']) {
      check(doc.querySelector('#experiments a[href="#' + id + '"]'), 'Case missing link to #' + id);
    }
  } else {
    check(doc.querySelector('#references [data-cross-page]')?.hash === '#archive', 'Wrong archive destination');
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
    check(!w.deck && !html.classList.contains('is-deck'), 'Deck mounted on project page');
    check(parseFloat(w.getComputedStyle(doc.querySelector('.hero-copy .eyebrow')).fontSize) >= 13,
      'Project name under 13px');
    check(html.scrollHeight > w.innerHeight, 'Page does not scroll');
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
  const next = lang === 'zh' ? 'en' : 'zh';
  check(doc.documentElement.lang.startsWith(next), 'Language switch failed');
  const delta = Math.round(team.getBoundingClientRect().top - before);
  check(Math.abs(delta) < 3, 'Team position shifted by ' + delta + 'px after translation');
  check(doc.querySelector('.nav-link[aria-current]')?.hash === '#team', 'Wrong active section');
  checkLinks(doc, next, false, check);
  checkThemes(doc, next, check);

  // The two disclosures can stay open together. Translating content above
  // the decision should leave the reader at the same line in either language.
  const record = doc.getElementById('decision-example');
  const plan = doc.getElementById('evaluation-plan');
  for (const target of [plan, record]) {
    doc.querySelector('#experiments a[href="#' + target.id + '"]').click();
    await wait(60);
    check(w.location.hash === '#' + target.id && target.open, 'Failed to open #' + target.id);
  }
  record.open = false;
  doc.querySelector('#experiments a[href="#decision-example"]').click();
  await wait(65);
  const y = record.getBoundingClientRect().top;
  check(y >= 0 && y < w.innerHeight / 2, 'Decision summary off screen at ' + Math.round(y));
  try {
    for (const expected of [lang, next]) {
      // A focus change to the sticky language control can scroll the page
      // before the click is dispatched. Exercise both paths.
      if (expected === next) w.scrollBy({ top: -w.innerHeight / 2, behavior: 'instant' });
      doc.querySelector('[data-lang-toggle]').click();
      await doc.fonts.ready;
      await wait(85);
      check(doc.documentElement.lang.startsWith(expected), 'Record language switch failed');
      check(plan.open && record.open, 'Translation closed a disclosure');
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
  }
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
  const cases = sizes.flatMap(([width, height]) => ['en', 'zh'].map(lang => [width, height, lang, false]));
  if (!home) {
    for (const lang of ['en', 'zh']) {
      cases.push([768, 560, lang, false, 'deck'], [1440, 900, lang, false, 'flow']);
    }
  }
  cases.push([390, 844, 'en', true], [1280, 720, 'en', true]);
  let failed = 0;
  for (const [width, height, lang, staticOnly, forced] of cases) {
    const title = width + '×' + height + ' · ' + lang + (staticOnly ? ' · scripts disabled' : '') +
      (forced ? ' · forced ' + forced : '');
    status.textContent = 'Running ' + (results.children.length + 1) + '/' + cases.length + ' · ' + title;
    const errors = new Set();
    const check = (ok, issue) => { if (!ok) errors.add(issue); };
    let detail = home ? '6 sections' : '15 static panels';
    try {
      const { w, doc } = await loadFrame(width, height, lang, staticOnly, forced);
      check(w.innerWidth === width && w.innerHeight === height, 'Frame dimensions differ from request');
      checkPage(w, doc, lang, staticOnly, check);
      await checkTeamImages(doc, check);
      if (home && !staticOnly) await checkLanguageSwitch(w, doc, lang, check);
      if (!home && !staticOnly) detail = await checkTour(w, doc, check);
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
