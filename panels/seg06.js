/* Slide 6 panel: Newton's method on g_n(r) = f_r^(2^n)(1/2) - 1/2, carrying the derivative
   (port of seg06_newton.py). Every iterate is computed here with the same recurrence as
   feigenbaum.g_and_dg; R_n, delta_n and Newton step counts come from results.json (L.R). */
(function () {
  PANELS['06'] = {
    seg: 'seg-06-newton',
    title: 'Method 2: Newton’s method on gₙ(r), carrying the derivative',
    mount(root, L) {
      const OI = L.OI;
      const ROOT = 1 + Math.sqrt(5);                 // R1 = 1 + sqrt(5) = 3.2360679775
      const ULP = 4.440892098500626e-16;             // float64 spacing near r = 3.24
      const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBD = '₀₁₂₃₄₅₆₇₈₉';
      const sup = (k) => String(k).split('').map((c) => SUPD[+c]).join('');
      const sub = (k) => String(k).split('').map((c) => SUBD[+c]).join('');
      const SUPX = { '-': '⁻', '+': '' };
      const mn = (s) => s.replace(/-/g, '−');
      const sci = (v, d = 2) => {
        if (v === 0) return '0';
        const [m, e] = Math.abs(v).toExponential(d).split('e');
        const ee = String(+e).split('').map((c) => SUPX[c] !== undefined ? SUPX[c] : SUPD[+c]).join('');
        return (v < 0 ? '−' : '') + m + '×10' + ee;
      };
      const sgn = (v, d) => mn((v >= 0 ? '+' : '') + v.toFixed(d));
      const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length));
      const lpad = (s, n) => (' '.repeat(n) + s).slice(-Math.max(n, s.length));

      /* g_n(r) and g_n'(r): x0 = 1/2, x0' = 0; x' <- x(1-x) + r(1-2x)x', then x <- r x(1-x). */
      const orbit = (r, n) => {
        let x = 0.5, dx = 0;
        const rows = [{ i: 0, x, dx }];
        for (let i = 0; i < (1 << n); i++) {
          const xo = x, dxo = dx;
          dx = x * (1 - x) + r * (1 - 2 * x) * dx;
          x = r * x * (1 - x);
          rows.push({ i: i + 1, x, dx, xo, dxo });
        }
        return { g: x - 0.5, dg: dx, rows };
      };
      const g1 = (r) => { const x1 = r / 4, x2 = r * x1 * (1 - x1); return x2 - 0.5; };   // same as orbit(r,1).g

      /* ---------------------------------------------------------- state */
      const S = { r0: 3.2, it: [], done: false, on: 'n', on2: null, orbN: 1, orbK: 0,
                  view: null, from: null, to: null, vt: 1, phase: 'orbit', acc: 0 };
      const newIter = (r) => {
        const o = orbit(r, 1), err = Math.abs(r - ROOT);
        return { r, g: o.g, dg: o.dg, err, dig: err > 0 ? -Math.log10(err) : Infinity };
      };
      const fullView = () => [Math.min(S.r0, ROOT) - 0.06, Math.max(S.r0, ROOT) + 0.06];
      const viewFor = (k) => {               // view showing iterate k and where its tangent lands
        if (k < 1) return fullView();
        const a = S.it[k - 1].r, b = S.it[k].r;
        const lo = Math.min(a, b, ROOT), hi = Math.max(a, b, ROOT);
        const w = Math.max(hi - lo, 4e-10);
        return [lo - 0.3 * w, hi + 0.3 * w];
      };

      /* ---------------------------------------------------------- DOM */
      L.el('p', 'kick', root, 'Part 1 · Newton on g₁ with tangent lines, and the derivative carried along the orbit');
      L.tex(root, String.raw`g_1(r) = f_r\!\big(f_r(\tfrac12)\big) - \tfrac12,\qquad r \leftarrow r - \frac{g_n(r)}{g_n'(r)},\qquad f^{(2^n)} = \text{the map applied } 2^n \text{ times}`,
        'g₁(r) = f_r(f_r(½)) − ½,   r ← r − gₙ(r)/gₙ′(r),   f^(2ⁿ) = the map applied 2ⁿ times');
      const cvs = L.canvas(root, 1240, 560), ctx = cvs.ctx;
      const ctl = L.controls(root);
      const r0S = L.slider(ctl, { label: 'start guess r⁽⁰⁾', min: 3.0, max: 3.6, step: 0.005, value: S.r0,
        fmt: (v) => v.toFixed(3), oninput: (v) => { S.r0 = v; reset(); } });
      const playB = L.button(ctl, 'Play', () => {
        if (S.playing) { stop(); return; }
        if (S.done) reset();
        S.phase = 'orbit'; S.acc = 0; if (S.orbN !== 1) { S.orbN = 1; nS.set(1); S.orbK = 0; }
        S.playing = true; playB.textContent = 'Pause'; player.play();
      });
      L.button(ctl, 'Newton step', () => { stop(); newtonStep(); });
      L.button(ctl, 'Reset', () => { stop(); reset(); });
      const ctl2 = L.controls(root);
      const nS = L.slider(ctl2, { label: 'orbit level n', min: 1, max: 2, step: 1, value: 1,
        fmt: (v) => `n = ${v} (${1 << v} map steps)`, oninput: (v) => { stop(); S.orbN = v; S.orbK = 0; draw(); } });
      L.button(ctl2, 'Orbit step', () => { stop(); orbitStep(); });
      L.button(ctl2, 'Fill orbit', () => { stop(); S.orbK = 1 << S.orbN; draw(); });
      L.button(ctl2, 'Clear orbit', () => { stop(); S.orbK = 0; draw(); });
      L.tex(root, String.raw`x_0=\tfrac12,\ x_0'=0;\qquad x' \leftarrow x(1-x) + r(1-2x)\,x' \ \ \text{(chain rule)},\ \text{then}\ \ x \leftarrow r\,x(1-x);\qquad g_n = x_{2^n}-\tfrac12,\ \ g_n' = x'_{2^n}`,
        'x₀ = ½, x₀′ = 0;  x′ ← x(1 − x) + r(1 − 2x)·x′ (chain rule), then x ← r·x(1 − x);  gₙ = x_{2ⁿ} − ½, gₙ′ = x′_{2ⁿ}');
      const cap = L.caption(root);
      const tab = L.readout(root);

      /* Part 2: extrapolated start for the next level */
      L.el('p', 'kick', root, 'Part 2 · where each level’s Newton run starts: the extrapolated guess').style.marginTop = '22px';
      L.tex(root, String.raw`R_n \approx R_{n-1} + \frac{R_{n-1}-R_{n-2}}{\delta_{n-1}},\qquad \delta_{n-1} = \frac{R_{n-2}-R_{n-3}}{R_{n-1}-R_{n-2}}`,
        'Rₙ ≈ Rₙ₋₁ + (Rₙ₋₁ − Rₙ₋₂)/δₙ₋₁,   δₙ₋₁ = (Rₙ₋₂ − Rₙ₋₃)/(Rₙ₋₁ − Rₙ₋₂)');
      const cv2 = L.canvas(root, 1240, 250), ctx2 = cv2.ctx;
      const ctl3 = L.controls(root);
      const xS = L.slider(ctl3, { label: 'level n', min: 2, max: 8, step: 1, value: 4, fmt: (v) => 'n = ' + v,
        oninput: () => drawExt() });
      const row = L.el('div', 'row', root);
      const ro2 = L.readout(row);
      const cap2 = L.caption(row);

      /* ---------------------------------------------------------- actions */
      function reset() {
        S.it = [newIter(S.r0)]; S.done = false; S.orbK = 0;
        S.view = fullView(); S.from = null; S.vt = 1; draw();
      }
      function newtonStep() {
        if (S.done) return false;
        const cur = S.it[S.it.length - 1];
        const rn = cur.r - cur.g / cur.dg;
        if (rn === cur.r || S.it.length > 7) { S.done = true; draw(); return false; }
        S.it.push(newIter(rn));
        const last = S.it[S.it.length - 1];
        if (last.r === cur.r || last.err === 0 || S.it.length > 6 || Math.abs(last.r - cur.r) < 2 * ULP) S.done = true;
        S.from = S.view.slice(); S.to = viewFor(S.it.length - 1); S.vt = 0; S.orbK = 0;
        player.play();
        draw();
        return true;
      }
      function orbitStep() { if (S.orbK < (1 << S.orbN)) S.orbK++; draw(); }
      function stop() { S.playing = false; playB.textContent = 'Play'; if (S.vt >= 1) player.pause(); }

      const player = L.player((dt) => {
        // view interpolation (log width, centre weighted so the root stays in frame)
        if (S.vt < 1) {
          S.vt = Math.min(1, S.vt + dt / 0.9);
          const t = 0.5 - 0.5 * Math.cos(Math.PI * S.vt);
          const [a0, a1] = S.from, [b0, b1] = S.to;
          const wa = (a1 - a0) / 2, wb = (b1 - b0) / 2, ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
          const hw = wa * Math.pow(wb / wa, t);
          const s = Math.abs(wa - wb) > 1e-300 ? (wa - hw) / (wa - wb) : t;
          const c = ca + (cb - ca) * s;
          S.view = [c - hw, c + hw];
        }
        if (!S.playing) { draw(); return S.vt < 1; }
        // Play: fill the n = 1 orbit row by row, then take the Newton step, then pause, repeat
        S.acc += dt;
        if (S.phase === 'orbit') {
          if (S.acc > 0.45) { S.acc = 0; orbitStep(); if (S.orbK >= 2) S.phase = 'hold'; }
        } else if (S.phase === 'hold') {
          if (S.acc > 0.7) { S.acc = 0; if (!newtonStep()) { stop(); draw(); return false; } S.phase = 'zoom'; }
        } else if (S.phase === 'zoom') {
          if (S.vt >= 1 && S.acc > 1.4) {
            S.acc = 0; S.phase = 'orbit';
            if (S.done) { stop(); draw(); return false; }
          }
        }
        draw();
        return true;
      });
      player.onstop = () => { if (!S.playing) playB.textContent = 'Play'; };

      /* ---------------------------------------------------------- drawing helpers */
      const niceTicks = (lo, hi, n) => {
        const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
        const st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
        const out = [], c = Math.ceil(lo / st);
        for (let i = 0; (c + i) * st <= hi; i++) out.push((c + i) * st);
        return { ticks: out, st };
      };
      const TAN = [OI.vermilion, OI.orange, OI.purple, OI.sky, OI.green, OI.yellow, OI.grey];
      const PR = { x: 100, y: 34, w: 600, h: 440 };

      function draw() {
        cvs.clear();
        const [x0, x1] = S.view, w = x1 - x0;
        // curve samples (cheap closed form, same value as the orbit loop)
        const N = 240, pts = [];
        let ylo = 0, yhi = 0;
        for (let j = 0; j <= N; j++) { const r = x0 + (w * j) / N, g = g1(r); pts.push([r, g]); ylo = Math.min(ylo, g); yhi = Math.max(yhi, g); }
        S.it.forEach((p) => { if (p.r >= x0 && p.r <= x1) { ylo = Math.min(ylo, p.g); yhi = Math.max(yhi, p.g); } });
        const yp = 0.12 * (yhi - ylo || 1e-12); ylo -= yp; yhi += yp;
        const xt = niceTicks(x0, x1, 5), yt = niceTicks(ylo, yhi, 6);
        const dec = Math.max(1, Math.min(12, -Math.floor(Math.log10(xt.st))));
        const ax = L.axes(ctx, PR, [x0, x1], [ylo, yhi], {
          xlabel: 'parameter r', ylabel: 'g₁(r) = f(f(½)) − ½', ylabelOffset: 78,
          xticks: xt.ticks, yticks: yt.ticks, fmtx: (v) => v.toFixed(dec),
          fmty: (v) => Math.abs(v) < yt.st * 1e-6 ? '0' : (Math.abs(v) >= 1e-2 && Math.abs(v) < 100 ? mn(v.toFixed(Math.max(0, -Math.floor(Math.log10(yt.st))))) : sci(v, 1)) });
        L.clip(ctx, PR, () => {
          L.line(ctx, [[PR.x, ax.Y(0)], [PR.x + PR.w, ax.Y(0)]], L.INK, 1.4);
          L.line(ctx, [[ax.X(ROOT), PR.y], [ax.X(ROOT), PR.y + PR.h]], OI.green, 1.6, [3, 4]);
          L.line(ctx, pts.map(([r, g]) => [ax.X(r), ax.Y(g)]), OI.blue, 3);
          // tangents: from (r_k, g_k) down to (r_{k+1}, 0), extended a little past the axis
          for (let k = 0; k + 1 < S.it.length; k++) {
            const a = S.it[k], b = S.it[k + 1], col = TAN[k % TAN.length];
            const ext = a.r + (b.r - a.r) * 1.08;
            L.line(ctx, [[ax.X(a.r), ax.Y(a.g)], [ax.X(ext), ax.Y(a.g + a.dg * (ext - a.r))]], col, 2.6);
            L.line(ctx, [[ax.X(b.r), ax.Y(0)], [ax.X(b.r), ax.Y(b.g)]], col, 1.6, [6, 4]);
          }
          S.it.forEach((p, k) => {
            const X = ax.X(p.r), Y = ax.Y(p.g);
            if (X < PR.x - 20 || X > PR.x + PR.w + 20) return;
            L.dot(ctx, X, Y, 7, L.INK); L.dot(ctx, X, Y, 5.5, TAN[Math.max(0, k - 1) % TAN.length]);
          });
          // labels only where points are distinguishable at this zoom
          S.it.forEach((p, k) => {
            const X = ax.X(p.r);
            if (X < PR.x + 20 || X > PR.x + PR.w - 30) return;
            const clash = S.it.some((q, j) => j !== k && Math.abs(ax.X(q.r) - X) < 34 && Math.abs(ax.Y(q.g) - ax.Y(p.g)) < 24);
            if (clash && k !== S.it.length - 1) return;
            const dy = p.g >= 0 ? -14 : 24;
            L.text(ctx, 'r' + sup(k), X, ax.Y(p.g) + dy, { size: 17, align: 'center', bold: true, bg: 'rgba(253,253,251,0.85)' });
          });
          if (ax.X(ROOT) > PR.x + 10 && ax.X(ROOT) < PR.x + PR.w - 10)
            L.text(ctx, 'root 1 + √5', ax.X(ROOT) + 6, PR.y + PR.h - 10, { size: 15, color: OI.green, bold: true, bg: 'rgba(253,253,251,0.85)' });
          // label the most recent tangent at its zero crossing
          const k = S.it.length - 2;
          if (k >= 0) {
            const X = ax.X(S.it[k + 1].r);
            if (X > PR.x + 10 && X < PR.x + PR.w - 230)
              L.text(ctx, `tangent at r${sup(k)} meets 0 at r${sup(k + 1)}`, X + 10, ax.Y(0) - 10,
                { size: 15, color: TAN[k % TAN.length], bold: true, bg: 'rgba(253,253,251,0.9)' });
          }
        });
        // live readout in the plot corner
        const cur = S.it[S.it.length - 1], kk = S.it.length - 1;
        const zoom = (fullView()[1] - fullView()[0]) / w;
        const lines = [`step k = ${kk}` + (zoom > 1.5 ? `   zoom ×${Math.round(zoom).toLocaleString('en-US')}` : ''),
          `r${sup(kk)} = ${cur.r.toFixed(12)}`, `g₁  = ${sci(cur.g, 3)}`, `g₁′ = ${sgn(cur.dg, 6)}`];
        ctx.save(); ctx.font = '16px ui-monospace, monospace';
        const bw = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 18;
        const bx = PR.x + 10, by = PR.y + PR.h - 10 - lines.length * 21 - 10;
        ctx.fillStyle = 'rgba(244,244,239,0.94)'; ctx.fillRect(bx, by, bw, lines.length * 21 + 10);
        ctx.strokeStyle = '#888'; ctx.strokeRect(bx, by, bw, lines.length * 21 + 10);
        ctx.restore();
        lines.forEach((s, j) => L.text(ctx, s, bx + 9, by + 22 + j * 21, { size: 16, mono: true }));

        drawOrbit(cur.r);
        drawTable();
        caption();
      }

      /* right-hand side of the canvas: the orbit carrying x' = dx/dr */
      function drawOrbit(r) {
        const X0 = 800, n = S.orbN, m = 1 << n, o = orbit(r, n);
        L.text(ctx, 'Carrying x′ = dx/dr along the orbit', X0, 44, { size: 21, bold: true });
        L.text(ctx, `r = r${sup(S.it.length - 1)} = ${r.toFixed(10)},   n = ${n}: ${m} map steps`, X0, 72, { size: 16 });
        L.text(ctx, ' i        xᵢ              xᵢ′ = dxᵢ/dr', X0, 108, { size: 17, mono: true, bold: true });
        L.line(ctx, [[X0, 116], [1228, 116]], L.INK, 1.2);
        for (let j = 0; j <= S.orbK; j++) {
          const q = o.rows[j], y = 142 + j * 30, last = j === S.orbK && j > 0;
          if (last) { ctx.fillStyle = 'rgba(240,228,66,0.35)'; ctx.fillRect(X0 - 4, y - 21, 432, 29); }
          L.text(ctx, ` ${q.i}   ${q.x.toFixed(10)}   ${sgn(q.dx, 10)}`, X0, y, { size: 17, mono: true });
          if (q.i === 2 && n === 2) L.text(ctx, '← g₁ ends', X0 + 432, y, { size: 14, color: OI.blue });
        }
        let y = 142 + (S.orbK + 1) * 30 + 6;
        if (S.orbK > 0 && S.orbK <= m) {
          const q = o.rows[S.orbK];
          L.text(ctx, `x′${sub(q.i)} = x(1−x) + r(1−2x)·x′`, X0, y, { size: 16, color: OI.vermilion, bold: true });
          L.text(ctx, mn(`   = ${q.xo.toFixed(4)}·${(1 - q.xo).toFixed(4)} + ${r.toFixed(4)}·(${(1 - 2 * q.xo).toFixed(4)})·${q.dxo.toFixed(4)}`),
            X0, y + 22, { size: 15, mono: true, color: OI.vermilion });
          L.text(ctx, `then x${sub(q.i)} = r·x(1−x) = ${q.x.toFixed(6)}`, X0, y + 44, { size: 16, color: OI.vermilion, bold: true });
          y += 70;
        } else if (S.orbK === 0) {
          L.text(ctx, 'Press “Orbit step”: the derivative update', X0, y + 4, { size: 16, color: '#555' });
          L.text(ctx, 'uses the old x, so it comes first.', X0, y + 26, { size: 16, color: '#555' });
          y += 40;
        }
        if (S.orbK === m) {
          L.text(ctx, mn(`g${sub(n)}(r) = x${sub(m)} − ½ = ${sci(o.g, 4)}`), X0, y + 8, { size: 18, color: OI.blue, bold: true });
          L.text(ctx, `g${sub(n)}′(r) = x′${sub(m)} = ${sgn(o.dg, 6)}`, X0, y + 34, { size: 18, color: OI.blue, bold: true });
          if (n === 1) L.text(ctx, `Newton: r − g/g′ = ${(r - o.g / o.dg).toFixed(10)}`, X0, y + 62, { size: 17, color: OI.vermilion, bold: true });
          else L.text(ctx, 'Same loop, run 4 times: level n costs 2ⁿ map steps', X0, y + 62, { size: 16, color: '#444' });
        }
      }

      /* Newton iterate table (HTML readout) */
      function drawTable() {
        const rows = [' k   r⁽ᵏ⁾              g₁(r⁽ᵏ⁾)       g₁′(r⁽ᵏ⁾)    |r⁽ᵏ⁾ − (1+√5)|   digits'];
        let floor = false;
        S.it.forEach((p, k) => {
          const atFloor = p.err < 2 * ULP;
          if (atFloor) floor = true;
          const dig = atFloor ? '≥15.4 *' : p.dig.toFixed(2);
          const err = p.err === 0 ? '0 (float64)' : sci(p.err, 3);
          rows.push(` ${k}   ${pad(p.r.toFixed(13), 16)}  ${lpad(sci(p.g, 3), 13)}  ${lpad(sgn(p.dg, 6), 10)}    ${lpad(err, 14)}   ${lpad(dig, 7)}`);
        });
        const ds = S.it.map((p) => (p.err < 2 * ULP ? '≥15.4' : p.dig.toFixed(1)));
        rows.push('');
        rows.push('digits per step: ' + ds.join(' → ') + '   (roughly doubling: the error squares each step)');
        if (floor) rows.push('* float64 limit reached: 1 ulp at r ≈ 3.24 is 4.4×10⁻¹⁶, so about 15.4 digits is the most double precision can show.');
        tab.set(rows);
      }

      function caption() {
        const n = S.it.length - 1;
        let c;
        if (S.done) c = `Converged: 1 + √5 = ${ROOT.toFixed(10)} after ${n} steps; the error stopped at the float64 floor`;
        else if (n === 0) c = S.orbK < 2 ? 'Evaluate g₁(r) and g₁′(r) in one pass: step x from ½ twice, carrying x′ = dx/dr'
          : `Follow the tangent at r⁽⁰⁾ = ${S.it[0].r.toFixed(3)} down to zero: press Newton step`;
        else if (n === 1) c = `Step 1: the tangent at r⁽⁰⁾ meets zero at r⁽¹⁾ = ${S.it[1].r.toFixed(4)}`;
        else c = `Step ${n}: error ${sci(S.it[n].err, 1)}, ${S.it[n].err < 2 * ULP ? 'at the float64 limit' : S.it[n].dig.toFixed(1) + ' digits'}: the error squares each step`;
        cap.set(c);
      }

      /* ---------------------------------------------------------- part 2 */
      const NM = {};
      (L.R && L.R.newton_mp ? L.R.newton_mp : []).forEach((e) => { NM[e.n] = e; });
      const Rv = (n) => (n === 0 ? 2 : n === 1 ? ROOT : NM[n] ? parseFloat(NM[n].R) : NaN);
      const Dv = (n) => (n === 1 ? 4.7 : NM[n] ? parseFloat(NM[n].delta) : NaN);   // feigenbaum.py seeds d = 4.7 before delta_1 exists
      const stepsAll = Object.values(NM).map((e) => e.steps);
      const sMin = Math.min(...stepsAll), sMax = Math.max(...stepsAll);
      const firstMin = Object.values(NM).find((e) => e.steps === sMin);

      function drawExt() {
        const n = +xS.value, c = ctx2;
        cv2.clear();
        const a = Rv(n - 2), b = Rv(n - 1), d = Dv(n - 1), tru = Rv(n);
        const guess = b + (b - a) / d, gap = Math.abs(guess - tru);
        // top number line: R_{n-2}, R_{n-1}, R_n
        const lo = a - 0.06 * (tru - a), hi = tru + 0.12 * (tru - a);
        const T = { x: 60, w: 1120 }, ty = 70;
        const X = (v) => T.x + ((v - lo) / (hi - lo)) * T.w;
        L.line(c, [[T.x, ty], [T.x + T.w, ty]], L.INK, 2);
        L.text(c, 'r', T.x + T.w + 14, ty + 5, { size: 17, bold: true });
        const mark = (v, col, lab, up, sz = 16) => {
          L.line(c, [[X(v), ty - 10], [X(v), ty + 10]], col, 3);
          L.text(c, lab, X(v), up ? ty - 16 : ty + 28, { size: sz, color: col, align: 'center', bold: true });
        };
        mark(a, L.INK, `R${sub(n - 2)} = ${a.toFixed(6)}`, true);
        mark(b, L.INK, `R${sub(n - 1)} = ${b.toFixed(6)}`, true);
        mark(tru, OI.green, `R${sub(n)}`, true);
        L.dot(c, X(guess), ty, 6, OI.vermilion);
        // bracket of the previous gap and its scaled copy
        L.line(c, [[X(a), ty + 40], [X(b), ty + 40]], OI.blue, 2);
        L.text(c, `R${sub(n - 1)} − R${sub(n - 2)} = ${(b - a).toFixed(6)}`, (X(a) + X(b)) / 2, ty + 58, { size: 15, color: OI.blue, align: 'center' });
        L.line(c, [[X(b), ty + 40], [X(guess), ty + 40]], OI.vermilion, 3);
        L.text(c, `÷ δ${sub(n - 1)} → guess`, X(guess) + 8, ty + 45, { size: 15, color: OI.vermilion, bold: true });
        // zoomed line around R_n
        const zy = 200, hw = Math.max(gap * 1.6, 1e-15), zl = tru - hw, zh = tru + hw;
        const Z = (v) => T.x + 200 + ((v - zl) / (zh - zl)) * (T.w - 400);
        L.line(c, [[X(tru) - 3, ty + 12], [T.x + 200, zy - 12]], '#999', 1, [4, 4]);
        L.line(c, [[X(tru) + 3, ty + 12], [T.x + T.w - 200, zy - 12]], '#999', 1, [4, 4]);
        L.line(c, [[T.x + 200, zy], [T.x + T.w - 200, zy]], L.INK, 2);
        const zoom = (hi - lo) / (zh - zl) * (T.w - 400) / T.w;
        L.text(c, `zoom ×${sci(zoom, 1)}`, T.x + T.w - 190, zy + 5, { size: 15, color: '#555' });
        const dd = Math.max(6, Math.min(14, Math.ceil(-Math.log10(gap)) + 2));
        L.line(c, [[Z(tru), zy - 12], [Z(tru), zy + 12]], OI.green, 3);
        L.text(c, `true R${sub(n)} = ${tru.toFixed(dd)}`, Z(tru), guess > tru ? zy + 32 : zy - 18,
          { size: 16, color: OI.green, align: guess > tru ? 'right' : 'left', bold: true });
        L.dot(c, Z(guess), zy, 7, OI.vermilion);
        L.text(c, `guess = ${guess.toFixed(dd)}`, Z(guess), guess > tru ? zy - 18 : zy + 32,
          { size: 16, color: OI.vermilion, align: guess > tru ? 'left' : 'right', bold: true });
        L.line(c, [[Z(Math.min(guess, tru)), zy + 40], [Z(Math.max(guess, tru)), zy + 40]], OI.purple, 2);
        L.text(c, `gap ${sci(gap, 2)}`, (Z(guess) + Z(tru)) / 2, zy + 40 + (guess > tru ? -6 : 18) - (guess > tru ? 0 : 0),
          { size: 15, color: OI.purple, align: 'center', bold: true, bg: 'rgba(253,253,251,0.9)' });

        const st = NM[n] ? NM[n].steps : '?';
        ro2.set([
          `R${sub(n - 2)}      = ${a.toFixed(12)}${n === 2 ? '   (R₀ = 2)' : ''}`,
          `R${sub(n - 1)}      = ${b.toFixed(12)}${n - 1 === 1 ? '   (R₁ = 1 + √5)' : ''}`,
          `δ${sub(n - 1)}      = ${d.toFixed(10)}${n === 2 ? '   (no δ₁ yet: the code seeds 4.7)' : ''}`,
          `guess   = ${guess.toFixed(12)}`,
          `true R${sub(n)} = ${tru.toFixed(12)}   (results.json, 60-digit Newton)`,
          `gap     = ${sci(gap, 3)}  =  ${(100 * gap / (tru - b)).toFixed(2)}% of the step Rₙ − Rₙ₋₁`,
          `Newton steps at n = ${n}: ${st}   (all levels 2–20: ${sMin}–${sMax}; ${sMax} at n = 2, ${sMin} from n = ${firstMin ? firstMin.n : '?'})`,
        ]);
        cap2.set(`n = ${n}: the guess lands ${sci(gap, 1)} from R${sub(n)}, so Newton needs only ${st} steps`);
      }

      reset();
      drawExt();
    },
  };
})();
