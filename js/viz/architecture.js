// js/viz/architecture.js: "How the research agents would work" (brief 3.6)
//
// Panel `system`, 7 steps. A system diagram that builds up tier by tier
// (steps 0 to 5: inputs and coordinator, research agents, experiment queue,
// execution, independent review, revise and remember), then shows the whole
// loop alive with light packets flowing along every edge (step 6).
//
// Deck mode: an SVG laid out in real pixels from the measured stage size
// (text is always 12 to 15px, never scaled down), plus a slim HTML caption
// rail on the left. Flow mode: a purpose built vertical HTML layout of the
// same diagram, wires drawn in an SVG overlay, followed by the captions.

const STRINGS = {
  en: {
    summary: 'System diagram. Literature, prior data and expert questions go to a coordinating agent, which sets goals, budget and hypotheses. Three research agents, A, B and C, each pursue one hypothesis and keep their own private memory. Their requests go to one experiment queue, which records predictions, merges requests and checks limits. Each test is either an offline replay of a recorded result or an authorised DIGIBAT run, controlled by DIGIBAT. Independent review and shared evidence checks data quality, compares predictions and flags uncertainty, with a human expert for ambiguous cases. Checked observations return to every research agent, and the coordinator revises hypotheses or stops. Lessons go to long term scientific memory and skills, which the coordinator reuses. A read only explainer can explain one branch\'s decisions.',
    lit: 'Literature', prior: 'Prior data', expert: 'Expert questions',
    coord: 'Coordinating agent', coordSub: 'Goals, budget and hypotheses',
    mem: 'Long term scientific memory and skills', memSub: 'Lessons reused in the next study',
    agent: 'Research agent', hyp: 'Hypothesis',
    priv: 'Private memory',
    queue: 'Experiment queue', queueSub: 'Record predictions, merge requests and check limits',
    replay: 'Offline replay', replaySub: 'Reveal a recorded result',
    run: 'Authorised DIGIBAT run', runSub: 'Request a new measurement',
    facility: 'Controlled by DIGIBAT',
    review: 'Independent review and shared evidence', reviewSub: 'Check data quality, compare predictions and flag uncertainty',
    human: 'Human expert',
    explainer: 'Read only explainer',
    merged: 'Duplicates merged',
    ret: 'Return checked observations',
    revise: 'Revise hypotheses or stop',
    steps: [
      ['A coordinator turns questions into hypotheses', 'Expert questions, papers and prior data go in. Competing hypotheses come out.'],
      ['One agent per hypothesis', 'Each research agent pursues one hypothesis and keeps its own working notes.'],
      ['One queue for every request', 'The queue records predictions, merges duplicate requests, preserves planned replicates and checks limits.'],
      ['Offline first, DIGIBAT in control', 'The pilot would start offline by revealing recorded results. DIGIBAT would control all physical experiments.'],
      ['Independent review, shared evidence', 'A separate verifier checks predictions against observations and refers ambiguous cases to an expert. Verified data is shared with every agent.'],
      ['Revise, remember, or stop', 'At milestones or when results conflict, the coordinator proposes a new hypothesis, requests a control or stops. Lessons go to long term memory.'],
      ['The loop, running', 'Checked observations flow back to every agent. A read only agent could explain a decision using the evidence available at the time.'],
    ],
  },
  zh: {
    summary: '系统示意图。文献、已有数据和专家问题输入协调 Agent，由它设定目标、预算与假设。三个研究 Agent（A、B、C）各自追踪一个假设，并保留各自的私有记忆。它们的请求进入同一个实验队列：记录预测、合并请求、检查限额。每次测试要么是对已记录结果的离线 Replay，要么是由 DIGIBAT 控制、经授权的 DIGIBAT 实验。独立审核与共享证据环节检查数据质量、比对预测并标注不确定性，模糊情况交由人类专家判断。经核验的观测返回每个研究 Agent，协调 Agent 据此修订假设或停止。经验教训存入长期科学记忆与技能，供协调 Agent 复用。只读解释 Agent 可以解释某一分支的决策。',
    lit: '文献', prior: '已有数据', expert: '专家问题',
    coord: '协调 Agent', coordSub: '目标、预算与假设',
    mem: '长期科学记忆与技能', memSub: '经验在下一项研究中复用',
    agent: '研究 Agent', hyp: '假设',
    priv: '私有记忆',
    queue: '实验队列', queueSub: '记录预测、合并请求、检查限额',
    replay: '离线 Replay', replaySub: '揭示一条已记录的结果',
    run: '经授权的 DIGIBAT 实验', runSub: '申请一次新的测量',
    facility: '由 DIGIBAT 控制',
    review: '独立审核与共享证据', reviewSub: '检查数据质量、比对预测、标注不确定性',
    human: '人类专家',
    explainer: '只读解释 Agent',
    merged: '重复请求已合并',
    ret: '返回经核验的观测',
    revise: '修订假设或停止',
    steps: [
      ['协调 Agent 把问题转化为假设', '输入专家问题、文献和已有数据，产出相互竞争的假设。'],
      ['每个假设一个 Agent', '每个研究 Agent 追踪一个假设，并保留自己的工作笔记。'],
      ['所有请求进入同一队列', '队列记录预测、合并重复请求、保留计划中的重复实验，并检查限额。'],
      ['离线优先，DIGIBAT 掌控实验', '试点将先离线进行，揭示已记录的结果。所有实体实验均由 DIGIBAT 控制。'],
      ['独立审核，共享证据', '独立的验证者将预测与观测比对，把模糊情况交给专家。经核验的数据与每个 Agent 共享。'],
      ['修订、记忆或停止', '在里程碑处或结果相互矛盾时，协调 Agent 提出新假设、要求对照实验或停止。经验教训存入长期记忆。'],
      ['闭环运转', '经核验的观测回流到每个 Agent。只读 Agent 可以依据当时可得的证据解释一项决策。'],
    ],
  },
};

const STEPS = 7;
const LAYERS = 7;           // 0..5 build tiers, 6 = final step extras (explainer)
const HUES = ['a', 'b', 'c'];
const LETTERS = ['A', 'B', 'C'];
const SVGNS = 'http://www.w3.org/2000/svg';
let UID = 0;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = (v) => Math.round(v * 10) / 10;

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.append(e);
  return e;
}

// Orthogonal polyline with rounded corners
function orth(pts, r) {
  const p = pts.filter((q, i) => i === 0 || Math.abs(q[0] - pts[i - 1][0]) > 0.01 || Math.abs(q[1] - pts[i - 1][1]) > 0.01);
  const c = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = c[c.length - 1], b = p[i], d = p[i + 1];
    const cross = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]);
    if (Math.abs(cross) > 0.01) c.push(b);
  }
  if (p.length > 1) c.push(p[p.length - 1]);
  const f = (q) => `${r1(q[0])} ${r1(q[1])}`;
  let d = `M${f(c[0])}`;
  for (let i = 1; i < c.length - 1; i++) {
    const a = c[i - 1], b = c[i], n = c[i + 1];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const l2 = Math.hypot(n[0] - b[0], n[1] - b[1]);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [b[0] + ((a[0] - b[0]) / l1) * rr, b[1] + ((a[1] - b[1]) / l1) * rr];
    const p2 = [b[0] + ((n[0] - b[0]) / l2) * rr, b[1] + ((n[1] - b[1]) / l2) * rr];
    d += ` L${f(p1)} Q${f(b)} ${f(p2)}`;
  }
  if (c.length > 1) d += ` L${f(c[c.length - 1])}`;
  return d;
}

