/* Slide 11: cost-per-digit staircase. Newton ≈ ×2.8 time per digit, brute force > ×10 per digit. */
(function () {
  PANELS['11'] = {
    seg: 'seg-11-cost-per-digit', title: 'Analysis: what one more digit costs',
    mount(root, L) {
      const NM = L.R.newton_mp, BF = L.R.brute;
      // least-squares fit of log10(time) against digits, n ≥ 6
      const pts = NM.filter(r => r.n >= 6).map(r => [r.digits, Math.log10(r.t_cum)]);
      const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const slope = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
      const icpt = my - slope * mx, tN = d => Math.pow(10, icpt + slope * d);
      const theory = Math.pow(2, 1 / Math.log10(L.DELTA));            // 2^(1/0.669) ≈ 2.82
      const bd = BF.map(b => b.best_digits), bt = BF.map(b => b.t);
      const m46 = Math.pow(bt[3] / bt[1], 1 / (bd[3] - bd[1])), m56 = Math.pow(bt[3] / bt[2], 1 / (bd[3] - bd[2]));
      const mB = Math.min(m46, m56);
      L.tex(root, String.raw`t\propto 2^n,\quad D\approx 0.67\,n\ \Rightarrow\ t\propto 2^{D/0.669}\approx 2.8^{D}`, 't ∝ 2^n, D ≈ 0.67n ⇒ t ∝ 2.8^D');
      const c = L.canvas(root, 1240, 540), ctx = c.ctx;
      const ctl = L.controls(root);
      let D = 13.5;
      const play = L.player(dt => { D += dt * 1.2; if (D >= 13.5) { D = 13.5; draw(); return false; } draw(); });
      const btn = L.button(ctl, 'Play', () => { if (D >= 13.5) D = 1; btn.textContent = play.toggle() ? 'Pause' : 'Play'; });
      play.onstop = () => { btn.textContent = 'Play'; };
      L.button(ctl, 'Step', () => { D = D >= 13.5 ? 1 : Math.min(13.5, Math.floor(D) + 1); draw(); });
      const sl = L.slider(ctl, { label: 'digits D', min: 1, max: 13.5, step: 0.05, value: D, fmt: v => v.toFixed(2), oninput: v => { D = v; draw(); } });
      const ro = L.readout(root), cap = L.caption(root);
      function draw() {
        sl.set(D); c.clear();
        const rect = { x: 90, y: 24, w: 1100, h: 440 };
        const ax = L.axes(ctx, rect, [0.8, 14], [1e-4, 1e5], { logy: true, xticks: [2, 4, 6, 8, 10, 12, 14],
          yticks: [1e-4, 1e-2, 1, 100, 1e4], fmty: v => v >= 1 ? v.toLocaleString('en-US') + ' s' : v + ' s',
          xlabel: 'correct digits of δ (D)', ylabel: 'time to get them (log scale)', ylabelOffset: 70 });
        L.clip(ctx, rect, () => {
          // Newton staircase on the fitted line, from D = 3
          const sN = []; for (let d = 3; d <= Math.min(13, D); d++) { sN.push([ax.X(d), ax.Y(tN(d))]); sN.push([ax.X(d + 1), ax.Y(tN(d))]); }
          L.line(ctx, sN, L.OI.blue, 3);
          for (let d = 4; d <= Math.min(13, D); d += 3) L.text(ctx, '×' + theory.toFixed(1), ax.X(d) - 30, ax.Y(tN(d)) - 14, { color: L.OI.blue, size: 15, bold: true });
          NM.forEach(r => L.dot(ctx, ax.X(r.digits), ax.Y(r.t_cum), 5, L.OI.blue));
          // brute: measured, then dashed extrapolated steps at ×mB per digit
          L.line(ctx, BF.slice(1).filter(b => b.best_digits <= D).map(b => [ax.X(b.best_digits), ax.Y(b.t)]), L.OI.vermilion, 3);
          BF.forEach(b => { ctx.fillStyle = L.OI.vermilion; ctx.fillRect(ax.X(b.best_digits) - 6, ax.Y(b.t) - 6, 12, 12); });
          const sB = []; let d0 = bd[3], t0 = bt[3];
          for (let d = 4; d <= Math.min(8, D + 1e-9); d++) { const t1 = bt[3] * Math.pow(mB, d - bd[3]); sB.push([ax.X(d0), ax.Y(t0)], [ax.X(d), ax.Y(t0)], [ax.X(d), ax.Y(t1)]); d0 = d; t0 = t1; }
          L.line(ctx, sB, L.OI.vermilion, 3, [8, 6]);
          L.line(ctx, [[ax.X(D), rect.y], [ax.X(D), rect.y + rect.h]], '#999', 1.5, [3, 4]);
        });
        if (D >= 5) L.text(ctx, `×${mB.toFixed(0)} per digit (extrapolated, dashed)`, ax.X(6.2), ax.Y(3e3), { color: L.OI.vermilion, size: 16, bg: '#fff' });
        L.text(ctx, '● Newton, measured (n = 2…20)', rect.x + 14, rect.y + 24, { color: L.OI.blue, size: 16 });
        L.text(ctx, '■ brute force, measured (T = 10³…10⁶)', rect.x + 14, rect.y + 46, { color: L.OI.vermilion, size: 16 });
        const tb = D > bd[3] ? bt[3] * Math.pow(mB, D - bd[3]) : null;
        ro.set([`digits D = ${D.toFixed(2)}`, `Newton time ≈ ${tN(D).toPrecision(3)} s`,
          `brute-force time ${tb ? (tb < 1e5 ? '≈ ' + tb.toPrecision(3) + ' s (extrapolated)' : '> 10⁵ s (extrapolated)') : '≤ 10.3 s (measured)'}`,
          `Newton ×/digit ≈ ${theory.toFixed(1)} = 2^(1/0.669)   (least-squares fit, n ≥ 6: ${Math.pow(10, slope).toFixed(2)})`,
          `brute  ×/digit = ${m46.toFixed(0)} (T 10⁴→10⁶) to ${m56.toFixed(0)} (10⁵→10⁶), measured`]);
        cap.set(D < 4 ? 'Brute force: 10× more steps buys under a digit, so each digit costs more than 10× more time'
          : D < 9 ? 'Newton: time ×2 per level, digits +0.67 per level ⇒ ≈ ×2.8 per digit'
          : 'Both are exponential in the digits wanted: the base is what differs (2.8 vs > 10)');
      }
      draw();
    },
  };
})();
