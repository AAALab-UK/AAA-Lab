// js/viz/levels.js: panel #ladder, 4 steps (brief 3.2).
// A four rung ladder in reading order, L1 at the top. The active level expands into a
// stage with a small looping SVG vignette and its caption; completed levels
// stay lit, levels above are dim. On the last step a bracket marks L1 to L3
// as context and L4 as the project focus.
// The closing line and the fine print live in the panel's text column
// (index.html), so they are not repeated here.

const STRINGS = {
  en: {
    summary: 'Four capabilities illustrate the research context. Automated execution, linked data and closed-loop optimisation lead to the question of how agents could test competing explanations.',
    tag: 'Illustration',
    levels: [
      { name: 'Automated execution', text: 'Robots assemble and test cells to a plan fixed in advance.' },
      { name: 'Linked data and analysis', text: 'Linked sample records help researchers compare cycling data across batches.' },
      { name: 'Closed loop optimisation', text: 'An optimiser picks the next recipe to move a chosen metric towards a chosen target.' },
      { name: 'Autonomous discovery', text: 'Agents propose competing explanations, choose the tests that distinguish them and revise the question when the evidence warrants it.' },
    ],
    today: 'Laboratory context',
    proposal: 'AAA Lab focus',
    v: {
      plan: 'Plan',
      voltage: 'Voltage (V)',
      capacity: 'Capacity (mAh g⁻¹)',
      cathode: 'Cathode',
      separator: 'Separator',
      electrolyte: 'Electrolyte',
      p1: 'Parameter 1',
      p2: 'Parameter 2',
      target: 'Target',
      refuted: 'Reassess',
      newQ: 'New question',
    },
  },
  zh: {
    summary: '图中列出自动执行、数据关联与分析、闭环优化、自主科学发现四种能力。AAA Lab 关注智能体如何检验相互竞争的解释。',
    tag: '示意',
    levels: [
      { name: '自动化执行', text: '机器人按照事先确定的方案组装并测试电池。' },
      { name: '数据关联与分析', text: '把读数与样本记录关联起来，研究者就能跨批次比较循环数据。' },
      { name: '闭环优化', text: '优化器选择下一个配方，使选定的指标向选定的目标靠近。' },
      { name: '自主科学发现', text: '智能体提出相互竞争的解释，选择可以区分它们的测试，并在证据需要时修正问题本身。' },
    ],
    today: '实验室背景',
    proposal: 'AAA Lab 研究重点',
    v: {
      plan: '方案',
      voltage: '电压 (V)',
      capacity: '容量 (mAh g⁻¹)',
      cathode: '正极',
      separator: '隔膜',
      electrolyte: '电解液',
      p1: '参数 1',
      p2: '参数 2',
      target: '目标',
      refuted: '待复核',
      newQ: '新的问题',
    },
  },
};

