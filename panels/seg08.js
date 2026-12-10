/* Slide 8: the race, digits of δ against seconds on a log-time axis (results.json). */
(function () {
  PANELS['08'] = {
    seg: 'seg-08-race', title: 'Experiment 1: the race, digits against seconds (log time)',
    mount(root, L) {
      const NM = L.R.newton_mp.map(r => ({ n: r.n, t: r.t_cum, d: r.digits, a: r.aitken_digits }));
      const BF = L.R.brute.map(b => ({ T: b.T, t: b.t, d: b.best_digits }));
      const TARGET = 3.17, tB = BF[3].t;
      const nHit = NM.find(p => p.d > TARGET);                 // n = 6, 3.61 digits at 0.0074 s
      L.tex(root, String.raw`\text{digits}=-\log_{10}\lvert\delta_n-\delta\rvert,\qquad \delta=4.669201609\ldots\ \text{(Briggs 1991)}`,
        'digits = −log10 |δn − δ|, δ = 4.669201609… (Briggs 1991)');
      const c = L.canvas(root, 1240, 560), ctx = c.ctx;
      const ctl = L.controls(root);
      let lt = 2;                                              // log10 of the time cursor (opens on the finished race)
      const play = L.player((dt) => { lt += dt * 0.55; if (lt >= 2) { lt = 2; draw(); return false; } draw(); });
      const btn = L.button(ctl, 'Play', () => { if (lt >= 2) lt = -3.5; btn.textContent = play.toggle() ? 'Pause' : 'Play'; });
      play.onstop = () => { btn.textContent = 'Play'; };
      L.button(ctl, 'Step', () => { lt = Math.min(2, lt + 0.5); draw(); });
      L.button(ctl, 'Reset', () => { lt = -3.5; play.pause(); btn.textContent = 'Play'; draw(); });
      const sl = L.slider(ctl, { label: 'time', min: -3.5, max: 2, step: 0.01, value: lt,
        fmt: v => fmtT(Math.pow(10, v)), oninput: v => { lt = v; draw(); } });
      let showA = true;
      L.button(ctl, 'Aitken on/off', () => { showA = !showA; draw(); });
      const ro = L.readout(root), cap = L.caption(root);
      function fmtT(t) { return t < 0.01 ? t.toFixed(4) + ' s' : t < 1 ? t.toFixed(3) + ' s' : t.toFixed(1) + ' s'; }
      function draw() {
        sl.set(lt); const T = Math.pow(10, lt);
        c.clear();
        const rect = { x: 80, y: 30, w: 1120, h: 460 };
        const ax = L.axes(ctx, rect, [1e-4, 100], [-1.6, 16], { logx: true,
          xticks: [1e-4, 1e-3, 1e-2, 0.1, 1, 10, 100], fmtx: v => v >= 1 ? String(v) : String(v),
          yticks: [0, 2, 4, 6, 8, 10, 12, 14, 16], xlabel: 'elapsed time (seconds, log scale)', ylabel: 'correct digits of δ' });
        L.clip(ctx, rect, () => {
          L.line(ctx, [[ax.X(1e-4), ax.Y(TARGET)], [ax.X(100), ax.Y(TARGET)]], '#777', 2, [8, 6]);
          const nv = NM.filter(p => p.t <= T), bv = BF.filter(p => p.t <= T);
          if (showA) L.line(ctx, nv.filter(p => p.a).map(p => [ax.X(p.t), ax.Y(p.a)]), L.OI.green, 2, [6, 5]);
          L.line(ctx, nv.map(p => [ax.X(p.t), ax.Y(p.d)]), L.OI.blue, 3);
          nv.forEach(p => L.dot(ctx, ax.X(p.t), ax.Y(p.d), 4.5, L.OI.blue));
          L.line(ctx, bv.map(p => [ax.X(p.t), ax.Y(p.d)]), L.OI.vermilion, 3);
          bv.forEach(p => { ctx.fillStyle = L.OI.vermilion; ctx.fillRect(ax.X(p.t) - 6, ax.Y(p.d) - 6, 12, 12);
            L.text(ctx, 'T = 10' + ['³', '⁴', '⁵', '⁶'][Math.log10(p.T) - 3], ax.X(p.t) + 8, ax.Y(p.d) + 22, { color: L.OI.vermilion, size: 14 }); });
          L.line(ctx, [[ax.X(T), rect.y], [ax.X(T), rect.y + rect.h]], '#999', 1.5, [3, 4]);
        });
        L.text(ctx, 'brute force’s best: 3.17 digits', ax.X(1.2e-4), ax.Y(TARGET) - 8, { color: '#555', size: 15 });
        if (T >= nHit.t) { ctx.save(); ctx.strokeStyle = L.OI.blue; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ax.X(nHit.t), ax.Y(nHit.d), 12, 0, 7); ctx.stroke(); ctx.restore();
          L.text(ctx, `Newton n = 6: ${nHit.d.toFixed(2)} digits at ${nHit.t.toFixed(4)} s`, ax.X(nHit.t) - 20, ax.Y(nHit.d) - 24, { color: L.OI.blue, size: 16, align: 'right', bg: '#fff' }); }
        if (T >= tB) {
          ctx.save(); ctx.strokeStyle = L.OI.vermilion; ctx.lineWidth = 3; ctx.strokeRect(ax.X(tB) - 13, ax.Y(BF[3].d) - 13, 26, 26); ctx.restore();
          const y = ax.Y(-0.8);
          L.line(ctx, [[ax.X(nHit.t), y], [ax.X(tB), y]], L.INK, 2.5);
          L.text(ctx, '◀', ax.X(nHit.t) - 4, y + 6, { size: 18 }); L.text(ctx, '▶', ax.X(tB) - 12, y + 6, { size: 18 });
          L.text(ctx, `≈ ${Math.round(tB / nHit.t / 100) * 100 === 1400 ? '1,400' : Math.round(tB / nHit.t).toLocaleString('en-US')}× sooner to the same 3.17 digits (10.3 s ÷ 0.0074 s)`,
            (ax.X(nHit.t) + ax.X(tB)) / 2, y - 10, { bold: true, size: 17, align: 'center', bg: '#fff' });
        }
        const nl = NM.filter(p => p.t <= T).pop(), bl = BF.filter(p => p.t <= T).pop();
        ro.set([`elapsed time t = ${fmtT(T)}`,
          `NEWTON (60-digit):  ${nl ? `level n = ${nl.n}, ${nl.d.toFixed(2)} digits` + (nl.a ? `, Aitken ${nl.a.toFixed(2)}` : '') : 'not yet'}`,
          `BRUTE FORCE:        ${bl ? `T = ${bl.T.toLocaleString('en-US')}, ${bl.d.toFixed(2)} digits` : 'not yet (T = 10³ finishes at 0.016 s)'}`]);
        cap.set(T < nHit.t ? 'Newton: each level doubles the time and adds ≈ 0.67 digits — a straight line in log time'
          : T < tB ? 'Brute force: 10× more transient steps buys under a digit'
          : 'Same 3.17 digits: Newton at 0.0074 s, brute force at 10.3 s — about 1,400× sooner (not final accuracy)');
      }
      draw();
    },
  };
})();
