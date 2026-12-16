// main.js: boot for tour.html
// Deck controller, navigation, language toggle, foundation panels (#rq,
// #evaluation) and the viz loader (brief section 6).
//
// Exports are reused by dev/harness.html. The page boots automatically
// unless <html data-harness> is set.

import { t, getLang, toggleLang, translateAt, onLangChange, applyTranslations } from './i18n.js';
import { createDeck, decideMode } from './deck.js';

const html = document.documentElement;

export const isReducedMotion = () => html.classList.contains('reduced-motion');
export const isMobile = () => window.matchMedia('(max-width: 767.98px)').matches;

let deckRef = null;
export const getDeck = () => deckRef;

/* ------------------------------------------------------------------------
   Viz loader
   ------------------------------------------------------------------------ */
export function createCtx({ mode }) {
  const subs = new Set();
  const ctx = {
    gsap: window.gsap,
    lang: getLang(),
    mode,
    reducedMotion: isReducedMotion(),
    isMobile,
    onLangChange(fn) {
      const off = onLangChange(fn);
      subs.add(off);
      return off;
    },
  };
  subs.add(onLangChange((lang) => { ctx.lang = lang; })); // keep ctx.lang current
  Object.defineProperty(ctx, '_dispose', { value: () => { subs.forEach((off) => off()); subs.clear(); } });
  return ctx;
}

const NAME_RE = /^[a-z0-9_-]+$/;

// Resolves to { name, root, instance, destroy } or null. Never throws.
// opts.mode        'deck' | 'flow'
// opts.onError     (name, err, phase) optional, the harness shows it
// opts.moduleUrl   optional override of js/viz/<name>.js
export async function mountViz(root, { mode = 'deck', onError, moduleUrl } = {}) {
  const name = root.dataset.viz;
  if (!name || !NAME_RE.test(name)) return null;
  root.dataset.vizState = 'loading';
  const fail = (err, phase) => {
    root.dataset.vizState = 'failed';
    console.debug(`[viz] "${name}" ${phase === 'import' ? 'not loaded' : phase + ' failed'}`, err);
    onError?.(name, err, phase);
    return null;
  };
  let mod;
  try {
    mod = await import(moduleUrl || new URL(`./viz/${name}.js`, import.meta.url).href);
  } catch (err) {
    return fail(err, 'import');
  }
  const api = mod && (mod.default || mod);
  if (!api || typeof api.init !== 'function') return fail(new Error('no default export with init()'), 'contract');
  const ctx = createCtx({ mode });
  let instance;
  try {
    instance = api.init(root, ctx) || {};
  } catch (err) {
    ctx._dispose();
    root.replaceChildren();
    return fail(err, 'init');
  }
  const n = Number(instance.steps);
  if (!(Number.isInteger(n) && n >= 1)) instance.steps = 1;
  const offLang = onLangChange((lang) => {
    try { instance.setLang?.(lang); } catch (err) { console.debug(`[viz] "${name}" setLang() threw`, err); }
  });
  root.dataset.vizState = 'ready';
  return {
    name,
    root,
    instance,
    destroy() {
      offLang();
      ctx._dispose();
      try { instance.destroy?.(); } catch (err) { console.debug(`[viz] "${name}" destroy() threw`, err); }
      root.replaceChildren();
      delete root.dataset.vizState;
    },
  };
}

// Mounts every [data-viz] in scope and registers each with the deck.
export async function mountAll(deck, scope = document, opts = {}) {
  const roots = [...scope.querySelectorAll('[data-viz]')];
  return Promise.all(roots.map(async (root) => {
    const res = await mountViz(root, { mode: deck.mode, ...opts });
    const panel = root.closest('[data-panel]');
    if (res) {
      deck.register(panel, res.instance);
      if (res.name === 'agent-demo' && deck.mode === 'deck') initDemoControls(deck, panel);
    } else if (panel && !root.classList.contains('viz--backdrop')) panel.classList.add('no-viz');
    return res;
  }));
}

/* ------------------------------------------------------------------------
   Motion preference order matches the pre-paint script in tour.html:
   URL override, explicit reader choice, then system preference. Reload on
   change so even diagrams with their own animation loops reinitialise.
   ------------------------------------------------------------------------ */
