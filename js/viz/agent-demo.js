// js/viz/agent-demo.js
// Panel #demo (storyboard 3.8): one study, replayed on CellSeer style views.
// An app like frame (Record tree · Rate performance · dQ/dV) evolves over
// six steps while an "Illustrative notes" rail accumulates a decision record.
// Every visual element is registered with a show(step) predicate, so each
// step is a complete state reachable from any other (render = f(step)).

import { t as translate } from '../i18n.js';

const STRINGS = {
  en: {
    stepOf: (n, total) => `Step ${n} of ${total}`,
    currentView: 'Current view',
    views: { tree: 'Record tree', rate: 'Rate performance', dqdv: 'dQ/dV' },
    app: 'Discovery Benchmark',
    cells: 'Cells',
    tag: 'Illustration',
    foot: 'Views inspired by CellSeer',
    notesHead: 'Illustrative notes',
    notesEmpty: 'Cell counts alone tell us nothing about performance.',
    notes: [
      [],
      [{ t: 'Neither factor varies in isolation.', k: 'flag' }],
      [
        { t: 'A, B and C can coexist, or none may explain the outcome.', k: 'accent' },
        { t: 'To test C, compare volume effects across separators under matched conditions.', k: 'c' },
      ],
      [{ t: 'Set the band before seeing the curve.', k: 'accent' }, { t: 'Review the points outside it.', k: 'danger' }],
      [{ t: 'Check the sample and instrument logs.', k: 'accent' }],
      [{ t: 'Search first. For a new test, use 60 µL as a same-batch reference.', k: 'ok' }],
    ],
    tree: {
      colRoot: 'Campaign', colSep: 'Separator', colVol: 'Electrolyte volume', colVolShort: 'Volume',
      root: 'Benchmark', celgard: 'Celgard', glass: 'Glass fibre',
      cells: (n) => `${n} cells`, gap: 'No records',
      chipA: 'A · Separator', chipB: 'B · Volume', chipC: 'C · Interaction',
      first: 'First · Search existing records',
      search: 'Find a Celgard match at 100 µL.',
      fallback: 'If needed · Request a matched comparison',
      review: ['Compare 60 µL and 100 µL ', 'using cells from the same batch.'],
    },
    rate: {
      title: 'Rate performance · Celgard · 60 µL', y: 'Discharge capacity (mAh g⁻¹)', yShort: 'Capacity (mAh g⁻¹)', x: 'Cycle number',
      band: 'Prediction before reveal', replay: 'Replay example', curve: 'Example curve', predicted: 'Predicted band',
      excursion: 'Outside the band',
    },
    dqdv: {
      title: 'dQ/dV vs voltage · discharge', y: 'dQ/dV (mAh V⁻¹)', x: 'Voltage (V)', ref: 'Reference',
      l1: 'Shifted peak', s1: 'The peak occurs at a different voltage.',
      l2: 'Truncated trace', s2: 'The signal stops early.',
      chip: 'Check sample and instrument logs',
    },
  },
  zh: {
    stepOf: (n, total) => `第 ${n} 步，共 ${total} 步`,
    currentView: '当前视图',
    views: { tree: '记录树', rate: '倍率性能', dqdv: 'dQ/dV' },
    app: 'Discovery Benchmark',
    cells: '电池',
    tag: '示意',
    foot: '视图参考 CellSeer',
    notesHead: '示例记录',
    notesEmpty: '仅凭电池数量无法判断性能。',
    notes: [
      [],
      [{ t: '没有只改变一个因素的对照。', k: 'flag' }],
      [
        { t: 'A、B、C 可以同时成立，也可能都无法解释结果。', k: 'accent' },
        { t: '要检验 C，需匹配其他条件，比较两种隔膜下用量变化的影响。', k: 'c' },
      ],
      [{ t: '查看曲线前先记录预测区间。', k: 'accent' }, { t: '复查超出区间的数据点。', k: 'danger' }],
      [{ t: '核对样本记录与仪器日志。', k: 'accent' }],
      [{ t: '先查记录。若需做新实验，用同批次的 60 µL 样本作参照。', k: 'ok' }],
    ],
    tree: {
      colRoot: '样本', colSep: '隔膜', colVol: '电解液用量', colVolShort: '用量',
      root: '公开记录', celgard: 'Celgard', glass: '玻璃纤维',
      cells: (n) => `${n} 个电池`, gap: '无记录',
      chipA: 'A · 隔膜', chipB: 'B · 用量', chipC: 'C · 交互作用',
      first: '首选 · 检索已有记录',
      search: '查找 Celgard 配 100 µL 的可比样本。',
      fallback: '必要时 · 申请匹配对照',
      review: ['用同一批电池比较两种用量，', '分别为 60 µL 和 100 µL。'],
    },
    rate: {
      title: '倍率性能 · Celgard · 60 µL', y: '放电比容量 (mAh g⁻¹)', yShort: '比容量 (mAh g⁻¹)', x: '循环次数',
      band: '查看曲线前记录的预测区间', replay: '重播示意曲线', curve: '示意曲线', predicted: '预测区间',
      excursion: '超出预测区间',
    },
    dqdv: {
      title: 'dQ/dV 与电压 · 放电', y: 'dQ/dV (mAh V⁻¹)', x: '电压 (V)', ref: '参考',
      l1: '峰位偏移', s1: '峰值位置偏离参考曲线。',
      l2: '曲线截断', s2: '信号提前中断。',
      chip: '核查样本记录与仪器日志',
    },
  },
};

const STEPS = 6;
const NS = 'http://www.w3.org/2000/svg';
const VIEWS = ['tree', 'rate', 'dqdv'];
const viewFor = (s) => (s < 0 ? null : s === 3 ? 'rate' : s === 4 ? 'dqdv' : 'tree');

