/* Shared helpers for the interactive panels. Plain JavaScript, no build step.
   Each panel file registers itself:
     PANELS['04'] = { seg: 'seg-04-two-sequences', title: '...', mount(root, L) { ... } };
   mount() builds its own canvas and controls inside root, using the helpers below. */
window.PANELS = window.PANELS || {};
(function () {
  const L = {};
  L.OI = { black: '#000000', orange: '#E69F00', sky: '#56B4E9', green: '#009E73', yellow: '#F0E442',
           blue: '#0072B2', vermilion: '#D55E00', purple: '#CC79A7', grey: '#999999' };
  L.INK = '#121212'; L.BG = '#FDFDFB'; L.GRID = '#DDDDD8';
  L.DELTA = 4.669201609102990671853;           // Briggs 1991
  L.R = window.RESULTS;                        // results.json, from data.js
  L.f = (r, x) => r * x * (1 - x);

  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  };
  L.el = el;

  /* Canvas with device-pixel-ratio scaling. Logical size w x h; draw in logical units. */
  L.canvas = (parent, w, h) => {
    const cv = el('canvas', 'pcanvas', parent);
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = '100%'; cv.style.maxWidth = w + 'px'; cv.style.aspectRatio = w + ' / ' + h;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { cv, ctx, W: w, H: h, clear() { ctx.fillStyle = L.BG; ctx.fillRect(0, 0, w, h); } };
  };

  /* Controls row */
  L.controls = (parent) => el('div', 'controls', parent);
  L.slider = (parent, o) => {
    const wrap = el('label', 'ctl', parent);
    el('span', 'ctl-label', wrap, o.label);
    const inp = el('input', '', wrap);
    inp.type = 'range'; inp.min = o.min; inp.max = o.max; inp.step = o.step; inp.value = o.value;
    const val = el('span', 'ctl-val', wrap);
    const show = () => { val.textContent = o.fmt ? o.fmt(+inp.value) : inp.value; };
    inp.addEventListener('input', () => { show(); if (o.oninput) o.oninput(+inp.value); });
    show();
    inp.set = (v) => { inp.value = v; show(); };
    return inp;
  };
  L.button = (parent, label, onclick) => {
    const b = el('button', 'btn', parent, label);
    b.addEventListener('click', onclick);
    return b;
  };
  /* Readout block (monospace). Use .set(lines) with an array of strings. */
  L.readout = (parent) => {
    const r = el('pre', 'readout', parent);
    r.set = (lines) => { r.textContent = Array.isArray(lines) ? lines.join('\n') : lines; };
    return r;
  };
  L.caption = (parent) => {
    const c = el('p', 'pcaption', parent);
    c.set = (t) => { c.textContent = t; };
    return c;
  };
  /* KaTeX equation (falls back to plain text when KaTeX did not load, e.g. offline). */
  L.tex = (parent, tex, plain) => {
    const d = el('div', 'peq', parent);
    if (window.katex) { try { katex.render(tex, d, { displayMode: true, throwOnError: false }); return d; } catch (e) {} }
    d.textContent = plain || tex; return d;
  };

  /* Play/pause loop: step(dtSeconds) returns false to stop. */
  L.player = (step) => {
    let on = false, last = 0;
    const tick = (t) => {
      if (!on) return;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      if (step(dt) === false) { on = false; if (p.onstop) p.onstop(); return; }
      requestAnimationFrame(tick);
    };
    const p = {
      get on() { return on; },
      play() { if (!on) { on = true; last = 0; requestAnimationFrame(tick); } },
      pause() { on = false; },
      toggle() { on ? p.pause() : p.play(); return on; },
    };
    return p;
  };

  /* Axes in a rectangle {x, y, w, h} with ranges xr=[a,b], yr=[c,d].
     opts: {xlabel, ylabel, xticks:[...], yticks:[...], logx, logy, fmtx, fmty, grid}
     Returns {X(v), Y(v), inside(x,y)}. */
  L.axes = (ctx, rect, xr, yr, opts = {}) => {
    const lx = opts.logx, ly = opts.logy;
    const tx = (v) => lx ? Math.log10(v) : v, ty = (v) => ly ? Math.log10(v) : v;
    const [xa, xb] = [tx(xr[0]), tx(xr[1])], [ya, yb] = [ty(yr[0]), ty(yr[1])];
    const X = (v) => rect.x + (tx(v) - xa) / (xb - xa) * rect.w;
    const Y = (v) => rect.y + rect.h - (ty(v) - ya) / (yb - ya) * rect.h;
    ctx.save();
    ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = L.INK; ctx.strokeStyle = L.GRID; ctx.lineWidth = 1;
    (opts.xticks || []).forEach((v) => {
      const x = X(v);
      if (opts.grid !== false) { ctx.beginPath(); ctx.moveTo(x, rect.y); ctx.lineTo(x, rect.y + rect.h); ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(opts.fmtx ? opts.fmtx(v) : String(v), x, rect.y + rect.h + 6);
    });
    (opts.yticks || []).forEach((v) => {
      const y = Y(v);
      if (opts.grid !== false) { ctx.beginPath(); ctx.moveTo(rect.x, y); ctx.lineTo(rect.x + rect.w, y); ctx.stroke(); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.fmty ? opts.fmty(v) : String(v), rect.x - 6, y);
    });
    ctx.strokeStyle = L.INK; ctx.lineWidth = 1.5; ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'center';
    if (opts.xlabel) { ctx.textBaseline = 'top'; ctx.fillText(opts.xlabel, rect.x + rect.w / 2, rect.y + rect.h + 26); }
    if (opts.ylabel) {
      ctx.save(); ctx.translate(rect.x - (opts.ylabelOffset || 48), rect.y + rect.h / 2); ctx.rotate(-Math.PI / 2);
      ctx.textBaseline = 'bottom'; ctx.fillText(opts.ylabel, 0, 0); ctx.restore();
    }
    ctx.restore();
    return { X, Y, inside: (x, y) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h };
  };

  /* Clip drawing to a rectangle while fn runs. */
  L.clip = (ctx, rect, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip(); fn(); ctx.restore(); };
  L.line = (ctx, pts, color, width = 2, dash) => {
    if (!pts.length) return;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  };
  L.dot = (ctx, x, y, r, color) => { ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.restore(); };
  L.text = (ctx, s, x, y, o = {}) => {
    ctx.save(); ctx.font = (o.bold ? '600 ' : '') + (o.size || 15) + 'px ' + (o.mono ? 'ui-monospace, monospace' : 'system-ui, sans-serif');
    ctx.fillStyle = o.color || L.INK; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
    if (o.bg) { const m = ctx.measureText(s); const pad = 3; const w = m.width + 2 * pad, h = (o.size || 15) + 2 * pad;
      const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w + pad : x - pad;
      ctx.fillStyle = o.bg; ctx.fillRect(x0, y - h + pad + 2, w, h); ctx.fillStyle = o.color || L.INK; }
    ctx.fillText(s, x, y); ctx.restore();
  };
  L.digits = (est) => { const e = Math.abs(est - L.DELTA); return e > 0 ? -Math.log10(e) : 16; };
  window.L = L;
})();
