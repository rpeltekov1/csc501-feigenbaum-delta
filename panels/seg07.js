/* Slide 7: Aitken's delta-squared on three consecutive delta_n from the 60-digit Newton run.
   delta'_n = delta_n - (delta_n - delta_{n-1})^2 / (delta_n - 2 delta_{n-1} + delta_{n-2})
   (feigenbaum.py: aitken). The arithmetic is done in BigInt-scaled decimals (40 places),
   because float64 keeps only ~16 digits and the differences here are ~1e-13. */
(function () {
  PANELS['07'] = {
    seg: 'seg-07-aitken',
    title: 'Aitken’s Δ²: three consecutive δₙ, extrapolated to the limit',
    mount(root, L) {
      const OI = L.OI;
      const SUB = '₀₁₂₃₄₅₆₇₈₉';
      const sub = (k) => String(k).split('').map((c) => (c === '-' ? '₋' : SUB[+c])).join('');

      /* ---- BigInt decimal, fixed scale 10^P ---- */
      const P = 40, S = 10n ** BigInt(P);
      const parse = (s) => {
        s = String(s).trim(); let neg = false;
        if (s[0] === '-') { neg = true; s = s.slice(1); }
        const [ip, fp = ''] = s.split('.');
        const v = BigInt(ip || '0') * S + BigInt((fp + '0'.repeat(P)).slice(0, P) || '0');
        return neg ? -v : v;
      };
      const abs = (v) => (v < 0n ? -v : v);
      const toNum = (v) => { // float for display of small differences (keeps ~16 significant digits)
        const neg = v < 0n; const s = abs(v).toString();
        const x = s.length > 17 ? Number(s.slice(0, 17)) * Math.pow(10, s.length - 17) : Number(s);
        return (neg ? -1 : 1) * x / Math.pow(10, P);
      };
      // round a positive value in (1,10) to `sig` significant digits, return decimal string
      const fmtSig = (v, sig) => {
        const keep = sig - 1, drop = P - keep, q = 10n ** BigInt(drop);
        let r = (v + q / 2n) / q;
        const s = r.toString(); return s[0] + '.' + s.slice(1);
      };
      const div = (a, b) => (a * S) / b;

      /* ---- data from results.json (L.R.newton_mp) ---- */
      const NM = (L.R && L.R.newton_mp) || [];
      const byN = {}; NM.forEach((e) => { byN[e.n] = e; });
      const D = {}; NM.forEach((e) => { D[e.n] = parse(e.delta); });
      const levels = NM.map((e) => e.n).filter((n) => n >= 4 && byN[n - 1] && byN[n - 2]);
      const nMin = 6, nMax = Math.max(...levels);

      // precompute every level once
      const A = {};
      levels.forEach((n) => {
        const a = D[n - 2], b = D[n - 1], c = D[n];
        const d1 = c - b, d0 = b - a, d2 = c - 2n * b + a;
        const ap = d2 !== 0n ? c - (d1 * d1) / d2 : c;   // (d1·d1/S)·S/d2, exact to 1e-40
        const ref = byN[n].aitken ? parse(byN[n].aitken) : null;
        const ours = fmtSig(ap, 20);
        // results.json was computed from full-precision deltas; ours from their 20-digit strings,
        // so allow a few units in the 20th significant digit (|diff| < 1e-18).
        const diff = ref !== null ? abs(ap - ref) : null;
        const match = diff !== null && diff < S / 10n ** 18n;
        A[n] = { d0, d1, d2, ap, ours, match,
          ratio: toNum(div(d1, d0)), D1: toNum(d1), D2: toNum(d2),
          dig: [byN[n - 2].digits, byN[n - 1].digits, byN[n].digits], adig: byN[n].aitken_digits };
        if (!match) console.warn('seg07: Aitken mismatch at n=' + n, ours, byN[n].aitken);
      });

      /* ---- DOM ---- */
      L.tex(root, String.raw`\delta'_n \;=\; \delta_n \;-\; \frac{(\delta_n-\delta_{n-1})^2}{\delta_n-2\,\delta_{n-1}+\delta_{n-2}}`,
        'δ′ₙ = δₙ − (δₙ − δₙ₋₁)² / (δₙ − 2δₙ₋₁ + δₙ₋₂)');
      const ctl = L.controls(root);
      let n = 20, phase = 3, acc = 0;
      const slider = L.slider(ctl, { label: 'level n', min: nMin, max: nMax, step: 1, value: n,
        fmt: (v) => String(v), oninput: (v) => { player.pause(); n = v; phase = 3; draw(); } });
      const bPlay = L.button(ctl, 'Play', () => {
        if (!player.on && n >= nMax && phase >= 3) { n = nMin; phase = 0; acc = 0; slider.set(n); }
        player.toggle(); bPlay.textContent = player.on ? 'Pause' : 'Play';
      });
      L.button(ctl, 'Step', () => { player.pause(); bPlay.textContent = 'Play'; advance(); draw(); });
      L.button(ctl, 'Reset', () => { player.pause(); bPlay.textContent = 'Play'; n = nMin; phase = 0; acc = 0; slider.set(n); draw(); });

      const C = L.canvas(root, 1240, 560), ctx = C.ctx;
      const out = L.readout(root);
      const cap = L.caption(root);

      function advance() {
        if (phase < 3) phase++;
        else if (n < nMax) { n++; phase = 0; slider.set(n); }
        else return false;
        return true;
      }
      const player = L.player((dt) => {
        acc += dt;
        const hold = phase >= 3 ? 1.4 : 0.75;
        if (acc >= hold) { acc = 0; if (!advance()) { bPlay.textContent = 'Play'; draw(); return false; } draw(); }
        return true;
      });
      player.onstop = () => { bPlay.textContent = 'Play'; };

      const sup = (k) => { const m = '⁰¹²³⁴⁵⁶⁷⁸⁹'; return String(k).split('').map((c) => (c === '-' ? '⁻' : m[+c])).join(''); };
      const sci = (x, d = 4) => { const e = Math.floor(Math.log10(Math.abs(x))); const m = x / Math.pow(10, e);
        return m.toFixed(d) + '×10' + sup(e); };

      /* ---- left plot: log10 |error| for the three estimates and delta' ---- */
      const RL = { x: 92, y: 40, w: 470, h: 430 };
      const RR = { x: 720, y: 40, w: 470, h: 430 };

      function drawLeft() {
        const a = A[n];
        const ks = [n - 2, n - 1, n];
        const le = a.dig.map((d) => -d);          // log10 |error| = -digits
        const la = -a.adig;
        const yTop = Math.ceil(le[0] + 0.6), yBot = Math.floor(la - 0.6);
        const yt = []; for (let v = yBot; v <= yTop; v++) yt.push(v);
        const ax = L.axes(ctx, RL, [n - 2.6, n + 0.9], [yBot, yTop], {
          xlabel: 'level k', ylabel: '|estimate − δ|   (log scale)', ylabelOffset: 62,
          xticks: ks, yticks: yt, fmtx: (v) => 'k = ' + v, fmty: (v) => '10' + sup(v) });
        L.text(ctx, 'Error of each estimate (n = ' + n + ')', RL.x, RL.y - 14, { size: 18, bold: true });
        L.clip(ctx, RL, () => {
          // geometric tail implied by the last two points (Aitken's assumption)
          if (phase >= 1) {
            const slope = le[2] - le[1];
            const pts = [];
            for (let k = n - 2.6; k <= n + 0.9; k += 0.05) pts.push([ax.X(k), ax.Y(le[2] + slope * (k - n))]);
            L.line(ctx, pts, OI.sky, 2, [8, 6]);
            L.text(ctx, 'geometric tail: error × ' + a.ratio.toFixed(4) + ' per level', ax.X(n - 2.5), ax.Y(yBot) - 12,
              { size: 15, color: OI.blue, bg: 'rgba(253,253,251,0.9)' });
          }
          L.line(ctx, ks.map((k, i) => [ax.X(k), ax.Y(le[i])]), OI.blue, 2.5);
          ks.forEach((k, i) => {
            L.dot(ctx, ax.X(k), ax.Y(le[i]), 7, OI.blue);
            L.text(ctx, 'δ' + sub(k) + '  ' + a.dig[i].toFixed(2) + ' digits', ax.X(k) - 12, ax.Y(le[i]) + (i === 2 && a.adig < a.dig[2] ? 26 : -14),
              { size: 15, align: i === 2 ? 'right' : 'left', bg: 'rgba(253,253,251,0.9)' });
          });
          if (phase >= 2) {
            const gain = a.adig - a.dig[2], dir = gain >= 0 ? 1 : -1;   // +1: arrow points down (smaller error)
            const x = ax.X(n), y0 = ax.Y(le[2]) + 10 * dir, y1 = ax.Y(la) - 12 * dir;
            ctx.save(); ctx.strokeStyle = OI.vermilion; ctx.fillStyle = OI.vermilion; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, y1 + 2 * dir); ctx.lineTo(x - 7, y1 - 10 * dir); ctx.lineTo(x + 7, y1 - 10 * dir); ctx.closePath(); ctx.fill();
            ctx.restore();
            L.text(ctx, (gain >= 0 ? '+' : '−') + Math.abs(gain).toFixed(2) + ' digits', x + 12, (y0 + y1) / 2 + 6,
              { size: 16, bold: true, color: OI.vermilion, bg: 'rgba(253,253,251,0.9)' });
          }
          if (phase >= 3) {
            const x = ax.X(n), y = ax.Y(la);
            ctx.save(); ctx.fillStyle = OI.vermilion; ctx.beginPath();
            ctx.moveTo(x, y - 9); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 9, y); ctx.closePath(); ctx.fill(); ctx.restore();
            L.text(ctx, 'δ′' + sub(n) + '  ' + a.adig.toFixed(2) + ' digits', x - 14, y + 4,
              { size: 15, bold: true, align: 'right', color: OI.vermilion, bg: 'rgba(253,253,251,0.9)' });
          }
        });
      }

      /* ---- right plot: digits per level, plain and Aitken, n = 4..20 ---- */
      function drawRight() {
        const ns = levels;
        const ax = L.axes(ctx, RR, [ns[0] - 0.5, nMax + 0.5], [0, 17], {
          xlabel: 'level n', ylabel: 'correct digits of δ', ylabelOffset: 40,
          xticks: ns.filter((k) => k % 2 === 0), yticks: [0, 2, 4, 6, 8, 10, 12, 14, 16] });
        L.text(ctx, 'Digits per level (from results.json)', RR.x, RR.y - 14, { size: 18, bold: true });
        L.clip(ctx, RR, () => {
          ctx.save(); ctx.fillStyle = 'rgba(240,228,66,0.30)';
          ctx.fillRect(ax.X(n - 2) - 6, RR.y, ax.X(n) - ax.X(n - 2) + 12, RR.h); ctx.restore();
          const pd = ns.map((k) => [ax.X(k), ax.Y(byN[k].digits)]);
          const pa = ns.map((k) => [ax.X(k), ax.Y(byN[k].aitken_digits)]);
          L.line(ctx, pd, OI.blue, 2.5);
          L.line(ctx, pa, OI.vermilion, 2.5, [8, 5]);
          ns.forEach((k, i) => {
            const sel = k === n, used = k >= n - 2 && k <= n;
            L.dot(ctx, pd[i][0], pd[i][1], used ? 6 : 3.5, OI.blue);
            L.dot(ctx, pa[i][0], pa[i][1], sel ? 7 : 3.5, OI.vermilion);
          });
          if (byN[4] && byN[4].aitken_digits !== undefined)
            L.text(ctx, 'Aitken behind at n = 4, 5 and 7; ahead from n = 8', ax.X(4) + 4, ax.Y(byN[4].aitken_digits) + 24,
              { size: 14, color: OI.vermilion });
          L.text(ctx, 'δₙ  (solid)', ax.X(4.2), ax.Y(13.4), { size: 16, color: OI.blue, bold: true });
          L.text(ctx, 'Aitken δ′ₙ  (dashed)', ax.X(4.2), ax.Y(15.2), { size: 16, color: OI.vermilion, bold: true });
          const e = byN[n];
          L.text(ctx, e.digits.toFixed(2), ax.X(n) + (n > 18 ? -10 : 10), ax.Y(e.digits) + 20,
            { size: 15, bold: true, color: OI.blue, align: n > 18 ? 'right' : 'left', bg: 'rgba(253,253,251,0.9)' });
          L.text(ctx, e.aitken_digits.toFixed(2), ax.X(n) + (n > 18 ? -10 : 10), ax.Y(e.aitken_digits) - 10,
            { size: 15, bold: true, color: OI.vermilion, align: n > 18 ? 'right' : 'left', bg: 'rgba(253,253,251,0.9)' });
        });
      }

      function draw() {
        C.clear();
        if (!A[n]) { L.text(ctx, 'results.json not loaded', 40, 60, { size: 20 }); return; }
        drawLeft(); drawRight();
        const a = A[n], e = byN[n];
        const s = (k) => sub(k);
        out.set([
          `n = ${n}: δ${s(n - 2)}, δ${s(n - 1)}, δ${s(n)} from the 60-digit Newton run (20-digit strings, BigInt arithmetic)`,
          `  δ${s(n - 2)} = ${byN[n - 2].delta.padEnd(22)}  ${a.dig[0].toFixed(2)} digits`,
          `  δ${s(n - 1)} = ${byN[n - 1].delta.padEnd(22)}  ${a.dig[1].toFixed(2)} digits`,
          `  δ${s(n)} = ${e.delta.padEnd(22)}  ${a.dig[2].toFixed(2)} digits`,
          `Δ  = δ${s(n)} − δ${s(n - 1)}          = ${sci(a.D1)}`,
          `Δ² = δ${s(n)} − 2δ${s(n - 1)} + δ${s(n - 2)}   = ${sci(a.D2)}`,
          `error ratio (δ${s(n)} − δ${s(n - 1)})/(δ${s(n - 1)} − δ${s(n - 2)}) = ${a.ratio.toFixed(5)}   (1/δ = ${(1 / L.DELTA).toFixed(5)})`,
          `δ′${s(n)} = ${a.ours}   ${a.match ? 'agrees with results.json aitken to 19 digits ✓' : '≠ results.json ' + e.aitken}`,
          `digits: ${e.digits.toFixed(2)} → ${e.aitken_digits.toFixed(2)}  (${e.aitken_digits >= e.digits ? '+' : ''}${(e.aitken_digits - e.digits).toFixed(2)})   vs δ = 4.669201609102990671853 (Briggs 1991)`,
        ]);
        const CAP = [
          `Three consecutive estimates δ${s(n - 2)}, δ${s(n - 1)}, δ${s(n)}: each level the error shrinks by about 1/δ.`,
          `Aitken assumes that geometric tail: the error ratio here is ${a.ratio.toFixed(4)} ≈ 1/δ.`,
          `Extrapolating that geometric tail to its limit gives δ′${s(n)}.`,
          e.aitken_digits >= e.digits
            ? `n = ${n}: ${e.digits.toFixed(2)} → ${e.aitken_digits.toFixed(2)} digits from the same three numbers, at no extra cost.`
            : `n = ${n}: ${e.digits.toFixed(2)} → ${e.aitken_digits.toFixed(2)} digits: the ratio is not yet steady, so Aitken loses here.`,
        ];
        cap.set(CAP[phase]);
      }
      draw();
    },
  };
})();
