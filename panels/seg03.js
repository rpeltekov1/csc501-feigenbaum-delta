/* Slide 3 panel: the bifurcation diagram drawn slice by slice, r = 2.8 -> 4.
   Port of seg03_bifurcation.py. Each slice: iterate x -> r x (1 - x) from x = 1/2,
   drop 2,000 transient steps, plot the next 400 values of x. Both density images
   (full range and the 3.4 - 3.575 zoom) are computed once at mount into offscreen canvases. */
(function () {
  PANELS['03'] = {
    seg: 'seg-03-bifurcation',
    title: 'The phenomenon: period doubling, seen by iteration',
    mount(root, L) {
      const OI = L.OI, INKC = '#1A1A1A';
      // True doubling points (06.md A4); r6, r7 only feed the period readout.
      const r1 = 3.0, r2 = 3.449490, r3 = 3.544090, r4 = 3.564407, r5 = 3.568759;
      const r6 = 3.569692, r7 = 3.569891, RINF = 3.5699456718709;
      const SPL = [r1, r2, r3, r4, r5];
      const GAPS = [r2 - r1, r3 - r2, r4 - r3, r5 - r4];
      const RATIOS = [GAPS[0] / GAPS[1], GAPS[1] / GAPS[2], GAPS[2] / GAPS[3]];
      const g6 = (v) => v.toFixed(6);
      const TRANS = 2000, KEEP = 400, RMIN = 2.8, RMAX = 4.0, ZMIN = 3.4, ZMAX = 3.575;
      const sub = (n) => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[+c]).join('');

      /* ---------- views ---------- */
      const FULL = { key: 'full', xr: [RMIN, RMAX], yr: [-0.02, 1.17], img: [0, 1],
        xticks: [2.8, 3.0, 3.2, 3.4, 3.6, 3.8, 4.0], yticks: [0, 0.25, 0.5, 0.75, 1],
        fmtx: (v) => v.toFixed(1), fmty: (v) => String(v), xlabel: 'r  (growth rate)',
        title: 'Full diagram, 2.8 ≤ r ≤ 4' };
      const ZOOM = { key: 'zoom', xr: [ZMIN, ZMAX], yr: [0.22, 1.27], img: [0.30, 0.92],
        xticks: [3.40, 3.45, 3.50, 3.55], yticks: [0.4, 0.6, 0.8],
        fmtx: (v) => v.toFixed(2), fmty: (v) => v.toFixed(1), xlabel: 'r  (zoom 3.4 – 3.575)',
        title: 'Zoom, 3.4 ≤ r ≤ 3.575' };
      const BIG = { x: 80, y: 40, w: 650, h: 466 };
      const SMALL = { x: 800, y: 40, w: 420, h: 224 };
      const CW = 1240, CH = 600;

      /* ---------- DOM ---------- */
      L.tex(root, String.raw`\delta=\lim_{n\to\infty}\frac{r_n-r_{n-1}}{r_{n+1}-r_n}=4.669201609\ldots`,
        'δ = lim (rₙ − rₙ₋₁)/(rₙ₊₁ − rₙ) = 4.669201609…');
      const C = L.canvas(root, CW, CH), ctx = C.ctx;
      const ctl = L.controls(root);
      const bPlay = L.button(ctl, 'Play sweep', () => togglePlay());
      L.button(ctl, 'Step → next split', () => stepNext());
      L.button(ctl, 'Reset', () => reset());
      const bZoom = L.button(ctl, 'Zoom 3.4–3.575 to main', () => toggleZoom());
      const slR = L.slider(ctl, { label: 'r', min: RMIN, max: RMAX, step: 0.000001, value: 3.5,
        fmt: (v) => v.toFixed(6), oninput: (v) => { player.pause(); setCursor(v); } });
      const ro = L.readout(root);
      const cap = L.caption(root);

      /* ---------- algorithms ---------- */
      const safe = (r) => Math.min(r, 3.9999);   // at r = 4 exactly, 1/2 -> 1 -> 0
      function slice(r) {                          // 400 x after 2,000 steps from x = 1/2
        r = safe(r); let x = 0.5;
        for (let i = 0; i < TRANS; i++) x = r * x * (1 - x);
        const out = new Float64Array(KEEP);
        for (let k = 0; k < KEEP; k++) { x = r * x * (1 - x); out[k] = x; }
        return out;
      }
      function numericPeriod(r) {                  // smallest p <= 64 with |f^p(x) - x| < 1e-9 after 1e5 steps
        r = safe(r); let x = 0.5;
        for (let i = 0; i < 100000; i++) x = r * x * (1 - x);
        const x0 = x;
        for (let p = 1; p <= 64; p++) { x = r * x * (1 - x); if (Math.abs(x - x0) < 1e-9) return p; }
        return 0;
      }
      function periodText(r) {
        const T = [[r1, '1', ''], [r2, '2', 'r₁ ≤ r < r₂'], [r3, '4', 'r₂ ≤ r < r₃'], [r4, '8', 'r₃ ≤ r < r₄'],
          [r5, '16', 'r₄ ≤ r < r₅'], [r6, '32', 'r₅ ≤ r < r₆'], [r7, '64', 'r₆ ≤ r < r₇']];
        for (const [lim, p, why] of T) if (r < lim) return p + (why ? '   (' + why + ')' : '   (r < r₁ = 3)');
        if (r < RINF) return '≥ 128 (2ⁿ, below r∞)';
        return 'past r∞: chaos or a periodic window';
      }

      /* density image of the cloud on [r0,r1] x [y0,y1], pw x ph device pixels */
      function density(r0, r1_, y0, y1, pw, ph) {
        const H = new Uint16Array(pw * ph), nr = pw * 2;
        for (let i = 0; i < nr; i++) {
          const r = safe(r0 + (r1_ - r0) * i / (nr - 1));
          const col = Math.min(pw - 1, Math.floor(i * pw / nr));
          let x = 0.5;
          for (let t = 0; t < TRANS; t++) x = r * x * (1 - x);
          for (let k = 0; k < KEEP; k++) {
            x = r * x * (1 - x);
            const row = Math.floor((y1 - x) / (y1 - y0) * ph);
            if (row >= 0 && row < ph && H[row * pw + col] < 65535) H[row * pw + col]++;
          }
        }
        const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph;
        const g = cv.getContext('2d'), im = g.createImageData(pw, ph), d = im.data;
        const rgb = [0x1A, 0x1A, 0x1A];
        for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
          let m = 0;                                   // 3x3 max dilation thickens 1-px branches
          for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= ph) continue;
            for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= pw) continue;
              const v = H[yy * pw + xx]; if (v > m) m = v; } }
          if (!m) continue;
          const o = 4 * (y * pw + x), a = Math.min(1, 0.40 + 0.60 * Math.sqrt(m / 6));
          d[o] = rgb[0]; d[o + 1] = rgb[1]; d[o + 2] = rgb[2]; d[o + 3] = Math.round(255 * a);
        }
        g.putImageData(im, 0, 0);
        return cv;
      }
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      function bakeImage(v) {                        // sized for the big rect; scaled down for the inset
        const X = (r) => BIG.x + (r - v.xr[0]) / (v.xr[1] - v.xr[0]) * BIG.w;
        const Y = (y) => BIG.y + BIG.h - (y - v.yr[0]) / (v.yr[1] - v.yr[0]) * BIG.h;
        const pw = Math.round((X(v.xr[1]) - X(v.xr[0])) * dpr), ph = Math.round((Y(v.img[0]) - Y(v.img[1])) * dpr);
        v.cv = density(v.xr[0], v.xr[1], v.img[0], v.img[1], pw, ph);
      }
      bakeImage(FULL); bakeImage(ZOOM);

      /* ---------- play timeline (seconds -> r), slow where the splits crowd ---------- */
      const KEYS = [[0, RMIN], [1.5, 3.0], [4.17, r2], [6.67, r3], [8.73, r4], [10.17, 3.5701], [13.17, RMAX]];
      const rAt = (t) => { for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) {
        const [ta, ra] = KEYS[i - 1], [tb, rb] = KEYS[i]; return ra + (rb - ra) * (t - ta) / (tb - ta); } return RMAX; };
      const tAt = (r) => { for (let i = 1; i < KEYS.length; i++) if (r <= KEYS[i][1]) {
        const [ta, ra] = KEYS[i - 1], [tb, rb] = KEYS[i]; return ta + (tb - ta) * (r - ra) / (rb - ra); } return KEYS[KEYS.length - 1][0]; };

      /* ---------- state ---------- */
      const S = { cursor: 3.5, reveal: RMAX, t: tAt(3.5), zoomBig: false, xs: [], np: 0 };
      const player = L.player((dt) => {
        S.t += dt; const r = rAt(S.t);
        setCursor(r, true);
        if (S.t >= KEYS[KEYS.length - 1][0]) { setCursor(RMAX, true); return false; }
      });
      player.onstop = () => { bPlay.textContent = 'Play sweep'; };

      function setCursor(r, fromPlay) {
        S.cursor = Math.max(RMIN, Math.min(RMAX, r));
        if (!fromPlay) S.t = tAt(S.cursor);
        S.reveal = Math.max(S.reveal, S.cursor);
        const xs = slice(S.cursor), u = new Set();
        for (let k = 0; k < xs.length; k++) u.add(Math.round(xs[k] * 1e4) / 1e4);
        S.xs = Array.from(u).sort((a, b) => a - b);
        S.np = numericPeriod(S.cursor);
        if (+slR.value !== S.cursor) slR.set(S.cursor);
        draw(); info();
      }
      function togglePlay() {
        if (player.on) { player.pause(); bPlay.textContent = 'Play sweep'; info(); return; }
        if (S.reveal >= RMAX) {           // fully drawn: replay the sweep from r = 2.8
          S.reveal = RMIN; S.t = 0; setCursor(RMIN, true);
        }
        bPlay.textContent = 'Pause'; player.play();
      }
      function stepNext() {
        player.pause(); bPlay.textContent = 'Play sweep';
        const marks = [r1, r2, r3, r4, r5, RINF, 1 + Math.sqrt(8), RMAX];
        const nx = marks.find((m) => m > S.cursor + 1e-7);
        setCursor(nx === undefined ? RMIN : nx);
      }
      function reset() {
        player.pause(); bPlay.textContent = 'Play sweep';
        S.reveal = RMIN; S.t = 0; setCursor(S.zoomBig ? ZMIN : RMIN);
      }
      function toggleZoom() {
        S.zoomBig = !S.zoomBig;
        bZoom.textContent = S.zoomBig ? 'Full range to main' : 'Zoom 3.4–3.575 to main';
        const [a, b] = S.zoomBig ? [ZMIN, ZMAX] : [RMIN, RMAX];
        slR.min = a; slR.max = b;
        if (S.zoomBig && (S.cursor < ZMIN || S.cursor > ZMAX)) setCursor(Math.min(ZMAX, Math.max(ZMIN, S.cursor)));
        else { slR.set(S.cursor); draw(); }
      }

      /* ---------- drawing ---------- */
      const LC = OI.vermilion, GC = [OI.green, OI.orange, OI.blue, OI.black];
      const gapLab = (i) => `r${sub(i + 2)} − r${sub(i + 1)} = ${g6(GAPS[i])}`;
      // per-view markers and brackets: [r, label, labelY, align]
      const MARK = {
        full: [[r1, 'r₁ = 3', 0.10, 'right'], [r2, 'r₂', 0.10, 'right'], [r3, null], [r4, null]],
        zoom: [[r2, 'r₂', 0.25, 'right'], [r3, 'r₃', 0.25, 'right'], [r4, 'r₄', 0.25, 'right']],
      };
      const BRK = {   // [gap index, y, label y, label align]
        full: [[0, 1.04, 1.045, 'center'], [1, 1.04, null]],
        zoom: [[1, 0.98, 0.985, 'center'], [2, 1.07, 1.075, 'right'], [3, 1.16, 1.165, 'right']],
      };

      function drawView(v, rect, big) {
        const sm = !big;
        const A = L.axes(ctx, rect, v.xr, v.yr, { xticks: v.xticks, yticks: v.yticks, fmtx: v.fmtx, fmty: v.fmty,
          xlabel: v.xlabel, ylabel: big ? 'long-run values of x' : '', grid: false });
        const fs = sm ? 13 : 15;
        L.text(ctx, v.title, rect.x, rect.y - 10, { size: 14, bold: true, color: '#444' });
        L.clip(ctx, rect, () => {
          // reveal the precomputed image up to the swept r
          const xr = A.X(Math.max(v.xr[0], Math.min(v.xr[1], S.reveal)));
          if (xr > rect.x) L.clip(ctx, { x: rect.x, y: rect.y, w: xr - rect.x, h: rect.h }, () => {
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(v.cv, A.X(v.xr[0]), A.Y(v.img[1]), A.X(v.xr[1]) - A.X(v.xr[0]), A.Y(v.img[0]) - A.Y(v.img[1]));
          });
          // zoom box inside the full view
          if (v.key === 'full') { ctx.save(); ctx.strokeStyle = OI.blue; ctx.lineWidth = 1.6;
            ctx.strokeRect(A.X(ZMIN), A.Y(ZOOM.img[1]), A.X(ZMAX) - A.X(ZMIN), A.Y(ZOOM.img[0]) - A.Y(ZOOM.img[1])); ctx.restore(); }
          // doubling markers
          const yTop = v.key === 'full' ? A.Y(1.06) : A.Y(1.18);
          MARK[v.key].forEach(([rv, lab, ly, al]) => {
            if (S.reveal < rv) return;
            L.line(ctx, [[A.X(rv), A.Y(v.yr[0])], [A.X(rv), yTop]], LC, 1.8, [6, 4]);
            if (lab) L.text(ctx, lab, al === 'right' ? A.X(rv) - 5 : A.X(rv) + 5, A.Y(ly), { size: fs, color: LC, align: al, bg: L.BG });
          });
          // r3 and r4 crowd in the full view: one shared label left of r3
          if (v.key === 'full' && S.reveal >= r3) L.text(ctx, S.reveal >= r4 ? 'r₃ r₄' : 'r₃', A.X(r3) - 5, A.Y(0.20), { size: fs, color: LC, align: 'right', bg: L.BG });
          if (S.reveal >= RINF) {
            L.line(ctx, [[A.X(RINF), A.Y(v.yr[0])], [A.X(RINF), A.Y(v.yr[1])]], OI.purple, 2.2);
            if (v.key === 'full') L.text(ctx, 'r∞', A.X(RINF) + 5, A.Y(0.10), { size: fs, color: OI.purple, bg: L.BG, bold: true });
          }
          // gap brackets
          BRK[v.key].forEach(([i, y, ly, al]) => {
            if (S.reveal < SPL[i + 1]) return;
            const a = A.X(SPL[i]), b = A.X(SPL[i + 1]), yy = A.Y(y), h = sm ? 6 : 9;
            L.line(ctx, [[a, yy + h], [a, yy], [b, yy], [b, yy + h]], GC[i], 2.4);
            if (ly !== null) {
              const lx = al === 'center' ? (a + b) / 2 : b;
              L.text(ctx, gapLab(i), lx, A.Y(ly) - 3, { size: sm ? 12 : 14, color: GC[i], align: al, bold: true });
            }
          });
          // cursor and the current slice
          if (S.cursor >= v.xr[0] && S.cursor <= v.xr[1]) {
            const cx = A.X(S.cursor);
            L.line(ctx, [[cx, rect.y], [cx, rect.y + rect.h]], OI.sky, 2.4);
            S.xs.forEach((x) => L.dot(ctx, cx, A.Y(x), sm ? 2.6 : 3.4, OI.vermilion));
          }
        });
        if (S.reveal >= RINF) L.text(ctx, 'solid line: r∞ ≈ 3.5699457, onset of chaos', rect.x + rect.w, rect.y - 10,
          { size: 13, color: OI.purple, align: 'right' });
        return A;
      }

      function drawTable() {
        const x0 = SMALL.x, y0 = 340;
        L.text(ctx, 'Gaps between doublings and their ratios', x0, y0, { size: 15, bold: true });
        L.text(ctx, 'gap', x0, y0 + 24, { size: 13, color: '#555' });
        L.text(ctx, 'previous gap / this gap', x0 + 196, y0 + 24, { size: 13, color: '#555' });
        for (let i = 0; i < 4; i++) {
          if (S.reveal < SPL[i + 1]) continue;
          const y = y0 + 48 + i * 22;
          L.text(ctx, gapLab(i), x0, y, { size: 14, mono: true, color: GC[i], bold: true });
          if (i > 0) L.text(ctx, `${g6(GAPS[i - 1])}/${g6(GAPS[i])} = ${RATIOS[i - 1].toFixed(3)}`, x0 + 196, y, { size: 14, mono: true });
        }
        if (S.reveal >= RINF) L.text(ctx, `limit   δ = ${L.DELTA.toFixed(9)}…`, x0 + 196, y0 + 48 + 4 * 22, { size: 14, mono: true, bold: true, color: OI.purple });
        if (S.reveal >= r5) L.text(ctx, '(uses r₅ ≈ 3.568759)', x0, y0 + 48 + 4 * 22, { size: 12, color: '#555' });

        // number line: the ratios closing on delta
        const ax = { x: x0 + 10, w: SMALL.w - 30 }, ya = 560, lo = 4.64, hi = 4.76;
        const X = (v) => ax.x + (v - lo) / (hi - lo) * ax.w;
        L.text(ctx, 'ratios closing on δ', x0, 505, { size: 14, bold: true });
        L.line(ctx, [[ax.x, ya], [ax.x + ax.w, ya]], L.INK, 1.5);
        [4.65, 4.70, 4.75].forEach((t) => { L.line(ctx, [[X(t), ya], [X(t), ya + 5]], L.INK, 1.2);
          L.text(ctx, t.toFixed(2), X(t), ya + 20, { size: 13, align: 'center' }); });
        if (S.reveal >= RINF) {
          L.line(ctx, [[X(L.DELTA), ya + 4], [X(L.DELTA), ya - 40]], OI.purple, 2);
          L.text(ctx, 'δ = ' + L.DELTA.toFixed(9), X(L.DELTA) + 6, ya - 30, { size: 13, color: OI.purple, bold: true });
        }
        const shown = RATIOS.filter((_, i) => S.reveal >= SPL[i + 2]);
        if (shown.length > 1) L.line(ctx, shown.map((q) => [X(q), ya]), OI.grey, 1, [3, 3]);
        shown.forEach((q, i) => {
          L.dot(ctx, X(q), ya, 5, GC[i + 1]);
          const below = i === 1;
          L.text(ctx, q.toFixed(3), X(q), below ? ya + 36 : ya - 10, { size: 13, align: 'center', color: GC[i + 1], bold: true });
        });
      }

      function draw() {
        C.clear();
        const [vb, vs] = S.zoomBig ? [ZOOM, FULL] : [FULL, ZOOM];
        const Ab = drawView(vb, BIG, true);
        drawView(vs, SMALL, false);
        if (!S.zoomBig) {          // connectors from the zoom box to the inset
          ctx.save(); ctx.globalAlpha = 0.5;
          L.line(ctx, [[Ab.X(ZMAX), Ab.Y(ZOOM.img[1])], [SMALL.x, SMALL.y]], OI.blue, 1.2);
          L.line(ctx, [[Ab.X(ZMAX), Ab.Y(ZOOM.img[0])], [SMALL.x, SMALL.y + SMALL.h]], OI.blue, 1.2);
          ctx.restore();
        }
        drawTable();
      }

      function caption(r) {
        if (!player.on && r >= RMAX - 1e-9) return 'δ measures how fast the doublings crowd: each gap ≈ 1/4.669 of the one before';
        if (r < r1) return 'Each slice: iterate from x = ½, drop 2,000 steps, plot the next 400 values of x';
        if (r < r2) return 'r₁ = 3: the fixed point splits into a two-cycle (the first period doubling)';
        if (r < r3) return `r₂ ≈ 3.449490: period 4.  First gap r₂ − r₁ = ${g6(GAPS[0])}`;
        if (r < r4) return `r₃ ≈ 3.544090: period 8.  Gap ${g6(GAPS[1])}; ratio ${g6(GAPS[0])} / ${g6(GAPS[1])} = ${RATIOS[0].toFixed(3)}`;
        if (r < RINF) return `r₄ ≈ 3.564407: period 16, then 32, 64 …  Ratios ${RATIOS[1].toFixed(3)}, then ${RATIOS[2].toFixed(3)} (r₅ ≈ 3.568759)`;
        if (r >= 1 + Math.sqrt(8) && r < 3.8415) return 'Past r∞ ≈ 3.5699457: chaos, but here a periodic window (period 3 opens at 1 + √8 ≈ 3.828)';
        return 'Past r∞ ≈ 3.5699457: chaos, with periodic windows (period 3 near r = 3.83)';
      }
      function info() {
        const r = S.cursor, xs = S.xs;
        const vals = xs.length <= 8 ? xs.map((x) => x.toFixed(4)).join('  ') : `${xs.length} values, spread ${xs[0].toFixed(3)} … ${xs[xs.length - 1].toFixed(3)}`;
        ro.set([
          `r        = ${r.toFixed(6)}`,
          `period   = ${periodText(r)}`,
          `numeric  = ${S.np ? 'p = ' + S.np : 'no p ≤ 64'}   (smallest p with |fᵖ(x) − x| < 10⁻⁹ after 10⁵ steps${S.np ? '' : '; not settled or chaotic'})`,
          `slice    = ${xs.length} distinct x (400 values after 2,000 steps, to 4 dp)`,
          `x values = ${vals}`,
        ]);
        cap.set(caption(r));
      }

      setCursor(3.5);
    },
  };
})();