export function syncMotionToggles() {
  const reduced = isReducedMotion();
  const key = reduced ? 'motion.play' : 'motion.reduce';
  document.querySelectorAll('[data-motion-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(reduced));
    b.setAttribute('data-i18n-attr', `aria-label:${key};title:${key}`);
    b.setAttribute('aria-label', t(key));
    b.setAttribute('title', t(key));
    const txt = b.querySelector('.motion-toggle__text');
    if (txt) { txt.dataset.i18n = key; txt.textContent = t(key); }
  });
}
export function initMotionToggles() {
  syncMotionToggles();
  onLangChange(syncMotionToggles);
  const rm = new URLSearchParams(location.search).get('rm');
  if (rm !== '1' && rm !== '0') {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ({ matches }) => {
      if (matches === isReducedMotion()) return;
      try {
        const choice = localStorage.getItem('motion');
        if (choice === 'full' || choice === 'reduced') return;
      } catch (e) { /* storage blocked: honour the system setting */ }
      location.reload();
    });
  }
  document.querySelectorAll('[data-motion-toggle]').forEach((b) => b.addEventListener('click', () => {
    const next = isReducedMotion() ? 'full' : 'reduced';
    const url = new URL(location.href);
    try {
      localStorage.setItem('motion', next);
      url.searchParams.delete('rm');
    } catch (e) {
      url.searchParams.set('rm', next === 'reduced' ? '1' : '0');
    }
    // Same URL (hash included) would only be a fragment navigation: reload
    if (url.href === location.href) location.reload(); else location.replace(url.href);
  }));
}

/* ------------------------------------------------------------------------
   Foundation panels
   ------------------------------------------------------------------------ */

// #rq: words light up in sequence when the panel is entered (skill B11).
// English splits on spaces; Chinese splits into short words with
// Intl.Segmenter (falls back to characters), punctuation stays attached.
function segmentText(text, lang) {
  const out = [];
  if (lang === 'zh') {
    let parts;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      parts = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map((s) => ({ text: s.segment, word: !!s.isWordLike }));
    } else {
      parts = [...text].map((ch) => ({ text: ch, word: !/[\s\p{P}]/u.test(ch) }));
    }
    parts.forEach((p) => {
      if (/^\s+$/.test(p.text)) { out.push({ text: p.text, word: false }); return; }
      const prev = out[out.length - 1];
      if (!p.word && prev && prev.word) prev.text += p.text;
      else out.push({ text: p.text, word: true });
    });
    return out;
  }
  text.split(/(\s+)/).forEach((p) => { if (p) out.push({ text: p, word: !/^\s+$/.test(p) }); });
  return out;
}

export function taglinePanel(el, { mode, reducedMotion }) {
  let words = [];
  let timers = [];
  let lit = false;
  const animated = mode === 'deck' && !reducedMotion;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  // Wrap every word of every text node, keeping inline markup such as the
  // <em class="accent"> phrase (its words light in the accent colour).
  const wrapText = (node, lang) => {
    const frag = document.createDocumentFragment();
    segmentText(node.nodeValue, lang).forEach((seg) => {
      if (!seg.word) { frag.append(seg.text); return; }
      const span = document.createElement('span');
      span.className = 'tw';
      span.textContent = seg.text;
      frag.append(span);
    });
    node.replaceWith(frag);
  };
  const split = () => {
    const key = el.dataset.i18nHtml || el.dataset.i18n;
    const tpl = document.createElement('template');
    if (el.dataset.i18nHtml) tpl.innerHTML = t(key); else tpl.content.append(t(key));
    const lang = getLang();
    const walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((n) => wrapText(n, lang));
    el.replaceChildren(tpl.content);
    words = [...el.querySelectorAll('.tw')];
  };
  const lightAll = () => { clear(); words.forEach((w) => w.classList.add('is-lit')); lit = true; };
  if (animated) split();
  onLangChange(() => { if (!animated) return; split(); if (lit) lightAll(); });
  return {
    steps: 1,
    enter({ direction, immediate }) {
      if (!animated) return;
      clear();
      words.forEach((w) => w.classList.remove('is-lit'));
      if (immediate || direction < 0) { lightAll(); return; }
      lit = true;
      const per = Math.min(110, 2400 / Math.max(1, words.length));
      words.forEach((w, i) => timers.push(setTimeout(() => w.classList.add('is-lit'), 450 + i * per)));
    },
    goToStep() {},
    leave() { clear(); },
  };
}

// #evaluation: 3 steps, one stage highlighted per step, all three visible.
export function stagesPanel(list, { mode }) {
  const stages = [...list.querySelectorAll('[data-stage]')];
  const render = (i) => {
    list.dataset.active = String(i);
    list.style.setProperty('--progress', String((i + 1) / stages.length));
    stages.forEach((s, k) => {
      s.classList.toggle('is-current', k === i);
      s.classList.toggle('is-reached', k <= i);
    });
  };
  if (mode !== 'deck') return { steps: 1 }; // flow: everything shown, nothing highlighted
  render(0);
  return {
    steps: stages.length,
    enter({ step }) { render(step); },
    goToStep(i) { render(i); },
    leave() {},
  };
}

/* ------------------------------------------------------------------------
   Navigation: mobile menu and current section
   ------------------------------------------------------------------------ */
