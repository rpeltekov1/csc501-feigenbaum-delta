/* Slide 5: brute force = bisection on r, classifying each midpoint by iteration.
   Follows feigenbaum.py exactly (attractor_period / brute_bifurcations, level n = 1):
     attractor_period(r, T, maxp = 2·target): x = ½, T transient steps, then the smallest
     p ≤ maxp with |f^p(x) − x| < 1e-7, else maxp + 1.
     bisection on [2.9, 3.5699456], 40 steps: m = (a + b)/2; if p ≥ target then b ← m else a ← m.
   With T = 10³ this lands on r₁ = 2.986637573618901 (results.json brute[0].r[0]), not on 3:
   just below the split the orbit is still bouncing at k = T, so it is read as the higher period. */
(function () {
  PANELS['05'] = {
    seg: 'seg-05-brute-force',
    title: 'Method 1, brute force: bisection on r',
    mount(root, L) {
      const OI = L.OI;
      const TARGET = 2, MAXP = 2 * TARGET, EPS = 1e-7, A0 = 2.9, B0 = 3.5699456, NSTEP = 40;
      const SUP = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶' };
      const BR = (L.R && L.R.brute) || [];

      /* ---------- the algorithm, as in feigenbaum.py ---------- */
      function attractorPeriod(r, T) {
        let x = 0.5;
        for (let k = 0; k < T; k++) x = r * x * (1 - x);
        const x0 = x;
        for (let p = 1; p <= MAXP; p++) {
          x = r * x * (1 - x);
          if (Math.abs(x - x0) < EPS) return p;
        }
        return MAXP + 1;
      }
      function bisect(T) {
        const steps = []; let a = A0, b = B0;
        for (let i = 1; i <= NSTEP; i++) {
          const m = (a + b) / 2, p = attractorPeriod(m, T);
          const s = { i, a, b, m, p };
          if (p >= TARGET) b = m; else a = m;
          s.a2 = a; s.b2 = b; steps.push(s);
        }
        return { steps, a, b, est: (a + b) / 2 };
      }

      /* ---------- DOM ---------- */
      const ctl = L.controls(root);
      let T = 1000, run = null, runMs = 0;
      const sT = L.slider(ctl, { label: 'T', min: 2, max: 6, step: 1, value: 3,
        fmt: (v) => '10' + SUP[v] + ' = ' + Math.pow(10, v).toLocaleString('en-US'),
        oninput: (v) => setT(Math.pow(10, v)) });
      const bStep = L.button(ctl, 'Step', () => doStep());
      const bPlay = L.button(ctl, 'Play', () => doPlay());
      L.button(ctl, 'Reset', () => reset());
      const sView = L.slider(ctl, { label: 'orbit at step', min: 1, max: NSTEP, step: 1, value: 1,
        fmt: (v) => String(v), oninput: (v) => pickView(v) });
      const warn = L.el('span', '', ctl, '');
      warn.style.cssText = 'font:15px system-ui;color:' + OI.vermilion + ';';

      const C = L.canvas(root, 1240, 620), ctx = C.ctx;
      const cap = L.caption(root);
      const row = L.el('div', 'row', root);
      const ro = L.readout(row);
      const right = L.el('div', '', row);
      L.tex(right, 'x_{k+1} = r\\,x_k(1-x_k),\\quad x_0 = \\tfrac12,\\quad k = 0,1,\\dots,T',
        'x_{k+1} = r·x_k·(1 − x_k), x_0 = ½, k = 0 … T');
      L.tex(right, 'p = \\min\\{\\,p \\le 4 : |f^{\\,p}(x_T) - x_T| < 10^{-7}\\},\\ \\text{else } p = 5;\\qquad' +
        '\\text{if } p \\ge 2:\\ b \\leftarrow m,\\ \\text{else } a \\leftarrow m',
        'p = least p ≤ 4 with |f^p(x_T) − x_T| < 10⁻⁷, else p = 5;  if p ≥ 2: b ← m, else a ← m');
      const tabWrap = L.el('div', '', right);
      const tabNote = L.el('p', '', right, '');
      tabNote.style.cssText = 'font:14px system-ui;color:#444;margin:4px 0;';

      /* ---------- measured table (results.json) ---------- */
      function fmtTime(t) { return t < 0.1 ? t.toFixed(3) : t < 10 ? t.toFixed(2) : t.toFixed(1); }
      function buildTable() {
        tabWrap.innerHTML = '';
        const t = L.el('table', '', tabWrap);
        t.style.cssText = 'border-collapse:collapse;font:15px ui-monospace,monospace;margin:6px 0;';
        const cap2 = L.el('caption', '', t, 'Measured (results.json): brute force, all 7 levels, Python');
        cap2.style.cssText = 'font:600 15px system-ui;text-align:left;padding-bottom:4px;';
        const hr = L.el('tr', '', t);
        ['T', 'time', 'r₁ estimate', '3 − r₁', 'T·(3 − r₁)', 'digits of δ'].forEach((h) => {
          const th = L.el('th', '', hr, h); th.style.cssText = 'text-align:right;padding:2px 9px;border-bottom:2px solid #121212;font:600 14px system-ui;';
        });
        BR.forEach((e) => {
          const tr = L.el('tr', '', t);
          if (e.T === T) tr.style.background = '#FBE9C9';
          const e10 = Math.round(Math.log10(e.T)), r1 = e.r[0];
          ['10' + (SUP[e10] || e10), fmtTime(e.t) + ' s', r1.toFixed(6), (3 - r1).toExponential(2),
            (e.T * (3 - r1)).toFixed(1), e.best_digits.toFixed(2)].forEach((v) => {
            const td = L.el('td', '', tr, v); td.style.cssText = 'text-align:right;padding:2px 9px;border-bottom:1px solid #ccc;';
          });
        });
        tabNote.textContent = 'Error in r₁ ∝ c/T: T·(3 − r₁) stays near 10 to 13, so each 10× in T cuts the bias about 10×, ' +
          'yet δ never passes 3.17 digits. Digits = −log₁₀|estimate − δ|, δ = 4.669201609102990671853 (Briggs 1991).';
      }

      /* ---------- state ---------- */
      let done = 0;            // completed bisection steps
      let cur = -1;            // index of the step being animated
      let phase = 'idle';      // idle | anim | hold
      let tPh = 0, kNow = 0, mode = 'step';
      let view = -1;           // index of the step whose orbit is shown
      let orb = null;          // {idx, xs, env}

      const isUnsettled = (s) => s.m < 3 && s.p >= TARGET;
      const D = (i) => (i <= 7 ? 0.9 : 0.12);
      const H = (s) => (s.i <= 7 ? (isUnsettled(s) ? 2.4 : 0.6) : 0.05);

      function setT(t) {
        player.pause(); bPlay.textContent = 'Play';
        T = t;
        const t0 = performance.now();
        run = bisect(T);
        runMs = performance.now() - t0;
        warn.textContent = T >= 1e6
          ? 'T = 10⁶: 40 × 10⁶ map steps per bisection run (about a second in Python; this browser: ' + runMs.toFixed(0) + ' ms)'
          : '';
        orb = null; buildTable(); reset();
      }
      function reset() {
        player.pause(); bPlay.textContent = 'Play';
        done = 0; cur = -1; phase = 'idle'; tPh = 0; view = -1; sView.set(1);
        draw();
      }

      /* orbit of the viewed midpoint, with a per-pixel-column envelope for drawing */
      const NCOL = 500;
      function getOrbit(idx) {
        if (orb && orb.idx === idx) return orb;
        const m = run.steps[idx].m, n = T + MAXP + 1;
        const xs = new Float64Array(n); let x = 0.5; xs[0] = x;
        for (let k = 1; k < n; k++) { x = m * x * (1 - x); xs[k] = x; }
        const nc = Math.min(NCOL, T + 1), env = [];
        for (let c = 0; c < nc; c++) {
          const k0 = Math.floor(c * (T + 1) / nc), k1 = Math.max(k0 + 1, Math.floor((c + 1) * (T + 1) / nc));
          let xmn = 1, xmx = 0, d1n = 1e9, d1x = 0, d2n = 1e9, d2x = 0;
          for (let k = k0; k < k1; k++) {
            const v = xs[k], d1 = Math.abs(xs[k + 1] - v), d2 = Math.abs(xs[k + 2] - v);
            if (v < xmn) xmn = v; if (v > xmx) xmx = v;
            if (d1 < d1n) d1n = d1; if (d1 > d1x) d1x = d1;
            if (d2 < d2n) d2n = d2; if (d2 > d2x) d2x = d2;
          }
          env.push({ k0, k1, km: (k0 + k1 - 1) / 2, xmn, xmx, d1n, d1x, d2n, d2x });
        }
        orb = { idx, m, xs, env };
        return orb;
      }

      /* ---------- controls logic ---------- */
      function startStep() {
        if (done >= NSTEP) return false;
        cur = done; view = cur; sView.set(cur + 1);
        getOrbit(cur);
        phase = 'anim'; tPh = 0; kNow = 0;
        return true;
      }
      function tick(dt) {
        if (phase === 'idle') { if (!startStep()) return false; }
        const s = run.steps[cur];
        if (phase === 'anim') {
          tPh += dt;
          kNow = Math.round(T * Math.min(1, tPh / D(s.i)));
          if (tPh >= D(s.i)) { phase = 'hold'; tPh = 0; kNow = T; done = cur + 1; }
        } else if (phase === 'hold') {
          tPh += dt;
          if (tPh >= H(s)) {
            phase = 'idle'; tPh = 0;
            if (mode === 'play' && done < NSTEP) startStep();
            else { finishView(); draw(); return false; }
          }
        }
        draw();
        return true;
      }
      const player = L.player(tick);
      player.onstop = () => { bPlay.textContent = 'Play'; };

      function finishView() {
        // after the last step, show the last midpoint that was unsettled (below 3, still bouncing)
        if (done >= NSTEP) {
          let j = -1; run.steps.forEach((s, q) => { if (isUnsettled(s)) j = q; });
          if (j >= 0) { view = j; sView.set(j + 1); }
        }
      }
      function doStep() {
        mode = 'step';
        if (player.on) { if (phase === 'anim') tPh = 1e9; else if (phase === 'hold') tPh = 1e9; return; }
        if (phase === 'anim' || phase === 'hold') { tPh = 1e9; player.play(); return; }
        if (done >= NSTEP) return;
        startStep(); player.play();
      }
      function doPlay() {
        if (player.on) { player.pause(); bPlay.textContent = 'Play'; return; }
        if (done >= NSTEP && phase === 'idle') reset();
        mode = 'play'; bPlay.textContent = 'Pause';
        player.play();
      }
      function pickView(v) {
        if (player.on) { sView.set(view + 1); return; }
        const max = Math.max(1, done);
        if (v > max) { v = max; sView.set(v); }
        if (done === 0) return;
        view = v - 1; phase = 'idle'; cur = -1; draw();
      }

      /* ---------- drawing ---------- */
      const SX = 80, SW = 1120;
      function niceTicks(lo, hi, n) {
        const raw = (hi - lo) / n, e = Math.pow(10, Math.floor(Math.log10(raw)));
        const step = [1, 2, 2.5, 5, 10].map((f) => f * e).find((s) => (hi - lo) / s <= n) || 10 * e;
        const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (step / e === 2.5 ? 1 : 0));
        const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-12; v += step) out.push(v);
        return { ticks: out, dec };
      }
      function strip(yc, lo, hi, ticks, dec, xlabel, opt) {
        const X = (r) => SX + (r - lo) / (hi - lo) * SW;
        const inR = (r) => r >= lo && r <= hi;
        ctx.save();
        // axis
        ctx.strokeStyle = L.INK; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(SX, yc + 24); ctx.lineTo(SX + SW, yc + 24); ctx.stroke();
        ticks.forEach((v) => {
          const x = X(v); ctx.beginPath(); ctx.moveTo(x, yc + 24); ctx.lineTo(x, yc + 30); ctx.stroke();
          L.text(ctx, v.toFixed(dec), x, yc + 32, { align: 'center', base: 'top', size: 14 });
        });
        L.text(ctx, xlabel, SX + SW, yc + 52, { align: 'right', base: 'top', size: 14, color: '#444' });
        // r_inf and true r1
        if (inR(B0)) { L.line(ctx, [[X(B0), yc - 30], [X(B0), yc + 24]], OI.grey, 1.6, [3, 4]);
          L.text(ctx, 'r∞ ≈ 3.5699456', X(B0), yc - 34, { align: 'right', size: 13, color: '#555' }); }
        // bracket
        const st = opt.state;
        if (st) {
          const a = Math.max(lo, st.a), b = Math.min(hi, st.b);
          if (b > a) { ctx.fillStyle = 'rgba(86,180,233,0.45)'; ctx.fillRect(X(a), yc - 14, Math.max(1.5, X(b) - X(a)), 28); }
          [st.a, st.b].forEach((v) => { if (inR(v)) L.line(ctx, [[X(v), yc - 19], [X(v), yc + 19]], OI.blue, 4); });
          if (st.a < lo && st.b > lo) L.text(ctx, '◀ a', SX + 4, yc + 5, { size: 14, color: OI.blue, bold: true });
          if (st.b > hi && st.a < hi) L.text(ctx, 'b ▶', SX + SW - 4, yc + 5, { size: 14, color: OI.blue, bold: true, align: 'right' });
          st.hist.forEach((h) => { if (inR(h.m)) L.dot(ctx, X(h.m), yc, 4, h.p >= TARGET ? OI.vermilion : OI.blue); });
          if (st.m !== null && inR(st.m)) {
            const x = X(st.m); ctx.fillStyle = OI.black;
            ctx.beginPath(); ctx.moveTo(x - 8, yc - 34); ctx.lineTo(x + 8, yc - 34); ctx.lineTo(x, yc - 20); ctx.closePath(); ctx.fill();
          }
        }
        if (inR(3)) {
          L.line(ctx, [[X(3), yc - 30], [X(3), yc + 24]], OI.green, 2.4, [7, 5]);
          L.text(ctx, 'true r₁ = 3', X(3), yc - 36, { align: 'center', size: 14, color: OI.green, bold: true, bg: L.BG });
        }
        if (opt.est !== undefined && inR(opt.est)) {
          const xe = X(opt.est);
          L.line(ctx, [[xe, yc - 30], [xe, yc + 24]], OI.vermilion, 2.6);
          L.text(ctx, 'estimate ' + opt.est.toFixed(6), xe, yc - 36, { align: 'center', size: 14, color: OI.vermilion, bold: true, bg: L.BG });
          if (opt.gap && inR(3)) {
            const y = yc + 15;
            L.line(ctx, [[xe + 2, y], [X(3) - 2, y]], OI.vermilion, 2);
            [[xe + 2, 1], [X(3) - 2, -1]].forEach(([x, s]) => {
              ctx.fillStyle = OI.vermilion; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9 * s, y - 5); ctx.lineTo(x + 9 * s, y + 5); ctx.closePath(); ctx.fill();
            });
            L.text(ctx, (3 - opt.est).toPrecision(3) + ' early', (xe + X(3)) / 2, y - 6, { align: 'center', size: 14, color: OI.vermilion, bold: true, bg: L.BG });
          }
        }
        ctx.restore();
      }

      function band(env, upto, X, Y, lo, hi, fill, stroke) {
        const cols = env.filter((c) => c.k0 <= upto);
        if (!cols.length) return;
        ctx.save(); ctx.beginPath();
        cols.forEach((c, j) => { const x = X(c.km), y = Y(hi(c)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        for (let j = cols.length - 1; j >= 0; j--) ctx.lineTo(X(cols[j].km), Y(lo(cols[j])));
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        ctx.strokeStyle = stroke; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
      }

      function bracketState() {
        // bracket shown on the r axes: before the decision during 'anim', after it otherwise
        if (!run) return null;
        if (phase === 'anim') {
          const s = run.steps[cur];
          return { a: s.a, b: s.b, m: s.m, hist: run.steps.slice(0, cur) };
        }
        if (done === 0) return { a: A0, b: B0, m: null, hist: [] };
        const s = run.steps[done - 1];
        const showM = done < NSTEP ? (phase === 'hold' ? s.m : null) : null;
        return { a: s.a2, b: s.b2, m: showM, hist: run.steps.slice(0, done) };
      }

      function kfmt(v) { return v >= 1e6 ? (v / 1e6) + 'M' : Math.round(v).toLocaleString('en-US'); }

      function draw() {
        C.clear();
        const st = bracketState();
        const fin = done >= NSTEP;
        // titles + legend
        L.text(ctx, 'bracket [a, b] on r, midpoint m ▼', SX, 26, { size: 17, bold: true });
        L.dot(ctx, 760, 20, 5, OI.vermilion); L.text(ctx, 'p ≥ 2 → b ← m', 770, 26, { size: 15 });
        L.dot(ctx, 930, 20, 5, OI.blue); L.text(ctx, 'p = 1 → a ← m', 940, 26, { size: 15 });
        L.text(ctx, 'T = ' + T.toLocaleString('en-US'), SX + SW, 26, { size: 15, align: 'right', mono: true });
        strip(86, 2.88, 3.60, [2.9, 3.0, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6], 1, 'r', { state: st, est: fin ? run.est : undefined });
        // zoom window around the first split, sized by this T's bias
        const g = Math.max(Math.abs(3 - run.est), 1e-7), zlo = 3 - 1.6 * g, zhi = 3 + 0.45 * g;
        const nt = niceTicks(zlo, zhi, 7), zoom = (3.60 - 2.88) / (zhi - zlo);
        strip(204, zlo, zhi, nt.ticks, nt.dec, 'r  (zoom ×' + (zoom < 100 ? zoom.toFixed(0) : zoom.toPrecision(2)) + ' near the first split)',
          { state: st, est: fin ? run.est : undefined, gap: fin });

        // lower panels
        const RX = { x: 80, y: 318, w: 500, h: 232 }, RD = { x: 690, y: 318, w: 510, h: 232 };
        const kt = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => f * T);
        const vIdx = phase === 'anim' ? cur : (done > 0 ? view : -1);
        const s = vIdx >= 0 ? run.steps[vIdx] : null;
        const kk = phase === 'anim' ? kNow : T;
        L.text(ctx, s ? 'orbit xₖ at m = ' + s.m.toFixed(6) + '  (step ' + s.i + ')' : 'orbit xₖ at the midpoint m', RX.x, RX.y - 14, { size: 16, bold: true });
        L.text(ctx, 'period test at each k (log scale)', RD.x, RD.y - 14, { size: 16, bold: true });
        const ax1 = L.axes(ctx, RX, [0, T], [0.4, 0.9], { xlabel: 'step k', ylabel: 'xₖ', xticks: kt, yticks: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9],
          fmtx: kfmt, fmty: (v) => v.toFixed(1), ylabelOffset: 44 });
        const ax2 = L.axes(ctx, RD, [0, T], [1e-12, 1], { logy: true, xlabel: 'step k', xticks: kt, yticks: [1e-12, 1e-9, 1e-7, 1e-5, 1e-3, 1e-1],
          fmtx: kfmt, fmty: (v) => '1e' + Math.round(Math.log10(v)) });
        const yT = ax2.Y(EPS);
        L.line(ctx, [[RD.x, yT], [RD.x + RD.w, yT]], OI.black, 1.8, [8, 5]);
        L.text(ctx, 'tolerance 10⁻⁷', RD.x + 8, yT - 5, { size: 14, bg: L.BG });
        [ax1, ax2].forEach((ax, j) => {
          const R = j ? RD : RX, x = ax.X(T);
          L.line(ctx, [[x, R.y], [x, R.y + R.h]], OI.grey, 1.4, [3, 4]);
        });
        L.text(ctx, 'k = T', RD.x + RD.w - 6, RD.y + RD.h - 8, { size: 13, align: 'right', color: '#555' });
        // legend for the test panel
        L.line(ctx, [[RD.x + RD.w - 230, RD.y + 18], [RD.x + RD.w - 206, RD.y + 18]], OI.orange, 3);
        L.text(ctx, '|f(xₖ) − xₖ|   (p = 1)', RD.x + RD.w - 200, RD.y + 23, { size: 14, bg: L.BG });
        L.line(ctx, [[RD.x + RD.w - 230, RD.y + 40], [RD.x + RD.w - 206, RD.y + 40]], OI.purple, 3);
        L.text(ctx, '|f²(xₖ) − xₖ|  (p = 2)', RD.x + RD.w - 200, RD.y + 45, { size: 14, bg: L.BG });

        let d1 = null, d2 = null, xk = null;
        if (s) {
          const o = getOrbit(vIdx);
          const cl = (v) => Math.min(1, Math.max(1e-12, v));
          L.clip(ctx, RX, () => band(o.env, kk, ax1.X, ax1.Y, (c) => c.xmn, (c) => c.xmx, 'rgba(0,114,178,0.25)', OI.blue));
          L.clip(ctx, RD, () => {
            band(o.env, kk, ax2.X, (v) => ax2.Y(cl(v)), (c) => c.d2n, (c) => c.d2x, 'rgba(204,121,167,0.25)', OI.purple);
            band(o.env, kk, ax2.X, (v) => ax2.Y(cl(v)), (c) => c.d1n, (c) => c.d1x, 'rgba(230,159,0,0.25)', OI.orange);
          });
          xk = o.xs[kk]; d1 = Math.abs(o.xs[kk + 1] - xk); d2 = Math.abs(o.xs[kk + 2] - xk);
          L.dot(ctx, ax1.X(kk), ax1.Y(Math.min(0.9, Math.max(0.4, xk))), 6, OI.vermilion);
          [[d1, OI.orange], [d2, OI.purple]].forEach(([d, c]) => {
            ctx.save(); ctx.strokeStyle = OI.black; ctx.lineWidth = 1.2;
            L.dot(ctx, ax2.X(kk), ax2.Y(cl(d)), 7, c);
            ctx.beginPath(); ctx.arc(ax2.X(kk), ax2.Y(cl(d)), 7, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
          });
          if (phase !== 'anim' && isUnsettled(s)) {
            const lines = ['still bouncing at k = T', '|f(x) − x| = ' + d1.toExponential(1) + ' ≥ 10⁻⁷ → not p = 1'];
            ctx.save(); ctx.font = '600 15px system-ui, sans-serif';
            const w = Math.max(...lines.map((t) => ctx.measureText(t).width)) + 16;
            const bx = RD.x + RD.w - w - 10, by = RD.y + 58;
            ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bx, by, w, 46);
            ctx.strokeStyle = OI.vermilion; ctx.lineWidth = 1.4; ctx.strokeRect(bx, by, w, 46); ctx.restore();
            lines.forEach((t, j) => L.text(ctx, t, bx + 8, by + 19 + j * 20, { size: 15, bold: true, color: OI.vermilion }));
          }
        } else {
          L.text(ctx, 'Press Step or Play: each step runs T map steps from x₀ = ½ at m', RX.x + RX.w / 2 + 300, RX.y + RX.h / 2,
            { size: 16, align: 'center', color: '#555', bg: L.BG });
        }

        // readouts + caption
        const f13 = (v) => v.toFixed(13);
        const lines = [];
        if (!s) {
          lines.push('bisection step  i =  0 / 40', 'a = ' + f13(A0), 'b = ' + f13(B0), 'm = (a + b) / 2',
            'transient   k = 0 / T = ' + T.toLocaleString('en-US'), 'p returned  = …', 'decision    = …');
          cap.set('Bisection on r: run T steps from x = ½ at each midpoint, then test the period');
        } else {
          const decided = phase !== 'anim';
          lines.push('bisection step  i = ' + String(s.i).padStart(2) + ' / 40' + (fin && phase === 'idle' ? '   (done)' : ''),
            'a = ' + f13(s.a), 'b = ' + f13(s.b), 'm = ' + f13(s.m) + '   (b − a = ' + (s.b - s.a).toExponential(1) + ')',
            'transient   k = ' + kk.toLocaleString('en-US') + ' / T = ' + T.toLocaleString('en-US'),
            '|f(xₖ) − xₖ|  = ' + d1.toExponential(2) + (d1 < EPS ? '  < 10⁻⁷' : '  ≥ 10⁻⁷'),
            '|f²(xₖ) − xₖ| = ' + d2.toExponential(2) + (d2 < EPS ? '  < 10⁻⁷' : '  ≥ 10⁻⁷'));
          if (!decided) lines.push('p returned  = …   (test runs at k = T)', 'decision    = …');
          else {
            lines.push('p returned  = ' + s.p + (s.p === MAXP + 1 ? '   (none ≤ 4 → 2·target + 1)' : ''),
              'decision    = ' + (s.p >= TARGET ? 'p ≥ 2 → b ← m' : 'p = 1 → a ← m'));
          }
          if (fin && phase === 'idle') {
            lines.push('', 'result: r₁ ≈ (a + b)/2 = ' + run.est.toFixed(6) + '   true r₁ = 3',
              '3 − r₁ = ' + (3 - run.est).toExponential(3) + '   T·(3 − r₁) = ' + (T * (3 - run.est)).toFixed(1),
              'this browser: 40 runs in ' + runMs.toFixed(runMs < 10 ? 1 : 0) + ' ms');
          }
          // caption
          if (!decided) {
            cap.set(s.m < 3
              ? 'm = ' + s.m.toFixed(5) + ' is below the split at 3: watch whether the bounce dies out by k = T'
              : 'Transient: iterating T steps from x = ½ at m = ' + s.m.toFixed(5));
          } else if (fin && phase === 'idle' && vIdx === lastUnsettled() && !userPicked) {
            cap.set('Done: r₁ ≈ ' + run.est.toFixed(6) + ', ' + (3 - run.est).toPrecision(3) + ' below the true split at 3; error ∝ c/T');
          } else if (isUnsettled(s)) {
            cap.set('unsettled → read as the higher period → split placed early');
          } else if (s.p >= TARGET) {
            cap.set('m = ' + s.m.toFixed(5) + ' is above the split: a real period-2 bounce → p = ' + s.p + ' → b ← m');
          } else {
            cap.set('m = ' + s.m.toFixed(5) + ' settled onto the fixed point by k = T → p = 1 → a ← m');
          }
        }
        ro.set(lines);
      }
      function lastUnsettled() { let j = -1; run.steps.forEach((s, q) => { if (isUnsettled(s)) j = q; }); return j; }
      let userPicked = false;
      sView.addEventListener('input', () => { userPicked = true; draw(); });
      const _reset = reset;
      reset = function () { userPicked = false; _reset(); };   // eslint-disable-line no-func-assign

      setT(1000);
      if (Math.abs(run.est - (BR[0] ? BR[0].r[0] : run.est)) > 0) console.warn('seg05: r1 mismatch', run.est, BR[0] && BR[0].r[0]);
    },
  };
})();
