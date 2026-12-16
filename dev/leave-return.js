// Dev only: on the tour (index.html) in deck mode, check that a return to the hero keeps its measured
// layout (inline custom properties on #top survive panel transitions).
// Usage: await import('./dev/leave-return.js').then(m => m.run())
// Shims requestAnimationFrame with a timer so GSAP runs in a hidden pane.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function run() {
  const raf = window.requestAnimationFrame;
  try {
    return await checkReturn();
  } finally {
    window.requestAnimationFrame = raf;
    window.gsap.ticker.sleep(); window.gsap.ticker.wake();
  }
}
async function checkReturn() {
  window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
  window.gsap.ticker.sleep(); window.gsap.ticker.wake();
  const top = document.getElementById('top');
  const read = () => `${top.style.getPropertyValue('--hero-h1-bottom') || '(empty)'} / ${Math.round(top.querySelector('.hero__media').getBoundingClientRect().top)}`;
  const othersHidden = (activeId) => [...document.querySelectorAll('[data-panel]')].filter((p) => p.id !== activeId)
    .every((p) => getComputedStyle(p).visibility === 'hidden' && getComputedStyle(p).opacity === '0');
  const res = {};
  window.deck.goTo('top', { immediate: true }); await sleep(400);
  res.before = read();
  window.deck.goTo('question'); await sleep(1800);
  res.topHiddenWhileAway = getComputedStyle(top).visibility === 'hidden' && getComputedStyle(top).opacity === '0';
  res.topInlineWhileAway = top.getAttribute('style');
  res.othersHiddenOnQuestion = othersHidden('question');
  window.deck.goTo('top'); await sleep(1800);
  res.afterAnimated = read();
  window.deck.goTo('references', { immediate: true }); await sleep(250);
  window.deck.goTo('top', { immediate: true }); await sleep(250);
  res.afterImmediate = read();
  location.hash = '#references'; await sleep(1800);
  res.hashReachedReferences = document.getElementById('references').classList.contains('is-active');
  location.hash = '#top'; await sleep(1800);
  res.afterHash = read();
  res.othersHiddenOnTop = othersHidden('top');
  res.same = res.before === res.afterAnimated && res.before === res.afterImmediate && res.before === res.afterHash;
  return res;
}
