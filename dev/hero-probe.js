// Dev only: measures the hero composition on the tour (index.html#top).
// Usage in the console: await import('./dev/hero-probe.js').then(m => m.probe())
// The photograph is sampled from a canvas copy of the image, mapped through
// object-fit: cover and the computed object-position, and multiplied by the
// box's mask, as in css/base.css: left fade over 14 percent of the box
// width, intersected with the union of (a) the long top fade, clear over
// --hero-overlap + 24px and full 12 percent of the box height later, and
// (b) right of --hero-clear-x (headline ink + 24px), a 48px top fade.
// Keep these in step with the CSS. Reports:
//   box        the photo box (left, top, width x height)
//   area       box area inside the viewport as a percent of the viewport,
//              and the percent where the mask is at least half strength
//   h1Lines    number of rendered headline lines
//   clearance  smallest distance from any text box (headline lines, eyebrow,
//              sub, CTA, byline, scroll cue, nav) to a visible photo pixel
//              brighter than the threshold; negative means a lit pixel is
//              under the text box
//   gripper    whether the gripper (image fractions x 0.76 to 0.985, y 0.03
//              to 0.56) is inside the crop, and the share of it at half
//              strength or more
//   labels     hero-field waypoint labels overlapping text boxes, and the gap
export const GRIPPER = { x0: 0.76, x1: 0.985, y0: 0.03, y1: 0.56 };
export async function probe(threshold = 0.25) {
  const panel = document.getElementById('top');
  const media = panel.querySelector('.hero__media');
  const img = media.querySelector('img');
  if (!img) return { error: 'no image' };
  if (!img.complete || !img.naturalWidth) return { error: 'image not loaded' };
  const VW = innerWidth, VH = innerHeight;
  const box = img.getBoundingClientRect();
  const mbox = media.getBoundingClientRect();
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const scale = Math.max(box.width / nw, box.height / nh); // cover
  const dw = nw * scale, dh = nh * scale;
  const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const ox = box.left + (box.width - dw) * pos[0];
  const oy = box.top + (box.height - dh) * pos[1];
  const W = 800, H = Math.round(W * nh / nw);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const overlap = parseFloat(getComputedStyle(media).getPropertyValue('--hero-overlap')) || 0;
  const desktop = VW >= 768;
  const clearX = parseFloat(media.style.getPropertyValue('--hero-clear-x'));
  const ramp = (v, a, b) => (v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a));
  const alpha = (x, y) => {
    if (!desktop) return 1;
    const bx = x - mbox.left, by = y - mbox.top;
    const A = ramp(bx, 0, mbox.width * 0.14);
    const B = ramp(by, overlap + 24, overlap + 24 + mbox.height * 0.12);
    const C = ramp(by, 0, 48);
    const D = Number.isFinite(clearX) ? ramp(bx, clearX, clearX + 64) : 0;
    const cd = C * D;
    return A * (B + cd * (1 - B));
  };
  const lumAt = (x, y) => {
    const u = Math.floor((x - ox) / dw * W), v = Math.floor((y - oy) / dh * H);
    if (u < 0 || v < 0 || u >= W || v >= H) return 0;
    const i = (v * W + u) * 4;
    return (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  };
  // Visible lit pixels on a 4px grid
  const lit = [];
  let visArea = 0, halfArea = 0;
  const STEP = 4;
  const x0 = Math.max(0, mbox.left), x1 = Math.min(VW, mbox.right), y0 = Math.max(0, mbox.top), y1 = Math.min(VH, mbox.bottom);
  for (let x = x0; x < x1; x += STEP) {
    for (let y = y0; y < y1; y += STEP) {
      const a = alpha(x, y);
      visArea += STEP * STEP; if (a >= 0.5) halfArea += STEP * STEP;
      if (a > 0 && lumAt(x, y) * a > threshold) lit.push([x, y]);
    }
  }
  // Text boxes
  const boxes = [];
  const ink = (el, name) => {
    const rg = document.createRange(); rg.selectNodeContents(el);
    [...rg.getClientRects()].forEach((b) => b.width && b.height && boxes.push({ name, b }));
  };
  panel.querySelectorAll('.hero__eyebrow, .hero__line, .hero__sub, .hero__byline').forEach((el) => ink(el, el.className.split(' ')[0]));
  panel.querySelectorAll('.hero__actions > *, .scroll-cue').forEach((el) => boxes.push({ name: el.className.split(' ')[0], b: el.getBoundingClientRect() }));
  const nav = document.querySelector('.nav');
  if (nav) boxes.push({ name: 'nav', b: nav.getBoundingClientRect() });
  let clearance = Infinity, worst = '';
  boxes.forEach(({ name, b }) => {
    lit.forEach(([x, y]) => {
      const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
      const dist = dx || dy ? Math.hypot(dx, dy) : -1;
      if (dist < clearance) { clearance = dist; worst = name; }
    });
  });
  // Headline lines
  const tops = new Set();
  panel.querySelectorAll('.hero__line').forEach((el) => {
    const rg = document.createRange(); rg.selectNodeContents(el);
    [...rg.getClientRects()].forEach((b) => b.width > 4 && tops.add(Math.round(b.top / 8)));
  });
  // Gripper
  const gx0 = ox + GRIPPER.x0 * dw, gx1 = ox + GRIPPER.x1 * dw, gy0 = oy + GRIPPER.y0 * dh, gy1 = oy + GRIPPER.y1 * dh;
  const inCrop = gx0 >= mbox.left - 0.5 && gx1 <= Math.min(mbox.right, VW) + 0.5 && gy0 >= mbox.top - 0.5 && gy1 <= Math.min(mbox.bottom, VH) + 0.5;
  let gN = 0, gHalf = 0;
  for (let x = gx0; x < gx1; x += STEP) for (let y = gy0; y < gy1; y += STEP) { gN++; if (alpha(x, y) >= 0.5 && x <= VW && y <= VH) gHalf++; }
  // hero-field labels against the text boxes
  let labelHits = 0, labelGap = Infinity;
  panel.querySelectorAll('.hf__wp').forEach((el) => {
    const l = el.getBoundingClientRect(); if (!l.width) return;
    boxes.forEach(({ name, b: t }) => {
      if (name === 'nav') return;
      const dx = Math.max(0, t.left - l.right, l.left - t.right), dy = Math.max(0, t.top - l.bottom, l.top - t.bottom);
      if (!dx && !dy) labelHits++;
      labelGap = Math.min(labelGap, Math.hypot(dx, dy));
    });
  });
  return {
    vw: VW, vh: VH, lang: document.documentElement.lang,
    box: `${Math.round(mbox.left)},${Math.round(mbox.top)} ${Math.round(mbox.width)}x${Math.round(mbox.height)}`,
    areaPct: Math.round(visArea / (VW * VH) * 1000) / 10,
    halfPct: Math.round(halfArea / (VW * VH) * 1000) / 10,
    h1Lines: tops.size,
    actionRows: new Set([...panel.querySelectorAll('.hero__actions > *')].map((el) => Math.round(el.getBoundingClientRect().top))).size,
    clearance: clearance === Infinity ? null : Math.round(clearance), worst,
    gripperInCrop: inCrop, gripperVisiblePct: gN ? Math.round(gHalf / gN * 100) : 0,
    gripper: `${Math.round(gx0)},${Math.round(gy0)}-${Math.round(gx1)},${Math.round(gy1)}`,
    labelHits, labelGap: Math.round(labelGap),
    objectPosition: getComputedStyle(img).objectPosition,
  };
}
export const line = (r) => [r.vw + 'x' + r.vh, r.lang, 'box', r.box, 'area', r.areaPct + '%', '(half ' + r.halfPct + '%)', 'h1', r.h1Lines, 'rows', r.actionRows, 'clr', r.clearance, r.worst, 'grip', r.gripperInCrop, r.gripperVisiblePct + '%', 'lbl', r.labelHits, r.labelGap, r.objectPosition].join(' ');
