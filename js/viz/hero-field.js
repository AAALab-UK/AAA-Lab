// js/viz/hero-field.js: the hero's research loop (brief 3.0).
// The photograph is "automation"; this loop is "discovery" wrapped round it.
// 259 points (one per cell in the public benchmark) gather from a scattered
// field into a tilted orbit round the tray and gripper. An amber pulse laps
// the orbit and lights four waypoints in turn: Hypothesise, Experiment,
// Verify, Revise. The far half of the orbit is dimmer and thinner (behind the
// gripper), the near half sweeps in front of the tray.
// Decorative for assistive tech (aria-hidden): the loop is explained later.

const COUNT = 259;
const TAU = Math.PI * 2;

const STRINGS = {
  en: { waypoints: ['Hypothesise', 'Experiment', 'Verify', 'Revise'] },
  zh: { waypoints: ['提出假设', '实验', '验证', '修正'] },
};

// Gathering (seconds after enter): the field snaps into orbit in about 2.5 s
const GATHER_DELAY = 0.2;
const GATHER_SPREAD = 0.55;
const GATHER_DUR = 1.25;
const GATHER_DUR_JITTER = 0.5;
const GATHER_END = GATHER_DELAY + GATHER_SPREAD + GATHER_DUR + GATHER_DUR_JITTER; // 2.5

const PULSE_LAP = 7;          // seconds per lap
const BREATH_PERIOD = 8;

// Waypoints on the orbit (ellipse parameter, radians). The pulse travels in
// the direction of increasing angle, which is clockwise on screen.
const WAYPOINT_ANGLES = [200, 290, 380, 470].map((d) => (d * Math.PI) / 180);

// The lit subject in the photograph, in image pixels (hero.webp, 2400 × 1350):
// an orbit whose far arc passes behind the gripper and whose near arc
// crosses the front of the tray.
const IMG_W = 2400, IMG_H = 1350;
const SUBJECT = { cx: 1650, cy: 640, rx: 770, ry: 300, rot: -0.07 };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const wrapTau = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };

