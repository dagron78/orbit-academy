# KICKOFF — Payoff P6: "The Atmosphere" (the programme's finale, and its only new physics)

Self-contained handoff. You do not need to have seen any earlier slice. **Flag what is wrong in
this spec — do not silently work around it.** Four of the eight slices run so far found their own
kickoff's central claim to be false or its prescription to be the wrong shape
(`PLAN-STATUS-reach.md` §2.5, §2.12, the ordering note in §2.17; `PLAN-STATUS-payoff.md` §2.1,
where the plan asserted a gap the code disproved and the slice shrank to what was really
missing). This one was written by P5's runner, who had no browser and has not flown a single
atmospheric trajectory. Treat its confidence accordingly.

> **The prompt that starts this slice** (paste into a fresh session, in a worktree off `main`):
>
> > Read `dev/KICKOFF-atmosphere.md` and build Payoff P6 — the atmosphere. Read `README.md`,
> > `dev/PLAN-payoff.md` §P6, `dev/PLAN-STATUS-payoff.md` and `dev/PLAN-STATUS-reach.md` first,
> > and run the whole suite before you change anything so you know the baseline is green
> > (`cd dev && python3 extract-core.py && for t in test-*.js; do node $t | tail -1; done` —
> > count them, don't trust a prose count). Work on a branch off `main`. Ship `dev/test-atmo.js`
> > with it, extend `test-play.js` with pilots for every new level, run at least two deliberate
> > mutations and record them failing, update `README.md` and append to
> > `dev/PLAN-STATUS-payoff.md`, and write the next kickoff. Check the real thing in a real
> > browser if you have one; if you are headless, record the browser walk as OWED the way P3
> > and P5 did — do not fake it and do not block on it. Don't merge, push, or republish
> > artifacts without asking me.

## Baseline

**`main` is where you start** — but check what is on it first, because P5 was delivered and may
or may not have been merged by the time you read this.

```bash
git log --oneline -5                     # what is actually at the tip
git status --short                       # expect clean
cd dev && python3 extract-core.py
for t in test-*.js; do echo "== $t"; node $t | tail -1; done   # every one ends ": ALL PASS"
python3 build-field-guide.py && node test-explain.js
ls test-*.js | wc -l                     # 19 on main before P5, 20 with it — COUNT, never quote
```

Read first, in this order: `README.md` (**⚠ Tuned constants** — the table this slice most
endangers — plus **Physics model & conventions**, **Level config schema**, and **The Flight
Recorder**); `PLAN-payoff.md` §P6; `PLAN-STATUS-payoff.md` §2 in full (P5's §2.10–§2.13 are the
most recent worked example of adding a subsystem without disturbing anything);
`PLAN-STATUS-reach.md` §3's contract table, which still binds in its entirety.

**Baseline measurements you will need and should take yourself before touching anything**, so
you can prove afterwards that nothing moved: for every level in `LEVELS`, integrate its
`setup()` state forward a fixed time through the game's own `rk4` and record the final state
vector. That table is the insurance policy for the whole slice — see "The first thing to build".

## What to build

`PLAN-payoff.md` §P6, in its stated order:

1. **One drag model.** `ρ(h) = ρ₀·e^(−h/H)`, per-body constants, per-craft ballistic
   coefficient, applied by the integrator. **Off by default for every existing mission.**
2. **At the Launchpad** — Act IV's opener. A pad start, a countdown with real hold points
   (max-Q computed live from ½ρv², not scripted), then a hand-flown gravity turn to a 200 km
   circular orbit. The grade is the lesson: ideal sideways speed ~7.8 km/s, pad-to-orbit price
   ~9.3–9.6 km/s, and the difference — gravity losses plus drag losses, both live readouts — is
   why rockets pitch over instead of firing Newton's cannonball sideways off the tower.
3. **Aerobraking** — MRO at Mars: trade periapsis drag passes for apoapsis, with the heating
   limit as the corridor.
4. **The ion spiral, the bi-elliptic, DART** — one `LEVELS` entry and one scripted pilot each.
   The bi-elliptic must beat Hohmann only past the radius ratio the test *derives*.

**The one sentence that is the slice:** the newcomer's question — "why don't I start on the
ground?" — becomes answerable the moment drag exists, and is actively mis-taught before then.
In a vacuum the optimal ascent is "turn horizontal immediately"; a pad start today would teach
that, which is why `PLAN-payoff.md` puts the launchpad *inside* this slice and nowhere earlier.

## The first thing to build, before any of the above

**The byte-identity harness.** `test-atmo.js`'s first section should assert that every
pre-existing mission's trajectory is *unchanged* with the drag model shipped — drag off = the
old game, integrated state for integrated state. Write that section, run it against `main`
before you add a line of physics (it will trivially pass), and then keep it passing. It is the
tuned table's insurance and it is much easier to write before there is a bug to find with it.

The knife-edge levels are the ones to watch: L10 Apollo 13 (post-flyby periapsis swings
*thousands* of km per m/s), L11 Slingshot (+2 m/s at perigee = lunar impact, +4 = escape), L12
Mars (±0.5° of lead ≈ ±400,000 km at Mars). A drag term that is 1e-18 instead of exactly zero
will show up there first and nowhere else.

## Constraints

- **The tuned constants do not move.** If a number in README's ⚠ table changes, the slice is
  wrong, not the table. `dev/tune.js` exists if you genuinely need to re-derive one — but the
  correct outcome of this slice is that you never run it.
- **Nothing may cost the zero-friction property**: one file, no build, no accounts, no server,
  runs on a locked-down school Chromebook.
- **The LLM never fakes a trajectory** (campaign doctrine, restated as ground rule 8 in
  `PLAN-payoff.md`). If a beat's physics cannot fall out of the integrator, the beat waits.
  A scripted ascent rail would fail this rule as loudly as anything could.
- **Every new mechanic ships a test that re-derives its claim from scratch.** Terminal velocity
  and decay rates come out of the model's own constants and the integrator must agree; the
  launch corridor is proved at *both* edges (a deliberately shallow pilot burns up, a
  deliberately steep one runs out of Δv).
- **A new screen inherits every screen obligation** (README §Accessibility): `UI.SCREENS`, focus
  in on open, HUD `inert` behind it, ≥44 px controls at a phone width, and **any state you style
  with colour alone must be registered in `SIGNALS` or `test-access.js` §2 fails.** A countdown
  with hold points is a pile of states; expect this to catch you. Give each one a glyph and a
  word.
- **Prose is clamped, never cut** (§2.4 of the Reach status doc).
- **Discoverability ships with the feature**, not after it.

## Watch out for

- **Warp × drag is the trap the plan names and it is real.** `adaptDt` sizes substeps from
  gravity's smoothness (`0.015·√(r³/μ)`, clamped 0.05–60,000 s). Drag in dense air is stiff and a
  60,000 s step through it is nonsense. Do it in the mechanism that already exists — `step()`
  already clamps `dt ≤ 0.35` while burning and already eases warp near a maneuver node — not in a
  second one.
- **The replay contract.** `test-replay.js` §2 requires a recorded schedule, re-flown from
  `setup()` alone, to reproduce the run. A launch flown through drag must re-fly through the
  same drag, which means the model's constants join the physics that §3's μ-shift test watches.
  `flyRecording` is where to look.
- **`flyRecording` now has a second consumer.** P5's designer solver flies reference profiles
  through it (`DSGN.fly` / `DSGN.solve`), and `DSGN.accept` re-flies a shared mission's proof on
  arrival. If drag changes what `flyRecording` does for an *Earth-central, no-rails, engine-on*
  level, every already-shared `?level=` link stops verifying. Designed missions must therefore
  keep drag **off** — `DSGN.build` is the one place to set that, and `test-designer.js` should
  gain an assertion that a designed mission's drag is off, so this cannot be lost quietly.
- **`L.mu` is assigned below the `LEVELS` literal** and any level built at runtime must set its
  own (README §Gotchas). If drag adds a per-level constant, it needs the same treatment and the
  same suspicion.
- **Objective `test()` functions run every physics substep** (up to 3,500/frame). A live max-Q or
  heating readout must be cheap and must not allocate.
- **`extract-core.py` anchors on `'use strict';` and the `/* === GAME STATE` banner.** Anything
  the headless suites must reach lives *above* that banner — which is where `PALETTE`, `SIGNALS`,
  `STRINGS` and now `THE WORKSHOP` all went for the same reason. The drag model belongs in
  `PHYSICS`, which is already above it.
- **A suite that greps the source must strip comments first**, or it passes on its own
  explanatory prose. Keep a `codeOnly` view (every recent suite has one to copy).
- **There is exactly one `requestAnimationFrame` loop** and everything periodic hangs off it
  (§2.15, pinned by `test-access.js` §6). A countdown is periodic; hang it off `frame()`.
- **An inline `style.display` beats a media query** (§2.5), and **a malformed CSS comment
  silently drops the next rule** (§2.14, guarded by `test-mobile.js` §8).
- **Colour tokens go through `PAL`/`PC`, never as literals** (README §Design system);
  `test-access.js` §1b greps both directions.
- **The bottom bar is already ~190 px of a 730 px phone viewport** (debt R5, still open). A
  countdown panel that adds a bar control is in the wrong place.
- **The browser harness, before you lose an hour to it** (§2.22 of the Reach status doc): the
  automated tab reports `document.hidden`, so rAF is frozen (0 frames) and OS-level keys only
  land immediately after a click that raises the window. Drive `frame(t)` with a synthetic
  clock, and put the raising click and the key sequence in one batch. For a narrow viewport use
  a same-origin iframe with `border:none` and reach into it with `contentWindow.eval('…')` —
  `const` declarations are not window properties.

## Ship with

- `dev/test-atmo.js` → `ATMO: ALL PASS`, leading with the byte-identity section above.
- `dev/test-play.js` extended with a scripted pilot per new level, and the README's per-mission
  benchmark table extended with their measured Δv.
- **All suites green** — `ls dev/test-*.js`, counted (20 on a `main` that has P5, plus yours =
  21).
- `README.md` updated (a section per new mechanic; the ⚠ table restated as *unchanged*, which is
  a claim worth making explicitly after a physics slice).
- `PLAN-STATUS-payoff.md` appended, sections numbered "2.x (P6)": decisions, new contracts and
  the test that pins each, debts cleared and opened, and the publish gap in slices.
- **At least two deliberate mutations, recorded failing** (Payoff ground rule; e.g. drag left on
  for an existing mission, or the warp clamp near atmosphere removed).
- **A browser check that is genuinely a check** — fly the launch by hand to orbit, then fly it
  too shallow and too steep and confirm both corridor edges are real. If you are headless,
  record it as OWED the way `PLAN-STATUS-payoff.md` §2.15 does, and add it to the debt table.
- The next kickoff. After P6 the plan's six slices are done, so the honest next document is
  either a P0 publish-gate checklist or a retrospective naming what is left: debts R5, R6, R9
  (Charlie's decision), R10, R11, R16, R17, R18 and whatever P4 has not cleared.

## What P5 learned that is worth carrying into P6

- **Building the insurance first pays.** P5's suite judged the spec independently of the game's
  own judge (`test-designer.js` §3 re-implements the objective semantics from `elements()`), and
  that is the only reason "the game agrees with itself" means anything. The byte-identity harness
  is P6's version of the same move — write it first.
- **State a claim you can support, and only that.** P5's solver says "a reference pilot completed
  this on 402 m/s", never "this level is possible". P6 has the same temptation in the corridor:
  "too shallow burns up" is supportable by flying it; "the corridor is 3.2° wide" is not, unless
  you sweep it.
- **A test that asserts the wrong physics passes for the wrong reason.** P5's first version of
  the cost assertion required the solver to match a textbook Hohmann and failed — because the
  mission never asked for a circular orbit, and the solver was right. The fix was to re-derive
  what the mission actually costs. Expect the same shape of error around gravity losses.
