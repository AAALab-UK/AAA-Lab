// project.js: boot for the lab overview (overview.html).
//
// Desktop sized windows get the tour's paged deck (js/deck.js): one panel
// per screen, the rail on the right, the hash following the current panel.
// Small screens, ?mode=flow and a failed boot get the scrolling page. Native
// anchors, document scrolling and details also work without this module.
import { applyTranslations, getLang, onLangChange, t, toggleLang, translateAt } from './i18n.js';
import { createDeck, decideMode } from './deck.js';

const html = document.documentElement;
const mast = document.querySelector('[data-header]');
const menu = mast.querySelector('[data-menu-toggle]');
const language = mast.querySelector('[data-lang-toggle]');
const links = [...mast.querySelectorAll('.nav-link')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
const mobile = matchMedia('(max-width: 1023.98px)');
const { mode, forced } = decideMode();
const reducedMotion = html.classList.contains('reduced-motion');
let deck = null; // set in deck mode only

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', t(open ? 'home.nav.close' : 'home.nav.open'));
}

function syncControls() {
  language.lang = getLang() === 'en' ? 'zh-Hans' : 'en';
  setMenu(false);
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
mobile.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
mast.addEventListener('focusout', event => {
  if (!mast.contains(event.relatedTarget)) setMenu(false);
});

function markLink(current) {
  links.forEach((link, i) => {
    if (current === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

/* ------------------------------------------------------------------------
   Link targets
   ------------------------------------------------------------------------ */
function fragment(hash) {
  try { return document.getElementById(decodeURIComponent(hash.slice(1))); } catch { return null; }
}

// The disclosure a link target stands for: the target itself, the one that
// is the main content of the target's panel (#evaluation-plan,
// #decision-example), or the one the target's panel depends on
// (#evaluation-groups shows while the evaluation plan is open).
function disclosureOf(target) {
  if (!target) return null;
  if (target.matches('details')) return target;
  const inside = target.closest('details');
  if (inside) return inside;
  const owner = target.closest('[data-needs]');
  if (owner) return document.getElementById(owner.dataset.needs)?.querySelector('details[data-own-panel]');
  return target.matches('[data-panel]') ? target.querySelector('details[data-own-panel]') : null;
}

function expandTarget(hash) {
  const target = fragment(hash);
  const disclosure = disclosureOf(target);
  if (!disclosure || disclosure.open) return;
  disclosure.open = true;
  // On the scrolling page a block that depends on the disclosure exists
  // only now: go to it.
  if (!deck && !disclosure.contains(target) && !target.contains(disclosure)) {
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  if (!deck) {
    // Activating the same fragment twice does not dispatch hashchange.
    expandTarget(link.hash);
    return;
  }
  // Deck: an in-page link opens the panel that holds its target
  const id = link.getAttribute('href').slice(1);
  if (id === 'main') { // skip link
    event.preventDefault();
    const title = deck.panel.el.querySelector('[data-panel-title]');
    if (title) {
      if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    }
    return;
  }
  if (!id || deck.indexOf(id) < 0) return;
  event.preventDefault();
  expandTarget(link.hash);
  deck.goTo(id, 0, { source: event.detail === 0 ? 'nav' : 'pointer' }); // detail 0: activated from the keyboard
});

/* ------------------------------------------------------------------------
   Deck mode
   ------------------------------------------------------------------------ */

// One pattern for every disclosure in the deck: it keeps the room its open
// content needs, so opening or closing it moves nothing and cannot push
// content off the screen. The open height is measured, not guessed; the
// three theme disclosures share the tallest so their rows stay aligned.
function reserveDisclosures() {
  const all = [...document.querySelectorAll('details[data-reserve]')];
  const tallest = new Map();
  for (const item of all) item.style.minHeight = '';
  for (const item of all) {
    const was = item.open;
    item.open = true;
    const height = Math.ceil(item.getBoundingClientRect().height);
    item.open = was;
    const key = item.dataset.reserve || item;
    tallest.set(key, Math.max(tallest.get(key) || 0, height));
  }
  for (const item of all) item.style.minHeight = tallest.get(item.dataset.reserve || item) + 'px';
}

/* Photographs in the deck: every panel lies inside the window, so the
   browser's own lazy loading would fetch all of them with the page.
   project.css holds a lazy photograph back until its frame is armed: the
   current panel's at once, the others one at a time after the page has
   loaded, nearest panels first, so each is ready before the reader arrives. */
function armPhoto(frame) {
  if (!frame || frame.classList.contains('is-armed')) return null;
  frame.classList.add('is-armed');
  const image = frame.querySelector('img');
  if (image) image.loading = 'eager';
  return image;
}
function armCurrentPhoto() {
  document.querySelectorAll('[data-panel].is-active .photo-frame').forEach(armPhoto);
}
function releasePhotos() {
  const panels = [...document.querySelectorAll('[data-panel]')];
  const distance = frame => Math.abs(panels.indexOf(frame.closest('[data-panel]')) - deck.index);
  const next = () => {
    const waiting = [...document.querySelectorAll('.photo-frame:not(.is-armed)')].sort((a, b) => distance(a) - distance(b));
    if (!waiting.length) return;
    const image = armPhoto(waiting[0]);
    if (!image || image.complete) { next(); return; }
    image.addEventListener('load', next, { once: true });
    image.addEventListener('error', next, { once: true });
  };
  next();
}

function bootDeck() {
  deck = createDeck({ mode: 'deck', forcedMode: forced, reducedMotion, t });
  window.deck = deck;
  // A late frame catches up to real time instead of advancing 33 ms, so a
  // throttled (occluded) window never leaves a panel change half done
  if (window.gsap) window.gsap.ticker.lagSmoothing(0);
  // A disclosure that is its panel's main content arrives open
  document.querySelectorAll('details[data-own-panel]').forEach(item => { item.open = true; });

  // The header's section pill follows the current panel
  window.addEventListener('deck:change', event => {
    const group = document.getElementById(event.detail.panel)?.dataset.navGroup;
    markLink(links.findIndex(link => link.hash === '#' + group));
    armCurrentPhoto();
  });
  onLangChange(() => {
    deck.refreshLabels();
    reserveDisclosures();
    document.fonts.ready.then(reserveDisclosures); // the other language may bring its fonts late
  });
  // deck.start() replaces the hash with the id of the panel it opens
  const target = location.hash;
  deck.start();
  expandTarget(target);
  armCurrentPhoto();
  if (document.readyState === 'complete') releasePhotos();
  else window.addEventListener('load', releasePhotos, { once: true });
  window.addEventListener('hashchange', event => {
    const hash = new URL(event.newURL).hash;
    expandTarget(hash);
    // #top and #main hold every panel: they mean the first one
    const target = fragment(hash);
    if (target && deck.indexOf(target) < 0 && target.querySelector('[data-panel]')) deck.goTo(0, 0, { source: 'nav' });
  });

  reserveDisclosures();
  let timer = 0;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(reserveDisclosures, 150); });
  document.fonts.ready.then(reserveDisclosures);

  language.addEventListener('click', () => {
    toggleLang();
    syncControls();
  });
}

/* ------------------------------------------------------------------------
   Scrolling page
   ------------------------------------------------------------------------ */
let queued = false;
function markSection() {
  queued = false;
  let current = 0;
  const threshold = mast.offsetHeight + 2;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= threshold) current = i;
  });
  markLink(current);
}
function queueUpdate() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(markSection);
}

