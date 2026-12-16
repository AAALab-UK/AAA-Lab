// Dev only: contrast audit of rendered text in the tour (index.html) in deck mode.
// Usage: await import('./dev/contrast.js').then(m => m.contrast({ steps: 'all' }))
// For every leaf text element in each panel (at each step, or the first and
// last), blends its colour through the opacity of every ancestor onto the
// first opaque background up the tree (black if none), and reports elements
// under 4.5:1. Photographs under text are not considered (see hero-probe).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parse = (c) => {
  const srgb = c.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
  if (srgb) return { r: srgb[1] * 255, g: srgb[2] * 255, b: srgb[3] * 255, a: srgb[4] === undefined ? 1 : +srgb[4] };
  const m = c.match(/[\d.]+/g); if (!m) return null;
  const [r, g, b, a = 1] = m.map(Number); return { r, g, b, a: m.length > 3 ? a : 1 };
};
const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (fg, bg, a) => ({ r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) });
function bgOf(el) {
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
    const c = parse(getComputedStyle(e).backgroundColor);
    if (c && c.a > 0.9) return c;
  }
  return { r: 0, g: 0, b: 0 };
}
function measure(panel, out, tag) {
  panel.querySelectorAll('*').forEach((el) => {
    if (el.closest('.sr-only, svg defs, [aria-hidden="true"] .sr-only')) return;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    let op = 1;
    for (let e = el; e && e !== panel.parentElement; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    if (op < 0.05) return; // not shown (entering or hidden)
    // Gradient text (background-clip: text) is checked by its stops instead
    if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text' || el.closest('.hero__title')) return;
    const isSvg = el instanceof SVGElement;
    let c = parse(isSvg && cs.fill && cs.fill.startsWith('rgb') ? cs.fill : (cs.webkitTextFillColor && cs.webkitTextFillColor.startsWith('rgb') && parse(cs.webkitTextFillColor).a > 0 ? cs.webkitTextFillColor : cs.color));
    if (!c) return;
    if (isSvg) op *= parseFloat(cs.fillOpacity || 1);
    const bg = bgOf(el);
    const eff = mix(c, bg, c.a * op);
    const cr = ratio(eff, bg);
    if (cr < 4.5) out.push(`${tag} ${(el.className.baseVal ?? el.className).toString().split(' ').filter(Boolean).slice(0, 2).join('.') || el.tagName} "${el.textContent.trim().slice(0, 28)}" ${cr.toFixed(2)} (op ${op.toFixed(2)})`);
  });
}
export async function contrast({ steps = 'ends' } = {}) {
  const out = [];
  // Settled colours: a hidden pane does not advance CSS transitions
  const freeze = document.createElement('style');
  freeze.textContent = '*, *::before, *::after { transition: none !important; }';
  document.head.append(freeze);
  for (const p of document.querySelectorAll('[data-panel]')) {
    window.deck.goTo(p.id, { immediate: true });
    await sleep(200);
    const n = (window.deck.panels.find((q) => q.el === p) || {}).steps || 1;
    const list = steps === 'all' ? [...Array(n).keys()] : [...new Set([0, n - 1])];
    for (const s of list) {
      window.deck.goTo(p.id, s, { immediate: true });
      await sleep(250);
      measure(p, out, `${p.id}#${s}`);
    }
  }
  freeze.remove();
  return out.length ? out.join('\n') : 'all text >= 4.5:1';
}
