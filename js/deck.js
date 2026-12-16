// deck.js: the paged deck controller (brief 2b and section 5)
//
//   const deck = createDeck({ mode, reducedMotion, t });
//   deck.register(panelId, api)   api = { steps, enter, goToStep, leave } (viz instance or foundation panel)
//   deck.goTo(idOrIndex, step?)   deck.next()   deck.prev()
//   window event 'deck:change'    detail { panel, index, step, steps, direction }
//
// Deck mode: panels are stacked full screen layers; one gesture = one step.
// Flow mode: an ordinary scrolling document; enter() is called once per
// panel when it scrolls into view, and goTo() scrolls.

const PANEL_MS = 900;      // panel transition
const PANEL_MS_RM = 300;   // debounce gestures even without transitions
const STEP_MS = 650;       // minimum time between two steps
const STEP_MS_RM = 350;
const WHEEL_QUIET_MS = 220; // a pause this long ends a wheel gesture
const WHEEL_MIN = 4;       // ignore tiny deltas

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const safe = (fn, label) => { try { return fn(); } catch (err) { console.debug(`[deck] ${label} threw`, err); return undefined; } };

export function decideMode() {
  const forced = new URLSearchParams(location.search).get('mode');
  if (forced === 'deck' || forced === 'flow') return { mode: forced, forced: true };
  return { mode: window.innerWidth >= 1024 && window.innerHeight >= 640 ? 'deck' : 'flow', forced: false };
}

