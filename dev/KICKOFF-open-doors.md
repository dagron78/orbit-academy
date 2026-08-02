# KICKOFF — Slice 5: "Open Doors" (accessibility, then string extraction)

Self-contained handoff. You do not need to have seen slices 1–3. **Flag what is wrong in this
spec — do not silently work around it.** Two slices running have found their own kickoff's
central claim to be false or its prescription to be the wrong shape
(`PLAN-STATUS-reach.md` §2.5, §2.12). This one was written by the same hand.

> **The prompt that starts this slice** (paste into a fresh session in `~/Games`):
>
> > Read `dev/KICKOFF-open-doors.md` and build Slice 5 of the Reach programme — the
> > accessibility pass, then string extraction. Read `README.md`, `dev/PLAN-reach.md` and
> > `dev/PLAN-STATUS-reach.md` first; run the whole suite before you change anything so you
> > know the baseline is green. Work on a branch off `main`, ship `dev/test-access.js` with
> > it, and check the real thing in a real browser — keyboard-only through a whole mission,
> > and the colour-blind palette on the readouts that carry meaning by colour. Serve with
> > `python3 -m http.server 8731`; `file://` is refused by the automation extension, and
> > Chrome here is stuck fullscreen so use a same-origin iframe for any narrow viewport.
> > Update the README and `PLAN-STATUS-reach.md`, and write `dev/KICKOFF-workshop.md` for the
> > next slice. Don't merge, push, or republish artifacts without asking me.

## Why this one is out of numerical order

`PLAN-reach.md` says slices 4–7 are independent and reorderable, and that **5 is the gate for
any school adoption and should not slip past 6**. Slice 4 ("Show In The Well") is a nice-to-have
that shares machinery with debt R7; this is the one with a deadline attached to it. If Charlie
would rather have slice 4 first, that is his call, not yours — but say so rather than silently
reordering.

## Baseline

```bash
cd ~/Games && git log --oneline -3
git branch -a                            # `flight-recorder` may be unmerged — see below
cd dev && python3 extract-core.py
for t in test-*.js; do echo "== $t"; node $t; done   # every one must end ": ALL PASS" / "ALL PASS"
python3 build-field-guide.py && node test-explain.js
ls test-*.js | wc -l                     # 16 as of slice 3 — count them; never trust a prose count
```

Read first: `../README.md` (**Design system** — the colour tokens are the subject of half this
slice — plus Explain Mode, Hands, and The Flight Recorder), `PLAN-reach.md` §"Slice 5",
`PLAN-STATUS-reach.md` (contracts, and debts R4–R8).

**Check whether slice 3 is merged.** If `main` has no `dev/test-replay.js`, ask Charlie whether
to branch off `flight-recorder` instead — this slice touches the same result screen and the
same three lab panels.

## What to build

`PLAN-reach.md` §"Slice 5" lists: focus order and visible focus rings, `aria-live` on telemetry,
a colour-blind-safe palette variant and an optional high-contrast theme, `lang`, and
`prefers-reduced-motion` extended past the toast animation. Then string extraction.

**The one that matters most, and the reason the slice exists:** *meaning currently rides on
amber-vs-cyan.* Objective ticks are green, failures red, Δv amber, trajectories cyan, and on
L17 the whole TUG readout is a colour-coded state. A player with deuteranopia is reading a
different game. Everything else on the list is table stakes; this is the part that changes who
can play.

Suggested order, most load-bearing first:

1. **Never colour alone.** Every state that is currently signalled by colour must also carry a
   glyph, a word, or a shape. Much of the game already does this (`✓`/`◻` on objectives,
   `▲`/`▼`/`◉` on TUG) — find what does not. This is a substantive change and worth doing
   before any palette work, because it is what makes the palette a preference rather than a
   requirement.
2. **Keyboard.** Focus order, visible focus rings (`:focus-visible` already exists in one
   place — extend it), and a keyboard path to everything reachable by mouse. The flight
   controls are already keyed; the screens and the new 🔗 LINK controls may not be.
3. **`aria-live` on telemetry** — but read the note below before wiring it to `updateHud`.
4. **`lang`, `prefers-reduced-motion`** past the toast animation to the starfield and particles.
5. **The palette variant and high-contrast theme**, persisted in `SAVE` beside `muted`/`explain`.
6. **String extraction** — *not* a translation project, just no longer making one impossible.

## Constraints

- **No physics.** If you are in `PHYSICS`, `SIM STEP`, `PREDICTION` or the tuned constants,
  stop.
- **The dark theme is a committed design** (README §Design system), not an omission. A
  high-contrast theme is an *option*, not a replacement, and the default must not move.
- **Nothing may cost the zero-friction property**: one file, no build, no accounts.
- Prose is clamped, never cut (§2.4). If accessibility work needs to hide something, it hides
  it behind a disclosure, not a deletion — the same rule slices 1 and 2 both landed on.

## Ship with

- `dev/test-access.js` → `ACCESS: ALL PASS`. **Assert the semantics, not the styling.** The
  stub DOM has no stylesheet and cannot tell you a focus ring is visible — see §2.8 for what
  that means in practice. What it *can* assert: that every interactive element is reachable and
  labelled, that no state is distinguishable only by a colour token, that `aria-live` regions
  say what changed, and that the string table covers every user-facing string.
- All suites green (`ls dev/test-*.js` — 16 as of slice 3), `README.md` updated, and
  `PLAN-STATUS-reach.md` appended: decisions, new contracts, debts cleared and opened.
- **A real browser check that is genuinely a check.** Fly a whole mission with the mouse
  unplugged — keyboard only, from the title screen to the result card and out again. That is
  the test; a screenshot of a focus ring is not.
- The next kickoff: `dev/KICKOFF-workshop.md` (slice 6, the mission designer), written from
  what you learn.

## Watch out for

- **`UI.updateHud()` runs at 8 Hz and now feeds two consumers** (the desktop table and the
  phone strip, from one `rows` array — README §Hands). An `aria-live="polite"` region wired to
  something that changes eight times a second will make a screen reader unusable. Throttle it,
  or scope it to values that change meaningfully, and *test what it actually announces*.
- **An inline `style.display` beats a media query**, and this file writes a lot of them. See
  §2.5 for the rule that shipped for months doing nothing.
- **A malformed CSS comment silently drops the next rule** — §2.14. You will be writing a lot
  of CSS. `test-mobile.js` §8 guards it; keep that guard passing rather than working around it.
- **There is exactly one `requestAnimationFrame` loop** and everything periodic hangs off it
  (§2.15). A second one silently replaces the first in the stub harnesses.
- **The bottom bar is already ~190 px of a 730 px phone viewport** (debt R5). If accessibility
  adds a control, measure what it costs at 390 px. Anything positioned relative to a bar reads
  `--barH`, never a literal.
- **Colour tokens live in `:root`** and are used by both CSS and canvas drawing code. A palette
  variant that only swaps the CSS will leave every trajectory, marker and body sprite on the old
  colours. Grep for the literal hex values as well as the `var(--…)` uses.
- Toasts dedupe on identical text within 4 s (`UI.toast`).
- To see the game at a phone width when Chrome will not resize, load a same-origin page and
  build an iframe at 390 px. **The eval does not force a paint**, so the iframe's
  `requestAnimationFrame` may not have ticked and every readout will measure empty — screenshot
  first, or drive the loop by hand. See `PLAN-STATUS-reach.md` §2.9.
