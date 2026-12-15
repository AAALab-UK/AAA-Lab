// js/viz/loop.js: "loop" viz module (panel #loop, storyboard 3.5).
// The closed research loop as a hub and spoke ring: six numbered medallions
// on a thin ring around the current hypothesis. An amber pulse travels from
// station to station as the reader steps; step 7 is the second lap, where
// the pulse closes the circle and the centre label changes from H1 to H1′.
//
// Geometry lives in one SVG (viewBox units). All text is HTML laid over the
// SVG on a board that keeps the viewBox aspect, so type stays at real pixel
// sizes whatever the board scale.

const STRINGS = {
  en: {
    summary: 'The closed research loop: six stations on a ring, Propose, Predict, Choose a test, Run, Verify, and Revise and remember, around the hypothesis under test. After one lap the hypothesis H1 becomes H1′.',
    sub: 'Hypothesis under test',
    stations: ['Propose', 'Predict', 'Choose a test', 'Run', 'Verify', 'Revise and remember'],
    captions: [
      ['Propose', 'The coordinator would use expert questions, papers and prior data to propose hypotheses.'],
      ['Predict', 'Each agent would log its prediction and a result that could refute it.'],
      ['Choose a test', 'Within an agreed budget, with the reason for choosing it over the alternatives.'],
      ['Run', 'Offline replay reveals a recorded result. Any new measurement would be an authorised DIGIBAT run.'],
      ['Verify', 'A separate verifier would check predictions against observations and refer ambiguous cases to an expert.'],
      ['Revise and remember', 'Propose a new hypothesis, request a control or stop. The lesson would be stored with its conditions and sources.'],
      ['Second lap, a new question', 'The result changes the question, not only the next setting.'],
    ],
  },
  zh: {
    summary: '科研闭环：六个环节排列在一个圆环上，依次为提出假设、预测、选择测试、运行、验证、修正并记忆，环绕着待检验的假设。走完一圈后，假设 H1 变为 H1′。',
    sub: '待检验的假设',
    stations: ['提出假设', '预测', '选择测试', '运行', '验证', '修正并记忆'],
    captions: [
      ['提出假设', '协调 Agent 会结合专家问题、文献和已有数据提出假设。'],
      ['预测', '每个 Agent 会记录自己的预测，以及能够推翻它的结果。'],
      ['选择测试', '在约定预算内选择测试，并说明为何选它而非其他方案。'],
      ['运行', '离线 Replay 揭示一条已记录的结果。任何新的测量都将是经 DIGIBAT 授权的实验。'],
      ['验证', '独立的验证者会将预测与观测对照，并把含糊的情况交给专家判断。'],
      ['修正并记忆', '提出新假设、要求对照实验或停止。经验会连同实验条件与来源一并保存。'],
      ['第二圈，新的问题', '结果改变的是问题本身，而不只是下一组参数。'],
    ],
  },
};

const STEPS = 7;
const N = 6;
const IMAGES = ['loop-1-propose', 'loop-2-predict', 'loop-3-choose', 'loop-4-run', 'loop-5-verify', 'loop-6-remember'];

// Geometry (viewBox units)
const VBW = 860;
const VBH = 640;
const CX = 430;
const CY = 320;
const R = 200;        // ring radius
const MR = 54;        // medallion radius
const ACTIVE = 1.12;  // active medallion scale
const C = 2 * Math.PI * R;
const COMPACT_VB = [CX - 300, CY - 300, 600, 600]; // narrow screens: ring only, numbers only

const SVGNS = 'http://www.w3.org/2000/svg';

