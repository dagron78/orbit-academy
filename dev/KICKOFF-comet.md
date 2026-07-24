# Kickoff: "The Comet" — Slice 4 of "A Brief History of Falling"

You are an Opus session inheriting **zero** conversation context. Everything you need is
in this file and the docs it names. Read, in order:

1. `~/Games/README.md` — architecture handoff (File map, The Journey, The Wanderer,
   Level config schema, Tuned constants, Gotchas).
2. `~/Games/dev/PLAN-brief-history-of-falling.md` — campaign vision and ground rules.
   The act structure is FIXED.
3. `~/Games/dev/FACTCHECK-narrative-pass.md` — the prose is fact-checked to final voice;
   hold any text you add to the same standard (attested claims only).

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -3
# expect a clean tree. Slice 3 ("The Wanderer") delivered on branch `wanderer`.
# If Charlie merged it, branch `comet` off main; otherwise branch off `wanderer`.
# Ask git, not this doc — this repo has had concurrent sessions commit mid-task.
# Commit promptly; check git log before and after long edits.
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && python3 build-field-guide.py && node test-explain.js && \
  node test-hole.js && node test-kepler.js && node test-journal.js && \
  node test-node.js && node test-journey.js && node test-wanderer.js
# all 11 suites must print their ALL PASS line before you begin
```

Whole-file syntax gate (run after every edit session):

```bash
cd ~/Games && node -e "const fs=require('fs');fs.writeFileSync('/tmp/whole.js',\
fs.readFileSync('orbit-academy.html','utf8').match(/<script>\n([\s\S]*)<\/script>/)[1])" \
  && node --check /tmp/whole.js
