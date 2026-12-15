// js/viz/failure-fork.js: the opening question (brief 3.1), 2 steps.
// Step 0: one coin cell runs a short cycling trace, the trace collapses and
//         the cell is flagged "Run failed".
// Step 1: three paths branch from the failed cell to three destinations;
//         then a slow pulse travels down each path in turn, as if weighing
//         them. Hover or focus a destination to highlight its path.

const STRINGS = {
  en: {
    tag: 'Illustration',
    summary: 'Illustration: a coin cell runs a cycling test, its voltage trace collapses and the run is flagged as failed. Three paths branch from it: repeat it, change the formulation, or question the measurement.',
    failed: 'Run failed',
    running: 'Running',
    legendOk: 'Normal cycling',
    legendFail: 'Failure',
    axisY: 'Voltage',
    axisX: 'Time',
    dests: [
      { title: 'Repeat it', gloss: 'Same recipe, a new cell, to see whether the failure repeats.' },
      { title: 'Change the formulation', gloss: 'A new recipe, treating the failure as evidence against the old one.' },
      { title: 'Question the measurement', gloss: 'Check the instrument and the assembly before blaming the chemistry.' },
    ],
    steps: [
      { title: 'One run fails', text: 'Partway through cycling, the voltage trace collapses. The record shows what happened, not what to do next.' },
      { title: 'Three ways forward', text: 'Each choice is defensible. A research agent would have to say which one it chose, and why.' },
    ],
  },
  zh: {
    tag: '示意',
    summary: '示意：一颗扣式电池进行循环测试，电压曲线突然崩塌，这次运行被标记为失败。由此分出三条路径：重复一次、调整配方，或质疑测量本身。',
    failed: '运行失败',
    running: '运行中',
    legendOk: '正常循环',
    legendFail: '失效',
    axisY: '电压',
    axisX: '时间',
    dests: [
      { title: '重复一次', gloss: '配方不变，换一颗新电池，看失败是否重现。' },
      { title: '调整配方', gloss: '换一个新配方，把这次失败当作否定旧配方的证据。' },
      { title: '质疑测量本身', gloss: '先检查仪器和组装，再归咎于化学体系。' },
    ],
    steps: [
      { title: '一次运行失败', text: '循环进行到一半，电压曲线骤然崩塌。记录写下了发生了什么，却没有说明下一步该做什么。' },
      { title: '三条可行的路', text: '每一条都说得通。研究 Agent 需要说明它选择了哪一条，以及为什么。' },
    ],
  },
};
const STEPS = 2;
const PULSE_SEG = 0.09; // pulse length as a fraction of the path (pathLength = 1)

// Custom line glyphs, 24 × 24, 1.5 stroke
const GLYPHS = [
  // Repeat: a loop arrow round a small cell
  '<path d="M19.5 9.2A8 8 0 1 0 20 13.4"/><path d="M20.2 4.8v4.6h-4.6"/><circle cx="12" cy="12" r="2.6"/>',
  // Change the formulation: a flask with a new level and a swap mark
  '<path d="M9.5 3.5h5M10.5 3.5v5.2L5.3 18a1.6 1.6 0 0 0 1.4 2.5h10.6a1.6 1.6 0 0 0 1.4-2.5l-5.2-9.3V3.5"/><path d="M7.6 14.5h8.8"/>',
  // Question the measurement: a dial with its needle
  '<path d="M4 16.5a8 8 0 1 1 16 0"/><path d="M12 16.5l3.6-4.6"/><circle cx="12" cy="16.5" r="1.3"/><path d="M6.6 11.2l1 .8M12 8.2v1.2M17.4 11.2l-1 .8"/>',
];