// Custom line glyphs, drawn in a 32 x 32 box centred on 0,0
const GLYPHS = [
  // 01 Propose: one seed, three competing branches
  `<circle cx="-10" cy="0" r="2.6" class="lp-gfill"/>
   <path d="M-7.4 0 C-1 0 1 -9 8 -9 M-7.4 0 H8 M-7.4 0 C-1 0 1 9 8 9"/>
   <circle cx="10.6" cy="-9" r="2.6"/><circle cx="10.6" cy="0" r="2.6"/><circle cx="10.6" cy="9" r="2.6"/>`,
  // 02 Predict: a measured curve, then a dashed forecast inside a band
  `<path d="M-13 -13 V12 H13"/>
   <path d="M-10 7 C-6 5 -4 0 0 -1"/>
   <path d="M0 -1 L11 -12 M0 -1 L11 -1" class="lp-gfaint"/>
   <path d="M0 -1 C4 -2 7 -5 11 -7" class="lp-gdash"/>`,
  // 03 Choose a test: one request forks into three, one is chosen
  `<path d="M0 -13 V-5 M0 -5 L-10 3 M0 -5 V3 M0 -5 L10 3"/>
   <circle cx="-10" cy="7.5" r="3.6"/><circle cx="0" cy="7.5" r="3.6"/>
   <circle cx="10" cy="7.5" r="3.6" class="lp-gfill"/>`,
  // 04 Run: a coin cell with a play mark
  `<circle cx="0" cy="0" r="12.5"/><circle cx="0" cy="0" r="8.5" class="lp-gfaint"/>
   <path d="M-2.6 -4 L4.2 0 L-2.6 4 Z"/>`,
  // 05 Verify: a lens over a check
  `<circle cx="-2.5" cy="-2.5" r="9"/><path d="M4 4 L12 12"/>
   <path d="M-6.5 -2.4 L-3.4 0.8 L2 -5.4"/>`,
  // 06 Revise and remember: a returning arrow around a stack of records
  `<path d="M12 2 A12 12 0 1 1 7.5 -9.4"/><path d="M7.9 -14.6 L7.5 -9.4 L12.6 -8.6"/>
   <path d="M-5.5 -4 H5.5 M-5.5 0 H5.5 M-5.5 4 H3"/>`,
];

const pad2 = (n) => String(n).padStart(2, '0');
const stationAngle = (i) => (i / N) * Math.PI * 2;
const stationPos = (i) => ({ x: CX + R * Math.sin(stationAngle(i)), y: CY - R * Math.cos(stationAngle(i)) });

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVGNS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(node);
  return node;
}

