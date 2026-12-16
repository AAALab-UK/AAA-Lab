// Dev only: synthetic touch checks in a touch-capable browser on ./?mode=deck.
// Usage: await import('./dev/touch-test.js').then(m => m.run())
// Chrome's Observer listens to pointer events (pointerType "touch"), so the
// gestures are synthetic PointerEvents. A synthetic tap never produces a
// native click, which is exactly the "click swallowed" case allowClicks is for;
// the "native click too" case dispatches a click right after the release, as a
// browser would, to check nothing fires twice.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pid = 10;
// Observer listens to touch events where the browser has them (a touch
// device, or touch emulation), else to pointer events of type "touch"; but it
// only binds at all on a touch capable browser (maxTouchPoints or ontouchstart).
const TOUCH = 'ontouchstart' in document.documentElement;
const MAP = { pointerdown: 'touchstart', pointermove: 'touchmove', pointerup: 'touchend' };
function ptr(type, el, x, y) {
  if (TOUCH) {
    const t = new Touch({ identifier: pid, target: el, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y });
    const live = type === 'pointerup' ? [] : [t];
    el.dispatchEvent(new TouchEvent(MAP[type], { bubbles: true, cancelable: true, composed: true, touches: live, targetTouches: live, changedTouches: [t] }));
    return;
  }
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', isPrimary: true, pointerId: pid, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
}
const visible = (sel) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
async function tap(el, { move = 0, nativeClick = false } = {}) {
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  pid++;
  ptr('pointerdown', el, x, y);
  await sleep(40);
  if (move) { ptr('pointermove', el, x + move, y + move); await sleep(20); }
  ptr('pointerup', el, x + move, y + move);
  if (nativeClick) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  await sleep(500); // Observer re-dispatches after 80 ms
}
async function swipe(dy) {
  const el = document.querySelector('.panel.is-active .panel__inner') || document.body;
  const x = innerWidth / 2, y = innerHeight / 2;
  pid++;
  ptr('pointerdown', el, x, y);
  for (let k = 1; k <= 6; k++) { await sleep(16); ptr('pointermove', el, x, y + (dy * k) / 6); }
  ptr('pointerup', el, x, y + dy);
  await sleep(1400); // the deck lock
}
export async function run() {
  const raf = window.requestAnimationFrame;
  const lang = localStorage.getItem('lang');
  const clicks = new Map();
  const counter = (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    clicks.set(a, (clicks.get(a) || 0) + 1);
    if (a.matches('[data-cross-page]')) e.preventDefault();
  };
  document.addEventListener('click', counter, true);
  try {
    return await gestures(clicks);
  } finally {
    document.removeEventListener('click', counter, true);
    window.requestAnimationFrame = raf;
    window.gsap.ticker.sleep(); window.gsap.ticker.wake();
    if (lang === null) localStorage.removeItem('lang');
    else localStorage.setItem('lang', lang);
  }
}
async function gestures(counts) {
  // GSAP (and Observer's delayed click) needs frames; a hidden pane has none
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
  window.gsap.ticker.sleep(); window.gsap.ticker.wake();
  const res = { touchEvents: TOUCH, maxTouchPoints: navigator.maxTouchPoints, observerBound: window.Observer.getAll().some((o) => o.vars.type === 'touch' && o.isEnabled) };
  // Swipes: finger up = forward one step/panel, finger down = back
  window.deck.goTo('question', { immediate: true }); await sleep(300);
  const pos = () => `${window.deck.panels[window.deck.index].el.id}#${window.deck.panels[window.deck.index].el.dataset.step}`;
  res.swipeStart = pos();
  await swipe(-160); res.afterSwipeUp = pos();
  await swipe(160); res.afterSwipeDown = pos();
  // Count both native and re-dispatched click events on each target.
  const cases = [];
  const run1 = async (label, el, opts) => {
    if (!el) { cases.push(`${label}: element not found`); return; }
    counts.set(el, 0);
    await tap(el, opts);
    cases.push(`${label}: ${counts.get(el)} click(s)`);
  };
  window.deck.goTo('top', { immediate: true }); await sleep(300);
  const nav = visible('.nav__link[href^="#"]') || [...document.querySelectorAll('.rail__tick')].filter((e) => e.getClientRects().length)[2];
  res.navTarget = nav && (nav.className + ' ' + (nav.getAttribute('href') || ''));
  await run1('nav link, tap, no native click', nav);
  res.navWent = pos();
  window.deck.goTo('top', { immediate: true }); await sleep(1300);
  await run1('nav link, tap + native click', nav, { nativeClick: true });
  window.deck.goTo('top', { immediate: true }); await sleep(1300);
  await run1('nav link, tap with 2px move', nav, { move: 2 });
  window.deck.goTo('top', { immediate: true }); await sleep(1300);
  await run1('nav link, tap with 10px move', nav, { move: 10 });
  window.deck.goTo('top', { immediate: true }); await sleep(1300);
  const lang = visible('[data-lang-toggle]');
  const before = document.documentElement.lang;
  await run1('language toggle, tap, no native click', lang);
  res.langChanged = `${before} -> ${document.documentElement.lang}`;
  await run1('language toggle, tap + native click', lang, { nativeClick: true });
  res.langAfterSecond = document.documentElement.lang;
  const start = document.querySelector('#top .hero__actions a[href="#question"]');
  await run1('start tour, tap, no native click', start);
  res.startWent = pos();
  window.deck.goTo('top', { immediate: true }); await sleep(1300);
  await run1('start tour, tap + native click', start, { nativeClick: true });
  res.cases = cases;
  // The duplicate guard, with stand-in events (a real native click is
  // isTrusted, which a script cannot produce). eventPhase 0 = dispatch done,
  // 2 = still dispatching (a handler is running).
  const d = window.deck.dropDuplicateClick, press = window.deck.notePress;
  if (d && press && lang && start) {
    const btn = lang, child = lang.firstElementChild || lang, other = start;
    const container = lang.parentElement;
    const touch = () => press({ type: 'pointerdown', pointerType: 'touch' });
    const mouse = () => press({ type: 'pointerdown', pointerType: 'mouse' });
    const native = (target, extra = {}) => ({ isTrusted: true, target, detail: 1, pointerType: 'touch', eventPhase: 0, ...extra });
    const synth = (target) => ({ isTrusted: false, target });
    const rows = [];
    const check = (label, got, want) => rows.push(`${label}: ${got ? 'dropped' : 'passed'} ${got === want ? 'OK' : 'WRONG'}`);
    // (1) desktop mouse: a real click on a container whose handler clicks a child
    mouse();
    let outer = native(container, { pointerType: 'mouse', eventPhase: 2 });
    check('mouse click, handler clicks a child (in dispatch)', (d(outer), d(synth(child))), false);
    outer.eventPhase = 0;
    check('mouse click, child clicked after dispatch', d(synth(child)), false);
    // (1b) the same with a touch tap: nested click inside the tap's own dispatch
    touch();
    outer = native(container, { eventPhase: 2 });
    check('tap on container, handler clicks a child (in dispatch)', (d(outer), d(synth(child))), false);
    // (2) clean tap, then a second tap with slight movement (re-dispatch only)
    touch(); d(native(btn));
    touch();
    check('second tap within 1.5 s, re-dispatch only', d(synth(btn)), false);
    // the original double toggle: native click (handler ~500 ms), then the copy
    touch(); d(native(btn));
    check('tap + long native click, then re-dispatch', d(synth(btn)), true);
    check('a second re-dispatch after one drop', d(synth(btn)), false);
    touch(); d(native(btn));
    check('re-dispatch on a child of the toggle', d(synth(child)), true);
    touch(); d(native(btn));
    check('synthetic click on another control', d(synth(other)), false);
    // keyboard Enter or Space (detail 0), then a programmatic click
    touch(); d(native(btn, { detail: 0, pointerType: '' }));
    check('keyboard activation, then programmatic click', d(synth(btn)), false);
    press({ type: 'keydown' }); d(native(btn, { detail: 0, pointerType: '' }));
    check('keyboard only, then programmatic click', d(synth(btn)), false);
    touch(); d(native(btn, { eventPhase: 0 }));
    res.guard = rows;
    press({ type: 'pointerdown', pointerType: 'mouse' }); // leave the guard disarmed
  }
  return res;
}
