# Kickoff: "The Invisible Planet" — Slice 5 of "A Brief History of Falling"

You are a Fable 5 session inheriting **zero** conversation context. Everything you need is
in this file and the docs it names. Read, in order:

1. `~/Games/README.md` — architecture handoff (File map, The Journey, **The Comet**,
   The Wanderer, Level config schema, Tuned constants, Gotchas).
2. `~/Games/dev/PLAN-brief-history-of-falling.md` — campaign vision and ground rules.
   The act structure is FIXED.
3. **`~/Games/dev/PLAN-STATUS.md`** — the plan's living companion: what is shipped, the
   decisions earlier slices made that the plan could not anticipate, the **contracts now
   load-bearing** (§3) and the **open debts** (§4). Sections 2.1, 3.5, 5 and 6 are aimed
   directly at you. **Update it as part of your delivery.**
4. `~/Games/dev/FACTCHECK-narrative-pass.md` — the prose is fact-checked to final voice;
   hold any text you add to the same standard (attested claims only).

This is **the hardest new mechanic in the campaign**. Budget accordingly, and read the
"What Slice 4 learned" section — several of the hooks you need already exist.

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -3
# expect a clean tree. Slice 4 ("The Comet") delivered on branch `comet`.
# If Charlie merged it, branch `invisible-planet` off main; otherwise branch off `comet`.
# Ask git, not this doc — this repo has had concurrent sessions commit mid-task.
# Commit promptly; check git log before and after long edits.
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && python3 build-field-guide.py && node test-explain.js && \
  node test-hole.js && node test-kepler.js && node test-journal.js && \
  node test-node.js && node test-journey.js && node test-wanderer.js && node test-comet.js
# all 11 suites must print their ALL PASS line before you begin
# (count them: the 11 test-*.js files in dev/. KICKOFF-comet.md said "11" when there
#  were only 10 — verify against `ls dev/test-*.js`, don't trust a prose count.)
```

Whole-file syntax gate (run after every edit session):

```bash
cd ~/Games && node -e "const fs=require('fs');fs.writeFileSync('/tmp/whole.js',\
fs.readFileSync('orbit-academy.html','utf8').match(/<script>\n([\s\S]*)<\/script>/)[1])" \
  && node --check /tmp/whole.js