// Small filled arrowhead with its tip at (x, y)
function arrowD(x, y, dir, s) {
  const b = s * 1.25, h = s * 0.62;
  const pts = {
    d: [[x, y], [x - h, y - b], [x + h, y - b]],
    u: [[x, y], [x - h, y + b], [x + h, y + b]],
    r: [[x, y], [x - b, y - h], [x - b, y + h]],
    l: [[x, y], [x + b, y - h], [x + b, y + h]],
  }[dir];
  return `M${pts.map((q) => `${r1(q[0])} ${r1(q[1])}`).join(' L')} Z`;
}

// Small line glyphs (12 × 12 box), drawn at (x, cy) = left edge, vertical centre
function glyph(kind, x, cy, s, parent) {
  const g = svgEl('g', { class: `glyph glyph--${kind}`, transform: `translate(${r1(x)} ${r1(cy - 6 * s)}) scale(${s})` }, parent);
  if (kind === 'lock') {
    svgEl('rect', { x: 1.5, y: 5.5, width: 9, height: 6.5, rx: 1.5 }, g);
    svgEl('path', { d: 'M3.75 5.5 V3.75 a2.25 2.25 0 0 1 4.5 0 V5.5' }, g);
  } else if (kind === 'check') {
    svgEl('path', { d: 'M1.5 6.5 L4.75 9.5 L10.5 2.75' }, g);
  } else if (kind === 'person') {
    svgEl('circle', { cx: 6, cy: 3.5, r: 2.5 }, g);
    svgEl('path', { d: 'M1.25 11.5 a4.75 4.75 0 0 1 9.5 0' }, g);
  } else if (kind === 'eye') {
    svgEl('path', { d: 'M0.75 6 Q6 0.5 11.25 6 Q6 11.5 0.75 6 Z' }, g);
    svgEl('circle', { cx: 6, cy: 6, r: 1.75 }, g);
  } else if (kind === 'stack') {
    svgEl('path', { d: 'M6 1.5 L11 4 L6 6.5 L1 4 Z M1 7 L6 9.5 L11 7' }, g);
  }
  return g;
}

// Greedy line wrapping. English breaks at spaces; Chinese anywhere except
// inside Latin words and before punctuation.
function tokens(text, lang) {
  if (lang !== 'zh') return { list: text.split(/\s+/).filter(Boolean), sep: ' ' };
  const list = [];
  const re = /[A-Za-z0-9µ′.\-]+|\s+|./gu;
  let m;
  while ((m = re.exec(text))) {
    const tk = m[0];
    if (/^[、，。；：）」』！？]$/.test(tk) && list.length) list[list.length - 1] += tk;
    else list.push(tk);
  }
  return { list, sep: '' };
}