/* ---------- small helpers ---------- */
function mk(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function T(parent, x, y, str, cls, extra = {}) {
  const t = mk('text', { x, y, class: cls, ...extra }, parent);
  t.textContent = str;
  return t;
}
function h(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
const isCJK = (ch) => /[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(ch);
function textW(str, size) {
  let w = 0;
  for (const ch of str) w += isCJK(ch) ? size : size * 0.56;
  return w;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (v, m, s) => Math.exp(-(((v - m) / s) ** 2));
const pathOf = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

/* ---------- registry: every element knows when it is visible ---------- */
function makeReg() {
  const items = [];
  const pulses = [];
  const trans = {};
  return {
    items, pulses, trans,
    reg(el, o) {
      items.push({
        el, show: o.show, dim: o.dim || (() => false), dimTo: o.dimTo ?? 0.84,
        enter: o.enter || 'fade', at: o.at || 0, dur: o.dur || 0.55,
      });
      return el;
    },
    pulse(el, show, delay = 0) { pulses.push({ el, show, delay }); return el; },
    onEnter(step, fn) { (trans[step] ||= []).push(fn); },
  };
}
const alphaOf = (it, s) => (it.show(s) ? (it.dim(s) ? it.dimTo : 1) : 0);

/* =========================================================================
   Hierarchy tree
   ========================================================================= */
function node(parent, o) {
  const g = mk('g', { class: `ad-node ad-node--${o.kind}` }, parent);
  const y = o.cy - o.h / 2;
  mk('rect', { x: o.x + 0.5, y: y + 0.5, width: o.w - 1, height: o.h - 1, rx: 4, class: 'ad-node__box' }, g);
  if (o.kind === 'real' || o.kind === 'root') mk('rect', { x: o.x + 0.5, y: y + 0.5, width: 3, height: o.h - 1, rx: 1.5, class: 'ad-node__bar' }, g);
  if (o.two) {
    T(g, o.x + 12, o.cy - 3, o.name, 'ad-t ad-s14 ad-node__name');
    if (o.count) T(g, o.x + 12, o.cy + 13, o.count, 'ad-m ad-s13 ad-node__count');
  } else {
    T(g, o.x + 12, o.cy + 4.5, o.name, 'ad-t ad-s13 ad-node__name');
    if (o.count) T(g, o.x + o.w - (o.kind === 'gap' ? 26 : 12), o.cy + 4.5, o.count, 'ad-m ad-s13 ad-node__count', { 'text-anchor': 'end' });
  }
  return g;
}
const link = (x1, y1, bx, y2, x2) => `M${x1} ${y1}H${bx}V${y2}H${x2}`;

function chip(parent, cx, y, label, hue, size) {
  const w = textW(label, size) + 34;
  const g = mk('g', { class: `ad-chip ad-chip--${hue}` }, parent);
  mk('rect', { x: cx - w / 2 + 0.5, y: y + 0.5, width: w - 1, height: size * 2 - 1, rx: size, class: 'ad-chip__box' }, g);
  mk('circle', { cx: cx - w / 2 + 14, cy: y + size, r: 3.5, class: 'ad-chip__dot' }, g);
  T(g, cx - w / 2 + 24, y + size + size * 0.36, label, `ad-t ad-s${size}`);
  return g;
}

function buildTree(svg, S, R, compact, vbH, flowStep) {
  const t = S.tree;
  const all = () => true;
  const s1 = (s) => s >= 1;
  const s2 = (s) => s === 2;
  const s5 = (s) => s >= 5;
  const dim5 = (s) => s === 5;
  const two = compact;
  const H = compact ? 46 : 36;
  const col = compact
    ? { sep: { x: 16, w: 144 }, vol: { x: 184, w: 168 } }
    : { root: { x: 0, w: 124 }, sep: { x: 164, w: 224 }, vol: { x: 428, w: 284 } };
  const W = compact ? 360 : 720;
  const k = compact ? 1 : Math.max(1, vbH / 390);
  const Y = compact
    ? { hdr: 44, rule: 52, cel: 112, gla: 236, v: [84, 140, 208, 264] }
    : { hdr: 18, rule: 28, cel: 85 * k, gla: 199 * k, v: [61, 109, 175, 223].map(y => y * k), root: 142 * k };

  const defs = mk('defs', {}, svg);
  const gid = `adscan${Math.random().toString(36).slice(2, 8)}`;
  const grad = mk('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  mk('stop', { offset: '0', class: 'ad-scan-stop0' }, grad);
  mk('stop', { offset: '0.5', class: 'ad-scan-stop1' }, grad);
  mk('stop', { offset: '1', class: 'ad-scan-stop0' }, grad);

  const g = mk('g', {}, svg);

  // Headers
  const hdr = R.reg(mk('g', { class: 'ad-hdr' }, g), { show: all, enter: 'fade', at: 0.05, dur: 0.5 });
  if (compact) T(hdr, 0, 18, `${t.root} · ${t.cells(259)}`, 'ad-t ad-s14 ad-hdr__title');
  [['root', t.colRoot], ['sep', t.colSep], ['vol', compact ? t.colVolShort : t.colVol]].forEach(([k, label]) => {
    if (!col[k]) return;
    T(hdr, col[k].x, Y.hdr, label, 'ad-m ad-s13 ad-hdr__label');
    mk('line', { x1: col[k].x, x2: col[k].x + col[k].w, y1: Y.rule, y2: Y.rule, class: 'ad-hdr__rule' }, hdr);
  });
  // Scan band (transient in step 2)
  const scanH = H;
  const scan = R.reg(mk('rect', { x: col.vol.x - 6, y: Y.rule + 4, width: col.vol.w + 12, height: scanH, rx: 4, fill: `url(#${gid})`, class: 'ad-scan' }, g), { show: () => false });
  const scanTravel = Y.v[3] + H / 2 - (Y.rule + 4) - scanH + 6;
  R.onEnter(1, (tl) => {
    tl.fromTo(scan, { autoAlpha: 0, y: 0 }, { autoAlpha: 1, duration: 0.2, ease: 'power1.out' }, 0);
    tl.to(scan, { y: scanTravel, duration: 0.75, ease: 'power2.inOut' }, 0);
    tl.to(scan, { autoAlpha: 0, duration: 0.3 }, 0.7);
  });

  const links = mk('g', { class: 'ad-links' }, g);
  const nodes = mk('g', {}, g);

  // Root
  let rootRight;
  if (compact) {
    const spine = mk('path', { d: `M2 ${Y.rule}V${Y.gla}`, class: 'ad-link ad-draw' }, links);
    R.reg(spine, { show: all, enter: 'draw', at: 0.2, dur: 0.5 });
    rootRight = 2;
  } else {
    R.reg(node(nodes, { x: col.root.x, cy: Y.root, w: col.root.w, h: H, name: t.cells(259), kind: 'root' }), { show: all, enter: 'pop', at: 0.1, dur: 0.5 });
    rootRight = col.root.x + col.root.w;
  }
  const busA = compact ? 2 : (rootRight + col.sep.x) / 2;
  const busB = (col.sep.x + col.sep.w + col.vol.x) / 2;
  const sepR = col.sep.x + col.sep.w;
  const volR = col.vol.x + col.vol.w;
  const rootY = compact ? Y.rule : Y.root;

  const dCel = compact ? `M2 ${Y.cel}H${col.sep.x}` : link(rootRight, rootY, busA, Y.cel, col.sep.x);
  const dGla = compact ? `M2 ${Y.gla}H${col.sep.x}` : link(rootRight, rootY, busA, Y.gla, col.sep.x);
  R.reg(mk('path', { d: dCel, class: 'ad-link ad-draw' }, links), { show: all, enter: 'draw', at: 0.3, dur: 0.4 });
  R.reg(mk('path', { d: dGla, class: 'ad-link ad-draw' }, links), { show: all, enter: 'draw', at: 0.3, dur: 0.4, dim: dim5 });

  R.reg(node(nodes, { x: col.sep.x, cy: Y.cel, w: col.sep.w, h: H, name: t.celgard, count: t.cells(127), kind: 'real', two }), { show: all, enter: 'rise', at: 0.5 });
  R.reg(node(nodes, { x: col.sep.x, cy: Y.gla, w: col.sep.w, h: H, name: t.glass, count: t.cells(132), kind: 'real', two }), { show: all, enter: 'rise', at: 0.56, dim: dim5 });

  // Real volume nodes
  R.reg(mk('path', { d: link(sepR, Y.cel, busB, Y.v[0], col.vol.x), class: 'ad-link ad-draw' }, links), { show: all, enter: 'draw', at: 0.65, dur: 0.35 });
  R.reg(mk('path', { d: link(sepR, Y.gla, busB, Y.v[2], col.vol.x), class: 'ad-link ad-draw' }, links), { show: all, enter: 'draw', at: 0.7, dur: 0.35, dim: dim5 });
  R.reg(node(nodes, { x: col.vol.x, cy: Y.v[0], w: col.vol.w, h: H, name: '60 µL', count: t.cells(127), kind: 'real', two }), { show: all, enter: 'rise', at: 0.8 });
  R.reg(node(nodes, { x: col.vol.x, cy: Y.v[2], w: col.vol.w, h: H, name: '100 µL', count: t.cells(132), kind: 'real', two }), { show: all, enter: 'rise', at: 0.86, dim: dim5 });

  // Missing combinations (step 2)
  const gaps = [
    { cy: Y.v[1], from: Y.cel, name: '100 µL', at: 0.25, dim: () => false },
    { cy: Y.v[3], from: Y.gla, name: '60 µL', at: 0.5, dim: dim5 },
  ];
  gaps.forEach((gp, i) => {
    R.reg(mk('path', { d: link(sepR, gp.from, busB, gp.cy, col.vol.x), class: 'ad-link ad-link--dashed' }, links), { show: s1, enter: 'fade', at: gp.at, dur: 0.4, dim: gp.dim });
    const n = node(nodes, { x: col.vol.x, cy: gp.cy, w: col.vol.w, h: H, name: gp.name, count: t.gap, kind: 'gap', two });
    R.reg(n, { show: s1, enter: 'rise', at: gp.at + 0.05, dim: gp.dim });
    const mx = col.vol.x + col.vol.w - 13;
    const mg = mk('g', { class: 'ad-gapmark' }, nodes);
    const ring = mk('circle', { cx: mx, cy: gp.cy, r: 6, class: 'ad-ring ad-ring--flag' }, mg);
    mk('path', { d: `M${mx} ${gp.cy - 5}L${mx + 5} ${gp.cy}L${mx} ${gp.cy + 5}L${mx - 5} ${gp.cy}Z`, class: 'ad-gapmark__d' }, mg);
    R.reg(mg, { show: s1, enter: 'pop', at: 0.7 + i * 0.12, dur: 0.45, dim: gp.dim });
    R.pulse(ring, (s) => s >= 1 && s <= 4, i * 0.6);
  });

  // Hypothesis chips (step 3)
  const cs = compact ? 16 : 18;
  const chipH = cs * 2;
  const bY = Y.v[3] + H / 2 + 16 * k;
  const midSep = col.sep.x + col.sep.w / 2;
  const midVol = col.vol.x + col.vol.w / 2;
  const bridgeY = bY + 8;
  const bracket = (x1, x2) => `M${x1} ${bY - 6}V${bY}H${x2}V${bY - 6}`;
  const chips = mk('g', {}, g);
  const regC = (el, at, enter = 'draw', dur = 0.45) => R.reg(el, { show: s2, enter, at, dur });
  regC(mk('path', { d: bracket(col.sep.x, sepR), class: 'ad-hyp ad-hyp--a ad-draw' }, chips), 0.1);
  regC(mk('path', { d: bracket(col.vol.x, volR), class: 'ad-hyp ad-hyp--b ad-draw' }, chips), 0.25);
  regC(mk('path', { d: `M${midSep} ${bY}V${bridgeY}H${midVol}V${bY}`, class: 'ad-hyp ad-hyp--c ad-draw' }, chips), 0.45, 'draw', 0.4);
  const cxC = (midSep + midVol) / 2;
  const rowC = bridgeY + 12 * k;
  const rowAB = rowC + chipH + 12 * k;
  const axA = midSep - 26, axB = midVol + 26;
  regC(mk('path', { d: `M${cxC} ${bridgeY}V${rowC}`, class: 'ad-hyp ad-hyp--c ad-draw' }, chips), 0.75, 'draw', 0.2);
  regC(mk('path', { d: `M${axA} ${bY}V${rowAB}`, class: 'ad-hyp ad-hyp--a ad-draw' }, chips), 0.3, 'draw', 0.25);
  regC(mk('path', { d: `M${axB} ${bY}V${rowAB}`, class: 'ad-hyp ad-hyp--b ad-draw' }, chips), 0.4, 'draw', 0.25);
  regC(chip(chips, midSep, rowAB, t.chipA, 'a', cs), 0.5, 'pop', 0.5);
  regC(chip(chips, midVol, rowAB, t.chipB, 'b', cs), 0.62, 'pop', 0.5);
  regC(chip(chips, cxC, rowC, t.chipC, 'c', cs), 0.85, 'pop', 0.5);

  // Step 6: highlight the gap to search for, keeping proposed work out of the observed tree.
  const hl = mk('g', { class: 'ad-hl' }, g);
  const hlLinks = mk('g', {}, hl);
  mk('path', { d: dCel, class: 'ad-link ad-link--hl ad-draw' }, hlLinks);
  R.reg(hlLinks, { show: s5, enter: 'draw', at: 0.2, dur: 0.5 });
  const hlBoxes = mk('g', {}, hl);
  mk('path', { d: link(sepR, Y.cel, busB, Y.v[1], col.vol.x), class: 'ad-link ad-link--hl ad-link--dashed' }, hlBoxes);
  [[col.sep, Y.cel], [col.vol, Y.v[1]]].forEach(([c, cy]) => {
    mk('rect', { x: c.x - 2.5, y: cy - H / 2 - 2.5, width: c.w + 5, height: H + 5, rx: 6, class: 'ad-hl__box' }, hlBoxes);
  });
  R.reg(hlBoxes, { show: s5, enter: 'fade', at: 0.35, dur: 0.5 });

  // The search appears before the conditional request.
  const actions = [[t.first, [t.search]], [t.fallback, compact ? t.review : [t.review.join('')]]];
  let y = bY;
  actions.forEach(([label, lines], i) => {
    const group = mk('g', { class: `ad-action ad-action--${i ? 'fallback' : 'first'}` }, g);
    const height = 37 + lines.length * 22;
    mk('rect', { x: 1, y, width: W - 2, height, rx: 6, class: 'ad-action__box' }, group);
    T(group, 15, y + 23, label, 'ad-t ad-s15 ad-action__title');
    lines.forEach((line, n) => T(group, 15, y + 46 + n * 22, line, 'ad-t ad-s13 ad-action__detail'));
    R.reg(group, { show: s5, enter: 'rise', at: 0.4 + i * 0.38, dur: 0.45 });
    y += height + 8;
  });

  // In Flow each static figure can be cropped to its own visible elements.
  const treeEnd = Y.v[3] + H / 2 + 4;
  const flowHeight = flowStep === 5 ? y - 4 : flowStep === 2 ? rowAB + chipH + 4 : treeEnd;
  const height = compact ? flowHeight : vbH;
  svg.setAttribute('viewBox', `0 0 ${W} ${height}`);
}

/* =========================================================================
   Rate performance
   ========================================================================= */
function axes(parent, L, ylabel, xlabel, opts = {}) {
  const g = mk('g', { class: 'ad-axes' }, parent);
  const n = opts.grid ?? 4;
  for (let k = 0; k < n; k++) {
    const y = L.Y0 + (k * (L.Y1 - L.Y0)) / n;
    mk('line', { x1: L.X0, x2: L.X1, y1: y, y2: y, class: 'ad-grid' }, g);
    mk('line', { x1: L.X0 - 5, x2: L.X0, y1: y, y2: y, class: 'ad-axis' }, g);
  }
  const xt = opts.xticks ?? 6;
  for (let k = 0; k <= xt; k++) {
    const x = L.X0 + (k * (L.X1 - L.X0)) / xt;
    mk('line', { x1: x, x2: x, y1: L.Y1, y2: L.Y1 + 5, class: 'ad-axis' }, g);
  }
  mk('path', { d: `M${L.X0} ${L.Y0 - 6}V${L.Y1}H${L.X1}`, class: 'ad-axis' }, g);
  const ym = (L.Y0 + L.Y1) / 2;
  T(g, L.yl, ym, ylabel, `ad-t ad-s${L.ls} ad-axlabel`, { transform: `rotate(-90 ${L.yl} ${ym})`, 'text-anchor': 'middle' });
  T(g, (L.X0 + L.X1) / 2, L.xlY, xlabel, `ad-t ad-s${L.ls} ad-axlabel`, { 'text-anchor': 'middle' });
  return g;
}

function buildRate(svg, S, R, compact, vbH = 390) {
  const r = S.rate;
  const s3 = (s) => s >= 3;
  const T0 = 1.15; // replay starts once the band has settled
  const DT = 0.045; // one illustrative cycle per 45 ms
  const L = compact
    ? { W: 360, H: 300, X0: 44, X1: 352, Y0: 44, Y1: 214, yl: 16, xlY: 242, ls: 13 }
    : { W: 720, H: vbH, X0: 64, X1: 700, Y0: 48, Y1: vbH - 78, yl: 22, xlY: vbH - 44, ls: 13 };
  svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
  const g = mk('g', {}, svg);
  T(g, 0, 19, r.title, 'ad-t ad-s14 ad-plot-title');
  axes(g, L, compact ? r.yShort : r.y, r.x);

  const N = 30;
  const P = [0.86, 0.78, 0.68, 0.57, 0.46, 0.84];
  const RR = [0.85, 0.765, 0.6, 0.42, 0.24, 0.72];
  const rand = rng(7);
  const xs = (i) => L.X0 + ((i + 0.5) / N) * (L.X1 - L.X0);
  const yv = (v) => L.Y1 - v * (L.Y1 - L.Y0);
  const pred = (i) => P[Math.floor(i / 5)] - 0.008 * (i % 5);
  const rec = (i) => RR[Math.floor(i / 5)] - 0.009 * (i % 5) + (rand() - 0.5) * 0.018;
  const BW = 0.055;

  // Predicted band
  const up = [], lo = [];
  for (let i = 0; i < N; i++) {
    const x0 = xs(i) - 4, x1 = xs(i) + 4;
    up.push([x0, yv(pred(i) + BW)], [x1, yv(pred(i) + BW)]);
    lo.push([x0, yv(pred(i) - BW)], [x1, yv(pred(i) - BW)]);
  }
  const bandFill = mk('path', { d: `${pathOf(up)}${pathOf(lo.slice().reverse()).replace('M', 'L')}Z`, class: 'ad-band' }, g);
  R.reg(bandFill, { show: s3, enter: 'fade', at: 0.5, dur: 0.6 });
  const edges = mk('g', {}, g);
  mk('path', { d: pathOf(up), class: 'ad-band__edge ad-draw' }, edges);
  mk('path', { d: pathOf(lo), class: 'ad-band__edge ad-draw' }, edges);
  R.reg(edges, { show: s3, enter: 'draw', at: 0.25, dur: 0.75 });

  if (!compact) {
    const tx = 450;
    const tag = mk('g', { class: 'ad-bandtag' }, g);
    const tyT = yv(0.8);
    T(tag, tx, tyT, r.band, 'ad-m ad-s13 ad-bandtag__t', { 'text-anchor': 'middle' });
    const iT = Math.round(((tx - L.X0) / (L.X1 - L.X0)) * N - 0.5);
    mk('line', { x1: tx, x2: tx, y1: tyT + 8, y2: yv(pred(iT) + BW) - 3, class: 'ad-bandtag__l' }, tag);
    R.reg(tag, { show: s3, enter: 'fade', at: 0.75, dur: 0.4 });
  }

  // Playhead (transient)
  const ph = R.reg(mk('line', { x1: L.X0, x2: L.X0, y1: L.Y0 - 4, y2: L.Y1, class: 'ad-playhead' }, g), { show: () => false });

  // Synthetic points, generated above from a fixed seed
  const pts = [];
  let outFrom = -1;
  for (let i = 0; i < N; i++) {
    const v = rec(i);
    const out = v < pred(i) - BW || v > pred(i) + BW;
    if (out && outFrom < 0) outFrom = i;
    const c = mk('circle', { cx: xs(i), cy: yv(v), r: compact ? 3.2 : 3.6, class: `ad-pt${out ? ' is-out' : ''}` }, g);
    R.reg(c, { show: s3, enter: 'pop', at: T0 + i * DT, dur: 0.35 });
    pts.push(c);
  }
  const lastPt = T0 + N * DT;

  // Excursion
  const exY = Math.min(yv(0.2) + (compact ? 12 : 16), L.Y1 - (compact ? 24 : 30));
  const ex1 = xs(outFrom) - 5, ex2 = xs(N - 1) + 5;
  const exc = mk('g', { class: 'ad-exc' }, g);
  const exPath = mk('path', { d: `M${ex1} ${exY - 6}V${exY}H${ex2}V${exY - 6}`, class: 'ad-exc__b ad-draw' }, exc);
  R.reg(exPath, { show: s3, enter: 'draw', at: lastPt - 0.35, dur: 0.45 });
  const exT = T(g, (ex1 + ex2) / 2, exY + (compact ? 16 : 18), r.excursion, 'ad-m ad-s13 ad-exc__t', { 'text-anchor': 'middle' });
  R.reg(exT, { show: s3, enter: 'fade', at: lastPt - 0.15, dur: 0.4 });

  // Legend
  const lg = mk('g', { class: 'ad-legend' }, g);
  if (compact) {
    mk('circle', { cx: L.X0 + 4, cy: 266, r: 3.2, class: 'ad-pt' }, lg);
    T(lg, L.X0 + 14, 270.5, r.curve, 'ad-t ad-s13 ad-legend__t');
    mk('rect', { x: L.X0, y: 280, width: 9, height: 12, class: 'ad-band ad-band--key' }, lg);
    T(lg, L.X0 + 14, 290.5, r.band, 'ad-t ad-s13 ad-legend__t');
  } else {
    const lx = L.X0, ly = L.H - 12;
    mk('circle', { cx: lx + 4, cy: ly - 4.5, r: 3.6, class: 'ad-pt' }, lg);
    T(lg, lx + 14, ly, r.curve, 'ad-t ad-s13 ad-legend__t');
    const lx2 = lx + 32 + textW(r.curve, 18);
    mk('rect', { x: lx2, y: ly - 11, width: 10, height: 13, class: 'ad-band ad-band--key' }, lg);
    T(lg, lx2 + 16, ly, r.predicted, 'ad-t ad-s13 ad-legend__t');
  }

  const fx = (tl, t0, withPoints) => {
    tl.fromTo(ph, { autoAlpha: 0, x: 0 }, { autoAlpha: 1, duration: 0.15 }, t0 - 0.1);
    tl.to(ph, { x: L.X1 - L.X0, duration: N * DT, ease: 'none' }, t0);
    tl.to(ph, { autoAlpha: 0, duration: 0.3 }, t0 + N * DT);
    if (withPoints) {
      tl.set([...pts, exPath, exT], { autoAlpha: 0 }, 0);
      pts.forEach((p, i) => tl.fromTo(p, { autoAlpha: 0, scale: 0.4, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: 'expo.out' }, t0 + i * DT));
      const len = exPath.getTotalLength();
      tl.set(exPath, { autoAlpha: 1 }, t0 + N * DT - 0.35);
      tl.fromTo(exPath, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, t0 + N * DT - 0.35);
      tl.fromTo(exT, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, t0 + N * DT - 0.15);
    }
  };
  R.onEnter(3, (tl) => fx(tl, T0, false));
  return { replay: (tl) => fx(tl, 0.35, true), lastPt };
}

/* =========================================================================
   dQ/dV
   ========================================================================= */
function buildDqdv(svg, S, R, compact, vbH = 390) {
  const d = S.dqdv;
  const s4 = (s) => s >= 4;
  let W, Hh, P1, P2, chipC;
  if (compact) {
    W = 360;
    P1 = { X0: 40, X1: 352, Y0: 36, Y1: 150, tY: 18, yl: 16, xlY: 176, labY: 204, subY: 223, ls: 13 };
    P2 = { ...P1, Y0: 286, Y1: 400, tY: 268, xlY: 426, labY: 454, subY: 473 };
    chipC = { cx: W / 2, y: 500 };
    Hh = 530;
  } else {
    W = 720; Hh = vbH;
    const dy = vbH - 390; // taller mounts give the plots the extra height
    P1 = { X0: 50, X1: 330, Y0: 40, Y1: 226 + dy, tY: 18, yl: 30, xlY: 254 + dy, labY: 290 + dy, subY: 311 + dy, ls: 13 };
    P2 = { ...P1, X0: 420, X1: 700, yl: 400 };
    chipC = { cx: W / 2, y: 350 + dy };
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  const g = mk('g', {}, svg);
  const curve = (P, f, from = 0, to = 1, n = 140) => {
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const v = from + ((to - from) * k) / n;
      pts.push([P.X0 + v * (P.X1 - P.X0), P.Y1 - Math.min(1, f(v)) * (P.Y1 - P.Y0) * 0.92]);
    }
    return pts;
  };
  const fRef = (v) => 0.03 + 0.24 * gauss(v, 0.3, 0.06) + 0.92 * gauss(v, 0.72, 0.04);
  const fClean = (v) => 0.03 + 0.22 * gauss(v, 0.27, 0.06) + 0.6 * gauss(v, 0.6, 0.05);
  const rand = rng(23);
  const noise = [];
  for (let k = 0; k <= 200; k++) noise.push((rand() - 0.5) * 0.16);
  const fNoisy = (v) => Math.max(0, 0.03 + 0.24 * gauss(v, 0.3, 0.06) + 0.86 * gauss(v, 0.72, 0.04) + noise[Math.round(v * 200)]);

  [[P1, d.l1, d.s1], [P2, d.l2, d.s2]].forEach(([P, lab, sub], idx) => {
    T(g, compact ? 0 : P.X0 - 50, P.tY, d.title, 'ad-t ad-s13 ad-plot-title');
    axes(g, { ...P }, d.y, d.x, { grid: 3, xticks: 4 });
    const lg = mk('g', {}, g);
    const lx = compact ? 0 : P.X0 - 50;
    T(lg, lx, P.labY, lab, `ad-t ad-s15 ad-dlab ${idx ? 'ad-dlab--q' : ''}`);
    T(lg, lx, P.subY, sub, 'ad-t ad-s13 ad-dsub');
    R.reg(lg, { show: s4, enter: 'rise', at: 0.65 + idx * 0.15, dur: 0.5 });
  });

  // Left: reference + clean shifted curve
  R.reg(mk('path', { d: pathOf(curve(P1, fRef)), class: 'ad-trace ad-trace--ref' }, g), { show: s4, enter: 'fade', at: 0.2, dur: 0.5 });
  const refPk = [P1.X0 + 0.72 * (P1.X1 - P1.X0), P1.Y1 - 0.95 * (P1.Y1 - P1.Y0) * 0.92];
  R.reg(T(g, refPk[0] - 12, refPk[1] + 5, d.ref, 'ad-m ad-s13 ad-reflabel', { 'text-anchor': 'end' }), { show: s4, enter: 'fade', at: 0.45, dur: 0.4 });
  R.reg(mk('path', { d: pathOf(curve(P1, fClean)), class: 'ad-trace ad-draw' }, g), { show: s4, enter: 'draw', at: 0.3, dur: 0.7 });
  const pkY = P1.Y1 - (0.03 + 0.6 + 0.22 * gauss(0.6, 0.27, 0.06)) * (P1.Y1 - P1.Y0) * 0.92;
  const pkX = P1.X0 + 0.6 * (P1.X1 - P1.X0);
  const shift = mk('g', { class: 'ad-shift' }, g);
  mk('circle', { cx: pkX, cy: pkY, r: 3.5, class: 'ad-shift__pk' }, shift);
  const ay = pkY - 14;
  mk('path', { d: `M${refPk[0] - 4} ${ay}H${pkX + 6}M${pkX + 11} ${ay - 4}L${pkX + 6} ${ay}L${pkX + 11} ${ay + 4}`, class: 'ad-shift__a' }, shift);
  mk('line', { x1: refPk[0], x2: refPk[0], y1: ay - 5, y2: ay + 5, class: 'ad-shift__a' }, shift);
  R.reg(shift, { show: s4, enter: 'pop', at: 0.95, dur: 0.45 });

  // Right: noisy, truncated
  const cut = 0.58;
  R.reg(mk('path', { d: pathOf(curve(P2, fNoisy, 0, cut, 120)), class: 'ad-trace ad-trace--noisy ad-draw' }, g), { show: s4, enter: 'draw', at: 0.4, dur: 0.7 });
  const ex = P2.X0 + cut * (P2.X1 - P2.X0);
  const ey = P2.Y1 - fNoisy(cut) * (P2.Y1 - P2.Y0) * 0.92;
  const x = mk('g', { class: 'ad-cut' }, g);
  mk('path', { d: `M${ex - 4} ${ey - 4}L${ex + 4} ${ey + 4}M${ex + 4} ${ey - 4}L${ex - 4} ${ey + 4}`, class: 'ad-cut__x' }, x);
  mk('line', { x1: ex, x2: ex, y1: P2.Y0, y2: P2.Y1, class: 'ad-cut__l' }, x);
  R.reg(x, { show: s4, enter: 'pop', at: 1.05, dur: 0.4 });

  // Both warning signs call for the same checks.
  const ax = chipC.cx;
  const ay0 = P2.subY + 9;
  const cw = textW(d.chip, compact ? 16 : 18) + 44;
  const join = compact ? '' : `M${P1.X0 + 32} ${ay0}v10H${P2.X0 + 32}v-10`;
  const arr = mk('path', { d: `${join}M${ax} ${ay0 + (compact ? 0 : 10)}V${chipC.y - 3}`, class: 'ad-arrow ad-draw' }, g);
  R.reg(arr, { show: s4, enter: 'draw', at: 0.95, dur: 0.25 });
  const head = mk('path', { d: `M${ax - 4} ${chipC.y - 8}L${ax} ${chipC.y - 3}L${ax + 4} ${chipC.y - 8}`, class: 'ad-arrow' }, g);
  R.reg(head, { show: s4, enter: 'fade', at: 1.15, dur: 0.2 });
  const cg = mk('g', { class: 'ad-vchip' }, g);
  const ring = mk('rect', { x: ax - cw / 2, y: chipC.y, width: cw, height: 28, rx: 14, class: 'ad-vchip__ring' }, cg);
  mk('rect', { x: ax - cw / 2 + 0.5, y: chipC.y + 0.5, width: cw - 1, height: 27, rx: 13.5, class: 'ad-vchip__box' }, cg);
  const gx = ax - cw / 2 + 16;
  mk('circle', { cx: gx, cy: chipC.y + 10.5, r: 3, class: 'ad-vchip__g' }, cg);
  mk('path', { d: `M${gx - 5.5} ${chipC.y + 21}a5.5 5 0 0 1 11 0`, class: 'ad-vchip__g' }, cg);
  T(cg, gx + 12, chipC.y + 19, d.chip, 'ad-t ad-s14 ad-vchip__t');
  R.reg(cg, { show: s4, enter: 'pop', at: 1.1, dur: 0.45 });
  R.pulse(ring, s4, 0);
}

/* =========================================================================
   Frame (app chrome + views) and notes
   ========================================================================= */
function buildFrame(S, R, { compact, only, flowStep, vbH, withFoot }) {
  const frame = h('div', 'ad__frame');
  const bar = h('div', 'ad__bar', frame);
  if (!compact) h('span', 'ad__app mono', bar, S.app);
  h('span', 'ad__view-label', bar, S.currentView);
  const viewName = h('strong', 'ad__view-name', bar);
  const showView = (key) => { viewName.textContent = S.views[key] || ''; };
  if (!compact) {
    const c = h('span', 'ad__cells mono', bar);
    h('span', 'ad__cells-k', c, S.cells);
    h('span', 'ad__cells-v', c, '259');
  }
  const body = h('div', 'ad__body', frame);
  const views = {};
  let rate = null;
  (only ? [only] : VIEWS).forEach((key) => {
    const svg = mk('svg', { class: `ad__view ad__view--${key}`, 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet', focusable: 'false' }, body);
    if (key === 'tree') buildTree(svg, S, R, compact, vbH, flowStep);
    if (key === 'rate') rate = buildRate(svg, S, R, compact, compact ? undefined : vbH);
    if (key === 'dqdv') buildDqdv(svg, S, R, compact, compact ? undefined : vbH);
    views[key] = svg;
  });
  if (withFoot) {
    const foot = h('div', 'ad__foot', frame);
    h('span', 'tag tag--illustration', foot, S.tag);
    h('span', 'ad__foot-t', foot, S.foot);
  }
  return { frame, views, showView, rate };
}

function noteLi(parent, step, n, i) {
  const li = h('li', `ad__entry ad__entry--${n.k}`, parent);
  const m = h('span', 'ad__mk mono', li, i === 0 ? String(step + 1) : '');
  if (i > 0) m.classList.add('is-cont');
  m.setAttribute('aria-hidden', 'true');
  const tx = h('span', 'ad__txt', li);
  h('span', 'ad__dot', tx).setAttribute('aria-hidden', 'true');
  tx.append(n.t);
  return li;
}

/* =========================================================================
   Module
   ========================================================================= */
export default {
  init(root, ctx) {
    const gsap = ctx.gsap;
    let lang = STRINGS[ctx.lang] ? ctx.lang : 'en';
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    let step = 0;
    let tl = null;
    let capTw = null;
    let idle = [];
    let F = null; // deck refs
    let active = false;

    root.setAttribute('role', 'group');

    // HTML items (notes) collapse when hidden so the log appends without holes
    const isHTML = (el) => el instanceof HTMLElement && el.tagName === 'LI';
    const set = (el, alpha) => {
      if (gsap) gsap.set(el, { autoAlpha: alpha, clearProps: 'transform,strokeDasharray,strokeDashoffset' });
      else { el.style.opacity = alpha; el.style.visibility = alpha ? 'visible' : 'hidden'; }
      if (isHTML(el)) el.style.display = alpha ? '' : 'none';
    };

    function applyState(R, refs, s) {
      const v = viewFor(s);
      VIEWS.forEach((k) => refs.views[k] && set(refs.views[k], k === v ? 1 : 0));
      refs.showView(v);
      R.items.forEach((it) => {
        set(it.el, alphaOf(it, s));
        if (gsap) it.el.querySelectorAll?.('.ad-draw').forEach((p) => gsap.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }));
      });
      R.pulses.forEach((p) => gsap ? gsap.set(p.el, { opacity: 0, clearProps: 'transform' }) : (p.el.style.opacity = 0));
    }

    function enterAnim(t, it, a1) {
      const { el, at, dur } = it;
      switch (it.enter) {
        case 'rise':
          t.fromTo(el, { autoAlpha: 0, y: 8 }, { autoAlpha: a1, y: 0, duration: dur, ease: 'expo.out' }, at);
          break;
        case 'pop':
          t.fromTo(el, { autoAlpha: 0, scale: 0.55, transformOrigin: '50% 50%' }, { autoAlpha: a1, scale: 1, duration: dur, ease: 'expo.out' }, at);
          break;
        case 'draw': {
          t.set(el, { autoAlpha: a1 }, at);
          const paths = el.matches('path,line,polyline') ? [el] : [...el.querySelectorAll('.ad-draw')];
          paths.forEach((p) => {
            const len = p.getTotalLength ? p.getTotalLength() : 0;
            if (!len) return;
            t.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, at);
            t.set(p, { clearProps: 'strokeDasharray,strokeDashoffset' }, at + dur);
          });
          break;
        }
        default:
          t.fromTo(el, { autoAlpha: 0 }, { autoAlpha: a1, duration: dur, ease: 'power2.out' }, at);
      }
    }

    function transition(R, refs, from, to, dir, t) {
      const v0 = viewFor(from), v1 = viewFor(to);
      const switching = v0 !== v1;
      VIEWS.forEach((k) => {
        const el = refs.views[k];
        if (!el || !switching) return;
        if (k === v1) t.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, v0 ? 0.12 : 0);
        else if (k === v0) t.to(el, { autoAlpha: 0, duration: 0.3, ease: 'power2.out' }, 0);
      });
      refs.showView(v1);
      R.items.forEach((it) => {
        const a0 = alphaOf(it, from), a1 = alphaOf(it, to);
        if (a0 === a1) return;
        if (a0 === 0) {
          const at = dir < 0 ? 0.15 : it.at;
          if (isHTML(it.el)) t.set(it.el, { display: '' }, at);
          if (dir < 0) t.fromTo(it.el, { autoAlpha: 0 }, { autoAlpha: a1, duration: 0.45 }, at);
          else enterAnim(t, it, a1);
        } else if (a1 === 0) {
          t.to(it.el, { autoAlpha: 0, duration: isHTML(it.el) ? 0.2 : 0.3, ease: 'power2.out' }, 0);
          if (isHTML(it.el)) t.set(it.el, { display: 'none' }, 0.2);
        }
        else t.to(it.el, { autoAlpha: a1, duration: 0.5, ease: 'power2.out' }, 0.2);
      });
      if (dir > 0) (R.trans[to] || []).forEach((fn) => fn(t));
    }

    function stopIdle() {
      idle.forEach((tw) => tw.kill());
      idle = [];
      if (F && gsap) F.R.pulses.forEach((p) => gsap.set(p.el, { opacity: 0 }));
    }
    function startIdle() {
      stopIdle();
      if (!F || !gsap || rm || !active) return;
      F.R.pulses.forEach((p) => {
        if (!p.show(step)) return;
        idle.push(gsap.fromTo(p.el, { opacity: 0.7, scale: 1, transformOrigin: '50% 50%' }, { opacity: 0, scale: 2.4, duration: 2, ease: 'power2.out', repeat: -1, repeatDelay: 0.6, delay: 0.4 + p.delay }));
      });
    }

    function caption(s, animate) {
      const S = STRINGS[lang];
      if (F.btn) F.btn.hidden = s !== 3;
      F.notes.forEach((row) => row.classList.toggle('is-current', row.dataset.step === String(s)));
      F.capStep.textContent = S.stepOf(s + 1, STEPS);
      F.capTitle.textContent = translate(`demo.step${s + 1}.title`, lang);
      F.capText.textContent = translate(`demo.step${s + 1}.text`, lang);
      F.ticks.forEach((tk, i) => { tk.classList.toggle('is-on', i <= s); tk.classList.toggle('is-cur', i === s); });
      if (!gsap) return;
      capTw?.kill(); capTw = null;
      gsap.killTweensOf([F.capTitle, F.capText]);
      if (animate) capTw = gsap.fromTo([F.capTitle, F.capText], { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06 });
      else gsap.set([F.capTitle, F.capText], { autoAlpha: 1, y: 0 });
    }

    function go(to, { from = step, dir = 1, animate = false } = {}) {
      tl?.kill(); tl = null;
      stopIdle();
      if (!F) return;
      if (!animate || !gsap || rm) {
        step = to;
        applyState(F.R, F.refs, to);
        caption(to, false);
        startIdle();
        return;
      }
      applyState(F.R, F.refs, from);
      step = to;
      tl = gsap.timeline({ onComplete: startIdle });
      transition(F.R, F.refs, from, to, dir, tl);
      caption(to, true);
    }

    /* ---------- deck build ---------- */
    function buildDeck() {
      const S = STRINGS[lang];
      root.setAttribute('aria-label', translate('demo.summary', lang));
      const R = makeReg();
      const wrapEl = h('div', 'ad');
      const refs = buildFrame(S, R, { compact: false, withFoot: true, vbH });
      wrapEl.appendChild(refs.frame);

      const rail = h('aside', 'ad__rail', wrapEl);
      const cap = h('div', 'viz-caption ad__cap', rail);
      cap.setAttribute('aria-live', 'polite');
      cap.setAttribute('aria-atomic', 'true');
      const meta = h('div', 'ad__meta', cap);
      const capStep = h('span', 'viz-caption__step', meta);
      // Keep the real control outside the decorative SVG so Enter and Space work.
      const btn = gsap && !rm ? h('button', 'ad-replay', meta, S.rate.replay) : null;
      const tickBar = h('span', 'ad__ticks', cap);
      tickBar.setAttribute('aria-hidden', 'true');
      const ticks = Array.from({ length: STEPS }, () => h('span', 'ad__tick', tickBar));
      const capTitle = h('span', 'viz-caption__title', cap);
      const capText = h('span', 'viz-caption__text', cap);

      const notes = h('div', 'ad__notes', rail);
      h('div', 'ad__notes-head caption-4 mono upper', notes, S.notesHead);
      const ol = h('ol', 'ad__log', notes);
      ol.setAttribute('role', 'list');
      const empty = h('li', 'ad__empty', ol, S.notesEmpty);
      R.reg(empty, { show: (s) => s === 0, enter: 'fade', at: 0.5, dur: 0.4 });
      S.notes.forEach((group, k) => {
        group.forEach((n, i) => {
          const li = noteLi(ol, k, n, i);
          li.dataset.step = String(k);
          let at = 0.95 + i * 0.1;
          if (k === 2) at = 0.8 + i * 0.1;
          if (k === 3) at = i === 0 ? 0.85 : (refs.rate ? refs.rate.lastPt + 0.1 : 2.8);
          if (k === 4) at = 1.1;
          if (k === 5) at = 1.0;
          R.reg(li, { show: (s) => s >= k, enter: 'rise', at, dur: 0.5 });
        });
      });

      root.replaceChildren(wrapEl);
      F = { R, refs, capStep, capTitle, capText, ticks, btn, notes: ol.querySelectorAll('.ad__entry') };

      if (btn) {
        btn.type = 'button';
        btn.hidden = true;
        btn.addEventListener('click', () => {
          if (step !== 3 || !active) return;
          tl?.kill();
          stopIdle();
          applyState(R, refs, 3);
          tl = gsap.timeline({ onComplete: startIdle });
          refs.rate.replay(tl);
        });
      }
    }

    /* ---------- flow build: six compact static figures ---------- */
    function buildFlow() {
      const S = STRINGS[lang];
      root.setAttribute('aria-label', translate('demo.summary', lang));
      const wrapEl = h('div', 'ad ad--flow');
      const head = h('div', 'ad__flowhead', wrapEl);
      h('span', 'tag tag--illustration', head, S.tag);
      h('span', 'ad__foot-t', head, S.foot);
      const list = h('ol', 'viz-steps ad__flowlist', wrapEl);
      list.setAttribute('role', 'list');
      for (let s = 0; s < STEPS; s++) {
        const li = h('li', 'ad__flowstep', list);
        const cap = h('div', 'viz-caption', li);
        h('span', 'viz-caption__step', cap, S.stepOf(s + 1, STEPS));
        h('span', 'viz-caption__title', cap, translate(`demo.step${s + 1}.title`, lang));
        h('span', 'viz-caption__text', cap, translate(`demo.step${s + 1}.text`, lang));
        const R = makeReg();
        const v = viewFor(s);
        const refs = buildFrame(S, R, { compact: true, only: v, flowStep: s });
        li.appendChild(refs.frame);
        applyState(R, refs, s);
        if (S.notes[s].length) {
          const ol = h('ol', 'ad__log ad__log--flow', li);
          ol.setAttribute('role', 'list');
          S.notes[s].forEach((n, i) => noteLi(ol, s, n, i));
        }
      }
      root.replaceChildren(wrapEl);
    }

    // Deck views share one viewBox height, matched to the body's aspect so a
    // taller mount (1440 × 900) grows the views instead of leaving a blank band.
    let vbH = 390;
    const wantVB = () => {
      const b = F?.refs.frame.querySelector('.ad__body')?.getBoundingClientRect();
      if (!b || !b.width || !b.height) return vbH;
      return Math.round(Math.min(560, Math.max(390, (720 * b.height) / b.width)));
    };
    const fit = () => {
      const want = wantVB();
      if (Math.abs(want - vbH) < 8) return false;
      vbH = want;
      buildDeck();
      return true;
    };
    const build = () => {
      if (flow) { buildFlow(); return; }
      buildDeck();
      fit();
    };
    build();
    if (!flow) go(0);
    let ro = null;
    if (!flow && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (fit()) { tl?.kill(); tl = null; stopIdle(); go(step); }
      });
      ro.observe(root);
    }

    return {
      steps: flow ? 1 : STEPS,
      enter({ direction = 1, step: s = 0, immediate } = {}) {
        if (flow) return;
        active = true;
        if (direction > 0 && s === 0 && !immediate) go(0, { from: -1, dir: 1, animate: true });
        else go(s);
      },
      goToStep(i, { direction = 1, immediate } = {}) {
        if (flow) return;
        const animate = !immediate && Math.abs(i - step) === 1;
        go(i, { from: step, dir: direction, animate });
      },
      leave() {
        active = false;
        if (tl) { tl.progress(1); tl.kill(); tl = null; }
        stopIdle();
      },
      setLang(next) {
        if (!STRINGS[next] || next === lang) return;
        lang = next;
        tl?.kill(); tl = null;
        stopIdle();
        build();
        if (!flow) go(step);
      },
      destroy() {
        ro?.disconnect();
        tl?.kill();
        stopIdle();
        root.replaceChildren();
      },
    };
  },
};
