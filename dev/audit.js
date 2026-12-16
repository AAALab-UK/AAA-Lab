// Dev only: fit audit for the deck. Load in the console on the tour (index.html):
//   await import('./dev/audit.js').then(m => m.both())
// Reports, per panel, the vertical extent of the text content, the title size
// and line count, and the mount size (it removes .no-viz so missing modules
// still report the box their mount would get).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const finish = () => {
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* ignore */ } });
  if (window.gsap) window.gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.progress(1));
};
export async function audit({ withViz = true } = {}) {
  const out = [];
  const photos = [];
  if (withViz) document.querySelectorAll('.panel.no-viz').forEach((p) => p.classList.remove('no-viz'));
  for (const p of document.querySelectorAll('[data-panel]')) {
    window.deck.goTo(p.id, { immediate: true });
    await sleep(150); finish(); await sleep(60);
    const H = innerHeight;
    let maxB = 0, minT = 1e9;
    p.querySelectorAll('.panel__inner *').forEach((el) => {
      if (el.closest('.viz')) return;
      const r = el.getBoundingClientRect();
      if (!r.height || getComputedStyle(el).visibility === 'hidden') return;
      maxB = Math.max(maxB, r.bottom); minT = Math.min(minT, r.top);
    });
    const h = p.querySelector('[data-panel-title]');
    const cs = getComputedStyle(h);
    const fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || fs * 1.2;
    const lines = Math.round(h.getBoundingClientRect().height / lh);
    const m = p.querySelector('.panel__media .viz');
    const mr = m && m.getBoundingClientRect();
    const scroll = ['auto', 'scroll'].includes(getComputedStyle(p).overflowY)
      ? Math.max(0, p.scrollHeight - p.clientHeight) : 0;
    const over = maxB > H + scroll - 8 || minT < 56;
    // Any intersection between a photograph and a text box is a failure
    // (faded mask regions are not exempt)
    const hits = [];
    const designed = []; // brief 4b: text on the photo's own black area (hero, rq), reported, not hidden
    const textEls = [...p.querySelectorAll('h1,h2,h3,p,li,dt,dd,a,button,span')].filter((el) => !el.closest('.photo-frame') && !el.closest('.viz') && el.textContent.trim() && getComputedStyle(el).visibility !== 'hidden');
    p.querySelectorAll('.photo-frame').forEach((ph) => {
      if (!ph.querySelector('img')) return;
      const a = ph.getBoundingClientRect();
      textEls.forEach((el) => {
        if ([...el.children].some((c) => textEls.includes(c))) return; // leaf text boxes only
        const b = el.getBoundingClientRect();
        if (!b.width || !b.height) return;
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) (ph.dataset.photoOverlay === 'by-design' ? designed : hits).push(`${(el.className || el.tagName).toString().split(' ')[0]}@${Math.round(b.top)}-${Math.round(b.bottom)}`);
      });
      photos.push(`${p.id} photo ${Math.round(a.left)},${Math.round(a.top)} ${Math.round(a.width)}x${Math.round(a.height)}`);
    });
    out.push(`${p.id}: ${Math.round(minT)}-${Math.round(maxB)}/${H}${scroll ? ` scroll +${scroll}px` : ''}${over ? ' OVER' : ''} title ${fs}px x${lines}${mr ? ` mount ${Math.round(mr.width)}x${Math.round(mr.height)}` : ''}${hits.length ? ` PHOTO-TEXT FAIL [${hits.join(', ')}]` : ''}${designed.length ? ` photo-under-text by design: ${designed.length} boxes` : ''}`);
  }
  return out.join('\n') + '\n' + photos.join('\n');
}
export async function both() {
  const { setLang, getLang } = await import('../js/i18n.js');
  const original = getLang(), { index, step } = window.deck;
  const reports = [];
  try {
    for (const lang of ['en', 'zh']) {
      if (getLang() !== lang) setLang(lang, { persist: false });
      await document.fonts.ready; await sleep(400);
      reports.push(`${lang.toUpperCase()} ${innerWidth}x${innerHeight}\n${await audit()}`);
    }
    return reports.join('\n');
  } finally {
    if (getLang() !== original) setLang(original, { persist: false });
    window.deck.goTo(index, step, { immediate: true });
  }
}