const STEPS = 4;
const VB_W = 384;       // vignette viewBox
const VB_H = 220;
const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function svgText(parent, x, y, str, cls, extra = {}) {
  const t = svgEl('text', { x, y, class: cls, ...extra }, parent);
  t.textContent = str;
  return t;
}
function div(cls, text) {
  const e = document.createElement('div');
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function span(cls, text) {
  const e = document.createElement('span');
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const pts = (arr) => arr.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L');

/* ------------------------------------------------------------------------
   Vignettes. Each returns { reset(), final(), loop() -> timeline }.
   viewBox 0 0 384 220 (VB_W x VB_H), labels are real SVG text whose
   rendered size is pinned in CSS through --lv-u (see updateUnits).
   ------------------------------------------------------------------------ */

// L1: a gantry places cells into a tray, strictly in order.
function vGantry(svg, T, g) {
  svgEl('line', { x1: 14, y1: 28, x2: 370, y2: 28, class: 'lv-v-rail' }, svg);
  svgEl('line', { x1: 14, y1: 22, x2: 14, y2: 34, class: 'lv-v-rail' }, svg);
  svgEl('line', { x1: 370, y1: 22, x2: 370, y2: 34, class: 'lv-v-rail' }, svg);
  // feeder
  svgEl('rect', { x: 16, y: 90, width: 40, height: 100, rx: 9, class: 'lv-v-frame' }, svg);
  [112, 140, 168].forEach((y) => svgEl('circle', { cx: 36, cy: y, r: 11, class: 'lv-v-cell is-stock' }, svg));
  // tray
  svgEl('rect', { x: 78, y: 90, width: 290, height: 100, rx: 12, class: 'lv-v-frame' }, svg);
  const slots = [];
  const cells = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 6; c++) {
      const x = 113 + c * 44;
      const y = 112 + r * 28;
      svgEl('circle', { cx: x, cy: y, r: 11, class: 'lv-v-slot' }, svg);
      cells.push(svgEl('circle', { cx: x, cy: y, r: 11, class: 'lv-v-cell' }, svg));
      slots.push({ x, y });
    }
  }
  // plan strip: one tick per slot, filled in order
  svgText(svg, 16, 213, T.plan, 'lv-v-label');
  const lit = [];
  const tx0 = 106;
  const tStep = (338 - 106 - 9) / 17;
  for (let i = 0; i < 18; i++) {
    const x = tx0 + i * tStep;
    svgEl('line', { x1: x, y1: 209, x2: x + 9, y2: 209, class: 'lv-v-tick' }, svg);
    lit.push(svgEl('line', { x1: x, y1: 209, x2: x + 9, y2: 209, class: 'lv-v-tick is-lit' }, svg));
  }
  const target = svgEl('circle', { cx: slots[0].x, cy: slots[0].y, r: 16, class: 'lv-v-target' }, svg);
  // carriage, arm and gripper
  const car = svgEl('g', {}, svg);
  svgEl('rect', { x: -18, y: 19, width: 36, height: 18, rx: 4, class: 'lv-v-car' }, car);
  const armG = svgEl('g', { transform: 'translate(0 37)' }, car);
  const arm = svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 39, class: 'lv-v-arm' }, armG);
  const grip = svgEl('g', {}, car);
  svgEl('path', { d: 'M-14 76 H14 M-14 76 V95 M14 76 V95', class: 'lv-v-grip' }, grip);
  const held = svgEl('circle', { cx: 0, cy: 88, r: 11, class: 'lv-v-cell is-held' }, grip);
  const FEED_X = 36;
  const FEED_Y = 112;

  const reset = () => {
    g.set(cells, { opacity: 0 });
    g.set(lit, { opacity: 0 });
    g.set([held, target], { opacity: 0 });
    g.set(car, { x: FEED_X });
    g.set(arm, { scaleY: 1, transformOrigin: '50% 0%' });
    g.set(grip, { y: 0 });
  };
  const final = () => {
    reset();
    g.set(cells, { opacity: 1 });
    g.set(lit, { opacity: 1 });
    g.set(car, { x: slots[17].x });
  };
  const down = (tl, y, d) => {
    const dy = y - 88;
    tl.to(arm, { scaleY: (39 + dy) / 39, duration: d, ease: 'power2.out' })
      .to(grip, { y: dy, duration: d, ease: 'power2.out' }, '<');
  };
  const up = (tl, d) => {
    tl.to(arm, { scaleY: 1, duration: d, ease: 'power2.in' })
      .to(grip, { y: 0, duration: d, ease: 'power2.in' }, '<');
  };
  const loop = () => {
    reset();
    const tl = g.timeline({ repeat: -1, repeatDelay: 0.4 });
    tl.set(cells, { opacity: 0 }).set(lit, { opacity: 0 }).set(car, { x: FEED_X });
    slots.forEach((s, i) => {
      tl.set(target, { attr: { cx: s.x, cy: s.y } })
        .to(target, { opacity: 1, duration: 0.18 });
      if (i > 0) tl.to(car, { x: FEED_X, duration: 0.28, ease: 'power2.inOut' }, '<');
      down(tl, FEED_Y, 0.13);
      tl.set(held, { opacity: 1 });
      up(tl, 0.11);
      tl.to(car, { x: s.x, duration: 0.34, ease: 'power3.inOut' });
      down(tl, s.y, 0.13);
      tl.set(held, { opacity: 0 })
        .set(cells[i], { opacity: 1 })
        .set(lit[i], { opacity: 1 })
        .to(target, { opacity: 0, duration: 0.15 });
      up(tl, 0.11);
    });
    tl.to(car, { x: FEED_X, duration: 0.5, ease: 'power3.inOut' }, '+=0.6')
      .to([...cells, ...lit], { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, '+=0.4');
    return tl;
  };
  return { reset, final, loop };
}