```

## Your mandate

Build Act III's opener: **Halley's wager**. An engine-less, sun-central story level where
the player rides a real high-eccentricity ellipse, watches Kepler's second law draw itself
(the comet screams through perihelion and crawls for decades at aphelion), reads their own
PERIOD off the telemetry, **commits to a return date before they can see it**, then warps
and is right.

This is the campaign's spine — prediction — in its purest form. Halley never saw his comet
return. He computed when it would, said so in print, and died sixteen years too early.

### The open design decision — SETTLED. Implement this; do not re-litigate.

Real Halley's 75.3-year period does not fit the current warp ladder in reasonable real
time. Per the plan, the Slice 3 session had to settle this. **The decision: keep real
Halley and add one rung to the top of the global ladder, gated by per-level `warpMax`.**

```js
// CONSTANTS section
const WARP_LADDER=[1,5,25,100,500,2500,10000,50000,250000,1000000,5000000,25000000];
//                                                                   ^^^^^^^^ new
```

Why this is safe, and how to prove it:

- The ladder is global but `warpLadderMax(L)` walks **down** from the top until
  `WARP_LADDER[i] <= L.warpMax`, so a level can only reach rungs its own `warpMax`
  admits. **The largest `warpMax` in the game today is 1,000,000 (L12, the Mars
  window).** Every existing level therefore uses exactly the prefix it used before, and
  the new rung is unreachable from all of them.
- 25,000,000 continues the ladder's existing ×5 pattern (…, 1e6, 5e6, 25e6).
- Add an explicit assertion to `test-play.js` (or `test-journey.js`) that pins this:
  *no level other than the comet has a `warpMax` that admits the new top rung.* That
  turns "invisible to missions" from a claim into a test. The existing scripted pilots
  flying all 14 missions are the second line of defence.

**Measured, not assumed** (Slice 3 ran this against the game's own `rk4`/`adaptDt` from
`dev/core.js`; re-run it if you doubt it):

| | |
|---|---|
| Halley elements used | a = 17.833 AU, e = 0.9671, r_p = 0.586 AU, r_a = 35.08 AU |
| Kepler period from that a | **75.31 yr** (2.3766e9 s) |
| Speed at perihelion / aphelion | 54.57 km/s / 0.9116 km/s |
| Substeps for one full orbit | 40,459 |
| `adaptDt` range over the orbit | 33,797 s (perihelion) … 60,000 s (the clamp, at aphelion) |
| Period error after one revolution | **0.001%** |
| Element drift after one revolution | a: −0.0000%, e: −0.000000 |
| Wall clock for a full orbit at 25,000,000× | **95 s** |
| Substeps per 60 fps frame at 25,000,000× | 7 (aphelion) … 12 (perihelion) |

So: the integrator handles e = 0.967 without breaking a sweat, and 95 seconds for a
75-year orbit is good pacing rather than a compromise — most of it is the aphelion crawl,
which *is* the lesson. 12 substeps/frame is nothing (the README's high-warp worry mark is
~3,500).

Do **not** invent a fictional comet, and do not substitute a shorter-period real one
(2P/Encke at 3.30 yr would fit the existing ladder, but Act III's chapter card and the
Journal card are Halley, and the act structure is fixed).

### Two hard constraints found while settling this. Design *with* them.

**1. The prediction line cannot draw the return, and that is the best thing about it.**
`predict()` is hard-capped at `steps<1600` with `dt` clamped to ≤90,000 s — a ceiling of
1.44e8 s ≈ **4.6 years**, about 6% of Halley's orbit. No value of `predHorizon` or
`predC` changes this. Do **not** raise the cap: it is shared by every mission.

Make it the pedagogy. The cyan line shows the outbound leg dwindling into the dark and
then simply stops. You cannot *see* the return. You have to **compute** it — which is
exactly the position Halley was in, and exactly what the predict-card asks you to commit
to. Say so in the brief. This constraint is a gift; take it.

**2. `fmtDur` tops out in days.** A 75.3-year period renders as `27502d 07h` in the stock
PERIOD row and in MISSION TIME on the result card. Do not edit `fmtDur` — it is shared by
every readout in the game. Instead use the level's own `hud?(S,L)` hook (see the Level
config schema in the README) to add a custom row, e.g.
`['YOUR PERIOD', (o.T/(365.25*86400)).toFixed(1)+' YEARS']`, computed from `elements()`.
Purely additive, zero blast radius.

### The spec

- **Sun-central, engine-less.** `central:SUN_CENTRAL`, `rails:[]` (no third bodies
  needed — a comet's ellipse is a two-body problem and keeping it clean makes the
  Kepler-sketch lesson exact). `dv:0`, `accel:0`, `free:true`, `stars:[1e9,1e9]`.
  `warpMax:25000000`, `sunMin` set well inside 0.586 AU so a perihelion pass cannot
  trip the "lost to the Sun" fail.
- **Start at or just before perihelion**, so the player's first seconds are the fastest
  the comet ever moves, and the crawl is earned. Set up from the real elements via
  vis-viva; do not hand-tune a state vector.
- **Fly it retrograde.** Real Halley orbits backwards relative to the planets
  (inclination 162.3°). The 2-D sim supports this for free — give it negative angular
  momentum and it runs clockwise. It costs nothing and it is true. **Verify the Kepler
  sketch signs its swept area correctly for a clockwise orbit** — `KEP` has only ever
  seen counter-clockwise orbits, so this is genuinely untested. If it breaks, fix the
  sign in `KEP` (and cover it in `test-kepler.js`), or flag it and fly prograde with the
  inclination noted as a stated model limit. Do not ship a silently wrong area sketch.
- **Kepler sketch ON for this level.** `KEP.on` is global and persisted as
  `SAVE.data.kepler`. Add a level flag (e.g. `kepler:true`) honoured in `startLevel`,
  and **restore the player's previous setting in `endLevel`** — do not silently
  overwrite their saved preference by forcing it on. Cover the restore in a test.
- **Predict-first card — Halley's wager.** Reuse the predict-card pattern
  (`WELL.buildPredict` / `HOLE.buildPredict`, `#hPredict` styles, comma-extended
  selectors — `WAND` added `#nPredict` to those same selector groups, follow that).
  The commitment is a *return date*: the player reads PERIOD, commits, then warps.
  Commit before the sim shows you.
