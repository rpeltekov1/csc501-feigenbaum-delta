/* Slide 2 panel: the logistic hump, the diagonal, and cobwebs (port of seg02_hump_cobweb.py). */
(function () {
  PANELS['02'] = {
    seg: 'seg-02-hump-cobweb',
    title: 'The logistic map: next x against this x',
    mount(root, L) {
      const OI = L.OI, f = L.f;
      const NMAX = 40;                         // cobweb steps kept for the normal view
      const R_ESC = 5, X0_ESC = 0.3, N_ESC = 6;
      const R2 = 1 + Math.sqrt(6);             // r2 = 1 + sqrt(6) ~ 3.449490: the two-cycle turns unstable

      const S = { r: 2.8, x0: 0.1, k: 0, escape: false, mode: null, acc: 0 };
      let xs = [];

      const cvs = L.canvas(root, 1240, 560);
      const ctx = cvs.ctx;
      const ctl = L.controls(root);
      const rS = L.slider(ctl, { label: 'r', min: 0, max: 4, step: 0.001, value: S.r, fmt: (v) => v.toFixed(3),
        oninput: (v) => { stop(); S.escape = false; S.r = v; recompute(); draw(); } });
      const xS = L.slider(ctl, { label: 'start x₀', min: 0.01, max: 0.99, step: 0.01, value: S.x0, fmt: (v) => v.toFixed(2),
        oninput: (v) => { stop(); S.escape = false; S.x0 = v; S.r = +rS.value; recompute(); draw(); } });
      const playB = L.button(ctl, 'Play', () => {
        if (player.on) { const sw = S.mode === 'sweep'; stop(); S.resume = sw; return; }
        if (S.escape) { S.escape = false; S.r = +rS.value; }
        if (!S.resume || S.r >= 3.999) S.r = 0;   // Play sweeps 0 -> 4; after a Pause it resumes
        S.k = NMAX; S.mode = 'sweep'; recompute(); playB.textContent = 'Pause'; player.play();
      });
      L.button(ctl, 'Step', () => {
        stop();
        const kmax = S.escape ? N_ESC : NMAX;
        if (S.k < kmax) S.k++;
        draw();
      });
      L.button(ctl, 'Reset', () => {
        stop(); S.escape = false; S.r = 2.8; S.x0 = 0.1; S.k = 0;
        rS.set(S.r); xS.set(S.x0); recompute(); draw();
      });
      L.button(ctl, 'r = 5 escape', () => {
        stop(); S.escape = true; S.k = 0; S.acc = 0; recompute();
        S.mode = 'escape'; playB.textContent = 'Pause'; draw(); player.play();
      });

      const row = L.el('div', 'row', root);
      const left = L.el('div', '', row);
      L.tex(left, String.raw`x_{k+1} = r\,x_k\,(1-x_k),\qquad x^* = 1-\frac{1}{r},\qquad f'(x^*) = 2-r`,
        'x_{k+1} = r·x_k·(1 − x_k),   x* = 1 − 1/r,   f′(x*) = 2 − r');
      const cap = L.caption(left);
      const ro = L.readout(row);

      const player = L.player((dt) => {
        if (S.mode === 'sweep') {
          S.r = Math.min(4, S.r + 0.4 * dt);   // 0 -> 4 in about 10 s
          rS.set(S.r); recompute(); draw();
          if (S.r >= 4) return false;
        } else if (S.mode === 'escape') {
          S.acc += dt;
          if (S.acc >= 0.7) { S.acc = 0; S.k++; draw(); }
          if (S.k >= N_ESC) return false;
        }
        return true;
      });
      player.onstop = () => { S.mode = null; S.resume = false; playB.textContent = 'Play'; };
      function stop() { player.pause(); S.mode = null; S.resume = false; playB.textContent = 'Play'; }

      function curR() { return S.escape ? R_ESC : S.r; }
      function recompute() {
        const r = curR(), n = S.escape ? N_ESC : NMAX;
        xs = [S.escape ? X0_ESC : S.x0];
        for (let i = 0; i < n; i++) xs.push(f(r, xs[i]));
      }
      function twoCycle(r) {                    // period-2 points, real for r > 3
        if (r <= 3) return null;
        const sq = Math.sqrt((r + 1) * (r - 3));
        return [(r + 1 - sq) / (2 * r), (r + 1 + sq) / (2 * r)];
      }
      const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
      const fmtx = (v) => {
        if (Math.abs(v) < 1e3) return v.toFixed(5).replace(/-/g, '−');
        const [m, e] = v.toExponential(3).split('e');
        return (m + '×10' + String(+e).split('').map((ch) => SUP[ch]).join('')).replace(/-/g, '−');
      };
      const sl = (v) => Math.sign(v) * Math.log10(1 + Math.abs(v));   // symlog for the escape run

      function draw() {
        const r = curR(), k = S.k;
        cvs.clear();
        // ---- left: the hump
        const esc = S.escape;
        const lo = esc ? -0.75 : 0, hi = esc ? 1.45 : 1, ylo = lo, yhi = esc ? 1.45 : 1.08;
        const rect = { x: 84, y: 34, w: 480, h: 470 };
        const ticks = esc ? [-0.5, 0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
        const A = L.axes(ctx, rect, [lo, hi], [ylo, yhi], { xlabel: 'this x  (xₖ)', ylabel: 'next x  (xₖ₊₁)',
          xticks: ticks, yticks: ticks, fmtx: (v) => String(v).replace('-', '−'), fmty: (v) => String(v).replace('-', '−') });
        L.clip(ctx, rect, () => {
          // 0-to-1 box
          ctx.save(); ctx.strokeStyle = OI.grey; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
          ctx.strokeRect(A.X(0), A.Y(1), A.X(1) - A.X(0), A.Y(0) - A.Y(1)); ctx.restore();
          if (esc) L.text(ctx, '0-to-1 box', A.X(0) - 4, A.Y(1) - 4, { align: 'right', color: '#555' });
          // diagonal
          L.line(ctx, [[A.X(lo), A.Y(lo)], [A.X(hi), A.Y(hi)]], L.INK, 1.6, [7, 5]);
          L.text(ctx, 'next x = x', A.X(lo + 0.9 * (hi - lo)) - 8, A.Y(lo + 0.9 * (hi - lo)) - 6, { align: 'right' });
          // hump
          const pts = [];
          for (let i = 0; i <= 300; i++) { const x = lo + (hi - lo) * i / 300; pts.push([A.X(x), A.Y(f(r, x))]); }
          L.line(ctx, pts, OI.blue, 3.4);
          // peak
          L.line(ctx, [[A.X(0.5), A.Y(0)], [A.X(0.5), A.Y(r / 4)]], OI.sky, 1.6, [2, 4]);
          L.dot(ctx, A.X(0.5), A.Y(r / 4), 7, OI.sky);
          L.text(ctx, `peak (½, r/4) = ${(r / 4).toFixed(3)}`, A.X(0.5), A.Y(r / 4) - 12,
            { align: 'center', color: '#1F5F8A', bg: 'rgba(253,253,251,0.85)' });
          // two-cycle square
          const cyc = esc ? null : twoCycle(r);
          if (cyc) {
            const [a, b] = cyc;
            L.line(ctx, [[A.X(a), A.Y(a)], [A.X(a), A.Y(b)], [A.X(b), A.Y(b)], [A.X(b), A.Y(a)], [A.X(a), A.Y(a)]],
              OI.purple, 3, r > R2 ? [6, 4] : null);
          }
          // cobweb
          if (k > 0) {
            const w = [[A.X(xs[0]), A.Y(0)]];
            for (let i = 0; i < k; i++) { w.push([A.X(xs[i]), A.Y(xs[i + 1])]); w.push([A.X(xs[i + 1]), A.Y(xs[i + 1])]); }
            ctx.save(); ctx.globalAlpha = 0.9; L.line(ctx, w, OI.vermilion, 1.8); ctx.restore();
          }
          // fixed point
          if (r > 1) {
            const xf = 1 - 1 / r, st = Math.abs(2 - r) < 1;
            ctx.save(); ctx.translate(A.X(xf), A.Y(xf)); ctx.rotate(Math.PI / 4);
            ctx.fillStyle = st ? OI.green : OI.vermilion; ctx.strokeStyle = L.INK; ctx.lineWidth = 1.2;
            ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore();
            L.text(ctx, 'x* ' + (st ? 'stable' : 'unstable'), A.X(xf) + 12, A.Y(xf) + 22,
              { color: st ? '#006B4F' : '#A04000', bold: true, bg: 'rgba(253,253,251,0.85)' });
          }
          // start / current point
          if (k === 0) L.dot(ctx, A.X(xs[0]), A.Y(0), 6, OI.vermilion);
          else if (Math.abs(xs[k]) < 1e6) L.dot(ctx, A.X(xs[k]), A.Y(xs[k]), 6, OI.vermilion);
        });

        // ---- right: x_n against n
        const R2r = { x: 700, y: 34, w: 510, h: 470 };
        const nmax = esc ? N_ESC : NMAX;
        const nt = esc ? [0, 1, 2, 3, 4, 5, 6] : [0, 10, 20, 30, 40];
        let B;
        if (esc) {
          const yv = [1, 0, -1, -1e2, -1e4, -1e6, -1e8], lab = ['1', '0', '−1', '−10²', '−10⁴', '−10⁶', '−10⁸'];
          B = L.axes(ctx, R2r, [-0.3, nmax + 0.3], [sl(-3e8), sl(3)], { xlabel: 'n (step)', ylabel: 'xₙ  (symlog scale)',
            xticks: nt, yticks: yv.map(sl), fmty: (v) => lab[yv.map(sl).indexOf(v)], ylabelOffset: 58 });
        } else {
          B = L.axes(ctx, R2r, [-0.5, nmax + 0.5], [0, 1], { xlabel: 'n (step)', ylabel: 'xₙ',
            xticks: nt, yticks: [0, 0.25, 0.5, 0.75, 1] });
        }
        const Yv = (v) => B.Y(esc ? sl(v) : v);
        L.text(ctx, esc ? `xₙ against n from x₀ = ${X0_ESC}, r = 5` : 'xₙ against n   (green dashed: x*, purple: two-cycle)',
          R2r.x, R2r.y - 10, { size: 15, bold: true });
        L.clip(ctx, R2r, () => {
          if (!esc && r > 1) L.line(ctx, [[R2r.x, Yv(1 - 1 / r)], [R2r.x + R2r.w, Yv(1 - 1 / r)]], OI.green, 1.4, [6, 4]);
          const cyc = esc ? null : twoCycle(r);
          if (cyc) cyc.forEach((c) => L.line(ctx, [[R2r.x, Yv(c)], [R2r.x + R2r.w, Yv(c)]], OI.purple, 1.4, [6, 4]));
          const pts = [];
          for (let i = 0; i <= k; i++) pts.push([B.X(i), Yv(xs[i])]);
          L.line(ctx, pts, OI.vermilion, 1.6);
          pts.forEach((p) => L.dot(ctx, p[0], p[1], 3.5, OI.vermilion));
          if (esc && k >= 3) L.text(ctx, `x${'₀₁₂₃₄₅₆'[k]} = ${fmtx(xs[k])}  → −∞`, R2r.x + R2r.w - 10, R2r.y + 26,
            { align: 'right', color: OI.vermilion, bold: true, bg: '#FFFFFF' });
        });

        // ---- readout
        const lines = [`r               = ${r.toFixed(3)}`, `peak r/4        = ${(r / 4).toFixed(3)}`];
        if (r > 1) {
          const s = 2 - r;
          lines.push(`x* = 1 − 1/r    = ${(1 - 1 / r).toFixed(5)}`);
          lines.push(`f′(x*) = 2 − r  = ${s.toFixed(3).replace('-', '−')}`);
          lines.push('  |2 − r| ' + (Math.abs(s) < 1 ? '< 1 → stable' : '> 1 → unstable'));
        } else {
          lines.push('x* = 1 − 1/r    =   —  (r ≤ 1)');
          lines.push(`f′(0) = r       = ${r.toFixed(3)}`);
          lines.push('  only fixed point 0, stable');
        }
        lines.push(`n               = ${k}`);
        lines.push(`xₙ              = ${fmtx(xs[k])}`);
        const cyc = esc ? null : twoCycle(r);
        if (cyc) lines.push(`2-cycle: ${cyc[0].toFixed(5)} ↔ ${cyc[1].toFixed(5)}` + (r > R2 ? '  (unstable past r₂ ≈ 3.449490)' : ''));
        else lines.push(' ');
        ro.set(lines);

        // ---- caption
        let c;
        if (esc) c = k === 0 ? 'r = 5: the peak 5/4 > 1 pokes out of the 0-to-1 box'
          : 'r = 5: from x₀ = 0.3 the orbit overshoots 1, leaves the box, and xₙ runs off to −∞';
        else if (r <= 1) c = 'r ≤ 1: the arch stays under the diagonal next x = x, so orbits die out to 0';
        else if (r < 3) c = k > 0 ? `r = ${r.toFixed(3)}: |2 − r| < 1, so the cobweb spirals in to x* = ${(1 - 1 / r).toFixed(5)}`
          : 'The arch grows with r: peak height r/4 at x = ½; it meets the diagonal at x* = 1 − 1/r';
        else if (r <= R2) c = `Past r = 3, |2 − r| > 1: x* repels and the orbit locks into a two-cycle ${cyc[0].toFixed(4)} ↔ ${cyc[1].toFixed(4)}; the period has doubled`;
        else if (r < 3.9999) c = 'Past r₂ ≈ 3.449490 the two-cycle splits again (period 4, 8, …), on the way to chaos near r∞ ≈ 3.5699457';
        else c = 'At r = 4 the peak reaches 1, the top of the 0-to-1 box: every orbit stays inside';
        cap.set(c);
      }

      recompute(); draw();
    },
  };
})();