```

## Your mandate

Build Act III's closer: **Le Verrier's detective story**. A survey orbit in the outer
solar system drifts off its computed path. The drift is real — it comes from a body that
is *in the simulation and pulling on you* but is **not drawn**. The player measures the
residual, works out where the perturber must be, aims at empty sky, and the planet is
there.

This is the campaign's spine — prediction — turned inside out. Halley predicted a *date*.
Le Verrier predicted a *place*, for an object nobody had ever seen, and was right to
within a degree on the first night of looking.

### Where it goes

- **Replace the placeholder at `JOURNEY.ACTS[2].beats[1]`** — currently
  `{kind:'coming',patch:'🖋️',label:'The Invisible Planet',sub:'LE VERRIER · NEPTUNE · 1846 · COMING SOON'}`.
  Act III's beats are now `[{kind:'level',n:16}, {that placeholder}]`, so **index 1 is
  correct** — but verify it yourself before editing; do not trust this line.
- **Never renumber missions.** `n` values 1–14 are load-bearing; 15 is the sandbox; 16 is
  The Comet. Give this beat a fresh `free:true` number (**17** is the natural next) and
  append the `LEVELS` entry after L16 — the grid renders in array order. The NEXT button
  looks up `n+1`, finds nothing and hides itself; that is correct.
- `test-journey.js` asserts every playable level except the sandbox appears in the Journey
  exactly once, and **pins the `coming` placeholder count (2 today → 1 after you ship)**.
  Update that expectation intentionally; do not relax it.

## What Slice 4 learned — read this before designing

Slice 4 (The Comet, L16) shipped an engine-less sun-central story level at 0.6–35 AU. Most
of the outer-solar-system groundwork you need is therefore already laid, and a few traps
are already mapped.

**Hooks that now exist (all additive, all default-inert):**

| Hook | What it does | Why you care |
|---|---|---|
| `WARP_LADDER` top rung **25,000,000×** | gated by per-level `warpMax`; `warpLadderMax` walks down from the top | An 84-year Uranus orbit is ~106 s of wall clock at this rung. **The rung you need already exists — you do not have to add one.** |
| per-level **`zoomMin`** (default `1.5e-6`) | camera zoom floor | The old shared floor put half-screen at 2 AU. You cannot frame a 20–30 AU survey without this. L16 uses `6e-8`. |
| per-level **`kepler:true`** + `KEP.restorePref()` | forces the equal-areas sketch on, `endLevel` hands the player's saved setting back | Use it if the sketch helps; the restore contract is tested, don't break it. |
| optional **`L.resultStat(S,L) -> [label,value]`** | one extra row on the success card | `fmtDur` still tops out in days. A 165-year Neptune period reads as `60193d`. Use `resultStat` and custom `hud()` rows; **do not edit `fmtDur`.** |
| **`L.predict {q,choices,good,bad}`** + `UI.buildPredict` | predict-first card in the mission panel, sharing the labs' CSS | Le Verrier's wager is the obvious use: commit to *where* before you look. |
| `L.rings [{r,w,label}]` | dashed reference circles with labels | L16 draws Earth/Jupiter/Neptune orbits this way. Decoration only — no `mu`, no perturbation. |

**Traps Slice 4 mapped but did not have to solve. A hidden rails body leaks through all
four of these — check every one:**

1. **`render()` draws an orbit circle for every entry in `L.rails`**, unconditionally,
   before it draws any body (`for(const b of L.rails){ ... ctx.arc(ox,oy,b.orbitR*z ...)`).
   A hidden planet's *orbit* would be on screen from frame one.
2. **`drawBody`** is likewise called for every rail, and labels it with `b.name`.
3. **`focusList()`** pushes every rail `key` into the camera-focus cycle — pressing **F**
   would announce the planet by name before it is found.
4. **`dominant()`** re-points the telemetry panel (and the Ap/Pe reference) at any rail
   whose `soi` contains the ship, and `UI.updateHud` writes `ORBIT · <NAME>` into
   `#telTitle`. Also check `predict()`'s `caBodies`/CA markers and `soiShow`.

The natural shape is one flag (`b.hidden`, cleared when the player finds it) honoured at
all four sites. That is more shared-render surface than Slice 4 touched — **it is
authorised here**, because the mechanic cannot exist without it. Keep it to a flag that is
`undefined` for every existing rail, and cover the leak points in your suite: a test that
asserts the hidden body appears in *none* of the render calls, the focus list, or the HUD
until found is exactly the test that makes this mechanic honest.

**The drift must come from the real integrator — this is free.** `accelAt` already sums the
third-body term *including the indirect (tidal) term* for every rail with a `mu`. Give the
hidden planet its real `mu` and it perturbs the survey orbit correctly with no new physics
whatsoever. **Nothing about the drift may be scripted, keyframed, or curve-fitted.**

**For the residual readout, there is an existing precedent: `ghost:true` on Basics 2**
(Galileo's dropped ball). It integrates a second body with the same `rk4` inside the
level's own `tick`, keeps it in `S.flags`, and renders it with a live tag. The honest
residual is the same trick: carry a twin state integrated against a level object whose
rails exclude the perturber, and display the separation. Then the number on screen *is*
"observed minus predicted", computed twice by the same integrator — which is precisely
what Le Verrier had, and it will survive any reviewer.

**A warning about `test-comet.js`.** It asserts that **no level other than L16 can reach
the 25,000,000× rung**, and that no level other than L16 sets `zoomMin`. If your level
legitimately needs either — and it probably needs both — **that suite will fail, by
design.** Update those two assertions deliberately (widen them to "only these story
levels", keep them pinning that no *mission* can), and say so in your report. Do not
delete them.

### The spec

- **Sun-central**, outer solar system. A survey craft on a well-determined orbit; a real
  rails body it cannot see; a modest `dv` for the aiming/observing manoeuvre if your
  mechanic needs one. Real elements throughout, derived not hand-tuned (see The Comet's
  `HAL_*` constants for the pattern: type in the published radii, derive everything else).
- **A hidden real rails body**, undrawn until found, per the four leak points above.
- **A drift / residual readout** — the observed-minus-predicted number, produced by the
  integrator, updated live. This is the level's central instrument; make it the thing the
  player reads, the way `YOUR PERIOD` is on The Comet.
- **An honest localization mechanic.** Design freedom here, and it is the hard part. The
  bar: the player's answer must be *derived from the residual*, and a wrong answer must be
  wrong for a real reason. Do not settle for "point at the glowing arrow".
- **Coaching fail paths.** `fail(S,L)` returning a player-facing lesson, in the house
  voice — see L12's sun-min message and L13's saddle message. A miss should teach the
  method, not scold.
- **Objectives should be pure-state where possible** (only `S` + `elements`, no `G.cam` or
  warp references) so they run headlessly — this is why scripted pilots work.
- **Journal card: Urbain Le Verrier** (1811–1877). Journal is **17 cards** after Slice 4;
  this makes 18. `test-journal.js` pins the count, the unlock-path set, and the
  `10 / 17` count string — update all three intentionally. Wire the unlock through
  `JRNL.MISSION_CARDS` in `endLevel`, as L16 does.
- **Field Guide** — a `perturbation` / `residuals` section is the natural addition. A guide
  section without a registry anchor is fine (`falling`, `retrograde`, `comets`' siblings);
  if you add EXPLAIN entries, `build-field-guide.py` fails the build when an anchor lacks a
  section. Note that `test-explain.js`'s "every registry `row` label exists as a HUD
  readout" check scans the whole file for `['LABEL',` — custom `hud()` rows satisfy it
  fine (L16's `YOUR PERIOD` does), so that constraint is looser than earlier kickoffs
  feared.

### Facts you'll need — **VERIFY THESE, they are NOT checked**

Slice 4's kickoff handed over Halley's elements as measured, and they held. These have
**not** been through the same process. Check them against JPL/IAU before printing any of
them, and correct this list in your own report:

- **Neptune:** a ≈ 30.07 AU, period ≈ 164.8 yr, R ≈ 24,622 km, GM ≈ 6.8365e6 km³/s².
- **Uranus:** a ≈ 19.19 AU, period ≈ 84.0 yr, R ≈ 25,362 km, GM ≈ 5.7940e6 km³/s².
- The game has `MU_MARS` but no `MU_NEP`/`MU_URA`; you will be adding constants.
- **The history** (the Act III chapter card already tells this story — **dramatize it, do
  not repeat its text**): Uranus, found by Herschel in 1781, kept drifting off its computed
  path. Le Verrier treated the error as a signal, computed where an unseen planet had to
  be, and mailed the position to Johann Galle in Berlin. Neptune was found the first night
  of looking, within a degree. John Couch Adams reached similar results independently in
  England and was not acted on — **say so; the shared-credit story is part of the history
  and the campaign does not flatter anybody.**
- **The Le Verrier quote** the plan names is Arago's: *"he discovered a star with the tip
  of his pen"*. Treat it the way Slice 4 had to treat Halley's: **the wording varies
  between translations**, so verify a specific attributable form and attribute the
  translation, or pick another attested line. Slice 4's Halley card is a worked example of
  quoting only the fragment you actually verified.
- Act III's chapter card also covers Halley and Euler/Lagrange — those are spoken for.

### Test coverage (required — nothing ships without it)

- **A scripted pilot in `test-play.js`.** Story levels get pilots too — this is the house
  rule, and `test-play.js` drives the game's own integrator and level data rather than a
  copy. Append a benchmark row to the README table.
- **Your own suite** (`test-invisible-planet.js` → suite 12), modelled on `test-comet.js`:
  half A re-derives the physics *independently of the level config*, half B boots the whole
  page in a stubbed DOM and drives the real `requestAnimationFrame` loop. `test-comet.js`
  is the cleanest template in the repo for this shape.
- **Assert the drift is real, not staged:** compute the expected perturbation independently
  (two integrations, with and without the perturber's `mu`) and require the level's
  readout to agree. A hand-drawn drift must not be able to pass.
- **Assert the planet is genuinely hidden** until found — absent from the rails-orbit
  circles, from `drawBody`, from `focusList()`, and from the HUD/`dominant()`.
- **Assert the localization mechanic is honest:** a wrong aim fails, the right aim
  succeeds, and the right aim is the one the residual points to.
- Assert completion persists (`SAVE.data.done['l17']`) and the journal card unlocks.

### Discoverability (binding — see plan rule 4)

No feature ships without its affordance. This level asks the player to *do arithmetic on a
residual*, which is the least intuitive thing the campaign has ever asked. Carry it:
objective labels that name the method, a briefing tip that walks the first measurement, a
one-time `HINTS.show` on first entry, and a readout that is impossible to miss. Assume the
player has never heard the word "residual". Slice 4's lesson, and Charlie's standing
feedback, is that capability outruns intuitiveness — ship the teaching *with* the feature.

## Ground rules (from the plan — binding)

1. Full suite before AND after; all 11 (soon 12, with your suite) must print ALL PASS,
   plus the whole-file `node --check` gate above.
2. **Never** touch the PHYSICS section, tuned mission constants, or mission `n` values
   1–14. New story levels are `free:true` story beats — **never renumber missions**; the
   Journey screen, not `n`-arithmetic, sequences the campaign. Shared-code changes are
   authorised **only** for the hidden-body flag described above; everything else should be
   an additive, default-inert per-level field (`predFloor`, `noPred`, `zoomMin`, `kepler`,
   `resultStat` are the existing precedents). `fmtDur` and `predict()`'s 1,600-step cap
   are off limits — design around them.
3. `<meta charset="utf-8">` stays the first line. Single self-contained file, no external
   assets.
4. Every new feature ships WITH its discoverability and WITH its test coverage.
5. Historical claims and quotes must be attested — the whole game meets this bar
   (`FACTCHECK-narrative-pass.md`); don't lower it.
6. Commit promptly on your feature branch; Charlie merges/republishes. Do NOT republish
   artifacts.
7. End by writing the next slice's kickoff (`dev/KICKOFF-finale.md`, Slice 6: the epilogue
   screen, campaign completion state, a full-campaign headless playthrough test, and — on
   Charlie's word only — the artifact republish with the documented cross-link swap).

## Verification

- All 11 existing suites green + your new coverage.
- `python3 build-field-guide.py` after any guide edit; `node --check` the whole script.
- `test-journey.js` asserts every non-`coming` beat resolves, chapter prose stays
  >400 chars, and the placeholder count (2 → 1); the ALLDONE fixture near the bottom lists
  every `free` level's `done` key and will need `l17`.
- `test-journal.js` pins the card count (17 → 18), the unlock-path set, and a `10 / 17`
  count string.
- `test-comet.js` pins the warp-rung and `zoomMin` exclusivity — see the warning above.

## Delivery

1. Commit(s) on your branch. No merge, no artifact republish.
2. Update `~/Games/README.md`: the new level's section, the Journey placeholder count
   (1 remaining), the benchmark table row, the suite list, and any new shared hook with
   the reason it is safe.
3. **Update `dev/PLAN-STATUS.md`**: append your row to §1, add any per-level field you
   introduced to §2.3, amend §3 if you changed a contract (you will change 3.5), clear or
   add debts in §4, and fill in §5's Slice 6 handover.
4. **Write `dev/KICKOFF-finale.md`** for Slice 6, self-contained, in this style.
5. Report: what you built, test counts, and **anything in THIS spec that turned out wrong
   — flag it, don't silently work around it.** In particular: the four leak points, the
   `ghost:true` residual precedent, and the Neptune/Uranus numbers above are all things
   this session believed but did not fully execute. If any of them is wrong, say so
   plainly.
