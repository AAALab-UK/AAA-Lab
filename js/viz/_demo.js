// js/viz/_demo.js: throwaway demo of the viz contract (brief section 6).
// Used only by dev/harness.html?viz=_demo. Not linked from index.html.
// Three steps; shows the step number and logs every lifecycle call.

const STRINGS = {
  en: { tag: 'Illustration', summary: 'Demo module with three steps.', titles: ['First step', 'Second step', 'Third step'], text: 'Each step is a complete state that can be reached from any other.' },
  zh: { tag: '示意', summary: '包含三个步骤的演示模块。', titles: ['第一步', '第二步', '第三步'], text: '每一步都是完整的状态，可以从任何其他步骤直接到达。' },
};
const STEPS = 3;

export default {
  init(root, ctx) {
    const log = (...a) => console.log('[_demo]', ...a);
    log('init', { lang: ctx.lang, mode: ctx.mode, reducedMotion: ctx.reducedMotion });
    let lang = ctx.lang;
    let step = 0;
    let idle = null;

    root.setAttribute('role', 'group');
    root.style.cssText = 'display:grid;place-items:center;border:1px dashed var(--stroke-2);border-radius:var(--radius-2xl);min-height:240px';
    root.innerHTML = `
      <div style="display:grid;gap:var(--space-300);justify-items:center;text-align:center;padding:var(--space-400)">
        <span class="tag tag--illustration" data-tag></span>
        <span class="mono" data-num style="font-size:var(--text-9xl);line-height:var(--leading-9xl);color:var(--accent)">1</span>
        <div class="viz-caption" style="justify-items:center">
          <span class="viz-caption__step" data-step></span>
          <span class="viz-caption__title" data-title></span>
          <span class="viz-caption__text" data-text></span>
        </div>
      </div>`;
    const $ = (s) => root.querySelector(s);
    const num = $('[data-num]');

    const render = (i, { animate = false, direction = 1 } = {}) => {
      step = i;
      const s = STRINGS[lang];
      root.setAttribute('aria-label', s.summary);
      $('[data-tag]').textContent = s.tag;
      num.textContent = String(i + 1);
      $('[data-step]').textContent = ctx.mode === 'flow' ? '' : `${i + 1} / ${STEPS}`;
      $('[data-title]').textContent = ctx.mode === 'flow' ? s.titles.join(' · ') : s.titles[i];
      $('[data-text]').textContent = s.text;
      if (!ctx.gsap) return;
      ctx.gsap.killTweensOf(num);
      if (animate && !ctx.reducedMotion) ctx.gsap.fromTo(num, { y: 40 * direction, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'expo.out' });
      else ctx.gsap.set(num, { y: 0, autoAlpha: 1 });
    };
    const startIdle = () => {
      if (!ctx.gsap || ctx.reducedMotion) return;
      idle = ctx.gsap.to(num, { opacity: 0.6, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.8 });
    };
    const stopIdle = () => { idle?.kill(); idle = null; };

    render(ctx.mode === 'flow' ? STEPS - 1 : 0);

    return {
      steps: STEPS,
      enter({ direction, step: s, immediate }) {
        log('enter', { direction, step: s, immediate });
        stopIdle();
        render(s, { animate: !immediate, direction });
        startIdle();
      },
      goToStep(i, { direction, immediate }) {
        log('goToStep', i, { direction, immediate });
        stopIdle();
        render(i, { animate: !immediate, direction });
        startIdle();
      },
      leave({ direction }) { log('leave', { direction }); stopIdle(); },
      setLang(next) { log('setLang', next); lang = next; render(step); },
      destroy() { log('destroy'); stopIdle(); root.replaceChildren(); },
    };
  },
};
