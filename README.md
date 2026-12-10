# Computing Feigenbaum's δ: brute-force iteration versus Newton's method on the logistic map

Interactive companion to a graduate research talk for **CSC 401/501, CSU Dominguez Hills, Fall 2026**,
by **GGroup 1: Jonny Banach, Sai Chetan Macharla, Rostislav Peltekov**.

**Live site:** https://rpeltekov1.github.io/csc501-feigenbaum-delta/

The page shows the talk's slides as images, with an interactive panel after each slide that has an
animation (slides 2, 3, 4, 5, 6, 7, 8, 10 and 11). Each panel is a plain JavaScript canvas with
sliders for the parameters (r, n, T), Play and Step buttons, live readouts and the equation being
illustrated, and the matching rendered video (1080p MP4) beneath it as a fallback. Use the arrow keys,
or the ← → buttons, to move between pages.

It is one static `index.html` with no build step; it also works opened straight from disk.
Equations use KaTeX from a CDN (they fall back to plain text offline).

## What is shown

The logistic map x → r·x(1 − x); the period-doubling cascade and Feigenbaum's δ = 4.669201609…;
the doubling points rₙ found by brute force (bisection on r, classifying each r by iteration, error ∝ c/T)
against the superstable parameters Rₙ found by Newton's method on gₙ(r) = f^(2ⁿ)(½) − ½ with the
derivative carried along the orbit; Aitken's Δ² acceleration; the speed race (Newton reaches brute
force's best 3.17 digits about 1,400× sooner); float64 against 60-digit arithmetic; and the cost per
digit (≈ 2.8× time per extra digit for Newton, more than 10× for brute force).
All numbers come from the group's measured `results.json`, embedded in `data.js`.

## Files

- `index.html`: the page, navigation and fallback videos
- `data.js`: the measured results (results.json)
- `panels/lib.js`: shared canvas and control helpers; `panels/segNN.js`: one panel per slide
- `slides/`: the deck's pages rendered to PNG
- `video/`: the 1080p animation segments

## AI use

The code, the animations and this site were produced with Claude (Anthropic) — Claude Code, on
10 December 2026 — at the group's request. This is documented in the deck's
**AI Documentation Appendix** (slide 13), as the CSC 401/501 syllabus requires.