// Label along a vertical rail, with a knockout behind it. English reads
// bottom to top (rotated); Chinese is set upright in vertical writing.
function railText(parent, text, x, y, cls, k, lang) {
  const vertical = lang === 'zh';
  const g = svgEl('g', { class: 'rail-label', transform: vertical ? `translate(${r1(x)} ${r1(y)})` : `translate(${r1(x)} ${r1(y)}) rotate(-90)` }, parent);
  const t = svgEl('text', { class: `t-mono ${cls}`, x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
  if (vertical) t.setAttribute('style', 'writing-mode: vertical-rl; text-orientation: upright; letter-spacing: 0.12em');
  t.textContent = text;
  const len = t.getComputedTextLength() + 14 * k;
  const knock = vertical
    ? svgEl('rect', { class: 'knock', x: r1(-9 * k), y: r1(-len / 2), width: r1(18 * k), height: r1(len) })
    : svgEl('rect', { class: 'knock', x: r1(-len / 2), y: r1(-8 * k), width: r1(len), height: r1(16 * k) });
  g.insertBefore(knock, t);
  return g;
}

export default {
  init(root, ctx) {
    const G = ctx.gsap;
    const uid = ++UID;
    let lang = ctx.lang === 'zh' ? 'zh' : 'en';
    let step = ctx.mode === 'flow' ? STEPS - 1 : 0;
    let active = false;
    let destroyed = false;
    const S = () => STRINGS[lang];

    root.setAttribute('role', 'group');
    const summary = document.createElement('p');
    summary.className = 'sr-only';

    // Minimal setter that works with or without GSAP
    const set = (targets, vars) => {
      if (G) { G.set(targets, vars); return; }
      [].concat(targets).forEach((t) => { if (t && 'opacity' in vars) t.style.opacity = vars.opacity; });
    };

    /* ======================================================================
       FLOW MODE
       ====================================================================== */
    if (ctx.mode === 'flow') {
      root.classList.add('arch-flow');
      const wrapEl = document.createElement('div');
      wrapEl.className = 'archf';
      root.replaceChildren(summary, wrapEl);
      let ro = null;
      let raf = 0;

      const card = (n, name, sub, extra = '') => `<div class="archf__card archf__card--${n}" data-n="${n}">${extra ? '' : ''}<span class="archf__name">${name}</span>${sub ? `<span class="archf__sub">${sub}</span>` : ''}</div>`;
      const gl = (k) => `<svg class="archf__glyph archf__glyph--${k}" viewBox="0 0 12 12" aria-hidden="true">${{
        lock: '<rect x="1.5" y="5.5" width="9" height="6.5" rx="1.5"/><path d="M3.75 5.5 V3.75 a2.25 2.25 0 0 1 4.5 0 V5.5"/>',
        check: '<path d="M1.5 6.5 L4.75 9.5 L10.5 2.75"/>',
        person: '<circle cx="6" cy="3.5" r="2.5"/><path d="M1.25 11.5 a4.75 4.75 0 0 1 9.5 0"/>',
        eye: '<path d="M0.75 6 Q6 0.5 11.25 6 Q6 11.5 0.75 6 Z"/><circle cx="6" cy="6" r="1.75"/>',
      }[k]}</svg>`;

      const buildFlow = () => {
        const s = S();
        root.setAttribute('aria-label', s.summary);
        summary.textContent = s.summary;
        wrapEl.innerHTML = `
          <div class="archf__dia">
            <svg class="archf__wires" aria-hidden="true"></svg>
            <div class="archf__inputs" data-n="inputs">${[s.lit, s.prior, s.expert].map((x) => `<span class="archf__pill">${x}</span>`).join('')}</div>
            <div class="archf__top">
              ${card('coord', s.coord, s.coordSub)}
              ${card('mem', s.mem, s.memSub)}
            </div>
            <div class="archf__agents">
              ${HUES.map((h, i) => `
                <div class="archf__col" style="--h: var(--hue-${h})">
                  <div class="archf__card archf__card--agent" data-n="agent${i}">
                    <span class="archf__name">${s.agent} ${LETTERS[i]}</span>
                    <span class="archf__hyp">${s.hyp} ${LETTERS[i]}</span>
                    <span class="archf__priv">${s.priv}</span>
                  </div>
                  ${i === 1 ? `<div class="archf__expl" data-n="expl">${gl('eye')}<span>${s.explainer}</span></div>` : ''}
                </div>`).join('')}
            </div>
            ${card('queue', s.queue, s.queueSub)}
            <div class="archf__exec">
              ${card('replay', s.replay, s.replaySub)}
              <div class="archf__facility">
                <div class="archf__card archf__card--run" data-n="run">
                  <span class="archf__name">${s.run}</span>
                  <span class="archf__sub">${s.runSub}</span>
                  <span class="archf__legend">${gl('lock')}<span>${s.facility}</span></span>
                </div>
              </div>
            </div>
            <div class="archf__rev">
              <div class="archf__card archf__card--review" data-n="review"><span class="archf__name">${gl('check')}${s.review}</span><span class="archf__sub">${s.reviewSub}</span></div>
              <div class="archf__human" data-n="human">${gl('person')}<span>${s.human}</span></div>
            </div>
          </div>
          <ol class="viz-steps archf__steps" role="list">
            ${s.steps.slice(0, 6).map(([t, x], i) => `
              <li class="viz-caption archf__step">
                <span class="viz-caption__step">${i + 1} / 6</span>
                <span class="viz-caption__title">${t}</span>
                <span class="viz-caption__text">${x}</span>
              </li>`).join('')}
          </ol>`;
        drawWires();
      };

      const drawWires = () => {
        const dia = wrapEl.querySelector('.archf__dia');
        const svg = wrapEl.querySelector('.archf__wires');
        if (!dia || !svg) return;
        const W = dia.clientWidth, H = dia.clientHeight;
        if (!W || !H) return;
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('width', W);
        svg.setAttribute('height', H);
        svg.replaceChildren();
        const base = dia.getBoundingClientRect();
        const box = (n) => {
          const e = dia.querySelector(`[data-n="${n}"]`);
          const r = e.getBoundingClientRect();
          const x = r.left - base.left, y = r.top - base.top;
          return { x, y, w: r.width, h: r.height, r: x + r.width, b: y + r.height, cx: x + r.width / 2, cy: y + r.height / 2 };
        };
        const R = 6, A = 4.5;
        const edge = (pts, cls = '') => svgEl('path', { d: orth(pts, R), class: `edge ${cls}` }, svg);
        const arrow = (x, y, dir, cls = '') => svgEl('path', { d: arrowD(x, y, dir, A), class: `arrow ${cls}` }, svg);
        const lab = (text, x, y, cls) => railText(svg, text, x, y, cls, 1, lang);

        const inp = box('inputs'), coord = box('coord'), mem = box('mem');
        const ag = [0, 1, 2].map((i) => box(`agent${i}`));
        const expl = box('expl');
        const queue = box('queue'), replay = box('replay'), run = box('run');
        const fac = (() => { const e = dia.querySelector('.archf__facility'); const r = e.getBoundingClientRect(); return { y: r.top - base.top, b: r.bottom - base.top }; })();
        const review = box('review'), human = box('human');
        const Lr = 9, Rr = W - 9;

        // inputs -> coordinator
        edge([[coord.cx, inp.b + 2], [coord.cx, coord.y]]); arrow(coord.cx, coord.y, 'd');
        // coordinator <-> memory
        edge([[coord.r, coord.cy - 5], [mem.x, coord.cy - 5]], 'edge--mem'); arrow(mem.x, coord.cy - 5, 'r', 'arrow--mem');
        edge([[mem.x, coord.cy + 5], [coord.r, coord.cy + 5]], 'edge--mem'); arrow(coord.r, coord.cy + 5, 'l', 'arrow--mem');
        // coordinator -> agents
        const top2 = Math.min(...ag.map((a) => a.y));
        const bus1 = (Math.max(coord.b, mem.b) + top2) / 2;
        ag.forEach((a) => { edge([[coord.cx, coord.b], [coord.cx, bus1], [a.cx, bus1], [a.cx, a.y]]); arrow(a.cx, a.y, 'd'); });
        // agents -> queue (B leaves left of the explainer chip)
        const busQ = queue.y - 12;
        ag.forEach((a, i) => {
          const x = i === 1 ? a.x + 9 : a.cx;
          edge([[x, a.b], [x, busQ], [queue.cx, busQ], [queue.cx, queue.y]]);
        });
        arrow(queue.cx, queue.y, 'd');
        // explainer link
        svgEl('path', { d: `M${r1(expl.cx)} ${r1(ag[1].b)} V${r1(expl.y)}`, class: 'link link--b' }, svg);
        // queue -> execution
        const busE = (queue.b + Math.min(replay.y, fac.y)) / 2;
        [replay, run].forEach((n) => { edge([[queue.cx, queue.b], [queue.cx, busE], [n.cx, busE], [n.cx, n.y]]); arrow(n.cx, n.y, 'd'); });
        // execution -> review
        const busR = (Math.max(replay.b, fac.b) + review.y) / 2;
        [replay, run].forEach((n) => edge([[n.cx, n.b], [n.cx, busR], [review.cx, busR], [review.cx, review.y]]));
        arrow(review.cx, review.y, 'd');
        // human expert link
        svgEl('path', { d: `M${r1(human.cx)} ${r1(review.b)} V${r1(human.y)}`, class: 'link' }, svg);
        // return checked observations (left rail -> agents bus)
        const ry = review.cy;
        ag.forEach((a) => edge([[review.x, ry], [Lr, ry], [Lr, bus1], [a.cx, bus1], [a.cx, a.y]], 'edge--ret'));
        ag.forEach((a) => arrow(a.cx, a.y, 'd', 'arrow--ret'));
        lab(S().ret, Lr, (bus1 + ry) / 2, 'lab--ret');
        // revise hypotheses or stop (right rail -> coordinator top)
        const vy = review.y + 14;
        const topY = Math.min(coord.y, mem.y) - 12;
        const hookX = coord.r - 16;
        edge([[review.r, vy], [Rr, vy], [Rr, topY], [hookX, topY], [hookX, coord.y]], 'edge--rev');
        arrow(hookX, coord.y, 'd', 'arrow--rev');
        lab(S().revise, Rr, (topY + vy) / 2 + 20, 'lab--rev');
      };

      const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawWires); };
      buildFlow();
      if ('ResizeObserver' in window) { ro = new ResizeObserver(schedule); ro.observe(wrapEl); }
      document.fonts?.ready.then(() => { if (!destroyed) schedule(); });

      return {
        steps: 1,
        enter() {
          if (!G) return;
          const dia = wrapEl.querySelector('.archf__dia');
          G.fromTo(dia, { autoAlpha: 0 }, { autoAlpha: 1, duration: ctx.reducedMotion ? 0.3 : 0.8, ease: 'power2.out' });
        },
        goToStep() {},
        leave() {},
        setLang(next) { lang = next === 'zh' ? 'zh' : 'en'; buildFlow(); },
        destroy() { destroyed = true; ro?.disconnect(); cancelAnimationFrame(raf); root.replaceChildren(); },
      };
    }

    /* ======================================================================
       DECK MODE
       ====================================================================== */
    root.classList.add('arch-deck');
    const wrap = document.createElement('div');
    wrap.className = 'arch';
    wrap.innerHTML = `
      <div class="arch__rail">
        <div class="arch__ticks" aria-hidden="true">${Array.from({ length: STEPS }, () => '<span class="arch__tick"></span>').join('')}</div>
        <div class="viz-caption arch__caption" aria-live="polite">
          <span class="viz-caption__step" data-cap-step></span>
          <span class="viz-caption__title" data-cap-title></span>
          <span class="viz-caption__text" data-cap-text></span>
        </div>
      </div>
      <div class="arch__stage"></div>`;
    root.replaceChildren(summary, wrap);
    const stage = wrap.querySelector('.arch__stage');
    const capStep = wrap.querySelector('[data-cap-step]');
    const capTitle = wrap.querySelector('[data-cap-title]');
    const capText = wrap.querySelector('[data-cap-text]');
    const ticks = [...wrap.querySelectorAll('.arch__tick')];

    let built = null;       // current scene
    let tl = null;          // step transition timeline
    let idleCall = null;
    let idleTl = null;
    let ro = null;
    let raf = 0;
    let lastSize = '';

    /* ----------------------------- scene ------------------------------ */
    function build() {
      const W = Math.floor(stage.clientWidth), H = Math.floor(stage.clientHeight);
      stage.replaceChildren();
      built = null;
      if (W < 120 || H < 120) return;
      lastSize = `${W}x${H}`;
      const s = S();
      const k = clamp(Math.min(W / 860, H / 430), 1, 1.12);
      const svg = svgEl('svg', { class: 'arch__svg', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
      svg.style.setProperty('--k', k);
      stage.append(svg);

      // defs: soft glow for packets
      const defs = svgEl('defs', null, svg);
      const glowId = `arch-glow-${uid}`;
      const flt = svgEl('filter', { id: glowId, filterUnits: 'userSpaceOnUse', x: -20, y: -20, width: W + 40, height: H + 80 }, defs);
      svgEl('feGaussianBlur', { stdDeviation: 2.4, result: 'b' }, flt);
      const fm = svgEl('feMerge', null, flt);
      svgEl('feMergeNode', { in: 'b' }, fm);
      svgEl('feMergeNode', { in: 'SourceGraphic' }, fm);

      // measuring
      const meas = svgEl('text', { x: -9999, y: -9999, 'aria-hidden': 'true' }, svg);
      const tw = (str, cls) => { meas.setAttribute('class', cls); meas.textContent = str; return meas.getComputedTextLength(); };
      const wrapGreedy = (text, cls, maxW) => {
        const { list, sep } = tokens(text, lang);
        const lines = [];
        let cur = '';
        list.forEach((tk) => {
          if (/^\s+$/.test(tk)) { if (cur) cur += tk; return; }
          const next = cur ? (sep ? `${cur}${sep}${tk}` : `${cur}${tk}`) : tk;
          if (cur && tw(next.trim(), cls) > maxW) { lines.push(cur.trim()); cur = tk; } else cur = next;
        });
        if (cur.trim()) lines.push(cur.trim());
        return lines.map((l) => ({ text: l, w: tw(l, cls) }));
      };
      // Same line count as greedy wrapping, but with lines of similar length
      const wrapText = (text, cls, maxW) => {
        const first = wrapGreedy(text, cls, maxW);
        if (first.length < 2) return first;
        let lo = maxW * 0.4, hi = maxW, best = first;
        for (let i = 0; i < 7; i++) {
          const mid = (lo + hi) / 2;
          const tryL = wrapGreedy(text, cls, mid);
          if (tryL.length <= first.length && Math.max(...tryL.map((l) => l.w)) <= mid + 0.5) { best = tryL; hi = mid; } else lo = mid;
        }
        return best;
      };

      const padX = 14 * k, padY = 8 * k, lhN = 17 * k, lhS = 15 * k, gapNS = 3 * k;
      const GL = 12 * k, GLgap = 6 * k;
      const rad = 10 * k;

      // Node measure: { nameLines, subLines, w, h }
      const measureNode = ({ name, sub, maxW, minW = 0, glyphKind = null, subCls = 't-sub', nameCls = 't-name' }) => {
        const gw = glyphKind ? GL + GLgap : 0;
        const nameLines = wrapText(name, nameCls, maxW - 2 * padX - gw);
        const subLines = sub ? wrapText(sub, subCls, maxW - 2 * padX) : [];
        const contentW = Math.max(...nameLines.map((l, i) => l.w + (i === 0 ? gw : 0)), ...subLines.map((l) => l.w), 0);
        const w = clamp(contentW + 2 * padX, minW, Math.max(minW, maxW));
        const h = 2 * padY + nameLines.length * lhN + (subLines.length ? gapNS + subLines.length * lhS : 0);
        return { nameLines, subLines, w, h, glyphKind, subCls, nameCls };
      };

      /* ------------------------- horizontal layout ------------------------ */
      const Lr = 12, Rr = W - 12;
      const cx0 = 40 * k, cx1 = W - 40 * k;
      const Wc = cx1 - cx0;
      const C = (cx0 + cx1) / 2;

      // research agents with private memory tabs
      const agentM = [0, 1, 2].map((i) => measureNode({ name: `${s.agent} ${LETTERS[i]}`, sub: `${s.hyp} ${LETTERS[i]}`, subCls: 't-mono', maxW: 200 * k, minW: 150 * k }));
      const aw = Math.max(...agentM.map((m) => m.w));
      const ah = Math.max(...agentM.map((m) => m.h));
      const tabLines = wrapText(s.priv, 't-mono', 84 * k);
      const tabW = Math.max(...tabLines.map((l) => l.w)) + 20 * k;
      const tabH = tabLines.length * lhS + 12 * k;
      const tabGap = 6 * k;
      const gw = aw + tabGap + tabW;
      const pitch = clamp(Wc / 3, gw + 28 * k, gw + 110 * k);
      const groups = [0, 1, 2].map((i) => {
        const gc = C + (i - 1) * pitch;
        const ax = gc - gw / 2;
        return { ax, cx: ax + aw / 2, tx: ax + aw + tabGap };
      });

      // coordinator, centred over agent B so the trunk drops straight
      const coordM = measureNode({ name: s.coord, sub: s.coordSub, maxW: 300 * k, minW: 230 * k });
      const coordX = groups[1].cx - coordM.w / 2;

      // inputs
      const pillH = 20 * k, pillGap = 4 * k;
      const pills = [s.lit, s.prior, s.expert].map((t) => ({ t, w: tw(t, 't-mono') + 22 * k }));
      const pillsH = pills.length * pillH + (pills.length - 1) * pillGap;
      const inputsR = coordX - 54 * k;

      // long term memory, docked right of the coordinator
      const memX = coordX + coordM.w + 56 * k;
      const memM = measureNode({ name: s.mem, sub: s.memSub, maxW: Math.min(260 * k, Rr - 20 * k - memX), minW: 170 * k, glyphKind: 'stack' });

      // queue
      const queueM = measureNode({ name: s.queue, sub: s.queueSub, maxW: Math.min(560 * k, Wc * 0.7), minW: 300 * k });

      // execution
      const replayM = measureNode({ name: s.replay, sub: s.replaySub, maxW: 270 * k, minW: 220 * k });
      const runM = measureNode({ name: s.run, sub: s.runSub, maxW: 290 * k, minW: 220 * k, glyphKind: 'lock' });
      const exW = Math.max(replayM.w, runM.w);
      replayM.w = exW; runM.w = exW;
      const legLines = wrapText(s.facility, 't-mono', 92 * k);
      const legW = Math.max(...legLines.map((l) => l.w));
      const enclPad = 8 * k;
      const enclExtra = enclPad + 12 * k + legW + 12 * k; // to the right of the run node
      const dMin = exW / 2 + 28 * k;
      const dMax = Rr - 20 * k - enclExtra - exW / 2 - C;
      const d = Math.max(dMin, Math.min(pitch * 0.78, dMax));

      // review and human expert
      const humanW = tw(s.human, 't-name') + GL + GLgap + 24 * k;
      const humanH = 26 * k;
      const reviewM = measureNode({ name: s.review, sub: s.reviewSub, maxW: Math.min(620 * k, Wc - 2 * (humanW + 28 * k)), minW: 320 * k, glyphKind: 'check' });

      /* -------------------------- vertical layout ------------------------- */
      const h1 = Math.max(coordM.h, memM.h, pillsH);
      const h2 = Math.max(ah, tabH);
      const h3 = queueM.h;
      const h4 = Math.max(replayM.h, runM.h);
      const h5 = Math.max(reviewM.h, 12 * k + 8 * k + humanH + 1);
      const T = 14 * k;
      const minG = [30 * k, 46 * k, 34 * k, 32 * k];
      const maxG = minG.map((g) => g * 1.9);
      const fixed = T + h1 + h2 + h3 + h4 + h5 + 4;
      let gaps = minG.slice();
      let extra = H - fixed - gaps.reduce((a, b) => a + b, 0);
      if (extra > 0) {
        for (let pass = 0; pass < 3 && extra > 0.5; pass++) {
          const room = gaps.map((g, i) => maxG[i] - g);
          const tot = room.reduce((a, b) => a + b, 0);
          if (tot <= 0) break;
          const use = Math.min(extra, tot);
          gaps = gaps.map((g, i) => g + (use * room[i]) / tot);
          extra -= use;
        }
      } else if (extra < 0) {
        const shrink = Math.min(-extra, gaps.reduce((a, b) => a + b, 0) * 0.15);
        const tot = gaps.reduce((a, b) => a + b, 0);
        gaps = gaps.map((g) => g - (shrink * g) / tot);
        extra += shrink;
      }
      const offY = extra > 0 ? extra / 2 : 0;
      const totalH = Math.max(H, fixed + gaps.reduce((a, b) => a + b, 0));
      if (totalH > H) svg.setAttribute('viewBox', `0 0 ${W} ${Math.ceil(totalH)}`);

      const y1 = offY + T;
      const y2 = y1 + h1 + gaps[0];
      const y3 = y2 + h2 + gaps[1];
      const y4 = y3 + h3 + gaps[2];
      const y5 = y4 + h4 + gaps[3];

      // final boxes
      const box = (x, y, w, h) => ({ x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 });
      const coord = box(coordX, y1 + (h1 - coordM.h) / 2, coordM.w, coordM.h);
      const mem = box(memX, coord.cy - memM.h / 2, memM.w, memM.h);
      const pillBoxes = pills.map((p, i) => box(inputsR - p.w, coord.cy - pillsH / 2 + i * (pillH + pillGap), p.w, pillH));
      const agents = groups.map((g) => box(g.ax, y2 + (h2 - ah) / 2, aw, ah));
      const tabs = groups.map((g, i) => box(g.tx, agents[i].cy - tabH / 2, tabW, tabH));
      const queue = box(C - queueM.w / 2, y3, queueM.w, queueM.h);
      const replay = box(C - d - exW / 2, y4 + (h4 - replayM.h) / 2, exW, replayM.h);
      const run = box(C + d - exW / 2, y4 + (h4 - runM.h) / 2, exW, runM.h);
      const encl = box(run.x - enclPad, run.y - enclPad, run.w + enclExtra, run.h + 2 * enclPad);
      const review = box(C - reviewM.w / 2, y5 + (h5 - reviewM.h) / 2, reviewM.w, reviewM.h);
      const human = box(review.r + 22 * k, review.b - humanH, humanW, humanH);

      /* ------------------------------ drawing ----------------------------- */
      const ghostG = svgEl('g', { class: 'ghosts' }, svg);
      const layers = Array.from({ length: LAYERS }, (_, i) => {
        const g = svgEl('g', { class: 'layer', 'data-layer': i }, svg);
        const eg = svgEl('g', { class: 'layer__edges' }, g);
        const ng = svgEl('g', { class: 'layer__nodes' }, g);
        const lg = svgEl('g', { class: 'layer__labels' }, g);
        return { g, eg, ng, lg, nodes: [], edges: [], arrows: [], labels: [], ghosts: [], shown: false };
      });
      const fx = svgEl('g', { class: 'fx' }, svg);
      const edgesById = {};

      const ghost = (b, layer, rr = rad) => {
        const e = svgEl('rect', { class: 'ghost', x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: rr }, ghostG);
        layers[layer].ghosts.push(e);
      };

      const textLines = (g, lines, cls, cx, yTop, lh, glyphKind) => {
        lines.forEach((l, i) => {
          const y = yTop + lh * (i + 0.5);
          if (i === 0 && glyphKind) {
            const total = GL + GLgap + l.w;
            const x0 = cx - total / 2;
            glyph(glyphKind, x0, y, k, g);
            const t = svgEl('text', { class: cls, x: r1(x0 + GL + GLgap), y: r1(y), 'dominant-baseline': 'central' }, g);
            t.textContent = l.text;
          } else {
            const t = svgEl('text', { class: cls, x: r1(cx), y: r1(y), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
            t.textContent = l.text;
          }
        });
      };

      const node = (layer, kind, b, m, style) => {
        const g = svgEl('g', { class: `node node--${kind}` }, layers[layer].ng);
        if (style) g.setAttribute('style', style);
        svgEl('rect', { class: 'n-rect', x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: rad }, g);
        if (m) {
          textLines(g, m.nameLines, m.nameCls, b.cx, b.y + padY, lhN, m.glyphKind);
          if (m.subLines.length) textLines(g, m.subLines, `${m.subCls} n-sub`, b.cx, b.y + padY + m.nameLines.length * lhN + gapNS, lhS, null);
        }
        layers[layer].nodes.push(g);
        return g;
      };

      const edge = (layer, id, d, cls = '') => {
        const e = svgEl('path', { class: `edge ${cls}`, d }, layers[layer].eg);
        const len = e.getTotalLength();
        e.setAttribute('stroke-dasharray', `${r1(len + 1)} ${r1(len + 1)}`);
        const rec = { el: e, len, d, layer };
        layers[layer].edges.push(rec);
        if (id) edgesById[id] = rec;
        return rec;
      };
      const arrow = (layer, x, y, dir, cls = '') => {
        const e = svgEl('path', { class: `arrow ${cls}`, d: arrowD(x, y, dir, 4.6 * k) }, layers[layer].eg);
        layers[layer].arrows.push(e);
        return e;
      };
      const railLabel = (layer, text, x, y, cls) => {
        const g = railText(layers[layer].lg, text, x, y, cls, k, lang);
        layers[layer].labels.push(g);
        return g;
      };
      const RR = 9 * k;

      /* ---- layer 0: inputs and coordinator ---- */
      pillBoxes.forEach((b, i) => {
        const g = svgEl('g', { class: 'node node--pill' }, layers[0].ng);
        svgEl('rect', { class: 'n-rect', x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: b.h / 2 }, g);
        const t = svgEl('text', { class: 't-mono', x: r1(b.cx), y: r1(b.cy), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
        t.textContent = pills[i].t;
        layers[0].nodes.push(g);
        const x1 = b.r, y1p = b.cy, x2 = coord.x, y2p = coord.cy;
        const mx = (x2 - x1) * 0.55;
        edge(0, `in${i}`, `M${r1(x1)} ${r1(y1p)} C${r1(x1 + mx)} ${r1(y1p)} ${r1(x2 - mx)} ${r1(y2p)} ${r1(x2)} ${r1(y2p)}`);
      });
      arrow(0, coord.x, coord.cy, 'r');
      node(0, 'coord', coord, coordM);

      /* ---- layer 1: research agents ---- */
      const bus1 = (Math.max(coord.b, mem.b, pillBoxes[2].b) + y2) / 2;
      agents.forEach((a, i) => {
        edge(1, `f${i}`, orth([[coord.cx, coord.b], [coord.cx, bus1], [a.cx, bus1], [a.cx, a.y]], RR));
        arrow(1, a.cx, a.y, 'd');
      });
      agents.forEach((a, i) => {
        const hue = `--h: var(--hue-${HUES[i]})`;
        node(1, 'agent', a, agentM[i], hue);
        ghost(a, 1);
        const tb = tabs[i];
        const g = svgEl('g', { class: 'node node--tab', style: hue }, layers[1].ng);
        svgEl('path', { class: 'tab-link', d: `M${r1(a.r)} ${r1(a.cy)} H${r1(tb.x)}` }, g);
        svgEl('rect', { class: 'n-rect', x: r1(tb.x), y: r1(tb.y), width: r1(tb.w), height: r1(tb.h), rx: 6 * k }, g);
        tabLines.forEach((l, j) => {
          const t = svgEl('text', { class: 't-mono', x: r1(tb.cx), y: r1(tb.y + 6 * k + lhS * (j + 0.5)), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
          t.textContent = l.text;
        });
        layers[1].nodes.push(g);
        ghost(tb, 1, 6 * k);
      });

      /* ---- layer 2: experiment queue ---- */
      const busQ = queue.y - 12 * k;
      agents.forEach((a, i) => {
        edge(2, `q${i}`, orth([[a.cx, a.b], [a.cx, busQ], [queue.cx, busQ], [queue.cx, queue.y]], RR));
      });
      arrow(2, queue.cx, queue.y, 'd');
      node(2, 'queue', queue, queueM);
      ghost(queue, 2);
      // merge detail label (step 2 only)
      const mergedLabel = svgEl('text', { class: 't-mono merged-label', x: r1(queue.cx + 12 * k), y: r1(busQ - 10 * k), 'dominant-baseline': 'central', opacity: 0 }, fx);
      mergedLabel.textContent = s.merged;

      /* ---- layer 3: execution ---- */
      const busE = (queue.b + encl.y) / 2;
      [['rep', replay], ['run', run]].forEach(([id, n]) => {
        edge(3, `e_${id}`, orth([[queue.cx, queue.b], [queue.cx, busE], [n.cx, busE], [n.cx, n.y]], RR));
        arrow(3, n.cx, n.y, 'd');
      });
      {
        const g = svgEl('g', { class: 'node node--facility' }, layers[3].ng);
        svgEl('rect', { class: 'encl', x: r1(encl.x), y: r1(encl.y), width: r1(encl.w), height: r1(encl.h), rx: rad + enclPad }, g);
        const lx = run.r + 12 * k;
        const ly0 = run.cy - (legLines.length * lhS) / 2;
        legLines.forEach((l, j) => {
          const t = svgEl('text', { class: 't-mono legend', x: r1(lx), y: r1(ly0 + lhS * (j + 0.5)), 'dominant-baseline': 'central' }, g);
          t.textContent = l.text;
        });
        layers[3].nodes.push(g);
      }
      node(3, 'replay', replay, replayM);
      node(3, 'run', run, runM);
      ghost(replay, 3); ghost(run, 3);

      /* ---- layer 4: review, human expert, return path ---- */
      const busR = (Math.max(replay.b, encl.b) + review.y) / 2;
      [['rep', replay], ['run', run]].forEach(([id, n]) => {
        edge(4, `r_${id}`, orth([[n.cx, n.b], [n.cx, busR], [review.cx, busR], [review.cx, review.y]], RR));
      });
      arrow(4, review.cx, review.y, 'd');
      const reviewMidY = review.cy;
      agents.forEach((a, i) => {
        edge(4, `ret${i}`, orth([[review.x, reviewMidY], [Lr, reviewMidY], [Lr, bus1], [a.cx, bus1], [a.cx, a.y]], RR), 'edge--ret');
        arrow(4, a.cx, a.y, 'd', 'arrow--ret');
      });
      railLabel(4, s.ret, Lr, (bus1 + reviewMidY) / 2, 'lab--ret');
      node(4, 'review', review, reviewM);
      ghost(review, 4);
      {
        const g = svgEl('g', { class: 'node node--human' }, layers[4].ng);
        svgEl('path', { class: 'link', d: `M${r1(review.r)} ${r1(human.cy)} H${r1(human.x)}` }, g);
        svgEl('rect', { class: 'n-rect', x: r1(human.x), y: r1(human.y), width: r1(human.w), height: r1(human.h), rx: human.h / 2 }, g);
        const x0 = human.x + 12 * k;
        glyph('person', x0, human.cy, k, g);
        const t = svgEl('text', { class: 't-name', x: r1(x0 + GL + GLgap), y: r1(human.cy), 'dominant-baseline': 'central' }, g);
        t.textContent = s.human;
        layers[4].nodes.push(g);
        ghost(human, 4, human.h / 2);
      }

      /* ---- layer 5: revise, memory ---- */
      const vy = review.y + 13 * k;
      const topY = Math.max(3, coord.y - 13 * k);
      const hookX = coord.r - 30 * k;
      edge(5, 'rev', orth([[review.r, vy], [Rr, vy], [Rr, topY], [hookX, topY], [hookX, coord.y]], RR), 'edge--rev');
      arrow(5, hookX, coord.y, 'd', 'arrow--rev');
      railLabel(5, s.revise, Rr, (topY + vy) / 2, 'lab--rev');
      const my1 = coord.cy - 6 * k, my2 = coord.cy + 6 * k;
      edge(5, 'c2m', `M${r1(coord.r)} ${r1(my1)} H${r1(mem.x)}`, 'edge--mem');
      arrow(5, mem.x, my1, 'r', 'arrow--mem');
      edge(5, 'm2c', `M${r1(mem.x)} ${r1(my2)} H${r1(coord.r)}`, 'edge--mem');
      arrow(5, coord.r, my2, 'l', 'arrow--mem');
      node(5, 'mem', mem, memM);
      ghost(mem, 5);

      /* ---- layer 6: read only explainer on branch B ---- */
      {
        const tb = tabs[1];
        const ex = { h: 20 * k };
        const exText = tw(s.explainer, 't-mono');
        ex.w = exText + GL + GLgap + 20 * k;
        ex.x = Math.min(agents[1].cx + 12 * k, agents[2].cx - 12 * k - ex.w);
        ex.y = Math.max(agents[1].b, tb.b) + 6 * k;
        const g = svgEl('g', { class: 'node node--expl', style: '--h: var(--hue-b)' }, layers[6].ng);
        const lx = clamp(tb.cx, ex.x + 10 * k, ex.x + ex.w - 10 * k);
        svgEl('path', { class: 'link link--b', d: `M${r1(lx)} ${r1(tb.b)} V${r1(ex.y)}` }, g);
        svgEl('rect', { class: 'n-rect', x: r1(ex.x), y: r1(ex.y), width: r1(ex.w), height: r1(ex.h), rx: ex.h / 2 }, g);
        glyph('eye', ex.x + 10 * k, ex.y + ex.h / 2, k, g);
        const t = svgEl('text', { class: 't-mono', x: r1(ex.x + 10 * k + GL + GLgap), y: r1(ex.y + ex.h / 2), 'dominant-baseline': 'central' }, g);
        t.textContent = s.explainer;
        layers[6].nodes.push(g);
      }

      meas.remove();

      /* ----------------------------- packets ------------------------------ */
      const SEG = 18 * k;
      const packet = (id, cls) => {
        const e = edgesById[id];
        if (!e) return null;
        const p = svgEl('path', { class: `packet ${cls}`, d: e.d, filter: `url(#${glowId})` }, fx);
        p.setAttribute('stroke-dasharray', `${r1(SEG)} ${r1(e.len + SEG * 2)}`);
        p.style.strokeDashoffset = SEG;
        p.style.opacity = 0;
        return { el: p, len: e.len };
      };
      const pk = (ids, cls) => ids.map((id, i) => packet(id, typeof cls === 'function' ? cls(i) : cls)).filter(Boolean);
      const stages = [
        pk(['f0', 'f1', 'f2'], (i) => `packet--${HUES[i]}`),
        pk(['q0', 'q1', 'q2'], (i) => `packet--${HUES[i]}`),
        pk(['e_rep', 'e_run'], 'packet--txt'),
        pk(['r_rep', 'r_run'], 'packet--txt'),
        [...pk(['ret0', 'ret1', 'ret2'], 'packet--ok'), ...pk(['rev'], 'packet--acc')],
        pk(['c2m'], 'packet--txt'),
        pk(['m2c'], 'packet--txt'),
      ];

      // merge tokens (step 2 detail)
      const tokA = svgEl('circle', { class: 'tok tok--a', r: 3.6 * k, cx: 0, cy: 0, opacity: 0 }, fx);
      const tokB = svgEl('circle', { class: 'tok tok--b', r: 3.6 * k, cx: 0, cy: 0, opacity: 0 }, fx);
      const ring = svgEl('circle', { class: 'tok-ring', r: 4 * k, cx: r1(queue.cx), cy: r1(busQ), opacity: 0 }, fx);

      built = {
        svg, layers, stages, mergedLabel, tokA, tokB, ring,
        qA: edgesById.q0, qB: edgesById.q1, dropLen: queue.y - busQ,
      };
    }

    /* ----------------------------- states ------------------------------ */
    const nodeItems = (L) => L.nodes;
    const fadeItems = (L) => [...L.arrows, ...L.labels];
    const edgeEls = (L) => L.edges.map((e) => e.el);

    function setLayer(L, vis) {
      if (!G) {
        [...nodeItems(L), ...fadeItems(L), ...edgeEls(L)].forEach((e) => { e.style.opacity = vis ? 1 : 0; });
        L.edges.forEach((e) => { e.el.style.strokeDashoffset = 0; });
        return;
      }
      G.killTweensOf([...nodeItems(L), ...fadeItems(L), ...edgeEls(L)]);
      if (L.nodes.length) G.set(nodeItems(L), { opacity: vis ? 1 : 0, y: 0 });
      if (fadeItems(L).length) G.set(fadeItems(L), { opacity: vis ? 1 : 0 });
      L.edges.forEach((e) => G.set(e.el, { opacity: vis ? 1 : 0, strokeDashoffset: vis ? 0 : e.len + 1 }));
    }

    function revealLayer(t, L, at) {
      const rm = ctx.reducedMotion;
      const nodes = nodeItems(L);
      if (rm) {
        if (nodes.length) t.fromTo(nodes, { opacity: 0, y: 0 }, { opacity: 1, duration: 0.4, ease: 'none' }, at);
        L.edges.forEach((e) => t.fromTo(e.el, { opacity: 0, strokeDashoffset: 0 }, { opacity: 1, duration: 0.4, ease: 'none' }, at));
        if (fadeItems(L).length) t.fromTo(fadeItems(L), { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none' }, at + 0.1);
        return;
      }
      if (nodes.length) t.fromTo(nodes, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06 }, at);
      L.edges.forEach((e, i) => {
        t.set(e.el, { opacity: 1 }, at);
        t.fromTo(e.el, { strokeDashoffset: e.len + 1 }, { strokeDashoffset: 0, duration: 0.75, ease: 'power2.inOut' }, at + 0.18 + i * 0.03);
      });
      if (L.arrows.length) t.fromTo(L.arrows, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, at + 0.8);
      if (L.labels.length) t.fromTo(L.labels, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out' }, at + 0.95);
    }

    function hideLayer(t, L) {
      const all = [...nodeItems(L), ...fadeItems(L), ...edgeEls(L)];
      if (!all.length) return;
      t.to(all, { opacity: 0, duration: ctx.reducedMotion ? 0.3 : 0.4, ease: 'power2.out' }, 0);
      if (L.nodes.length) t.set(nodeItems(L), { y: 0 }, '>');
    }

    function settleLayer(t, L) {
      if (L.nodes.length) t.to(nodeItems(L), { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0);
      if (fadeItems(L).length) t.to(fadeItems(L), { opacity: 1, duration: 0.3 }, 0);
      L.edges.forEach((e) => t.to(e.el, { opacity: 1, strokeDashoffset: 0, duration: 0.3 }, 0));
    }

    function caption(i, animate) {
      const s = S();
      capStep.textContent = `${i + 1} / ${STEPS}`;
      capTitle.textContent = s.steps[i][0];
      capText.textContent = s.steps[i][1];
      ticks.forEach((tk, j) => { tk.classList.toggle('is-current', j === i); tk.classList.toggle('is-past', j < i); });
      if (!G) return;
      const els = [capStep, capTitle, capText];
      G.killTweensOf(els);
      if (animate && !ctx.reducedMotion) G.fromTo(els, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
      else if (animate) G.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'none' });
      else G.set(els, { opacity: 1, y: 0 });
    }

    function render(i, { animate = false } = {}) {
      step = i;
      root.dataset.step = String(i);
      tl?.kill();
      tl = null;
      caption(i, animate);
      if (!built) return;
      const t = animate && G ? G.timeline() : null;
      let order = 0;
      built.layers.forEach((L, li) => {
        const vis = li === 6 ? i === 6 : li <= i;
        const dim = i < 6 && li < i;
        L.g.classList.toggle('is-dim', dim);
        if (!t) setLayer(L, vis);
        else if (vis && !L.shown) revealLayer(t, L, order++ * 0.28);
        else if (!vis && L.shown) hideLayer(t, L);
        else if (vis) settleLayer(t, L);
        else setLayer(L, false);
        L.shown = vis;
        if (G && L.ghosts.length) {
          G.killTweensOf(L.ghosts);
          if (t) t.to(L.ghosts, { opacity: vis ? 0 : 1, duration: 0.5, ease: 'power1.out' }, 0);
          else G.set(L.ghosts, { opacity: vis ? 0 : 1 });
        }
      });
      // detail label belongs to step 2 only; tokens and packets are idle loops
      const b = built;
      if (G) {
        G.killTweensOf([b.mergedLabel, b.tokA, b.tokB, b.ring]);
        G.set([b.tokA, b.tokB, b.ring], { opacity: 0 });
        b.stages.flat().forEach((p) => { G.killTweensOf(p.el); G.set(p.el, { opacity: 0 }); });
        const showLabel = i === 2 && ctx.reducedMotion;
        if (t && i !== 2) t.to(b.mergedLabel, { opacity: 0, duration: 0.3 }, 0);
        else G.set(b.mergedLabel, { opacity: showLabel ? 1 : 0 });
      }
      tl = t;
    }

    /* ----------------------------- idle loops ----------------------------- */
    function stopIdle() {
      idleCall?.kill(); idleCall = null;
      idleTl?.kill(); idleTl = null;
      if (built && G) {
        G.killTweensOf([built.tokA, built.tokB, built.ring]);
        G.set([built.tokA, built.tokB, built.ring], { opacity: 0 });
        built.stages.flat().forEach((p) => { G.killTweensOf(p.el); G.set(p.el, { opacity: 0 }); });
      }
    }

    function place(el, rec, v) {
      const p = rec.el.getPointAtLength(clamp(v, 0, rec.len));
      el.setAttribute('transform', `translate(${r1(p.x)} ${r1(p.y)})`);
    }

    function mergeLoop() {
      const b = built;
      if (!b || !b.qA || !b.qB) return null;
      const t = G.timeline({ repeat: -1, repeatDelay: 1.6 });
      const pa = { v: 0 }, pb = { v: 0 };
      const stopA = b.qA.len - b.dropLen, stopB = b.qB.len - b.dropLen;
      t.call(() => { pa.v = 0; pb.v = 0; place(b.tokA, b.qA, 0); place(b.tokB, b.qB, 0); }, null, 0);
      t.set(b.ring, { opacity: 0, scale: 1, svgOrigin: `${b.ring.getAttribute('cx')} ${b.ring.getAttribute('cy')}` }, 0);
      t.to([b.tokA, b.tokB], { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0);
      t.to(pa, { v: stopA, duration: 1.3, ease: 'power2.inOut', onUpdate: () => place(b.tokA, b.qA, pa.v) }, 0.1);
      t.to(pb, { v: stopB, duration: 1.3, ease: 'power2.inOut', onUpdate: () => place(b.tokB, b.qB, pb.v) }, 0.1);
      t.to(b.tokA, { opacity: 0, duration: 0.25, ease: 'power1.in' }, 1.4);
      t.fromTo(b.ring, { opacity: 0.9, scale: 1 }, { opacity: 0, scale: 3, duration: 0.8, ease: 'power2.out' }, 1.4);
      t.to(b.mergedLabel, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 1.45);
      t.to(pb, { v: b.qB.len, duration: 0.45, ease: 'power1.in', onUpdate: () => place(b.tokB, b.qB, pb.v) }, 1.75);
      t.to(b.tokB, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 2.05);
      return t;
    }

    function packetLoop() {
      const b = built;
      if (!b) return null;
      const t = G.timeline({ repeat: -1, repeatDelay: 0.6 });
      let at = 0;
      b.stages.forEach((stage) => {
        let maxD = 0;
        stage.forEach((p) => {
          const dur = clamp(p.len / 300, 0.6, 1.6);
          maxD = Math.max(maxD, dur);
          t.set(p.el, { opacity: 1, strokeDashoffset: parseFloat(p.el.getAttribute('stroke-dasharray')) }, at);
          t.to(p.el, { strokeDashoffset: -p.len, duration: dur, ease: 'power1.inOut' }, at);
          t.set(p.el, { opacity: 0 }, at + dur);
        });
        at += maxD * 0.82;
      });
      return t;
    }

    function startIdle(delay = 0) {
      stopIdle();
      if (!active || !G || ctx.reducedMotion || !built) return;
      if (step !== 2 && step !== 6) return;
      idleCall = G.delayedCall(delay, () => {
        idleCall = null;
        if (!active || !built) return;
        idleTl = step === 2 ? mergeLoop() : step === 6 ? packetLoop() : null;
      });
    }

    /* ----------------------------- resize ----------------------------- */
    function rebuild() {
      if (destroyed) return;
      const size = `${Math.floor(stage.clientWidth)}x${Math.floor(stage.clientHeight)}`;
      stopIdle();
      tl?.kill(); tl = null;
      build();
      lastSize = size;
      render(step);
      if (active) startIdle(0.3);
    }
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const size = `${Math.floor(stage.clientWidth)}x${Math.floor(stage.clientHeight)}`;
        if (size !== lastSize || !built) rebuild();
      });
    };

    const s0 = S();
    root.setAttribute('aria-label', s0.summary);
    summary.textContent = s0.summary;
    build();
    render(step);
    if ('ResizeObserver' in window) { ro = new ResizeObserver(schedule); ro.observe(stage); }
    document.fonts?.ready.then(() => { if (!destroyed) rebuild(); });

    return {
      steps: STEPS,
      enter({ direction = 1, step: s = 0, immediate = false } = {}) {
        active = true;
        stopIdle();
        if (!built) rebuild();
        if (immediate || direction < 0 || !G) {
          render(s);
          startIdle(0.4);
          return;
        }
        // intro: everything hidden, then the requested step builds in
        if (built) built.layers.forEach((L) => { setLayer(L, false); L.shown = false; });
        render(s, { animate: true });
        startIdle(1.4);
      },
      goToStep(i, { immediate = false } = {}) {
        stopIdle();
        render(clamp(i, 0, STEPS - 1), { animate: !immediate });
        startIdle(immediate ? 0.3 : 1.3);
      },
      leave() {
        active = false;
        stopIdle();
      },
      setLang(next) {
        lang = next === 'zh' ? 'zh' : 'en';
        const s = S();
        root.setAttribute('aria-label', s.summary);
        summary.textContent = s.summary;
        rebuild();
      },
      destroy() {
        destroyed = true;
        active = false;
        stopIdle();
        tl?.kill();
        ro?.disconnect();
        cancelAnimationFrame(raf);
        root.replaceChildren();
      },
    };
  },
};