let menuOpen = false;
let menuEls = null;

function setMenuLabel() {
  if (menuEls) menuEls.toggle.setAttribute('aria-label', t(menuOpen ? 'nav.menuClose' : 'nav.menuOpen'));
}

function openMenu() {
  if (!menuEls || menuOpen) return;
  menuOpen = true;
  const { menu, toggle } = menuEls;
  menu.removeAttribute('inert');
  menu.setAttribute('aria-hidden', 'false');
  menu.classList.add('is-open');
  toggle.setAttribute('aria-expanded', 'true');
  document.querySelector('[data-deck]')?.setAttribute('inert', '');
  document.querySelector('[data-rail]')?.setAttribute('inert', '');
  html.classList.add('menu-open');
  deckRef?.pause();
  setMenuLabel();
  const first = menu.querySelector('a');
  setTimeout(() => { if (menuOpen) first?.focus({ preventScroll: true }); }, 60);
}

export function closeMenu({ returnFocus = false } = {}) {
  if (!menuEls || !menuOpen) return;
  menuOpen = false;
  const { menu, toggle } = menuEls;
  menu.classList.remove('is-open');
  menu.setAttribute('inert', '');
  menu.setAttribute('aria-hidden', 'true');
  toggle.setAttribute('aria-expanded', 'false');
  document.querySelector('[data-deck]')?.removeAttribute('inert');
  document.querySelector('[data-rail]')?.removeAttribute('inert');
  html.classList.remove('menu-open');
  deckRef?.resume();
  setMenuLabel();
  if (returnFocus) toggle.focus();
}

export function initNav() {
  const menu = document.querySelector('[data-menu]');
  const toggle = document.querySelector('[data-menu-toggle]');
  if (menu && toggle) {
    menuEls = { menu, toggle };
    [...menu.querySelectorAll('.mobile-menu__links > li'), menu.querySelector('.mobile-menu__foot')]
      .filter(Boolean)
      .forEach((el, i) => el.style.setProperty('--i', i));
    toggle.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) closeMenu({ returnFocus: true }); });
    window.matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches) closeMenu(); });
    setMenuLabel();
    onLangChange(setMenuLabel);
  }

  // Use the actual panel rather than its nav group (e.g. #measure belongs
  // to Evaluation). Keep a real URL for opening in a new tab or copying.
  const readingLinks = document.querySelectorAll('[data-reading-link]');
  readingLinks.forEach(link => link.addEventListener('click', () => closeMenu()));
  function updateReadingLinks() {
    const url = new URL(location.href);
    url.searchParams.set('mode', 'flow');
    url.searchParams.set('lang', getLang());
    url.hash = deckRef.panel.id;
    readingLinks.forEach(link => { link.href = url.href; });
  }
  onLangChange(updateReadingLinks);
  updateReadingLinks();

  // Current section in the nav follows the deck
  const links = [...document.querySelectorAll('[data-nav-link]')];
  window.addEventListener('deck:change', (e) => {
    updateReadingLinks();
    const panel = document.getElementById(e.detail.panel);
    const group = panel?.dataset.navGroup;
    links.forEach((a) => {
      if (a.dataset.navLink === group) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  });
}

// The case controls move within the diagram only. Leave the focused button
// in the tab order at either end; the diagram announces the new caption.
export function initDemoControls(deck, panel) {
  const controls = panel?.querySelector('[data-demo-controls]');
  if (!controls) return;
  const prev = controls.querySelector('[data-demo-prev]');
  const next = controls.querySelector('[data-demo-next]');
  const status = controls.querySelector('[data-demo-status]');
  function update() {
    if (deck.panel.el !== panel) return;
    const { step, panel: { steps } } = deck;
    prev.setAttribute('aria-disabled', String(step === 0));
    next.setAttribute('aria-disabled', String(step === steps - 1));
    status.textContent = `${step + 1} / ${steps}`;
    controls.hidden = false;
  }
  function move(delta) {
    const target = deck.step + delta;
    if (deck.panel.el === panel && target >= 0 && target < deck.panel.steps) {
      deck.goTo(panel, target, { source: 'control' });
    }
  }
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  window.addEventListener('deck:change', update);
  update();
}

// In page links (#id) go through the deck: panel jump in deck mode, scroll in flow mode
export function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const id = a.getAttribute('href').slice(1);
    if (!id) return;
    if (id === 'main') { // skip link
      e.preventDefault();
      const title = deckRef?.panel?.el.querySelector('[data-panel-title]');
      if (title) { title.setAttribute('tabindex', '-1'); title.focus(); }
      return;
    }
    if (!deckRef || deckRef.indexOf(id) < 0) return;
    e.preventDefault();
    closeMenu();
    const keyboard = e.detail === 0; // activated from the keyboard
    deckRef.goTo(id, 0, { source: keyboard ? 'nav' : 'pointer' });
    if (deckRef.mode === 'flow') history.replaceState(history.state, '', `#${id}`);
  });
}