// ---------------------------------------------------------------- trace
// A schematic voltage trace: five charge/discharge cycles with a slight fade,
// then the sixth collapses partway through charge. No values, no ticks.
function buildTrace() {
  const top = 8, base = 88;
  const yv = (v) => +(base - v * (base - top)).toFixed(2);
  const charge = (u) => 0.18 + 0.2 * (1 - Math.exp(-10 * u)) + 0.42 * u + 0.2 * Math.pow(u, 10);
  const discharge = (u) => 1 - (charge(u) - 0.18);
  const pts = [];
  let x = 4;
  const N = 16;
  pts.push([x, yv(0.18)]);
  for (let k = 0; k < 5; k++) {
    const half = (40 * (1 - 0.05 * k)) / 2;
    const vmax = 1 - 0.025 * k;
    for (let i = 1; i <= N; i++) { const u = i / N; pts.push([x + half * u, yv(charge(u) * vmax)]); }
    x += half;
    for (let i = 1; i <= N; i++) { const u = i / N; pts.push([x + half * u, yv(discharge(u) * vmax)]); }
    x += half;
  }
  // Sixth cycle: charge, then the collapse
  const half = 15;
  const stopU = 0.45;
  const ghost = [];
  for (let i = 1; i <= N; i++) {
    const u = i / N;
    const p = [x + half * u, yv(charge(u) * 0.875)];
    if (u <= stopU + 1e-6) pts.push(p);
    if (u >= stopU - 1e-6) ghost.push(p);
  }
  const [cx, cy] = pts[pts.length - 1];
  for (let i = 1; i <= N; i++) { const u = i / N; ghost.push([x + half + half * u, yv(discharge(u) * 0.875)]); }
  // Collapse: a near vertical fall to the floor, then a dead, faintly noisy line
  const fail = [[cx, cy], [cx + 1.6, yv(0.1)], [cx + 3, yv(0.03)]];
  let fx = cx + 3;
  let s = 3;
  while (fx < 236) { fx += 3; s = (s * 9301 + 49297) % 233280; fail.push([Math.min(236, fx), yv(0.03 + (s / 233280 - 0.5) * 0.02)]); }
  const d = (arr) => 'M' + arr.map((p) => `${p[0].toFixed(2)} ${p[1]}`).join('L');
  return { ok: d(pts), fail: d(fail), ghost: d(ghost), px: cx, py: cy, cycles: 5.45 };
}

let uid = 0;

