// i18n: t(), getLang(), setLang(), onLangChange(), applyTranslations()
//
// Markup conventions
//   data-i18n="key"                     replaces the element's text content
//   data-i18n-html="key"                replaces innerHTML (only for trusted strings in js/strings/*)
//   data-i18n-attr="aria-label:key;title:key2"   sets attributes
//
// Language resolution: ?lang=en|zh  >  localStorage("lang")  >  "en".
// Choosing a language persists it and keeps ?lang in the address bar in step
// if it is already there.

import tourEn from './strings/en.js';
import tourZh from './strings/zh.js';
import homeEn from './strings/home-en.js';
import homeZh from './strings/home-zh.js';

const DICTS = { en: { ...tourEn, ...homeEn }, zh: { ...tourZh, ...homeZh } };
const HTML_LANG = { en: 'en', zh: 'zh-Hans' };
const STORAGE_KEY = 'lang';
const listeners = new Set();

function readInitialLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'zh') return q;
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (s === 'en' || s === 'zh') return s;
  } catch (e) { /* storage blocked */ }
  return 'en';
}

let current = readInitialLang();

export function getLang() { return current; }

export function t(key, lang = current) {
  const dict = DICTS[lang] || DICTS.en;
  if (key in dict) return dict[key];
  if (key in DICTS.en) return DICTS.en[key];
  console.debug(`[i18n] missing key: ${key}`);
  return key;
}

// Preserve the original target's explicit mode/rm (especially the reading link).
// Same-page fragments stay literal so that the tour's controller can handle them.
const targets = new WeakMap();
function updatePageLinks(root) {
  root.querySelectorAll('a[data-cross-page]').forEach((link) => {
    if (!targets.has(link)) targets.set(link, link.getAttribute('href'));
    const destination = new URL(targets.get(link), document.baseURI);
    const params = new URLSearchParams(location.search);
    for (const [key, value] of destination.searchParams) params.set(key, value);
    params.set('lang', current);
    destination.search = params;
    link.href = destination.href;
  });
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = t(el.dataset.i18n);
    if (el.textContent !== v) el.textContent = v;
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s && s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });

  if (root === document) {
    const html = document.documentElement;
    html.lang = HTML_LANG[current];
    const isProject = document.body.dataset.page === 'project';
    const meta = (key) => t((isProject ? 'home.meta.' : 'meta.') + key);
    document.title = meta('title');
    updatePageLinks(document);
    // Head metadata follows the language (crawlers that run JS see the
    // Chinese title, description and locale on ?lang=zh)
    const setMeta = (sel, val) => { const m = document.querySelector(sel); if (m && val) m.setAttribute('content', val); };
    setMeta('meta[name="description"]', meta('description'));
    setMeta('meta[property="og:description"]', meta('description'));
    setMeta('meta[name="twitter:description"]', meta('description'));
    setMeta('meta[property="og:title"]', meta('ogTitle'));
    setMeta('meta[name="twitter:title"]', meta('ogTitle'));
    setMeta('meta[property="og:image:alt"]', meta('ogImageAlt'));
    setMeta('meta[name="twitter:image:alt"]', meta('ogImageAlt'));
    const alternate = document.querySelector(`link[hreflang="${HTML_LANG[current]}"]`);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical && alternate) {
      canonical.href = alternate.href;
      setMeta('meta[property="og:url"]', alternate.href);
    }
    setMeta('meta[property="og:locale"]', current === 'zh' ? 'zh_CN' : 'en_GB');
    setMeta('meta[property="og:locale:alternate"]', current === 'zh' ? 'en_GB' : 'zh_CN');
    document.querySelectorAll('[data-lang-opt]').forEach((el) => {
      const on = el.dataset.langOpt === current;
      el.classList.toggle('is-active', on);
    });
    html.classList.remove('i18n-pending');
  }
}

export function setLang(lang, { persist = true } = {}) {
  if (lang !== 'en' && lang !== 'zh') return;
  const changed = lang !== current;
  current = lang;
  if (persist) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage blocked */ }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', lang);
      history.replaceState(history.state, '', url);
    }
  }
  applyTranslations(document);
  if (changed) listeners.forEach((fn) => { try { fn(lang); } catch (e) { console.debug('[i18n] listener failed', e); } });
}

export function toggleLang() { setLang(current === 'en' ? 'zh' : 'en'); }

// The translated page may lay out twice, first with fallback fonts and then
// with Newsreader or Noto Serif SC. Keep the same point in the reading block.
export function translateAt(element, fraction = 0) {
  const position = () => {
    const rect = element.getBoundingClientRect();
    return rect.top + rect.height * fraction;
  };
  const before = position();
  const restore = () => window.scrollBy({ top: position() - before, behavior: 'instant' });
  toggleLang();
  restore();
  const start = window.scrollY;
  requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - start) > 2) return;
    restore();
    const settled = window.scrollY;
    document.fonts.ready.then(() => {
      if (Math.abs(window.scrollY - settled) < 2) restore();
    });
  });
}

// fn(lang) runs after every language change. Returns an unsubscribe function.
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