function parseColor(str, fallback) {
  const m = (str || '').trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default {
  init(root, ctx) {
    const reduced = !!ctx.reducedMotion;
    let lang = STRINGS[ctx.lang] ? ctx.lang : 'en';
    root.setAttribute('aria-hidden', 'true');
    root.classList.add('hf');
    const canvas = document.createElement('canvas');
    canvas.className = 'hf__canvas';
    const labelLayer = document.createElement('div');
    labelLayer.className = 'hf__labels';
    const labels = WAYPOINT_ANGLES.map(() => {
      const el = document.createElement('span');
      el.className = 'hf__wp';
      labelLayer.append(el);
      return el;
    });
    root.append(canvas, labelLayer);
    const g = canvas.getContext('2d');
    const panel = root.closest('[data-panel]') || root.parentElement;

    const css = getComputedStyle(root);
    const TEXT = parseColor(css.getPropertyValue('--text'), [244, 242, 236]);
    const ACCENT = parseColor(css.getPropertyValue('--accent'), [245, 184, 96]);
    const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    const glow = document.createElement('canvas');
    glow.width = glow.height = 64;
    {
      const gg = glow.getContext('2d');
      const grad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, rgba(ACCENT, 0.95));
      grad.addColorStop(0.25, rgba(ACCENT, 0.4));
      grad.addColorStop(1, rgba(ACCENT, 0));
      gg.fillStyle = grad;
      gg.fillRect(0, 0, 64, 64);
    }

    // ------------------------------------------------------------ particles
    const rnd = mulberry32(259);
    const gauss = () => { let u = 0; for (let k = 0; k < 4; k++) u += rnd(); return (u - 2) / 2; };
    const P = [];
    for (let i = 0; i < COUNT; i++) {
      const theta = (i / COUNT) * TAU + (rnd() - 0.5) * 0.02;
      P.push({
        theta,
        speed: 0.025 + rnd() * 0.09,        // each point drifts along the orbit at its own pace
        band: gauss(),
        sx: rnd(), sy: rnd(), sz: rnd(),
        ph1: rnd() * TAU, ph2: rnd() * TAU,
        f1: 0.15 + rnd() * 0.25, f2: 0.12 + rnd() * 0.22,
        size: 0.9 + rnd() * 0.8,
        alpha: 0.5 + rnd() * 0.4,
        delay: GATHER_DELAY + GATHER_SPREAD * rnd(),
        dur: GATHER_DUR + GATHER_DUR_JITTER * rnd(),
      });
    }

    // ------------------------------------------------------------ geometry
    let W = 0, H = 0, dpr = 1;
    const geo = { cx: 0, cy: 0, rx: 0, ry: 0, rot: SUBJECT.rot, fx0: 0, fx1: 0, fy0: 0, fy1: 0 };
    const labelBox = labels.map(() => ({ x: 0, y: 0, w: 0, h: 0 }));

    let textRects = [];
    function measureText() {
      if (!panel) return;
      const rr = root.getBoundingClientRect();
      const out = [];
      const add = (r) => { if (r.width > 0 && r.height > 0) out.push({ l: r.left - rr.left, r: r.right - rr.left, t: r.top - rr.top, b: r.bottom - rr.top }); };
      panel.querySelectorAll('.hero__eyebrow, .hero__line, .hero__sub, .hero__byline, .scroll-cue').forEach((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        [...range.getClientRects()].forEach(add);
      });
      panel.querySelectorAll('.hero__actions > *').forEach((el) => add(el.getBoundingClientRect()));
      // The deck slides text in from 32px below: measure where it settles
      const items = panel.querySelectorAll('[data-enter]');
      let lift = 0;
      items.forEach((el) => { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); if (m.f > lift) lift = m.f; });
      if (lift) out.forEach((r) => { r.t -= lift; r.b -= lift; });
      textRects = out;
    }

    // The photograph's drawn box (object-fit: cover), in root coordinates
    function photoBox() {
      const img = panel && panel.querySelector('.hero__media img');
      if (!img || !img.isConnected) return null;
      const r = img.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) return null;
      const rr = root.getBoundingClientRect();
      const nw = img.naturalWidth || IMG_W, nh = img.naturalHeight || IMG_H;
      const s = Math.max(r.width / nw, r.height / nh);
      const dw = nw * s, dh = nh * s;
      const pos = (getComputedStyle(img).objectPosition || '50% 50%').split(/\s+/);
      const off = (v, free) => (v && v.endsWith('%') ? (parseFloat(v) / 100) * free : parseFloat(v) || free / 2);
      return { x: r.left - rr.left + off(pos[0], r.width - dw), y: r.top - rr.top + off(pos[1], r.height - dh), s: s * (nw / IMG_W) };
    }

    const PAD = 20; // clearance round text
    function hitsText(x0, y0, x1, y1) {
      for (const r of textRects) {
        if (x1 > r.l - PAD && x0 < r.r + PAD && y1 > r.t - PAD && y0 < r.b + PAD) return true;
      }
      return false;
    }
    function ellipsePoint(theta, cx, cy, rx, ry, rot) {
      const lx = rx * Math.cos(theta), ly = ry * Math.sin(theta);
      const c = Math.cos(rot), s = Math.sin(rot);
      return [cx + lx * c - ly * s, cy + lx * s + ly * c];
    }
    function placeLabels(cx, cy, rx, ry, rot) {
      labels.forEach((el, k) => {
        const w = el.offsetWidth || 90, h = el.offsetHeight || 22;
        const th = WAYPOINT_ANGLES[k];
        const [x, y] = ellipsePoint(th, cx, cy, rx, ry, rot);
        const upper = Math.sin(th) < 0;
        let lx = x - w / 2;
        // Side nodes push their label sideways, outwards
        const side = Math.cos(th);
        if (Math.abs(side) > 0.75) lx = side > 0 ? x + 12 : x - 12 - w;
        let ly = Math.abs(side) > 0.75 ? y - h / 2 : upper ? y - 14 - h : y + 14;
        lx = Math.max(8, Math.min(W - (W >= 768 ? 64 : 8) - w, lx));
        ly = Math.max(8, Math.min(H - h - 8, ly));
        Object.assign(labelBox[k], { x: lx, y: ly, w, h, nx: x, ny: y });
      });
    }
    function collides(cx, cy, rx, ry, rot) {
      for (let k = 0; k < 40; k++) {
        const [x, y] = ellipsePoint((k / 40) * TAU, cx, cy, rx, ry, rot);
        if (hitsText(x - 6, y - 6, x + 6, y + 6)) return true;
      }
      placeLabels(cx, cy, rx, ry, rot);
      return labelBox.some((b) => hitsText(b.x, b.y, b.x + b.w, b.y + b.h));
    }

    function layout() {
      const box = photoBox();
      const right = W - (W >= 768 ? 56 : 12);  // clear of the progress rail
      const bottom = H - 16;
      let cx, cy, rx, ry;
      if (box) {
        cx = box.x + SUBJECT.cx * box.s;
        cy = box.y + SUBJECT.cy * box.s;
        rx = SUBJECT.rx * box.s;
        ry = SUBJECT.ry * box.s;
      } else {
        // No photograph: an orbit in the right 45 percent of the panel
        cx = W * 0.775; cy = H * 0.56; rx = W * 0.19; ry = rx * 0.4;
      }
      const aspect = ry / rx;
      const base = { cx, cy, rx, ry };
      // Search for the largest orbit near the subject that stays inside the
      // panel and clear of the text: shift right or down before shrinking.
      // Each candidate is scored: big, and close to the subject, wins.
      let found = null, bestScore = -Infinity, last = null;
      for (let s = 1; s >= 0.46; s -= 0.06) {
        const r1 = Math.min(base.rx * s, (right - 8) / 2);
        const r2 = r1 * aspect;
        for (const fy of [0, 0.3, 0.6, 0.9, -0.3]) {
          for (const fx of [0, 0.12, 0.24, 0.36]) {
            const want = base.cx + fx * base.rx;
            const x = Math.min(want, right - r1);
            if (want - x > base.rx * 0.12) continue; // would push the orbit off the subject
            let y = Math.min(base.cy + fy * base.ry, bottom - r2 - 30);
            y = Math.max(y, 80 + r2);
            const score = s - 0.45 * Math.abs(y - base.cy) / base.ry - 0.25 * Math.abs(x - base.cx) / base.rx;
            last = last || { cx: x, cy: y, rx: r1, ry: r2 };
            if (score <= bestScore) continue;
            if (!collides(x, y, r1, r2, geo.rot)) { found = { cx: x, cy: y, rx: r1, ry: r2 }; bestScore = score; }
          }
        }
      }
      if (!found && last) { last = { ...last, rx: base.rx * 0.46, ry: base.rx * 0.46 * aspect }; }
      ({ cx, cy, rx, ry } = found || last || base);
      placeLabels(cx, cy, rx, ry, geo.rot);
      Object.assign(geo, { cx, cy, rx, ry });
      // The scattered field: a loose cloud round the orbit, kept off the text column
      let minX = cx - rx * 1.5;
      textRects.forEach((r) => { if (r.b > cy - ry * 3 && r.t < cy + ry * 3) minX = Math.max(minX, Math.min(r.r + PAD, cx - rx * 0.6)); });
      geo.fx0 = Math.max(8, minX); geo.fx1 = Math.min(W - 8, cx + rx * 1.35);
      geo.fy0 = Math.max(64, cy - ry * 3.2); geo.fy1 = Math.min(H - 8, cy + ry * 2.8);
    }

    function dimAt(x, y) {
      let m = 1;
      for (let k = 0; k < textRects.length; k++) {
        const r = textRects[k];
        const dx = x < r.l ? r.l - x : x > r.r ? x - r.r : 0;
        const dy = y < r.t ? r.t - y : y > r.b ? y - r.b : 0;
        const f = 0.12 + 0.88 * smoothstep(4, 48, Math.sqrt(dx * dx + dy * dy));
        if (f < m) m = f;
      }
      return m;
    }

    // ------------------------------------------------------------ text
    function applyText() {
      STRINGS[lang].waypoints.forEach((s, k) => { labels[k].textContent = s; });
      root.classList.toggle('is-zh', lang === 'zh');
    }

    // ------------------------------------------------------------ state
    let raf = 0;
    let running = false;
    let gatherStart = -Infinity;
    const clock0 = performance.now();
    const now = () => (performance.now() - clock0) / 1000;
    const par = { x: 0, y: 0, tx: 0, ty: 0 };

    function frame(t) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (!W || !H || geo.rx <= 0) return;
      const motion = !reduced;
      if (motion) { par.x += (par.tx - par.x) * 0.05; par.y += (par.ty - par.y) * 0.05; }
      const cx = geo.cx + par.x * 8;
      const cy = geo.cy + par.y * 6;
      const breath = motion ? 1 + 0.015 * Math.sin((t / BREATH_PERIOD) * TAU) : 1;
      const rx = geo.rx * breath, ry = geo.ry * breath, rot = geo.rot;
      const since = t - gatherStart;
      const formed = smoothstep(GATHER_END - 0.9, GATHER_END + 0.2, since);
      const phi = motion ? (t / PULSE_LAP) * TAU : WAYPOINT_ANGLES[0] - 0.4;
      const pt = (th, b = 0) => ellipsePoint(th, cx, cy, rx * (1 + b), ry * (1 + b), rot);
      const depth = (th) => (Math.sin(th) + 1) / 2; // 0 far (top), 1 near (bottom)

      // Orbit track: far half thin and dim, near half fuller, with a shadow band
      if (formed > 0) {
        g.save();
        [26, 14, 7].forEach((w) => {
          g.lineWidth = w;
          g.strokeStyle = `rgba(0,0,0,${0.13 * formed})`;
          g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI); g.stroke();
          g.lineWidth = w * 0.6;
          g.strokeStyle = `rgba(0,0,0,${0.1 * formed})`;
          g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, Math.PI, TAU); g.stroke();
        });
        // Continuous orbit line: a soft amber outer glow, then a white core
        // (35 percent on the near arc, 15 percent on the far arc)
        [[7, 0.05], [3.5, 0.09]].forEach(([w, a]) => {
          g.lineWidth = w;
          g.strokeStyle = rgba(ACCENT, a * formed);
          g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, TAU); g.stroke();
        });
        const ORBIT_SEGS = 48;
        g.lineWidth = 1.5;
        for (let k = 0; k < ORBIT_SEGS; k++) {
          const a0 = (k / ORBIT_SEGS) * TAU, a1 = a0 + TAU / ORBIT_SEGS + 0.003;
          const z = depth((a0 + a1) / 2);
          g.strokeStyle = rgba(TEXT, (0.15 + 0.2 * z) * formed);
          g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, a0, a1); g.stroke();
        }
        // Comet trail behind the pulse
        if (motion) {
          const SEGS = 28, TRAIL = 1.6;
          for (let k = 0; k < SEGS; k++) {
            const a0 = phi - TRAIL + (TRAIL / SEGS) * k;
            const a1 = a0 + TRAIL / SEGS + 0.004;
            const am = (a0 + a1) / 2;
            const dz = 0.45 + 0.55 * depth(am);
            const f = Math.pow((k + 1) / SEGS, 2);
            g.strokeStyle = rgba(ACCENT, f * 0.9 * formed * dz);
            g.lineWidth = (0.8 + f * 2.2) * (0.6 + 0.4 * dz);
            g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, a0, a1); g.stroke();
          }
        }
        g.restore();
      }

      const glows = [];
      for (let i = 0; i < COUNT; i++) {
        const p = P[i];
        const theta = p.theta + (motion ? t * p.speed : 0);
        let [tx, ty] = pt(theta, p.band * 0.035);
        if (motion) { tx += Math.sin(t * p.f1 * 2 + p.ph1) * 1.2; ty += Math.cos(t * p.f2 * 2 + p.ph2) * 1.2; }
        const u = motion ? clamp01((since - p.delay) / p.dur) : 1;
        let x = tx, y = ty;
        if (u < 1) {
          const dz = 0.4 + p.sz;
          const sx = geo.fx0 + (geo.fx1 - geo.fx0) * p.sx + Math.sin(t * p.f1 + p.ph1) * 18 * dz + par.x * 16 * dz;
          const sy = geo.fy0 + (geo.fy1 - geo.fy0) * p.sy + Math.cos(t * p.f2 + p.ph2) * 14 * dz + par.y * 12 * dz;
          // Polar interpolation about the orbit centre: the cloud swirls in and snaps onto the ring
          const rsx = sx - cx, rsy = sy - cy, rtx = tx - cx, rty = ty - cy;
          const rs = Math.hypot(rsx, rsy), rt = Math.hypot(rtx, rty);
          const as = Math.atan2(rsy, rsx), at = Math.atan2(rty, rtx);
          const ea = easeInOutCubic(u), er = easeOutBack(u);
          const a = as + wrapPi(at - as) * ea;
          const r = rs + (rt - rs) * er;
          x = cx + Math.cos(a) * r;
          y = cy + Math.sin(a) * r;
        }
        const e = easeInOutCubic(u);
        const z = depth(theta);
        const ringAlpha = 0.5 + 0.5 * z;     // far half dimmer
        const ringSize = 0.7 + 1.4 * z;      // and smaller; the near arc is about 1.5 times larger
        let alpha = p.alpha * (1 - e) + ringAlpha * e;
        let size = p.size * ((1 - e) + ringSize * e);
        let heat = 0;
        if (formed > 0 && motion) {
          const d = wrapTau(phi - theta);
          heat = Math.min(1, (Math.exp(-d / 0.55) + Math.exp(-(TAU - d) / 0.05) * 0.8) * formed);
        }
        const dim = dimAt(x, y);
        alpha = Math.min(1, alpha + heat * 0.6) * dim;
        size *= 1 + heat * 0.9;
        const mix = Math.min(1, heat * 1.3);
        g.fillStyle = `rgba(0,0,0,${alpha * 0.45})`;
        g.beginPath(); g.arc(x, y, size + 1.8, 0, TAU); g.fill();
        g.fillStyle = `rgba(${(TEXT[0] + (ACCENT[0] - TEXT[0]) * mix) | 0},${(TEXT[1] + (ACCENT[1] - TEXT[1]) * mix) | 0},${(TEXT[2] + (ACCENT[2] - TEXT[2]) * mix) | 0},${alpha})`;
        g.beginPath(); g.arc(x, y, size, 0, TAU); g.fill();
        if (heat > 0.06) glows.push(x, y, heat * dim * (0.5 + 0.5 * z), size);
      }

      // Waypoints: a node on the orbit that lights as the pulse passes, then decays
      const passed = WAYPOINT_ANGLES.map((th) => wrapTau(phi - th)); // angle since the pulse passed
      const lit = passed.map((d) => {
        if (!motion) return 0.55;
        return Math.min(1, Math.exp(-d / 1.1) + Math.exp(-(TAU - d) / 0.12)) * formed;
      });
      WAYPOINT_ANGLES.forEach((th, k) => {
        const [x, y] = pt(th);
        const L = lit[k];
        const a = formed;
        if (a <= 0) return;
        const r = 4.5 + 4.5 * (motion ? L : 0); // the active node grows to about 9px
        g.fillStyle = `rgba(0,0,0,${0.6 * a})`;
        g.beginPath(); g.arc(x, y, r + 3.5, 0, TAU); g.fill();
        g.lineWidth = 1.25;
        g.strokeStyle = rgba(L > 0.15 ? ACCENT : TEXT, (0.55 + 0.45 * L) * a);
        g.fillStyle = rgba(ACCENT, L * a);
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
        // One ring pulse as the pulse passes the node
        const d = passed[k];
        if (motion && d < 1.3) {
          const u = d / 1.3;
          g.lineWidth = 1;
          g.strokeStyle = rgba(ACCENT, (1 - u) * 0.6 * a);
          g.beginPath(); g.arc(x, y, 9 + u * 16, 0, TAU); g.stroke();
        }
        if (L > 0.05) glows.push(x, y, L * 0.9 * a, 6);
        const el = labels[k];
        el.style.setProperty('--lit', L.toFixed(3));
        el.style.opacity = String(a);
      });
      // Labels follow breathing and parallax
      const ox = cx - geo.cx, oy = cy - geo.cy;
      labels.forEach((el, k) => {
        const b = labelBox[k];
        const [x, y] = pt(WAYPOINT_ANGLES[k]);
        const dx = x - (b.nx + ox), dy = y - (b.ny + oy);
        el.style.transform = `translate(${(b.x + ox + dx).toFixed(1)}px, ${(b.y + oy + dy).toFixed(1)}px)`;
      });

      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < glows.length; k += 4) {
        const s = 10 + glows[k + 3] * 5;
        g.globalAlpha = glows[k + 2] * 0.5;
        g.drawImage(glow, glows[k] - s, glows[k + 1] - s, s * 2, s * 2);
      }
      if (formed > 0 && motion) {
        const [hx, hy] = pt(phi);
        const dz = depth(phi);
        const s = 46 + 18 * dz;
        g.globalAlpha = 0.9 * formed * (0.6 + 0.4 * dz);
        g.drawImage(glow, hx - s, hy - s, s * 2, s * 2);
        // A bright core at the head of the comet
        g.globalAlpha = formed;
        g.drawImage(glow, hx - 9, hy - 9, 18, 18);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = rgba(TEXT, 0.95 * formed);
        g.beginPath(); g.arc(hx, hy, 1.6 + dz, 0, TAU); g.fill();
      }
      g.restore();
    }

    function loop() {
      if (!running) return;
      frame(now());
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (reduced) { frame(now()); return; }
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    }
    function stop() { running = false; cancelAnimationFrame(raf); raf = 0; }

    // ------------------------------------------------------------ sizing
    function relayout() {
      measureText();
      layout();
      if (!running) frame(now());
    }
    function resize() {
      const r = root.getBoundingClientRect();
      W = Math.max(0, Math.round(r.width));
      H = Math.max(0, Math.round(r.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      relayout();
    }
    applyText();
    const ro = new ResizeObserver(resize);
    ro.observe(root);
    const media = panel && panel.querySelector('.hero__media');
    if (media) ro.observe(media);
    const img = panel && panel.querySelector('.hero__media img');
    if (img) { img.addEventListener('load', relayout); img.addEventListener('error', () => setTimeout(relayout, 0)); }
    resize();

    let timers = [];
    const relayoutSoon = () => {
      timers.forEach(clearTimeout);
      timers = [60, 450, 1200].map((ms) => setTimeout(relayout, ms));
    };
    document.fonts?.ready?.then(relayoutSoon);

    const onPointer = (e) => {
      if (!innerWidth || !innerHeight) return;
      par.tx = (e.clientX / innerWidth - 0.5) * 2;
      par.ty = (e.clientY / innerHeight - 0.5) * 2;
    };
    if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });

    let inView = true, entered = false, io = null;
    if (ctx.mode === 'flow' && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!entered) return;
        if (inView) start(); else stop();
      });
      io.observe(root);
    }

    return {
      steps: 1,
      enter({ direction, immediate } = {}) {
        entered = true;
        stop();
        gatherStart = !reduced && direction !== -1 && !immediate ? now() : -Infinity;
        root.classList.add('is-on');
        relayout();
        relayoutSoon();
        if (inView) start(); else frame(now());
      },
      goToStep() {},
      leave() { stop(); },
      setLang(next) {
        lang = STRINGS[next] ? next : 'en';
        applyText();
        relayoutSoon();
        requestAnimationFrame(relayout);
      },
      destroy() {
        stop();
        timers.forEach(clearTimeout);
        ro.disconnect();
        io?.disconnect();
        window.removeEventListener('pointermove', onPointer);
        root.replaceChildren();
      },
    };
  },
};
