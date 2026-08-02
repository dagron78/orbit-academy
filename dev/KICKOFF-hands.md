# KICKOFF — Slice 2: "Hands" (mobile & touch parity)

Self-contained handoff. You do not need to have seen slice 1. **Flag what is wrong in this
spec — do not silently work around it.**

> **The prompt that starts this slice** (paste into a fresh session in `~/Games`):
>
> > Read `dev/KICKOFF-hands.md` and build Slice 2 of the Reach programme — mobile and touch
> > parity for Orbit Academy. Read `README.md`, `dev/PLAN-reach.md` and
> > `dev/PLAN-STATUS-reach.md` first; run the whole suite before you change anything so you
> > know the baseline is green. Work on a branch off `main`, ship `dev/test-mobile.js` with
> > it, verify in a real browser at phone width (serve with `python3 -m http.server 8731` —
> > `file://` is refused by the automation extension), update the README and
> > `PLAN-STATUS-reach.md`, and write `dev/KICKOFF-flight-recorder.md` for the next slice.
> > Don't merge or republish artifacts without asking me.

## Baseline

```bash
cd ~/Games && git log --oneline -3        # front-door merge on top: 31afba3 + its record commit
cd dev && python3 extract-core.py
for t in test-*.js; do echo "== $t"; node $t; done   # every one must end ": ALL PASS" / "ALL PASS"
python3 build-field-guide.py && node test-explain.js
ls test-*.js | wc -l                      # count them; never trust a prose count
```

Read first: `../README.md` (architecture, level schema, the ⚠️ tuned-constants table),
`PLAN-reach.md` §"Slice 2 — Hands", `PLAN-STATUS-reach.md` (contracts + debts R1–R3),
`REVIEW-competitive-2026.md` §G1.

## The problem

`orbit-academy.html`'s only real media query is:

```css
@media (max-width:760px){ #telemetry{display:none}  … }
```

Under 760 px **the entire telemetry panel disappears**. That panel is the instrument the game
teaches with — ALT/VEL/AP/PE/ECC/PERIOD — and on Mission 17 the custom RESIDUAL/TUG/SIGHT rows
*are* the puzzle, so The Invisible Planet is presently unsolvable on a phone by construction.
Meanwhile PhET and NASA Eyes are fully mobile, and Spaceflight Simulator proved a 2D orbital
game is a phone game.

## What to build

1. **A telemetry strip that survives narrow viewports.** Compact, always-visible: ALT, AP, PE
   at minimum, plus whatever custom rows the level defines (do not special-case L17 — read the
   same source the desktop panel reads). Tap to expand to the full table. It must not cover the
   bottom bar or the mission panel.
2. **Touch targets.** The bottom-bar controls and the warp ±  are mouse-sized. 44 px minimum.
3. **Two-finger rotate** (already on the README roadmap). Pinch-zoom and drag-pan exist —
   find them in `INPUT` and follow their shape.
4. **Clear R2 and R3 while you are in here:** verify `chrome=min` in a genuinely narrow
   viewport, and confirm `?journey=3`'s `scrollIntoView` actually scrolls (or replace it).

## Constraints

- **No physics.** If you find yourself in `PHYSICS`, `SIM STEP`, `PREDICTION` or the tuned
  constants, stop — you have taken a wrong turn.
- Do not regress the desktop layout. The design system is a committed single dark theme
  (README §Design system); this slice is about size, not style.
- The labs have their own narrow-viewport rules in that same media query (`#wLesson`, `#wEnergy`,
  `#nSide`…). They hide their tables too. Same judgement applies: a hidden number is a deleted
  lesson.

## Ship with

- `dev/test-mobile.js` → `MOBILE: ALL PASS`. The harnesses stub `window.innerWidth/innerHeight`
  (see any existing suite's `boot()`), so a narrow boot is cheap. **Assert the values, not the
  CSS**: at a phone width, the readouts a level defines must still be reachable in the DOM with
  real numbers in them — an assertion that only checks a class name would pass on a blank strip.
- All suites green, `README.md` updated (its `@media` note and a Hands section), and
  `PLAN-STATUS-reach.md` appended: decisions, new contracts, debts cleared and opened.
- **A real browser check at 390–430 px** — this slice cannot be signed off headlessly. Serve
  with `python3 -m http.server 8731` from `~/Games`; `file://` is refused by the automation
  extension.
- The next kickoff: `dev/KICKOFF-flight-recorder.md` (slice 3), written from what you learn.

## Watch out for

- `UI.showHud(on)` toggles `#telemetry` by inline `style.display` — an inline style beats a
  media query. Whatever you build has to survive that path, not just the CSS cascade.
- `UI.updateHud()` runs at 8 Hz and is the only writer of those values; add rows there rather
  than inventing a second update path that can drift.
- Toasts dedupe on identical text within 4 s (`UI.toast`).