export function initLangToggles() {
  document.querySelectorAll('[data-lang-toggle]').forEach((btn) => btn.addEventListener('click', () => {
    if (deckRef?.mode !== 'flow') return toggleLang();
    // Translation changes the height of every preceding panel. Keep the
    // same point in the current section under the reader's eyes.
    const el = deckRef.panel.el;
    const y = Math.min(innerHeight * 0.45, 240);
    const rect = el.getBoundingClientRect();
    const fraction = Math.abs(rect.top) < 80 ? 0 : (y - rect.top) / rect.height;
    translateAt(el, fraction);
  }));
  initMotionToggles();
}

/* ------------------------------------------------------------------------
   Hero: the photograph's top edge follows the bottom of the headline. The
   offset is measured from layout (offsetTop ignores the entrance slide) and
   stored on the panel as --hero-h1-bottom; CSS falls back to 46 percent.
   Re-measured on resize, font load, language change and any size change of
   the headline.
   ------------------------------------------------------------------------ */
function initHeroMeasure() {
  const panel = document.getElementById('top');
  const h1 = panel && panel.querySelector('.hero__title');
  if (!h1) return;
  const measure = () => {
    let y = h1.offsetHeight, el = h1;
    while (el && el !== panel) { y += el.offsetTop; el = el.offsetParent; }
    if (el !== panel) return; // panel is not the offset parent chain root
    const v = `${Math.round(y)}px`;
    if (panel.style.getPropertyValue('--hero-h1-bottom') !== v) panel.style.setProperty('--hero-h1-bottom', v);
    // Right of the headline's ink (plus 24px) the photograph may come up to
    // its top edge with only a short fade: --hero-clear-x, in box pixels
    const media = panel.querySelector('.hero__media');
    if (!media) return;
    let right = 0;
    h1.querySelectorAll('.hero__line').forEach((line) => {
      const rg = document.createRange(); rg.selectNodeContents(line);
      [...rg.getClientRects()].forEach((b) => { if (b.width) right = Math.max(right, b.right); });
    });
    const x = `${Math.max(0, Math.round(right + 24 - media.getBoundingClientRect().left))}px`;
    if (media.style.getPropertyValue('--hero-clear-x') !== x) media.style.setProperty('--hero-clear-x', x);
  };
  measure();
  window.addEventListener('resize', measure);
  onLangChange(measure);
  if (document.fonts) { document.fonts.ready.then(measure); document.fonts.addEventListener?.('loadingdone', measure); }
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(h1);
}

/* ------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------ */
function boot() {
  html.classList.remove('no-boot');
  applyTranslations(document);
  const { mode, forced } = decideMode();
  const reducedMotion = isReducedMotion();
  const deck = createDeck({ mode, forcedMode: forced, reducedMotion, t });
  deckRef = deck;
  window.deck = deck;
  onLangChange(() => deck.refreshLabels());

  const tagline = document.querySelector('[data-tagline]');
  if (tagline) deck.register(tagline, taglinePanel(tagline, { mode, reducedMotion }));
  const stages = document.querySelector('[data-stages]');
  if (stages) deck.register(stages, stagesPanel(stages, { mode }));

  // A late frame catches up to real time instead of advancing 33 ms, so a
  // throttled (occluded) window never leaves a panel change half done
  if (window.gsap) window.gsap.ticker.lagSmoothing(0);
  initNav();
  initAnchors();
  initLangToggles();
  initHeroMeasure();
  const initialTarget = mode === 'flow' && deck.indexOf(location.hash) > 0 ? location.hash : '';
  deck.start();
  const mounted = mountAll(deck);
  if (initialTarget) {
    // Native anchor scrolling can run before the diagrams above it have
    // their final height. Do not pull the reader back after user input.
    const input = new AbortController();
    for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown', 'hashchange']) {
      window.addEventListener(event, () => input.abort(), { signal: input.signal, passive: true });
    }
    mounted.then(() => document.fonts?.ready).then(() => {
      if (!input.signal.aborted) deck.goTo(initialTarget, { immediate: true });
      input.abort();
    });
  }
  html.classList.add('booted');
  // Photographs are lazy for the first view; once the page has loaded, fetch
  // and decode the rest so a deck panel never shows a blank frame on entry
  const warm = () => document.querySelectorAll('img.photo').forEach((img) => {
    img.loading = 'eager';
    if (img.decode) img.decode().catch(() => {});
  });
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });
}

if (!html.hasAttribute('data-harness')) boot();
