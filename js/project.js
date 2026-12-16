// Native anchors, document scrolling and details also work without this module.
import { applyTranslations, getLang, t, translateAt } from './i18n.js';

const html = document.documentElement;
const mast = document.querySelector('[data-header]');
const menu = mast.querySelector('[data-menu-toggle]');
const language = mast.querySelector('[data-lang-toggle]');
const links = [...mast.querySelectorAll('.nav-link')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
const mobile = matchMedia('(max-width: 1040px)');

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
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
  // Activating the same fragment twice does not dispatch hashchange.
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    expandTarget(link.hash);
  }
});

let queued = false;
function markSection() {
  queued = false;
  let current = 0;
  const threshold = mast.offsetHeight + 2;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= threshold) current = i;
  });
  mast.classList.toggle('dark', sections[current].classList.contains('dark'));
  links.forEach((link, i) => {
    if (current === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueUpdate() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(markSection);
}

function expandTarget(hash) {
  const target = document.getElementById(hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}

function openFragment() {
  expandTarget(location.hash);
  queueUpdate();
}

// Keep the reader near the same paragraph even when translated blocks reflow.
language.addEventListener('click', () => {
  const edge = mast.offsetHeight;
  // A detail link can land below the header because it has scroll-margin.
  // Use its own summary rather than the preceding resource group in that case.
  const target = document.getElementById(location.hash.slice(1));
  const box = target?.matches('details[open]') && target.querySelector('summary').getBoundingClientRect();
  let anchor;
  if (box && box.bottom > edge && box.top < window.innerHeight) {
    // Some ways of focusing a sticky header first scroll the page up.
    // Return the linked summary to its natural fragment offset in that case.
    if (box.top > edge + 1) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    anchor = target;
  } else {
    anchor = [...document.querySelectorAll('main section, .intro, article, .cycle li, .case-study, .people li, .resource-group, details, dl > div')]
      .filter(el => el.offsetHeight && el.getBoundingClientRect().top <= edge + 2)
      .pop() || sections[0];
  }
  translateAt(anchor);
  syncControls();
  queueUpdate();
});

applyTranslations();
html.classList.replace('no-js', 'js');
syncControls();
openFragment();
window.addEventListener('scroll', queueUpdate, { passive: true });
window.addEventListener('resize', queueUpdate);
window.addEventListener('hashchange', openFragment);
window.addEventListener('pageshow', queueUpdate);
document.fonts.ready.then(queueUpdate);