function openFragment() {
  expandTarget(location.hash);
  queueUpdate();
}

// Keep the reader near the same paragraph even when translated blocks reflow.
function translateInPlace() {
  const edge = mast.offsetHeight;
  // A link to an open disclosure: keep its target (the disclosure, or the
  // panel that holds it) at its fragment offset rather than whatever block
  // happens to sit under the header.
  const target = fragment(location.hash);
  const disclosure = target && !target.matches('[data-needs]') && disclosureOf(target);
  const box = disclosure?.open && target.getBoundingClientRect();
  let anchor;
  if (box && box.bottom > edge && box.top < window.innerHeight) {
    // Some ways of focusing a sticky header first scroll the page up.
    // Return the linked panel to its natural fragment offset in that case.
    if (target.getBoundingClientRect().top > edge + 1) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    anchor = target;
  } else {
    anchor = [...document.querySelectorAll('[data-panel], .intro, .cycle li, .people li, .resource-group, details, dl > div')]
      .filter(el => el.offsetHeight && el.getBoundingClientRect().top <= edge + 2)
      .pop() || sections[0];
  }
  translateAt(anchor);
  syncControls();
  queueUpdate();
}

// Entrance reveals for blocks below the fold: the same [data-enter] blocks
// the deck raises. Motion is on unless the reader turned it off
// (html.reduced-motion, set before first paint from ?rm=1 or the tour's saved
// choice); the OS setting is not consulted. Only blocks that are still below
// the viewport when this runs are hidden, so a failed or blocked script
// leaves every block visible. Link targets are the panels themselves, which
// never move, so fragment navigation always lands on the right line.
function setUpReveals() {
  if (reducedMotion || !('IntersectionObserver' in window)) return;
  const fold = window.innerHeight;
  const blocks = [...document.querySelectorAll('[data-enter]')]
    .filter(el => el.getBoundingClientRect().top > fold);
  if (!blocks.length) return;
  const show = (el, instant) => {
    watcher.unobserve(el);
    if (instant) return el.removeAttribute('data-reveal');
    el.classList.add('is-in');
    // Drop the hook once the block has settled so it carries no transform.
    setTimeout(() => {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-in');
      el.style.removeProperty('--reveal-i');
    }, 1400);
  };
  const watcher = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.style.setProperty('--reveal-i', Math.min(order++, 5));
        show(el, false);
      } else if (entry.boundingClientRect.bottom < 0) {
        // The reader jumped past it (a fragment link): show it without a move.
        show(el, true);
      }
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of blocks) {
    el.setAttribute('data-reveal', 'rise');
    watcher.observe(el);
  }
  html.classList.add('reveal-on');
}

function bootFlow() {
  html.classList.add('is-flow');
  html.classList.remove('is-deck');
  try { setUpReveals(); } catch (error) { html.classList.remove('reveal-on'); console.debug('[reveal] disabled', error); }
  openFragment();
  language.addEventListener('click', translateInPlace);
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('hashchange', openFragment);
  window.addEventListener('pageshow', queueUpdate);
  document.fonts.ready.then(queueUpdate);
  // Entering deck size needs the deck: reload once the size settles
  // (js/deck.js does the same when a deck leaves it)
  if (!forced) {
    let timer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (decideMode().mode !== mode) location.reload(); }, 400);
    });
  }
}

/* ------------------------------------------------------------------------
   Boot
   ------------------------------------------------------------------------ */
applyTranslations();
html.classList.replace('no-js', 'js');
syncControls();
if (mode === 'deck') bootDeck(); else bootFlow();
html.classList.add('booted');
