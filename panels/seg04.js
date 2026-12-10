/* Slide 4 panel: two ways to locate the doublings, splits r_n versus superstable points R_n.
   Top: cobweb at r = R1 = 1 + sqrt5 (1/2 -> r/4 -> 1/2, miss g1 = 0) beside a cobweb just below
   the split r1 = 3 (orbit bounces and shrinks slowly). Bottom: sweep r through
   g1(r) = r^2(4 - r)/16 - 1/2 with its roots R0 = 2 and R1, and the ordering
   R0 < r1 < R1 < r2 < R2 on an r axis. Port of seg04_two_sequences.py. */
(function () {
  PANELS['04'] = {
    seg: 'seg-04-two-sequences',
    title: 'Two sequences: splits rₙ versus superstable points Rₙ',
    mount(root, L) {
      const OI = L.OI, f = L.f;
      const g1 = (r) => r * r * (4 - r) / 16 - 0.5;          // closed form of f(f(1/2)) - 1/2
      const g1iter = (r) => f(r, f(r, 0.5)) - 0.5;           // by iterating the map twice

      // ---------- numbers ----------
      const R0 = 2, R1 = 1 + Math.sqrt(5);                   // roots of g1
      const nm = (L.R && L.R.newton_mp) || [];
      const e2 = nm.find((e) => e.n === 2);
      const R2 = e2 ? parseFloat(e2.R) : 3.4985616993;        // results.json, n = 2
      const DELTA2 = e2 ? parseFloat(e2.delta) : 4.7089430135; // (R1 - R0)/(R2 - R1)
      const r1 = 3;                                           // slope 2 - r reaches -1
      const r2 = 1 + Math.sqrt(6);                            // 3.449490: two-cycle loses stability
      const r3 = 3.544090, rinf = 3.5699457;
      const RATIO_r = (r2 - r1) / (r3 - r2);                  // 4.751

      // left orbit, float64 exactly as computed
      const xL1 = f(R1, 0.5), xL2 = f(R1, xL1), MISS = xL2 - 0.5;
      const Lpts = [[0.5, 0], [0.5, xL1], [xL1, xL1], [xL1, xL2], [xL2, xL2]];

      // right orbit: precomputed for the chosen r
      let rR = 2.99, orb = null, xstar = 0, settle = 0, NMAX = 0;
      function computeOrbit() {
        xstar = 1 - 1 / rR;
        const cap = 30000, tmp = [0.5];
        let x = 0.5; settle = -1;
        for (let n = 1; n <= cap; n++) {
          x = f(rR, x); tmp.push(x);
          if (settle < 0 && Math.abs(x - xstar) < 1e-7) settle = n;
          if (settle >= 0 && n >= settle + 20) break;
        }
        orb = Float64Array.from(tmp); NMAX = orb.length - 1;
      }
      computeOrbit();

      // ---------- state ----------
      let legPos = 0;       // left cobweb: 0..4 legs (fractional while animating)
      let stepPos = 0;      // right cobweb: fractional step count
      let tPlay = 0;        // seconds since Play, drives the accelerating step rate
      let rc = R1;          // sweep value for g1
      let mode = 'left';    // which caption applies

      // ---------- DOM ----------
      const A = L.canvas(root, 1240, 545);
      const cA = L.controls(root);
      const playBtn = L.button(cA, 'Play', () => {
        if (!player.on && legPos >= 4 && stepPos >= NMAX) { stepPos = 0; tPlay = 0; }
        player.toggle(); syncBtn();
      });
      L.button(cA, 'Step', () => {
        player.pause(); syncBtn();
        if (legPos < 4) { legPos = Math.min(4, Math.floor(legPos) + 1); mode = 'left'; }
        else { stepPos = Math.min(NMAX, Math.floor(stepPos) + 1); mode = 'right'; }
        drawA(); update();
      });
      L.button(cA, 'Reset', () => { player.pause(); syncBtn(); legPos = 0; stepPos = 0; tPlay = 0; mode = 'left'; drawA(); update(); });
      const sR = L.slider(cA, { label: 'right panel r', min: 2.9, max: 2.999, step: 0.001, value: rR,
        fmt: (v) => v.toFixed(3), oninput: (v) => { rR = v; computeOrbit(); stepPos = Math.min(stepPos, NMAX); tPlay = 0; mode = 'right'; drawA(); update(); } });
      void sR;
      const rowA = L.el('div', 'row', root);
      const roL = L.readout(rowA), roR = L.readout(rowA);
      const cap = L.caption(root);

      const B = L.canvas(root, 1240, 340);
      const cB = L.controls(root);
      const sG = L.slider(cB, { label: 'sweep r', min: 1.5, max: 4, step: 0.0001, value: rc,
        fmt: (v) => v.toFixed(4), oninput: (v) => { sweeper.pause(); rc = v; mode = 'sweep'; drawB(); update(); } });
      L.button(cB, 'Sweep r', () => { if (rc >= 3.999) rc = 1.5; mode = 'sweep'; sweeper.play(); });
      L.button(cB, 'r = R₀', () => { sweeper.pause(); rc = R0; sG.set(rc); mode = 'sweep'; drawB(); update(); });
      L.button(cB, 'r = R₁', () => { sweeper.pause(); rc = R1; sG.set(rc); mode = 'sweep'; drawB(); update(); });
      const roG = L.readout(root);
      L.tex(root,
        'f_r(x) = r\\,x\\,(1-x) \\qquad g_n(r) = f_r^{(2^n)}\\!\\left(\\tfrac12\\right) - \\tfrac12 \\qquad ' +
        'g_1(r) = f_r\\!\\left(f_r\\!\\left(\\tfrac12\\right)\\right) - \\tfrac12 = \\frac{r^2(4-r)}{16} - \\frac12',
        'f_r(x) = r·x·(1 − x)     gₙ(r) = f_r^(2ⁿ)(½) − ½     g₁(r) = f(f(½)) − ½ = r²(4 − r)/16 − ½');
      const note = L.el('p', '', root,
        'Notation: f^(2ⁿ) means applying the map 2ⁿ times (f∘f∘…∘f), not raising f to a power. ' +
        'So g₁ uses f∘f, g₂ uses f∘f∘f∘f.');
      note.style.cssText = 'font:600 18px system-ui,sans-serif;color:' + OI.purple + ';margin:6px 0;';

      // ---------- drawing: top canvas ----------
      const ctx = A.ctx;
      const rectL = { x: 85, y: 52, w: 440, h: 430 }, rectR = { x: 735, y: 52, w: 440, h: 430 };
      const ZLO = 0.45, ZHI = 0.82;
      const N = 300;
      const curveL = [], curveLL = [], curveR = [];
      for (let i = 0; i <= N; i++) { const x = i / N; curveL.push([x, f(R1, x)]); curveLL.push([x, f(R1, f(R1, x))]); }

      function drawA() {
        A.clear();
        // left: full box at r = R1
        L.text(ctx, 'r = R₁ = 1 + √5 ≈ 3.2361  (superstable)', rectL.x + rectL.w / 2, 30, { size: 19, bold: true, align: 'center' });
        const ax = L.axes(ctx, rectL, [0, 1], [0, 1], { xlabel: 'this x', ylabel: 'next x',
          xticks: [0, 0.25, 0.5, 0.75, 1], yticks: [0, 0.25, 0.5, 0.75, 1], ylabelOffset: 52 });
        const P = (p) => [ax.X(p[0]), ax.Y(p[1])];
        L.clip(ctx, rectL, () => {
          L.line(ctx, [P([0, 0]), P([1, 1])], OI.grey, 1.6);
          L.line(ctx, curveLL.map(P), OI.purple, 2, [8, 6]);
          L.line(ctx, curveL.map(P), OI.blue, 3);
          const k = Math.floor(legPos), fr = legPos - k;
          const pts = Lpts.slice(0, k + 1).map(P);
          if (k < 4 && fr > 0) {
            const a = Lpts[k], b = Lpts[k + 1];
            pts.push(P([a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr]));
          }
          L.line(ctx, pts, OI.vermilion, 3.2);
          const last = pts[pts.length - 1];
          L.dot(ctx, last[0], last[1], 6, OI.vermilion);
          if (legPos >= 4) {
            const h = P([0.5, 0.5]);
            ctx.save(); ctx.strokeStyle = L.INK; ctx.lineWidth = 2; ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(h[0], h[1], 7, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
          }
          if (legPos >= 1) L.text(ctx, 'r/4 = ' + xL1.toFixed(3), ax.X(0.5), ax.Y(xL1) - 12, { size: 16, color: OI.vermilion, align: 'center', bold: true, bg: L.BG });
          if (legPos >= 3) L.text(ctx, 'back to ½', ax.X(0.53), ax.Y(0.44), { size: 16, color: OI.vermilion, bold: true, bg: L.BG });
        });
        L.text(ctx, 'f', ax.X(0.95), ax.Y(0.30), { size: 20, color: OI.blue, bold: true, align: 'right' });
        L.text(ctx, 'f∘f', ax.X(0.80), ax.Y(0.12), { size: 18, color: OI.purple, bold: true });
        L.text(ctx, 'next x = this x', ax.X(0.90), ax.Y(0.97), { size: 14, color: '#666', align: 'right', base: 'top' });

        // right: zoomed box just below r1 = 3
        L.text(ctx, 'r = ' + rR.toFixed(3) + ', just below the split r₁ = 3', rectR.x + rectR.w / 2, 30, { size: 19, bold: true, align: 'center' });
        const bx = L.axes(ctx, rectR, [ZLO, ZHI], [ZLO, ZHI], { xlabel: 'this x  (zoomed)', ylabel: 'next x',
          xticks: [0.5, 0.6, 0.7, 0.8], yticks: [0.5, 0.6, 0.7, 0.8], ylabelOffset: 52 });
        const Q = (x, y) => [bx.X(x), bx.Y(y)];
        L.clip(ctx, rectR, () => {
          L.line(ctx, [Q(ZLO, ZLO), Q(ZHI, ZHI)], OI.grey, 1.6);
          L.line(ctx, [Q(xstar, ZLO), Q(xstar, ZHI)], OI.green, 1.4, [3, 4]);
          const cv = [];
          for (let i = 0; i <= 200; i++) { const x = ZLO + (ZHI - ZLO) * i / 200; cv.push(Q(x, f(rR, x))); }
          L.line(ctx, cv, OI.blue, 3);
          const n = Math.min(NMAX, Math.floor(stepPos)), fr = n < NMAX ? stepPos - n : 0;
          // completed steps: (x0,x0) -> (x0,x1) -> (x1,x1) -> ...
          const n0 = Math.max(0, n - 4000);
          const old = [Q(orb[n0], orb[n0])];
          for (let k = n0 + 1; k <= Math.max(n0, n - 1); k++) { old.push(Q(orb[k - 1], orb[k])); old.push(Q(orb[k], orb[k])); }
          if (n >= 2) L.line(ctx, old, OI.sky, 1.1);
          const cur = [];
          if (n >= 1) { cur.push(Q(orb[n - 1], orb[n - 1]), Q(orb[n - 1], orb[n]), Q(orb[n], orb[n])); }
          else cur.push(Q(orb[0], orb[0]));
          if (fr > 0) {   // partial leg towards step n + 1
            const a = orb[n], b = orb[n + 1];
            if (fr < 0.5) cur.push(Q(a, a + (b - a) * fr * 2));
            else cur.push(Q(a, b), Q(a + (b - a) * (fr - 0.5) * 2, b));
          }
          L.line(ctx, cur, OI.vermilion, 3);
          const e = cur[cur.length - 1];
          L.dot(ctx, e[0], e[1], 6, OI.vermilion);
        });
        L.text(ctx, 'x* = 1 − 1/r', bx.X(xstar) + 6, rectR.y + rectR.h - 8, { size: 15, color: OI.green, bold: true });
        L.text(ctx, 'f', bx.X(0.56), bx.Y(f(rR, 0.56)) - 10, { size: 20, color: OI.blue, bold: true, align: 'right' });
        L.text(ctx, 'step n = ' + Math.floor(Math.min(stepPos, NMAX)), rectR.x + 10, rectR.y + 24, { size: 17, mono: true, bg: L.BG });
      }

      // ---------- drawing: bottom canvas ----------
      const bctx = B.ctx;
      const rectG = { x: 90, y: 28, w: 500, h: 236 };
      const GLO = 1.5, GHI = 4;
      const gcurve = [];
      for (let i = 0; i <= 400; i++) { const r = GLO + (GHI - GLO) * i / 400; gcurve.push([r, g1(r)]); }
      const NLO = 1.85, NHI = 3.75, nx0 = 680, nx1 = 1215, ny = 168;
      const NX = (v) => nx0 + (v - NLO) / (NHI - NLO) * (nx1 - nx0);
      const marks = [ // value, label, capital?, label row
        [R0, 'R₀ = 2', true, 1], [r1, 'r₁ = 3', false, 1], [R1, 'R₁ ≈ ' + R1.toFixed(3), true, 1],
        [r2, 'r₂ ≈ ' + r2.toFixed(3), false, 1], [R2, 'R₂ ≈ ' + R2.toFixed(4), true, 2]];

      function drawB() {
        B.clear();
        const ax = L.axes(bctx, rectG, [GLO, GHI], [-0.56, 0.17], { xlabel: 'r', ylabel: 'g₁(r)',
          xticks: [1.5, 2, 2.5, 3, 3.5, 4], yticks: [-0.5, -0.25, 0], fmty: (v) => v.toFixed(2), ylabelOffset: 58 });
        const P = (p) => [ax.X(p[0]), ax.Y(p[1])];
        L.clip(bctx, rectG, () => {
          L.line(bctx, [P([GLO, 0]), P([GHI, 0])], L.INK, 1.4);
          L.line(bctx, gcurve.map(P), OI.purple, 1.5, [5, 5]);
          L.line(bctx, gcurve.filter((p) => p[0] <= rc).map(P).concat([P([rc, g1(rc)])]), OI.purple, 3.2);
          L.line(bctx, [P([rc, -0.56]), P([rc, 0.17])], OI.grey, 1.5, [6, 4]);
          [R0, R1].forEach((v) => {
            const q = P([v, 0]);
            bctx.save(); bctx.strokeStyle = OI.vermilion; bctx.lineWidth = 3; bctx.fillStyle = '#fff';
            bctx.beginPath(); bctx.arc(q[0], q[1], 7, 0, 2 * Math.PI); bctx.fill(); bctx.stroke(); bctx.restore();
          });
          const d = P([rc, g1(rc)]);
          L.dot(bctx, d[0], d[1], 6, OI.purple);
        });
        L.text(bctx, 'R₀ = 2', ax.X(R0), ax.Y(0) - 14, { size: 16, color: OI.vermilion, bold: true, align: 'center', bg: L.BG });
        L.text(bctx, 'R₁ = 1+√5', ax.X(R1), ax.Y(0) - 14, { size: 16, color: OI.vermilion, bold: true, align: 'center', bg: L.BG });
        L.text(bctx, 'r = ' + rc.toFixed(4) + '   g₁(r) = ' + (g1(rc) <= -5e-5 ? '−' : '+') + Math.abs(g1(rc)).toFixed(4),
          rectG.x + 10, rectG.y + rectG.h - 12, { size: 16, mono: true, bg: L.BG });

        // number line
        L.text(bctx, 'On the r axis:  capital Rₙ = superstable points (above)', nx0 - 10, 22, { size: 16, bold: true, color: OI.vermilion });
        L.text(bctx, 'lower-case rₙ = splits, where the period doubles (below)', nx0 - 10, 44, { size: 16, bold: true, color: OI.blue });
        L.line(bctx, [[nx0, ny], [nx1, ny]], L.INK, 2);
        L.text(bctx, 'r', nx1 + 4, ny + 6, { size: 18 });
        for (let v = 1.9; v <= 3.71; v += 0.1) {
          const big = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
          L.line(bctx, [[NX(v), ny - (big ? 7 : 4)], [NX(v), ny + (big ? 7 : 4)]], L.INK, big ? 1.6 : 1);
        }
        // r_inf
        L.line(bctx, [[NX(rinf), ny - 50], [NX(rinf), ny + 74]], OI.grey, 2, [6, 4]);
        L.text(bctx, 'r∞ ≈ 3.5699', 1236, ny + 92, { size: 14, color: '#555', align: 'right' });
        marks.forEach(([v, lab, cap, row]) => {
          const col = cap ? OI.vermilion : OI.blue, s = cap ? -1 : 1, x = NX(v);
          const len = row === 1 ? 40 : 82;
          L.line(bctx, [[x, ny], [x, ny + s * len]], col, 2);
          bctx.save(); bctx.fillStyle = col; bctx.beginPath();
          if (cap) { bctx.moveTo(x - 8, ny - 20); bctx.lineTo(x + 8, ny - 20); bctx.lineTo(x, ny - 6); }
          else { bctx.moveTo(x - 8, ny + 20); bctx.lineTo(x + 8, ny + 20); bctx.lineTo(x, ny + 6); }
          bctx.fill(); bctx.restore();
          L.text(bctx, lab, x, ny + s * (len + 8), { size: 17, color: col, bold: true, align: 'center', base: cap ? 'alphabetic' : 'top', bg: L.BG });
        });
        // sweep cursor
        if (rc >= NLO && rc <= NHI) L.line(bctx, [[NX(rc), ny - 26], [NX(rc), ny + 26]], OI.purple, 2.5);
        L.text(bctx, 'Gap ratios: (R₁ − R₀)/(R₂ − R₁) = ' + DELTA2.toFixed(3) + '    (r₂ − r₁)/(r₃ − r₂) = ' + RATIO_r.toFixed(3) + '    → δ = 4.6692…',
          nx0 - 10, 318, { size: 15 });
      }

      // ---------- readouts and caption ----------
      function update() {
        const k = Math.floor(legPos);
        roL.set([
          'LEFT   r = R₁ = 1 + √5 = ' + R1.toFixed(10),
          'x: ½ → ' + (k >= 1 ? xL1.toFixed(6) : '…') + (k >= 3 ? ' → ' + xL2.toFixed(6) : ''),
          'miss g₁(R₁) = f(f(½)) − ½',
          k >= 4 ? '  = ' + MISS.toExponential(1) + '  (float64 rounding of an exact 0)' : '  = …',
        ]);
        const n = Math.min(NMAX, Math.floor(stepPos));
        const amp0 = Math.abs(orb[0] - xstar), amp = Math.abs(orb[n] - xstar);
        roR.set([
          'RIGHT  r = ' + rR.toFixed(3) + '   slope at x*: 2 − r = ' + (2 - rR).toFixed(3),
          'x* = 1 − 1/r = ' + xstar.toFixed(6) + '     step n = ' + n,
          'xₙ = ' + orb[n].toFixed(6) + '   amplitude |xₙ − x*| = ' + (amp < 1e-4 ? amp.toExponential(2) : amp.toFixed(6)),
          'now ' + (amp / amp0 * 100).toFixed(1) + '% of start; within 1e-7 after ' + (settle > 0 ? settle.toLocaleString('en-US') : '> 30,000') + ' steps',
        ]);
        const gi = g1iter(rc);
        roG.set([
          'sweep r = ' + rc.toFixed(4) + '    g₁(r) = f(f(½)) − ½ = ' + gi.toExponential(3) + '   closed form r²(4 − r)/16 − ½ = ' + g1(rc).toExponential(3),
          'ordering: R₀ = 2 < r₁ = 3 < R₁ ≈ ' + R1.toFixed(4) + ' < r₂ ≈ ' + r2.toFixed(6) + ' < R₂ ≈ ' + R2.toFixed(7) + '  (next: r₃ ≈ 3.544090, r∞ ≈ 3.5699457)',
        ]);
        let c;
        if (mode === 'left') c = 'Superstable R₁: ½ → 0.809 → ½, the miss is zero — an equation Newton can solve';
        else if (mode === 'right') c = 'Near the split r₁ = 3 the orbit bounces and shrinks very slowly — a split is found only by watching';
        else if (Math.abs(rc - R0) < 0.005 || Math.abs(rc - R1) < 0.005) c = 'g₁(r) = 0 here: ½ comes back to ½ after two steps — a superstable point Rₙ, a root Newton can find';
        else if (rc >= 3.6) c = 'Alternating: R₀ < r₁ < R₁ < r₂ < R₂ — the gaps of both sequences shrink by a ratio approaching δ';
        else c = 'Sweep r: g₁(r) = r²(4 − r)/16 − ½ crosses zero at R₀ = 2 and R₁ = 1 + √5 ≈ 3.236';
        cap.set(c);
      }

      // ---------- animation ----------
      const player = L.player((dt) => {
        if (legPos < 4) { legPos = Math.min(4, legPos + dt / 0.6); mode = 'left'; }
        else {
          tPlay += dt; mode = 'right';
          const rate = Math.min(3000, 2 * Math.pow(1.4, tPlay));   // slow at first, then faster
          stepPos = Math.min(NMAX, stepPos + rate * dt);
        }
        drawA(); update();
        return stepPos < NMAX;
      });
      player.onstop = syncBtn;
      function syncBtn() { playBtn.textContent = player.on ? 'Pause' : 'Play'; }
      const sweeper = L.player((dt) => {
        rc = Math.min(4, rc + dt * 0.3);
        sG.set(rc); drawB(); update();
        return rc < 4;
      });

      drawA(); drawB(); update();
      player.play(); syncBtn();
    },
  };
})();
