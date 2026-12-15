// js/viz/agent-demo.js
// Panel #demo (storyboard 3.8): one study, replayed on CellSeer style views.
// An app like frame (Hierarchy tree · Rate performance · dQ/dV) evolves over
// six steps while an "Agent notes" rail accumulates a decision record.
// Every visual element is registered with a show(step) predicate, so each
// step is a complete state reachable from any other (render = f(step)).

const STRINGS = {
  en: {
    summary: 'Illustration in six steps. A hierarchy tree of 259 benchmark cells split by separator and electrolyte volume reveals two missing combinations; three competing hypotheses are written down; a predicted band is logged on a rate performance plot before a recorded curve falls outside it; two dQ/dV traces separate a poor result from a questionable measurement; the plan changes to study volume within one separator type. Agent notes record each decision.',
    stepOf: (n, total) => `Step ${n} of ${total}`,
    tabs: ['Hierarchy tree', 'Rate performance', 'dQ/dV'],
    app: 'Discovery Benchmark',
    cells: 'Cells',
    tag: 'Illustration',
    foot: 'Views modelled on CellSeer. Counts from the public Discovery Benchmark; curves are schematic, not measured data.',
    notesHead: 'Agent notes',
    notesEmpty: 'No notes yet. The agent starts by reading the campaign.',
    steps: [
      { title: 'Start from the campaign view', text: 'The benchmark’s 259 cells, split by separator, then by electrolyte volume.' },
      { title: 'Notice what is missing', text: 'The two factors vary together. Their effects cannot be separated here.' },
      { title: 'Write the competing explanations down', text: 'Three hypotheses, each with a result that would refute it.' },
      { title: 'Predict before looking', text: 'The prediction is logged before the result is revealed.' },
      { title: 'Ask what kind of failure', text: 'A poor result from a valid test counts against a formulation. A failed measurement prompts a check of the test itself.' },
      { title: 'Change the plan, and record why', text: 'An illustration, not a commitment. We would choose the pilot together.' },
    ],
    notes: [
      [],
      [{ t: 'Gap: separator and volume are confounded.', k: 'flag' }],
      [
        { t: 'A · refuted if separators agree at equal volume.', k: 'a' },
        { t: 'B · refuted if volume alone changes nothing.', k: 'b' },
        { t: 'C · refuted if both separators respond alike.', k: 'c' },
      ],
      [{ t: 'Prediction logged', k: 'accent' }, { t: 'Observed: outside the predicted band', k: 'danger' }],
      [{ t: 'Referred to verifier and expert', k: 'accent' }],
      [{ t: 'Next test chosen · reason recorded', k: 'ok' }],
    ],
    tree: {
      colRoot: 'Campaign', colSep: 'Separator', colVol: 'Electrolyte volume', colVolShort: 'Volume', colProp: 'Next test',
      root: 'Benchmark', celgard: 'Celgard', glass: 'Glass fibre',
      cells: (n) => `${n} cells`, proposed: 'proposed', gap: 'Gap',
      chipA: 'A · the separator', chipB: 'B · the electrolyte volume', chipC: 'C · the two interact',
      chosen: 'Chosen', option: 'Study volume within one separator type',
      altLabel: 'Alternative · ', alt1: 'Seek matched data', alt2: 'Ask whether a common volume is feasible for both separators',
    },
    rate: {
      title: 'Rate performance · Celgard · 60 µL', y: 'Discharge capacity (mAh g⁻¹)', yShort: 'Capacity (mAh g⁻¹)', x: 'Cycle number',
      band: 'Predicted, logged before reveal', replay: 'Replay', recorded: 'Recorded', predicted: 'Predicted band',
      excursion: 'Outside the predicted band',
    },
    dqdv: {
      title: 'dQ/dV vs voltage · discharge', y: 'dQ/dV (mAh V⁻¹)', x: 'Voltage (V)', ref: 'Reference',
      l1: 'Valid test, poor result', s1: 'Peak shifted against the reference',
      l2: 'Question the measurement', s2: 'Noisy and truncated',
      chip: 'Verifier and expert',
    },
  },
  zh: {
    summary: '六步示意。按隔膜和电解液体积划分的 259 个 benchmark 电池层级树显示出两个缺失的组合；写下三个相互竞争的假设；在倍率性能图上先记录预测区间，随后实测曲线落在区间之外；两条 dQ/dV 曲线区分了结果不佳与测量存疑；计划改为在同一种隔膜内研究电解液体积。Agent 笔记记录了每一个决定。',
    stepOf: (n, total) => `第 ${n} 步，共 ${total} 步`,
    tabs: ['层级树', '倍率性能', 'dQ/dV'],
    app: 'Discovery Benchmark',
    cells: '电池',
    tag: '示意',
    foot: '界面仿照 CellSeer。电池数量来自公开的 Discovery Benchmark；曲线为示意，并非实测数据。',
    notesHead: 'Agent 笔记',
    notesEmpty: '尚无笔记。Agent 先从整个实验批次读起。',
    steps: [
      { title: '从实验批次视图开始', text: 'Benchmark 中的 259 个电池，先按隔膜、再按电解液体积分组。' },
      { title: '注意缺失的组合', text: '两个因素同时变化，这里无法区分各自的影响。' },
      { title: '写下相互竞争的解释', text: '三个假设，各自附上能够推翻它的结果。' },
      { title: '先预测，再查看', text: '预测在结果揭晓之前就已记录。' },
      { title: '判断这是哪一类失败', text: '有效测试得到差结果，是不利于该配方的证据；测量本身失败，则应先检查测试。' },
      { title: '调整计划，并记录原因', text: '这只是示意，并非承诺。试点课题将由双方共同选定。' },
    ],
    notes: [
      [],
      [{ t: '缺口：隔膜与电解液体积相互混杂。', k: 'flag' }],
      [
        { t: 'A · 若相同电解液体积下两种隔膜并无差异，则被推翻。', k: 'a' },
        { t: 'B · 若同一种隔膜内改变体积并无变化，则被推翻。', k: 'b' },
        { t: 'C · 若体积的影响对两种隔膜完全相同，则被推翻。', k: 'c' },
      ],
      [{ t: '预测已记录', k: 'accent' }, { t: '观测：超出预测区间', k: 'danger' }],
      [{ t: '已提交验证者和专家', k: 'accent' }],
      [{ t: '已选定下一项测试 · 原因已记录', k: 'ok' }],
    ],
    tree: {
      colRoot: '批次', colSep: '隔膜', colVol: '电解液体积', colVolShort: '体积', colProp: '下一项测试',
      root: 'Benchmark', celgard: 'Celgard', glass: '玻璃纤维',
      cells: (n) => `${n} 个电池`, proposed: '拟定', gap: '缺口',
      chipA: 'A · 隔膜', chipB: 'B · 电解液体积', chipC: 'C · 两者交互',
      chosen: '已选', option: '在同一种隔膜内研究电解液体积',
      altLabel: '备选 · ', alt1: '寻找匹配数据', alt2: '询问两种隔膜能否采用相同的电解液体积',
    },
    rate: {
      title: '倍率性能 · Celgard · 60 µL', y: '放电比容量 (mAh g⁻¹)', yShort: '比容量 (mAh g⁻¹)', x: '循环次数',
      band: '预测区间，揭晓前已记录', replay: 'Replay', recorded: '实测', predicted: '预测区间',
      excursion: '超出预测区间',
    },
    dqdv: {
      title: 'dQ/dV 与电压 · 放电', y: 'dQ/dV (mAh V⁻¹)', x: '电压 (V)', ref: '参考',
      l1: '测试有效，结果不佳', s1: '峰位相对参考曲线偏移',
      l2: '质疑测量本身', s2: '噪声大且数据截断',
      chip: '验证者与专家',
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
const isCJK = (ch) => /[⺀-鿿＀-￯　-〿]/.test(ch);
function textW(str, size, mono = false) {
  let w = 0;
  for (const ch of str) w += isCJK(ch) ? size : size * (mono ? 0.64 : 0.56);
  return w;
}
// Greedy wrap by estimated width (spaces for Latin, characters for CJK)
function wrap(str, maxW, size, mono = false) {
  const tokens = [];
  let buf = '';
  for (const ch of str) {
    if (isCJK(ch)) { if (buf) tokens.push(buf); buf = ''; tokens.push(ch); }
    else if (ch === ' ') { buf += ch; tokens.push(buf); buf = ''; }
    else buf += ch;
  }
  if (buf) tokens.push(buf);
  const lines = [];
  let line = '';
  tokens.forEach((tk) => {
    if (line && textW((line + tk).trimEnd(), size, mono) > maxW) { lines.push(line.trimEnd()); line = tk.trimStart(); }
    else line += tk;
  });
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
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
        el, show: o.show, dim: o.dim || (() => false), dimTo: o.dimTo ?? 0.28,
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
  if (o.kind === 'gap') o.markX = o.x + o.w - 13;
  return g;
}
const link = (x1, y1, bx, y2, x2) => `M${x1} ${y1}H${bx}V${y2}H${x2}`;

function chip(parent, cx, y, label, hue, size) {
  const w = textW(label, size) + 34;
  const g = mk('g', { class: `ad-chip ad-chip--${hue}` }, parent);
  mk('rect', { x: cx - w / 2 + 0.5, y: y + 0.5, width: w - 1, height: size * 2 - 1, rx: size, class: 'ad-chip__box' }, g);
  mk('circle', { cx: cx - w / 2 + 14, cy: y + size, r: 3.5, class: 'ad-chip__dot' }, g);
  T(g, cx - w / 2 + 24, y + size + size * 0.36, label, `ad-t ad-s${size}`);
  return { g, w, left: cx - w / 2, right: cx + w / 2 };
}

function buildTree(svg, S, R, compact, vbH) {
  const t = S.tree;
  const all = () => true;
  const s1 = (s) => s >= 1;
  const s2 = (s) => s >= 2;
  const s5 = (s) => s >= 5;
  const gapText = (s) => s >= 1 && s < 5;
  const dim5 = (s) => s === 5;
  const two = compact;
  const H = compact ? 38 : 26;
  const col = compact
    ? { sep: { x: 12, w: 104 }, vol: { x: 136, w: 100 }, prop: { x: 256, w: 100 } }
    : { root: { x: 0, w: 104 }, sep: { x: 144, w: 180 }, vol: { x: 364, w: 150 }, prop: { x: 554, w: 150 } };
  const Y = compact
    ? { hdr: 40, rule: 48, cel: 100, gla: 204, v: [78, 122, 182, 226] }
    : (() => {
      // Taller mounts (1440 × 900) spread the rows instead of leaving a blank band
      const k = Math.max(1, (vbH || 390) / 390);
      const ky = (y) => 26 + (y - 26) * k;
      return { hdr: 16, rule: 26, cel: ky(65), gla: ky(153), v: [48, 82, 136, 170].map(ky), root: ky(109), k };
    })();
  const W = compact ? 360 : 720;
  svg.setAttribute('viewBox', `0 0 ${W} ${vbH || 390}`);
  const hs = compact ? 13 : 13;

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
    T(hdr, col[k].x, Y.hdr, label, `ad-m ad-s${hs} ad-hdr__label`);
    mk('line', { x1: col[k].x, x2: col[k].x + col[k].w, y1: Y.rule, y2: Y.rule, class: 'ad-hdr__rule' }, hdr);
  });
  const hdrP = R.reg(mk('g', { class: 'ad-hdr' }, g), { show: s5, enter: 'fade', at: 0.55, dur: 0.4 });
  T(hdrP, col.prop.x, Y.hdr, t.colProp, `ad-m ad-s${hs} ad-hdr__label ad-hdr__label--accent`);
  mk('line', { x1: col.prop.x, x2: col.prop.x + col.prop.w, y1: Y.rule, y2: Y.rule, class: 'ad-hdr__rule ad-hdr__rule--accent' }, hdrP);

  // Scan band (transient in step 2)
  const scanH = 34;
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
    const n = node(nodes, { x: col.vol.x, cy: gp.cy, w: col.vol.w, h: H, name: gp.name, count: t.cells(0), kind: 'gap', two });
    R.reg(n, { show: s1, enter: 'rise', at: gp.at + 0.05, dim: gp.dim });
    const mx = col.vol.x + col.vol.w - 13;
    const mg = mk('g', { class: 'ad-gapmark' }, nodes);
    const ring = mk('circle', { cx: mx, cy: gp.cy, r: 6, class: 'ad-ring ad-ring--flag' }, mg);
    mk('path', { d: `M${mx} ${gp.cy - 5}L${mx + 5} ${gp.cy}L${mx} ${gp.cy + 5}L${mx - 5} ${gp.cy}Z`, class: 'ad-gapmark__d' }, mg);
    R.reg(mg, { show: s1, enter: 'pop', at: 0.7 + i * 0.12, dur: 0.45, dim: gp.dim });
    R.pulse(ring, (s) => s >= 1 && s <= 4, i * 0.6);
    if (!compact) {
      const gt = T(nodes, volR + 10, gp.cy + 4.5, t.gap, 'ad-m ad-s13 ad-gaptext');
      R.reg(gt, { show: gapText, enter: 'fade', at: 0.8 + i * 0.1, dur: 0.35 });
    }
  });

  // Hypothesis chips (step 3)
  const cs = compact ? 14 : 13;
  const chipH = cs * 2;
  const kk = Y.k || 1;
  const bY = Y.v[3] + H / 2 + (compact ? 12 : 18 * kk);
  const midSep = col.sep.x + col.sep.w / 2;
  const midVol = col.vol.x + col.vol.w / 2;
  const bridgeY = bY + 8;
  const bracket = (x1, x2) => `M${x1} ${bY - 6}V${bY}H${x2}V${bY - 6}`;
  const chips = mk('g', {}, g);
  const regC = (el, at, enter = 'draw', dur = 0.45) => R.reg(el, { show: s2, enter, at, dur, dim: dim5 });
  regC(mk('path', { d: bracket(col.sep.x, sepR), class: 'ad-hyp ad-hyp--a ad-draw' }, chips), 0.1);
  regC(mk('path', { d: bracket(col.vol.x, volR), class: 'ad-hyp ad-hyp--b ad-draw' }, chips), 0.25);
  regC(mk('path', { d: `M${midSep} ${bY}V${bridgeY}H${midVol}V${bY}`, class: 'ad-hyp ad-hyp--c ad-draw' }, chips), 0.45, 'draw', 0.4);
  let rowC, rowA, rowB, axA, axB, cxC;
  if (compact) {
    cxC = (midSep + midVol) / 2;
    rowC = bridgeY + 12; rowA = rowC + chipH + 8; rowB = rowA + chipH + 8;
    axA = col.sep.x + 4; axB = col.vol.x + col.vol.w - 4;
  } else {
    cxC = (midSep + midVol) / 2;
    rowC = bridgeY + 12 * kk; rowA = rowC + chipH + 18 * kk; rowB = rowA;
    axA = col.sep.x + 26; axB = col.vol.x + col.vol.w - 24;
  }
  regC(mk('path', { d: `M${cxC} ${bridgeY}V${rowC}`, class: 'ad-hyp ad-hyp--c ad-draw' }, chips), 0.75, 'draw', 0.2);
  const cC = chip(chips, cxC, rowC, t.chipC, 'c', cs);
  regC(cC.g, 0.85, 'pop', 0.5);
  let cA, cB;
  if (compact) {
    const wA = textW(t.chipA, cs) + 34;
    cA = chip(chips, col.sep.x + wA / 2, rowA, t.chipA, 'a', cs);
    const wB = textW(t.chipB, cs) + 34;
    const leftB = Math.max(col.sep.x, Math.min(W - wB, axB - wB / 2));
    cB = chip(chips, leftB + wB / 2, rowB, t.chipB, 'b', cs);
  } else {
    cA = chip(chips, axA + 10, rowA, t.chipA, 'a', cs);
    cB = chip(chips, axB - 10, rowB, t.chipB, 'b', cs);
  }
  regC(mk('path', { d: `M${axA} ${bY}V${rowA}`, class: 'ad-hyp ad-hyp--a ad-draw' }, chips), 0.3, 'draw', 0.25);
  regC(mk('path', { d: `M${axB} ${bY}V${rowB}`, class: 'ad-hyp ad-hyp--b ad-draw' }, chips), 0.4, 'draw', 0.25);
  regC(cA.g, 0.5, 'pop', 0.5);
  regC(cB.g, 0.62, 'pop', 0.5);

  // Step 6: highlight one separator's branch, sketch the proposed pair
  const hl = mk('g', { class: 'ad-hl' }, g);
  const hlLinks = mk('g', {}, hl);
  mk('path', { d: dCel, class: 'ad-link ad-link--hl ad-draw' }, hlLinks);
  mk('path', { d: link(sepR, Y.cel, busB, Y.v[0], col.vol.x), class: 'ad-link ad-link--hl ad-draw' }, hlLinks);
  R.reg(hlLinks, { show: s5, enter: 'draw', at: 0.2, dur: 0.5 });
  const hlBoxes = mk('g', {}, hl);
  mk('path', { d: link(sepR, Y.cel, busB, Y.v[1], col.vol.x), class: 'ad-link ad-link--hl ad-link--dashed' }, hlBoxes);
  [[col.sep, Y.cel], [col.vol, Y.v[0]], [col.vol, Y.v[1]]].forEach(([c, cy]) => {
    mk('rect', { x: c.x - 2.5, y: cy - H / 2 - 2.5, width: c.w + 5, height: H + 5, rx: 6, class: 'ad-hl__box' }, hlBoxes);
  });
  R.reg(hlBoxes, { show: s5, enter: 'fade', at: 0.35, dur: 0.5 });
  [Y.v[0], Y.v[1]].forEach((cy, i) => {
    R.reg(mk('path', { d: `M${volR} ${cy}H${col.prop.x}`, class: 'ad-link ad-link--hl ad-link--dashed' }, hl), { show: s5, enter: 'fade', at: 0.55 + i * 0.08, dur: 0.35 });
    R.reg(node(hl, { x: col.prop.x, cy, w: col.prop.w, h: H, name: i ? '100 µL' : '60 µL', count: t.proposed, kind: 'prop', two }), { show: s5, enter: 'rise', at: 0.62 + i * 0.08 });
  });

  // Options card
  const oc = mk('g', { class: 'ad-opt' }, g);
  const ox = 0;
  const ow = compact ? W : col.prop.x + col.prop.w;
  const oy = compact ? rowB + chipH + 16 : rowA + chipH + 14 * kk;
  const ts = compact ? 14 : 14;
  const as = compact ? 13 : 13;
  const altLines = [];
  [t.alt1, t.alt2].forEach((a) => {
    wrap(t.altLabel + a, ow - 44, as).forEach((ln, k) => altLines.push({ ln, first: k === 0 }));
  });
  const oh = 30 + 10 + altLines.length * 19 + 4;
  mk('rect', { x: ox + 0.5, y: oy + 0.5, width: ow - 1, height: oh, rx: 6, class: 'ad-opt__box' }, oc);
  const dotR = mk('circle', { cx: ox + 18, cy: oy + 20, r: 5, class: 'ad-ring ad-ring--accent' }, oc);
  mk('circle', { cx: ox + 18, cy: oy + 20, r: 3.5, class: 'ad-opt__dot' }, oc);
  T(oc, ox + 32, oy + 25, t.option, `ad-t ad-s${ts} ad-opt__title`);
  if (!compact) T(oc, ox + ow - 14, oy + 25, t.chosen, 'ad-m ad-s13 ad-opt__chosen', { 'text-anchor': 'end' });
  mk('line', { x1: ox + 14, x2: ox + ow - 14, y1: oy + 38, y2: oy + 38, class: 'ad-opt__rule' }, oc);
  altLines.forEach((a, k) => {
    const tx = T(oc, ox + 32, oy + 57 + k * 19, '', `ad-t ad-s${as} ad-opt__alt`);
    if (a.first && a.ln.startsWith(t.altLabel)) {
      const l = mk('tspan', { class: 'ad-opt__altlabel' }, tx); l.textContent = t.altLabel;
      const r = mk('tspan', {}, tx); r.textContent = a.ln.slice(t.altLabel.length);
    } else tx.textContent = a.ln;
  });
  R.reg(oc, { show: s5, enter: 'rise', at: 0.8, dur: 0.6 });
  R.pulse(dotR, s5, 0.3);

  return { height: oy + oh + 2 };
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
  const DT = 0.045; // one recorded cycle per 45 ms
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

  // Recorded points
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
  let minV = 1;
  for (let i = outFrom; i < 25; i++) minV = Math.min(minV, rec(i) - 0.02);
  const exY = Math.min(yv(0.2) + (compact ? 12 : 16), L.Y1 - (compact ? 24 : 30));
  const ex1 = xs(outFrom) - 7, ex2 = xs(24) + 7;
  const exc = mk('g', { class: 'ad-exc' }, g);
  const exPath = mk('path', { d: `M${ex1} ${exY - 6}V${exY}H${ex2}V${exY - 6}`, class: 'ad-exc__b ad-draw' }, exc);
  R.reg(exPath, { show: s3, enter: 'draw', at: lastPt - 0.35, dur: 0.45 });
  const exT = T(g, (ex1 + ex2) / 2, exY + (compact ? 16 : 18), r.excursion, 'ad-m ad-s13 ad-exc__t', { 'text-anchor': 'middle' });
  R.reg(exT, { show: s3, enter: 'fade', at: lastPt - 0.15, dur: 0.4 });

  // Legend
  const lg = mk('g', { class: 'ad-legend' }, g);
  if (compact) {
    mk('circle', { cx: L.X0 + 4, cy: 266, r: 3.2, class: 'ad-pt' }, lg);
    T(lg, L.X0 + 14, 270.5, r.recorded, 'ad-t ad-s13 ad-legend__t');
    mk('rect', { x: L.X0, y: 280, width: 9, height: 12, class: 'ad-band ad-band--key' }, lg);
    T(lg, L.X0 + 14, 290.5, r.band, 'ad-t ad-s13 ad-legend__t');
  } else {
    const lx = 470;
    mk('circle', { cx: lx + 4, cy: L.xlY - 4.5, r: 3.6, class: 'ad-pt' }, lg);
    T(lg, lx + 14, L.xlY, r.recorded, 'ad-t ad-s13 ad-legend__t');
    const lx2 = lx + 26 + textW(r.recorded, 13);
    mk('rect', { x: lx2, y: L.xlY - 11, width: 10, height: 13, class: 'ad-band ad-band--key' }, lg);
    T(lg, lx2 + 16, L.xlY, r.predicted, 'ad-t ad-s13 ad-legend__t');
  }

  // Replay control (deck only)
  let btn = null;
  let glow = null;
  if (!compact) {
    const bw = textW(r.replay, 13) + 40;
    btn = mk('g', { class: 'ad-replay', role: 'button', tabindex: '-1' }, g);
    mk('rect', { x: L.W - bw + 0.5, y: 0.5, width: bw - 1, height: 25, rx: 12.5, class: 'ad-replay__box' }, btn);
    glow = mk('rect', { x: L.W - bw + 0.5, y: 0.5, width: bw - 1, height: 25, rx: 12.5, class: 'ad-replay__glow' }, btn);
    mk('path', { d: `M${L.W - bw + 14} 8L${L.W - bw + 22} 13L${L.W - bw + 14} 18Z`, class: 'ad-replay__icon' }, btn);
    T(btn, L.W - bw + 28, 17.5, r.replay, 'ad-t ad-s13 ad-replay__t');
    R.reg(glow, { show: () => false });
  }

  const fx = (tl, t0, withPoints) => {
    if (glow) {
      tl.fromTo(glow, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, t0 - 0.25);
      tl.to(glow, { autoAlpha: 0, duration: 0.5 }, t0 + N * DT + 0.1);
    }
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
  return { btn, replay: (tl) => fx(tl, 0.35, true), lastPt };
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
    chipC = { cx: (P2.X0 + P2.X1) / 2, y: 500 };
    Hh = 530;
  } else {
    W = 720; Hh = vbH;
    const dy = vbH - 390; // taller mounts give the plots the extra height
    P1 = { X0: 50, X1: 330, Y0: 40, Y1: 226 + dy, tY: 18, yl: 30, xlY: 254 + dy, labY: 290 + dy, subY: 311 + dy, ls: 13 };
    P2 = { ...P1, X0: 420, X1: 700, yl: 400 };
    chipC = { cx: (P2.X0 + P2.X1) / 2, y: 350 + dy };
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
    T(g, P.X0 - (compact ? 40 : 50) + (compact ? 0 : 0), P.tY, d.title, 'ad-t ad-s13 ad-plot-title');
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
  R.reg(T(g, refPk[0] + 10, refPk[1] + 8, d.ref, 'ad-m ad-s13 ad-reflabel'), { show: s4, enter: 'fade', at: 0.45, dur: 0.4 });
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

  // Arrow to the verifier and expert chip
  const ax = compact ? chipC.cx : P2.X0 - 50 + 8;
  const ay0 = P2.subY + 9;
  const cw = textW(d.chip, 14) + 44;
  const ccx = compact ? chipC.cx : P2.X0 - 50 + cw / 2;
  const arr = mk('path', { d: `M${ax} ${ay0}V${chipC.y - 3}`, class: 'ad-arrow ad-draw' }, g);
  R.reg(arr, { show: s4, enter: 'draw', at: 0.95, dur: 0.25 });
  const head = mk('path', { d: `M${ax - 4} ${chipC.y - 8}L${ax} ${chipC.y - 3}L${ax + 4} ${chipC.y - 8}`, class: 'ad-arrow' }, g);
  R.reg(head, { show: s4, enter: 'fade', at: 1.15, dur: 0.2 });
  const cg = mk('g', { class: 'ad-vchip' }, g);
  const ring = mk('rect', { x: ccx - cw / 2, y: chipC.y, width: cw, height: 28, rx: 14, class: 'ad-vchip__ring' }, cg);
  mk('rect', { x: ccx - cw / 2 + 0.5, y: chipC.y + 0.5, width: cw - 1, height: 27, rx: 13.5, class: 'ad-vchip__box' }, cg);
  const gx = ccx - cw / 2 + 16;
  mk('circle', { cx: gx, cy: chipC.y + 10.5, r: 3, class: 'ad-vchip__g' }, cg);
  mk('path', { d: `M${gx - 5.5} ${chipC.y + 21}a5.5 5 0 0 1 11 0`, class: 'ad-vchip__g' }, cg);
  T(cg, gx + 12, chipC.y + 19, d.chip, 'ad-t ad-s14 ad-vchip__t');
  R.reg(cg, { show: s4, enter: 'pop', at: 1.1, dur: 0.45 });
  R.pulse(ring, s4, 0);
}