- **Objectives** should be pure-state where possible (only `S` + `elements`, no `G.cam`
  or warp references) so they run headlessly — `test-tutorial.js` asserts this pattern
  for the Basics lessons and it is the reason scripted pilots work. Suggested shape:
  reach aphelion (sticky), then return to perihelion — i.e. actually complete one orbit.
- **Journal card: Edmond Halley** (1656–1742). Attested quote only. The line usually
  cited is from the *Synopsis of the Astronomy of Comets* (1705) about impartial/candid
  posterity acknowledging an Englishman discovered it — **the wording differs between
  editions and translations, so verify before you print it**, or pick another attested
  line. Wire the unlock the way the others are (`JRNL.MISSION_CARDS` in `endLevel`, or
  an explicit `JRNL.unlock` in the level flow). Journal is currently 16 cards; this
  makes 17 — `test-journal.js` pins the count and the unlock-path set, update both
  intentionally.
- **Field Guide** — consider a `comets` section (eccentricity in the extreme, the
  aphelion crawl, why a period follows from a alone). A guide section without a registry
  anchor is fine (like `falling` and `retrograde`); if you add EXPLAIN entries instead,
  `build-field-guide.py` fails the build when an anchor lacks a section, and
  `test-explain.js` enforces registry↔guide↔HTML consistency. Note that `test-explain.js`
  also asserts every registry `row` label exists as a **main-HUD** readout — a row that
  only appears in a custom `hud()` will need care.

### Where it goes

- **Replace the placeholder at `JOURNEY.ACTS[2].beats[0]`** — currently
  `{kind:'coming',patch:'☄️',label:'The Comet',sub:'HALLEY · PREDICTED 1705, RETURNED 1758 · COMING SOON'}`.
  Swap it for `{kind:'level',n:…}`. Act III's other placeholder (The Invisible Planet,
  Slice 5) stays.
- **Never renumber missions.** `n` values 1–14 are load-bearing; 15 is the sandbox. Give
  the comet a fresh `free:true` number (16 is the natural next) and append the `LEVELS`
  entry after the sandbox — the grid renders in array order. The NEXT button looks up
  `n+1` and finds nothing, so it hides itself; that is correct, the Journey sequences
  the campaign, not `n`-arithmetic.
- `test-journey.js` asserts **every playable level except the sandbox appears in the
  Journey exactly once** — your new level must be in the Journey, and it will be. It
  also pins the `coming` placeholder count (3 today → 2 after you ship). Update those
  expectations intentionally; do not relax them.

### Test coverage (required — nothing ships without it)

- **A scripted pilot in `test-play.js`.** Story levels get pilots too — this is the
  house rule, and `test-play.js` drives the game's own integrator and level data rather
  than a copy. The pilot should fly a full orbit engine-less and assert the objectives
  complete. Add the benchmark row to the README table (Δv 0).
- Assert the physics is real, not staged: measured period matches `2π√(a³/μ)` to well
  under 1%, the orbit closes (a and e stable after one revolution), and the Kepler
  sketch's slices are equal within tolerance on an e≈0.967 ellipse — that last one is a
  much harder test of the sketch than the e≈0.6 case `test-kepler.js` uses today, and
  it is worth having.
- Assert the warp rung is gated: the comet can reach 25,000,000× and **no other level
  can**.
- Assert completion persists (`SAVE.data.done['l16']`) and the journal card unlocks.
- Assert the Kepler-sketch preference is restored after the level.

### Discoverability (binding — see plan rule 4)

