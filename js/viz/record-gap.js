// js/viz/record-gap.js: panel #record, 2 steps (brief 3.3).
// One cell record card, typeset like a lab record sheet. Step 0: the five
// rows a record keeps today, with schematic values. Step 1: six new rows write
// themselves in beneath a divider, so the card becomes a decision record.
// All values are generic placeholders: no cell IDs, no numbers.

const STRINGS = {
  en: {
    summary: 'The example links a cell to its materials, settings, batch, instrument log and measurements. An agent could add a hypothesis, prediction, alternatives and a reason for choosing the test.',
    tag: 'Illustration',
    title: 'Cell record',
    cell: 'Cell',
    keys: ['Materials', 'Parameters', 'Batch and replicate', 'Instrument log', 'Measurements'],
    chips: ['cathode', 'anode', 'electrolyte', 'separator'],
    params: ['volume', 'spacer', 'rate'],
    batch: ['batch', 'replicate'],
    channel: 'channel',
    events: 'events',
    cycling: 'cycling data',
    divider: 'Decision record · illustration',
    added: [
      [
        "Hypothesis",
        "Volume affects performance"
      ],
      [
        "Prediction",
        "At fixed separator, capacity differs by volume"
      ],
      [
        "Evidence against",
        "Little difference in a precise matched test"
      ],
      [
        "Alternative",
        "Separator material may matter"
      ],
      [
        "Choice and reason",
        "Seek matched data to isolate one factor"
      ],
      [
        "Review",
        "No matched pair here. Keep the question open."
      ]
    ],
    steps: [
      { title: 'What the record keeps today', text: 'A good record already links each cell to its materials, settings and measurements.' },
      { title: 'The record becomes a decision record', text: 'Record the prediction, what would weaken it and why this test is worth doing.' },
    ],
  },
  zh: {
    summary: '示例将电池与材料、参数、批次、仪器日志和测量结果关联。智能体还可补充假设、事前预测、备选方案和选择理由。',
    tag: '示意',
    title: '电池记录',
    cell: '电池',
    keys: ['材料', '参数', '批次与重复', '仪器日志', '测量数据'],
    chips: ['正极', '负极', '电解液', '隔膜'],
    params: ['用量', '垫片', '倍率'],
    batch: ['批次', '重复'],
    channel: '通道',
    events: '事件',
    cycling: '循环数据',
    divider: '决策记录示意',
    added: [
      [
        "待检验假设",
        "用量可能影响性能"
      ],
      [
        "事前预测",
        "固定隔膜，容量会随用量而变化"
      ],
      [
        "不利证据",
        "精确的匹配对照显示差异很小"
      ],
      [
        "备选解释",
        "隔膜材料也可能产生影响"
      ],
      [
        "选择与理由",
        "寻找匹配数据，分离单个因素"
      ],
      [
        "复核",
        "缺少匹配对照，结论待定"
      ]
    ],
    steps: [
      { title: '今天的记录保存什么', text: '完善的记录已经把每个电池与其材料、参数和测量数据关联起来。' },
      { title: '记录成为决策记录', text: '记录事前预测、可能削弱假设的证据，以及选择测试的理由。' },
    ],
  },
};

const STEPS = 2;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function kv(label) {
  const w = el('span', 'rg-kv');
  w.append(el('span', 'rg-kvk', label), el('span', 'rg-bar'));
  return w;
}

function sparkline() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 96 20');
  svg.setAttribute('class', 'rg-spark');
  svg.setAttribute('aria-hidden', 'true');
  const p = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    const y = 4 + 9 * u + 3 * Math.pow(u, 3) + (i % 2 ? 0.6 : -0.4) * (1 - u);
    p.push(`${(2 + u * 92).toFixed(1)},${y.toFixed(1)}`);
  }
  const line = document.createElementNS(NS, 'polyline');
  line.setAttribute('points', p.join(' '));
  svg.append(line);
  return svg;
}

function ticks() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 72 12');
  svg.setAttribute('class', 'rg-ticks');
  svg.setAttribute('aria-hidden', 'true');
  [2, 7, 10, 19, 23, 31, 40, 44, 52, 61, 64, 70].forEach((x, i) => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x); l.setAttribute('x2', x);
    l.setAttribute('y1', i % 3 === 0 ? 1 : 4); l.setAttribute('y2', 11);
    svg.append(l);
  });
  return svg;
}