export function createDeck({
  root = document,
  mode = 'deck',
  forcedMode = false,
  reducedMotion = false,
  t = (k) => k,
  syncHash = true,
  rail = root.querySelector ? root.querySelector('[data-rail]') : null,
} = {}) {
  const gsap = window.gsap;
  const html = document.documentElement;
  const panels = [...root.querySelectorAll('[data-panel]')].map((el, index) => ({
    el,
    id: el.id,
    index,
    steps: 1,
    api: null,
    entered: false,
    visible: false,
    nameKey: el.dataset.nameKey,
  }));

  let index = 0;
  let step = 0;
  let busyUntil = 0;
  let paused = false;
  let started = false;

  const isBusy = () => performance.now() < busyUntil;
  const lock = (ms) => { busyUntil = performance.now() + ms; };
  const panelMs = () => (reducedMotion ? PANEL_MS_RM : PANEL_MS);
  const stepMs = () => (reducedMotion ? STEP_MS_RM : STEP_MS);

  function indexOf(target) {
    if (typeof target === 'number') return clamp(Math.round(target), 0, panels.length - 1);
    if (!target) return -1;
    let el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
    if (!el) return -1;
    const panelEl = el.closest('[data-panel]');
    return panels.findIndex((p) => p.el === panelEl);
  }

  // Expose the step to CSS on the panel element: data-step="<i>" and
  // data-step-last (present on the final step, and on one step panels)
  function markStep(p, s) {
    p.el.dataset.step = String(s);
    p.el.toggleAttribute('data-step-last', s >= p.steps - 1);
  }

  function emit(direction) {
    const p = panels[index];
    markStep(p, step);
    window.dispatchEvent(new CustomEvent('deck:change', {
      detail: { panel: p.id, index, step, steps: p.steps, direction },
    }));
    updateRail();
    if (syncHash && started) {
      const url = new URL(location.href);
      url.hash = index === 0 ? '' : `#${p.id}`;
      history.replaceState(history.state, '', url.hash ? url : url.pathname + url.search);
    }
  }

  /* ------------------------------ rail ------------------------------ */
  let ticks = [];
  function buildRail() {
    if (!rail || mode !== 'deck') return;
    const list = rail.querySelector('[data-rail-list]');
    list.replaceChildren();
    ticks = panels.map((p) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rail__tick';
      const label = document.createElement('span');
      label.className = 'rail__label caption-4 mono';
      b.append(label);
      b.addEventListener('click', () => goTo(p.index, 0, { source: 'rail' }));
      li.append(b);
      list.append(li);
      return { b, label };
    });
    rail.hidden = false;
    refreshLabels();
  }
  function refreshLabels() {
    ticks.forEach(({ b, label }, i) => {
      const name = t(panels[i].nameKey);
      label.textContent = name;
      b.setAttribute('aria-label', `${t('rail.goTo')} ${name}`);
    });
    updateRail();
  }
  function updateRail() {
    if (!rail || mode !== 'deck') return;
    ticks.forEach(({ b }, i) => {
      if (i === index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('is-past', i < index);
    });
    const p = panels[index];
    const nameEl = rail.querySelector('[data-rail-name]');
    const stepEl = rail.querySelector('[data-rail-step]');
    if (nameEl) nameEl.textContent = t(p.nameKey);
    if (stepEl) stepEl.textContent = p.steps > 1 ? `${step + 1} / ${p.steps}` : '';
  }

  /* --------------------------- panel states -------------------------- */
  function setActiveAttrs(activeIdx) {
    panels.forEach((p, i) => {
      const on = i === activeIdx;
      p.el.classList.toggle('is-active', on);
      if (mode === 'deck') {
        if (on) { p.el.removeAttribute('inert'); p.el.removeAttribute('aria-hidden'); }
        else { p.el.setAttribute('inert', ''); p.el.setAttribute('aria-hidden', 'true'); }
      }
    });
  }

  // Settled state: no tween involved, nothing left mid fade
  function settleItems(p) {
    const items = p.el.querySelectorAll('[data-enter]');
    if (!items.length || !gsap) return;
    gsap.killTweensOf(items);
    gsap.set(items, { opacity: 1, clearProps: 'opacity,transform' });
  }

  function enterItems(p, delay = 0.18) {
    if (!gsap || reducedMotion) return;
    const items = p.el.querySelectorAll('[data-enter]');
    if (!items.length) return;
    gsap.killTweensOf(items);
    gsap.fromTo(items, { opacity: 0, y: 32 }, {
      opacity: 1, y: 0, duration: 0.7, ease: 'expo.out', stagger: 0.07, delay, overwrite: true,
      clearProps: 'transform',
    });
  }

  function callEnter(p, direction, s, immediate) {
    p.entered = true;
    if (p.api && typeof p.api.enter === 'function') safe(() => p.api.enter({ direction, step: s, immediate: immediate || reducedMotion }), `${p.id}.enter`);
  }
  function callLeave(p, direction) {
    if (p.api && typeof p.api.leave === 'function') safe(() => p.api.leave({ direction }), `${p.id}.leave`);
  }

  function focusTitle(p) {
    const title = p.el.querySelector('[data-panel-title]');
    if (!title) return;
    if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
    title.focus({ preventScroll: true });
  }

  /* ------------------------------ moves ------------------------------ */
  function stepTo(s, direction, { immediate = false, source } = {}) {
    const p = panels[index];
    s = clamp(s, 0, p.steps - 1);
    if (s === step) return false;
    step = s;
    lock(immediate ? 0 : stepMs());
    if (p.api && typeof p.api.goToStep === 'function') safe(() => p.api.goToStep(s, { direction, immediate: immediate || reducedMotion }), `${p.id}.goToStep`);
    emit(direction);
    // Stepping with the arrow keys should not steal focus from a button
    // that remains available on the next step.
    if (source === 'key' && !p.el.querySelector('button:focus:not([hidden])')) focusTitle(p);
    return true;
  }

  // The panel transition owns only these inline properties; clearing 'all'
  // would also wipe custom properties other code keeps on a panel (such as
  // --hero-h1-bottom on #top). CSS hides an inactive panel once they go.
  const PANEL_PROPS = 'opacity,visibility,transform';

  function panelTo(i, s, direction, { source, immediate = false } = {}) {
    const from = panels[index];
    const to = panels[i];
    s = clamp(s, 0, to.steps - 1);
    if (i === index) return stepTo(s, direction, { source, immediate });

    lock(immediate ? 0 : panelMs());
    callLeave(from, direction);
    index = i;
    step = s;
    to.el.scrollTop = 0;
    setActiveAttrs(i);

    // Keyboard, nav and rail moves send focus to the new title, once the
    // panel is visible (a visibility: hidden element cannot take focus).
    const wantFocus = source === 'key' || source === 'nav' || source === 'rail';
    let focused = !wantFocus;
    const focusOnce = () => {
      if (focused || getComputedStyle(to.el).visibility === 'hidden') return;
      focused = true;
      focusTitle(to);
    };

    const animate = gsap && !immediate && !reducedMotion;
    if (animate) {
      gsap.killTweensOf([from.el, to.el]);
      gsap.to(from.el, {
        autoAlpha: 0, y: -48 * direction, duration: 0.75, ease: 'power2.inOut',
        onComplete: () => gsap.set(from.el, { clearProps: PANEL_PROPS }),
      });
      gsap.fromTo(to.el, { autoAlpha: 0, y: 72 * direction }, {
        autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out', delay: 0.12, clearProps: 'transform',
        onUpdate: focusOnce, onComplete: focusOnce,
      });
      enterItems(to, 0.28);
    } else if (gsap) {
      gsap.killTweensOf([from.el, to.el]);
      gsap.set(from.el, { clearProps: PANEL_PROPS });
      gsap.set(to.el, { autoAlpha: 1, clearProps: 'transform' });
      settleItems(from);
      settleItems(to);
    }
    callEnter(to, direction, s, immediate);
    emit(direction);
    if (!animate) focusOnce();
    else if (wantFocus) setTimeout(() => { if (!focused && index === to.index) { gsap.set(to.el, { autoAlpha: 1 }); focusOnce(); } }, 1100); // safety net if a tween is interrupted
    return true;
  }

  // Very short viewports or enlarged text can make one panel taller than
  // the deck. Let the reader reach its edges before changing slides.
  function scrollPanel(direction, source) {
    if (source === 'api' || mode !== 'deck') return false;
    const el = panels[index].el;
    const end = el.scrollHeight - el.clientHeight;
    if (end <= 2 || (direction > 0 ? el.scrollTop >= end - 2 : el.scrollTop <= 2)) return false;
    el.scrollBy({ top: direction * el.clientHeight * 0.7, behavior: reducedMotion ? 'instant' : 'smooth' });
    lock(stepMs());
    return true;
  }

  function next(source = 'api') {
    if (paused || isBusy()) return false;
    if (scrollPanel(1, source)) return true;
    const p = panels[index];
    if (step < p.steps - 1) return stepTo(step + 1, 1, { source });
    if (index < panels.length - 1) return panelTo(index + 1, 0, 1, { source });
    return false;
  }

  function prev(source = 'api') {
    if (paused || isBusy()) return false;
    if (scrollPanel(-1, source)) return true;
    if (step > 0) return stepTo(step - 1, -1, { source });
    if (index > 0) return panelTo(index - 1, panels[index - 1].steps - 1, -1, { source });
    return false;
  }

  function goTo(target, s = 0, opts = {}) {
    // Accept goTo(id, {immediate}) as well as goTo(id, step, {immediate})
    if (s && typeof s === 'object') { opts = s; s = 0; }
    const { source = 'api', immediate = false } = opts;
    s = Number.isFinite(+s) ? Math.max(0, Math.floor(+s)) : 0;
    const i = indexOf(target);
    if (i < 0) return false;
    if (mode === 'flow') {
      const el = panels[i].el;
      el.scrollIntoView({ behavior: reducedMotion || immediate ? 'instant' : 'smooth', block: 'start' });
      if (source !== 'api') focusTitle(panels[i]);
      return true;
    }
    if (paused) return false;
    const direction = i === index ? Math.sign(s - step) || 1 : Math.sign(i - index);
    return panelTo(i, s, direction, { source, immediate });
  }

  /* ------------------------------ input ------------------------------ */
  let wheelObs = null;
  let touchObs = null;
  // Observer's allowClicks re-dispatches the click of a touch tap when no
  // native click arrived within 300 ms of release. That check is real time,
  // so a tap whose native click handler runs long (the language switch takes
  // about half a second) also gets a synthetic copy. The guard drops exactly
  // that copy and nothing else:
  //   armed only by a trusted click that follows a touch press (pointer type
  //   touch or pen, or touchstart), never by mouse or keyboard activation
  //   (a keyboard click has detail 0); one arm per press;
  //   disarmed by the next press of any kind and after one drop;
  //   an untrusted click dispatched synchronously inside the trusted click's
  //   own dispatch (a handler calling .click() on a child) passes, because
  //   that trusted event is still in flight (eventPhase is not NONE);
  //   the copy must land on the tapped element, an ancestor or a descendant.
  let touchPress = false;
  let armed = null; // { event, el }
  function notePress(e) {
    armed = null;
    touchPress = e.type === 'touchstart' || (e.pointerType !== undefined && e.pointerType !== 'mouse');
  }
  function dropDuplicateClick(e) {
    const el = e.target;
    if (e.isTrusted) {
      const keyboard = e.detail === 0;
      const mouse = e.pointerType === 'mouse';
      armed = touchPress && !keyboard && !mouse ? { event: e, el } : null;
      touchPress = false;
      return false;
    }
    if (!armed || !el) return false;
    if (armed.event.eventPhase !== 0) return false; // nested in the tap's own dispatch
    const near = armed.el === el || armed.el.contains?.(el) || el.contains?.(armed.el);
    if (!near) return false;
    armed = null;
    return true;
  }
  function bindInput() {
    const Observer = window.Observer;
    let lastWheelT = 0;
    let lastMag = 0;
    let inGesture = false;

    const onWheel = (deltaY) => {
      const now = performance.now();
      const gap = now - lastWheelT;
      lastWheelT = now;
      const mag = Math.abs(deltaY);
      if (gap > WHEEL_QUIET_MS) inGesture = false;
      if (paused) return;
      if (isBusy()) { if (inGesture) lastMag = mag; return; }
      // still the same gesture (trackpad inertia) unless a clear new push
      if (inGesture && !(mag > lastMag * 1.6 && mag > 40)) { lastMag = mag; return; }
      lastMag = mag;
      if (mag < WHEEL_MIN) return;
      inGesture = true;
      if (deltaY > 0) next('wheel'); else prev('wheel');
    };

    if (Observer) {
      wheelObs = Observer.create({
        target: window,
        type: 'wheel',
        wheelSpeed: 1,
        ignoreCheck: (event) => event.ctrlKey || event.metaKey,
        preventDefault: true,
        onWheel: (self) => onWheel(self.deltaY),
      });
      let swiped = false;
      touchObs = Observer.create({
        target: window,
        type: 'touch',
        tolerance: 24,
        preventDefault: true,
        // preventDefault on touchmove can swallow the click of a tap with a
        // little finger movement; Observer then re-dispatches it on release
        // when no native click arrived within 300 ms. That check is real
        // time, so a native click whose handler runs long (the language
        // switch takes about half a second) would get a second, synthetic
        // click: dropDuplicateClick above removes it.
        allowClicks: true,
        onPress: () => { swiped = false; },
        onUp: () => { if (!swiped) { swiped = true; next('touch'); } },   // finger moved up: forward
        onDown: () => { if (!swiped) { swiped = true; prev('touch'); } }, // finger moved down: back
      });
      window.addEventListener('pointerdown', notePress, { capture: true, passive: true });
      window.addEventListener('touchstart', notePress, { capture: true, passive: true });
      window.addEventListener('click', (e) => { if (dropDuplicateClick(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    } else {
      window.addEventListener('wheel', (e) => {
        if (paused || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        onWheel(e.deltaY);
      }, { passive: false });
    }

    document.addEventListener('keydown', (e) => {
      if (paused || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
      const onControl = /^(BUTTON|A|SUMMARY)$/.test(tag);
      let handled = true;
      switch (e.key) {
        case 'ArrowDown': case 'PageDown': next('key'); break;
        case 'ArrowUp': case 'PageUp': prev('key'); break;
        case ' ':
          if (onControl) { handled = false; break; }
          if (e.shiftKey) prev('key'); else next('key');
          break;
        case 'Home': if (!isBusy()) goTo(0, 0, { source: 'key' }); break;
        case 'End': if (!isBusy()) goTo(panels.length - 1, panels[panels.length - 1].steps - 1, { source: 'key' }); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    });

    window.addEventListener('hashchange', () => {
      const i = indexOf(location.hash);
      if (i >= 0 && i !== index) goTo(i, 0, { source: 'nav' });
    });
  }

  /* --------------------------- flow mode ---------------------------- */
  function bindFlow() {
    // Figure mounts and font loads change several section heights at once.
    // Read the current layout in one frame instead of relying on the order of
    // asynchronous intersection notifications from the previous layout.
    let pending = false;
    const measure = () => {
      pending = false;
      const height = window.innerHeight;
      const line = Math.min(height * 0.45, 240);
      let current = 0;
      panels.forEach((p, i) => {
        const bounds = p.el.getBoundingClientRect();
        p.visible = bounds.bottom > 0 && bounds.top < height;
        if (bounds.top <= line) current = i;
      });
      if (window.scrollY + height >= html.scrollHeight - 2) current = panels.length - 1;
      if (current !== index) {
        const direction = Math.sign(current - index);
        index = current;
        step = 0;
        emit(direction);
      }
      panels.forEach(p => {
        if (p.visible && !p.entered && p.api) callEnter(p, 1, p.steps - 1, false);
      });
    };
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(schedule);
      panels.forEach(p => observer.observe(p.el));
    }
    schedule();
  }

  /* ---------------------------- public ------------------------------ */
  function register(target, api) {
    const i = indexOf(target);
    if (i < 0 || !api) return;
    const p = panels[i];
    p.api = api;
    const n = Number(api.steps);
    p.steps = Number.isInteger(n) && n >= 1 ? n : 1;
    if (mode === 'flow') {
      if (p.visible && !p.entered) callEnter(p, 1, p.steps - 1, false);
      return;
    }
    if (i === index && started) {
      step = clamp(step, 0, p.steps - 1);
      callEnter(p, 1, step, step !== 0 || p.deepLinked === true);
      markStep(p, step);
      updateRail();
    } else {
      markStep(p, 0);
    }
  }

  // Coming back to a hidden or occluded tab: settle any in flight panel
  // transition and entrance stagger to its end state
  function settleTransitions() {
    if (!gsap || mode !== 'deck') return;
    panels.forEach((p) => {
      gsap.getTweensOf(p.el).forEach((tw) => tw.progress(1));
      gsap.getTweensOf(p.el.querySelectorAll('[data-enter]')).forEach((tw) => tw.progress(1));
    });
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') settleTransitions(); });

  function start() {
    if (mode === 'deck') {
      html.classList.add('is-deck');
      html.classList.remove('is-flow');
      buildRail();
      const fromHash = indexOf(location.hash);
      index = fromHash >= 0 ? fromHash : 0;
      step = 0;
      setActiveAttrs(index);
      if (gsap) panels.forEach((p, i) => gsap.set(p.el, { autoAlpha: i === index ? 1 : 0 }));
      panels.forEach((p) => markStep(p, 0));
      bindInput();
      started = true;
      // A hash deep link lands settled: no entrance tween to depend on
      const deep = index > 0;
      panels[index].deepLinked = deep;
      if (deep) settleItems(panels[index]); else enterItems(panels[index], 0.1);
      callEnter(panels[index], 1, 0, deep);
      emit(1);
    } else {
      html.classList.add('is-flow');
      html.classList.remove('is-deck');
      if (rail) rail.hidden = true;
      bindFlow();
      started = true;
    }
    // Leaving or entering deck mode needs a fresh layout: reload once the size settles
    if (!forcedMode) {
      let timer = 0;
      window.addEventListener('resize', () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (decideMode().mode !== mode) location.reload(); }, 400);
      });
    }
  }

  const deck = {
    mode,
    panels,
    get index() { return index; },
    get step() { return step; },
    get panel() { return panels[index]; },
    next: () => next('api'),
    prev: () => prev('api'),
    goTo,
    register,
    indexOf,
    refreshLabels,
    settleTransitions,
    dropDuplicateClick, notePress, // exposed for dev/touch-test.js
    pause() { paused = true; wheelObs?.disable(); touchObs?.disable(); },
    resume() { paused = false; wheelObs?.enable(); touchObs?.enable(); },
    start,
    replay() {
      const p = panels[index];
      callLeave(p, 1);
      step = 0;
      enterItems(p, 0.1);
      callEnter(p, 1, 0, false);
      emit(1);
    },
  };
  return deck;
}
