// js/viz/memory-arms.js
// Panel `measure` (storyboard 3.9, second half). An experimental design
// diagram, not a results chart: nothing here encodes an outcome.
//   0  Three comparison groups as identical lanes under a shared header chip;
//      only the memory stack differs (1, 2 and 4 slabs).
//   1  A baseline lane (a single agent with the full record) joins; every
//      lane's output passes through a mask that strips the group labels and
//      converges on an expert unaware of the method. Two notes from the
//      proposal appear beneath. Idle: tokens drift from lanes to the expert.

const STRINGS = {
  en: {
    tag: 'Illustration',
    summary: 'Design of the memory comparison. With the same model, tools and budget, three groups differ only in what they remember: successes only; successes and failures; successes, failures, decision records and corrections. A single agent with the full record is the baseline. The outputs of all four pass through a mask that hides which group produced them, and an expert unaware of the method scores each one. Whole batches would be reserved for evaluation, and avoidable repeats and expert interventions tracked.',
    chip: 'Same model · same tools · same budget',
    group: (i) => `Group ${i}`,
    baselineTag: 'Baseline',
    lanes: [
      ['Successes only'],
      ['Successes and failures'],
      ['Successes, failures,', 'decision records', 'and corrections'],
      ['A single agent', 'with the full record'],
    ],
    mask: 'Labels hidden',
    expert: ['Expert, unaware', 'of the method'],
    notes: ['Whole batches reserved for evaluation', 'Avoidable repeats and expert interventions tracked'],
    steps: [
      { title: 'Three groups, one varied factor', text: 'Same model, tools and budget. Only what each group remembers would differ.' },
      { title: 'A baseline and a blind expert', text: 'A single agent with the full record would be the baseline. An expert unaware of the method would score each agent.' },
    ],
  },
  zh: {
    tag: '示意',
    summary: '记忆对照实验的设计。在相同模型、工具和预算下，三组 Agent 只在记住的内容上不同：只有成功记录；成功与失败记录；成功、失败、决策记录与更正。拥有完整记录的单个 Agent 作为基线。四者的输出都经过一道遮罩，隐去来自哪一组，再由不知所用方法的专家逐一评分。整批样本留作评估，并记录可避免的重复与专家介入。',
    chip: '同一模型 · 同一工具 · 同一预算',
    group: (i) => `第 ${i} 组`,
    baselineTag: '基线',
    lanes: [
      ['只有成功记录'],
      ['成功与失败记录'],
      ['成功、失败、决策记录与更正'],
      ['拥有完整记录的单个 Agent'],
    ],
    mask: '隐去组别',
    expert: ['不知所用方法', '的专家'],
    notes: ['整批样本留作评估', '记录可避免的重复与专家介入'],
    steps: [
      { title: '三组对照，只变一个因素', text: '模型、工具和预算都相同，只有各组记住的内容不同。' },
      { title: '基线与盲评专家', text: '拥有完整记录的单个 Agent 作为基线。不知所用方法的专家为每个 Agent 评分。' },
    ],
  },
};

const STEPS = 2;
const NS = 'http://www.w3.org/2000/svg';

// Geometry (viewBox 520 x 388)
const VB_W = 520;
const VB_H = 388;
const LANE_Y = [46, 130, 214, 306];
const LANE_H = 76;
const LANE_X = 8;
const LANE_W = 322;
const PORT_X = LANE_X + LANE_W;
const GLYPH_X = 34;
const STACK_X = 62;
const LABEL_X = 140;
const MASK_X = 352;
const MASK_W = 16;
const EXPERT = [452, 212];
const STEP0_SHIFT = { x: 91, y: 46 };
// memory slab kinds per lane (bottom to top): s successes, f failures,
// d decision records, c corrections
const STACKS = [['s'], ['s', 'f'], ['s', 'f', 'd', 'c'], ['s', 'f', 'd', 'c']];
const SLAB_PITCH = 13;
const SLAB_W = 56;
const SLAB_D = 10;