export default {
  init(root, ctx) {
    const g = ctx.gsap;
    const flow = ctx.mode === 'flow';
    const rm = !!ctx.reducedMotion;
    let lang = STRINGS[ctx.lang] ? ctx.lang : 'en';
    let step = flow ? STEPS - 1 : 0;
    let active = false;
    let tl = null;
    let blink = null;
    let E = null;

    function build() {
      const T = STRINGS[lang];
      root.replaceChildren();
      root.setAttribute('role', 'group');
      root.setAttribute('aria-label', T.summary);
      const wrap = el('div', `rg${flow ? ' rg--flow' : ''}`);
      const card = el('div', 'rg-card');

      const head = el('div', 'rg-head');
      const hl = el('div', 'rg-head-l');
      hl.append(el('span', 'rg-title', T.title));
      const idr = el('span', 'rg-id');
      idr.append(el('span', 'rg-kvk', T.cell), el('span', 'rg-bar rg-bar--id'));
      hl.append(idr);
      head.append(hl, el('span', 'tag tag--illustration', T.tag));
      card.append(head);

      const list = el('div', 'rg-list');
      T.keys.forEach((k, i) => {
        const row = el('div', 'rg-row');
        const v = el('div', 'rg-v');
        if (i === 0) {
          T.chips.forEach((c) => v.append(el('span', 'rg-chip', c)));
        } else if (i === 1) {
          T.params.forEach((p) => v.append(kv(p)));
        } else if (i === 2) {
          T.batch.forEach((p) => v.append(kv(p)));
        } else if (i === 3) {
          v.append(kv(T.channel));
          const ev = el('span', 'rg-kv');
          ev.append(el('span', 'rg-kvk', T.events), ticks());
          v.append(ev);
        } else {
          v.append(sparkline(), el('span', 'rg-kvk', T.cycling));
        }
        row.append(el('div', 'rg-k', k), v);
        list.append(row);
      });
      card.append(list);

      const divider = el('div', 'rg-div');
      const divLabel = el('span', 'rg-div-label', T.divider);
      const divLine = el('span', 'rg-div-line');
      const divLit = el('span', 'rg-div-lit');
      divLine.append(divLit);
      divider.append(divLabel, divLine);
      card.append(divider);

      const list2 = el('div', 'rg-list rg-list--new');
      const added = T.added.map(([k, v]) => {
        const row = el('div', 'rg-row is-new');
        const kc = el('div', 'rg-k');
        const kt = el('span', 'rg-kt', k);
        const kg = el('span', 'rg-ghost');
        kc.append(kt, kg);
        const vc = el('div', 'rg-v');
        const type = el('span', 'rg-type');
        const chars = Array.from(v).map((ch) => {
          const s = el('span', 'rg-ch', ch);
          type.append(s);
          return s;
        });
        const vg = el('span', 'rg-ghost rg-ghost--v');
        vc.append(type, vg);
        row.append(kc, vc);
        list2.append(row);
        return { row, kt, ghosts: [kg, vg], type, chars };
      });
      card.append(list2);
      const caret = el('span', 'rg-caret');
      caret.setAttribute('aria-hidden', 'true');

      wrap.append(card);

      let cap = null;
      if (flow) {
        const ol = el('ol', 'viz-steps rg-steps');
        T.steps.forEach((s) => {
          const li = el('li', 'viz-caption');
          li.append(el('span', 'viz-caption__title', s.title), el('span', 'viz-caption__text', s.text));
          ol.append(li);
        });
        wrap.append(ol);
      } else {
        cap = {
          box: el('div', 'viz-caption rg-cap'),
          step: el('span', 'viz-caption__step'),
          title: el('span', 'viz-caption__title'),
          text: el('span', 'viz-caption__text'),
        };
        cap.box.append(cap.step, cap.title, cap.text);
        cap.box.setAttribute('aria-live', 'polite');
        wrap.append(cap.box);
      }
      root.append(wrap);
      E = { wrap, card, divider, list2, divLabel, divLit, added, caret, cap };
    }

    function setCaption(i) {
      if (!E.cap) return;
      const s = STRINGS[lang].steps[i];
      E.cap.step.textContent = `${i + 1} / ${STEPS}`;
      E.cap.title.textContent = s.title;
      E.cap.text.textContent = s.text;
    }

    function stopBlink() { blink?.kill(); blink = null; }
    function startBlink() {
      stopBlink();
      g.set(E.caret, { opacity: 1 });
      if (rm || !active || step !== 1 || flow) return;
      blink = g.to(E.caret, { opacity: 0, duration: 0.6, ease: 'steps(1)', repeat: -1, yoyo: true, delay: 0.6 });
    }
    function caretTo(i) {
      if (i < 0) { E.caret.remove(); return; }
      E.added[i].type.after(E.caret);
    }

    function setInstant(i) {
      const on = i === 1;
      const A = E.added;
      g.set(E.divLabel, { opacity: on ? 1 : 0, x: 0 });
      g.set(E.divLit, { scaleX: on ? 1 : 0, transformOrigin: '0% 50%' });
      A.forEach((r) => {
        g.set(r.kt, { opacity: on ? 1 : 0, y: 0 });
        g.set(r.chars, { opacity: on ? 1 : 0 });
        g.set(r.ghosts, { opacity: on ? 0 : 1 });
      });
      if (on && !flow) caretTo(A.length - 1); else caretTo(-1);
      g.set(E.caret, { opacity: 1 });
    }

    function killTl() { tl?.kill(); tl = null; }

    function render(i, { animate = false, dir = 1 } = {}) {
      killTl();
      stopBlink();
      const prev = step;
      step = i;
      // The first step leaves placeholder dashes in the same rows.
      E.divider.setAttribute('aria-hidden', String(i === 0));
      E.list2.setAttribute('aria-hidden', String(i === 0));
      setCaption(i);
      if (flow) { setInstant(i); return; }
      if (E.cap && animate) {
        g.fromTo(E.cap.box, { opacity: 0, y: rm ? 0 : 8 * dir }, { opacity: 1, y: 0, duration: rm ? 0.3 : 0.6, ease: 'expo.out', overwrite: true });
      }
      if (!animate || prev === i) { setInstant(i); startBlink(); return; }
      const A = E.added;
      tl = g.timeline({ onComplete: startBlink });
      if (i === 1) {
        if (rm) {
          setInstant(0);
          tl.to(E.divLabel, { opacity: 1, duration: 0.3 })
            .set(E.divLit, { scaleX: 1 }, 0)
            .to(A.map((r) => r.ghosts).flat(), { opacity: 0, duration: 0.3 }, 0)
            .to(A.map((r) => [r.kt, ...r.chars]).flat(), { opacity: 1, duration: 0.3 }, 0)
            .add(() => caretTo(A.length - 1));
          return;
        }
        setInstant(0);
        tl.to(E.divLit, { scaleX: 1, duration: 0.7, ease: 'expo.out' }, 0)
          .fromTo(E.divLabel, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.6, ease: 'expo.out' }, 0.05);
        let t = 0.3;
        A.forEach((r, k) => {
          const per = Math.min(0.016, 0.5 / r.chars.length);
          tl.to(r.ghosts, { opacity: 0, duration: 0.2, ease: 'power1.out' }, t)
            .fromTo(r.kt, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' }, t)
            .add(() => caretTo(k), t + 0.1);
          // type: each character appears with the caret just after it
          r.chars.forEach((ch, j) => {
            tl.add(() => { ch.style.opacity = '1'; ch.after(E.caret); }, t + 0.12 + j * per);
          });
          tl.add(() => caretTo(k), t + 0.12 + r.chars.length * per);
          t += 0.12 + per * r.chars.length + 0.08;
        });
      } else {
        caretTo(-1);
        const items = A.map((r) => [r.kt, ...r.chars]).flat();
        tl.to(items, { opacity: 0, duration: rm ? 0.3 : 0.35, ease: 'power1.out' }, 0)
          .to(E.divLabel, { opacity: 0, duration: 0.3 }, 0)
          .to(E.divLit, rm ? { scaleX: 0, duration: 0 } : { scaleX: 0, duration: 0.45, ease: 'power2.inOut' }, 0)
          .to(A.map((r) => r.ghosts).flat(), { opacity: 1, duration: 0.4 }, 0.15);
      }
    }

    build();
    render(step);

    return {
      steps: STEPS,
      enter({ direction = 1, step: s = 0, immediate } = {}) {
        active = true;
        if (flow) return;
        render(s);
        if (direction > 0 && !immediate && !rm) {
          g.fromTo(E.card, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', overwrite: true });
          g.fromTo(E.cap.box, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.12, ease: 'expo.out', overwrite: true });
        }
      },
      goToStep(i, { direction = 1, immediate } = {}) {
        if (flow) return;
        render(i, { animate: !immediate, dir: direction });
      },
      leave() {
        active = false;
        killTl();
        stopBlink();
        if (!flow) setInstant(step);
        g.set([E.card, E.cap?.box].filter(Boolean), { opacity: 1, y: 0 });
      },
      setLang(next) {
        if (!STRINGS[next] || next === lang) return;
        lang = next;
        killTl();
        stopBlink();
        build();
        render(step);
      },
      destroy() {
        killTl();
        stopBlink();
        root.replaceChildren();
      },
    };
  },
};