// L2: charge and discharge curves, cycle after cycle, linked to metadata chips.
function vGcd(svg, T, g) {
  const X0 = 44, X1 = 240, Y0 = 14, Y1 = 172;
  const gx = [1, 2, 3].map((i) => X0 + ((X1 - X0) * i) / 4);
  const gy = [1, 2, 3].map((i) => Y0 + ((Y1 - Y0) * i) / 4);
  gy.forEach((y) => svgEl('line', { x1: X0, y1: y, x2: X1, y2: y, class: 'lv-v-grid' }, svg));
  gx.forEach((x) => svgEl('line', { x1: x, y1: Y0, x2: x, y2: Y1, class: 'lv-v-grid' }, svg));
  svgEl('path', { d: `M${X0} ${Y0} V${Y1} H${X1}`, class: 'lv-v-axis' }, svg);
  gx.forEach((x) => svgEl('line', { x1: x, y1: Y1, x2: x, y2: Y1 + 5, class: 'lv-v-axis' }, svg));
  gy.forEach((y) => svgEl('line', { x1: X0 - 5, y1: y, x2: X0, y2: y, class: 'lv-v-axis' }, svg));
  svgText(svg, 24, (Y0 + Y1) / 2, T.voltage, 'lv-v-label', { 'text-anchor': 'middle', transform: `rotate(-90 24 ${(Y0 + Y1) / 2})` });
  svgText(svg, (X0 + X1) / 2, 200, T.capacity, 'lv-v-label', { 'text-anchor': 'middle' });

  const W = X1 - X0 - 8;
  const vy = (v) => Y1 - 6 - v * (Y1 - Y0 - 14);
  const chargeV = (u) => 0.16 + 0.42 * u + 0.17 * (1 - Math.exp(-16 * u)) + 0.22 * Math.pow(u, 9);
  const dischargeV = (u) => 0.94 - 0.33 * u - 0.1 * (1 - Math.exp(-16 * u)) - 0.36 * Math.pow(u, 10);
  const pointAt = (k, kind, u) => {
    const c = 1 - 0.075 * k;
    return [X0 + 2 + u * c * W, vy(kind === 'c' ? chargeV(u) : dischargeV(u))];
  };
  const curve = (k, kind) => {
    const p = [];
    for (let i = 0; i <= 48; i++) p.push(pointAt(k, kind, i / 48));
    return 'M' + pts(p);
  };
  const N = 4;
  const ch = [];
  const dis = [];
  for (let k = 0; k < N; k++) {
    ch.push(svgEl('path', { d: curve(k, 'c'), pathLength: 1, class: 'lv-v-curve' }, svg));
    dis.push(svgEl('path', { d: curve(k, 'd'), pathLength: 1, class: 'lv-v-curve is-dis' }, svg));
  }
  // chips and connectors
  const chipY = [42, 94, 146];
  const CX = 254, CW = 126;
  const anchors = [['c', 0.86], ['d', 0.5], ['c', 0.3]];
  const conns = [];
  const dots = [];
  const chips = [];
  [T.cathode, T.separator, T.electrolyte].forEach((label, i) => {
    conns.push(svgEl('path', { d: '', pathLength: 1, class: 'lv-v-conn' }, svg));
    dots.push(svgEl('circle', { cx: 0, cy: 0, r: 2.5, class: 'lv-v-dot' }, svg));
    const chip = svgEl('g', { class: 'lv-v-chip' }, svg);
    svgEl('rect', { x: CX, y: chipY[i] - 14, width: CW, height: 28, rx: 14 }, chip);
    svgText(chip, CX + CW / 2, chipY[i], label, '', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    chips.push(chip);
  });
  const connD = (k, i) => {
    const [kind, u] = anchors[i];
    const [px, py] = pointAt(k, kind, u);
    const cy = chipY[i];
    return { d: `M${CX} ${cy} C ${(CX + px) / 2 + 10} ${cy}, ${px + 18} ${py}, ${px} ${py}`, px, py };
  };
  const setConns = (k) => conns.forEach((c, i) => {
    const { d, px, py } = connD(k, i);
    c.setAttribute('d', d);
    dots[i].setAttribute('cx', px);
    dots[i].setAttribute('cy', py);
  });

  const reset = () => {
    g.set([...ch, ...dis], { strokeDashoffset: 1, opacity: 1 });
    g.set(conns, { strokeDashoffset: 1, opacity: 1 });
    g.set(dots, { opacity: 0 });
    g.set(chips, { opacity: 0.5 });
    setConns(0);
  };
  const final = () => {
    reset();
    g.set([...ch, ...dis], { strokeDashoffset: 0 });
    g.set([...ch.slice(0, N - 1), ...dis.slice(0, N - 1)], { opacity: 0.3 });
    setConns(N - 1);
    g.set(conns, { strokeDashoffset: 0 });
    g.set([...dots, ...chips], { opacity: 1 });
  };
  const loop = () => {
    reset();
    const tl = g.timeline({ repeat: -1, repeatDelay: 0.3 });
    tl.set([...ch, ...dis], { strokeDashoffset: 1, opacity: 1 });
    for (let k = 0; k < N; k++) {
      if (k > 0) tl.to([ch[k - 1], dis[k - 1]], { opacity: 0.3, duration: 0.5, ease: 'power1.out' });
      tl.to(ch[k], { strokeDashoffset: 0, duration: 0.95, ease: 'power1.inOut' }, k > 0 ? '<' : '>');
      tl.to(dis[k], { strokeDashoffset: 0, duration: 0.95, ease: 'power1.inOut' });
      tl.call(setConns, [k])
        .set(conns, { strokeDashoffset: 1, opacity: 1 })
        .to(conns, { strokeDashoffset: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' })
        .to(chips, { opacity: 1, duration: 0.3, stagger: 0.08 }, '<')
        .to(dots, { opacity: 1, duration: 0.25, stagger: 0.08 }, '<0.25');
      if (k < N - 1) {
        tl.to([...conns, ...dots], { opacity: 0, duration: 0.35 }, '+=0.7')
          .to(chips, { opacity: 0.5, duration: 0.35 }, '<');
      }
    }
    tl.to([...ch, ...dis, ...conns, ...dots], { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, '+=1.8')
      .to(chips, { opacity: 0.5, duration: 0.6 }, '<');
    return tl;
  };
  return { reset, final, loop };
}

// L3: a contour map, samples converge on the optimum.
function vContour(svg, T, g, uid) {
  const FX = 34, FY = 8, FW = 334, FH = 180;
  const clipId = `lv-clip-${uid}`;
  const defs = svgEl('defs', {}, svg);
  const cp = svgEl('clipPath', { id: clipId }, defs);
  svgEl('rect', { x: FX, y: FY, width: FW, height: FH, rx: 8 }, cp);
  const cg = svgEl('g', { 'clip-path': `url(#${clipId})` }, svg);
  const O = [262, 70];
  const rot = -0.35;
  [16, 34, 55, 78, 104, 134, 168].forEach((R, i) => {
    const p = [];
    for (let j = 0; j <= 72; j++) {
      const th = (j / 72) * Math.PI * 2;
      const wob = 1 + 0.07 * Math.sin(3 * th + i * 0.9) + 0.04 * Math.cos(2 * th - i);
      const ex = Math.cos(th) * R * 1.4 * wob;
      const ey = Math.sin(th) * R * 0.82 * wob;
      p.push([O[0] + ex * Math.cos(rot) - ey * Math.sin(rot), O[1] + ex * Math.sin(rot) + ey * Math.cos(rot)]);
    }
    const c = svgEl('path', { d: 'M' + pts(p) + 'Z', class: 'lv-v-contour' }, cg);
    c.style.opacity = String(Math.max(0.25, 1 - i * 0.12));
  });
  svgEl('rect', { x: FX, y: FY, width: FW, height: FH, rx: 8, class: 'lv-v-frame' }, svg);
  // target
  svgEl('line', { x1: O[0] - 9, y1: O[1], x2: O[0] + 9, y2: O[1], class: 'lv-v-cross' }, svg);
  svgEl('line', { x1: O[0], y1: O[1] - 9, x2: O[0], y2: O[1] + 9, class: 'lv-v-cross' }, svg);
  svgEl('circle', { cx: O[0], cy: O[1], r: 3, class: 'lv-v-opt' }, svg);
  svgText(svg, O[0] + 14, O[1] - 12, T.target, 'lv-v-label is-accent');
  svgText(svg, FX + FW, 212, T.p1, 'lv-v-label', { 'text-anchor': 'end' });
  svgText(svg, 22, FY + FH, T.p2, 'lv-v-label', { transform: `rotate(-90 22 ${FY + FH})` });
  // samples
  const P = [[56, 172], [136, 164], [104, 120], [194, 136], [218, 96], [246, 84], [257, 74]];
  const segs = [];
  for (let i = 1; i < P.length; i++) {
    segs.push(svgEl('line', { x1: P[i - 1][0], y1: P[i - 1][1], x2: P[i][0], y2: P[i][1], pathLength: 1, class: 'lv-v-seg' }, svg));
  }
  const dots = P.map(([x, y]) => svgEl('circle', { cx: x, cy: y, r: 4, class: 'lv-v-pt' }, svg));
  const ring = svgEl('circle', { cx: P[0][0], cy: P[0][1], r: 9, class: 'lv-v-ring' }, svg);

  const reset = () => {
    g.set(dots, { opacity: 0, scale: 0, transformOrigin: '50% 50%' });
    g.set(segs, { strokeDashoffset: 1, opacity: 1 });
    g.set(ring, { opacity: 0, scale: 1, transformOrigin: '50% 50%' });
  };
  const final = () => {
    reset();
    g.set(segs, { strokeDashoffset: 0 });
    g.set(dots, { opacity: 0.5, scale: 1 });
    g.set(dots[dots.length - 1], { opacity: 1 });
    ring.setAttribute('cx', P[P.length - 1][0]);
    ring.setAttribute('cy', P[P.length - 1][1]);
    g.set(ring, { opacity: 0.7 });
  };
  const loop = () => {
    reset();
    const tl = g.timeline({ repeat: -1, repeatDelay: 0.3 });
    tl.set(dots, { opacity: 0, scale: 0 }).set(segs, { strokeDashoffset: 1, opacity: 1 });
    P.forEach(([x, y], i) => {
      if (i > 0) {
        tl.to(dots[i - 1], { opacity: 0.5, duration: 0.3 }, '+=0.25')
          .to(segs[i - 1], { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, '<');
      }
      tl.to(dots[i], { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' })
        .set(ring, { attr: { cx: x, cy: y } }, '<')
        .fromTo(ring, { scale: 0.4, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 0.8, ease: 'power2.out' }, '<');
    });
    tl.to(ring, { scale: 1, opacity: 0.7, duration: 0.4 })
      .to([...dots, ...segs, ring], { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, '+=1.8');
    return tl;
  };
  return { reset, final, loop };
}

// L4: a hypothesis tree prunes, regrows and loops back to a changed question.
function vTree(svg, T, g) {
  const NR = 16;
  const R = [192, 192];
  const H = [[84, 106], [192, 92], [300, 106]];
  const branchD = ([x, y]) => `M${R[0]} ${R[1] - NR} C ${R[0]} ${R[1] - 52}, ${x} ${y + 46}, ${x} ${y + NR}`;
  const branches = H.map((h) => svgEl('path', { d: branchD(h), pathLength: 1, class: 'lv-v-branch' }, svg));
  const refBranch = svgEl('path', { d: branchD(H[1]), class: 'lv-v-branch is-refuted' }, svg);
  // new branch from H2 to H4
  const H4 = [282, 30];
  const newBranch = svgEl('path', { d: `M${H[1][0] + 12} ${H[1][1] - 11} C ${H[1][0] + 34} ${H[1][1] - 38}, ${H4[0] - 46} ${H4[1]}, ${H4[0] - NR} ${H4[1]}`, pathLength: 1, class: 'lv-v-branch is-new' }, svg);
  // loop arrow back to the root
  const loopP = svgEl('path', { d: `M${H4[0] + NR} ${H4[1]} C 366 34, 370 190, ${R[0] + 22} ${R[1] + 2}`, pathLength: 1, class: 'lv-v-loop' }, svg);
  const head = svgEl('path', { d: `M${R[0] + 32} ${R[1] - 4} L${R[0] + 21} ${R[1] + 2} L${R[0] + 32} ${R[1] + 8}`, class: 'lv-v-loophead' }, svg);

  const node = (x, y, label, cls = '') => {
    const n = svgEl('g', { class: `lv-v-node ${cls}` }, svg);
    svgEl('circle', { cx: x, cy: y, r: NR }, n);
    svgText(n, x, y, label, '', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
    return n;
  };
  const nodes = H.map(([x, y], i) => node(x, y, `H${i + 1}`));
  const refMark = svgEl('g', { class: 'lv-v-refmark' }, svg);
  svgEl('circle', { cx: H[1][0], cy: H[1][1], r: NR }, refMark);
  svgEl('path', { d: `M${H[1][0] - 6} ${H[1][1] - 6} L${H[1][0] + 6} ${H[1][1] + 6} M${H[1][0] + 6} ${H[1][1] - 6} L${H[1][0] - 6} ${H[1][1] + 6}` }, refMark);
  const refLabel = svgText(svg, H[1][0] - 22, H[1][1] - 22, T.refuted, 'lv-v-label is-danger', { 'text-anchor': 'end' });
  const n4 = node(H4[0], H4[1], 'H4', 'is-new');
  const root = svgEl('g', { class: 'lv-v-node is-root' }, svg);
  svgEl('circle', { cx: R[0], cy: R[1], r: NR + 1 }, root);
  const qA = svgText(root, R[0], R[1], 'Q', '', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  const qB = svgText(root, R[0], R[1], 'Q′', 'is-accent', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  const pulse = svgEl('circle', { cx: R[0], cy: R[1], r: NR + 1, class: 'lv-v-ring' }, svg);
  const newQ = svgText(svg, R[0] - 26, R[1], T.newQ, 'lv-v-label is-accent', { 'text-anchor': 'end', 'dominant-baseline': 'central' });

  const reset = () => {
    g.set([...branches, newBranch, loopP], { strokeDashoffset: 1, opacity: 1 });
    g.set([...nodes, n4], { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
    g.set([refBranch, refMark, refLabel, head, qB, pulse, newQ], { opacity: 0 });
    g.set(qA, { opacity: 1 });
    g.set(pulse, { scale: 1, transformOrigin: '50% 50%' });
  };
  const final = () => {
    reset();
    g.set([...branches, newBranch, loopP], { strokeDashoffset: 0 });
    g.set(branches[1], { opacity: 0 });
    g.set([...nodes, n4], { opacity: 1, scale: 1 });
    g.set(nodes[1], { opacity: 0.35 });
    g.set([refBranch, refMark, refLabel, head, qB, newQ], { opacity: 1 });
    g.set(qA, { opacity: 0 });
  };
  const loop = () => {
    reset();
    const tl = g.timeline({ repeat: -1, repeatDelay: 0.3 });
    tl.set([...branches, newBranch, loopP], { strokeDashoffset: 1, opacity: 1 })
      .set([...nodes, n4], { opacity: 0, scale: 0.4 })
      .set([refBranch, refMark, refLabel, head, qB, newQ], { opacity: 0 })
      .set(qA, { opacity: 1 });
    branches.forEach((b, i) => {
      tl.to(b, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 0.3 + i * 0.18)
        .to(nodes[i], { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, 0.95 + i * 0.18);
    });
    tl.to(branches[1], { opacity: 0, duration: 0.5 }, '+=0.7')
      .to(refBranch, { opacity: 1, duration: 0.5 }, '<')
      .to(nodes[1], { opacity: 0.35, duration: 0.5 }, '<')
      .to(refMark, { opacity: 1, duration: 0.4 }, '<0.1')
      .to(refLabel, { opacity: 1, duration: 0.4 }, '<0.1')
      .to(newBranch, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, '+=0.5')
      .to(n4, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, '-=0.15')
      .to(loopP, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut' }, '+=0.35')
      .to(head, { opacity: 1, duration: 0.2 }, '-=0.1')
      .to(qA, { opacity: 0, duration: 0.35 })
      .to([qB, newQ], { opacity: 1, duration: 0.35 }, '<')
      .fromTo(pulse, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 2, duration: 1, ease: 'power2.out' }, '<');
    tl.to([...nodes, n4, refBranch, refMark, refLabel, head, newQ, ...branches, newBranch, loopP], { opacity: 0, duration: 0.6, ease: 'power1.inOut' }, '+=2.2')
      .to(qB, { opacity: 0, duration: 0.6 }, '<')
      .to(qA, { opacity: 1, duration: 0.6 }, '<');
    return tl;
  };
  return { reset, final, loop };
}

const VIGS = [vGantry, vGcd, vContour, vTree];

/* ------------------------------------------------------------------------ */

export default {
  init(root, ctx) {
    const g = ctx.gsap;
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    const uid = Math.random().toString(36).slice(2, 8);
    let lang = STRINGS[ctx.lang] ? ctx.lang : 'en';
    let step = flow ? STEPS - 1 : 0;
    let active = false;
    let tl = null;
    let vtl = null;
    let vigStep = -1;
    let S = 300;
    let RH = 44, G = 8; // collapsed row height and gap, in CSS pixels
    let E = null; // element refs

    function build() {
      const T = STRINGS[lang];
      root.replaceChildren();
      root.setAttribute('role', 'group');
      root.setAttribute('aria-label', T.summary);
      const wrap = div(`lv${flow ? ' lv--flow' : ''}`);
      const stack = div('lv-stack');
      wrap.append(stack);
      const rail = div('lv-rail');
      const railLit = div('lv-rail is-lit');
      if (!flow) stack.append(rail, railLit);
      const rows = [], boxes = [], heads = [], stages = [], vigs = [], figs = [], caps = [], svgs = [];
      for (let k = 0; k < STEPS; k++) {
        if (flow && k === 0) stack.append(div('lv-group', T.today));
        if (flow && k === 3) stack.append(div('lv-group is-proposal', T.proposal));
        const L = T.levels[k];
        const row = div('lv-row');
        row.dataset.k = String(k);
        const box = div('lv-box');
        const head = div('lv-head');
        head.append(span('lv-dot'), span('lv-idx', `L${k + 1}`), span('lv-name', L.name));
        const stage = div('lv-stage');
        const fig = div('lv-fig');
        const svg = svgEl('svg', { viewBox: `0 0 ${VB_W} ${VB_H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' }, fig);
        const cap = div('lv-cap viz-caption');
        const capTop = div('lv-cap-top');
        capTop.append(span('viz-caption__step', `${k + 1} / ${STEPS}`), span('tag tag--illustration', T.tag));
        cap.append(capTop, span('viz-caption__text', L.text));
        stage.append(fig, cap);
        row.append(box, head, stage);
        stack.append(row);
        rows[k] = row; boxes[k] = box; heads[k] = head; stages[k] = stage;
        figs[k] = fig; caps[k] = cap; svgs[k] = svg;
        vigs[k] = VIGS[k](svg, T.v, g, uid);
      }
      let brk = null;
      if (!flow) {
        brk = {
          today: div('lv-brk'),
          prop: div('lv-brk is-proposal'),
          todayLabel: div('lv-brk-label', T.today),
          propLabel: div('lv-brk-label is-proposal', T.proposal),
        };
        stack.append(brk.today, brk.prop, brk.todayLabel, brk.propLabel);
      }
      root.append(wrap);
      E = { wrap, stack, rail, railLit, rows, boxes, heads, stages, vigs, brk, figs, caps, svgs };
      vigs.forEach((v) => v.final());
      vigStep = -1;
    }

    // SVG text is sized in rendered pixels: --lv-u converts px to viewBox units
    function updateUnits() {
      if (!E) return;
      E.svgs.forEach((svg) => {
        const r = svg.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const scale = Math.min(r.width / VB_W, r.height / VB_H);
        svg.style.setProperty('--lv-u', String(1 / scale));
      });
    }

    // The active stage fills the mount: collapsed rows stay slim, the
    // vignette (full row width) takes whatever height the caption leaves.
    function measure() {
      if (!E) return;
      if (flow) { updateUnits(); return; }
      const r = E.wrap.getBoundingClientRect();
      const H = r.height;
      const compact = H < 520;
      RH = compact ? 34 : 44;
      G = compact ? 4 : 8;
      E.wrap.classList.toggle('lv--compact', compact);
      E.wrap.classList.toggle('lv--narrow', r.width < 480);
      E.wrap.style.setProperty('--lv-rh', `${RH}px`);
      const style = getComputedStyle(E.stages[0]);
      const stagePad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.rowGap);
      const capHs = E.caps.map((c) => c.getBoundingClientRect().height);
      const capH = Math.max(...capHs);
      const avail = H - 4 * RH - 3 * G;
      // Reserve all caption lines first, even when the user enlarges text.
      const figH = Math.max(0, avail - stagePad - capH);
      S = figH + stagePad + capH;
      const total = 4 * RH + 3 * G + S;
      E.stack.style.top = `${Math.max(0, (H - total) / 2)}px`;
      E.stack.style.height = `${total}px`;
      // a shorter caption leaves its vignette more height
      E.figs.forEach((f, k) => { f.style.height = `${figH + capH - capHs[k]}px`; });
      E.stages.forEach((st) => { st.style.height = `${S}px`; });
      E.boxes.forEach((b) => { b.style.height = `${RH + S}px`; });
      updateUnits();
    }

    const positions = (a) => {
      const ys = [];
      let y = 0;
      for (let k = 0; k < STEPS; k++) { ys[k] = y; y += (k === a ? RH + S : RH) + G; }
      return ys;
    };

    // L1 is the top row; the lit part of the rail runs from L1 down to the current level
    function geometry(a) {
      const ys = positions(a);
      const top = ys[0] + RH / 2;
      const bottom = ys[3] + RH / 2;
      const litEnd = ys[a] + RH / 2;
      const f = positions(3); // bracket geometry is for the last step
      return {
        ys,
        rail: { y: top, scaleY: (bottom - top) / 100 },
        lit: { y: top, scaleY: Math.max(0.001, (litEnd - top) / 100) },
        today: { top: f[0] + 8, height: f[2] + RH - 8 - (f[0] + 8) },
        prop: { top: f[3] + 8, height: RH + S - 16 },
        todayLabelTop: (f[0] + f[2] + RH) / 2 - 8,
        propLabelTop: f[3] + RH / 2 - 8,
      };
    }

    function setClasses(a) {
      E.rows.forEach((row, k) => {
        row.classList.toggle('is-done', k < a);
        row.classList.toggle('is-current', k === a);
        row.classList.toggle('is-ahead', k > a);
        if (k === a) row.setAttribute('aria-current', 'step');
        else row.removeAttribute('aria-current');
      });
    }

    function placeBrackets(geo) {
      const b = E.brk;
      Object.assign(b.today.style, { top: `${geo.today.top}px`, height: `${geo.today.height}px` });
      Object.assign(b.prop.style, { top: `${geo.prop.top}px`, height: `${geo.prop.height}px` });
      b.todayLabel.style.top = `${geo.todayLabelTop}px`;
      b.propLabel.style.top = `${geo.propLabelTop}px`;
    }

    function setInstant(a) {
      const geo = geometry(a);
      setClasses(a);
      E.rows.forEach((row, k) => g.set(row, { y: geo.ys[k] }));
      E.boxes.forEach((b, k) => g.set(b, { autoAlpha: k === a ? 1 : 0 }));
      E.stages.forEach((st, k) => g.set(st, { autoAlpha: k === a ? 1 : 0, y: 0 }));
      g.set(E.heads, { opacity: 1, y: 0 });
      g.set(E.rail, { y: geo.rail.y, scaleY: geo.rail.scaleY, transformOrigin: '50% 0%' });
      g.set(E.railLit, { y: geo.lit.y, scaleY: geo.lit.scaleY, transformOrigin: '50% 0%' });
      placeBrackets(geo);
      const b = E.brk;
      g.set([b.today, b.prop], { autoAlpha: a === 3 ? 1 : 0, scaleY: 1, transformOrigin: '50% 50%' });
      g.set([b.todayLabel, b.propLabel], { autoAlpha: a === 3 ? 1 : 0, x: 0 });
      g.set(E.stack, { opacity: 1 });
    }

    function stopVig() { vtl?.kill(); vtl = null; }
    function startVig(a) {
      stopVig();
      vigStep = a;
      const v = E.vigs[a];
      if (rm || flow || !active) { v.final(); return; }
      vtl = v.loop();
    }

    function killTl() { tl?.kill(); tl = null; }

    function place(a, { animate = false, dir = 1 } = {}) {
      killTl();
      const prev = step;
      step = a;
      if (flow) return;
      if (!animate) {
        setInstant(a);
        if (vigStep !== a || (active && !vtl && !rm)) startVig(a);
        return;
      }
      if (rm) {
        tl = g.timeline();
        tl.to(E.stack, { opacity: 0, duration: 0.2, ease: 'power1.out' })
          .add(() => { setInstant(a); startVig(a); g.set(E.stack, { opacity: 0 }); })
          .to(E.stack, { opacity: 1, duration: 0.3, ease: 'power1.in' });
        return;
      }
      const geo = geometry(a);
      setClasses(a);
      placeBrackets(geo);
      stopVig();
      E.vigs[a].reset();
      tl = g.timeline();
      E.rows.forEach((row, k) => tl.to(row, { y: geo.ys[k], duration: 0.9, ease: 'power3.out' }, 0));
      E.boxes.forEach((b, k) => { if (k !== a) tl.to(b, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 0); });
      E.stages.forEach((st, k) => { if (k !== a) tl.to(st, { autoAlpha: 0, duration: 0.25, ease: 'power1.out' }, 0); });
      tl.to(E.boxes[a], { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.12)
        .fromTo(E.stages[a], { autoAlpha: 0, y: 14 * dir }, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'expo.out' }, 0.3)
        .to(E.rail, { y: geo.rail.y, scaleY: geo.rail.scaleY, duration: 0.9, ease: 'power3.out' }, 0)
        .to(E.railLit, { y: geo.lit.y, scaleY: geo.lit.scaleY, duration: 0.9, ease: 'power3.out' }, 0)
        .add(() => { if (active) startVig(a); else E.vigs[a].final(); }, 0.35);
      const b = E.brk;
      if (a === 3) {
        tl.fromTo([b.today, b.prop], { autoAlpha: 0, scaleY: 0.2 }, { autoAlpha: 1, scaleY: 1, duration: 0.8, ease: 'expo.out', stagger: 0.12 }, 0.75)
          .fromTo([b.todayLabel, b.propLabel], { autoAlpha: 0, x: 8 }, { autoAlpha: 1, x: 0, duration: 0.7, ease: 'expo.out', stagger: 0.12 }, 0.9);
      } else if (prev === 3) {
        tl.to([b.today, b.prop, b.todayLabel, b.propLabel], { autoAlpha: 0, duration: 0.25 }, 0);
      } else {
        g.set([b.today, b.prop, b.todayLabel, b.propLabel], { autoAlpha: 0 });
      }
    }

    function intro() {
      killTl();
      tl = g.timeline();
      // reading order: L1 first
      const order = [0, 1, 2, 3].map((k) => E.heads[k]);
      tl.fromTo(order, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07 }, 0.1)
        .fromTo(E.boxes[step], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, 0.3)
        .fromTo(E.stages[step], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'expo.out' }, 0.4)
        .fromTo(E.railLit, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.3);
    }

    build();
    measure();
    if (!flow) setInstant(step);

    // caption heights change once the web fonts arrive
    document.fonts?.ready?.then(() => {
      if (!E) return;
      measure();
      if (!flow && !tl) setInstant(step);
    });

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      let last = '';
      ro = new ResizeObserver(() => {
        const r = E.wrap.getBoundingClientRect();
        const key = `${Math.round(r.width)}x${Math.round(r.height)}`;
        if (key === last) return;
        last = key;
        measure();
        if (flow) return;
        killTl();
        setInstant(step);
      });
      ro.observe(root);
    }

    return {
      steps: STEPS,
      enter({ direction = 1, step: s = 0, immediate } = {}) {
        active = true;
        if (flow) return;
        measure();
        place(s, { animate: false });
        startVig(s);
        if (direction > 0 && !immediate && !rm) intro();
      },
      goToStep(i, { direction = 1, immediate } = {}) {
        if (flow) return;
        const jump = Math.abs(i - step) > 1;
        place(i, { animate: !immediate && !jump, dir: direction });
      },
      leave() {
        active = false;
        killTl();
        stopVig();
        if (!flow) { setInstant(step); E.vigs[step].final(); }
      },
      setLang(next) {
        if (!STRINGS[next] || next === lang) return;
        lang = next;
        killTl();
        stopVig();
        build();
        measure();
        if (!flow) { setInstant(step); startVig(step); }
      },
      destroy() {
        killTl();
        stopVig();
        ro?.disconnect();
        root.replaceChildren();
      },
    };
  },
};