No feature ships without its affordance. This level's whole experience is *waiting*, so
the teaching has to carry it: objective labels that name what to watch ("watch the sketch
— equal areas, wildly different shapes"), a briefing tip that says outright *the cyan line
will stop before the return; read PERIOD instead*, and a warp affordance that makes clear
the top rung exists here and nowhere else. A player who does not discover 25,000,000× will
sit through a 40-minute aphelion. Consider a one-time `HINTS.show` on first entry.

## Ground rules (from the plan — binding)

1. Full suite before AND after; all 11 (soon 12, if you add a suite) must print ALL PASS,
   plus the whole-file `node --check` gate above.
2. **Never** touch the PHYSICS section, tuned mission constants, or mission `n` values
   1–14. New story levels are `free:true` story beats — **never renumber missions**; the
   Journey screen, not `n`-arithmetic, sequences the campaign. The one shared-code change
   this slice is authorised to make is appending the ladder rung; anything else shared
   (`fmtDur`, `predict()`'s cap) is off limits — design around it, as specified above.
3. `<meta charset="utf-8">` stays the first line. Single self-contained file, no external
   assets.
4. Every new feature ships WITH its discoverability and WITH its test coverage.
5. Historical claims and quotes must be attested — the whole game meets this bar
   (`FACTCHECK-narrative-pass.md`); don't lower it.
6. Commit promptly on your feature branch; Charlie merges/republishes. Do NOT republish
   artifacts.
7. End by writing the next slice's kickoff.

## Facts you'll need (checked during Slices 2–4)

- **Halley (1P/Halley):** a = 17.833 AU, e = 0.9671, perihelion 0.586 AU, aphelion
  35.08 AU, period 75.3 yr, retrograde (inclination 162.3°). The three numbers are
  mutually consistent — a = (r_p+r_a)/2 and T = a^1.5 yr both check out, so derive
  rather than hard-code where you can.
- **The wager:** Halley applied Newton's methods to the comet of 1682, recognised it as
  the same visitor recorded in 1531 and 1607, and published in the 1705 *Synopsis
  Astronomia Cometicae* that it would return around 1758. It was first re-sighted on
  25 December 1758; perihelion followed in March 1759. Halley died in 1742 — sixteen
  years before the return. Nobody argued seriously with the *Principia* afterwards.
  (All verified in Slice 2; the Act III chapter card already tells this story, so the
  beat should **dramatize it, not repeat its text**.)
- Act III's chapter card also covers Euler/Lagrange and Le Verrier — leave those to the
  L-points material and Slice 5.
- The Wanderer (Slice 3) established the house pattern for a sun-central teaching beat:
  real rails, everything on screen derived from one state, stated model limits on canvas,
  and a test that re-derives the physics independently of the feature. Read `WAND` and
  `dev/test-wanderer.js` before you start — the Kepler-sketch-on-a-real-ellipse idea is
  the same shape of problem.

## Verification

- All 11 existing suites green + your new coverage.
- `python3 build-field-guide.py` after any guide edit; `node --check` the whole script.
- `test-journey.js` asserts every non-`coming` beat resolves, chapter prose stays
  >400 chars, and the placeholder count — your beat swap changes its expectations;
  update the test intentionally, don't relax it.
- `test-journal.js` pins the card count (16 → 17) and the unlock-path set.

## Delivery

1. Commit(s) on your branch. No merge, no artifact republish.
2. Update `~/Games/README.md`: the new level's section, the Journey placeholder count
   (2 remaining), the benchmark table row, the `WARP_LADDER` change and why it is safe,
   and the suite list if you add a suite.
3. **Write `dev/KICKOFF-invisible-planet.md`** for Slice 5 (Fable 5 — "The Invisible
   Planet", Le Verrier/Neptune, the hardest new mechanic in the campaign). Per the plan
   it needs: a hidden real rails body (undrawn until found), a drift/residual readout,
   an honest localization mechanic (the drift must come from the real integrator —
   nothing scripted), coaching fail paths, and the Le Verrier journal card (Arago's
   attested "he discovered a star with the tip of his pen"). Include baseline commands,
   the ground-rules block, the placeholder location (`JOURNEY.ACTS[2].beats[1]` — verify
   the index after your own beat swap), the `free:true`/never-renumber note, the
   scripted-pilot requirement, and "flag what's wrong in this spec instead of silently
   working around it."
4. Report: what you built, test counts, and **anything in THIS spec that turned out
   wrong — flag it, don't silently work around it.** In particular, if the retrograde
   Kepler sketch or the `warpMax` gating behaves differently from what is asserted above,
   say so plainly; those claims were measured on the Slice 3 build and the repo moves.