function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export default {
  init(root, ctx) {
    const G = ctx.gsap;
    if (!G) throw new Error('memory-arms needs GSAP');
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    let lang = ctx.lang === 'zh' ? 'zh' : 'en';
    let step = flow ? STEPS - 1 : 0;
    let tl = null;
    let idle = null;
    let active = false;
    const loose = new Set();

    /* ---------------- DOM ---------------- */
    root.classList.add('ma');
    if (flow) root.classList.add('ma--flow');
    root.setAttribute('role', 'figure');
    root.innerHTML = `
      <div class="ma__top"><span class="tag tag--illustration" data-k="tag"></span></div>
      <div class="ma__stage"></div>
      <ul class="ma__notes" role="list">
        <li class="caption-4 mono"><span class="ma__note-mark" aria-hidden="true"></span><span data-note="0"></span></li>
        <li class="caption-4 mono"><span class="ma__note-mark" aria-hidden="true"></span><span data-note="1"></span></li>
      </ul>
      <div class="viz-caption ma__caption" ${flow ? 'hidden' : ''}>
        <span class="viz-caption__step" data-cap-step></span>
        <span class="viz-caption__title" data-cap-title></span>
        <span class="viz-caption__text" data-cap-text></span>
      </div>
      ${flow ? '<ol class="viz-steps ma__steps"></ol>' : ''}`;
    const stage = root.querySelector('.ma__stage');
    const notes = root.querySelector('.ma__notes');
    const capStep = root.querySelector('[data-cap-step]');
    const capTitle = root.querySelector('[data-cap-title]');
    const capText = root.querySelector('[data-cap-text]');
    const stepsList = root.querySelector('.ma__steps');

    const s = svg('svg', { viewBox: `0 0 ${VB_W} ${VB_H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' }, stage);
    const uid = Math.random().toString(36).slice(2, 7);
    const defs = svg('defs', {}, s);
    const hatch = svg('pattern', { id: `ma-hatch-${uid}`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'ma-hatch' }, hatch);
    const glow = svg('radialGradient', { id: `ma-glow-${uid}`, cx: '50%', cy: '50%', r: '50%' }, defs);
    svg('stop', { offset: '0%', class: 'ma-stop', 'stop-opacity': '0.28' }, glow);
    svg('stop', { offset: '100%', class: 'ma-stop', 'stop-opacity': '0' }, glow);

    // Converging links sit beneath everything else
    const linksG = svg('g', { class: 'ma-links' }, s);
    const links = LANE_Y.map((y0) => {
      const y = y0 + LANE_H / 2;
      const ex = EXPERT[0] - 30;
      return svg('path', { class: 'ma-link', d: `M${PORT_X} ${y} H${MASK_X + MASK_W} C${MASK_X + 50} ${y} ${ex - 30} ${EXPERT[1]} ${ex} ${EXPERT[1]}`, pathLength: 1 }, linksG);
    });

    // Lanes group (shifted to the centre in step 0)
    const lanesG = svg('g', { class: 'ma-lanes' }, s);
    const chip = svg('g', { class: 'ma-chip' }, lanesG);
    const chipRect = svg('rect', { x: 0, y: 6, height: 24, rx: 12, class: 'ma-chip__box' }, chip);
    const chipText = svg('text', { x: LANE_X + LANE_W / 2, y: 22.5, 'text-anchor': 'middle', class: 'ma-t ma-t--chip' }, chip);

    const lanes = LANE_Y.map((y0, i) => {
      const base = i === 3;
      const g = svg('g', { class: `ma-lane${base ? ' ma-lane--base' : ''}` }, lanesG);
      const frame = svg('rect', { x: LANE_X, y: y0, width: LANE_W, height: LANE_H, rx: 12, class: 'ma-lane__frame' }, g);
      // agent glyph
      const gp = svg('g', { transform: `translate(${GLYPH_X} ${y0 + LANE_H / 2})` }, g);
      const glyph = svg('g', { class: 'ma-agent' }, gp);
      svg('circle', { r: 18, class: 'ma-agent__ring' }, glyph);
      if (base) {
        svg('circle', { r: 6, class: 'ma-agent__node' }, glyph);
      } else {
        svg('path', { d: 'M0 -7 L-7 5 L7 5 Z', class: 'ma-agent__tie' }, glyph);
        [[0, -7], [-7, 5], [7, 5]].forEach(([x, y]) => svg('circle', { cx: x, cy: y, r: 3.6, class: 'ma-agent__node' }, glyph));
      }
      // memory stack
      const slabBase = y0 + LANE_H - 12;
      const slabs = STACKS[i].map((kind, k) => {
        const pos = svg('g', { transform: `translate(${STACK_X} ${slabBase - k * SLAB_PITCH})` }, g);
        const sl = svg('g', { class: `ma-slab ma-slab--${kind}` }, pos);
        svg('polygon', { points: `0,-6 ${SLAB_W},-6 ${SLAB_W + SLAB_D},-14 ${SLAB_D},-14`, class: 'ma-slab__top' }, sl);
        svg('rect', { x: 0, y: -6, width: SLAB_W, height: 6, class: 'ma-slab__front' }, sl);
        svg('path', { d: `M${SLAB_W} 0 L${SLAB_W + SLAB_D} -8 L${SLAB_W + SLAB_D} -14`, class: 'ma-slab__side' }, sl);
        return sl;
      });
      // labels
      const idx = svg('text', { x: LABEL_X, y: 0, class: `ma-t ma-t--idx${base ? ' ma-t--base' : ''}` }, g);
      const l1 = svg('text', { x: LABEL_X, y: 0, class: 'ma-t ma-t--lane' }, g);
      const l2 = svg('text', { x: LABEL_X, y: 0, class: 'ma-t ma-t--lane' }, g);
      const l3 = svg('text', { x: LABEL_X, y: 0, class: 'ma-t ma-t--lane' }, g);
      const port = svg('circle', { cx: PORT_X, cy: y0 + LANE_H / 2, r: 3, class: 'ma-port' }, g);
      return { g, frame, glyph, slabs, idx, lines: [l1, l2, l3], port, y0 };
    });
    const baseLane = lanes[3];

    // Mask
    const maskG = svg('g', { class: 'ma-mask' }, s);
    const maskRect = svg('rect', { x: MASK_X, y: LANE_Y[0], width: MASK_W, height: LANE_Y[3] + LANE_H - LANE_Y[0], rx: 2, fill: `url(#ma-hatch-${uid})`, class: 'ma-mask__box' }, maskG);
    const maskText = svg('text', { x: MASK_X, y: LANE_Y[0] - 9, class: 'ma-t ma-t--mask' }, maskG);

    // Expert
    const expPos = svg('g', { transform: `translate(${EXPERT[0]} ${EXPERT[1]})` }, s);
    const expert = svg('g', { class: 'ma-expert' }, expPos);
    const expGlow = svg('circle', { r: 64, fill: `url(#ma-glow-${uid})` }, expert);
    svg('circle', { r: 28, class: 'ma-expert__ring' }, expert);
    svg('circle', { cx: 0, cy: -7, r: 7, class: 'ma-expert__line' }, expert);
    svg('path', { d: 'M-12 15 a12 11 0 0 1 24 0', class: 'ma-expert__line' }, expert);
    svg('rect', { x: -10.5, y: -10, width: 21, height: 5, rx: 2.5, class: 'ma-expert__band' }, expert);
    const expT1 = svg('text', { x: 0, y: 50, 'text-anchor': 'middle', class: 'ma-t ma-t--expert' }, expPos);
    const expT2 = svg('text', { x: 0, y: 67, 'text-anchor': 'middle', class: 'ma-t ma-t--expert' }, expPos);

    // Tokens for the idle drift (identity shape before the mask, plain dot after)
    const tokG = svg('g', { class: 'ma-tokens' }, s);
    maskG.parentNode.appendChild(maskG); // mask above the tokens
    const SHAPES = [
      (g) => svg('circle', { r: 3.4 }, g),
      (g) => svg('rect', { x: -3, y: -3, width: 6, height: 6 }, g),
      (g) => svg('path', { d: 'M0 -4 L3.8 3 L-3.8 3 Z' }, g),
      (g) => svg('rect', { x: -2.8, y: -2.8, width: 5.6, height: 5.6, transform: 'rotate(45)' }, g),
    ];
    const tokens = Array.from({ length: 10 }, () => {
      const g = svg('g', { class: 'ma-token' }, tokG);
      const shapes = SHAPES.map((fn) => { const e = fn(g); e.setAttribute('class', 'ma-token__id'); return e; });
      const dot = svg('circle', { r: 2.6, class: 'ma-token__dot' }, g);
      return { g, shapes, dot };
    });

    /* ---------------- strings ---------------- */
    const laneLines = (i) => STRINGS[lang].lanes[i];
    function layoutLaneText(i) {
      const L = lanes[i];
      const S = STRINGS[lang];
      const lines = laneLines(i);
      L.idx.textContent = i === 3 ? S.baselineTag : S.group(i + 1);
      const LH = 16;
      const block = 14 + lines.length * LH;
      const top = L.y0 + LANE_H / 2 - block / 2;
      L.idx.setAttribute('y', top + 10);
      L.lines.forEach((t, k) => {
        t.textContent = lines[k] || '';
        t.setAttribute('y', top + 14 + (k + 1) * LH - 3);
      });
    }
    function applyStrings() {
      const S = STRINGS[lang];
      root.setAttribute('aria-label', S.summary);
      root.querySelector('[data-k="tag"]').textContent = S.tag;
      chipText.textContent = S.chip;
      let w = 0;
      try { w = chipText.getComputedTextLength(); } catch (e) { w = 0; }
      if (!w) w = S.chip.length * (lang === 'zh' ? 12.5 : 7.6);
      const cw = w + 32;
      chipRect.setAttribute('width', cw);
      chipRect.setAttribute('x', LANE_X + LANE_W / 2 - cw / 2);
      lanes.forEach((_, i) => layoutLaneText(i));
      maskText.textContent = S.mask;
      expT1.textContent = S.expert[0];
      expT2.textContent = S.expert[1] || '';
      root.querySelector('[data-note="0"]').textContent = S.notes[0];
      root.querySelector('[data-note="1"]').textContent = S.notes[1];
      if (flow) {
        stepsList.innerHTML = S.steps.map((st, i) => `
          <li class="viz-caption"><span class="viz-caption__step">${i + 1} / ${STEPS}</span>
          <span class="viz-caption__title">${st.title}</span><span class="viz-caption__text">${st.text}</span></li>`).join('');
      } else {
        capStep.textContent = `${step + 1} / ${STEPS}`;
        capTitle.textContent = S.steps[step].title;
        capText.textContent = S.steps[step].text;
      }
    }

    /* ---------------- state ---------------- */
    const o0 = { svgOrigin: '0 0' };
    const groupLanes = lanes.slice(0, 3);
    const allSlabs = groupLanes.flatMap((l) => l.slabs);
    const laneText = (l) => [l.idx, ...l.lines];

    function applyState(st) {
      const one = st === 1;
      G.set(tokens.map((t) => t.g), { autoAlpha: 0 });
      G.set(lanesG, { x: one ? 0 : STEP0_SHIFT.x, y: one ? 0 : STEP0_SHIFT.y });
      G.set(chip, { autoAlpha: 1, y: 0 });
      groupLanes.forEach((l) => {
        G.set([l.frame, l.port, ...laneText(l)], { autoAlpha: 1, x: 0 });
        G.set(l.glyph, { autoAlpha: 1, scale: 1, ...o0 });
        G.set(l.slabs, { autoAlpha: 1, y: 0 });
        G.set(l.slabs.map((sl) => sl.querySelector('.ma-slab__top')), { opacity: 1 });
      });
      G.set(baseLane.g, { autoAlpha: one ? 1 : 0, y: 0 });
      G.set([baseLane.frame, baseLane.port, ...laneText(baseLane)], { autoAlpha: 1, x: 0 });
      G.set(baseLane.glyph, { autoAlpha: 1, scale: 1, ...o0 });
      G.set(baseLane.slabs, { autoAlpha: 1, y: 0 });
      G.set(groupLanes.map((l) => l.port), { autoAlpha: 1 });
      G.set(links, { strokeDashoffset: one ? 0 : 1, autoAlpha: one ? 1 : 0 });
      G.set(maskG, { autoAlpha: one ? 1 : 0 });
      G.set(maskRect, { scaleY: 1, svgOrigin: `${MASK_X + MASK_W / 2} ${(LANE_Y[0] + LANE_Y[3] + LANE_H) / 2}` });
      G.set(expert, { autoAlpha: one ? 1 : 0, scale: 1, ...o0 });
      G.set(expGlow, { autoAlpha: 1 });
      G.set([expT1, expT2], { autoAlpha: one ? 1 : 0, y: 0 });
      G.set(notes, { autoAlpha: flow || one ? 1 : 0, y: 0 });
    }

    /* ---------------- transitions ---------------- */
    function introLanes(t, at = 0) {
      t.set(lanesG, { x: STEP0_SHIFT.x, y: STEP0_SHIFT.y }, at);
      t.fromTo(chip, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, at);
      groupLanes.forEach((l, i) => {
        const a = at + 0.15 + i * 0.12;
        t.fromTo(l.frame, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, a);
        t.fromTo(l.glyph, { autoAlpha: 0, scale: 0.5, ...o0 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, a + 0.1);
        t.fromTo(laneText(l), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }, a + 0.15);
        t.fromTo(l.port, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, a + 0.3);
      });
      // slabs drop in and settle, lane by lane, bottom to top
      t.set(allSlabs, { autoAlpha: 0, y: -30 }, at);
      groupLanes.forEach((l, i) => {
        t.to(l.slabs, { autoAlpha: 1, duration: 0.25, stagger: 0.11 }, at + 0.55 + i * 0.2);
        t.to(l.slabs, { y: 0, duration: 0.75, ease: 'back.out(2.2)', stagger: 0.11 }, at + 0.55 + i * 0.2);
      });
      return t;
    }

    function transition(from, to) {
      const t = G.timeline({ onComplete: () => { applyState(to); startIdle(); } });
      const mo = { svgOrigin: `${MASK_X + MASK_W / 2} ${(LANE_Y[0] + LANE_Y[3] + LANE_H) / 2}` };
      if (from === 0 && to === 1) {
        t.to(lanesG, { x: 0, y: 0, duration: 1.0, ease: 'expo.inOut' }, 0);
        t.set(baseLane.g, { autoAlpha: 1 }, 0.55);
        t.fromTo(baseLane.frame, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, 0.6);
        t.fromTo(baseLane.glyph, { autoAlpha: 0, scale: 0.5, ...o0 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(1.8)' }, 0.7);
        t.fromTo(laneText(baseLane), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }, 0.75);
        t.fromTo(baseLane.slabs, { autoAlpha: 0, y: -30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.08 }, 0.8);
        t.fromTo(baseLane.port, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 1.0);
        t.set(maskG, { autoAlpha: 1 }, 0.9);
        t.fromTo(maskRect, { scaleY: 0, ...mo }, { scaleY: 1, duration: 0.8, ease: 'expo.out' }, 0.9);
        t.fromTo(maskText, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 1.2);
        t.set(links, { autoAlpha: 1, strokeDashoffset: 1 }, 1.0);
        t.to(links, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.07 }, 1.05);
        t.fromTo(expert, { autoAlpha: 0, scale: 0.5, ...o0 }, { autoAlpha: 1, scale: 1, duration: 0.8, ease: 'expo.out' }, 1.55);
        t.fromTo([expT1, expT2], { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, 1.7);
        t.fromTo(notes, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 1.8);
      } else if (from === 1 && to === 0) {
        t.to([notes, expT1, expT2], { autoAlpha: 0, duration: 0.3 }, 0);
        t.to(expert, { autoAlpha: 0, scale: 0.7, duration: 0.35, ease: 'power2.in' }, 0);
        t.to(links, { strokeDashoffset: 1, duration: 0.45, ease: 'power2.in' }, 0);
        t.to(maskRect, { scaleY: 0, duration: 0.45, ease: 'power2.in', ...mo }, 0.05);
        t.to(maskText, { autoAlpha: 0, duration: 0.25 }, 0);
        t.to(baseLane.g, { autoAlpha: 0, y: 12, duration: 0.4, ease: 'power2.in' }, 0.1);
        t.to(lanesG, { x: STEP0_SHIFT.x, y: STEP0_SHIFT.y, duration: 0.9, ease: 'expo.inOut' }, 0.3);
      }
      return t;
    }

    /* ---------------- idle ---------------- */
    let tokIdx = 0;
    function drift(lane) {
      const tok = tokens[(tokIdx++) % tokens.length];
      const path = links[lane];
      const len = path.getTotalLength();
      tok.shapes.forEach((e, k) => { e.style.display = k === lane ? '' : 'none'; });
      const pr = { t: 0 };
      const place = () => {
        const p = path.getPointAtLength(pr.t * len);
        tok.g.setAttribute('transform', `translate(${p.x} ${p.y})`);
        const past = p.x > MASK_X + MASK_W / 2;
        tok.shapes[lane].style.opacity = past ? 0 : 1;
        tok.dot.style.opacity = past ? 1 : 0;
      };
      const t = G.timeline({ onComplete: () => loose.delete(t) });
      loose.add(t);
      t.call(place)
        .fromTo(tok.g, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0)
        .to(pr, { t: 1, duration: 5.2, ease: 'none', onUpdate: place }, 0)
        .to(tok.g, { autoAlpha: 0, duration: 0.6 }, 4.7);
      return t;
    }
    function stopIdle() {
      idle?.kill(); idle = null;
      loose.forEach((t) => t.kill()); loose.clear();
    }
    function startIdle() {
      stopIdle();
      if (!active || rm || flow) return;
      if (step === 0) {
        // a soft light passes up each memory stack in turn
        idle = G.timeline({ repeat: -1, delay: 1.2, repeatDelay: 2.2 });
        groupLanes.forEach((l, i) => {
          const tops = l.slabs.map((sl) => sl.querySelector('.ma-slab__top'));
          idle.to(tops, { opacity: 0.45, duration: 0.35, ease: 'sine.inOut', yoyo: true, repeat: 1, stagger: 0.12 }, i * 0.5);
        });
      } else {
        let lane = 0;
        const order = [0, 2, 1, 3];
        idle = G.timeline({ repeat: -1, delay: 0.4 });
        idle.call(() => { drift(order[lane % 4]); lane++; }).to({}, { duration: 1.5 });
      }
    }

    /* ---------------- render ---------------- */
    function killAll() {
      if (tl) { tl.kill(); tl = null; }
      stopIdle();
    }
    function render(to, { animate = false, from = step, intro = false } = {}) {
      killAll();
      step = to;
      applyStrings();
      if (!animate) { applyState(to); startIdle(); return; }
      if (rm) {
        applyState(to);
        tl = G.timeline({ onComplete: startIdle });
        tl.fromTo(s, { opacity: 0.2 }, { opacity: 1, duration: 0.4, ease: 'power1.out' });
        return;
      }
      G.set(s, { opacity: 1 });
      if (intro) {
        applyState(0);
        tl = G.timeline({ onComplete: () => { applyState(0); startIdle(); } });
        introLanes(tl, 0.1);
        return;
      }
      applyState(from);
      tl = transition(from, to);
    }

    applyStrings();
    applyState(step);

    return {
      steps: STEPS,
      enter({ direction, step: st, immediate }) {
        active = true;
        if (flow) { applyStrings(); applyState(STEPS - 1); return; }
        if (direction > 0 && st === 0 && !immediate) render(0, { animate: true, intro: true });
        else render(st, { animate: false });
      },
      goToStep(i, { immediate } = {}) {
        if (flow) return;
        const from = step;
        if (i === from && !immediate) return;
        render(i, { animate: !immediate, from });
      },
      leave() {
        active = false;
        killAll();
        G.set(s, { opacity: 1 });
        applyState(step);
      },
      setLang(next) {
        lang = next === 'zh' ? 'zh' : 'en';
        applyStrings();
      },
      destroy() {
        active = false;
        killAll();
        root.classList.remove('ma', 'ma--flow');
        root.replaceChildren();
      },
    };
  },
};