export default {
  init(root, ctx) {
    const gsap = ctx.gsap;
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    let lang = ctx.lang === 'zh' ? 'zh' : 'en';
    let step = flow ? STEPS - 1 : 0;
    let tl = null;
    let idle = [];
    let compact = false;
    let destroyed = false;
    const state = { t: step < N ? step / N : 1, lit: step < N ? step / N : 1 };

    root.classList.add('lp');
    root.setAttribute('role', 'group');

    /* ---------------- DOM ---------------- */
    root.innerHTML = `
      <div class="lp-stage">
        <div class="lp-board">
          <svg class="lp-svg" aria-hidden="true" focusable="false"></svg>
          <div class="lp-labels" aria-hidden="true"></div>
          <div class="lp-hub">
            <div class="lp-hub__h">
              <span class="lp-hub__label lp-hub__label--a">H1</span>
              <span class="lp-hub__label lp-hub__label--b">H1′</span>
            </div>
            <span class="lp-hub__sub" data-sub></span>
          </div>
        </div>
      </div>
      <div class="lp-caption viz-caption" aria-live="polite">
        <span class="viz-caption__step" data-cstep></span>
        <span class="viz-caption__title" data-ctitle></span>
        <span class="viz-caption__text" data-ctext></span>
      </div>
      <ol class="lp-steps viz-steps"></ol>
      <p class="sr-only" data-summary></p>`;

    const $ = (s) => root.querySelector(s);
    const stage = $('.lp-stage');
    const board = $('.lp-board');
    const svg = $('.lp-svg');
    const labelsLayer = $('.lp-labels');
    const caption = $('.lp-caption');
    const hLabelA = $('.lp-hub__label--a');
    const hLabelB = $('.lp-hub__label--b');
    const stepsList = $('.lp-steps');
    const subEl = $('[data-sub]');

    /* ---------------- SVG ---------------- */
    svg.setAttribute('viewBox', `${CX - VBW / 2} ${CY - VBH / 2} ${VBW} ${VBH}`);
    const uid = `lp${Math.random().toString(36).slice(2, 8)}`;
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <filter id="${uid}-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="${uid}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter>
      <radialGradient id="${uid}-hub" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="var(--accent)" stop-opacity="0.10"/>
        <stop offset="0.6" stop-color="var(--accent)" stop-opacity="0.025"/>
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-pulse" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="var(--accent)" stop-opacity="0.75"/>
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="${uid}-clip"><circle cx="0" cy="0" r="${MR}"/></clipPath>`;

    // Hub: soft light and a hairline dotted inner ring
    const hubGlow = el('circle', { cx: CX, cy: CY, r: 150, fill: `url(#${uid}-hub)`, class: 'lp-hubglow' }, svg);
    el('circle', { cx: CX, cy: CY, r: 128, class: 'lp-inner' }, svg);

    // Minor ticks just inside the ring
    const ticks = el('g', { class: 'lp-ticks' }, svg);
    for (let k = 0; k < 72; k++) {
      const a = (k / 72) * Math.PI * 2;
      const r1 = R - 7;
      const r2 = R - (k % 12 === 6 ? 15 : 11);
      el('line', { x1: CX + r1 * Math.sin(a), y1: CY - r1 * Math.cos(a), x2: CX + r2 * Math.sin(a), y2: CY - r2 * Math.cos(a) }, ticks);
    }

    // Ring, travelled arc, flash and pulse. Circles are rotated so that
    // their stroke starts at the top and runs clockwise.
    const rot = `rotate(-90 ${CX} ${CY})`;
    el('circle', { cx: CX, cy: CY, r: R, class: 'lp-ring', transform: rot }, svg);
    const arcGlow = el('circle', { cx: CX, cy: CY, r: R, class: 'lp-arc lp-arc--glow', transform: rot, filter: `url(#${uid}-soft)` }, svg);
    const arc = el('circle', { cx: CX, cy: CY, r: R, class: 'lp-arc', transform: rot }, svg);
    const trail = el('circle', { cx: CX, cy: CY, r: R, class: 'lp-trail', transform: rot }, svg);
    const flash = el('circle', { cx: CX, cy: CY, r: R, class: 'lp-flash', filter: `url(#${uid}-glow)` }, svg);

    // Medallions
    const meds = [];
    const medLayer = el('g', { class: 'lp-meds' }, svg);
    for (let i = 0; i < N; i++) {
      const p = stationPos(i);
      const g = el('g', { class: 'lp-med', transform: `translate(${p.x} ${p.y})` }, medLayer);
      const scaler = el('g', { class: 'lp-med__scale' }, g);
      const halo = el('circle', { r: MR + 16, class: 'lp-med__halo', filter: `url(#${uid}-glow)` }, scaler);
      el('circle', { r: MR, class: 'lp-med__disc' }, scaler);
      const glyph = el('g', { class: 'lp-glyph', transform: 'scale(1.45)' }, scaler);
      glyph.innerHTML = GLYPHS[i];
      const img = el('image', { x: -MR, y: -MR, width: MR * 2, height: MR * 2, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${uid}-clip)`, class: 'lp-med__img' }, scaler);
      el('circle', { r: MR, class: 'lp-med__rim' }, scaler);
      const ring = el('circle', { r: MR + 6, class: 'lp-med__ring' }, scaler);
      meds.push({ g, scaler, halo, img, ring, glow: 0 });

      // Photograph over the glyph, only once it has loaded
      const url = new URL(`../../assets/img/${IMAGES[i]}.webp`, import.meta.url).href;
      const probe = new Image();
      probe.decoding = 'async';
      probe.onload = () => {
        if (destroyed) return;
        img.setAttribute('href', url);
        g.classList.add('has-img');
        if (gsap && !rm) gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: 'power2.out' });
        else img.style.opacity = '1';
      };
      probe.src = url;
    }

    // Pulse: drawn beneath the medallions, so it slips under a station on
    // arrival (the amber ring marks it) and stays clear of the photographs
    const pulse = el('g', { class: 'lp-pulse' });
    svg.insertBefore(pulse, medLayer);
    const pulseHalo = el('circle', { r: 30, fill: `url(#${uid}-pulse)`, class: 'lp-pulse__halo' }, pulse);
    el('circle', { r: 6.5, class: 'lp-pulse__core' }, pulse);

    /* ---------------- Labels (HTML) ---------------- */
    const labels = [];
    for (let i = 0; i < N; i++) {
      const lab = document.createElement('div');
      lab.className = 'lp-label';
      lab.innerHTML = `<span class="lp-label__num">${pad2(i + 1)}</span><span class="lp-label__name"></span>`;
      labelsLayer.appendChild(lab);
      labels.push(lab);
    }

    // Current viewBox [x, y, w, h]; chosen in layout()
    let vb = [CX - VBW / 2, CY - VBH / 2, VBW, VBH];

    // Label placement, all outside the ring:
    //   01 (top)          beside the medallion, to the right
    //   04 (bottom)       beside the medallion, to the left
    //   02, 06 (upper)    above their medallion, centred on it
    //   03, 05 (lower)    below their medallion, centred on it
    // Stacking the side labels vertically keeps the figure narrow, so the
    // ring and its photographs can be large in a 7/12 column.
    const positionLabels = () => {
      const [vx, vy, vw, vh] = vb;
      const edge = MR * ACTIVE + 8; // active medallion with its amber ring
      for (let i = 0; i < N; i++) {
        const a = stationAngle(i);
        const ux = Math.sin(a);
        const uy = -Math.cos(a);
        const p = stationPos(i);
        let x;
        let y;
        let side;
        if (Math.abs(ux) < 0.3) {
          if (compact) {
            side = uy < 0 ? 'top' : 'bottom';
            x = p.x;
            y = p.y + Math.sign(uy) * (edge + 2);
          } else {
            side = uy < 0 ? 'top-right' : 'bottom-left';
            x = p.x - Math.sign(uy) * (edge + 2);
            y = uy < 0 ? CY - R - 18 : CY + R + 18;
          }
        } else {
          side = uy < 0 ? 'top' : 'bottom';
          x = p.x;
          y = p.y + Math.sign(uy) * (edge + 2);
        }
        const lab = labels[i];
        lab.style.left = `${((x - vx) / vw) * 100}%`;
        lab.style.top = `${((y - vy) / vh) * 100}%`;
        lab.dataset.side = side;
      }
    };

    /* ---------------- Layout ---------------- */
    // Vertical extent: ring, active medallion and one label row top and bottom
    // (labels are real pixels, about 40px high, so they are added after scaling)
    let LABEL_H = 6;
    const layout = () => {
      const r = stage.getBoundingClientRect();
      if (!r.width || (!flow && !r.height)) return;
      compact = r.width < 400;
      LABEL_H = compact ? 24 : 6; // compact: station numbers sit above and below
      root.classList.toggle('is-compact', compact);
      const capH = flow ? 0 : caption.offsetHeight + parseFloat(getComputedStyle(root).rowGap || 0);
      const availH = flow ? Infinity : r.height + 0; // stage already excludes the caption
      // Ring diameter about 62 percent of the smaller mount side
      const mountShort = flow ? r.width : Math.min(r.width, r.height + capH);
      const sTarget = (0.62 * mountShort) / (2 * R);
      // Fit: the top medallion plus its label row, and the same at the bottom
      const halfMed = R + MR * ACTIVE + 8;
      const sH = (availH - 2 * LABEL_H) / (2 * halfMed);
      // Fit width: side medallions plus half of the widest side label
      const halfLabel = compact ? 16 : 80;
      const sW = (r.width / 2 - halfLabel) / (R * Math.sin(Math.PI / 3));
      const s = Math.max(0.2, Math.min(sTarget, sH, sW, 1.2));
      const vw = r.width / s;
      const vh = flow ? (2 * halfMed + (2 * LABEL_H) / s) : r.height / s;
      vb = [CX - vw / 2, CY - vh / 2, vw, vh];
      svg.setAttribute('viewBox', vb.join(' '));
      const h = vh * s;
      if (flow) stage.style.height = `${h}px`;
      board.style.width = `${r.width}px`;
      board.style.height = `${h}px`;
      // Centre ring and caption together: the caption tucks up under the ring
      const used = (2 * halfMed) * s + 2 * LABEL_H;
      caption.style.top = flow ? "" : `${-Math.max(0, Math.floor((h - used) / 2))}px`;
      root.style.setProperty('--lp-u', s.toFixed(4));
      // The dotted inner ring would cut through the hub's sub label when small
      const subW = subEl.getBoundingClientRect().width || 170;
      root.classList.toggle('no-inner', 2 * 128 * s < subW + 28);
      positionLabels();
    };
    positionLabels();
    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);
    if (flow) ro.observe(root);

    /* ---------------- Drawing primitives ---------------- */
    const setArc = (lit) => {
      const len = Math.max(0, Math.min(1, lit)) * C;
      const dash = `${len} ${C}`;
      arc.setAttribute('stroke-dasharray', dash);
      arcGlow.setAttribute('stroke-dasharray', dash);
      arc.style.opacity = len > 0.5 ? '1' : '0';
      arcGlow.style.opacity = len > 0.5 ? '' : '0';
    };
    const TRAIL = 110;
    const setPulse = (t) => {
      const f = ((t % 1) + 1) % 1;
      const a = f * Math.PI * 2;
      pulse.setAttribute('transform', `translate(${CX + R * Math.sin(a)} ${CY - R * Math.cos(a)})`);
      trail.setAttribute('stroke-dasharray', `${TRAIL} ${C - TRAIL}`);
      trail.setAttribute('stroke-dashoffset', `${-(f * C - TRAIL)}`);
    };
    const draw = () => {
      setArc(state.lit);
      setPulse(state.t);
    };

    // Second lap idle: a medallion's amber ring brightens as the pulse passes
    const passGlow = () => {
      const f = ((state.t % 1) + 1) % 1;
      for (let i = 0; i < N; i++) {
        let d = Math.abs(f - i / N);
        d = Math.min(d, 1 - d);
        const g = Math.max(0, 1 - d / 0.045);
        meds[i].ring.style.opacity = String(g);
        meds[i].halo.style.opacity = String(g * 0.35);
      }
    };

    /* ---------------- Text ---------------- */
    const renderText = () => {
      const s = STRINGS[lang];
      root.setAttribute('aria-label', s.summary);
      $('[data-summary]').textContent = s.summary;
      $('[data-sub]').textContent = s.sub;
      labels.forEach((lab, i) => { lab.querySelector('.lp-label__name').textContent = s.stations[i]; });
      setCaption(step);
      if (flow) {
        stepsList.innerHTML = '';
        s.captions.forEach(([title, text], i) => {
          const li = document.createElement('li');
          li.className = 'lp-steps__item';
          li.innerHTML = `<span class="viz-caption__step"></span><span class="viz-caption__title"></span><span class="viz-caption__text"></span>`;
          li.children[0].textContent = i < N ? pad2(i + 1) : `${pad2(1)} · H1′`;
          li.children[1].textContent = title;
          li.children[2].textContent = text;
          stepsList.appendChild(li);
        });
      }
    };
    const setCaption = (i) => {
      const [title, text] = STRINGS[lang].captions[i];
      $('[data-cstep]').textContent = `${i + 1} / ${STEPS}`;
      $('[data-ctitle]').textContent = title;
      $('[data-ctext]').textContent = text;
    };

    /* ---------------- State per step ---------------- */
    const medTarget = (i, s) => {
      if (s >= N) return { opacity: 1, scale: i === 0 ? 1.08 : 1, ring: i === 0 ? 1 : 0 };
      if (i === s) return { opacity: 1, scale: ACTIVE, ring: 1 };
      return { opacity: i < s ? 0.85 : 0.45, scale: 1, ring: 0 };
    };
    const labelState = (i, s) => {
      labels[i].classList.toggle('is-active', s < N ? i === s : i === 0);
      labels[i].classList.toggle('is-dim', s < N && i !== s);
      labels[i].classList.toggle('is-visited', s < N && i < s);
    };
    const setHub = (s) => {
      const second = s >= N;
      if (gsap) {
        gsap.set(hLabelA, { autoAlpha: second ? 0 : 1, y: 0 });
        gsap.set(hLabelB, { autoAlpha: second ? 1 : 0, y: 0 });
      }
      root.classList.toggle('is-second', second);
    };

    const applyImmediate = (s) => {
      state.t = s < N ? s / N : 1;
      state.lit = state.t;
      draw();
      meds.forEach((m, i) => {
        const tg = medTarget(i, s);
        if (gsap) {
          gsap.set(m.g, { opacity: tg.opacity });
          gsap.set(m.scaler, { scale: tg.scale, svgOrigin: '0 0' });
        }
        m.ring.style.opacity = String(tg.ring);
        m.halo.style.opacity = String(tg.ring ? 0.35 : 0);
        labelState(i, s);
      });
      gsap?.set(flash, { opacity: 0 });
      gsap?.set(caption, { autoAlpha: 1, y: 0 });
      trail.style.opacity = s >= N && !rm ? '0.75' : '0';
      setHub(s);
      setCaption(s);
    };

    // Undo whatever the enter intro may have left half way
    const clearIntro = () => {
      if (!gsap) return;
      gsap.set(labels.map((l) => [...l.children]).flat(), { clearProps: 'opacity,visibility' });
      gsap.set(subEl, { clearProps: 'opacity,visibility,transform' });
      gsap.set(pulse, { clearProps: 'opacity' });
      meds.forEach((m) => gsap.set(m.scaler, { opacity: 1 }));
    };
    const killAll = (settle) => {
      const wasIntro = tl?.data === 'intro';
      tl?.kill();
      tl = null;
      stopIdle();
      if (wasIntro) {
        clearIntro();
        if (settle != null) applyImmediate(settle);
      }
    };

    /* ---------------- Idle loops ---------------- */
    const startIdle = () => {
      stopIdle();
      if (!gsap || rm || flow) return;
      if (step >= N) {
        // The pulse circulates slowly round the whole ring
        const t0 = 1;
        state.t = t0;
        idle.push(gsap.to(state, {
          t: t0 + 1, duration: 14, ease: 'none', repeat: -1, delay: 0.6,
          onUpdate: () => { setPulse(state.t); passGlow(); },
        }));
        idle.push(gsap.to(hubGlow, { opacity: 0.55, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      } else {
        const m = meds[step];
        idle.push(gsap.fromTo(m.halo, { opacity: 0.35 }, { opacity: 0.12, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
        idle.push(gsap.fromTo(pulseHalo, { scale: 1, svgOrigin: '0 0' }, { scale: 1.5, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, svgOrigin: '0 0' }));
      }
    };
    const stopIdle = () => {
      idle.forEach((tw) => tw.kill());
      idle = [];
      if (gsap) {
        gsap.set(hubGlow, { opacity: 1 });
        gsap.set(pulseHalo, { scale: 1, svgOrigin: '0 0' });
      }
    };

    /* ---------------- Transitions ---------------- */
    const swapCaption = (tline, at, s, direction) => {
      tline.to(caption, { autoAlpha: 0, y: rm ? 0 : -8 * direction, duration: 0.25, ease: 'power2.in' }, at);
      tline.call(() => setCaption(s), null, at + 0.25);
      tline.fromTo(caption, { autoAlpha: 0, y: rm ? 0 : 10 * direction }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'expo.out' }, at + 0.27);
    };

    const swapHub = (tline, at, toSecond) => {
      const out = toSecond ? hLabelA : hLabelB;
      const inn = toSecond ? hLabelB : hLabelA;
      const dir = toSecond ? 1 : -1;
      tline.call(() => root.classList.toggle('is-second', toSecond), null, at);
      if (rm) {
        tline.to(out, { autoAlpha: 0, duration: 0.4, ease: 'power1.out' }, at);
        tline.to(inn, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, at + 0.2);
        return;
      }
      tline.to(out, { autoAlpha: 0, y: -26 * dir, duration: 0.55, ease: 'power3.in' }, at);
      tline.fromTo(inn, { autoAlpha: 0, y: 18 * dir }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, at + 0.4);
    };

    const animateTo = (s, prev, direction) => {
      const target = s < N ? s / N : 1;
      tl = gsap.timeline({ onComplete: () => { tl = null; startIdle(); } });

      // Pulse position: the second lap idle may have moved it, start from where it is
      let from = prev < N ? prev / N : ((state.t % 1) + 1) % 1;
      if (prev >= N && from < target) from += 1; // step back the way it came
      state.t = from;
      state.lit = prev < N ? prev / N : 1;

      const travel = rm ? 0 : 1.15;
      const arrive = rm ? 0 : 0.7;
      if (rm) {
        tl.call(() => { state.t = target; state.lit = target; draw(); }, null, 0);
      } else {
        tl.to(state, { t: target, lit: target, duration: travel, ease: 'power3.inOut', onUpdate: draw }, 0);
        // A short comet tail makes the pulse read clearly between stations
        tl.to(trail, { opacity: 0.85, duration: 0.25, ease: 'power1.out' }, 0);
        tl.to(trail, { opacity: s >= N ? 0.75 : 0, duration: 0.45, ease: 'power1.inOut' }, travel - 0.2);
      }

      meds.forEach((m, i) => {
        const tg = medTarget(i, s);
        const leaving = i === prev || (prev >= N && i === 0);
        const at = i === s || (s >= N && i === 0) ? arrive : (leaving ? 0 : 0.1);
        tl.to(m.g, { opacity: tg.opacity, duration: rm ? 0.4 : 0.6, ease: 'power2.out' }, at);
        if (rm) tl.set(m.scaler, { scale: tg.scale, svgOrigin: '0 0' }, 0);
        else tl.to(m.scaler, { scale: tg.scale, svgOrigin: '0 0', duration: 0.8, ease: 'expo.out' }, at);
        tl.to(m.ring, { opacity: tg.ring, duration: rm ? 0.4 : 0.5, ease: 'power2.out' }, at);
        tl.to(m.halo, { opacity: tg.ring ? 0.35 : 0, duration: 0.6, ease: 'power2.out' }, at);
        tl.call(() => labelState(i, s), null, at);
      });

      swapCaption(tl, rm ? 0 : 0.25, s, direction);

      if (s >= N && prev < N) {
        // The circle closes: a soft flash round the ring, then H1 becomes H1′
        if (!rm) {
          tl.fromTo(flash, { opacity: 0, scale: 1, svgOrigin: `${CX} ${CY}` }, { opacity: 0.85, scale: 1.015, svgOrigin: `${CX} ${CY}`, duration: 0.35, ease: 'power2.out' }, travel);
          tl.to(flash, { opacity: 0, scale: 1.04, svgOrigin: `${CX} ${CY}`, duration: 1.1, ease: 'power2.out' }, travel + 0.35);
        }
        swapHub(tl, rm ? 0.1 : travel + 0.15, true);
      } else if (s < N && prev >= N) {
        swapHub(tl, 0, false);
      }
    };

    const render = (s, { animate = false, direction = 1 } = {}) => {
      const prev = step;
      killAll(prev);
      step = s;
      if (!gsap) { applyImmediate(s); return; }
      if (animate && Math.abs(s - prev) === 1) animateTo(s, prev, direction);
      else { applyImmediate(s); startIdle(); }
    };

    /* ---------------- Boot ---------------- */
    root.classList.toggle('is-flow', flow);
    renderText();
    applyImmediate(step);
    layout();

    return {
      steps: flow ? 1 : STEPS,
      enter({ direction = 1, step: s = 0, immediate } = {}) {
        if (flow) { killAll(); applyImmediate(STEPS - 1); return; }
        const target = Math.max(0, Math.min(STEPS - 1, s | 0));
        killAll();
        step = target;
        applyImmediate(target);
        if (!immediate && direction > 0 && gsap && !rm) {
          // Intro: the ring draws its medallions in, the pulse lands on Propose
          tl = gsap.timeline({ data: 'intro', onComplete: () => { tl = null; clearIntro(); startIdle(); } });
          const sc = meds.map((m) => m.scaler);
          const targetScale = meds.map((m, i) => medTarget(i, target).scale);
          tl.fromTo(sc, { scale: 0.6, opacity: 0, svgOrigin: '0 0' }, { scale: (i) => targetScale[i], opacity: 1, svgOrigin: '0 0', duration: 0.9, ease: 'expo.out', stagger: 0.07 }, 0.15);
          tl.from(labels.map((l) => l.children), { autoAlpha: 0, duration: 0.6, ease: 'power2.out', stagger: 0.035 }, 0.35);
          tl.from([hLabelA, subEl], { autoAlpha: 0, y: 14, duration: 0.8, ease: 'expo.out', stagger: 0.08 }, 0.3);
          tl.from(pulse, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.8);
          tl.from(caption, { autoAlpha: 0, y: 12, duration: 0.7, ease: 'expo.out' }, 0.5);
        } else {
          startIdle();
        }
      },
      goToStep(i, { direction = 1, immediate } = {}) {
        if (flow) return;
        const target = Math.max(0, Math.min(STEPS - 1, i | 0));
        render(target, { animate: !immediate, direction });
      },
      leave() {
        tl?.progress(1);
        killAll();
      },
      setLang(next) {
        lang = next === 'zh' ? 'zh' : 'en';
        renderText();
        layout();
      },
      destroy() {
        destroyed = true;
        killAll();
        ro.disconnect();
        root.style.removeProperty('height');
        root.style.removeProperty('position');
        root.replaceChildren();
        root.classList.remove('lp', 'is-compact', 'is-roomy', 'is-second', 'is-flow');
      },
    };
  },
};
