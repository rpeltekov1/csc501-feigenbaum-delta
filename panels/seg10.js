/* Slide 10: float64 against 60-digit arithmetic, digits per level, and the cancellation inset. */
(function () {
  PANELS['10'] = {
    seg: 'seg-10-precision', title: 'Experiment 3: 64-bit floats stall at 7 digits',
    mount(root, L) {
      const MP = L.R.newton_mp, NF = L.R.newton_float;
      const Rs = { 0: '2', 1: '3.2360679774997896964091736687312762354406' };
      MP.forEach(r => { Rs[r.n] = r.R; });
      const peakI = NF.digits.indexOf(Math.max(...NF.digits));
      L.tex(root, String.raw`\delta_n=\dfrac{R_{n-1}-R_{n-2}}{R_n-R_{n-1}}`, 'δn = (R(n−1) − R(n−2)) / (Rn − R(n−1))');
      const c = L.canvas(root, 1240, 520), ctx = c.ctx;
      const ctl = L.controls(root);
      let n = 20;
      const play = L.player((dt) => { acc += dt; if (acc > 0.45) { acc = 0; n++; if (n > 20) { n = 20; draw(); return false; } draw(); } });
      let acc = 0;
      const btn = L.button(ctl, 'Play', () => { if (n >= 20) n = 2; btn.textContent = play.toggle() ? 'Pause' : 'Play'; draw(); });
      play.onstop = () => { btn.textContent = 'Play'; };
      L.button(ctl, 'Step', () => { n = n >= 20 ? 2 : n + 1; draw(); });
      const sl = L.slider(ctl, { label: 'level n', min: 2, max: 20, step: 1, value: n, fmt: v => 'n = ' + v, oninput: v => { n = v; draw(); } });
      const ro = L.readout(root), cap = L.caption(root);
      // exact decimal difference of two digit strings (same integer part) via BigInt
      function diff(a, b) {           // returns {str, exp10} of b − a
        const fa = a.split('.')[1] || '', fb = b.split('.')[1] || '';
        const k = Math.max(fa.length, fb.length);
        const ia = BigInt(a.split('.')[0] + fa.padEnd(k, '0')), ib = BigInt(b.split('.')[0] + fb.padEnd(k, '0'));
        const d = ib - ia, s = (d < 0n ? -d : d).toString();
        return { mant: (d < 0n ? '-' : '') + s[0] + '.' + s.slice(1, 4), exp: s.length - 1 - k };
      }
      function shared(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; }
      function draw() {
        sl.set(n); c.clear();
        const rect = { x: 70, y: 24, w: 560, h: 430 };
        const ax = L.axes(ctx, rect, [1.5, 20.5], [0, 14.5], { xticks: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20], yticks: [0, 2, 4, 6, 8, 10, 12, 14],
          xlabel: 'level n', ylabel: 'correct digits of δn' });
        const m = MP.filter(r => r.n <= n), f = NF.n.map((k, i) => [k, NF.digits[i]]).filter(p => p[0] <= n);
        L.line(ctx, m.map(r => [ax.X(r.n), ax.Y(r.digits)]), L.OI.blue, 3); m.forEach(r => L.dot(ctx, ax.X(r.n), ax.Y(r.digits), 4.5, L.OI.blue));
        L.line(ctx, f.map(p => [ax.X(p[0]), ax.Y(p[1])]), L.OI.vermilion, 3);
        f.forEach(p => { ctx.fillStyle = L.OI.vermilion; ctx.fillRect(ax.X(p[0]) - 5, ax.Y(p[1]) - 5, 10, 10); });
        L.text(ctx, '● 60-digit mpmath', rect.x + 14, rect.y + 24, { color: L.OI.blue, size: 16 });
        L.text(ctx, '■ float64 (53-bit), same code', rect.x + 14, rect.y + 46, { color: L.OI.vermilion, size: 16 });
        if (n > NF.n[peakI]) L.text(ctx, `float64 peak: ${NF.digits[peakI].toFixed(2)} digits at n = ${NF.n[peakI]}`,
          ax.X(6.5), ax.Y(9.6), { color: L.OI.vermilion, size: 16, bold: true, align: "center", bg: "#fff" });
        // inset: R(n−1) and R(n) aligned
        const a = Rs[Math.max(1, n - 1)], b = Rs[n];
        const sh = shared(a, b), x0 = 690, cw = 13.2, SHOW = 26;
        L.text(ctx, 'Why: neighbouring Rₙ share their leading digits', x0, 50, { bold: true, size: 18 });
        ctx.fillStyle = 'rgba(240,228,66,0.6)'; ctx.fillRect(x0 + 70 - 2, 84, Math.min(sh, SHOW) * cw + 4, 74);
        L.text(ctx, `R${sub(n - 1)}`, x0, 110, { size: 20, mono: true }); L.text(ctx, a.slice(0, SHOW) + '…', x0 + 70, 110, { size: 22, mono: true });
        L.text(ctx, `R${sub(n)}`, x0, 146, { size: 20, mono: true }); L.text(ctx, b.slice(0, SHOW) + '…', x0 + 70, 146, { size: 22, mono: true });
        const sd = Math.max(0, sh - 1), g = diff(a, b), surv = Math.max(0, 16 - sd);
        L.text(ctx, `↑ ${sd} leading digits shared`, x0 + 70, 186, { size: 17 });
        L.text(ctx, `R${sub(n)} − R${sub(n - 1)} = ${g.mant}×10${sup(g.exp)}`, x0, 236, { size: 18, mono: true });
        L.text(ctx, `float64 keeps ≈ 16 significant digits of each R,`, x0, 270, { size: 17 });
        L.text(ctx, `so the gap keeps only ≈ 16 − ${sd} = ${surv} of them`, x0, 294, { size: 17, bold: true, color: surv <= 4 ? L.OI.vermilion : L.INK });
        L.text(ctx, 'Each δn divides such gaps, and each g(r) chains 2ⁿ', x0, 350, { size: 16, color: L.OI.vermilion });
        L.text(ctx, 'rounded multiplications: float64 cannot resolve deep levels.', x0, 372, { size: 16, color: L.OI.vermilion });
        const fi = NF.n.indexOf(n);
        ro.set(`n = ${n}   60-digit: ${MP.find(r => r.n === n).digits.toFixed(2)} digits   float64: ${fi >= 0 ? NF.digits[fi].toFixed(2) + ' digits' : '— (float64 run stopped at n = 16)'}`);
        cap.set(n <= 10 ? 'Up to n = 10 the two number types agree level for level'
          : n <= 12 ? `float64 peaks at ${NF.digits[peakI].toFixed(2)} digits at n = 11, then falls: 5.98 at n = 12`
          : 'float64 falls to 3.65 at n = 15 and 3.22 at n = 16; 60-digit keeps rising to 13.02 at n = 20');
      }
      const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
      function sub(k) { return String(k).split('').map(d => SUB[+d]).join(''); }
      function sup(k) { return String(k).split('').map(d => SUP[d]).join(''); }
      draw();
    },
  };
})();