export default {
  init(root, ctx) {
    const gsap = ctx.gsap;
    const flow = ctx.mode === 'flow';
    const reduced = !!ctx.reducedMotion;
    const id = `ff${++uid}`;
    let lang = STRINGS[ctx.lang] ? ctx.lang : 'en';
    let step = flow ? STEPS - 1 : 0;
    let tl = null;
    let idle = [];
    let pulseTl = null;
    let hot = null;
    let active = false;
    const trace = buildTrace();

    root.classList.add('ff');
    root.setAttribute('role', 'group');
    root.innerHTML = `
      <div class="ff__top"><span class="tag tag--illustration" data-tag></span></div>
      <div class="ff__stage" data-stage>
        <svg class="ff__wires" data-wires aria-hidden="true" focusable="false">
          <defs>
            <filter id="${id}-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
          </defs>
          <g data-routes>
            ${[0, 1, 2].map((k) => `
              <g class="ff__route" data-route="${k}">
                <path class="ff__wire" pathLength="1"/>
                <path class="ff__pulse ff__pulse--glow" pathLength="1" filter="url(#${id}-blur)"/>
                <path class="ff__pulse" pathLength="1"/>
              </g>`).join('')}
          </g>
          <circle class="ff__origin" r="3.5" data-origin/>
        </svg>
        <div class="ff__source">
          <figure class="ff__trace" data-trace aria-hidden="true">
            <span class="ff__axis ff__axis--y mono" data-ay></span>
            <svg class="ff__plot" viewBox="0 0 240 96" focusable="false">
              <path class="ff__plot-axis" d="M0.5 0V95.5H240"/>
              <path class="ff__plot-ghost" d="${trace.ghost}"/>
              <path class="ff__plot-ok" d="${trace.ok}"/>
              <path class="ff__plot-fail" d="${trace.fail}"/>
              <line class="ff__plot-marker" x1="${trace.px.toFixed(2)}" x2="${trace.px.toFixed(2)}" y1="${(trace.py - 14).toFixed(2)}" y2="95.5"/>
              <circle class="ff__plot-ring" cx="${trace.px.toFixed(2)}" cy="${trace.py.toFixed(2)}" r="3"/>
              <circle class="ff__plot-head" r="2.6" cx="4" cy="73.6"/>
            </svg>
            <div class="ff__trace-foot">
              <span class="ff__legend mono" data-legend>
                <span class="ff__legend-item ff__legend-item--ok"><i aria-hidden="true"></i><span data-lok></span></span>
                <span class="ff__legend-item ff__legend-item--fail"><i aria-hidden="true"></i><span data-lfail></span></span>
              </span>
              <span class="ff__axis ff__axis--x mono" data-ax></span>
            </div>
          </figure>
          <div class="ff__cellwrap">
            <svg class="ff__cell" data-cell viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">
              <defs>
                <radialGradient id="${id}-face" cx="38%" cy="32%" r="80%">
                  <stop class="ff__stop-hi" offset="0"/>
                  <stop class="ff__stop-lo" offset="1"/>
                </radialGradient>
                <radialGradient id="${id}-halo">
                  <stop class="ff__stop-danger" offset="0.55" stop-opacity="0.32"/>
                  <stop class="ff__stop-danger" offset="1" stop-opacity="0"/>
                </radialGradient>
                <radialGradient id="${id}-halo-ok">
                  <stop class="ff__stop-ok" offset="0.55" stop-opacity="0.26"/>
                  <stop class="ff__stop-ok" offset="1" stop-opacity="0"/>
                </radialGradient>
              </defs>
              <circle class="ff__cell-halo-ok" r="60" fill="url(#${id}-halo-ok)"/>
              <circle class="ff__cell-halo" r="60" fill="url(#${id}-halo)"/>
              <circle class="ff__cell-burst" r="50"/>
              <circle class="ff__cell-can" r="50"/>
              <circle class="ff__cell-crimp" r="43.5"/>
              <circle class="ff__cell-face" r="37" fill="url(#${id}-face)"/>
              <path class="ff__cell-sheen" d="M-33 -14A36 36 0 0 1 -14 -33"/>
              <path class="ff__cell-plus" d="M-4.5 0H4.5M0 -4.5V4.5"/>
              <g class="ff__cell-badge" transform="translate(37 -37)">
                <g class="ff__badge-inner">
                  <circle r="10"/>
                  <path d="M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6"/>
                </g>
              </g>
            </svg>
          </div>
          <p class="ff__status mono" data-status><span class="ff__status-mark" aria-hidden="true"></span><span data-failed></span></p>
        </div>
        <ol class="ff__dests" data-dests role="list">
          ${[0, 1, 2].map((k) => `
            <li class="ff__dest" data-dest="${k}" tabindex="0">
              <span class="ff__glyph" data-anchor aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">${GLYPHS[k]}</svg>
              </span>
              <span class="ff__dest-text">
                <span class="ff__dest-title" data-dtitle></span>
                <span class="ff__dest-gloss" data-dgloss></span>
              </span>
            </li>`).join('')}
        </ol>
      </div>
      <div class="viz-caption ff__caption" data-caption aria-live="polite">
        <span class="viz-caption__step" data-cstep></span>
        <span class="viz-caption__title" data-ctitle></span>
        <span class="viz-caption__text" data-ctext></span>
      </div>
      <ol class="viz-steps ff__steps" data-steps role="list"></ol>
      <p class="sr-only" data-summary></p>`;

    const $ = (s) => root.querySelector(s);
    const $$ = (s) => [...root.querySelectorAll(s)];
    const stage = $('[data-stage]');
    const wires = $('[data-wires]');
    const routes = $$('[data-route]').map((g) => ({
      g,
      wire: g.querySelector('.ff__wire'),
      pulses: [...g.querySelectorAll('.ff__pulse')],
    }));
    const origin = $('[data-origin]');
    const source = $('.ff__source');
    const cellWrap = $('.ff__cellwrap');
    const cellSvg = $('[data-cell]');
    const halo = $('.ff__cell-halo');
    const haloOk = $('.ff__cell-halo-ok');
    const burst = $('.ff__cell-burst');
    const cellSvgEl = cellSvg;
    const head = $('.ff__plot-head');
    const marker = $('.ff__plot-marker');
    const ring = $('.ff__plot-ring');
    const legend = $('[data-legend]');
    const badge = $('.ff__badge-inner');
    const status = $('[data-status]');
    const plotOk = $('.ff__plot-ok');
    const plotFail = $('.ff__plot-fail');
    const plotGhost = $('.ff__plot-ghost');
    const traceEl = $('[data-trace]');
    const plotSvg = $('.ff__plot');
    const destList = $('[data-dests]');
    const dests = $$('[data-dest]');
    const anchors = dests.map((d) => d.querySelector('[data-anchor]'));
    const caption = $('[data-caption]');

    if (flow) root.classList.add('is-flow');

    // ------------------------------------------------------------ text
    function applyText() {
      const s = STRINGS[lang];
      root.setAttribute('aria-label', s.summary);
      $('[data-summary]').textContent = s.summary;
      $('[data-tag]').textContent = s.tag;
      $('[data-failed]').textContent = root.classList.contains('is-running') ? s.running : s.failed;
      $('[data-lok]').textContent = s.legendOk;
      $('[data-lfail]').textContent = s.legendFail;
      $('[data-ay]').textContent = s.axisY;
      $('[data-ax]').textContent = s.axisX;
      dests.forEach((d, k) => {
        d.querySelector('[data-dtitle]').textContent = s.dests[k].title;
        const gloss = d.querySelector('[data-dgloss]');
        if (lang === 'zh') {
          // Break Chinese glosses between clauses, never inside a word
          gloss.replaceChildren(...s.dests[k].gloss.split(/(?<=，)/).map((part) => {
            const span = document.createElement('span');
            span.className = 'ff__clause';
            span.textContent = part;
            return span;
          }));
        } else {
          gloss.textContent = s.dests[k].gloss;
        }
      });
      const stepsList = $('[data-steps]');
      if (flow) {
        stepsList.replaceChildren(...s.steps.map((c) => {
          const li = document.createElement('li');
          li.className = 'viz-caption';
          li.innerHTML = '<span class="viz-caption__title"></span><span class="viz-caption__text"></span>';
          li.children[0].textContent = c.title;
          li.children[1].textContent = c.text;
          return li;
        }));
      } else if (stepsList) {
        stepsList.remove();
      }
      updateCaption();
    }
    function updateCaption() {
      if (flow) { caption.hidden = true; return; }
      const c = STRINGS[lang].steps[step];
      $('[data-cstep]').textContent = `${step + 1} / ${STEPS}`;
      $('[data-ctitle]').textContent = c.title;
      $('[data-ctext]').textContent = c.text;
    }

    // ------------------------------------------------------------ geometry
    let narrow = false;
    function measure() {
      const sr = stage.getBoundingClientRect();
      const w = Math.max(1, sr.width), h = Math.max(1, sr.height);
      wires.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
      const cr = cellSvg.getBoundingClientRect();
      if (!cr.width) return;
      const k = 50 / 120; // can radius in the cell viewBox
      const shift = Number(gsap.getProperty(source, 'x')) || 0; // paths are laid out for the settled (unshifted) source
      const ccx = cr.left + cr.width / 2 - sr.left - shift;
      const ccy = cr.top + cr.height / 2 - sr.top;
      const x0 = narrow ? ccx : ccx + cr.width * k;
      const y0 = narrow ? ccy + cr.height * k : ccy;
      origin.setAttribute('cx', x0.toFixed(1));
      origin.setAttribute('cy', y0.toFixed(1));
      anchors.forEach((a, i) => {
        const ar = a.getBoundingClientRect();
        const x1 = ar.left - sr.left;
        const y1 = ar.top + ar.height / 2 - sr.top;
        let d;
        if (narrow) {
          const rr = Math.min(14, Math.max(2, (x1 - x0) / 2));
          d = `M${x0.toFixed(1)} ${y0.toFixed(1)}V${(y1 - rr).toFixed(1)}Q${x0.toFixed(1)} ${y1.toFixed(1)} ${(x0 + rr).toFixed(1)} ${y1.toFixed(1)}H${x1.toFixed(1)}`;
        } else {
          const dx = x1 - x0;
          const stem = Math.min(28, dx * 0.18);
          const sx = x0 + stem;
          const ddx = x1 - sx;
          d = `M${x0.toFixed(1)} ${y0.toFixed(1)}H${sx.toFixed(1)}C${(sx + ddx * 0.5).toFixed(1)} ${y0.toFixed(1)} ${(x1 - ddx * 0.5).toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        }
        routes[i].wire.setAttribute('d', d);
        routes[i].pulses.forEach((p) => p.setAttribute('d', d));
      });
    }
    function updateNarrow() {
      const w = root.getBoundingClientRect().width;
      const n = w > 0 && (flow ? w < 560 : w < 420);
      if (n !== narrow) { narrow = n; root.classList.toggle('is-narrow', n); }
    }
    const ro = new ResizeObserver(() => {
      updateNarrow();
      sizeHero();
      updateLegend();
      if (!tl) gsap.set(source, { x: step >= 1 ? 0 : centreShift() });
      if (!tl) measure();
      drawTrace(okP, failP); // recompute lengths, reapply the current progress
    });
    ro.observe(root);
    ro.observe(stage);

    // ------------------------------------------------------------ states
    const set = (targets, vars) => gsap.set(targets, vars);
    const allPulses = routes.flatMap((r) => r.pulses);

    // Cell and trace state: 'running' (healthy, green) or 'failed' (red)
    function setStatusText() {
      const s = STRINGS[lang];
      $('[data-failed]').textContent = root.classList.contains('is-running') ? s.running : s.failed;
    }
    function setCellState(state) {
      const failed = state === 'failed';
      root.classList.toggle('is-failed', failed);
      root.classList.toggle('is-running', !failed);
      set(halo, { opacity: failed ? 1 : 0 });
      set(haloOk, { opacity: failed ? 0 : 0.6 });
      set(badge, { scale: failed ? 1 : 0, transformOrigin: '50% 50%' });
      set(status, { autoAlpha: 1, y: 0 });
      set(plotGhost, { opacity: failed ? 1 : 0 });
      set(marker, { scaleY: failed ? 1 : 0, transformOrigin: '50% 100%', opacity: failed ? 1 : 0 });
      set(ring, { scale: 1, opacity: 0, transformOrigin: '50% 50%' });
      set(burst, { scale: 1, opacity: 0, transformOrigin: '50% 50%' });
      set(cellSvgEl, { x: 0 });
      setStatusText();
    }

    // The trace: ONE progress value per segment drives both the stroke reveal
    // and the head dot, so the dot always sits on the tip of the drawn line.
    // okP: green cycles, failP: the red drop (starts at the green end point).
    let okP = 1, failP = 1;
    function drawTrace(pOk, pFail) {
      okP = pOk; failP = pFail;
      const Lo = plotOk.getTotalLength(), Lf = plotFail.getTotalLength();
      plotOk.style.strokeDasharray = `${Lo} ${Lo + 2}`;
      plotOk.style.strokeDashoffset = `${Lo * (1 - pOk)}`;
      plotFail.style.strokeDasharray = `${Lf} ${Lf + 2}`;
      plotFail.style.strokeDashoffset = `${Lf * (1 - pFail)}`;
      const onFail = pFail > 0;
      const path = onFail ? plotFail : plotOk;
      const L = onFail ? Lf : Lo;
      const pt = path.getPointAtLength(L * (onFail ? pFail : pOk));
      head.setAttribute('cx', pt.x.toFixed(2));
      head.setAttribute('cy', pt.y.toFixed(2));
      head.style.opacity = pOk > 0 ? '1' : '0';
    }
    const setFailed = (on) => setCellState(on ? 'failed' : 'running');
    // Step 0: the trace is the main object (about 70 percent of the stage
    // width, limited so trace, cell and label fit the stage height)
    function sizeHero() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w) return;
      const byHeight = h > 0 ? (h - 250) / 0.4 : Infinity;
      const tw = Math.round(Math.max(240, Math.min(w * 0.7, 560, byHeight)));
      root.style.setProperty('--ff-hero-trace', `${tw}px`);
    }
    // The legend only shows when it fits on one line beside the axis label
    function updateLegend() {
      root.classList.toggle('is-legend-off', traceEl.offsetWidth < 250);
    }
    function setHero(on) {
      root.classList.toggle('is-hero', !!on && !narrow);
      updateLegend();
    }
    // FLIP: animate trace, cell and label from their previous boxes
    function flipFrom(first, t, at, dur = 0.8) {
      // [element, box to match]: the trace is matched on its plot so the chart
      // itself does not jump when the labels around it change
      [[traceEl, plotSvg], [cellWrap, cellWrap], [status, status]].forEach(([el, ref], i) => {
        const a = first[i], b = el.getBoundingClientRect(), p = ref.getBoundingClientRect();
        if (!a || !b.width || !p.width) return;
        // uniform scale (keeps the chart's aspect) about the element's top centre
        const k = a.width / p.width;
        const bc = b.left + b.width / 2;
        t.fromTo(el, {
          x: (a.left + a.width / 2) - bc - (p.left + p.width / 2 - bc) * k,
          y: a.top - b.top - (p.top - b.top) * k,
          scale: k, transformOrigin: '50% 0',
        }, { x: 0, y: 0, scale: 1, duration: dur, ease: 'power3.inOut', immediateRender: true }, at);
      });
    }
    const boxes = () => [plotSvg, cellWrap, status].map((el) => el.getBoundingClientRect());
    // Step 0 centres the failed cell in the stage; step 1 moves it to its column
    function centreShift() {
      if (narrow) return 0;
      // centre the cell column (the cell and trace share one axis) in the stage,
      // measured without the current transforms
      const sr = stage.getBoundingClientRect();
      const cr = cellWrap.getBoundingClientRect();
      const sx = Number(gsap.getProperty(source, 'x')) || 0;
      const cx = Number(gsap.getProperty(cellWrap, 'x')) || 0;
      const centre = cr.left + cr.width / 2 - sx - cx - sr.left;
      return Math.round(sr.width / 2 - centre);
    }
    function setStatic(s) {
      set(stage, { opacity: 1 });
      setHero(s === 0);
      set(source, { x: s >= 1 ? 0 : centreShift() });
      set([cellWrap, traceEl, status], { x: 0, y: 0, scale: 1 });
      if (s >= 1) measure();
      set(cellWrap, { opacity: 1, scale: 1 });
      set(traceEl, { opacity: 1 });
      setFailed(true);
      drawTrace(1, 1); // full line, dot resting at the final tip
      set(allPulses, { strokeDasharray: `${PULSE_SEG} 2`, strokeDashoffset: PULSE_SEG, opacity: 0 });
      const on = s >= 1;
      routes.forEach((r) => set(r.wire, { strokeDasharray: '1 1', strokeDashoffset: on ? 0 : 1 }));
      set(origin, { opacity: on ? 1 : 0, scale: 1, transformOrigin: '50% 50%' });
      set(dests, { autoAlpha: on ? 1 : 0, x: 0 });
      setInert(!on);
    }
    function setInert(off) {
      if (off) { destList.setAttribute('inert', ''); destList.setAttribute('aria-hidden', 'true'); setHot(null); }
      else { destList.removeAttribute('inert'); destList.removeAttribute('aria-hidden'); }
    }

    function killAll() {
      tl?.kill(); tl = null;
      stopIdle();
      gsap.killTweensOf([source, cellWrap, traceEl, plotOk, plotFail, plotGhost, halo, haloOk, burst, head, marker, ring, cellSvgEl, badge, status, origin, ...dests, ...allPulses, ...routes.map((r) => r.wire), stage]);
    }

    // ------------------------------------------------------------ idle
    function stopIdle() {
      idle.forEach((t) => t.kill());
      idle = [];
      pulseTl?.kill(); pulseTl = null;
      set(allPulses, { opacity: 0 });
      dests.forEach((d) => d.classList.remove('is-weighing'));
    }
    function startIdle() {
      stopIdle();
      if (reduced || !active) return;
      idle.push(gsap.to(halo, { opacity: 0.5, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      if (step >= 1) runPulse(hot ?? 0, 0.5);
    }
    function runPulse(k, delay = 0) {
      const r = routes[k];
      const d = dests[k];
      pulseTl = gsap.timeline({
        delay,
        onComplete: () => runPulse(hot ?? (k + 1) % 3, 0.55),
      });
      pulseTl
        .set(r.pulses, { strokeDashoffset: PULSE_SEG, opacity: 1 })
        .to(r.pulses, { strokeDashoffset: -1, duration: 1.7, ease: 'power1.inOut' })
        .call(() => d.classList.add('is-weighing'), null, 1.45)
        .set(r.pulses, { opacity: 0 })
        .call(() => d.classList.remove('is-weighing'), null, '+=0.9');
    }

    // ------------------------------------------------------------ hover
    function setHot(k) {
      if (k === hot) return;
      const prev = hot;
      hot = k;
      root.classList.toggle('has-hot', k !== null);
      routes.forEach((r, i) => r.g.classList.toggle('is-hot', i === k));
      dests.forEach((d, i) => d.classList.toggle('is-hot', i === k));
      // Send the pulse down the highlighted path straight away
      if (k !== null && step >= 1 && active && !reduced && !tl?.isActive() && prev !== k) {
        pulseTl?.kill();
        set(allPulses, { opacity: 0 });
        dests.forEach((d) => d.classList.remove('is-weighing'));
        runPulse(k, 0.05);
      }
    }
    dests.forEach((d, k) => {
      d.addEventListener('pointerenter', () => setHot(k));
      d.addEventListener('pointerleave', () => { if (document.activeElement !== d) setHot(null); });
      d.addEventListener('focus', () => setHot(k));
      d.addEventListener('blur', () => setHot(null));
    });

    // ------------------------------------------------------------ timelines
    function introTimeline() {
      // Beat 1, healthy: the trace runs green, the cell breathes green, "Running"
      setStatic(0);
      setCellState('running');
      set(cellWrap, { opacity: 0, scale: 0.94, transformOrigin: '50% 50%' });
      set(traceEl, { opacity: 0 });
      set(status, { autoAlpha: 0 });
      drawTrace(0, 0); // nothing drawn, dot hidden
      const HEALTHY = 1.8;
      const cycle = HEALTHY / trace.cycles;
      const t = gsap.timeline({ onComplete: () => { tl = null; startIdle(); } });
      // One progress value per segment drives stroke and dot together
      const okProg = { p: 0 };
      const failProg = { p: 0 };
      t.to(cellWrap, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' }, 0)
        .to(traceEl, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.05)
        .to(status, { autoAlpha: 1, duration: 0.4, ease: 'power2.out' }, 0.15)
        .to(okProg, { p: 1, duration: HEALTHY, ease: 'none', immediateRender: false, onUpdate: () => drawTrace(okProg.p, 0) }, 0.2)
        // the green glow breathes once per charge and discharge cycle
        .fromTo(haloOk, { opacity: 0.35 }, { opacity: 1, duration: cycle / 2, ease: 'sine.inOut', yoyo: true, repeat: Math.round(trace.cycles * 2) - 1 }, 0.2);
      // Beat 2, failure: abrupt, about 0.25 s
      const F = 0.2 + HEALTHY;
      t.call(() => {
        root.classList.remove('is-running');
        root.classList.add('is-failed');
        setStatusText();
      }, null, F)
        .set(haloOk, { opacity: 0 }, F)
        .set(halo, { opacity: 1 }, F)
        .to(failProg, { p: 1, duration: 0.25, ease: 'power2.in', immediateRender: false, onUpdate: () => drawTrace(1, failProg.p) }, F)
        .fromTo(marker, { scaleY: 0, opacity: 1 }, { scaleY: 1, opacity: 1, duration: 0.15, ease: 'power3.out', immediateRender: false }, F)
        .fromTo(ring, { scale: 1, opacity: 0.9 }, { scale: 3.4, opacity: 0, duration: 0.6, ease: 'power2.out', immediateRender: false }, F)
        .fromTo(burst, { scale: 1, opacity: 0.85 }, { scale: 1.45, opacity: 0, duration: 0.55, ease: 'power2.out', immediateRender: false }, F)
        .to(cellSvgEl, { keyframes: [{ x: 3, duration: 0.05 }, { x: -2, duration: 0.06 }, { x: 0, duration: 0.07 }], ease: 'power1.out' }, F)
        .to(badge, { scale: 1, duration: 0.3, ease: 'back.out(2.4)' }, F + 0.02)
        .to(plotGhost, { opacity: 1, duration: 0.6, ease: 'power2.out' }, F + 0.35);
      return t;
    }
    function forkTimeline(t = gsap.timeline(), firstBoxes = null) {
      setInert(false);
      const t0 = t.duration();
      const slide = root.classList.contains('is-hero') || Math.abs(Number(gsap.getProperty(source, 'x')) || 0) > 1;
      if (slide) {
        // Shrink the chart and slide the cell to its column (FLIP from the step 0 boxes)
        const doFlip = () => {
          const first = firstBoxes || boxes();
          setHero(false);
          gsap.set([traceEl, cellWrap, status], { x: 0, y: 0, scale: 1 });
          gsap.set(source, { x: 0 });
          measure();
          const f = gsap.timeline();
          flipFrom(first, f, 0, 0.8);
          return f;
        };
        if (t0 === 0) t.add(doFlip(), 0);
        else t.add(() => { t.add(doFlip(), t0); }, t0);
      }
      const start = t0 + (slide ? 0.6 : 0);
      t.fromTo(origin, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)' }, start);
      routes.forEach((r, i) => {
        t.fromTo(r.wire, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power3.out' }, start + 0.05 + i * 0.12);
      });
      t.fromTo(dests, { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.7, ease: 'expo.out', stagger: 0.12 }, start + 0.3);
      return t;
    }
    function retractTimeline() {
      const t = gsap.timeline({ onComplete: () => { tl = null; setInert(true); startIdle(); } });
      t.to(dests, { autoAlpha: 0, x: -6, duration: 0.3, ease: 'power2.in', stagger: { each: 0.05, from: 'end' } }, 0)
        .to(routes.map((r) => r.wire), { strokeDashoffset: 1, duration: 0.5, ease: 'power2.in', stagger: { each: 0.06, from: 'end' } }, 0.05)
        .to(origin, { opacity: 0, duration: 0.3 }, 0.35)
        // Grow the chart back and centre the cell (FLIP from the step 1 boxes)
        .add(() => {
          const first = boxes();
          setHero(true);
          gsap.set([traceEl, cellWrap, status], { x: 0, y: 0, scale: 1 });
          gsap.set(source, { x: centreShift() });
          const f = gsap.timeline();
          flipFrom(first, f, 0, 0.8);
          t.add(f, 0.45);
        }, 0.45)
        .set({}, {}, 0.45 + 0.8);
      return t;
    }

    function render(s, { animate = false, intro = false } = {}) {
      killAll();
      const from = step;
      step = s;
      updateCaption();
      measure();
      if (!animate) { setStatic(s); startIdle(); return; }
      if (reduced) {
        // Opacity only: settle the state and fade it in
        setStatic(s);
        tl = gsap.fromTo(stage, { opacity: 0.25 }, { opacity: 1, duration: 0.35, ease: 'none', onComplete: () => { tl = null; } });
        return;
      }
      if (intro) {
        tl = introTimeline();
        if (s >= 1) {
          tl.eventCallback('onComplete', null);
          forkTimeline(tl).eventCallback('onComplete', () => { tl = null; startIdle(); });
        }
        return;
      }
      if (s === 1 && from === 0) {
        const first = boxes(); // where the chart is now, even mid-transition
        setStatic(0);
        tl = forkTimeline(gsap.timeline({ onComplete: () => { tl = null; startIdle(); } }), first);
        return;
      }
      if (s === 0 && from === 1) { tl = retractTimeline(); return; }
      setStatic(s);
      startIdle();
    }

    // ------------------------------------------------------------ boot
    applyText();
    updateNarrow();
    measure();
    setStatic(step);
    document.fonts?.ready?.then(() => measure());

    return {
      steps: STEPS,
      enter({ direction = 1, step: s = 0, immediate = false } = {}) {
        active = true;
        if (flow) { render(STEPS - 1, { animate: !immediate, intro: !immediate }); return; }
        const play = direction === 1 && s === 0 && !immediate;
        render(s, { animate: play, intro: play });
      },
      goToStep(i, { immediate = false } = {}) {
        if (flow) return;
        const jump = Math.abs(i - step) !== 1;
        render(i, { animate: !immediate && !jump });
      },
      leave() {
        active = false;
        killAll();
        setHot(null);
        setStatic(step);
      },
      setLang(next) {
        lang = STRINGS[next] ? next : 'en';
        applyText();
        requestAnimationFrame(() => measure());
      },
      destroy() {
        active = false;
        killAll();
        ro.disconnect();
        root.replaceChildren();
      },
    };
  },
};
