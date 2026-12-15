// js/viz/memory-ripple.js
// Panel `memory` (storyboard 3.7). Three reader advanced steps:
//   0  One failure, two readings: a failed run, two diverging interpretations
//      with different consequences (formulation marked down vs instrument
//      checked, formulation untouched).
//   1  Every conclusion keeps its sources: provenance graph, observations ->
//      conclusions -> next experiment.
//   2  One correction, traced forward: one observation is corrected, a ripple
//      flags the dependent conclusions, the next experiment changes.
// State is a function of the step: applyState(step) sets any step instantly;
// moving by one plays an authored timeline that ends in the same state.

const STRINGS = {
  en: {
    tag: 'Illustration',
    summary: 'Illustration of scientific memory. First, one failed run with two readings: a valid test with a poor result counts against the formulation, while a faulty measurement prompts a check of the test and leaves the formulation open. Then a provenance graph links observations to conclusions to the next experiment. When one observation is corrected, the conclusions that depend on it are flagged for review, the others stay unchanged, and the next experiment changes.',
    failed: 'Failed run',
    readA: 'Valid test, poor result',
    consA: ['Evidence against the formulation'],
    readB: 'Faulty measurement',
    consB: ['Check the test.', 'The formulation stays open.'],
    formulation: 'Formulation',
    instrument: 'Instrument',
    colObs: 'Observations',
    colConc: 'Conclusions',
    colNext: 'Next experiment',
    planned: 'As planned',
    changed: 'Plan changed',
    corrected: 'Corrected',
    flagged: 'Flagged for review',
    steps: [
      { title: 'One failure, two readings', text: 'A poor result from a valid test could count against a formulation. A failed measurement would instead prompt a check of the test.' },
      { title: 'Every conclusion keeps its sources', text: 'Each conclusion would be stored with the observations it rests on, and the next experiment with the conclusions behind it.' },
      { title: 'One correction, traced forward', text: 'Correcting one observation would flag every conclusion built on it for review. The next experiment would change with them.' },
    ],
  },
  zh: {
    tag: '示意',
    summary: '科学记忆示意。首先，一次失败的运行有两种解读：测试有效但结果不佳，构成不利于该配方的证据；测量有误，则应检查测试本身，配方仍待定论。随后，一张溯源图把观测、结论和下一项实验连接起来。更正一个观测后，依赖它的结论被标记为待复核，其余结论不变，下一项实验也随之改变。',
    failed: '失败的运行',
    readA: '测试有效，结果不佳',
    consA: ['不利于该配方的证据'],
    readB: '测量有误',
    consB: ['先检查测试本身。', '配方仍待定论。'],
    formulation: '配方',
    instrument: '仪器',
    colObs: '观测',
    colConc: '结论',
    colNext: '下一项实验',
    planned: '按原计划',
    changed: '计划已改变',
    corrected: '已更正',
    flagged: '待复核',
    steps: [
      { title: '一次失败，两种解读', text: '有效测试得出的不佳结果，可作为不利于该配方的证据。测量失败则应先检查测试本身。' },
      { title: '每个结论都保留来源', text: '每个结论都与其所依据的观测一同保存，下一项实验也记录它所依据的结论。' },
      { title: '一处更正，向前追溯', text: '更正一个观测，所有依赖它的结论都会被标记为待复核，下一项实验也随之改变。' },
    ],
  },
};

const STEPS = 3;
const NS = 'http://www.w3.org/2000/svg';

// Geometry (viewBox 520 x 400)
const CELL = [52, 200];
const NODE_F = [474, 110];
const NODE_I = [474, 290];
const OBS_X = 96;
const OBS_Y = [84, 136, 188, 240, 292, 344];
const CONC_X = 270;
const CONC_Y = [124, 214, 304];
const CONC_W = 92;
const CONC_H = 30;
const NEXT = [444, 214];
const NEXT_W = 132;
const NEXT_H = 76;
const DEPS = [[0, 1, 2], [2, 3], [4, 5]]; // conclusion k rests on these observations
const CORRECTED = 2;                       // the observation that gets corrected
const FLAGGED = DEPS.map((d) => d.includes(CORRECTED)); // [true, true, false]