/* =========================================================================
   Frame (app chrome + views) and notes
   ========================================================================= */
function buildFrame(S, R, { compact, only, vbH, withFoot }) {
  const frame = h('div', 'ad__frame');
  const bar = h('div', 'ad__bar', frame);
  if (!compact) h('span', 'ad__app mono', bar, S.app);
  const tabs = h('div', 'ad__tabs', bar);
  const tabEls = S.tabs.map((label) => h('span', 'ad__tab', tabs, label));
  if (!compact) {
    const c = h('span', 'ad__cells mono', bar);
    h('span', 'ad__cells-k', c, S.cells);
    h('span', 'ad__cells-v', c, '259');
  }
  const body = h('div', 'ad__body', frame);
  const views = {};
  let rate = null;
  let tree = null;
  (only ? [only] : VIEWS).forEach((key) => {
    const svg = mk('svg', { class: `ad__view ad__view--${key}`, 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet', focusable: 'false' }, body);
    if (key === 'tree') tree = buildTree(svg, S, R, compact, vbH);
    if (key === 'rate') rate = buildRate(svg, S, R, compact, compact ? undefined : vbH);
    if (key === 'dqdv') buildDqdv(svg, S, R, compact, compact ? undefined : vbH);
    views[key] = svg;
  });
  if (withFoot) {
    const foot = h('div', 'ad__foot', frame);
    h('span', 'tag tag--illustration', foot, S.tag);
    h('span', 'ad__foot-t', foot, S.foot);
  }
  return { frame, views, tabEls, rate, tree };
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
      refs.tabEls.forEach((t, i) => t.classList.toggle('is-active', VIEWS[i] === v));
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
        if (k === v1) t.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: rm ? 0.3 : 0.5, ease: 'power2.out' }, v0 && !rm ? 0.12 : 0);
        else if (k === v0) t.to(el, { autoAlpha: 0, duration: 0.3, ease: 'power2.out' }, 0);
      });
      refs.tabEls.forEach((tb, i) => tb.classList.toggle('is-active', VIEWS[i] === v1));
      R.items.forEach((it) => {
        const a0 = alphaOf(it, from), a1 = alphaOf(it, to);
        if (a0 === a1) return;
        if (a0 === 0) {
          const at = rm || dir < 0 ? (rm ? 0 : 0.15) : it.at;
          if (isHTML(it.el)) t.set(it.el, { display: '' }, at);
          if (rm || dir < 0) t.fromTo(it.el, { autoAlpha: 0 }, { autoAlpha: a1, duration: rm ? 0.3 : 0.45 }, at);
          else enterAnim(t, it, a1);
        } else if (a1 === 0) {
          t.to(it.el, { autoAlpha: 0, duration: isHTML(it.el) ? 0.2 : 0.3, ease: 'power2.out' }, 0);
          if (isHTML(it.el)) t.set(it.el, { display: 'none' }, 0.2);
        }
        else t.to(it.el, { autoAlpha: a1, duration: 0.5, ease: 'power2.out' }, rm ? 0 : 0.2);
      });
      if (dir > 0 && !rm) (R.trans[to] || []).forEach((fn) => fn(t));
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
      F.capStep.textContent = S.stepOf(s + 1, STEPS);
      F.capTitle.textContent = S.steps[s].title;
      F.capText.textContent = S.steps[s].text;
      F.ticks.forEach((tk, i) => { tk.classList.toggle('is-on', i <= s); tk.classList.toggle('is-cur', i === s); });
      if (!gsap) return;
      capTw?.kill(); capTw = null;
      gsap.killTweensOf([F.capTitle, F.capText]);
      if (animate) capTw = gsap.fromTo([F.capTitle, F.capText], { autoAlpha: 0, y: rm ? 0 : 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06 });
      else gsap.set([F.capTitle, F.capText], { autoAlpha: 1, y: 0 });
    }

    function go(to, { from = step, dir = 1, animate = false } = {}) {
      tl?.kill(); tl = null;
      stopIdle();
      if (!F) return;
      if (!animate || !gsap) {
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
      root.setAttribute('aria-label', S.summary);
      const R = makeReg();
      const wrapEl = h('div', 'ad');
      const refs = buildFrame(S, R, { compact: false, withFoot: true, vbH });
      wrapEl.appendChild(refs.frame);

      const rail = h('aside', 'ad__rail', wrapEl);
      const cap = h('div', 'viz-caption ad__cap', rail);
      cap.setAttribute('aria-live', 'polite');
      const capStep = h('span', 'viz-caption__step', cap);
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
          let at = 0.95 + i * 0.1;
          if (k === 2) at = 0.8 + i * 0.1;
          if (k === 3) at = i === 0 ? 0.85 : (refs.rate ? refs.rate.lastPt + 0.1 : 2.8);
          if (k === 4) at = 1.1;
          if (k === 5) at = 1.0;
          R.reg(li, { show: (s) => s >= k, enter: 'rise', at, dur: 0.5 });
        });
      });

      root.replaceChildren(wrapEl);
      F = { R, refs, capStep, capTitle, capText, ticks };

      const btn = refs.rate?.btn;
      if (btn) {
        btn.addEventListener('click', () => {
          if (step !== 3 || !gsap || rm) return;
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
      root.setAttribute('aria-label', S.summary);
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
        h('span', 'viz-caption__title', cap, S.steps[s].title);
        h('span', 'viz-caption__text', cap, S.steps[s].text);
        const R = makeReg();
        const v = viewFor(s);
        const vbH = v === 'tree' ? (s < 2 ? 252 : s < 5 ? 382 : null) : null;
        const refs = buildFrame(S, R, { compact: true, only: v, vbH });
        li.appendChild(refs.frame);
        if (v === 'tree' && s === 5) {
          // fit the viewBox to the content height measured from the options card
          const svg = refs.views.tree;
          const vb = svg.getAttribute('viewBox').split(' ');
          svg.setAttribute('viewBox', `0 0 ${vb[2]} ${Math.ceil(refs.tree.height)}`);
        }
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