function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export default {
  init(root, ctx) {
    const G = ctx.gsap;
    if (!G) throw new Error('memory-ripple needs GSAP');
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    let lang = ctx.lang === 'zh' ? 'zh' : 'en';
    let step = flow ? STEPS - 1 : 0;
    let tl = null;
    let idle = null;
    let active = false;
    const loose = new Set(); // free running idle timelines
    const texts = []; // [element, key, lineIndex?]

    /* ---------------- DOM ---------------- */
    root.classList.add('mr');
    if (flow) root.classList.add('mr--flow');
    root.setAttribute('role', 'figure');
    root.innerHTML = `
      <div class="mr__top"><span class="tag tag--illustration" data-k="tag"></span></div>
      <div class="mr__stage"></div>
      <div class="viz-caption mr__caption" ${flow ? 'hidden' : ''}>
        <span class="viz-caption__step" data-cap-step></span>
        <span class="viz-caption__title" data-cap-title></span>
        <span class="viz-caption__text" data-cap-text></span>
      </div>
      ${flow ? '<ol class="viz-steps mr__steps"></ol>' : ''}`;
    const stage = root.querySelector('.mr__stage');
    const capStep = root.querySelector('[data-cap-step]');
    const capTitle = root.querySelector('[data-cap-title]');
    const capText = root.querySelector('[data-cap-text]');
    const stepsList = root.querySelector('.mr__steps');

    const s = svg('svg', { viewBox: '0 0 520 400', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' }, stage);
    const defs = svg('defs', {}, s);
    const grad = (id, cls) => {
      const g = svg('radialGradient', { id, cx: '50%', cy: '50%', r: '50%' }, defs);
      svg('stop', { offset: '0%', class: cls, 'stop-opacity': '0.45' }, g);
      svg('stop', { offset: '100%', class: cls, 'stop-opacity': '0' }, g);
    };
    const uid = Math.random().toString(36).slice(2, 7);
    grad(`mr-gd-${uid}`, 'mr-stop-danger');
    grad(`mr-gf-${uid}`, 'mr-stop-flag');
    grad(`mr-go-${uid}`, 'mr-stop-ok');

    const text = (parent, key, attrs, line) => {
      const t = svg('text', attrs, parent);
      texts.push([t, key, line]);
      return t;
    };

    /* ---- Scene 0: one failure, two readings ---- */
    const s0 = svg('g', { class: 'mr-s0' }, s);

    const pathA = svg('path', { class: 'mr-read mr-read--a', d: `M76 188 C112 150 130 110 172 110 L444 110`, pathLength: 1 }, s0);
    const pathB = svg('path', { class: 'mr-read mr-read--b', d: `M76 212 C112 250 130 290 172 290 L444 290`, pathLength: 1 }, s0);
    const headA = svg('path', { class: 'mr-head mr-head--a', d: 'M438 104 l7 6 l-7 6' }, s0);
    const headB = svg('path', { class: 'mr-head mr-head--b', d: 'M438 284 l7 6 l-7 6' }, s0);

    const groupA = svg('g', { class: 'mr-grp-a' }, s0);
    const groupB = svg('g', { class: 'mr-grp-b' }, s0);
    const readA = text(groupA, 'readA', { x: 180, y: 96, class: 'mr-t mr-t--read' });
    const consA = text(groupA, 'consA', { x: 180, y: 133, class: 'mr-t mr-t--cons mr-t--cons-a' }, 0);
    const readB = text(groupB, 'readB', { x: 180, y: 276, class: 'mr-t mr-t--read' });
    const consB0 = text(groupB, 'consB', { x: 180, y: 313, class: 'mr-t mr-t--cons' }, 0);
    const consB1 = text(groupB, 'consB', { x: 180, y: 331, class: 'mr-t mr-t--cons' }, 1);

    // Failed cell
    const cellPos = svg('g', { transform: `translate(${CELL[0]} ${CELL[1]})` }, s0);
    const cell = svg('g', { class: 'mr-cell' }, cellPos);
    const cellHalo = svg('circle', { r: 46, fill: `url(#mr-gd-${uid})`, class: 'mr-halo' }, cell);
    svg('circle', { r: 22, class: 'mr-cell__case' }, cell);
    svg('circle', { r: 13, class: 'mr-cell__cap' }, cell);
    svg('path', { d: 'M-5 0 h10', class: 'mr-cell__mark' }, cell);
    const cellBadge = svg('g', { transform: 'translate(16 -16)', class: 'mr-badge mr-badge--danger' }, cell);
    svg('circle', { r: 8 }, cellBadge);
    svg('path', { d: 'M0 -3.8 v3.6 M0 3.2 v0.2' }, cellBadge);
    const cellLabel = text(cellPos, 'failed', { x: 0, y: 48, class: 'mr-t mr-t--node mr-t--danger', 'text-anchor': 'middle' });

    // Formulation node (reading A ends here, marked down)
    const fPos = svg('g', { transform: `translate(${NODE_F[0]} ${NODE_F[1]})` }, s0);
    const nodeF = svg('g', { class: 'mr-node mr-node--f' }, fPos);
    const fHalo = svg('circle', { r: 44, fill: `url(#mr-gd-${uid})`, class: 'mr-halo' }, nodeF);
    svg('circle', { r: 24, class: 'mr-node__ring' }, nodeF);
    svg('path', { class: 'mr-glyph', d: 'M-5 -10 h10 M-3 -10 v7 l-7 11 a2 2 0 0 0 1.8 3 h16.4 a2 2 0 0 0 1.8 -3 l-7 -11 v-7 M-6 4 h12' }, nodeF);
    const fBadge = svg('g', { transform: 'translate(18 -18)', class: 'mr-badge mr-badge--danger' }, nodeF);
    svg('circle', { r: 9 }, fBadge);
    svg('path', { d: 'M0 -4.2 v8 M-3.6 0.8 l3.6 3.6 l3.6 -3.6' }, fBadge);
    const fLabel = text(fPos, 'formulation', { x: 0, y: 44, class: 'mr-t mr-t--node', 'text-anchor': 'middle' });

    // Instrument node (reading B ends here)
    const iPos = svg('g', { transform: `translate(${NODE_I[0]} ${NODE_I[1]})` }, s0);
    const nodeI = svg('g', { class: 'mr-node mr-node--i' }, iPos);
    const iHalo = svg('circle', { r: 44, fill: `url(#mr-gf-${uid})`, class: 'mr-halo' }, nodeI);
    svg('circle', { r: 24, class: 'mr-node__ring' }, nodeI);
    svg('path', { class: 'mr-glyph', d: 'M-9 4 a9 9 0 0 1 18 0 M0 4 l5 -6 M-11 9 h22' }, nodeI);
    const iBadge = svg('g', { transform: 'translate(18 -18)', class: 'mr-badge mr-badge--flag' }, nodeI);
    svg('circle', { r: 9 }, iBadge);
    svg('path', { d: 'M-1 -1 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M1.2 1.2 l3 3' }, iBadge);
    const iLabel = text(iPos, 'instrument', { x: 0, y: 44, class: 'mr-t mr-t--node', 'text-anchor': 'middle' });

    /* ---- Scene 1/2: provenance graph ---- */
    const s1 = svg('g', { class: 'mr-s1' }, s);
    const headers = [
      text(s1, 'colObs', { x: OBS_X, y: 40, class: 'mr-t mr-t--col', 'text-anchor': 'middle' }),
      text(s1, 'colConc', { x: CONC_X, y: 40, class: 'mr-t mr-t--col', 'text-anchor': 'middle' }),
      text(s1, 'colNext', { x: NEXT[0], y: 40, class: 'mr-t mr-t--col', 'text-anchor': 'middle' }),
    ];
    const linksG = svg('g', { class: 'mr-links' }, s1);
    const linksOC = []; // { path, o, c }
    DEPS.forEach((obs, c) => obs.forEach((o) => {
      const y1 = OBS_Y[o], y2 = CONC_Y[c], x1 = OBS_X + 8, x2 = CONC_X - CONC_W / 2 - 1;
      const p = svg('path', { class: 'mr-link', d: `M${x1} ${y1} C${x1 + 50} ${y1} ${x2 - 50} ${y2} ${x2} ${y2}`, pathLength: 1 }, linksG);
      linksOC.push({ path: p, o, c });
    }));
    const linksCN = CONC_Y.map((y, c) => {
      const x1 = CONC_X + CONC_W / 2 + 1, x2 = NEXT[0] - NEXT_W / 2 - 1, y2 = NEXT[1] + (c - 1) * 14;
      return svg('path', { class: 'mr-link', d: `M${x1} ${y} C${x1 + 26} ${y} ${x2 - 26} ${y2} ${x2} ${y2}`, pathLength: 1 }, linksG);
    });

    const ring = svg('circle', { cx: OBS_X, cy: OBS_Y[CORRECTED], r: 8, class: 'mr-ripple' }, s1);

    const obs = OBS_Y.map((y) => {
      const pos = svg('g', { transform: `translate(${OBS_X} ${y})` }, s1);
      const g = svg('g', { class: 'mr-obs' }, pos);
      svg('circle', { r: 7, class: 'mr-obs__dot' }, g);
      return g;
    });
    const obsHalo = svg('circle', { r: 30, fill: `url(#mr-go-${uid})`, class: 'mr-halo' }, obs[CORRECTED]);
    obs[CORRECTED].insertBefore(obsHalo, obs[CORRECTED].firstChild);
    const corrTag = text(s1, 'corrected', { x: OBS_X - 18, y: OBS_Y[CORRECTED] + 4, class: 'mr-t mr-t--tag mr-t--ok', 'text-anchor': 'end' });

    const conc = CONC_Y.map((y) => {
      const pos = svg('g', { transform: `translate(${CONC_X} ${y})` }, s1);
      const g = svg('g', { class: 'mr-conc' }, pos);
      svg('circle', { r: 40, fill: `url(#mr-gf-${uid})`, class: 'mr-halo' }, g);
      svg('rect', { x: -CONC_W / 2, y: -CONC_H / 2, width: CONC_W, height: CONC_H, rx: CONC_H / 2, class: 'mr-conc__box' }, g);
      svg('path', { d: 'M-22 -3 h44 M-22 4 h28', class: 'mr-conc__lines' }, g);
      return g;
    });
    const flagTags = CONC_Y.map((y, c) => (FLAGGED[c]
      ? text(s1, 'flagged', { x: CONC_X, y: y + CONC_H / 2 + 17, class: 'mr-t mr-t--tag mr-t--flag', 'text-anchor': 'middle' })
      : null)).filter(Boolean);

    const nextPos = svg('g', { transform: `translate(${NEXT[0]} ${NEXT[1]})` }, s1);
    const next = svg('g', { class: 'mr-next' }, nextPos);
    const nextHalo = svg('circle', { r: 80, fill: `url(#mr-gf-${uid})`, class: 'mr-halo' }, next);
    svg('rect', { x: -NEXT_W / 2, y: -NEXT_H / 2, width: NEXT_W, height: NEXT_H, rx: 10, class: 'mr-next__box' }, next);
    const planA = svg('g', { class: 'mr-plan mr-plan--a' }, next);
    [-16, 0, 16].forEach((x) => svg('circle', { cx: x, cy: -12, r: 4.5 }, planA));
    const planB = svg('g', { class: 'mr-plan mr-plan--b' }, next);
    svg('circle', { cx: -16, cy: -12, r: 4.5 }, planB);
    svg('rect', { x: -4.5, y: -16.5, width: 9, height: 9, transform: 'rotate(45 0 -12)' }, planB);
    svg('rect', { x: 11.5, y: -16.5, width: 9, height: 9, transform: 'rotate(45 16 -12)' }, planB);
    const statusA = text(next, 'planned', { x: 0, y: 18, class: 'mr-t mr-t--status', 'text-anchor': 'middle' });
    const statusB = text(next, 'changed', { x: 0, y: 18, class: 'mr-t mr-t--status mr-t--flag', 'text-anchor': 'middle' });

    const dotsG = svg('g', { class: 'mr-dots' }, s1);
    const dotPool = Array.from({ length: 8 }, () => svg('circle', { r: 3, class: 'mr-dot' }, dotsG));

    /* ---------------- strings ---------------- */
    const applyStrings = () => {
      const S = STRINGS[lang];
      root.setAttribute('aria-label', S.summary);
      root.querySelector('[data-k="tag"]').textContent = S.tag;
      texts.forEach(([t, key, line]) => {
        const v = S[key];
        t.textContent = Array.isArray(v) ? (v[line] || '') : v;
      });
      if (flow) {
        stepsList.innerHTML = S.steps.map((st, i) => `
          <li class="viz-caption"><span class="viz-caption__step">${i + 1} / ${STEPS}</span>
          <span class="viz-caption__title">${st.title}</span><span class="viz-caption__text">${st.text}</span></li>`).join('');
      } else {
        capStep.textContent = `${step + 1} / ${STEPS}`;
        capTitle.textContent = S.steps[step].title;
        capText.textContent = S.steps[step].text;
      }
    };

    /* ---------------- state ---------------- */
    const flaggedLinks = [
      ...linksOC.filter((l) => l.o === CORRECTED).map((l) => l.path),
      ...linksCN.filter((_, c) => FLAGGED[c]),
    ];
    const ocFlag = linksOC.filter((l) => l.o === CORRECTED);
    const allLinks = [...linksOC.map((l) => l.path), ...linksCN];

    const center = (x, y) => ({ svgOrigin: `${x} ${y}` });
    const o0 = { svgOrigin: '0 0' }; // inner groups sit at their translated origin

    // classes that carry colour state; CSS transitions animate them
    const setClasses = (st) => {
      const corr = st === 2;
      obs[CORRECTED].classList.toggle('is-corrected', corr);
      conc.forEach((g, c) => g.classList.toggle('is-flagged', corr && FLAGGED[c]));
      flaggedLinks.forEach((p) => p.classList.toggle('is-flagged', corr));
      next.classList.toggle('is-changed', corr);
    };

    const instant = (fn) => {
      root.classList.add('mr--instant');
      fn();
      void root.offsetWidth;
      root.classList.remove('mr--instant');
    };

    function applyState(st) {
      instant(() => {
        G.set(dotPool, { autoAlpha: 0 });
        G.set(ring, { autoAlpha: 0, scale: 1, ...center(OBS_X, OBS_Y[CORRECTED]) });
        // scene 0
        G.set(s0, { autoAlpha: st === 0 ? 1 : 0, x: 0, scale: 1, ...center(260, 200) });
        G.set([pathA, pathB], { strokeDashoffset: 0, opacity: 1 });
        G.set([headA, headB, groupA, groupB, cellLabel, fLabel, iLabel], { autoAlpha: 1, x: 0 });
        G.set([cell, nodeF, nodeI], { scale: 1, autoAlpha: 1, ...o0 });
        G.set([fBadge, iBadge, cellBadge], { scale: 1, autoAlpha: 1, svgOrigin: '0 0' });
        G.set([cellHalo, fHalo], { autoAlpha: 0.9 });
        G.set(iHalo, { autoAlpha: 0 });
        nodeF.classList.add('is-marked');
        nodeI.classList.add('is-checked');
        // scene 1
        G.set(s1, { autoAlpha: st >= 1 ? 1 : 0, x: 0 });
        G.set(headers, { autoAlpha: 1, y: 0 });
        G.set(allLinks, { strokeDashoffset: 0 });
        G.set([...obs, ...conc, next], { scale: 1, autoAlpha: 1, ...o0 });
        G.set(obs[CORRECTED], { scaleX: 1 });
        G.set(corrTag, { autoAlpha: st === 2 ? 1 : 0, x: 0 });
        G.set(flagTags, { autoAlpha: st === 2 ? 1 : 0, y: 0 });
        G.set(planA, { autoAlpha: st === 2 ? 0 : 1, scale: 1, svgOrigin: '0 -12' });
        G.set(planB, { autoAlpha: st === 2 ? 1 : 0, scale: 1, svgOrigin: '0 -12' });
        G.set(statusA, { autoAlpha: st === 2 ? 0 : 1, y: 0 });
        G.set(statusB, { autoAlpha: st === 2 ? 1 : 0, y: 0 });
        G.set([obsHalo], { autoAlpha: st === 2 ? 0.8 : 0 });
        G.set(nextHalo, { autoAlpha: st === 2 ? 0.35 : 0 });
        G.set(conc.map((g) => g.querySelector('.mr-halo')), { autoAlpha: (i) => (st === 2 && FLAGGED[i] ? 0.45 : 0) });
        setClasses(st);
      });
    }

    /* ---------------- dot travel helper ---------------- */
    let poolIdx = 0;
    const takeDot = () => dotPool[(poolIdx++) % dotPool.length];
    function travel(path, { duration = 1.2, cls = 'flag', ease = 'power1.inOut' } = {}) {
      const dot = takeDot();
      dot.setAttribute('class', `mr-dot mr-dot--${cls}`);
      const len = path.getTotalLength();
      const pr = { t: 0 };
      const place = () => {
        const p = path.getPointAtLength(pr.t * len);
        dot.setAttribute('transform', `translate(${p.x} ${p.y})`);
      };
      const t = G.timeline();
      t.set(dot, { autoAlpha: 0 })
        .call(place)
        .to(dot, { autoAlpha: 1, duration: 0.2 })
        .to(pr, { t: 1, duration, ease, onUpdate: place }, 0)
        .to(dot, { autoAlpha: 0, duration: 0.3 }, duration - 0.25);
      return t;
    }

    /* ---------------- transitions ---------------- */
    function intro0(t, at = 0, speed = 1) {
      const k = speed;
      t.set(s0, { autoAlpha: 1, x: 0, scale: 1 }, at);
      t.set([pathA, pathB], { strokeDashoffset: 1 }, at);
      t.set([headA, headB, groupA, groupB, cellLabel, fLabel, iLabel], { autoAlpha: 0 }, at);
      t.set([nodeF, nodeI], { scale: 0.6, autoAlpha: 0, ...o0 }, at);
      t.set([fBadge, iBadge], { scale: 0, autoAlpha: 0, svgOrigin: '0 0' }, at);
      t.set([cellHalo, fHalo, iHalo], { autoAlpha: 0 }, at);
      t.call(() => { nodeF.classList.remove('is-marked'); nodeI.classList.remove('is-checked'); }, null, at);
      t.fromTo(cell, { scale: 0.5, autoAlpha: 0, ...o0 }, { scale: 1, autoAlpha: 1, duration: 0.7 * k, ease: 'expo.out' }, at);
      t.fromTo(cellBadge, { scale: 0, svgOrigin: '0 0' }, { scale: 1, duration: 0.5 * k, ease: 'back.out(2)' }, at + 0.35 * k);
      t.to(cellHalo, { autoAlpha: 0.9, duration: 0.6 * k }, at + 0.35 * k);
      t.to(cellLabel, { autoAlpha: 1, duration: 0.5 * k }, at + 0.4 * k);
      t.to([pathA, pathB], { strokeDashoffset: 0, duration: 0.9 * k, ease: 'power3.inOut', stagger: 0.12 * k }, at + 0.55 * k);
      t.fromTo([groupA, groupB], { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.6 * k, ease: 'power3.out', stagger: 0.12 * k }, at + 0.85 * k);
      t.to([headA, headB], { autoAlpha: 1, duration: 0.3 * k, stagger: 0.12 * k }, at + 1.3 * k);
      t.to([nodeF, nodeI], { scale: 1, autoAlpha: 1, duration: 0.7 * k, ease: 'expo.out', stagger: 0.12 * k }, at + 1.3 * k);
      t.to([fLabel, iLabel], { autoAlpha: 1, duration: 0.5 * k, stagger: 0.12 * k }, at + 1.4 * k);
      t.call(() => nodeF.classList.add('is-marked'), null, at + 1.7 * k);
      t.to(fBadge, { scale: 1, autoAlpha: 1, duration: 0.5 * k, ease: 'back.out(2.2)' }, at + 1.7 * k);
      t.to(fHalo, { autoAlpha: 0.9, duration: 0.8 * k }, at + 1.7 * k);
      t.call(() => nodeI.classList.add('is-checked'), null, at + 1.85 * k);
      t.to(iBadge, { scale: 1, autoAlpha: 1, duration: 0.5 * k, ease: 'back.out(2.2)' }, at + 1.85 * k);
      return t;
    }

    function intro1(t, at = 0) {
      t.set(s1, { autoAlpha: 1, x: 0 }, at);
      t.set(allLinks, { strokeDashoffset: 1 }, at);
      t.set([...obs, ...conc, next], { scale: 0.4, autoAlpha: 0, ...o0 }, at);
      t.fromTo(headers, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.1 }, at);
      t.to(obs, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.8)', stagger: 0.05 }, at + 0.05);
      t.to(linksOC.map((l) => l.path), { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut', stagger: 0.03 }, at + 0.3);
      t.to(conc, { scale: 1, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.08 }, at + 0.6);
      t.to(linksCN, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut', stagger: 0.06 }, at + 0.9);
      t.to(next, { scale: 1, autoAlpha: 1, duration: 0.8, ease: 'expo.out' }, at + 1.15);
      return t;
    }

    function transition(from, to) {
      const t = G.timeline({ onComplete: () => { applyState(to); startIdle(); } });
      if (from === 0 && to === 1) {
        t.to(s0, { autoAlpha: 0, x: -24, duration: 0.5, ease: 'power2.in' }, 0);
        intro1(t, 0.35);
      } else if (from === 1 && to === 0) {
        t.to(s1, { autoAlpha: 0, x: 24, duration: 0.45, ease: 'power2.in' }, 0);
        intro0(t, 0.3, 0.6);
      } else if (from === 1 && to === 2) {
        const o = obs[CORRECTED];
        // flip the observation to its corrected state
        t.to(o, { scaleX: 0, duration: 0.18, ease: 'power2.in' }, 0);
        t.call(() => o.classList.add('is-corrected'), null, 0.18);
        t.to(o, { scaleX: 1, duration: 0.4, ease: 'back.out(2)' }, 0.18);
        t.to(obsHalo, { autoAlpha: 0.8, duration: 0.6 }, 0.2);
        t.fromTo(corrTag, { autoAlpha: 0, x: 8 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power3.out' }, 0.3);
        // ripple ring
        t.fromTo(ring, { autoAlpha: 0.9, scale: 1, ...center(OBS_X, OBS_Y[CORRECTED]) }, { autoAlpha: 0, scale: 5, duration: 1.1, ease: 'power2.out' }, 0.35);
        // travel to dependent conclusions
        ocFlag.forEach((l) => {
          t.add(travel(l.path, { duration: 0.75, ease: 'power2.in' }), 0.45);
          t.call(() => l.path.classList.add('is-flagged'), null, 0.5);
        });
        FLAGGED.forEach((f, c) => {
          if (!f) return;
          t.call(() => conc[c].classList.add('is-flagged'), null, 1.15);
          t.fromTo(conc[c], { scale: 1 }, { scale: 1.08, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 1.15);
          t.to(conc[c].querySelector('.mr-halo'), { autoAlpha: 0.45, duration: 0.5 }, 1.15);
          t.add(travel(linksCN[c], { duration: 0.6, ease: 'power2.in' }), 1.2);
          t.call(() => linksCN[c].classList.add('is-flagged'), null, 1.25);
        });
        t.fromTo(flagTags, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, 1.25);
        // next experiment changes plan
        t.call(() => next.classList.add('is-changed'), null, 1.8);
        t.to(planA, { autoAlpha: 0, scale: 0.6, duration: 0.3, ease: 'power2.in' }, 1.8);
        t.fromTo(planB, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2)' }, 2.05);
        t.to(statusA, { autoAlpha: 0, y: -6, duration: 0.25 }, 1.8);
        t.fromTo(statusB, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 2.05);
        t.to(nextHalo, { autoAlpha: 0.35, duration: 0.8 }, 1.85);
      } else if (from === 2 && to === 1) {
        const o = obs[CORRECTED];
        t.to([corrTag, ...flagTags], { autoAlpha: 0, duration: 0.3 }, 0);
        t.to([obsHalo, nextHalo, ...conc.map((g) => g.querySelector('.mr-halo'))], { autoAlpha: 0, duration: 0.5 }, 0);
        t.to(o, { scaleX: 0, duration: 0.16, ease: 'power2.in' }, 0);
        t.call(() => setClasses(1), null, 0.16);
        t.to(o, { scaleX: 1, duration: 0.35, ease: 'power3.out' }, 0.16);
        t.to(planB, { autoAlpha: 0, scale: 0.6, duration: 0.25 }, 0.1);
        t.to(planA, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'power3.out' }, 0.3);
        t.to(statusB, { autoAlpha: 0, duration: 0.2 }, 0.1);
        t.to(statusA, { autoAlpha: 1, y: 0, duration: 0.4 }, 0.3);
      }
      return t;
    }

    /* ---------------- idle ---------------- */
    function stopIdle() { idle?.kill(); idle = null; }
    function startIdle() {
      stopIdle();
      if (!active || rm || flow) return;
      if (step === 0) {
        // the two readings take turns: focus on A (formulation marked down),
        // then on B (formulation left untouched, instrument checked)
        const dimA = [pathA, headA, groupA];
        const dimB = [pathB, headB, groupB];
        idle = G.timeline({ repeat: -1, delay: 1.6, repeatDelay: 0 });
        idle.to(dimB, { opacity: 0.28, duration: 0.9, ease: 'sine.inOut' }, 0)
          .to(iBadge, { autoAlpha: 0.35, duration: 0.9 }, 0)
          .to(dimB, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 3)
          .to(iBadge, { autoAlpha: 1, duration: 0.9 }, 3)
          .to(dimA, { opacity: 0.28, duration: 0.9, ease: 'sine.inOut' }, 3)
          .call(() => nodeF.classList.remove('is-marked'), null, 3.1)
          .to(fBadge, { autoAlpha: 0, scale: 0.6, duration: 0.6 }, 3)
          .to(fHalo, { autoAlpha: 0, duration: 0.9 }, 3)
          .to(iHalo, { autoAlpha: 0.7, duration: 0.9 }, 3)
          .to(dimA, { opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 6)
          .call(() => nodeF.classList.add('is-marked'), null, 6.1)
          .to(fBadge, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2)' }, 6.1)
          .to(fHalo, { autoAlpha: 0.9, duration: 0.9 }, 6)
          .to(iHalo, { autoAlpha: 0, duration: 0.9 }, 6)
          .to({}, { duration: 2.4 }, 6.9);
      } else if (step === 1) {
        // occasional faint trace along one chain of sources
        idle = G.timeline({ repeat: -1, delay: 1.2, repeatDelay: 1.6 });
        idle.call(() => {
          const l = linksOC[Math.floor(Math.random() * linksOC.length)];
          const t = G.timeline({ onComplete: () => loose.delete(t) });
          loose.add(t);
          t.add(travel(l.path, { duration: 1.6, cls: 'faint' }));
          t.add(travel(linksCN[l.c], { duration: 1.1, cls: 'faint' }), 1.45);
        });
        idle.to({}, { duration: 2.8 });
      } else {
        // slow pulse along the flagged links
        idle = G.timeline({ repeat: -1, delay: 0.8, repeatDelay: 1.4 });
        ocFlag.forEach((l) => idle.add(travel(l.path, { duration: 1.5 }), 0));
        linksCN.forEach((p, c) => { if (FLAGGED[c]) idle.add(travel(p, { duration: 1.1 }), 1.35); });
      }
    }

    /* ---------------- render ---------------- */
    function killAll() {
      if (tl) { tl.kill(); tl = null; }
      stopIdle();
      loose.forEach((t) => t.kill());
      loose.clear();
      G.killTweensOf(dotPool);
    }

    function render(to, { animate = false, from = step, intro = false } = {}) {
      killAll();
      step = to;
      applyStrings();
      if (!animate) { applyState(to); startIdle(); return; }
      if (rm || (Math.abs(to - from) > 1 && !intro)) {
        // opacity only crossfade between settled states
        applyState(to);
        tl = G.timeline({ onComplete: startIdle });
        tl.fromTo(s, { opacity: 0.2 }, { opacity: 1, duration: 0.4, ease: 'power1.out' });
        return;
      }
      G.set(s, { opacity: 1 });
      if (intro) {
        applyState(to);
        tl = G.timeline({ onComplete: () => { applyState(to); startIdle(); } });
        if (to === 0) { G.set(s1, { autoAlpha: 0 }); intro0(tl, 0.15); }
        return;
      }
      applyState(from); // settle the previous step before playing the move
      tl = transition(from, to);
    }

    applyStrings();
    applyState(step);

    return {
      steps: STEPS,
      enter({ direction, step: st, immediate }) {
        active = true;
        if (flow) { applyState(STEPS - 1); return; }
        const first = direction > 0 && st === 0 && !immediate;
        if (first) render(0, { animate: true, intro: true });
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
        root.classList.remove('mr', 'mr--flow');
        root.replaceChildren();
      },
    };
  },
};
